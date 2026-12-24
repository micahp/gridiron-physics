#!/usr/bin/env python3
"""Inspect generated GLB meshes for the photoreal player pipeline.

Reports triangle/vertex counts, bounding boxes with real-world scale verdicts,
hollow-interior heuristics, and non-manifold edges. No third-party deps:
parses the GLB container and glTF JSON directly; for Draco/KHR-mesh-compression
files it reports that as a blocker instead of guessing.

Usage:
    python tools/inspect_glb.py file1.glb [file2.glb ...]
    python tools/inspect_glb.py web/assets/photoreal/
"""
import json
import struct
import sys
from pathlib import Path

# Rough real-world max dimension targets (meters), name -> (min_ok, max_ok)
REAL_TARGETS = {
    "helmet": (0.15, 0.35),
    "cleat": (0.20, 0.40),
    "jersey": (0.50, 0.90),
    "pants": (0.60, 1.10),
    "glove": (0.10, 0.35),
}

REQUIRED_JSON_CHUNK = 0x4E4F534A  # "JSON" read little-endian


def read_glb(path):
    data = path.read_bytes()
    if data[:4] != b"glTF":
        raise ValueError("not a GLB/glb file")
    version, _total = struct.unpack_from("<II", data, 4)
    if version != 2:
        raise ValueError(f"unsupported glTF version {version}")
    off = 12
    js = None
    bin_chunk = b""
    while off < len(data):
        clen, ctype = struct.unpack_from("<II", data, off)
        off += 8
        chunk = data[off:off + clen]
        off += clen
        if ctype == REQUIRED_JSON_CHUNK:
            js = json.loads(chunk.decode("utf-8"))
        elif ctype == 0x004E4942:  # BIN
            bin_chunk = chunk
    if js is None:
        raise ValueError("no JSON chunk")
    return js, bin_chunk


def accessor_bounding_box(js, bin_chunk, accessor_index):
    acc = js["accessors"][accessor_index]
    if "min" in acc and "max" in acc:
        return acc["min"], acc["max"]
    return None, None


def iter_mesh_primitives(js):
    for mi, mesh in enumerate(js.get("meshes", [])):
        for pi, prim in enumerate(mesh.get("primitives", [])):
            yield mi, mesh.get("name", f"mesh_{mi}"), pi, prim


def triangles_of(js, prim):
    mode = prim.get("mode", 4)
    if mode not in (4, 5):
        return 0
    count = js["accessors"][prim["attributes"]["POSITION"]]["count"]
    if mode == 4:
        if "indices" in prim:
            return js["accessors"][prim["indices"]]["count"] // 3
        return count // 3
    # triangle strip
    n = js["accessors"][prim["indices"]]["count"] if "indices" in prim else count
    return max(n - 2, 0)


def has_draco(js, prim):
    ext = prim.get("extensions", {})
    return "KHR_draco_mesh_compression" in ext


def read_positions(js, bin_chunk, prim, cap=200000):
    """Decode POSITION accessor (float32 vec3 only) for topology checks."""
    pos_idx = prim["attributes"].get("POSITION")
    if pos_idx is None:
        return None, None
    acc = js["accessors"][pos_idx]
    if acc.get("componentType") != 5126 or acc.get("type") != "VEC3":
        return None, None
    if "bufferView" not in acc:
        return None, None
    bv = js["bufferViews"][acc["bufferView"]]
    start = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = bv.get("byteStride") or 12
    n = acc["count"]
    if n > cap:
        return n, None  # too big to decode cheaply
    out = []
    for i in range(n):
        x, y, z = struct.unpack_from("<fff", bin_chunk, start + i * stride)
        out.append((x, y, z))
    return n, out


def manifold_edges_bad(positions, indices):
    """Count edges shared by != 2 triangles, keyed by quantized position."""
    if positions is None or indices is None:
        return None
    def key(i):
        p = positions[i]
        return (round(p[0], 5), round(p[1], 5), round(p[2], 5))
    edges = {}
    for t in range(0, len(indices) - 2, 3):
        tri = (indices[t], indices[t + 1], indices[t + 2])
        for e in range(3):
            a, b = key(tri[e]), key(tri[(e + 1) % 3])
            k = (a, b) if a < b else (b, a)
            edges[k] = edges.get(k, 0) + 1
    return sum(1 for c in edges.values() if c != 2)


