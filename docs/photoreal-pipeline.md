# Photoreal Player Pipeline

Isolated experiment branch (`feat/photoreal-player`). Nothing here is loaded by
`week7.html`, `autonomous.html`, or any production renderer. Do not merge into
`main` until the acceptance milestone is visually validated.

Goal: one photorealistic, fully equipped football player running naturally in
Three.js. No stadiums, no full gameplay, until that milestone is validated.

## Pipeline (adapted from Ilker @ailker's soccer workflow)

| Component           | Original pipeline | Our implementation                          | Status |
| ------------------- | ----------------- | --------------------------------------------- | ------ |
| Body reconstruction | SAM 3D Body       | Evaluate SAM 3D Body                          | pending |
| Human geometry      | MetaHuman         | MetaHuman                                     | pending (install) |
| Reference imagery   | Nano Banana       | AI-generated equipment references             | helmet + cleat references done |
| Equipment geometry  | Seed3D            | TRELLIS.2                                     | helmet, cleat generated |
| Skin materials      | PBR textures      | MetaHuman textures                            | pending |
| Clothing            | Cloth simulation  | Blender cloth simulation and skin weighting   | pending |
| Rendering           | Original renderer | Three.js                                      | viewer built (`web/experiment/photoreal.html`) |

## What exists in this branch

- `web/experiment/photoreal.html` + `photoreal.js` — standalone Three.js viewer:
  drag-and-drop GLB loading, PBR key/fill/rim lighting, soft shadows, orbit
  camera, per-file stat cards (triangle counts, bounding boxes in meters,
  real-world scale verdicts, non-manifold edge counts). Grid/shadow/wireframe/
  backface toggles for hollow-interior inspection.
- `web/vendor/GLTFLoader.js` — official three r160 addon, matching the vendored
  `three.module.js` revision.
- `tools/inspect_glb.py` — dependency-free GLB inspector: triangle counts,
  accessor bounding boxes, scale checks against real-world equipment targets,
  non-manifold edge heuristic on the largest primitive, Draco detection.

Serve and open:

```bash
python -m http.server 8162 --bind 127.0.0.1
# open http://127.0.0.1:8162/web/experiment/photoreal.html
# drop the generated helmet/cleat GLBs onto the page
```

## Asset status

| Asset                 | Triangles | Status                               |
| --------------------- | --------- | ------------------------------------ |
| Helmet                | 98,274    | Generated; geometry cleanup required |
| Cleat                 | 94,745    | Generated                            |
| Padded jersey         | —         | Reference generated                  |
| Football pants        | —         | Reference generated                  |
| MetaHuman body        | —         | Pending                              |
| Rigging and animation | —         | Pending                              |

The generated GLBs currently live only in the ChatGPT library package. Put them
in `web/assets/photoreal/` (gitignored until cleaned up — large generated
blobs should not be committed casually) and load them in the viewer.

## TODO, in order

1. **MetaHuman (blocked on local install)**
   - Install MetaHuman Creator locally (recommends 8 GB VRAM; host has 6 GB —
     attempt before renting anything).
   - Athletic wide receiver physique; export skeletal geometry, skeleton, skin
     textures. Preserve proportions and deformation quality.
2. **Equipment (blocked on TRELLIS.2 quota)**
   - Generate padded jersey and football pants (gloves if needed) — HuggingFace
     ZeroGPU free quota exhausted; wait for reset or rent minimal GPU.
   - Clean helmet geometry artifacts; verify hollow interior; set real-world
     dimensions (`tools/inspect_glb.py` flags scale drift automatically).
3. **Rigging**
   - MetaHuman skeleton is the canonical rig. Rigid-attach equipment to bones;
     transfer skin weights to deformable garments in Blender.
   - No body penetration or equipment clipping; retarget animation clips.
4. **Three.js integration**
   - Export assembled character as GLB with PBR materials, skeleton, clips.
   - Validate idle, sprint, cut, catch animations in the viewer first, then in
     an isolated page that reuses nothing from `web/render.js`.
5. **Optimization (only after quality is validated)**
   - LODs, texture compression, GPU memory budget, 22-player benchmark.
   - Viewer stat cards warn automatically when per-asset triangle budget
     threatens the 22-player target (~870k tris total is the current rigged
     build's full-scene budget).

## Constraints carried from the handoff

- Do not substitute procedural geometry for the generation pipeline.
- Do not reuse the existing Gridiron player models or renderer paths.
- A successfully generated mesh is not a production-ready animated character.
