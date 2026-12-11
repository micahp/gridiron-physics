# QB aim experiments (2026-12-10)

Question: does the QB throw to where he thinks the receiver will be, and can his own
information give a better prediction? Only what the QB controls is graded: his aim, from his
own delivered view. Catches, yards and interceptions are information only.

Scripts: [`scripts/research/qb-aim/`](../../scripts/research/qb-aim/). Run
`scripts/research/qb-aim/run.sh OUT_DIR [SEEDS]`. It rebuilds each engine from its commit,
applies the experiment patch, runs all five tests and writes `summary.txt`.
Evidence: [`docs/evidence/qb-aim-2026-12-10/`](../evidence/qb-aim-2026-12-10/). The committed
evidence is a full rerun from the committed scripts and matches the first runs.

Setup for every test: `playbook-lab-v1` pass plays plus play_action (12 plays), 11 personnel,
man coverage, right side, ball at the 45, seeds from 6000, same calls on every engine.
Engines: `6c4d54f` (before change 3) and `943a7d4` (change 3). The old pass path is
`executeSplit`; the new path is the unified local-possession kernel (slant_flat and
play_action in this set).

## Summary

| Test | Status | Result |
|---|---|---|
| 1. Full-flight throw lead (change 3) | Committed, `943a7d4` | Aim now matches the QB's own prediction (gap 0.57 and 1.42 yd to 0.00) |
| 2. Look at the target before throwing | Paused, not committed | Removes 0.75 s old views, but changes target choice; rejected as a universal rule |
| 3. Route prediction, shadow | Measured | Median error 3.05 to 1.75 yd; no off-route cutoff helps |
| 4. Route prediction, active | Measured, not committed | Median aim error 3.05 to 1.75 yd; same targets and release times |

The seeds barely change these plays: most plays give one identical result for all 30 seeds.
The tests cover about 11 distinct situations, not hundreds of independent throws.

## 1. Full-flight throw lead (change 3)

Before: the QB led the receiver by 3/4 of the flight time on the old path. After: full flight
on both paths. Grade: the gap between the aim and the QB's own straight-line prediction from
the view that produced the aim (`throw-lead-aim.mjs`, 30 seeds).

| Path | Aim gap before | Aim gap after | Lead fraction | Aim to receiver at arrival (info) |
|---|---|---|---|---|
| old | median 0.57 yd | 0.00 | 0.75 to 1.00 | median 2.06 to 1.50 yd |
| new | median 1.42 yd | 0.00 | 0.75 to 1.00 | median 2.31 to 1.32 yd |

The remaining error after change 3 is the age of the QB's information ("old-view cost": aim vs
a full-flight lead from the receiver's true state at launch): old path median 1.27 yd, p90
9.09 yd; new path median 0.83 yd. On curls, dagger and mesh the view is 0.75 s old.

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
   Every other route keeps going along its last leg.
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
- flood and smash: incompletions rose from 5 to 18 of 30 although the aim is closer. Not
  investigated yet.

## Not covered

- QB ratings are the same in every test. Route prediction is not tied to AWR.
- Coverage is man only; no zone, no pressure variation.
- Seeds give almost no variation (see Summary).
- No physical QB action (`qbPhysicalAction`) runs.
- Old views on curls, dagger and mesh are not addressed by any arm.