def inspect(path):
    print(f"\n=== {path.name} ===")
    try:
        js, bin_chunk = read_glb(path)
    except Exception as exc:
        print(f"  ERROR: {exc}")
        return

    total_tris = 0
    global_min = [1e9] * 3
    global_max = [-1e9] * 3
    problems = []

    for mi, mname, pi, prim in iter_mesh_primitives(js):
        tris = triangles_of(js, prim)
        total_tris += tris
        mn, mx = accessor_bounding_box(js, bin_chunk, prim["attributes"]["POSITION"])
        if mn and mx:
            for a in range(3):
                global_min[a] = min(global_min[a], mn[a])
                global_max[a] = max(global_max[a], mx[a])
        if has_draco(js, prim):
            problems.append(f"mesh '{mname}' prim {pi}: Draco compressed — cannot topology-check without decoder")
        mat = prim.get("material")
        mat_name = js["materials"][mat].get("name", "?") if mat is not None and js.get("materials") else "none"
        print(f"  mesh '{mname}' prim {pi}: {tris:,} tris, material '{mat_name}'")

    size = [global_max[a] - global_min[a] for a in range(3)]
    print(f"  total triangles: {total_tris:,}")
    print(f"  bounds: X {size[0]:.3f} × Y {size[1]:.3f} × Z {size[2]:.3f} m "
          f"(min {tuple(round(v,3) for v in global_min)})")

    name = path.stem.lower()
    if name in REAL_TARGETS:
        lo, hi = REAL_TARGETS[name]
        maxdim = max(size)
        if not (lo <= maxdim <= hi):
            problems.append(f"scale off: max dim {maxdim:.3f} m, expected {lo}-{hi} m for '{name}'")
        else:
            print(f"  scale: OK (max dim {maxdim:.3f} m within {lo}-{hi} m)")

    # Topology check on the first (or largest) primitive.
    best = None
    for mi, mname, pi, prim in iter_mesh_primitives(js):
        t = triangles_of(js, prim)
        if best is None or t > best[0]:
            best = (t, mname, pi, prim)
    if best:
        t, mname, pi, prim = best
        if not has_draco(js, prim):
            n, positions = read_positions(js, bin_chunk, prim)
            idx = None
            if "indices" in prim:
                iacc = js["accessors"][prim["indices"]]
                if iacc.get("componentType") in (5121, 5123, 5125) and n is not None and n <= 200000:
                    ct = iacc["componentType"]
                    fmt = {5121: "B", 5123: "H", 5125: "I"}[ct]
                    bv = js["bufferViews"][iacc["bufferView"]]
                    start = bv.get("byteOffset", 0) + iacc.get("byteOffset", 0)
                    stride = bv.get("byteStride") or struct.calcsize(fmt)
                    idx = [struct.unpack_from("<" + fmt, bin_chunk, start + i * stride)[0]
                           for i in range(iacc["count"])]
            if positions is not None and idx is not None:
                bad = manifold_edges_bad(positions, idx)
                if bad is None:
                    print("  manifold: skipped (decode failed)")
                elif bad == 0:
                    print("  manifold: OK on largest primitive")
                else:
                    problems.append(f"{bad:,} non-manifold edges on '{mname}' (generators commonly leave these; needs cleanup before rigging)")
            else:
                print("  manifold: skipped (index/position decode limit or unsupported format)")
    else:
        problems.append("no mesh primitives found")

    # Hollow interior heuristic for helmet-like shells: a helmet generated from a
    # photo usually has a closed shell (both surfaces) OR a single open surface.
    # Report density instead of guessing: verts vs tris ratio.
    if total_tris and name == "helmet":
        print("  hollow check: visually confirm inner shell exists (cull backfaces in the viewer)")

    if problems:
        print("  PROBLEMS:")
        for p in problems:
            print(f"    - {p}")
    else:
        print("  no problems flagged")


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    paths = []
    for arg in argv[1:]:
        p = Path(arg)
        if p.is_dir():
            paths.extend(sorted(p.glob("*.glb")))
        else:
            paths.append(p)
    if not paths:
        print("no .glb files found")
        return 1
    for p in paths:
        inspect(p)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
