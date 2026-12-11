"""Summarize the QB aim experiments written by run.sh.

Usage: lp-python summarize.py OUT_DIR > OUT_DIR/summary.txt
Distances are yards. Outcomes are information only. A section is skipped
when its files are not in OUT_DIR.
"""
import glob
import sys

import pandas as pd

out = sys.argv[1]


def load(prefix):
    files = sorted(glob.glob(f"{out}/{prefix}-[0-9]*.jsonl"))
    if not files:
        return None
    d = pd.concat([pd.read_json(f, lines=True) for f in files], ignore_index=True)
    for c in ("no_throw", "no_truth", "diverged", "diverged_before_release", "error"):
        if c in d:
            d[c] = d[c].astype("object").where(d[c].notna(), False).astype(bool) if c != "error" else d[c].notna()
    return d


def mm(s):
    return f"median {s.median():.2f}, mean {s.mean():.2f}, p90 {s.quantile(.9):.2f}"


def throw_lead_aim():
    d = pd.concat([x for x in (load("throw-lead-aim-before"), load("throw-lead-aim-after")) if x is not None])
    t = d[~d.error] if "error" in d else d
    print("rows", len(d), "unmatched views", int(d.error.sum()) if "error" in d else 0)
    for (k, lab), g in t.groupby(["kernel", "label"]):
        print(f"{k} path {lab}: n {len(g)} | aim gap {mm(g.aim_gap_yd)} | lead fraction median {g.lead_fraction.median():.2f}"
              f" | view age median {g.view_age_s.median():.2f} | old-view cost {mm(g.old_view_cost_yd)}"
              f" | aim to receiver at arrival (info) {mm(g.aim_to_receiver_at_arrival_yd)}")


def throw_lead_outcome():
    d = load("throw-lead-outcome")
    d = d[~d.error] if "error" in d else d
    for (p, e), g in d.groupby(["path", "eng"]):
        th = g[g.threw]
        print(f"{p} path {e}: plays {len(g)} throws {len(th)} caught {int(th.caught.sum())} intercepted {int(th.intercepted.sum())}"
              f" sacks {(g.result == 'sack').sum()} mean yards {g.yards.mean():.2f} ball-to-target miss median {th.miss.median():.2f}")


def look_before_throw():
    d = pd.concat([x for x in (load("look-before"), load("look-after")) if x is not None])
    t = d[~d.no_throw]
    for (k, lab), g in t.groupby(["kernel", "label"]):
        print(f"{k} path {lab}: throws {len(g)} | view age at release {mm(g.view_age_at_release_s)}"
              f" | release median {g.release_t.median():.2f} | aim to receiver at arrival (info) {mm(g.aim_to_receiver_at_arrival_yd)}")
    print(t.groupby(["play", "label"]).agg(age=("view_age_at_release_s", "median"), release=("release_t", "median"),
                                           target=("target", lambda s: s.mode().iat[0])).unstack().round(2).to_string())


def route_shadow():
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


def route_active():
    d = pd.concat([load("route-active-base"), load("route-active-active")], ignore_index=True)
    print("rows", len(d), "diverged before release", int(d.diverged.sum()))
    for (lab, k), g in [*d.groupby(["label", "kernel"]), *(((lab, "all"), g) for lab, g in d.groupby("label"))]:
        tg = g[g.aim_err_yd.notna()]
        print(f"{lab} {k}: plays {len(g)} throws {int((~g.no_throw).sum())} graded {len(tg)} | aim error {mm(tg.aim_err_yd)}"
              f" | release median {tg.release_t.median():.2f}")
    print(d.groupby(["play", "label"]).agg(distinct=("aim_err_yd", lambda s: s.round(2).nunique()), err=("aim_err_yd", "median"),
          release=("release_t", "median"), target=("target", lambda s: s.mode().iat[0] if s.notna().any() else None),
          no_throw=("no_throw", "sum"), incomplete=("event", lambda s: (s == "incomplete").sum()),
          touchdown=("event", lambda s: (s == "touchdown").sum()), turnover=("turnover", "sum"),
          mean_yards=("yards", "mean")).round(2).to_string())


PREDICTORS = ["straight", "stop", "extend", "settle_extend", "ctrl_hold", "ctrl_decel"]


