# QB aim experiments (2026-12-10)

Question: does the QB throw to where he thinks the receiver will be, and can his own
information give a better prediction? Only what the QB controls is graded: his aim, from his
own delivered view. Catches, yards and interceptions are information only.

Acceptance rule: Role Responsibility Acceptance (`AGENTS.md`, 2026-11-30), reaffirmed by the
owner on 2026-12-10 after review of `8ea05af`. Each player's AI is graded only on what that
player controls, using the information he had at the decision. A touchdown does not show good
QB AI, and an incompletion, interception or sack does not show bad QB AI. Completion rate,
yards and scoring are never acceptance criteria for QB cognition or aim changes.

## Owner decision on 2026-12-10

| Item | Decision |
|---|---|
| Change 3 (full-flight lead) | Keep. Report formula consistency and prediction quality as separate results |
| Route prediction | Advance as a candidate. Validate on distinct situations, compare the full pre-release state in the counterfactual, match the receiver's route controller |
| Rejected rules | No universal 2.5 yd fallback, no mandatory look-at-target delay, no universal target fixation |
| QB cognition | Investigate the old views on curls, dagger and mesh. Test the existing AWR mechanisms at 40, 70 and 95 before adding mechanisms |
| Passing evaluation | Keep the six metrics in [Passing metrics](#passing-metrics) separate (categories revised on 2026-12-11) |
| Flood, smash, screen | Investigate each separately. Do not blame QB AI without causal evidence |
| Production | No repin |

Sections 5 to 8 below are the follow-up work. Sections 9 to 11 and the revised
[Passing metrics](#passing-metrics) follow the owner review of 2026-12-11, which also
approved the route-aware lead (section 5, "Implemented on 2026-12-11").

Scripts: [`scripts/research/qb-aim/`](../../scripts/research/qb-aim/). Run
`scripts/research/qb-aim/run.sh OUT_DIR [SEEDS]`. It rebuilds each engine from its commit,
applies the experiment patches, runs every test and writes `summary.txt`.
Evidence: [`docs/evidence/qb-aim-2026-12-10/`](../evidence/qb-aim-2026-12-10/). The evidence
for sections 1 to 4 is a full rerun from the committed scripts and matches the first runs.
The evidence for sections 6 to 8 was made with the committed scripts on the same revisions.
The section 5 evidence was made before one fix to `route-situations.mjs`: the `result` field
of the 36 no-throw rows read a field name that does not exist, so it is null. No graded number
uses that field. A second run with the fixed script was stopped by low memory on the host and
was not repeated.

Setup for every test: `playbook-lab-v1` pass plays plus play_action (12 plays), 11 personnel,
man coverage, right side, ball at the 45, seeds from 6000, same calls on every engine.
Engines: `6c4d54f` (before change 3) and `943a7d4` (change 3); sections 9 to 11 use `1e97b97`
(route-aware lead) and vary coverage, side or AWR as stated. The old pass path is
`executeSplit`; the new path is the unified local-possession kernel (slant_flat and
play_action in this set).

## Summary

| Test | Status | Result |
|---|---|---|
| 1. Full-flight throw lead (change 3) | Committed, `943a7d4` | Aim now matches the QB's own prediction (gap 0.57 and 1.42 yd to 0.00) |
| 2. Look at the target before throwing | Paused, not committed | Removes 0.75 s old views, but changes target choice; rejected as a universal rule |
| 3. Route prediction, shadow | Measured | Median error 3.05 to 1.75 yd; no off-route cutoff helps |
| 4. Route prediction, active | Measured, not committed | Median aim error 3.05 to 1.75 yd; same targets and release times |
| 5. Route prediction, 297 distinct situations | Measured, candidate | Median 2.66 to 1.51 yd; full pre-release state matches in 540 of 540; every route stops at its last point, as the receiver controller does |
| 6. Old views on curls, dagger and mesh | Traced | Old path throws on a 0.75 s old snap view; memory states a third of the real error |
| 7. AWR 40, 70, 95 | Measured | Fresher views, better prediction and pressure cues with AWR; no read-depth change; release time not ordered by AWR |
| 8. Flood, smash, screen | Traced; G2 lane defect fixed | Result changes come from tips, contests at the catch point and no ball read, not from aim or availability. The lane estimate skipped the defender nearest the receiver (fixed 2026-12-11) |
| 9. Stale observation uncertainty | Measured, not adopted | Incumbent covers 90% of errors for fresh views but 10% at 0.5 to 0.8 s; a kinematic bound covers 90% or more at every age and removes all 12 old-view throws |
| 10. Check-release availability | Measured, not changed | Current rule agrees with availability at arrival on 22% of ticks; called check time plus projected seen rushers agrees on 91% |
| 11. Decision gate, cadence and gaze | Traced, not changed | 15 of 18 old-path throws at every AWR come on the first tick after the fixed gate; gaze is a timer and is not read progression |

Tests 1 to 4 cover about 11 distinct situations: the seeds barely change these plays. Test 5
widens this to 297 by changing coverage, side and receiver speed, not by adding seeds.

## Passing metrics

Revised on 2026-12-11 by owner direction. Six QB responsibilities, each graded alone. A
prediction is graded only against the truth at the time it predicts: a value the QB
perceives now is compared with the truth now, and a value he predicts for the arrival is
compared with the truth at arrival in the blocked-throw run. Outcomes are never a QB grade.

| # | QB responsibility | Graded as | Where |
|---|---|---|---|
| 1 | Observation accuracy and uncertainty | Delivered estimate vs the truth at the same tick, and the share of errors inside the stated uncertainty | Section 9; section 6 for the three old views |
| 2 | Receiver-position anticipation | Predicted receiver position at arrival vs his position at arrival in the blocked-throw run | Sections 3, 4, 5, 7 |
| 3 | Anticipated receiving availability | Predicted "free to catch at arrival" vs the blocked-throw truth at arrival | Section 10 (check-release backs only) |
| 4 | Anticipated coverage and throwing-lane risk | Not measurable yet: the QB does not anticipate it. His separation and lane terms use each defender's current estimate; only the lane end point (the aim) is anticipated. There is no arrival-time prediction to grade. The same-tick accuracy of these inputs is item 1 | `readOptions` in `passing.js` |
| 5 | Intended throw placement | Aim vs the QB's own anticipated receiver position (formula consistency). Placement within the window (for example away from the defender) is not measured | Section 1; `test/autonomous-route-anticipation.mjs` |
| 6 | Throw execution relative to intended placement | Launch target vs intended aim (the THA error draw) | Section 7, delivery row |

Separate role responsibilities, not QB grades, each needing its own evaluation:

- Receiver recognition and adjustment: ball read formed, its delay after the release,
  movement to the ball (first counts in section 8).
- Tips and deflections: which player touched the ball, and whether that contact was a
  modeled action or an accidental body contact (section 8: the screen tipper is not
  identified yet).
- Catch and possession resolution: catch draws, catches, interceptions (section 8).

The earlier metric "quality of the anticipated receiving window" compared the separation the
QB perceives at the decision with the true separation at arrival. That mixes two times. It is
withdrawn as a grade; section 7 keeps the numbers as information only.

## 1. Full-flight throw lead (change 3)

Before: the QB led the receiver by 3/4 of the flight time on the old path. After: full flight
on both paths. Grade: the gap between the aim and the QB's own straight-line prediction from
the view that produced the aim (`throw-lead-aim.mjs`, 30 seeds).

| Path | Aim gap before | Aim gap after | Lead fraction | Aim to receiver at arrival (info) |
|---|---|---|---|---|
| old | median 0.57 yd | 0.00 | 0.75 to 1.00 | median 2.06 to 1.50 yd |
| new | median 1.42 yd | 0.00 | 0.75 to 1.00 | median 2.31 to 1.32 yd |

Two different results, kept apart:

- **Formula consistency.** The aim gap of 0.00 yd shows only that the code now does what the
  full-flight formula says. It says nothing about whether the formula predicts well.
- **Prediction quality.** Graded against where the receiver actually is at arrival in the
  blocked-throw run (section 3), the full-flight straight line misses by a median 3.05 yd.
  Two causes remain after change 3: the age of the QB's information ("old-view cost": aim vs a
  full-flight lead from the receiver's true state at launch: old path median 1.27 yd, p90
  9.09 yd; new path median 0.83 yd), and the straight-line model itself, which ignores route
  breaks and route ends. On curls, dagger and mesh the view is 0.75 s old (section 6).

Change 3 is kept on formula consistency. Its prediction quality is limited by those two causes.

Outcomes, 50 seeds (`throw-lead-outcome.mjs`, information only): old path 252 to 261 catches
of 450 throws, interceptions 14 to 14; new path 46 to 44 catches of 100 throws.

## 2. Look at the target before throwing (paused)

`look-before-throw.patch`: the QB throws only on a view of the target no older than his
reaction delay plus 0.1 s; otherwise he turns his head to the target first. The patch also
carries an early route lead with a 2.5 yd off-route cutoff. No lock-on rule.

- View age at release: old path p90 0.75 to 0.25 s. New path unchanged (0.24 s).
- Release later on curls, dagger (0.91 to 1.03 s) and mesh (0.91 to 1.16 s).
- The delay changed the target: curls and dagger went from WR1 to the RB, mesh from WR2 to
  the TE. In one curls play the RB was still blocking on his check release and the throw was
  returned for a touchdown.

Paused on review: a universal head-turn gate repeats the timer problem in
[QB-PROGRESSION-PLAY-ACTION-2026-11-28](QB-PROGRESSION-PLAY-ACTION-2026-11-28.md), and QBs can
throw from peripheral vision, memory and anticipation. See
[QB-COGNITION-INVENTORY-2026-12-10](QB-COGNITION-INVENTORY-2026-12-10.md).

## Route prediction: the mechanism

The QB uses only his delivered view of the receiver (position and velocity) and the play call
(the receiver's route and his alignment before the snap).

1. Draw the route: the alignment, then each route-library point (`routeOffsets`), the same
   points the receiver steers to.
2. Find the receiver on the route: the leg closest to the seen position. A leg that runs
   against the seen motion is skipped (a curl or hitch comes back down its own stem).
3. Move him along the route by seen speed x flight time, turning at each route point.
4. At the end: curl, hitch, stick and rb_screen settle, so the aim stops at the last point.
   Every other route keeps going along its last leg. (This does not match the receiver's
   route controller, which stops every route at its last point. Section 5 replaces it.)
5. With no called route, use the straight-line lead. No off-route cutoff.
6. The open-receiver score and the THA throw error use this aim unchanged.

Known weak points: speed is held through a break (real cuts lose speed); it assumes the exact
called route (no option routes, no scramble drill); it is not rated; it does not fix old
views; flight time comes from the distance to the receiver now, as in the current lead.

## 3. Route prediction, shadow

`route-shadow.patch` logs the route prediction next to the straight-line one and never uses
it. Each throw is graded against the receiver's position at arrival in a matching run where
the throw is blocked (`__QB_NO_THROW`), so the receiver keeps running his route. Checks: all
360 plays are byte-identical to `943a7d4`; every blocked run matches its real run up to the
release; the logged straight-line aim equals the real aim.

| | Straight line | Route, stop at end | Route, keep running |
|---|---|---|---|
| All, median / mean | 3.05 / 2.84 yd | 1.75 / 2.25 | 1.75 / 2.26 |
| New path, mean | 2.20 | 2.29 | 2.08 |
| Old path, mean | 2.99 | 2.25 | 2.30 |

By play (median): rb_screen 3.55 to 0.05 (keep running 0.51); flood and smash 3.07 to 1.75;
flats on slant_flat, stick and flat_first 0.2 to 0.3 yd better; play_action flat 2.63 to 3.06
with stop, 2.63 with keep running; four_verticals 0.98 both. Curls, dagger and mesh stay at
4.25 to 4.66 with every method: their views are 0.75 s old.

Off-route cutoff: falling back to the straight line beyond 1, 1.5, 2.5 or 4 yd off the route
made the mean worse every time (2.49 to 2.81 yd against 2.25 with no cutoff). On flood and
smash the RB is 4.09 yd off his route when last seen and the route prediction still wins.

## 4. Route prediction, active

`route-active.patch`: the QB aims with the route prediction (stop for settling routes, keep
running for others). Both arms are graded the same way, against a matching blocked-throw run
of the same arm. All 720 blocked runs match their real runs up to the release.

| | Straight line (base) | Route aim |
|---|---|---|
| All, median / mean | 3.05 / 2.84 yd | 1.75 / 2.22 |
| Old path, mean | 2.99 | 2.25 |
| New path, mean | 2.20 | 2.08 |

Release times and targets did not change on any play. RPO does not throw in either arm.

Outcomes (information only, 30 seeds):
- rb_screen: 30 of 30 incomplete before; 28 incomplete and 2 touchdowns after, with the aim
  0.05 yd off. Aim was not the cause of the screen failures; the catch side has a separate
  problem.
- flood and smash: incompletions rose from 5 to 18 of 30 although the aim is closer. Section 8
  traces the cause: it is not the aim.

## 5. Route prediction across distinct situations

Script: `route-situations.mjs` with `route-shadow-v2.patch` (shadow only: the QB still aims
with the straight line). Evidence: `route-situations-*.jsonl`.

Situations: 12 plays x 4 coverages (man, zone, man blitz, zone blitz) x 2 sides x 3 receiver
speeds (SPD 65, default, 95; SPD only, on every route runner), 2 seeds each: 576 plays. The
seeds are kept only to show how little they change: the two seeds differ in 52 of 270
situations. The 540 throws come from 322 distinct pre-release states. 503 throws are graded,
from 297 distinct situations (the first tests had about 11).

### Stronger counterfactual

The truth for a throw is the receiver's position at arrival in the same call with the throw
blocked. Before, only the target's position at the release was compared between the two runs.
Now the complete state is compared:

- The full world state is hashed after every engine tick up to the release: every player's
  own fields including his AI memory, the ball, the engagements and the clock.
- Every event and every audit record before the release is compared.
- The truth is read at the exact engine tick, not from the 30 Hz trajectory.

Result: 540 of 540 throws match on all three. Every play is also byte-identical to the
unpatched `943a7d4`, and the logged straight-line aim equals the real aim on every throw.

### Matching the receiver's route controller

The receiver controller (`routeTarget` in `passing.js`, used by both pass paths) does not follow
the route lines. It:

1. steers straight at its current route point, from wherever the receiver is (a
   check-release back starts from his protection spot, not his alignment);
2. moves to the next point when within 0.8 yd;
3. slows on approach (speed limited to sqrt(2 x 11 x distance));
4. stops at the last point, on every route. There is no "keep running" route.

So the "keep running" assumption of section 4 (all routes except curl, hitch, stick and
rb_screen) is wrong for this controller. New predictors in the patch:

- `ctrl_hold`: steps 1, 2 and 4, at the seen speed. The current route point comes from the
  closest leg. A leg counts as passed only when the receiver is on it and moving against it.
- `ctrl_decel`: `ctrl_hold` plus step 3.

Prediction error, yd, one row per distinct situation (median / mean):

| Straight line | Stop at end (all routes) | Keep running | Section 4 active rule | ctrl_hold | ctrl_decel |
|---|---|---|---|---|---|
| 2.66 / 3.00 | 1.47 / 1.94 | 1.96 / 2.36 | 1.62 / 2.09 | 1.50 / 1.98 | 1.51 / 2.00 |

- Stopping every route at its last point (as the controller does) beats "keep running" and
  the section 4 rule. The simple "stop" polyline and the controller copies are equal within
  0.04 yd; modelling the slow-down adds nothing.
- `ctrl_decel` beats the straight line in 209 of 297 situations and is worse in 88.
- It holds across coverages (median 1.45 to 1.58 against 2.23 to 3.11 for the straight
  line), both sides, all three receiver speeds and both paths (old 3.09 to 1.43, new 2.53 to
  1.53). With pressure near the QB at the decision: 3.52 to 1.50 (69 situations).

By route (median, straight to `ctrl_decel`):

| Route | n | Straight | ctrl_decel | Note |
|---|---|---|---|---|
| flat | 143 | 1.67 | 1.43 | |
| hitch | 22 | 5.29 | 1.12 | The stop matters; "keep running" gives 5.66 |
| rb_screen | 24 | 3.52 | 0.04 | |
| drag_low | 12 | 9.56 | 2.36 | |
| check | 6 | 3.12 | 1.71 | |
| dig | 12 | 2.24 | 2.28 | No change |
| go, seam | 42 | 1.08 to 3.13 | 1.21 to 3.25 | Slightly worse. The last point is 28 to 35 yd away, so this is a straight line plus the slow-down |
| curl | 24 | 2.94 | 3.57 | Worse. The view is from the snap (0.5 to 0.75 s old), when the receiver moved at 1.6 yd/s. Any predictor that holds the seen speed fails |
| drag_high | 12 | 4.62 | 4.61 | Same. The view is 0.75 s old (mesh, section 6) |

What is left after the route model is the age of the view and the speed seen in it.
Section 6 traces why the old path throws on such old views.

### Implemented on 2026-12-11

The owner approved the simplest tested predictor (the "stop at end" column): follow the called
route at the seen speed and stop at the last route point. Against the straight line, by distinct
situation: median 2.66 to 1.47 yd, mean 3.00 to 1.94; better in 191 of 297, unchanged in 70,
worse in 36. Not implemented: the controller copies (`ctrl_hold`, `ctrl_decel`), a slow-down
model, an off-route cutoff and a head-turn requirement.

Code: `routeLead` in `engine/autonomous/passing.js`. The QB builds his own copy of each called
route once before the snap, from the call and the receiver's alignment. At the decision he uses
only his delivered estimate (position, velocity) and the flight time. He never reads the
receiver's route index, current route point or live position. With no called route, or no leg
that matches the seen motion, the straight-line lead stays. Each candidate records its basis as
`anticipation: called_route` or `straight_line`.

The curl and old-view cases above are not fixed by this change. They are the stale-observation
question, which is investigated separately.

Test: `test/autonomous-route-anticipation.mjs` (in `test:autonomous`). Four plays (rb_screen,
slant_flat, smash RB check, stick), both pass paths. It recomputes the aim from the call, the
recorded alignment and the delivered estimate, and requires an exact match. It also checks the
recorded basis, that the estimate is not live truth, deterministic replay, and that a play with
no assignments never uses `called_route`. Outcomes are not checked.

Suites: `test:autonomous` passes. One pinned witness moved: the catch negative control in
`test/autonomous-possession-support.mjs` now catches on seed 0, so it is re-pinned to seed 10
(seeds 0 to 9 and 11 catch). This is a fixture seed, not an acceptance outcome.

## 6. Old views on curls, dagger and mesh

Script: `stale-views.mjs` (seed 6000; the seeds give the same plays). Evidence:
`stale-views-6000.txt`. Old pass path only. On the new path the target view is at most
0.25 s old.

What the QB does:

- He evaluates his options once, at 0.908 s. That is the old path's decision timer, and he
  throws on that first evaluation.
- From about 0.2 s his gaze turns to read 1 (WR2 on curls and dagger, WR1 on mesh) and stays
  there.
- He throws to a different receiver (WR1 on curls and dagger, WR2 on mesh). He last saw that
  receiver at 0.16 s, at the snap. From 0.31 s that receiver is 118 to 139 degrees off his
  gaze, outside his 220 degree field of view.

At the decision, what the QB believed against the truth at that moment:

| Play | Option | Utility | Perceived separation | View age | Confidence | Stated uncertainty | True separation | Position error of the view |
|---|---|---|---|---|---|---|---|---|
| curls, dagger | WR1 (thrown to) | 0.72 | 3.73 yd | 0.75 s | 0.34 | 1.03 yd | 0.69 yd | 2.98 yd |
| curls, dagger | WR2 (read 1, in view) | 0.22 | 0.70 yd | 0.25 s | 0.70 | 0.43 yd | 1.16 yd | 0.19 yd |
| mesh | WR2 (thrown to) | 0.72 | 9.45 yd | 0.75 s | 0.34 | 1.03 yd | 1.19 yd | 3.12 yd |
| mesh | TE (in view) | 0.23 | 0.56 yd | 0.25 s | 0.70 | 0.43 yd | 2.99 yd | 0.19 yd |

Why the oldest view wins:

1. Memory moves a view forward for at most 0.35 s (`maxPredictionSeconds`), then the
   estimate stops. The receiver and his defender are both frozen near their snap positions,
   so the snap cushion stays in the estimate.
2. Stated uncertainty grows at 1.1 m/s (`uncertaintyGrowthMetersPerSecond`): 1.03 yd at
   0.75 s. The true position error is about 3 yd. A receiver can run about 6 m in 0.75 s.
3. Confidence is exp(-0.75 / 0.7) = 0.34, above the 0.12 floor. The utility multiplies
   openness by confidence, but a perceived 3.7 or 9.5 yd window still beats the fresh views.

Judgment against the QB's information: the QB picks the option his own model rates best, so
the policy is consistent. The decision is not reasonable for the age of the information: the
model rates a frozen 0.75 s old snapshot above fresh views, and states its uncertainty at
about a third of the real error. The cause is in shared perception constants and in how the
utility uses them, not in the aim. AWR does not change any of them (section 7). Nothing was
changed. Any change here is a perception mechanism change: it needs the prior-art record
required by `AGENTS.md` first.

## 7. Existing AWR mechanisms at AWR 40, 70 and 95

Script: `qb-awr.mjs` with `route-shadow-v2.patch`. Evidence: `qb-awr-*.jsonl`. Only the QB's
AWR changes. Every physical rating, THA and every other player stay the same. 12 plays x 4
coverages x 2 sides x 3 AWR values, 1 seed: 288 plays, 270 throws (90 per AWR value). The
blocked-throw run gives the truth, as in section 5.

What AWR changes in the engine: the reaction delay before a view is delivered
(0.158 + (70 - AWR) x 0.0026 s) and the decision interval (0.164, 0.121 and 0.086 s at
40, 70 and 95). Nothing else in the QB's passing decisions reads AWR. (AWR also enters
ball security when a player carries the ball.)

| Measure (median unless noted) | AWR 40 | AWR 70 | AWR 95 |
|---|---|---|---|
| Perception: target view age at release | 0.33 s | 0.25 s | 0.18 s |
| Perception: mean view age, all receivers | 0.42 s | 0.30 s | 0.27 s |
| Progression: receivers looked at before release (mean) | 1.83 | 1.81 | 1.88 |
| Progression: release time | 0.99 s | 0.91 s | 0.98 s |
| Anticipation: straight-line prediction error | 2.74 yd | 2.25 yd | 1.23 yd |
| Anticipation: route prediction (`ctrl_decel`) error | 2.45 yd | 1.54 yd | 1.29 yd |
| Mixed times, not a grade: separation the QB perceives at the decision minus true separation at arrival | +1.23 yd | +0.92 yd | +0.33 yd |
| Delivery error (THA fixed) | 0.74 yd | 0.73 yd | 0.68 yd |
| Pressure: delay from a defender within 2.4 yd to the QB's cue | 0.13 s | 0.09 s | 0.03 s |

The target changes with AWR in 34 of 90 situations. The release time changes in all 90.

Findings:

- Higher AWR gives fresher views, a better prediction and faster pressure recognition. These
  all come from the shorter reaction delay.
- AWR does not change how many receivers the QB looks at (about 1.8 at every value). There is
  no read-depth mechanism. Madden 26 and CFB 26 tie read depth to awareness (see the
  inventory).
- Release time is not ordered by AWR: 0.99, 0.91 and 0.98 s. On the old path the QB decides on
  a grid, 0.158 s plus one decision interval per step, and evaluates options only after a
  fixed gate between 0.892 and 0.908 s. He throws on the first grid tick after the gate:
  0.992 s at AWR 40, 0.908 s at AWR 70, 0.983 s at AWR 95 (stick and curls, seed 6000). The
  release time therefore depends on the grid phase, not on cognition.
- The old views on curls, dagger and mesh stay at 0.50 to 0.58 s at every AWR value
  (section 6). AWR does not fix them.
- Correction on 2026-12-11: the "window" row compares the separation the QB perceives at the
  decision with the true separation at arrival. The QB does not predict separation at
  arrival (see [Passing metrics](#passing-metrics), item 4), so this mixes two times and is
  not a window-prediction grade. It is kept as information only. Same-tick accuracy is in
  section 9.
- Results (information only): incomplete 38, 24, 12; touchdowns 6, 8, 8.

Not measured: decision quality against alternatives on the QB's own information. The true
separation of the best other receiver at arrival is recorded as information only (about
5.5 to 5.8 yd, against 3.1 to 4.0 yd for the chosen target). It uses the true future, so it
is not a grade of the QB.

## 8. Flood, smash and screen: which role decides the result

Script: `pass-roles.mjs`, 30 seeds, base aim (`943a7d4`) and route aim (`route-active.patch`).
Evidence: `pass-roles-*.jsonl`; traces of flood seeds 6001 and 6005 came from the same audit
records. Results are information only. Flood and smash give identical rows: in both the QB
throws to the check-release RB, who runs the same route.

| Play | Aim | Target still in protection at the throw | Tipped or deflected | Target ball read | Target catch draw | Caught (after a tip) | Incomplete | Intercepted |
|---|---|---|---|---|---|---|---|---|
| flood, smash | base | 30 of 30 | 28 | 24 | 24 | 21 (21) | 5 | 4 |
| flood, smash | route | 30 of 30 | 19 | 16 | 12 | 11 (10) | 18 | 1 |
| rb_screen | base | 0 | 30 | 30 | 0 | 0 | 30 | 0 |
| rb_screen | route | 0 | 30 | 28 | 0 | 0 | 28 | 2 |

Flood and smash:

- The QB throws at 1.03 s. The RB leaves check-release protection at 1.15 s, after the throw,
  in every play. The ball arrives at about 1.45 s, so the back is free when it arrives.
  Section 10 confirms this on `1e97b97` (release 1.133 s, arrival 1.449 s). Blocking at the
  release is not an availability failure: the QB may throw before the back finishes his
  check. (Corrected on 2026-12-11. The first version of this bullet treated the block at the
  release as a QB availability error.)
- With the base aim, the ball is aimed 2 to 3 yd in front of the RB, through the line. It is
  tipped or deflected on 28 of 30 throws. All 21 catches came after a tip that dropped the
  ball near the RB. In seed 6005 a tip became an interception.
- With the route aim, fewer balls hit the line (19). In seed 6001 the ball passed 1.6 yd from
  the RB, who formed no ball read and never moved to it.
- So the rise in incompletions does not come from aim error. It comes from fewer lucky
  deflections, a receiver who has just left protection and does not track the ball
  (receiver recognition), and the throwing lane through the line (interaction resolution).

Screen:

- Every ball is tipped or deflected, a median 0.07 s (base) or 0.09 s (route) after the
  release, about 1 to 1.5 m from the release point. The player who tips it was not
  identified.
- The RB forms a ball read about 0.3 to 0.4 s after the release, after the tip, and gets no
  catch draw in any play.
- The aim is 0.05 yd from the receiver at arrival with the route aim, so aim is not the
  cause. The candidate causes are the release height and lane over the line (QB placement
  and lane judgment) and tip resolution (interaction). Not investigated further.

### G2 trace of 2026-12-11 (audit blocker G2)

Scoped diagnostic finding, accepted by the owner on 2026-12-11. It is not a validation of
the whole cross-role ball lifecycle. Trace revision `2133298` (engine as `1e97b97`). One
screen witness and one flood witness, man coverage, split path. Scripts: `screen-tip.mjs`,
`lane-at-launch.mjs`, `lane-nearest.patch` (the counterfactual on the original engine).
Truth positions are used for evaluation only.

Screen, seed 6000:

- The first contact is a body tip by D.LEDGE, the unblocked left edge rusher, 0.10 s after
  the release. The contact is at 1.69 m height. The body bound is 1.96 m, and the ball
  passes 0.46 m from his centre. The rusher has not recognized the ball. So this is a valid
  body contact under the existing rule, not a resolution defect. The tip becomes an
  interception at 1.92 s.
- What the QB knew at the decision tick (1.658 s): his delivered estimate of D.LEDGE was
  observed at 1.408 s (age 0.25 s), confidence 0.70, stated uncertainty 0.395 m. From that
  estimate D.LEDGE stands 2.09 m along the 7.40 m QB-to-aim line and 0.42 m off it.
- True geometry at the same tick (evaluation only): 2.03 m along and 0.37 m off the line.
  The estimate is 0.08 m from the true position. So the QB saw the rusher on the line.
- Cause: `readOptions` skipped the defender nearest the receiver in the lane sum, because
  separation already counts him. On the screen the defender nearest the RB (7.07 yd) is
  the rusher in front of the QB. So the original rule gave `lane: 0`, utility 1.49.
  Separation and lane obstruction are different: a receiver can be open while the lane is
  blocked. This was a defect in the lane estimate.
- Fixed on 2026-12-11: the nearest defender also counts when he is on the line. No weight,
  threshold, throw height, accuracy or contact rule changed. With the fix: lane 0.53,
  utility 1.04, still above the 0.62 threshold. The QB throws at the same time to the same
  aim, and the same tip and interception follow. The fix corrects the estimate. It is not
  meant to change this play.
- Open for the owner (QB work is paused): lane judgment over a seen rusher 2 m away, and
  release height over him. The tip resolution is not at fault.

Flood, seeds 6001 and 6005 (identical up to the result):

- The QB throws to the RB at 1.03 s with perceived separation 1.02 yd. The RB is still in
  his check at the release; D.LEDGE is 0.71 yd from him (true positions). D.LEDGE stands past
  the aim point (6.18 m along a 4.91 m line), so the lane rule does not apply.
- Section 10 shows the back is free at arrival (release 1.133 s, arrival 1.449 s). So the QB
  anticipated availability correctly. This is not an availability failure.
- D.LEDGE deflects the ball at the catch point 0.39 s after the release. The open question is
  the contest at the catch point: separation at arrival, the receiver's ball recognition and
  the defender's contest. Not traced further.

Regression witnesses (`test/autonomous-lane-risk.mjs`, in `test:autonomous`). The test reads
the QB's delivered defender and receiver estimates at every decision tick and recomputes
the lane from them alone; it must match the engine on every candidate. Witnesses (evidence:
`docs/evidence/qb-aim-2026-12-10/lane-risk-witnesses.jsonl`):

| Path | Call | Witness | Original rule | Fixed |
|---|---|---|---|---|
| split | rb_screen man, seed 6000, RB | nearest defender (D.LEDGE) on the line | 0 | 0.526 |
| split | rb_screen man, seed 6000, WR2 | nearest defender (RCB) off the line | 0 | 0 |
| unified | slant_flat zone, seed 6000, WR2 | nearest defender (NB) on the line | 0 | 0.043 |
| unified | slant_flat man, seed 6000, WR3 | nearest defender (NB) off the line | 0 | 0 |

The test fails on the original engine (lane 0 against 0.526 recomputed). Deterministic replay
is checked on each call. The unified obstructing witness is small (0.043). The search covered
8 slant_flat calls (4 coverages, seeds 6000 and 6001); only the zone and zone-blitz calls
had one, at the same tick. The search stopped at the first rpo call, which had no QB
decision tick.

Cross-position fixtures: rb_screen (seed 6000) and flood (seed 6001) were added to the
full-snap role panel (`test/full-snap-role-regression.mjs`), with the existing role grader
and native trace. Both pass with no findings. The panel call is the panel's own call, not
the lab call above, so it does not reproduce the tip witness exactly. Neither play is
admitted to the unified path, so the panel's public-simulator row also runs split. Exercised
per play: QB receiver observation, read window, throw intent and release; receiver ball read
(4 and 5 receivers); blocking targets (6 and 5); rush targets (4); man targets; zone ball
reads (7); a defensive ball contest (1); the RB check release on flood. Not exercised: catch
contest (no receiver draw) and tackle contest. Body tips have no role check of their own.

## 9. Stale observation uncertainty (2026-12-11)

Question: does the QB's memory state the error of an old view honestly? This is observation
accuracy only. It is not receiver anticipation, window prediction or throw placement.

Engine: `1e97b97` (route-aware lead). 12 plays x 4 coverages x 2 sides, seed 6000: 96 plays,
90 throws. Scripts: `observation-uncertainty.mjs` (read only),
`uncertainty-arm.mjs` with `kinematic-uncertainty.patch`. Evidence:
`observation-uncertainty-6000.jsonl`, `uncertainty-arm-6000.jsonl`.

### Prior art

| Source | What it establishes | Applicability and limits |
|---|---|---|
| Incumbent, `ObservationMemory` in `perception.js` | Stated uncertainty 0.12 m + 1.1 m/s x age. The view is projected at its seen velocity for at most 0.35 s, then held. Confidence exp(-age / 0.7 s) | Added in `42f0c3b` (2026-10-30) with no recorded basis. Shared by every role |
| [Observed movement review](OBSERVED-FOOTBALL-MOVEMENT-REVIEW-2026-10-24.md) | Real NFL tracking, 40 plays: a constant-velocity prediction over 0 to 0.5 s has a median per-play position RMSE of about 0.22 m | Tackle context, chosen in hindsight, 0.5 s only. Supports a small error for fresh views. Says nothing about older views |
| Engine body model, `world.js` (Samozino et al. 2016 force-velocity sprint model) and the position profiles in `autonomous-run.js` | Each player has a top speed `vmax` (about 7.5 to 9.3 m/s) and a cutting limit `alat` (about 6 to 8.7 m/s²) | Authored references, not fitted to tracking. They are the limits the engine's own players move under, and part of each player's public physical profile |
| Bar-Shalom, Li and Kirubarajan, *Estimation with Applications to Tracking and Navigation* (Wiley, 2001), ch. 6 | Nearly-constant-velocity tracking. Unmodelled acceleration up to a bound a moves the target up to 0.5 a t² from the prediction. Process noise is set from the maximum acceleration | Cited from memory; the page was not re-read for this record. A bound, not a one-sigma value |
| Reachable-region models in sports analytics (pitch control: Spearman et al. 2017, MIT Sloan; Fernández and Bornn 2018) | A player's possible positions grow with the time since he was seen, limited by his speed and acceleration | Mechanism only; their parameter values were not used or checked |

Simplest baseline from these sources: a kinematic bound. Within the 0.35 s projection the
target can be off by 0.5 a t². After the projection stops, he can be off by the distance he
can run, at speed min(vmax, seen speed + a t). a is his `alat` and vmax his top speed. The
model adds no new constant. Hypothesis: the incumbent states the error honestly for fresh
views and under-states it for old views. Metric: the true position error of each estimate at
the same engine tick against the stated value. Stopping condition: one seed, one evaluation
and one QB-only arm; no tuning.

### Calibration (read only)

1,531 estimates the QB's memory gave at 128 decision ticks (receivers and defenders). Error is
the distance from the estimate to the player's true position at the same tick. "Covered" means
the error is at or below the stated uncertainty.

| View age | n | Median error | Incumbent: stated | Incumbent: covered | Kinematic: stated | Kinematic: covered |
|---|---|---|---|---|---|---|
| under 0.2 s | 169 | 0.05 yd | 0.37 yd | 98% | 0.30 yd | 95% |
| 0.2 to 0.3 s | 857 | 0.15 | 0.43 | 90% | 0.44 | 90% |
| 0.35 to 0.5 s | 171 | 0.47 | 0.58 | 56% | 0.97 | 91% |
| 0.5 to 0.8 s | 263 | 1.92 | 1.03 | 10% | 2.78 | 100% |
| 0.8 s and older | 71 | 1.80 | 1.21 | 13% | 4.68 | 100% |

- The incumbent is honest for fresh views (90% or more covered, and about 3 times the median
  error). Past the 0.35 s projection it states about half the real error.
- The projection stop is a small part of it. Projected without the stop, the 0.5 to 0.8 s
  error is 1.56 yd instead of 1.92. Most of the error is motion the view does not contain
  (route breaks, speed changes).
- The kinematic model covers 90% or more at every age. It is a bound, so for old views it
  states 1.5 to 2.5 times the median error.
- Same pattern for receivers and defenders. For the thrown target: covered 69% (incumbent)
  and 100% (kinematic).

### QB-only arm

`kinematic-uncertainty.patch` gives the QB's memory the kinematic model. Every other role and
the confidence formula stay unchanged. With the incumbent model the patched engine equals the
unpatched engine on 96 of 96 plays (event hash).

| On the QB's information at the decision | Incumbent | Kinematic |
|---|---|---|
| Throws | 90 | 86 |
| Throws on a view older than 0.5 s | 12 | 0 |
| Age of the thrown target's view, p90 | 0.75 s | 0.25 s |
| Perceived minus true separation of the target, same tick, median / p90 | -0.72 / +3.04 yd | -0.74 / +0.32 yd |
| Median release | 0.908 s | 0.908 s |

- The 12 old-view throws are curls, dagger and mesh in man and man blitz (section 6). With the
  kinematic model a 0.75 s old view states about 3 yd of uncertainty, so its perceived window
  closes. No age rule and no curl rule is involved.
- Where they went: 6 to the check-release RB at 1.033 s (he leaves protection at about
  1.15 s, see section 8 and the check-release question), 2 to the TE, and 4 had no option with
  positive utility, so the QB held and was sacked at 2.41 s. At that tick every receiver was
  truly 0.66 yd from a defender.
- 4 other targets changed on fresh views (four_verticals zone and zone blitz left, flood man
  and man blitz right), because the two models differ slightly below 0.35 s.
- Results (information only): touchdowns 13 and 13, interceptions 4 and 10, sacks 0 and 4.

Judgment: the incumbent mis-states old views; the kinematic bound states them honestly and
removes the 0.75 s old throws through the utility the QB already has. It is not adopted. Open
points for the owner: it is a bound, not a one-sigma value; only the QB was changed although
every role shares the memory; and the changed throws move to a back who is still blocking,
which is the check-release question.

## 10. Check-release availability (2026-12-11)

Question: can the QB infer that a check-release back will be free to catch when the ball
arrives, from his own information? He may throw before the back finishes blocking. He does
not read `protectionReleased` or the back's threat choice.

Engine: `1e97b97`. The 8 plays with a check-release RB (slant_flat, flat_first, curls,
flood, smash, mesh, stick, dagger) x 4 coverages x 2 sides, seed 6000: 64 situations, 94
QB decision ticks. Script: `check-release.mjs` with `no-throw.patch`. Evidence:
`check-release-6000.jsonl`. Read only.

Truth: in the same call with the throw blocked, has the back released and is he not engaged
at the expected arrival time (decision time + the QB's flight time to the back). The blocked
run matches the real run up to the release in 94 of 94; truth is known for 92 ticks (2 plays
ended first). The back is free at arrival on 84 of 92.

What the back does (receiver controller): he holds in protection until 0.9 s after the snap,
blocks a rusher he sees inside 3.2 yd of the pocket spot, and otherwise releases. Release
was at 1.133 s in every play except slant_flat (1.675 s, or never), where he picks up the left
edge rusher from 1.05 s. At the usual 0.908 s decision the QB sees him 2.15 yd behind the line,
moving forward at about 5 m/s: he is running to his protection spot, not releasing. Forward
motion alone does not show a release.

| Predictor, from the QB's information only | Free, predicted free | Not free, predicted free | Free, predicted not free | Not free, predicted not free | Agreement |
|---|---|---|---|---|---|
| Current rule: seen no more than 1.5 yd behind the line | 12 | 0 | 72 | 8 | 22% |
| Called check (0.9 s) ends before arrival | 84 | 8 | 0 | 0 | 91% |
| No seen rusher in the back's zone now | 76 | 8 | 8 | 0 | 83% |
| Check ends before arrival, and no seen rusher projected into the zone by the end of the check | 76 | 0 | 8 | 8 | 91% |

- The current rule is safe but blind: it calls the back unavailable on 72 of 84 ticks where
  he is free at arrival.
- The flood and smash throws of section 8 (back still blocking at the throw, 1.033 s) are
  free at arrival: arrival 1.449 s, release 1.133 s. The QB anticipated availability
  correctly. Their failures come from the tip and the missing ball read, not from
  availability.
- The last predictor uses the called assignment, the time since the snap, the QB's delivered
  views of the rushers at their seen velocity, and the expected arrival time. It gets all 8
  slant_flat holds right (the edge rusher is moving into the zone). Its 8 misses are late
  ticks on smash left (1.66 to 2.03 s): the back had already released, and a rusher near the
  QB no longer holds him. A rule would need the QB's view that the back has left protection
  once the check is over. Not tuned further.
- The 0.9 s check is a constant in the back's controller, not part of the call. A QB rule
  that uses it should read it from the called assignment, with the back reading the same
  value. Moving it into the call exposes play design, not hidden receiver state.

Not changed. One seed and 64 situations. Prior art for check-release timing (coaching and
tracking sources) is not yet recorded; it is required before any rule goes into the engine.

## 11. Decision gate, cadence and gaze (2026-12-11)

Question: why does the QB throw when he does, and is his gaze a read progression? Section 7
showed that release time is not ordered by AWR. This section grades the reason for each
decision, not its timing. No awareness mechanism was added.

Engine: `1e97b97`. 12 plays x man and zone x QB AWR 40, 70 and 95, right side, seed 6000:
72 plays, 66 throws (RPO does not throw). Script: `decision-reason.mjs`. Evidence:
`decision-reason-6000.jsonl`. Read only.

What the code does:

- Gate: on both paths (`qbPhysicalAction` is off) the QB does not evaluate options until
  0.75 s after he receives the snap (about 0.907 s). The code calls it an authored
  game-action window.
- Cadence: the QB acts on his AWR decision grid. On the old path he also perceives only on
  those ticks (every 0.167, 0.125 and 0.092 s at AWR 40, 70 and 95, the 1/120 s ticks nearest
  the rated interval). On the new path he perceives every engine tick.
- Gaze on the old path: a timer. Read 1 until 1.10 s after the snap, then the next called
  read every 0.35 s. On the new path the gaze goes to the best usable option, or the next
  read after a dwell.
- Decision: every receiver with a delivered view is scored at once. The called read order
  only breaks a utility tie. There is no step from read 1 to read 2.

| Old path, 18 throws per AWR | AWR 40 | AWR 70 | AWR 95 |
|---|---|---|---|
| First option evaluation (median) | 0.992 s | 0.908 s | 0.983 s |
| Thrown on that first evaluation | 15 | 15 | 15 |
| Chosen option utility (median; the threshold is 0.62) | 1.20 | 1.33 | 1.49 |
| Chosen view delivered before the gate | 10 | 13 | 3 |
| Receivers scored at the decision / with a fresh view (median) | 4 / 3 | 4 / 3 | 4 / 3 |
| Different reads gazed at before the release (median) | 2 | 2 | 2 |
| Target is the gazed read at the release | 9 | 7 | 5 |
| Target outside the field of view at the release | 3 | 3 | 3 |

Findings:

- Reason for the throw: on 15 of 18 old-path throws at every AWR, an option was already well
  above the threshold when the gate opened. The QB throws on the first tick he is allowed to.
  The gate decides the timing. A read does not find a receiver open.
- The release time is the first grid tick after the gate. AWR 95 releases after AWR 70
  because of the grid phase, not because he reads longer. The later tick lets in newer
  views: only 3 of the AWR 95 throws use a view delivered before the gate, against 13 at
  AWR 70. Release order by AWR is not required and is not a defect by itself.
- The gaze is not the read. The QB scores all receivers he has views of, and throws to the
  gazed read on only 5 to 9 of 18 plays. On 3 of 18 he throws to a receiver outside his field
  of view (the curls, dagger and mesh memory throws of section 6). "Receivers looked at" in
  section 7 counts gaze targets only; it is not read depth.
- New path (6 plays per AWR, 4 throws): first evaluation at 1.20 to 1.24 s, all 4 throws on
  it, target never outside the field of view. The target is the gazed read at the release on
  1 of 12 throws, because the throw is decided on the same tick the gaze target changes.

Options for the owner (none implemented; each changes a decision mechanism and needs the
prior-art record first): tie the first evaluation to the QB's own drop (his body reaching
the drop landmark) instead of a fixed time; record a reason code with each `qb_options`
audit (gate opened, option crossed the threshold, pressure threshold); decouple old-path
perception from the decision cadence. See also
[QB-PROGRESSION-PLAY-ACTION-2026-11-28](QB-PROGRESSION-PLAY-ACTION-2026-11-28.md) on fixed
timers.

## Not covered

- Route prediction is not tied to AWR. Only AWR was varied for the QB (section 7); THA and
  other QB ratings were not.
- Pressure varies only through the man and zone blitz calls and what happens in the play.
  There is no controlled pressure arm.
- Ball at the 45 only; no red zone, where route ends meet the end line.
- No physical QB action (`qbPhysicalAction`) runs.
- Old views on curls, dagger and mesh are not addressed by any arm.
- No engine change was made. The route aim, any change to memory uncertainty, the old-path
  decision gate and the check-release availability rule all need owner approval and, for
  perception and decision mechanisms, the prior-art record required by `AGENTS.md`.
- Receiver recognition and catch resolution (metrics 5 and 6) have only the first counts in
  section 8, not a role evaluation.
