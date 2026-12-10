#!/usr/bin/env python3
"""Summarise audit/coverage-matrix.json and audit/findings.jsonl into rates, mechanisms and a CSV matrix."""
import collections
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
A = ROOT
ENGINES = ["baseline", "collision", "archive"]

# Each defect family traced to the engine code that produces it (see REPORT.md for the evidence).
MECHANISMS = {
    "snap_possession_flag": {
        "defects": ["ball_away_from_carrier@snap", "possession_change_at_distance@snap"],
        "engines": ["baseline", "collision"],
        "code": "engine/autonomous/passing.js:1891-1911 at a535995 and 2367b105",
        "mechanism": "The snap puts the ball in a 0.16 s 'snap' flight with no holder, but center.hasBall stays true "
                     "until reception, so the recorded carrier is the center while the ball is up to 4.2 m away, and "
                     "possession then passes center to QB in one frame.",
    },
    "acquisition_snaps_ball_to_body": {
        "defects": ["ball_jump"],
        "engines": ENGINES,
        "code": "engine/autonomous/passing.js:1176-1180 (pCarrierReset) at a535995; passing.js:1454 at 80f0f545",
        "mechanism": "On a catch, interception or pitch acquisition the ball is moved from its flight position to the "
                     "carry anchor (0.6 radius in front of the body, z = 1.05 m) in one step, a jump of up to about 2 m.",
    },
    "engaged_pair_skips_collision": {
        "defects": ["body_clipping", "displacement_without_velocity"],
        "engines": ["baseline"],
        "code": "engine/world.js:300 at a535995: `if (b.down || a.engaged === b) continue;` (removed in 2367b105)",
        "mechanism": "The body-collision pass skips a pair when one player is engaged with the other, so a blocker and "
                     "his defender sink into or pass through each other. When the grip releases, positional "
                     "correction pushes the overlapped bodies apart in one frame.",
    },
    "loose_ball_drag": {
        "defects": ["ball_flight_not_ballistic"],
        "engines": ENGINES,
        "code": "engine/autonomous/passing.js:1203 at a535995 (passing.js:1481 at 80f0f545): `W.ball.k = 0.28`",
        "mechanism": "A fumbled ball gets drag constant 0.28, 16 times the tumbling-ball value (0.0175), so it loses "
                     "about 4.5 m/s^2 of horizontal speed in the air.",
    },
}