def route_situations():
    d = load("route-situations")
    d["receiver_spd"] = d.receiver_spd.fillna(0).astype(int).astype(str).replace("0", "default")
    t = d[~d.no_throw & ~d.no_truth].copy()
    print("rows", len(d), "| byte-identical to base", bool(d.same.all()), "| no throw", int(d.no_throw.sum()),
          "| no truth (play ended first)", int(d.no_truth.sum()), "| logged straight == real aim", bool(t.straight_matches_aim.all()))
    th = d[~d.no_throw]
    print("blocked-throw run vs real run before release: full world state every tick", int(th.prerelease_state_match.sum()), "of", len(th),
          "| events", int(th.prerelease_event_match.sum()), "| audit records", int(th.prerelease_audit_match.sum()))
    seeds = th.groupby(["play", "coverage", "side", "receiver_spd"]).situation.nunique()
    print("distinct pre-release states:", th.situation.nunique(), "from", len(th), "throws;",
          "situations where the two seeds differ:", int((seeds > 1).sum()), "of", len(seeds))
    for p in PREDICTORS:
        t[p] = t[f"{p}_err_yd"].fillna(t.straight_err_yd)
    u = t.drop_duplicates("situation")
    print("graded throws", len(t), "| distinct situations graded", len(u))
    for name, g in (("all throws", t), ("distinct situations", u)):
        print(f"{name}: " + " | ".join(f"{p} {g[p].median():.2f}/{g[p].mean():.2f}" for p in PREDICTORS) + "  (median/mean yd)")
    for col in ("kernel", "coverage", "side", "receiver_spd", "route", "pressure_level"):
        print(f"\nby {col} (distinct situations, median error yd)")
        print(u.groupby(col).agg(n=("situation", "size"), **{p: (p, "median") for p in PREDICTORS}).round(2).to_string())
    u = u.assign(stage=u.ctrl_index.astype("Int64").astype(str) + "/" + u.route_points.astype("Int64").astype(str))
    print("\nby route point the receiver was heading to at the view (index/points)")
    print(u.groupby(["route", "stage"]).agg(n=("situation", "size"), view_age=("view_age_s", "median"),
          **{p: (p, "median") for p in PREDICTORS}).round(2).to_string())
    better = (u.ctrl_decel < u.straight - 1e-9).sum(), (u.ctrl_decel > u.straight + 1e-9).sum()
    print(f"\nctrl_decel vs straight, per distinct situation: better {better[0]}, worse {better[1]}, of {len(u)}")
    print("\nworst ctrl_decel situations")
    print(u.nlargest(10, "ctrl_decel")[["play", "coverage", "side", "receiver_spd", "kernel", "route", "view_age_s", "near_yd",
                                         "straight", "stop", "ctrl_decel"]].round(2).to_string())


def qb_awr():
    d = load("qb-awr")
    # Separation the QB perceives at the decision minus the true separation at
    # arrival in the blocked-throw run. Mixed times: information only, not a
    # window-prediction grade (the QB does not predict separation at arrival).
    d["mixed_time_gap"] = d.perceived_target_sep_yd - d.info_target_sep_yd
    print("rows", len(d), "throws", int(d.threw.sum()))
    print("mixed-time gap, information only (perceived separation at the decision minus true separation at arrival, yd) by AWR:",
          d.groupby("qb_awr").mixed_time_gap.median().round(2).to_dict())
    th = d[d.threw]
    agg = dict(plays=("play", "size"), throws=("threw", "sum"), release=("release_t", "median"),
               looked=("looked_count", "mean"), switches=("gaze_switches", "mean"), target_age=("target_view_age_s", "median"),
               mean_age=("mean_view_age_s", "median"), views=("views_at_release", "mean"), straight=("straight_err_yd", "median"),
               ctrl=("ctrl_decel_err_yd", "median"), delivery=("delivery_err_yd", "median"),
               perceived_sep=("perceived_target_sep_yd", "median"), pressure_lag=("pressure_lag_s", "median"),
               info_target_sep=("info_target_sep_yd", "median"), info_best_other=("info_best_other_sep_yd", "median"))
    for col in (["qb_awr"], ["kernel", "qb_awr"]):
        print(f"\nby {' and '.join(col)}")
        print(d.groupby(col).agg(**agg).round(2).to_string())
    w = d.pivot_table(index=["play", "coverage", "side"], columns="qb_awr", values="target", aggfunc="first")
    print("\nsituations where the target changes with AWR:", int((w.nunique(axis=1, dropna=False) > 1).sum()), "of", len(w))
    r = d.pivot_table(index=["play", "coverage", "side"], columns="qb_awr", values="release_t", aggfunc="first")
    print("situations where the release time changes with AWR:", int((r.nunique(axis=1, dropna=False) > 1).sum()), "of", len(r))
    print("\nby play (median target view age s / release s)")
    print(th.pivot_table(index="play", columns="qb_awr", values=["target_view_age_s", "release_t"], aggfunc="median").round(2).to_string())
    print("\npressure: cue before a defender is within 2.4 yd (rate)", d.groupby("qb_awr").pressure_cue_before_true.mean().round(2).to_dict())
    print("results (information only)")
    print(d.groupby(["qb_awr", "result"]).size().unstack(fill_value=0).to_string())


