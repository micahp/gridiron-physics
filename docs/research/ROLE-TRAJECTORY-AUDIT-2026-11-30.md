# Focused role trajectory audit

Run `node test/role-trajectory-audit.mjs` (no browser, no calibration or forced outcomes). Uses actual runViewerPlay and World stepping, four calls: reported Jet Sweep seed 1800 with default side/direction, opposite side, pitch against zone, mesh against man. The exact user side, direction and ratings were not supplied; do not claim reproduction unless terminal and trajectory match. All-22 positions/velocities/commands sampled every quarter second; per-defender relative trajectories sampled at native ticks. Orbit diagnostic measures largest contiguous close free pursuit arc within 1.25s; five-metre search radius and 0.35s minimum are diagnostic windows, not realism gates. Check whether defender closes, contests, is blocked, recovers, deliberately maintains leverage, or circles without useful progress. Inspect pass routes, coverage, pocket, rush and blocking paths from the same evidence. No engine changes or production repin. Compare actual traces before deciding which behavior deserves a permanent hard assertion.

## Executed evidence

Native CI [46448432149](https://github.com/micahp/gridiron-physics/actions/runs/46448432149), engine/fixture commit `b011cc55c4d887e57f0ac44b18897db0b9e982d4`. All four calls completed/reconciled; existing viewer, Power O and contact checks passed. Trajectory audit is diagnostic, not a passed pursuit acceptance gate. Times below are raw World time (Jet Sweep includes about 1.125 s pre-snap motion). Distances in metres.

| Call | Result | Observed trajectory issue |
|---|---|---|
| Jet Sweep right, +1, man | tackle +32.445 yd | NB approached to .853 m at 3.25 s without tackle attempt; separated to 7.046 m at 4.75 s, bearing changed 168.83 degrees within 1.008 s. SS approached to 2.398 m then swept around and separated to >4 m before later tackling. FS attempted contact and broke off after legitimate missed tackle. |
| Jet Sweep left, +1, man | tackle +33.366 yd | NB mirrored the same .853 m closest approach and 168.83-degree sweep, separated to 6.779 m. FS approached to 1.29 m then separated beyond 6 m, no contact. |
| Pitch right, zone | tackle -7.985 yd; ground recovery | NB approached to 1.338 m then separated to 8.79 m without contact. SS closed to .663 m and attempted tackle; useful positive control. This call runs the recovery pursuit path; inspect separately from ordinary carry. |
| Mesh right, man | incomplete | WR1/WR2 move downfield then across; LCB trails WR1 and breaks toward thrown ball. WR3 and NB show near head-on movement then reversals; check route progress, collision and man leverage before labeling a defect. |

The user saw +8.2 yd at seed 1800, so neither authored default side with direction +1 is established as the exact user fixture. Direction -1, ratings and viewer revision remain to be matched. The repeated NB pass-by is independently reproduced on the current branch, not evidence of a complete 360-degree orbit or a proven steering root cause. Inspect commanded vs actual velocity, delivered observation and geometry around closest approach. Do not retune tackle odds. Next role-focused cases only if needed: screen OL release and escort vs LB; play-action MIKE false step and recovery; edge rush outside shoulder vs QB escape; receiver stop/curl vs CB recovery. No broad matrix. 

## Revisit, 2026-12-11 (G5)

Owner question: do the pursuit witnesses still occur, and can the existing evaluators find the first causal divergence? Candidate `ed2301c`. `node test/role-trajectory-audit.mjs` (3.2 s, 122 MB) and `node scripts/research/position-eval/pursuit-witness.mjs jet_sweep right man NB 2.9 3.4` (read-only; truth is used for evaluation only).

**They still occur, unchanged.** All four calls run on `split-compatibility` (jet sweep, pitch and mesh are not admitted to unified). Jet sweep right and left: NB closest approach 0.853 m at 3.25 s and a 168.83 degree sweep, as on 11-30. SS 2.398 m then a sweep (right); FS 1.29 m (left); FS broken tackle at 3.75 s (right). Pitch: NB 1.338 m, SS 0.663 m and tackle. These are identical to 11-30. Mesh has changed: the result is now a tackle at +1.592 yd (it was an incompletion), so the old mesh row no longer applies.

**The existing evaluators do not find the divergence.**

- The rubric (`gradeRoleDecisionTick`) grades split-loop pursuit only when the carrier is 3 yd or more past the line. The NB's approach decisions from 2.45 to 3.15 s have the carrier less than 3 yd past the line, so none is graded. At 3.267 s the carrier is 3.26 yd past, but that decision ("close and attempt tackle") logs no `run_pursuit_geometry`, so it is not graded either. The first grade is at 3.383 s, after the pass-by, and it is "reasonable" (chasing from behind is closer than standing still).
- The rubric judges a command against the defender's own estimate. An aim error that comes from the estimate cannot show there.
- The contract grader has no pursuit check. The trajectory audit measures geometry (closest approach, sweep), not cause.

**What the native trace shows (candidate cause, not established).** The NB steers to an `open_field_intercept` target from a carrier estimate 0.233 s old. The carrier is accelerating. The estimate position is close (0.13 to 0.22 m from truth), because memory projects it forward. The velocity is the old one: 4.84 m/s seen against 6.18 m/s true at 2.917 s, and 6.18 against 7.07 at 3.15 s. So the target is behind the carrier: 1.00 m at 2.917 s, 0.51 m at 3.033 s, 0.29 m at 3.15 s (target against the true carrier position at the lead time). The closest approach is 0.853 m center to center. The arm-tackle range is 0.727 m (radii 0.303 and 0.302 plus `ARM_TACKLE_REACH` 0.12 m, `autonomous-run.js:23`). So there is no contact and no tackle draw; it is a near miss of 0.126 m. Jet sweep left mirrors it exactly.

This is a candidate first divergence: perception lag (rated reaction delay) carried into the intercept target, with no compensation for the observation age. It is not shown to be the cause. That needs a counterfactual (the same decision with a fresher estimate), which is a new experiment and is not started. Pursuit mechanics, reach and tackle odds are unchanged.

**Evaluator gap.** To find this kind of divergence, an evaluator needs, at each decision: the estimate against truth (perception error), the target against the true carrier at the lead time (aim error), and the closest approach against the contact range (execution). The pursuit-witness script prints these for one defender; it is a diagnostic, not a grader.

### Counterfactual: fresher carrier views (diagnostic only)

Owner direction of 2026-12-11: one bounded counterfactual; no adoption, no reach change, no tuning toward tackles. `node scripts/research/position-eval/pursuit-counterfactual.mjs right 2.4` (and `left`; 14 s, 102 MB each). From 2.40 s, the NB's own carrier channels (`run-possession-players` and `run-possession-ball`, the channels he reads in the approach; 0.159 s delay) deliver with no delay. Views are still sampled every 0.10 s. Nothing else changes. A first attempt patched the `run-carrier` channel, which he does not read in the approach; it changed nothing and is not counted.

| Jet sweep | Arm | View age at decisions | Closest approach | Gap to reach (0.727 m) | Slowest speed after the miss | Distance at 6.0 s (whistle about 6.1 s) | Tackle |
|---|---|---|---|---|---|---|---|
| Right | Baseline | 0.233 s | 0.853 m at 3.25 s | 0.126 m | 4.51 m/s | 3.84 m | SS, +32.4 yd |
| Right | Fresher | 0 s | 0.782 m at 3.26 s | 0.055 m | 2.09 m/s | 5.83 m | WLB, +31.8 yd |
| Left | Baseline | 0.233 s | 0.853 m at 3.25 s | 0.126 m | 4.51 m/s | 4.27 m | SS, +33.4 yd |
| Left | Fresher | 0 s | 0.782 m at 3.26 s | 0.055 m | 2.13 m/s | 6.78 m | SS, +33.3 yd |

**Approach.** With fresh views the intercept target moves forward (3.033 s: 34.85 m against 34.43 m) and the closest approach falls by 0.071 m. It is still a near miss, outside the reach. So view lag explains part of the miss, not all of it. The rest is not identified; candidates are the near head-on geometry, the 0.117 s decision cadence, and turn limits. None is tested.

**Recovery after the miss.** In both arms the NB has to reverse direction. He slows while he turns (to 4.5 m/s, or 2.1 m/s in the fresher arm, which committed harder), the carrier runs on at about 7 m/s, and the gap grows to 6.8 to 8.3 m. He then reaches 9 to 10 m/s and closes, but is still 3.8 to 6.8 m away when the play ends. He gets no second contact. The rubric grades the recovery decisions "reasonable". The tackler and yards change by small amounts downstream; this is not evidence about tackle quality.

**Conclusion.** The near miss is reproduced. The causal hypothesis is weakened: stale views are a contributor, not a sufficient cause. No change to perception, reach or tackle odds is proposed from this result.
