"""Summarize movement_audit.py findings per engine.

Usage: lp-python summarize.py OUT_DIR > OUT_DIR/summary.txt
"""
import collections
import json
import sys
from pathlib import Path

out = Path(sys.argv[1])
matrix = json.loads((out / "audit" / "coverage-matrix.json").read_text())
findings = [json.loads(line) for line in (out / "audit" / "findings.jsonl").open()]
print("engines", [(e["id"], e["revision"]) for e in matrix["engines"]])
print("configuration", matrix["configuration"])
rows = collections.Counter((r["engine"], r["classification"]) for r in matrix["rows"])
for (engine, cls), n in sorted(rows.items()):
    print(f"{engine}: {cls} {n}")
print("\nfindings by engine and defect (count, plays affected, max measured, unit)")
by = collections.defaultdict(list)
for f in findings:
    by[(f["engine"], f["defect"])].append(f)
for (engine, defect), fs in sorted(by.items()):
    plays = {(f["play"], f["seed"]) for f in fs}
    print(f"{engine:9s} {defect:32s} {len(fs):4d} {len(plays):4d} {max(f['measured'] for f in fs):8.3f} {fs[0]['unit']}")
print("\nbody_clipping by play")
for engine in sorted({f["engine"] for f in findings}):
    c = collections.Counter(f["play"] for f in findings if f["engine"] == engine and f["defect"] == "body_clipping")
    print(engine, dict(sorted(c.items())) or "none")