def pass_roles():
    d = pd.concat([load("pass-roles-base"), load("pass-roles-route")], ignore_index=True)
    th = d[d.threw.astype(bool)]
    print(th.groupby(["play", "label"]).agg(throws=("seed", "size"), target=("target", lambda s: s.mode().iat[0]),
          target_in_protection=("target_in_protection_at_throw", "sum"), tipped=("tipped", "sum"),
          tip_after_s=("first_tip_after_release_s", "median"), ball_read=("target_ball_read", "sum"),
          read_after_s=("target_ball_read_after_release_s", "median"), catch_draw=("target_catch_draw", "sum"),
          caught=("caught", "sum"), incomplete=("incomplete", "sum"), intercepted=("intercepted", "sum")).round(2).to_string())
    print("caught after a tip or deflection:", th[th.caught & th.tipped].groupby(["play", "label"]).size().to_dict())


AGES = [0, .2, .3, .35, .5, .8, 9]


def observation_uncertainty():
    d = load("observation-uncertainty")
    d["bin"] = pd.cut(d.age, AGES, right=False)
    d["cover_incumbent"] = d.error_m <= d.incumbent_m
    d["cover_kinematic"] = d.error_m <= d.kinematic_m
    for who, g in [("all", d), ("offense", d[d.side == "O"]), ("defense", d[d.side == "D"]), ("thrown target", d[d.thrown])]:
        print(f"{who}: n {len(g)}, covered incumbent {g.cover_incumbent.mean():.0%}, kinematic {g.cover_kinematic.mean():.0%}")
        t = g.groupby("bin", observed=True).agg(n=("age", "size"), error=("error_m", "median"), unclamped=("unclamped_error_m", "median"),
            incumbent=("incumbent_m", "median"), kinematic=("kinematic_m", "median"),
            cover_incumbent=("cover_incumbent", "mean"), cover_kinematic=("cover_kinematic", "mean"))
        for c in ("error", "unclamped", "incumbent", "kinematic"):
            t[c] = t[c] / .9144
        print(t.round(2).to_string())


def uncertainty_arm():
    rows = [pd.read_json(f, lines=True) for f in sorted(glob.glob(f"{out}/uncertainty-arm-[0-9]*.jsonl"))]
    d = pd.concat(rows, ignore_index=True)
    print("plays", len(d), "incumbent arm equals the unpatched engine:", int(d.base_equals_head.sum()))
    for arm in ("base", "kin"):
        a = pd.json_normalize(d[arm])
        thrown = [next((o for o in opts if o["id"] == t), None) for opts, t in zip(a.options, a.target)]
        t = pd.DataFrame([o for o in thrown if o])
        gap = t.separation_yd - t.true_separation_now_yd
        print(f"{arm}: throws {a.target.notna().sum()}, views older than 0.5 s thrown {(t.age_s > .5).sum()}, view age p90 {t.age_s.quantile(.9):.2f},"
              f" perceived minus true separation same tick median {gap.median():+.2f} p90 {gap.quantile(.9):+.2f}, release median {a.release.median():.3f},"
              f" results {a.result.value_counts(dropna=False).to_dict()}")
    b, k = pd.json_normalize(d.base), pd.json_normalize(d.kin)
    both = b.target.notna() & k.target.notna()
    print("target changed", int((both & (b.target != k.target)).sum()), "throw lost", int((b.target.notna() & k.target.isna()).sum()))


