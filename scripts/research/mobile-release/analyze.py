#!/usr/bin/env python3
"""Mobile release evaluation summary (2026-12-12).

Reads RUN_DIR/<arm>/coverage.json (runner.mjs) and RUN_DIR/<arm>/audit/ (the unchanged
scripts/research/movement-overlap/movement_audit.py). Writes RUN_DIR/summary.json and prints
the tables used in docs/research/MOBILE-RELEASE-EVALUATION-2026-12-12.md.

Outcome counts are descriptive. They are not pass or fail gates (outcome-neutral acceptance).
The flags below are release screens for a viewer, not football thresholds:
  long_gain     gain of 40 yards or more, or a touchdown, from the 35-yard line
  big_loss      loss of 10 yards or more
  long_play     last terminal event after 12 s of play time
"""
from __future__ import annotations

import collections
import json
import statistics
import sys
from pathlib import Path

RUN = Path(sys.argv[1]).resolve()


def load(arm: str):
    m = json.loads((RUN / arm / "coverage.json").read_text())
    audit = {}
    findings = []
    a = RUN / arm / "audit" / "coverage-matrix.json"
    if a.exists():
        for r in json.loads(a.read_text())["rows"]:
            audit[(r["play"], r["seed"])] = r
        findings = [json.loads(x) for x in (RUN / arm / "audit" / "findings.jsonl").read_text().splitlines() if x]
    return m, audit, findings


def pct(n, d):
    return round(100 * n / d, 1) if d else None


def quant(xs, q):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(q * len(xs)))] if xs else None


def outcome_flags(r):
    o = r.get("outcome") or {}
    y = o.get("yards_gained") or 0
    return {"long_gain": bool(o.get("is_touchdown")) or y >= 40, "big_loss": y <= -10,
            "long_play": (r.get("terminal_t") or 0) > 12, "touchdown": bool(o.get("is_touchdown")),
            "turnover": bool(o.get("turnover"))}


def arm_summary(arm: str):
    m, audit, findings = load(arm)
    rows = m["rows"]
    status = collections.Counter(r["status"] for r in rows)
    done = [r for r in rows if r["status"] == "complete"]
    per = collections.defaultdict(list)
    for r in rows:
        per[r["concept"]].append(r)
    hard_by_concept = collections.defaultdict(collections.Counter)
    for f in findings:
        if f["severity"] == "hard":
            hard_by_concept[f["play"].split("|")[0]][f["defect"]] += 1
    concepts = {}
    for c, rs in per.items():
        ok = [r for r in rs if r["status"] == "complete"]
        au = [audit.get((r["play"], r["seed"])) for r in ok]
        au = [a for a in au if a]
        events = collections.Counter((r.get("outcome") or {}).get("event") for r in ok)
        flags = [outcome_flags(r) for r in ok]
        yards = [(r.get("outcome") or {}).get("yards_gained") or 0 for r in ok]
        concepts[c] = {
            "runs": len(rs), "complete": len(ok),
            "unsupported": sum(r["status"] == "unsupported" for r in rs),
            "failures": sum(r["status"] not in ("complete", "unsupported") for r in rs),
            "reconciliation_fail": sum(r.get("reconciliation_ok") is False for r in ok),
            "simulation_failure_event": sum(bool(r.get("simulation_failure_event")) for r in ok),
            "concept_not_executed": sum(r.get("concept_executed") is False for r in ok),
            "nondeterministic": sum(r.get("repeat_identical") is False for r in ok),
            "kernels": dict(collections.Counter(r.get("kernel") for r in ok)),
            "events": dict(events),
            "yards_mean": round(statistics.mean(yards), 2) if yards else None,
            "yards_median": round(statistics.median(yards), 2) if yards else None,
            "long_gain": sum(f["long_gain"] for f in flags), "touchdown": sum(f["touchdown"] for f in flags),
            "big_loss": sum(f["big_loss"] for f in flags), "long_play": sum(f["long_play"] for f in flags),
            "turnover": sum(f["turnover"] for f in flags),
            "movement_audited": len(au),
            "movement_fail": sum(a["classification"] == "movement fail" for a in au),
            "hard_defects": dict(hard_by_concept.get(c, {})),
            "wall_ms_p50": quant([r["wall_ms"] for r in ok], .5), "wall_ms_max": max([r["wall_ms"] for r in ok], default=None),
        }
    hard = collections.Counter(f["defect"] for f in findings if f["severity"] == "hard")
    hard_plays = collections.defaultdict(set)
    for f in findings:
        if f["severity"] == "hard":
            hard_plays[f["defect"]].add((f["play"], f["seed"]))
    soft = collections.Counter(f["defect"] for f in findings if f["severity"] == "soft")
    walls = [r["wall_ms"] for r in done]
    return {
        "arm": arm, "profile": m["profile"], "sliders": m["sliders"], "seeds": m["seeds"], "sides": m["sides"],
        "cells": m["cells"], "runs": len(rows), "status": dict(status),
        "unsupported_reasons": dict(collections.Counter((r.get("error") or "").split(" | ")[0][:90] for r in rows if r["status"] == "unsupported")),
        "failure_reasons": dict(collections.Counter((r.get("error") or r["status"])[:120] for r in rows if r["status"] not in ("complete", "unsupported"))),
        "movement_audited": len(audit), "movement_fail": sum(a["classification"] == "movement fail" for a in audit.values()),
        "hard_defects": {k: {"episodes": v, "plays": len(hard_plays[k]),
                             "max": max(f["measured"] for f in findings if f["defect"] == k), "unit": next(f["unit"] for f in findings if f["defect"] == k)}
                         for k, v in hard.most_common()},
        "soft_defects": dict(soft.most_common()),
        "wall_ms": {"p50": quant(walls, .5), "p95": quant(walls, .95), "max": max(walls, default=None)},
        "concepts": concepts,
        "players": next((r["players"] for r in rows if r.get("players")), None),
    }


