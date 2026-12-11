# Player AI capability inventory (2026-12-11)

Engine read: `candidate/engine-changes` at `3d4a88c`. Read only. Same format as the
[QB cognition inventory](QB-COGNITION-INVENTORY-2026-12-10.md), which stays the QB record;
this file covers every other position. It is the AI side of the [position evaluation
inventory](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#position-evaluation-inventory-2026-12-11-g5)
(audit blocker G5). It reuses the Liquid AI records: [play audit format](LIQUID-AI-PLAY-AUDIT.md),
[remaining component sweep](LIQUID-AI-REMAINING-COMPONENT-SWEEP-2026-11-28.md),
[causal follow-up](LIQUID-STATE-CAUSAL-FOLLOWUP-2026-11-28.md),
[cognition clocks](INDEPENDENT-COGNITION-CLOCKS-2026-11-28.md) and
[local possession dispatch](LOCAL-POSSESSION-DISPATCH-2026-11-28.md).

"Split" is `engine/autonomous-run.js` for runs and `engine/autonomous/passing.js` for passes.
"Unified" is `passing.js` with `unifiedScrimmage` and `localPossessionDispatch`. Line numbers
are at `3d4a88c`.

## Result

Every position perceives through the same delayed, view-limited memory, and decides on a rated
cadence. Awareness (AWR on offense, PRC on defense) is the only rating that changes perception
and decision timing, and it does so the same way for every position. Position differences come
from the assignment, the controller branch and the body limits (SPD, ACC, STR, AGI). Skill
ratings act at contact and contest points (block, shed, tackle, catch, fumble), not in the
choice of what to do. There is no route, coverage (MCV, ZCV) or release rating in the schema.
Some split paths still steer from true positions; each is labeled in its diagnostic.

## Shared machinery (all positions)

| Part | What it does | Rated? |
|---|---|---|
| Field of view | 190 degree cone for role memory (`perception.js:234`), receivers and defenders (`passing.js:60`); QB 220 degrees | No |
| Sightlines | Bodies on the line of sight block the view (`observationVisibility`, `perception.js`) | No |
| Reaction delay | 0.158 s + (70 - rating) x 0.0026, held to 0.12 to 0.30 s in role memory (`retro-cadence.js:33`, `perception.js:211`) | Yes, AWR (offense), PRC (defense) |
| Memory | Samples every 0.10 s per target (`RoleMemory`); projects the last view forward with its old velocity; confidence decays | No |
| Decision cadence | 0.22 s at rating 1 to 0.08 s at 99 (`retroDecisionInterval`, `retro-cadence.js:5`) | Yes, AWR or PRC |
| Knowledge | Own assignment, own route or landmark, formation alignment. No opponent play call | No |
| Possession recognition (unified) | Each player forms a local hypothesis of who has the ball from delivered views, then takes a role: support, pursuit, recover or assignment (`possession-recognition.js:64`) | Through the delay |
| Body limits | Top speed, force, drive and lateral acceleration scale with SPD, ACC, STR, AGI (`autonomous-run.js:282`) | Yes |
| Contact skill | Block engagement strength from RBK, IBL or PBK with STR (`passing.js:297`); shed hazard compares PMV, FMV, BSH with PBK or RBK (`passing.js:665`) | Yes |
| Tackle | Forced-fumble draw (TAK, STR, closing speed against CAR), then a finish draw (TAK against BTK or ELU, STR, closing speed) (`passing.js:1510`, `:1610`) | Yes |

## By position

### RB

| | |
|---|---|
| Perception | Delivered views of the front through role memory (`rb-front` channel); views of threats after the catch |
| Knowledge | Called aiming gap, run side, check-release task, route |
| Decision policy | Shared runner policy (`runner-policy.js`): scores lanes from observed blockers and defenders, holds or switches a lane; a cut costs more for low AGI. Check-release: block a seen threat, else release (`check_release_read`). Carrier: steer away from seen threats (`passing.js:2151`) |
| Actions | Mesh, take the handoff, steer to the lane, cut, protect, release, catch, carry |
| Rating differentiation | AWR (read interval 0.075 to 0.16 s, delay, cadence), BCV (lane read skill), AGI (cut cost), CAR (fumble), BTK or ELU (break tackle), body ratings |
| Remaining limitations | Full-play lane choice is mostly not assessable (1 reasonable in 58). Ball security is only the fumble draw; no carry-hand or contact choice. Pursuit avoidance has no evaluator |

### FB

| | |
|---|---|
| Perception | Same as RB. Lead blocker reads threats ahead of the seen carrier (`lead-block-threat`, `passing.js:1829`) |
| Knowledge | Lead or block assignment |
| Decision policy | Lead block: nearest seen threat ahead of the carrier (`leadRunBlock`, `passing.js:1809`) |
| Actions | Lead block, protect, route, carry |
| Rating differentiation | RBK, IBL, STR, body ratings, AWR |
| Remaining limitations | No FB slot in any graded panel. `lead_block_target` is graded but not exercised |

### WR and TE (receiving)

| | |
|---|---|
| Perception | Ball flight through their own ball memory (190 degrees, 55 yd, `passing.js:2080`); defender views through role memory |
| Knowledge | Own route points (`routes.js`), screen release, block task |
| Decision policy | Run the route points in order; after an observed throw, steer to the estimated catch point (`receiver_ball_read`); contest only a recognized ball |
| Actions | Release, route steps, adjust to the ball, catch, block, carry |
| Rating differentiation | Body ratings shape the route path; AWR (delay, cadence); CTH with AWR in the catch chance (`contact-attempts.js:62`); RBK for blocks |
| Remaining limitations | No route rating: all receivers run the same route points, so route quality differs only by body limits. No leverage or release choice against press. No route evaluator. Catch contest fired 2 times in 34 responsibility rows |

### TE (blocking) and OL (LT, LG, C, RG, RT)

| | |
|---|---|
| Perception | Pass protection: seen rushers in the protection area (`protection_target`, memory). Run: named or zone-track target from memory (`shared_run_block`, `passing.js:1860`) |
| Knowledge | Block, zone block, pull, combination or protection area |
| Decision policy | Rank opposing targets (`rankBlockTargets`, `passing.js:550`), engage a seen target, hold the landmark when none is seen. Authored combination blocking for a shared first-level threat (`withCombinationBlocking`) |
| Actions | Pass set, engage, drive, release to the second level, pull. C: physical snap (`resolvePhysicalSnap`) |
| Rating differentiation | PBK, RBK, IBL with STR (engagement), body ratings, AWR. The snap has no rating |
| Remaining limitations | Engaged decisions are a fixed drive or hold; the independent rubric skips them (35% to 40% of OL decisions). No leverage, hand or recovery choice. Pull and combo have no unified witness. Snap accuracy is not modeled as a skill |

### DL (LEDGE, LDT, RDT, REDGE)

| | |
|---|---|
| Perception | QB through memory or a landmark (`pass_rush_read`); run carrier through local recognition (unified) or the run read (split) |
| Knowledge | Rush lane (inside or outside), gap |
| Decision policy | Pass: rush the seen QB, keep outside leverage on an outside lane (`rushPasser`, `passing.js:1692`). Unified run: attack the gap landmark "without reading the opponent play call" (`passing.js:2214`), then after recognition fit or pursue (`local_front_fit`). Split run: gap fit after a PRC read delay (0.16 to 0.35 s, `autonomous-run.js:655`). Engaged: try to shed, push toward the gap |
| Actions | Rush, fit, shed, pursue, sack on contact, tackle |
| Rating differentiation | PMV, FMV, BSH (shed), TAK, STR, body ratings, PRC |
| Remaining limitations | No rush move choice; the move ratings act only in the shed hazard. No contain evaluator. The rubric skips 54% to 66% of DL decisions as engaged. No NT or base-front slot in the panel |

### LB (MLB, WLB)

| | |
|---|---|
| Perception | Role memory; run read; ball flight (recognition delay from PRC, 0.08 to 0.30 s, `passing.js:2235`) |
| Knowledge | Gap fit, man target, zone landmark, blitz lane |
| Decision policy | Fit the gap or attack a seen threat (split `front_fit`; unified after recognition); man: track the seen target or search from the assigned landmark; zone: hold the landmark and break on the seen ball; pursue with a PUR lead |
| Actions | Fit, cover, blitz, break on the ball, contest, pursue, tackle |
| Rating differentiation | PRC (reads, recognition), PUR (pursuit lead and delay), TAK, STR, BSH, body ratings |
| Remaining limitations | On unified runs, LBs that start in man or zone fit only after recognition (MLB had 0 unified fit samples). No coverage rating |

### CB and NB

| | |
|---|---|
| Perception | Man target through memory (`man_coverage_tracking`); ball through own ball memory; carrier through run support views |
| Knowledge | Man target slot, zone landmark, run support responsibility (force, alley, deep) |
| Decision policy | Man: follow the seen receiver, search from the landmark when unseen; zone: landmark, then break on the seen ball; run support: open-field intercept to a lead target from the seen carrier (`run_pursuit_geometry`) |
| Actions | Cover, break, deflect or intercept, force, pursue, tackle |
| Rating differentiation | PRC (recognition, and in the deflection and interception chances, `passing.js:1358`), PUR, TAK, body ratings |
| Remaining limitations | No MCV or ZCV, so coverage skill differs only by PRC and body. No leverage evaluator. The jet sweep NB pass-by still occurs (0.853 m against a 0.727 m reach); the intercept target uses a 0.233 s old velocity ([pursuit revisit](ROLE-TRAJECTORY-AUDIT-2026-11-30.md#revisit-2026-12-11-g5)) |

### S (SS, FS)

| | |
|---|---|
| Perception | As CB |
| Knowledge | Deep or underneath zone, alley or deep run support |
| Decision policy | As CB; deep support keeps depth until the carrier passes the first level |
| Actions | As CB |
| Rating differentiation | As CB |
| Remaining limitations | No threat-priority logic beyond the zone landmark and the seen ball. Deep responsibility has no evaluator |

### Special teams

| Position | Perception and decision | Rating differentiation | Remaining limitations |
|---|---|---|---|
| K, P | Aim at a target (`special_kick_aim`); no in-play decision | KPW (power), KAC (accuracy) (`special-teams.js:252`, `:1006`) | Intended against actual flight is not graded per kick |
| LS, holder | Ordered snap, hold, release | None | No delivery accuracy model |
| KR, PR | Own ball memory (`ratedReactionDelay`, `special-teams.js:303`); fair catch; return lane from seen threats | CTH, AWR (catch, fair catch), body ratings | Thin graded samples |
| Coverage | Lane, then pursue the seen returner | TAK (tackle reach, `special-teams.js:727`), body ratings, AWR | None in the graded panel |
| Return blockers | Engage a coverage player | RBK, IBL, BSH, STR | No evaluator |

## Reads of true positions (split paths)

These are labeled in their diagnostics. They are known limits, not hidden reads.

| Where | What | Used on graded calls? |
|---|---|---|
| `passing.js:2195-2207` | After a catch on the split pass loop, defenders pursue from the true carrier position (`possession_pursuit`, `target_source: 'live_carrier_truth'`) | Yes: 616 samples (post-catch and turnover phases) on split pass executions in the panel |
| `passing.js:1800-1804` | Turnover return pursuit from the true carrier (`live_carrier_truth`) | When a turnover happens |
| `passing.js:2315` | A zone defender at his landmark faces the true QB position; the facing turns his heading, which sets his view cone | Yes, zone shells |
| `passing.js:858`, `:1705`, `:1975` | QB read, rush target and protection read use truth only for calls without assignments (`live_truth`, `live_qb_truth`, `live_rusher_truth`) | No (lab calls have assignments) |
| Special teams | Global lifecycle phase for scheduling (causal follow-up) | Scheduling only |

The independent rubric grades `possession_pursuit` against the defender's estimate, while the
command came from truth. So those grades say nothing about a pursuit decision.

## Gaps against the evaluation framework

1. Decision choice is not rated for any position. Awareness changes only timing. A high and a
   low rated player choose the same way when they see the same thing.
2. Engaged players (OL, DL) have a fixed engaged policy and no evaluator.
3. Receivers have no route or release skill; defenders have no coverage skill.
4. Split post-catch pursuit steers from truth. Unified does not.
5. Positions with no witness: FB, NT, base-front LB, pull, return blockers.

No change is proposed here. Owner direction of 2026-12-11: report before further
implementation.