def check_release():
    d = load("check-release")
    print("ticks", len(d), "blocked run matches before the release:", int(d.pre_release_match.sum()))
    q, t = pd.json_normalize(d.qb), pd.json_normalize(d.truth)
    known = t.known_at_arrival
    q, t = q[known], t[known]
    free = t.available_at_arrival.astype(bool)
    print("truth known", len(t), "free at arrival", int(free.sum()))
    rules = {
        "current: seen no more than 1.5 yd behind the line": q.back_candidate,
        "called check ends before arrival": q.since_snap_at_arrival >= .9,
        "no seen rusher in the zone now": q.seen_threats == 0,
        "check ends and no seen rusher projected into the zone": (q.since_snap_at_arrival >= .9) & (q.seen_threats_at_check == 0),
    }
    for name, p in rules.items():
        p = p.astype(bool)
        print(f"{name}: free/pred free {int((p & free).sum())}, not free/pred free {int((p & ~free).sum())},"
              f" free/pred not {int((~p & free).sum())}, not free/pred not {int((~p & ~free).sum())}, agreement {(p == free).mean():.0%}")


def decision_reason():
    d = load("decision-reason")
    th = d[d.release.notna()].copy()
    th["first_eval"] = [len(o) > 0 and abs(r - o[0]) < 1e-9 for r, o in zip(th.release, th.option_ticks)]
    th["before_gate"] = [c is not None and c.get("delivered_at") is not None and c["delivered_at"] <= g + .75 + 1e-9
                         for c, g in zip(th.chosen, th.received_at)]
    th["utility"] = [c["utility"] if c else None for c in th.chosen]
    th["gazed_target"] = th.gazed_at_release == th.target
    th["outside_fov"] = th.target_off_gaze_deg.fillna(0) > 110
    th["gazed_reads"] = th.gazed_reads.map(len)
    print(th.groupby(["kernel", "awr"]).agg(throws=("play", "size"), first_eval=("first_eval", "sum"), release=("release", "median"),
          utility=("utility", "median"), before_gate=("before_gate", "sum"), evaluated=("evaluated", "median"),
          fresh=("fresh_at_decision", "median"), gazed_reads=("gazed_reads", "median"), gazed_target=("gazed_target", "sum"),
          outside_fov=("outside_fov", "sum")).round(3).to_string())


SECTIONS = [
    ("Change 3: throw lead, aim against the QB's own prediction", "throw-lead-aim-before", throw_lead_aim),
    ("Change 3: outcomes (information only)", "throw-lead-outcome", throw_lead_outcome),
    ("Paused arm: look before throwing (look-before-throw.patch)", "look-before", look_before_throw),
    ("Route prediction, shadow (QB behaviour unchanged)", "route-shadow", route_shadow),
    ("Route prediction, active (QB aims with the route)", "route-active-base", route_active),
    ("Route prediction across situations (route-shadow-v2.patch, QB behaviour unchanged)", "route-situations", route_situations),
    ("QB AWR 40 / 70 / 95, physical ratings fixed (route-shadow-v2.patch)", "qb-awr", qb_awr),
    ("Flood, smash and screen: roles after the release (results information only)", "pass-roles-base", pass_roles),
    ("Stale observation uncertainty: calibration by view age (read only)", "observation-uncertainty", observation_uncertainty),
    ("Stale observation uncertainty: QB-only kinematic arm (kinematic-uncertainty.patch)", "uncertainty-arm", uncertainty_arm),
    ("Check-release availability at arrival (no-throw.patch truth, read only)", "check-release", check_release),
    ("Decision gate, cadence and gaze at QB AWR 40 / 70 / 95 (read only)", "decision-reason", decision_reason),
]
first = True
for title, prefix, section in SECTIONS:
    if not glob.glob(f"{out}/{prefix}-[0-9]*.jsonl"):
        continue
    print(("" if first else "\n") + "== " + title)
    first = False
    section()
