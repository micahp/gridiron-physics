"""Summarize the QB aim experiments written by run.sh.

Usage: lp-python summarize.py OUT_DIR > OUT_DIR/summary.txt
Distances are yards. Outcomes are information only.
"""
import glob
import sys

import pandas as pd

out = sys.argv[1]


def load(prefix):
    files = sorted(glob.glob(f"{out}/{prefix}-*.jsonl"))
    if not files:
        return None
    d = pd.concat([pd.read_json(f, lines=True) for f in files], ignore_index=True)
    for c in ("no_throw", "no_truth", "diverged", "diverged_before_release", "error"):
        if c in d:
            d[c] = d[c].astype("object").where(d[c].notna(), False).astype(bool) if c != "error" else d[c].notna()
    return d


def mm(s):
    return f"median {s.median():.2f}, mean {s.mean():.2f}, p90 {s.quantile(.9):.2f}"


print("== Change 3: throw lead, aim against the QB's own prediction")
d = pd.concat([x for x in (load("throw-lead-aim-before"), load("throw-lead-aim-after")) if x is not None])
t = d[~d.error] if "error" in d else d
print("rows", len(d), "unmatched views", int(d.error.sum()) if "error" in d else 0)
for (k, lab), g in t.groupby(["kernel", "label"]):
    print(f"{k} path {lab}: n {len(g)} | aim gap {mm(g.aim_gap_yd)} | lead fraction median {g.lead_fraction.median():.2f}"
          f" | view age median {g.view_age_s.median():.2f} | old-view cost {mm(g.old_view_cost_yd)}"
          f" | aim to receiver at arrival (info) {mm(g.aim_to_receiver_at_arrival_yd)}")

print("\n== Change 3: outcomes (information only)")
d = load("throw-lead-outcome")
d = d[~d.error] if "error" in d else d
for (p, e), g in d.groupby(["path", "eng"]):
    th = g[g.threw]
    print(f"{p} path {e}: plays {len(g)} throws {len(th)} caught {int(th.caught.sum())} intercepted {int(th.intercepted.sum())}"
          f" sacks {(g.result == 'sack').sum()} mean yards {g.yards.mean():.2f} ball-to-target miss median {th.miss.median():.2f}")

print("\n== Paused arm: look before throwing (look-before-throw.patch)")
d = pd.concat([x for x in (load("look-before"), load("look-after")) if x is not None])
t = d[~d.no_throw]
for (k, lab), g in t.groupby(["kernel", "label"]):
    print(f"{k} path {lab}: throws {len(g)} | view age at release {mm(g.view_age_at_release_s)}"
          f" | release median {g.release_t.median():.2f} | aim to receiver at arrival (info) {mm(g.aim_to_receiver_at_arrival_yd)}")
print(t.groupby(["play", "label"]).agg(age=("view_age_at_release_s", "median"), release=("release_t", "median"),
                                       target=("target", lambda s: s.mode().iat[0])).unstack().round(2).to_string())

print("\n== Route prediction, shadow (QB behaviour unchanged)")
d = load("route-shadow")
t = d[~d.no_throw & ~d.no_truth].copy()
print("rows", len(d), "byte-identical to base", bool(d.same.all()), "no throw", int(d.no_throw.sum()),
      "no truth (play ended first)", int(d.no_truth.sum()), "diverged before release", int(t.diverged_before_release.sum()),
      "logged straight == real aim", bool(t.straight_matches_aim.all()))
t["stop"] = t.route_err_yd.fillna(t.straight_err_yd)
t["extend"] = t.extend_err_yd.fillna(t.straight_err_yd)
for k, g in [*t.groupby("kernel"), ("all", t)]:
    print(f"{k}: n {len(g)} | straight {mm(g.straight_err_yd)} | route stop {mm(g.stop)} | route keep running {mm(g.extend)}")
print(t.groupby(["play", "kernel", "route"]).agg(n=("seed", "size"), distinct=("straight_err_yd", lambda s: s.round(2).nunique()),
      view_age=("view_age_s", "median"), off_route=("near_yd", "median"), straight=("straight_err_yd", "median"),
      stop=("stop", "median"), extend=("extend", "median")).round(2).to_string())
print("off-route distance at the view:", t.near_yd.describe().round(2).to_dict())
for c in (1, 1.5, 2.5, 4):
    x = t.route_err_yd.where(t.near_yd <= c).fillna(t.straight_err_yd)
    print(f"fallback to straight beyond {c} yd: {mm(x)}")

print("\n== Route prediction, active (QB aims with the route)")
d = load("route-active")
print("rows", len(d), "diverged before release", int(d.diverged.sum()))
t = d[d.aim_err_yd.notna()]
for (lab, k), g in [*d.groupby(["label", "kernel"]), *(((lab, "all"), g) for lab, g in d.groupby("label"))]:
    tg = g[g.aim_err_yd.notna()]
    print(f"{lab} {k}: plays {len(g)} throws {int((~g.no_throw).sum())} graded {len(tg)} | aim error {mm(tg.aim_err_yd)}"
          f" | release median {tg.release_t.median():.2f}")
print(d.groupby(["play", "label"]).agg(distinct=("aim_err_yd", lambda s: s.round(2).nunique()), err=("aim_err_yd", "median"),
      release=("release_t", "median"), target=("target", lambda s: s.mode().iat[0] if s.notna().any() else None),
      no_throw=("no_throw", "sum"), incomplete=("event", lambda s: (s == "incomplete").sum()),
      touchdown=("event", lambda s: (s == "touchdown").sum()), turnover=("turnover", "sum"),
      mean_yards=("yards", "mean")).round(2).to_string())