def paired(base: dict, other: dict, base_rows, other_rows):
    """Same cell and seed in two arms: count changes in structure, movement and outcome flags."""
    b = {(r["play"], r["seed"]): r for r in base_rows}
    out = collections.Counter()
    by_concept = collections.defaultdict(collections.Counter)
    for r in other_rows:
        k = (r["play"], r["seed"])
        if k not in b:
            continue
        x = b[k]
        out["pairs"] += 1
        c = r["concept"]
        if x["status"] == "complete" and r["status"] == "complete":
            out["both_complete"] += 1
            fx, fr = outcome_flags(x), outcome_flags(r)
            for f in fx:
                out[f + "_base"] += fx[f]
                out[f + "_other"] += fr[f]
                by_concept[c][f + "_base"] += fx[f]
                by_concept[c][f + "_other"] += fr[f]
            out["same_result"] += x["result_sha256"] == r["result_sha256"]
            by_concept[c]["pairs"] += 1
        elif x["status"] != r["status"]:
            out[f"status {x['status']} -> {r['status']}"] += 1
    return dict(out), {c: dict(v) for c, v in by_concept.items()}


def main():
    arms = sorted(p.name for p in RUN.iterdir() if (p / "coverage.json").exists())
    summary = {"arms": {a: arm_summary(a) for a in arms}, "paired": {}}
    rows = {a: json.loads((RUN / a / "coverage.json").read_text())["rows"] for a in arms}
    for base, other in [("cand-generic", "dev-generic"), ("cand-generic", "ordinary-generic"), ("cand-generic", "cand-real"),
                        ("cand-generic", "cand-slider_low"), ("cand-generic", "cand-slider_high")]:
        if base in rows and other in rows:
            summary["paired"][f"{base} vs {other}"] = dict(zip(("totals", "by_concept"), paired(None, None, rows[base], rows[other])))
    # Pass and run outcomes by seed: the seed, not the play or the defense, sets most of the result.
    RUNS = {"inside_zone", "power_o", "jet_sweep", "pitch", "rpo", "play_action"}
    summary["by_seed"] = {}
    for a in ("cand-generic", "dev-generic"):
        if a not in rows:
            continue
        for s in sorted({r["seed"] for r in rows[a]}):
            p = [r for r in rows[a] if r["seed"] == s and r["concept"] not in RUNS and r["status"] == "complete"]
            q = [r for r in rows[a] if r["seed"] == s and r["concept"] in RUNS and r["status"] == "complete"]
            summary["by_seed"][f"{a} {s}"] = {
                "pass_plays": len(p), "incomplete": sum(r["outcome"]["event"] == "incomplete" for r in p),
                "interceptions": sum(bool(r["outcome"].get("turnover")) for r in p),
                "negative_plays": sum(r["outcome"]["event"] in ("tackle", "sack") and (r["outcome"].get("yards_gained") or 0) < 0 for r in p),
                "run_plays": len(q), "fumbles": sum(bool((r["outcome"].get("fumble") or {}).get("fumbler_id")) for r in q),
                "fumbles_lost": sum(bool(r["outcome"].get("turnover")) for r in q)}
    # Hard movement defects on the seeds every candidate arm shares (10000, 10001).
    summary["matched_seed_defects"] = {}
    for a in arms:
        if not (RUN / a / "audit" / "findings.jsonl").exists():
            continue
        keys = {(r["play"], r["seed"]) for r in rows[a] if r["seed"] in (10000, 10001)}
        by = collections.defaultdict(set)
        for f in map(json.loads, (RUN / a / "audit" / "findings.jsonl").read_text().splitlines()):
            if f["severity"] == "hard" and (f["play"], f["seed"]) in keys:
                by[f["defect"]].add((f["play"], f["seed"]))
        pitch = [r for r in rows[a] if r["seed"] in (10000, 10001) and r["concept"] == "pitch" and r["status"] == "complete"]
        summary["matched_seed_defects"][a] = {"plays": len(keys), **{k: len(v) for k, v in sorted(by.items())},
                                              "pitch_fumbles": f"{sum(bool((r['outcome'].get('fumble') or {}).get('fumbler_id')) for r in pitch)}/{len(pitch)}"}
    (RUN / "summary.json").write_text(json.dumps(summary, indent=1))
    print("\n== by seed (pass plays: incomplete, interceptions, negative; run plays: fumbles, lost)")
    for k, v in summary["by_seed"].items():
        print(f"   {k:20s} {v}")
    print("\n== hard defects on seeds 10000 and 10001 (plays affected)")
    for k, v in summary["matched_seed_defects"].items():
        print(f"   {k:20s} {v}")
    for a, s in summary["arms"].items():
        print(f"\n== {a}  runs {s['runs']}  status {s['status']}  wall p50/p95/max {s['wall_ms']}")
        print(f"   movement audited {s['movement_audited']}  fail {s['movement_fail']}  hard {json.dumps(s['hard_defects'])}")
        if s["unsupported_reasons"]:
            print("   unsupported", s["unsupported_reasons"])
        if s["failure_reasons"]:
            print("   failures", s["failure_reasons"])
        print(f"   {'concept':14s} {'n':>4s} {'ok':>4s} {'uns':>4s} {'rec':>3s} {'nex':>3s} {'ndt':>3s} {'mvF':>4s} {'TD':>3s} {'40+':>3s} {'-10':>3s} {'12s':>3s} {'TO':>3s} {'ydMd':>6s} kernels / hard")
        for c, x in s["concepts"].items():
            print(f"   {c:14s} {x['runs']:4d} {x['complete']:4d} {x['unsupported']:4d} {x['reconciliation_fail']:3d} {x['concept_not_executed']:3d} {x['nondeterministic']:3d} {x['movement_fail']:4d} {x['touchdown']:3d} {x['long_gain']:3d} {x['big_loss']:3d} {x['long_play']:3d} {x['turnover']:3d} {x['yards_median'] if x['yards_median'] is not None else '':>6} {x['kernels']} {x['hard_defects']}")
    for k, v in summary["paired"].items():
        print(f"\n== paired {k}: {v['totals']}")


if __name__ == "__main__":
    main()