def main():
    m = json.loads((A / "coverage-matrix.json").read_text())
    rows = m["rows"]
    findings = [json.loads(line) for line in open(A / "findings.jsonl")]

    def family_of(x):
        if x["defect"] in ("ball_away_from_carrier", "possession_change_at_distance") and x["time_s"] <= 0.3 \
                and set(x["slots"]) <= {"C", "QB"}:
            return "snap_possession_flag"
        for name, spec in MECHANISMS.items():
            if x["defect"] in spec["defects"] and x["engine"] in spec["engines"]:
                return name
        return "unattributed"

    for x in findings:
        x["mechanism"] = family_of(x)

    completed = [r for r in rows if r["classification"] in ("movement pass", "movement fail", "requires visual inspection")]
    summary = {"executions": len(rows), "expected": len(m["plays"]) * len(m["seeds"]) * len(m["engines"])}
    summary["classification"] = {e: dict(collections.Counter(r["classification"] for r in rows if r["engine"] == e))
                                 for e in ENGINES}

    def rate(subset, pred):
        n = len(subset)
        k = sum(1 for r in subset if pred(r))
        return {"executions": n, "with_defect": k, "rate": round(k / n, 4) if n else None}

    hard = lambda r: r["classification"] == "movement fail"
    summary["fail_rate_by_engine"] = {e: rate([r for r in completed if r["engine"] == e], hard) for e in ENGINES}
    summary["fail_rate_by_engine_and_family"] = {
        e: {fam: rate([r for r in completed if r["engine"] == e and r["family"] == fam], hard) for fam in ("pass", "run")}
        for e in ENGINES}
    by_exec = collections.defaultdict(set)
    for x in findings:
        by_exec[(x["engine"], x["play"], x["seed"])].add(x["category"])
    categories = sorted({x["category"] for x in findings})
    summary["rate_by_engine_and_category"] = {
        e: {c: rate([r for r in completed if r["engine"] == e],
                    lambda r, c=c: c in by_exec.get((r["engine"], r["play"], r["seed"]), ())) for c in categories}
        for e in ENGINES}
    by_mech = collections.defaultdict(set)
    for x in findings:
        by_mech[(x["engine"], x["play"], x["seed"])].add(x["mechanism"])
    summary["rate_by_engine_and_mechanism"] = {
        e: {k: rate([r for r in completed if r["engine"] == e],
                    lambda r, k=k: k in by_mech.get((r["engine"], r["play"], r["seed"]), ()))
            for k in list(MECHANISMS) + ["unattributed"]}
        for e in ENGINES}
    # Fail rate once the snap-flag family is set aside, so the other mechanisms stay visible.
    summary["fail_rate_excluding_snap_flag"] = {
        e: rate([r for r in completed if r["engine"] == e],
                lambda r: any(x["severity"] == "hard" and x["mechanism"] != "snap_possession_flag"
                              for x in findings if (x["engine"], x["play"], x["seed"]) == (r["engine"], r["play"], r["seed"])))
        for e in ENGINES}
    # Matched comparison: only the play-seed pairs that every engine executed.
    done = collections.defaultdict(set)
    for r in completed:
        done[(r["play"], r["seed"])].add(r["engine"])
    matched = {k for k, v in done.items() if v == set(ENGINES)}
    summary["matched_set"] = {"play_seed_pairs": len(matched), "plays": sorted({k[0] for k in matched})}
    summary["matched_fail_rate"] = {e: rate([r for r in completed if r["engine"] == e and (r["play"], r["seed"]) in matched], hard)
                                    for e in ENGINES}
    summary["matched_rate_by_mechanism"] = {
        e: {k: rate([r for r in completed if r["engine"] == e and (r["play"], r["seed"]) in matched],
                    lambda r, k=k: k in by_mech.get((r["engine"], r["play"], r["seed"]), ()))
            for k in MECHANISMS}
        for e in ENGINES}
    summary["findings_by_engine_and_defect"] = {
        e: dict(collections.Counter(x["defect"] for x in findings if x["engine"] == e)) for e in ENGINES}
    summary["by_play"] = {}
    for r in rows:
        k = f'{r["play"]}|{r["engine"]}'
        s = summary["by_play"].setdefault(k, {"play": r["play"], "family": r["family"], "engine": r["engine"],
                                              "classification": collections.Counter(), "defects": collections.Counter(),
                                              "reason": None})
        s["classification"][r["classification"]] += 1
        s["defects"].update(r.get("defects") or {})
        if r.get("reason"):
            s["reason"] = r["reason"]
    summary["by_play"] = [dict(v, classification=dict(v["classification"]), defects=dict(v["defects"]))
                          for v in summary["by_play"].values()]
    summary["mechanisms"] = MECHANISMS
    summary["unattributed_findings"] = [x for x in findings if x["mechanism"] == "unattributed"]
    summary["format_issues"] = dict(collections.Counter(
        (r["engine"], i["issue"]) for r in rows for i in r.get("replay_format_issues") or []).most_common())
    summary["format_issues"] = {f"{k[0]}: {k[1]}": v for k, v in summary["format_issues"].items()}
    (A / "summary.json").write_text(json.dumps(summary, indent=1))
    with open(A / "findings.jsonl", "w") as fh:
        for x in findings:
            fh.write(json.dumps(x) + "\n")
    with open(A / "coverage-matrix.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["engine", "revision", "play", "family", "seed", "classification", "checks", "defects",
                    "reason", "replay", "outcome_event", "yards_gained"])
        for r in rows:
            o = r.get("outcome") or {}
            w.writerow([r["engine"], r["revision"], r["play"], r["family"], r["seed"], r["classification"],
                        r.get("checks") or "", json.dumps(r.get("defects") or {}), r.get("reason") or "",
                        r.get("replay") or "", o.get("event", ""), o.get("yards_gained", "")])
    print(json.dumps({k: summary[k] for k in ("matched_set", "matched_fail_rate", "matched_rate_by_mechanism")}, indent=1))
    print("unattributed", len(summary["unattributed_findings"]))


if __name__ == "__main__":
    main()
