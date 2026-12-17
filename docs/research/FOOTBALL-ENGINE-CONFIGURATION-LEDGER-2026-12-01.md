# Football engine configuration and comparison ledger — 2026-12-01

## Approval and recovery ledger (2026-12-15)

This section is the one record of what the owner approved, what runs today and what the recovery did. It covers Gridiron Physics and Legendary Picks (LP), December 1 to 15, plus older decisions that still bind. Update it when a decision or a mechanism changes. Do not start a second ledger.

Rules for reading it:

- An agent report is never approval. A commit on `dev` is never approval by itself.
- "Pasted" means the owner sent the text as a direction, but someone else may have written it.
- A quote marked "not in server logs" comes from the owner's December 15 review. The original was not found on the server.

| Label | Meaning |
|---|---|
| Research | The owner allowed an investigation or experiment |
| Build | The owner asked for a mechanism or a repair |
| Result | The owner accepted the result |
| Integrate | The owner allowed the merge into the named place |
| Rejected, Deferred | As the words say |
| Unconfirmed | No decision was found. This is not a rejection |

### Engine adoption

| Change | Owner's words | Labels | Where it runs |
|---|---|---|---|
| Unified engine as the default | 11-28 22:33: "Yes, we should make the unified scrimmage runtime the default for the research engine." 12-15 11:53: "Goal: the unified executor becomes the one engine for Autonomous and Playable" | Build, Integrate (dev) | Autonomous, Playable inside zone and LP. Saturday still uses the split engine (see open items) |
| Expanded engine `402de95` | 12-12 15:42: "merge dev into main" | Integrate (dev, main) | dev, main |
| Candidate engine `9eb885f`, PR #40 | 12-13 06:47: "merge it in". 12-13 06:50: "merge dev to main" | Integrate (dev, main). Not an LP repin | dev, main |
| Three permanent modes | 12-12 decision in `AGENTS.md` | Build, Integrate | dev, main |
| Unified part 2, existing mechanisms | 12-15 14:11: "can we so part 2 now". 12-15 14:14 (pasted): resume Part 2 from existing shared parts | Build (dev). Suspended by the recovery order | dev |
| Remove research-only gates | 12-15 12:49 (pasted): "Football capabilities are artificially classified as research-only." 12-15 12:50: "fix each and push a report when done" | Build, Integrate (dev) | dev |

### Mechanisms

| Mechanism | Commits | Owner's words | Labels | Found | Recovery action | Guard in CI |
|---|---|---|---|---|---|---|
| Tackle contact repair: short stumble, one assist, real contact speed | `0548deb` | Part of the adopted expanded engine | Integrate (dev, main) | **Regressed on dev.** Power O, jet sweep and pitch moved to the unified engine in `0b6e4ea`, which never had it | Restored on the unified engine. Tackle odds not changed | `run-contact-regression`, `effective-configuration` |
| Momentum exception | `cbb2108`, PR #44 (closed, not merged) | 12-13 07:18: "Fix zone blocking first, then the momentum exception. Both need fixing". 12-13 08:00 (pasted): "Correct #44 against the actual NFL rulebook." | Build. The PR itself was not accepted | Not on dev | Finished: no 5 yard limit, 1 yard placement, pitches, interceptions, fumbles, both engines, both directions, next possession, LP | `momentum-exception`, `goal-line-momentum-execution`, LP `test_goal_line_rulings` |
| Combination blocking: double team and climb | `7f2a7bd`, `9cd9613` | Part of the adopted expanded engine. Named in the recovery order | Integrate (dev, main) | Worked on split only. The unified engine stopped with an error | Both engines now use one shared rule. Power O declares the pair since `798af94`, on the Autonomous page. In LP only the opt-in research selection `--expanded-run-policy` reaches it. The ordinary launcher does not. Inside zone has single blocks | `zone-blocking-regression`, `double-team-call`, `effective-configuration` |
| Run recognition is kept | `59439db`, corrected by `390e615` | 12-12 22:47: "yes push, and build the repair". 12-12 23:08: "Rerun the affected suites and merge once verified." | Build, Integrate once verified. No separate result approval | On dev, works | Kept | `autonomous-carrier-latch`, `local-possession-recognition` |
| Attack a stalled runner | `b448489` | 12-12 23:08: "proceed immediately with the separately authorized stationary-carrier repair in both executors" | Build. No separate result approval | On dev, works | Kept | `front-fit-rule`, `live-repair-witnesses` |
| Zone blockers skip a held defender, PR #43 | `7730b11` | 12-13 07:18, as above. 12-13 08:00 (pasted): "Merge #43." | Build, Integrate (dev) | On dev, works on the split engine. The unified engine has its own older check for the same thing, and it works on normal plays | Kept | `zone-blocking-regression` |
| QB: route-aware anticipation | `1e97b97` | 12-11 07:20 (pasted): "Implement route-aware receiver anticipation." Then PR #40 | Build, Integrate (dev, main) | On dev, works | Kept | `autonomous-route-anticipation` |
| QB: full flight-time lead | `943a7d4` | 12-11 02:26: "Retain the full-flight lead improvement." Then PR #40 | Result, Integrate (dev, main) | On dev, works. Since `1e97b97` the full flight time is applied along the called route | Kept | `autonomous-route-anticipation` |
| QB: reads by observation, not a fixed timer | `6c4d54f` | 12-10 23:13, then PR #40 | Build, Integrate (dev, main) | On dev. A fixed minimum delay before the throw remains. It is a separate mechanism | Kept. See open items | `autonomous-qb-progression` |
| QB: nearest defender in the lane | `732d89e` | 12-11 18:09: "G2: Accept the scoped lane-estimation repair on the candidate branch." Then PR #40 | Result, Integrate (dev, main) | On dev, runs. On the unified engine it changed no decision in 60 normal plays, because the QB almost always chooses the same receiver (open item 2). On RB screens it changes the play | Kept | `autonomous-lane-risk` |
| Observed carrier and pass events are kept | `968679b`, `5e73339` | 12-11 22:25: "Retain R1 on the candidate branch. No promotion yet." Then PR #40 | Result, Integrate (dev, main) | On dev, works | Kept | `local-possession-recognition` |
| Physical QB release | `0fb2200`, turned off by `88a635d` | 12-15 20:12: "Recover and evaluate the work we already completed against the current engine." | Build, Research. Result not approved | In the code, off | Evaluated. Stays off (see below) | `effective-configuration` and `playable-effective-configuration` fail if the mode changes |
| Physical snap | `a0abda7` | Part of the adopted expanded engine | Integrate (dev, main) | On in both engines | Kept | `autonomous-playbook-capabilities`, `effective-configuration` |
| Pitch, PR #41, and measured contact | `ba27e3f`, `7850703`, `cb6b400` | 12-15 18:51 (pasted): "Replace fabricated pitch acquisition geometry with actual measured contact evidence." | Build, Integrate (dev) | On dev, works | Kept | `autonomous-pitch-regression`, `live-repair-witnesses`, `effective-configuration` |
| Player identity | `275f61d` | 12-15 12:50, as above | Build, Integrate (dev) | On dev, works | Kept | `autonomous-results`, LP bridge checks |
| Forward progress | `55ed321`, `fd9d9de` | 12-12 18:01 (pasted): "Adopt forward progress as a legitimate football rule." | Build | On dev, main. On the live unified engine, 112 tackles had the ball spot within 0.07 yd of the most forward point while wrapped | Kept | `film-room-acceptance` |
| Saturday, PR #37 | `9372442` | 12-15 13:17: "merge gridiron ohysics pr 37 into dev in the emantime" | Integrate (dev) | On dev | Kept | `test:saturday` |
| Smooth catch: the ball is drawn in from the real contact point | catch part of `75d7fe5`, `83b357c` | 12-15: "Yes, add the recognition fix and recover smooth catch acquisition." 12-15, asked to accept the repair and push it if every check passed: "yes, push it to dev then main if it passes" | Build, Result, Integrate (dev, main) | Not on dev. The ball jumped to the body in one step | Rebuilt. Largest ball step, median of 60 catches: 1.33 m before, 0.14 m after. The catcher is the same on 160 of 160 plays. Alone it hid catches from other players, so it goes in only with the next row. | `catch-continuity` |
| Recognition of the act of catching | new | 12-15: players must be "capable of recognizing the act of catching a football, not just identifying a ball already settled into a carrying position." 12-15, asked to accept the repair and push it if every check passed: "yes, push it to dev then main if it passes" | Build, Result, Integrate (dev, main) | Players knew only a ball at rest on the body | A player sees the path break at a body, then sees the ball stay there without falling freely. Both looks are his own and delayed, and both come after the catch. No true state, no broadcast. In 112 plays with 80 incompletions and 77 tipped passes there was no false catch. On passes, defenders still know 0.09 s later than with the old jump, and somewhat fewer players see the catch. The first version knew pitches 0.24 s too early; `catch-recognition-timing`, asked for by the owner, guards that. | `catch-recognition`, `catch-recognition-timing`, `goal-line-momentum-execution` |
| CMU throwing animation | `eab6b18`, original version | 12-03: original accepted for merge. The version with the larger correction is excluded (not in server logs) | Result, Integrate (main) | On dev, main | Kept | `qb-cmu-motion-library` |

### Not activated

| Change | Commits | Labels | Reason |
|---|---|---|---|
| Throw power in ball flight | `829e405`, `028be57`, experiments `0894a8f`, `5a090b1` | Build (12-01: "focus on integrating the throwing whatever you said attribute into the actual physics", not in server logs). Merge of the mechanism approved 12-15 ("yes"). 12-15: "Do not call throw power integrated if the mechanism exists but no normal execution path activates it." | The mechanism is on both engines, with test `qb-throw-power`. **Not integrated: no normal path gives it a rating.** `pipeline/ratings.py` computes `THP` and then leaves it out, and the LP bridge does not pass it. 84 plays without `THP` are identical, which proves backward compatibility only. On December 1, `THP` 95 alone raised interceptions from 6 to 12 on 74 selected calls (shared snapshot), and a defensive lineman intercepted a low pass. Replayed on 12-15: the same lineman interception still occurs on the archived call. On the unified engine, the same 74 setups with `THP` 82 have 28 passes hit at the line, against 21 without. One LP game with real ratings (90 and 87), through a local change that is not pushed, had 36 of 100 against 16 of 102. 12-15: "keep throw power off". The 18 to 27 m/s scale is a placeholder |
| Deflection timing | deflection part of `83b357c` | Build and evaluate. Adoption unconfirmed | Kept out. The hand was still 93 cm from the ball |
| QB decision attributes | `8b60808` | Build (12-01, not in server logs). Exact version not accepted | Not merged |
| Playable full game, PR #38 | `feat/playable-full-game` | Excluded by the owner on 12-15: "Do not touch feat/playable-full-game (PR #38) and do not merge it anywhere." | Not touched |
| Line to gain guard | `009dff5` | Superseded | `934b1a7` returned the wire to absolute coordinates, so the older guard is correct |
| Outside zone and other new runs | research branches | Deferred | Part 2 is suspended |
| Whole engines `8e5e02b8`, `0fb22006` | archive | Rejected as complete configurations on 12-01 | Their single mechanisms are judged one by one above |

### Physical QB release, evaluated on 2026-12-15

Same plays, same seeds, current engine, 48 plays for each concept (man and zone, both directions). Catches and yards are not used for acceptance.

| | Timed (on) | Physical (off) |
|---|---|---|
| Snap to release | 0.84 s on nearly every play, 1.33 s on play action | 0.66 s on every play, 0.91 s on play action |
| Receiver choice | One receiver on 44 to 48 of 48 plays in each concept | The same receiver on 48 of 48 plays in each concept |
| Failed plays | 0 | 0 |

The physical arm motion runs, but the decision is fixed before the motion starts. Receiver, aim and pressure do not change during it. It does not meet the decision part of its own acceptance, so it stays off. The timed mode has the same weakness in a smaller form. Reproduce the physical arm with `simulatePhysicalActionScrimmage`.

### Legendary Picks

| Change | Commits | Labels | Found | Recovery action |
|---|---|---|---|---|
| December 9 and 10 `v1-complete` repairs: legal placement, roster replay, groupings a roster can fill, possession checks | `7d7da7a`, `ae68ac7`, `c7f5b10`, `183fb87` | Integrate (`v1-complete`, owner message 12-09 18:49). 12-14: restore the whole model family on dev | **Missing on dev.** The 12-14 restore copied an older folder | Merged into the integrated copy with their tests |
| Unified bridge, identity, roles and stats | `50988bdd` to `6547425a` | Build, Integrate (dev), 12-15 | On dev | Kept |
| Goal-line rulings on fumbles and pitches | new | Part of the momentum order | LP refused these touchbacks | Added, tested with real engine records |
| Engine settings check | new | Recovery order: "Do not accept executor identity alone as proof of behavioral configuration." | Only the engine name was checked | LP now checks the QB release mode too |
| Frozen `v1-complete` pin `bd13a9ac` and engine pin `2e8b5a5c` | | No repin was approved | Not changed | Not changed |

### Where `PUR` stopped working

Measured on 2026-12-15. Same calls and seeds, every player with `PUR` 5 and then 95, nothing else changed. A play counts as changed when its events or result differ.

| Commit | What it did | Split plays with a catch that changed | Plays with a lost ball that changed |
|---|---|---|---|
| `80cd627`, `1747e36` (10-25) | First use of `PUR`: run support, the pursuit delay and the pursuit lead | | |
| `b42fc85` (10-25) | Rewrote run support without `PUR`. From here it does nothing in the run engine | Runs: 24 of 24 before, 0 of 24 after | |
| before `2128a6f` | Delay and lead both used `PUR` | 27 of 27 | 1 of 1 |
| `2128a6f` (11-28 10:09) | Moved pursuit to delayed observations. Kept `PUR` in the lead. Moved the delay to `PRC` or `AWR` | 22 of 27 | 1 of 1 |
| before `9044efc` | | 10 of 10 | 1 of 1 |
| `9044efc` (11-28 13:57) | **After a catch, the intercept point replaced the lead.** The `PUR` line is still calculated, but its value is not used | **0 of 10** | 1 of 1 |
| `b007103`, default since `ce71c65` (11-28) | **The unified engine got its own pursuit code, which never calls the function that reads `PUR`** | | Same engine today: older unified kernel 2 of 2, live kernel **0 of 4** |
| `729c6f9` (12-01), `8447d75` (12-10) | The rollback brought `PUR` back for nine days. The restore removed it again | 18 of 18, then 0 of 12 | 2 of 2, then 2 of 2 |

So `2128a6f` did not break it. `9044efc` did, for pursuit after a catch, and `b007103` did, for all pursuit on the unified engine. Today 0 of 256 plays change over all 16 calls on the Autonomous page. The code in `passing.js` still works in two places: pursuit after a lost ball on the split engine, which RB screens and Saturday passes use, and split calls without assignments. The earlier text of this ledger named `2128a6f` and said "any live play". Both were wrong.

Both commits were engine work inside the expanded engine. No owner message approves or rejects the loss of `PUR`.

### `PUR` repair

The owner ordered it on 12-15: restore `PUR` in the pursuit mechanism that exists, keep observation, leverage and intercept geometry, no old algorithm and no tackle bonus.

`PUR` now sets the share of the true intercept lead that a defender takes (`pursuitLead` in `perception.js`). The scale is the engine's first `PUR` lead, divided by its value at 99: 0.71 at `PUR` 5, 0.83 at 50, 0.92 at 75, 1 at 99. A player with no rating keeps the full lead. It changes the aim point only. Top speed, sight, delay and tackle odds do not change. A closer aim point can slow a defender inside about 2 m, because the steering rule brakes near every aim point.

- 512 matched plays for each value, all complete. `PUR` 5 to 50: first contact 0.053 s sooner (standard error 0.017). Above 50 there is no clear trend. The change in yards is inside the noise.
- Guard: `pursuit-rating-witness` in `test:recovered`. It fails when run support or open field pursuit loses the rating.
- Not changed: the fixed lead of 0.32 s in the front fit check, and the split run engine.
- `effective-configuration`: jet sweep seed 12 added for the assisted tackle. Seeds 1 to 8 kept.
- `saturday-athletes`: the protect pose is now checked against the hold, not at 4.0 s. The receiver's path is the same to the centimetre until frame 121. The safeties and corners take other angles from frame 72, and the hold starts at frame 121 and not 120. Three deliberate breaks of the animation all fail the test.
- `autonomous-retro-ratings`: the old reaction time check is replaced, by the owner's order of 12-15. `PRC` and `AWR` set the reaction. The test now checks that the first pursuit decision `PUR` changes has the same defender, moment, sight and delay, and another aim point. It fails without the repair. It is now in `test:recovered`.
- `power-o-viewer-regression` is contact-aware, by the owner's order of 12-15. In the default inside zone a missed tackle changes the runner's velocity by 7.3 m/s in one tick, and his body is more than 60 degrees off for 5 ticks. `dev` without `PUR` has this in 2 of 128 plays. The test skips no frame: each bad frame needs a measured hit, the body must then turn back at its full rate, and it must be in line in time. He recovers in 0.09 s. A runner who cannot turn back fails the test.

### Lost when runs moved to the unified engine

Found by comparing the behaviour of both engines on the same calls. Each item is on the split engine. All are repaired: see "Recovered run regressions". The numbers here are from before the repair.

| Behaviour | Added in | Lost in | Split | Unified |
|---|---|---|---|---|
| Jet runner is in motion at the snap | `7dceef2` (11-28) | `0b6e4ea` (12-15) | 7.6 m/s at the snap, ball at 0.16 s | Stands still, ball at 1.30 s |
| The man defender follows the motion | `b37f30b` (11-28) | `0b6e4ea` | Yes | No code |
| Jet sweep and pitch go around the end | `7dceef2` | `0b6e4ea` | Cross the line 9.8 and 9.0 yd outside the center | 2.5 and 3.4 yd. They use the inside zone lane rule |
| A run block is shed against `RBK` | `80cd627` (10-25) | Inside zone `a0f4ce0` (11-28). Power O, jet and pitch `0b6e4ea` | Base rate 0.12 a second, `RBK` | Base rate 0.34 a second, `PBK`, as in pass protection |

The owner's 11-30 report of the viewer says "Includes pre-snap jet sweep motion".

### Recovered run regressions

Commits in the last two columns are by the recovery of 12-15. Every test is in `test:recovered`, which CI runs.

| Behaviour | Original | Disconnected by | Recovery | Permanent test |
|---|---|---|---|---|
| `PUR` in pursuit | `80cd627` | `9044efc`, `b007103` | `aa44fc9` | `pursuit-rating-witness`, `autonomous-retro-ratings` |
| Run blocks are shed against `RBK` | `80cd627` | `a0f4ce0` (inside zone), `0b6e4ea` (power, jet, pitch) | `8640d99` | `run-block-rating-witness` |
| Blockers may go past the line at once on a called run | `80cd627` | `a0f4ce0`: the RPO line limit of `7f2a7bd` was applied to every run | `2bc2b4e` | `run-block-rating-witness` |
| Jet motion before the snap | `7dceef2` | `0b6e4ea` | `d47c72e` | `outside-run-witness`, `effective-configuration` |
| The man defender follows the motion | `b37f30b` | `0b6e4ea` | `d47c72e` | `outside-run-witness` |
| Jet and pitch press the edge | `7dceef2` | `0b6e4ea` | `d47c72e`, `889bc9b` | `outside-run-witness`, `effective-configuration` |
| Double team and climb in a play that is called | `7f2a7bd`, `9cd9613` | Never connected: no play declared a pair | `ded44b6` (engine), `798af94` (Power O) | `double-team-call`, `effective-configuration` |

- **Run blocks.** Grip and shed now use one rule for what a run block is: a zone track, a pull, an RPO track or a named target. `RBK` alone changes run blocks, `PBK` alone changes pass protection, in matched plays of inside zone, inside zone with a double team, power, jet, pitch, two passes and play action. On an RPO the line uses `RBK` when the quarterback gives and when he passes, because the line runs the same tracks either way.
- **Weak climb, the cause.** A blocker cannot see the handoff behind him, so he stayed in the "before the exchange" state and his aim point was held 0.45 yd past the line. He turned back while the linebacker was ahead of him. The limit is for an RPO, where a pass is still possible. It now applies only there. 96 matched inside zone plays with a double team: the climber blocks a linebacker in 58%, before 14%. Nothing forces the block.
- **Not taken:** the same change for the drive of a blocker who is already engaged. It left both edge defenders free far more often. See "RPO conditions in ordinary runs".
- **Jet motion.** The runner, his speed (7.6 m/s at the snap) and the handoff time (0.16 s) are the same as on the split engine. The clock is negative before the snap and 0 at the snap, so the play time does not change.
- **Man defender.** The rule is the same as on the split engine. The test puts him where he can see the motion, and he follows it. **Known limitation:** on nickel, the only front the live engine admits, he starts behind his linebacker and the line and does not see the motion. So he does not move before the snap there. The split engine did the same. That does not show that the behaviour is correct. It is not repaired in this recovery, by the owner's order. See open item 13.
- **Outside path.** The runner presses toward 8.5 yd. He turns upfield at 7 yd of width, when he is past the line, or when a free defender he has seen closes the edge. In the last case he uses the inside lane reads of the unified engine. In 64 default plays the edge was never closed. No crossing distance is forced.
- `effective-configuration`: jet and pitch no longer need `lane_read`, and need the motion and the turn. The old outside run never made an inside lane read. `outside-run-witness` stages a closed edge and needs the read there. Pitch seed 25 added for the assisted tackle. Seeds 1 to 8 kept.
- **Double team.** It is a blocking assignment in an existing play. In Power O the play-side guard and tackle double the defensive tackle, and the offensive tackle then goes to his linebacker. Inside zone has single blocks unless the call declares the pair on a front that fits. No call does that yet.
- **Legendary Picks, expanded execution only.** This game shows that the expanded research selection can run these plays in a full game. It does not show ordinary LP integration. The maintained launcher `run_smoke_all.py` passes no unified engine and no `--expanded-*` option, and `v1-complete` stays on the ordinary engine `2e8b5a5c`. JAX at CHI, seed 300001, on `798af94`: valid, JAX 37, CHI 25, 172 plays. 17 double teams, 16 climbs and 16 jet motions. The same game before had none.

#### Run contact: each part, and the parts together

The old witness needs two contested results in one play: a missed tackle and a released defender who reaches the runner. After the repairs jet sweep stopped showing both. The mechanic is not lost. The coincidence is.

Matched plays, 60 for each concept, all complete. Before is `79af483`, after is `361f751`.

| Count | Inside zone | Power O | Jet sweep | Pitch |
|---|---|---|---|---|
| Men who missed a tackle | 24 → 23 | 34 → 28 | 30 → 22 | 36 → 42 |
| Of these, men who made contact again later | 9 → 8 | 5 → 14 | 6 → 3 | 15 → 9 |
| Block releases | 220 → 145 | 130 → 98 | 199 → 137 | 224 → 142 |
| Released men who later made tackle contact | 8 → 5 | 0 → 1 | 15 → 0 | 14 → 3 |
| Plays with a miss and such a released man | 6 → 5 | 0 → 1 | 6 → 0 | 7 → 3 |

- Releases fall because run blocks are now shed at the `RBK` rate. That is the repair.
- On jet sweep no released man made contact with the runner in these 60 plays. The staged check shows that he is still allowed to on jet sweep.
- `run-contact-regression` stages each part on the live engine, on jet sweep and inside zone. A blocked man who touches the runner makes no tackle contact. The same man, once released, makes it on the next step. A man who missed waits 0.24 s and then makes it again.
- The natural witnesses stay: all the earlier calls, and inside zone left `30004`, which shows the parts together in one play.

#### RPO conditions in ordinary runs

Every RPO condition in `engine/autonomous/passing.js` was read. Three reached called runs. One is repaired.

| Condition | Effect on a called run | State |
|---|---|---|
| Line limit of 0.45 yd past the line | A blocker could not climb | Repaired, `2bc2b4e` |
| A blocked man is driven toward 0.35 yd, not 2 yd, until the blocker sees the handoff | Short drive early in the run | **Open.** Measured, not changed |
| A zone blocker ignores a linebacker deeper than 3.7 yd. The split run engine used 5 yd | Fewer linebackers to choose from | **Open.** Measured, almost no effect |

These are limited to RPO and are correct: the read of the key defender, leaving the key defender unblocked, release eligibility, the pass branch and the mesh time. The names `rpo-zone-track` and "advance RPO give" also show in called runs. They are only labels.

96 matched plays for each cell. Each row removes one condition in a scratch copy. The short drive is the only condition removed here for every row. The 3.7 yd range was measured only on the rows where it changed anything.

| Measure | Concept | Now | Short drive removed |
|---|---|---|---|
| Blocker is between the defender and the runner | Inside zone | 37% | 54% |
| | Jet sweep | 58% | 67% |
| | Pitch | 46% | 46% |
| Play-side tackle is free after the handoff | Inside zone | 21% | 16% |
| | Jet sweep | 17% | 35% |
| | Pitch | 19% | 42% |
| Free defenders within 5 yd when the runner reaches the line | Inside zone | 2.0 | 2.5 |
| | Jet sweep | 0 | 0.25 |
| | Pitch | 0.24 | 0.32 |
| Handoff to first contact (s) | Inside zone | 2.29 | 1.74 |
| | Jet sweep | 3.08 | 3.44 |
| | Pitch | 2.92 | 2.64 |

Range removed (3.7 yd), measured: inside zone linebacker blocked 48% → 47%, free at the line 1.98 → 1.98. Jet sweep sheds 2.83 → 2.80, free at the line 0 → 0. Pitch leverage 45.5% → 46.9%, free at the line 0.24 → 0.24. Nothing else was measured for range.

On inside zone the longer drive leaves the left edge defender free in 44 plays, now 10, and the right edge defender in 48, now 0. So the drive limit is a leak, but its removal alone makes other parts of the block worse. It needs its own decision.

On inside zone the longer drive leaves the left edge defender free in 44 plays, now 10, and the right edge defender in 48, now 0. So the drive limit is a leak, but its removal alone makes other parts of the block worse. It needs its own decision.

Power O, 96 matched plays, all complete. Both columns have the run block and climb repairs.

| Measure | Single blocks | Double team |
|---|---|---|
| Play-side tackle is free after the handoff | 22% | 9% |
| Two blockers are on him | 0 | 44% |
| Sheds in a play | 1.0 | 1.4 |
| A block lasts (s) | 1.34 | 1.46 |
| A partner climbs | 0 | 20% |
| The climber blocks a linebacker | 0 | 15% |
| Free defenders within 5 yd when the runner reaches the line | 2.9 | 2.9 |

The tackle climbed every time he saw the linebacker in range (24 plays checked). In the other plays his view was blocked, or the linebacker had dropped 7 yd or more in zone coverage.

### Run block repair and double teams, each alone and together

96 matched inside zone plays for each column, all complete. Yards are not used.

| Measure | Neither | Run block repair | Double team | Both |
|---|---|---|---|---|
| Sheds in a play | 4.6 | 2.1 | 4.5 | 2.2 |
| A block lasts (s) | 1.30 | 1.88 | 1.29 | 2.07 |
| Blocker is between the defender and the runner | 32% | 36% | 35% | 40% |
| Play-side tackle is free after the handoff | 34% | 18% | 26% | 14% |
| Play-side tackle is moved (yd) | -0.13 | -0.17 | 0.33 | 0.24 |
| A partner climbs | 0 | 0 | 69% | 94% |
| The climber blocks a linebacker | 0 | 0 | 13% | 15% |
| Runner reaches the line | 86 of 96 | 88 | 80 | 95 |
| Middle linebacker free and within 5 yd at that time | 70% | 70% | 70% | 75% |
| Weak linebacker free and within 5 yd at that time | 42% | 42% | 48% | 48% |

- The run block repair does its own job. The double team does its own job at the first level: only it moves the tackle back.
- Together, the pair climbs almost always but seldom reaches the linebacker. This table is from before the climb repair. See "Weak climb, the cause".
- In inside zone the pair is part of the call (`doubleTeam` in the viewer call, `double_team` on the server). The default is single blocks. A front that does not fit gives an error.

### Ratings: from the pipeline to a decision

`scripts/research/rating-use-audit.mjs` runs real Legendary Picks calls with real ratings. One rating of one position group goes to 5 and then 95. Up to 16 runs and 16 passes for each, so a rare effect can be missed.

| Rating | Pipeline | Engine | Result |
|---|---|---|---|
| `SPD` `ACC` `AGI` `STR` | Yes | Body physics | Works in all groups |
| `AWR` | All players | Offense decisions | Works for offense. No direct effect for defenders: see below |
| `PRC` | Defenders only, 60% `AWR` and 40% production | Defense recognition | Works for defenders |
| `PBK` | Yes | Blocks and sheds | Works. It also controlled sheds on runs until `8640d99` |
| `RBK` | Yes | Engagement strength on runs | Works for grip and, since `8640d99`, for sheds |
| `IBL` | Copy of `RBK` for backs and receivers. Mean of `PBK` and `RBK`, plus 1, for linemen | Field goal protection: the shed chance reads it first. Run blocks and returns: used only when `RBK` is missing | Works in field goals. No effect on scrimmage plays |
| `TRK` | Ball carriers | **No code has ever read it** | No effect, and never had one. LP describes it as "returner contact resistance and leg drive", which is not true. `BTK` and `STR` do that work |
| `BSH` `PMV` `FMV` `TAK` `PUR` | Defenders | Shed, tackle, pursuit | Work |
| `BTK` `ELU` `BCV` `CAR` `CTH` | Ball carriers | Tackle odds, lane, catch, fumble | Work |
| `THA` | QB | Throw error | Works |
| `THP` | QB | Off, by the owner's order | Not sent |
| `CIT` | Receivers | Accepted, no reader | Not sent |
| `RTE` `SPC` `MCV` `ZCV` `PRS` `POW` `RET` `STA` `INJ` `JMP` | Yes | No reader | Calculated and not sent |

**`AWR` and `PRC`.** The split is by design in the code. No owner message about it, or about `IBL` or `TRK`, was found before 12-15. The first engine (`80cd627`) read `PRC` for defenders, with `AWR` as the reserve, and `AWR` for the runner. `retro-cadence.js` has the same rule in one place, and `pipeline/ratings.py` gives `PRC` only to defenders, built mostly from `AWR`. So `AWR` still reaches a defender through `PRC`.

### Release height

Finding of 2026-12-15. Research only. The owner ordered: "Do not modify release height, body collision geometry or throw-power activation yet." The next step is also the owner's: evaluate it "using existing QB physical geometry, throwing motion and ball-flight mechanisms together", not as "another isolated hardcoded parameter".

- The ball leaves at a fixed height of 1.45 m (`preparePassLaunch` in `passing.js`), or 1.4 m for a throwaway. The quarterback is 1.88 m tall.
- A body is a solid post of its full height plus 0.11 m. For a lineman that is 2.07 m. In the two contacts read in detail, the ball was at 1.95 m.
- Origin: `1747e36` (10-25) added the fixed height and gives no reason. `15982a4` (11-28) added the check that a pass can hit any body. `729c6f9` (12-01) removed the check and `8447d75` (12-10) restored it.

Matched comparison, 240 calls in each row, same seeds, one changed line for each row:

| | Tight end: hit at the line | Tight end: caught | Wide receiver: hit at the line | Wide receiver: caught |
|---|---|---|---|---|
| Current engine | 108 of 144 (66 by the offense, 42 by the defense) | 19 | 0 of 96 | 34 |
| Release at 2.0 m | 0 of 144 | 111 | 0 of 96 | 32 |
| Bodies 25 cm lower | 0 of 144 | 102 | 0 of 96 | 34 |

There were no interceptions and no failed plays in any row. The two changed rows are tests of the cause, not proposals. 111 catches in 144 throws may be too many. The panel has one front (nickel) and one tight end target. Reproduce with `node scripts/research/pass-release-height.mjs`.

### Switch-off check

On 2026-12-15 each approved mechanism was turned off alone in a copy of the engine. Then its guard tests ran, and 64 normal calls (16 concepts, 4 seeds) were compared with the real engine.

| Mechanism turned off | Normal plays changed | Guard test |
|---|---|---|
| Tackle contact | 34 | Caught |
| Run recognition is kept | 17 | Caught |
| Stalled runner, rule removed | 2 | Caught |
| Stalled runner, cut off from the unified engine | 2 | **Missed.** Now caught by `live-repair-witnesses` |
| Skip a held defender, unified | 16 | Caught |
| Skip a held defender, split | 0 (no split runs on these calls) | Caught |
| Route anticipation | 32 | Caught |
| Reads by observation, unified and split | 44 and 4 | Caught |
| Nearest defender in the lane | 4 (RB screen) | Caught |
| Observed events are kept | 54 | Caught |
| Physical snap | 64 | Caught |
| Pitch contact measurement | 3 | **Missed.** Now caught by `live-repair-witnesses` |
| Smooth catch | 13 | Caught |
| Recognition of the act of catching | 16 | Caught |
| QB release mode changed | 40 | Caught |
| Full flight-time lead, straight line | 0 | **Missed.** The time is now used along the route, and `autonomous-route-anticipation` catches that |
| Momentum exception, player identity | 0 (rare rulings and a safety check) | Caught |
| Double team | 0 (no normal call) | Caught |
| Throw power | 0 (off) | Caught |

**Legendary Picks:** one full game at `70294b3`, JAX at CHI, seed 300001. All 169 plays ran on `unified-local-possession-v1` with `timed_control`. Seen in the game: 370 defender run reads, 30 assists, 65 broken tackles, 18 plays with a called pull, 9 caught pitches, 44 catches. The server test shows that LP, for the same call, gets the same record as the Autonomous page. **Playable** offers inside zone only, and its events are the same as Autonomous for the same call.

### Engine commits that are not on `dev` or `main`

All remote branches were compared with `dev` by content, from 10-17 on. The first autonomous engine is `7175807` (10-25).

| Commits before 11-20 | What | Label |
|---|---|---|
| `74a3867`, `ccff04e`, `32ae1a9`, `fe1f55c`, `2d8c7e6`, `1d99233` (10-25) | Review fixes: failed reconciliation, linemen cannot catch, line of scrimmage, direction of an interception return | The rules are on `dev` in newer code |
| `37c638f`, `38da5fd`, `318ee14`, `efcde92` (10-25) | Forward progress direction, one contest for each pass, pursuers lead an estimate, QB decision record | Rebuilt on `dev` in other commits |
| `1563e84`, `fd2cc9d` (10-25) | The target contests the ball first, then its revert | Withdrawn by its author |
| `f17f49f` (10-25) | An earlier passing engine | Replaced by `1747e36` |
| `acc4079`, `2aee6f1`, `a019ee0`, `b5063c3`, `acfec90`, `af46ebc`, `60bdcba` (10-25) | QB pocket, read and occlusion experiments. Marked "not passing the suite" or "known regression" | Research. Not activated |
| `c54b835`, `43db846`, `8e0aa0b`, `d5dddef` (11-01) | Film Room: snap start, protection, play art | Film Room branch. Unconfirmed. Not in the autonomous engine |
| `872f404` to `23f84b9` (11-09, 11-10) | Film Room animation branch | Film Room branch. Not in the autonomous engine |
| `0db20fe`, `ec18dee`, `cea565d` (10-23) | Tackle hold studies | Research. Marked "not merged" |

**Commits on `dev` since 10-25.** 167 engine commits were checked: how much of each is still in the code, and which commit removed the rest. 145 keep 60% or more of their lines. The other 22 were replaced by a later commit on the same subject. The text check cannot show a behaviour that is present and not reached, so both engines were also compared on the same calls. That comparison found the four losses above and `PUR`. No owner message about the single October and November commits was found. They came in with the adopted engine.

**After 11-20:**

| Commits | What | Label |
|---|---|---|
| `09a4b09`, `2e7cb5b` | Film Room: limit on the tackle wrap force and a shorter tackle trigger | Unconfirmed. Isolated for the owner |
| `b1355fe` to `003ec92` | Named gameplay profiles | Archived as unqualified. Not activated |
| `8b60808` | QB decision attributes | See "Not activated" |
| `829e405`, `fcd225a`, `cab0206`, `c994827` | Throw power and its isolated lab | Mechanism rebuilt in `43731b2`. Off |
| `75d7fe5`, `83b357c`, `4f92be8` | Contact continuity and its lab switch | Catch part rebuilt in `36af002`. Deflection part kept out |
| `2e8b5a5`, `2fdf146` | Ordinary engine for the frozen `v1-complete` | Kept frozen |
| `0f0ee16` | Correctness guards | Same engine change as `2f6342d`, which is on `dev` |
| `e64c555`, `cbb2108` | Momentum exception, PR #44 | Finished in `c29a2a2` |
| `33cd0aa`, `009dff5`, `c81f448`, `232714b`, `25e9fb4`, `b52e12b`, `eae28e5`, `774347e`, `fdd5e3d`, `18197b2` | Playable full game, PR #38 and its older branch | Excluded by the owner. Not touched |

**Engine commits on `dev` since 11-30 with no row of their own.** They came in with the adopted expanded engine (`402de95`) or with the December 15 order that made the unified engine the one engine for Autonomous and Playable. No separate owner decision was found for them: `2bc2420`, `ed2301c`, `c234b15`, `aa344e2` (records, graders and labels), `2f6342d` (correctness guards), `cc04dab` (run read events), `54b4eb9`, `23ccc03` (Playable steps the engine), `4099a95` (menu and Saturday), `c45a4ba`, `aa0da79`, `d9e3c26`, `5fdd3bf`, `e1e0be7` (call checks and unified routing). `2367b10` was replaced by the restore `8447d75`.

### Tests that changed during the recovery

| Test | Change | Reason |
|---|---|---|
| `autonomous-carrier-latch` | Seed `30030` kept for the rule. Seed `30049` added for the fumble | With the tackle repair, `30030` no longer fumbles. The owner allowed seed changes on 12-15 when the needed event is gone |
| `run-contact-regression` | Unified jet sweep seed `30000` added. Original calls kept | After `b448489`, Power O seed `10000` is tackled on first contact, so it has no missed tackle |
| `local-possession-recognition`, `autonomous-play-action` | The check "a call without a research label must fail" now expects the same result as the labelled call. An unknown label still fails | The owner ordered the label gate removed on 12-15 12:49 |
| `run-contact-regression` | Unified inside zone left, seed `30004`, added. All earlier calls kept | With the outside path, jet sweep no longer shows a missed tackle and a released defender in one play. Inside zone shows both in 6 of 60 plays before the repairs and 5 after |
| `run-contact-regression` | Staged checks added for each part: a blocked man, a released man, a man who missed. Every earlier call and rule kept | The earlier witness needs two contested results in one play. It cannot show which part is lost |
| `run-contact-regression` | Six deliberate breaks of run contact, run on the current test: released man stays ineligible (body path and arm-reach path), blocked man may tackle (both guards removed), only the `startTackle` engaged guard removed, missed man never recovers, missed man recovers at once | Current test passes on `361f751` (exit 0). All six breaks fail it (exit 1). Each break fails a staged check and the original witness |
| Witnesses re-pinned for PR #37 (center exchange, QB at -1.1 yd) | Merged `feat/astra-6.3-playable-football-game` with dev. Jet landmarks and WR3 moved from -2.72 to -1.97 yd to match the QB depth; the handoff at 0.16 s is back. Re-pinned on the combined engine: carrier latch 20002 (no-fall-back only), 20010 (lapse), 30120 (invariant only), 30133 (fumble with lapses); effective configuration adds Power O seeds 18, 37, 47; run contact adds inside zone 30020 (miss and release in one play) and uses 30020 for the staged miss; live repair witnesses adds inside zone man 9 and zone 39 for the stalled runner (1, 2 and 4 keep their checks). Every earlier call and assertion kept | Dev's assertions unchanged except the seed each one runs on |
| `live-repair-witnesses` | Stalled runner: inside zone right, zone, seed 4 added. Seeds 1 and 2 kept | With `8640d99` fewer runners stall: 2 of 56 plays, before 4. Without the rule the new seed fails |
| `autonomous-carrier-latch` | Seed 20002 added. Seed 20003 keeps the rule and no longer has to show a lapse in sight | With `8640d99` no defender loses sight in 20003. The kept run read shows in 31 of 39 plays, before 28. Without the repair the new seed fails |
| `local-possession-recognition` verifier | Accepts a kept run read only when that defender saw the carrier first and nothing has contradicted it | The kept run read is an authorized repair |

### Open items

1. Closed: `PUR` works in live pursuit. See "`PUR` repair".
2. Both QB release modes choose almost the same receiver at almost the same time. Test `autonomous-qb-pocket` fails because no throw is earlier than 0.75 s.
3. Throw power needs its computed `THP` rating to reach the engine, a quarterback check that a low throw clears the players at the line, and a checked speed scale. The owner keeps it off.
4. Saturday uses the split engine, because it plays a 4-3 front that the unified engine does not admit yet. That is Part 2.
5. Screens, and double teams on pass plays, are not on the unified engine.
6. LP scoring is not realistic yet. Seed 300002 gave 71 to 10 on `cb6b400`, with no sacks, no throws to running backs, and too many stuffed runs. No number was tuned.
7. Passes to the tight end in mesh, four verticals and stick hit a body at the line. The cause is proven: see "Release height". Not changed, by the owner's order of 12-15.
8. `autonomous-assignments` compares a hash from before the November engine work. It fails at every checked engine, including the adopted ones, so it is a stale baseline and not a new regression.
9. `saturday-clock.browser` can fail on a busy machine. It allows 1.25 s for the clock to move 0.8 s, and software drawing took up to 2 s for one frame. The clock itself agrees with real time on `cb6b400` and on the recovery. The test is not changed.
10. Power O has its double team. No inside zone call declares one.
11. `dev` and `main` have tests that CI does not run because they need LP files, a browser or research data: the `e2-*` integration tests, `football-interaction-baseline` and the `test_e3_*` files.
12. Closed: the run behaviours lost in the unified move are back. See "Recovered run regressions".
13. On nickel the man defender cannot see jet motion, so he does not follow it. Both engines do this. It is a known limitation, and the match does not show that it is correct. Not repaired in this recovery.
14. Two RPO conditions still reach called runs: the short drive and the 3.7 yd range. Measured on 12-16 and not changed.

**Current configuration admission:** ordinary `2e8b5a5c` only. Exact and rejected main have disqualifying full-game scoring evidence; contact is unqualified. [Regression isolation plan](FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md). All prior positive candidate interpretations are historical.

> **2026-12-01 rollback:** Main executable tree is restored to ordinary engine `2e8b5a5c`. The complete rejected candidate is preserved at `archive/rejected-main-2026-12-01` (`8e5e02b8`). Later capability claims, test commands, and proposed configuration changes below refer to archived research, not the restored runtime. No promotion until matched full games and compatibility gates pass; LV 97–CLE 6 (seed 300025) is a reported rejection witness, not a verified trace diagnosis.


Decision aid for [consolidation issue #30](https://github.com/micahp/gridiron-physics/issues/30). Preserve useful alternatives as immutable reproducible controls, not as separately maintained production engines. Gameplay completeness (Madden-style coherent interactions), runtime cost, legal/statistical correctness, and winner/prop prediction are distinct axes. No winner/prop superiority, calibration, new runtime switch, pin change, branch deletion, or engine merge is implied by this document. This is a curated recent comparison index, not an exhaustive archive.

## Current checkpoint comparison: ordinary game-facing API

[Benchmark workflow at e1986171](https://github.com/micahp/gridiron-physics/blob/e1986171ea151e32d19ede0613d516933cd8a8e1/.github/workflows/four-engine-benchmark.yml), [run 46665045274](https://github.com/micahp/gridiron-physics/actions/runs/46665045274), [raw artifact 15496711888](https://github.com/micahp/gridiron-physics/actions/runs/46665045274/artifacts/15496711888). Frozen fixture checkout 1cb375c6d95bdb24caea263f5d41801016ef173f, identical ordinary call file SHA-256 1cb638f7122afffa7af4731037b938c1d4cd59e8ed0a376abfae15dbbd06f573. 4 concepts × 2 shells × 2 directions × 2 field orientations × 8 seeds (0,5,19,1042,7,23,67,311). Same runner, Node 22.22.0; separate uninstrumented timing, three fresh-process repetitions with rotated order. All ordinary calls take split dispatch; this is NOT a comparison of explicit unified kernels.

| Configuration | Immutable Gridiron SHA | Current use at LP ad09f52e |
|---|---|---|
| O: old ordinary | 1cb375c6d95bdb24caea263f5d41801016ef173f | Historical control, superseded ordinary pin |
| A: ordinary contact-stat baseline | 2e8b5a5c1ca52d3c2760295f9825272bbb1c5b19 | Ordinary integer placement admitted |
| B: exact placement / pre-contact repair | 0fb220068564f9397a96ea330df5d5eb43b6624f | Exact-placement clean source admitted |
| C: contact repair, before later QB experiments | 80f0f54551ff4ad3bd57c27bcdf0af038b868049 | Exact-placement clean source admitted |
| D: main checkpoint at measurement | 992b2ace402429f951ba49e589efce7fb99eb26b | Not admitted; candidate only |

| Metric | A | B | C | D |
|---|---:|---:|---:|---:|
| Clean / 256 | 255 | 256 | 256 | 256 |
| Inside-zone mean yards (64) | -0.2181875 | 23.4941875 | 8.0315 | 8.0315 |
| Slant-flat mean yards (64) | 5.7848125 | 8.26253125 | 8.441859375 | 6.98340625 |
| Curls mean yards (64) | 5.183890625 | -0.569625 | -1.0003125 | 7.122375 |
| Four verticals mean yards (64) | 19.52053125 | 19.3494375 | 18.431015625 | 17.8671875 |
| All 256 mean yards, including the unreconciled A result | 7.568 | 12.634 | 8.476 | 10.001 |
| Slant-flat catch events / throws | 8/64 | 18/64 | 18/64 | 35/64 |
| Curls catch events / throws | 17/62 | 4/37 | 2/39 | 20/46 |
| Four verticals catch events / throws | 28/64 | 41/64 | 41/64 | 42/64 |
| Total catch events / throws | 53/190 | 63/165 | 61/167 | 97/174 |
| Median total milliseconds / 256 raw calls | 1668.67 | 2382.72 | 2832.75 | 2782.95 |
| Mean milliseconds / call (median round) | 6.52 | 9.31 | 11.07 | 10.87 |
| Median of round p50 ms | 5.29 | 7.75 | 9.29 | 9.68 |
| Median of round p95 ms | 13.57 | 17.28 | 20.96 | 20.03 |
| Median of round peak RSS MiB | 159 | 197 | 174 | 184 |

Catch events are not certified official completion counts; final results and role decisions must be reviewed independently. Mean yardage includes every returned result, including one A curls play with unreconciled/whistle_order findings. D increases overall synthetic yardage ~32% and mean latency ~67% vs A. C and D share inside-zone aggregate results (not proof of per-play hash equality), and D has considerably more short/intermediate catches. Native test stage aborted after C recovery-opportunity, before D; do not infer the cause or certify D from this run. Older role tests may be absent. Benchmark does not contain independent cross-version role grades, matched full games, or Brier scores. Raw engine timing excludes transport/reducer/game preparation and is not a full-game speed estimate.

Separate matched exact-marked four-call panel (B/C/D, not A): 4/4 clean each. Inside-zone mean 28.102 / 2.960 / 2.960 yd (two calls each), slant-flat mean 21.792 / 21.1835 / 11.5435 yd, one catch event each. Never mix this two-call mean with the 64-call ordinary means.

## Earlier comparison inventory and alternative configurations

### Split vs unified and shared runner policy

[Unified experiment record](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/UNIFIED-SCRIMMAGE-EXPERIMENT-2026-11-28.md), [runner migration](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/UNIFIED-RUNNER-POLICY-MIGRATION-2026-11-28.md).

- Frozen split reference 2eb603552341868af78b2ce839d63b0c365fe8d1; initial unified candidate a0f4ce0360f2690aaf607a9597fc5ae87a05e940. Both 192/192 reconciled. Inside-zone split/unified 15.675/12.011 yd, slant-flat 4.825/4.825, RPO 4.446/3.052. Initial control was current default dispatch; subsequent frozen parent verification separate.
- Persistent server 09afcbfce38d4e905db7c47bd16ba302d2836fba versus cedea53e6226901ad37b83f64b8a375c46e11c15 (shared runner policy). Each 1,536 matched pairs, 3,072 executions, zero structural failures. Unified inside-zone 9.39→9.65 yd, positive gains 512→489/512, turnovers 6→11. Slant-flat 127 catches/512 throws, RPO 384 gives/512 both. Wall 128.16→131.86 s, peak RSS 186012→204480 KiB. Reuse server and rating perturbation harnesses in linked report. These are not the December ordinary API panel; research admission requires appropriate call markers/assignments.

### QB selection, timing, and physical release (independent dimensions)

[QB progression](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/QB-PROGRESSION-PLAY-ACTION-2026-11-28.md), [physical action](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/FOOTBALL-QB-LIVE-ACTION-INTEGRATION-2026-11-29.md), [repair report](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/FOOTBALL-REGRESSION-REPAIR-2026-11-29.md).

| Control | Behavior / evidence |
|---|---|
| c32db08 | Ordinal readiness: 32/32 play-action fakes, no throws; timer advantage, not proven hardcoded WR2. Failed control. |
| 3518c222 | Shared drop/fake readiness, observed route development and utility ordering. CI 46219825442: 16/16 play-action throws, 4 catches, zero sack plays; RPO catches 3/4; slant-flat 4/16 vs 8/16 on prior control. All new throws WR3; diversity not certified. |
| 60f45ae9 | Instant readiness/body feasibility control, no minimum drop/read embargo; preserve for ablation, not a production option. |
| 0fb22006 | Live unified physical QB action with hand release and contact interruption; aim frozen on action start. This mechanism is not automatically active on LP ordinary/exact split calls. |
| 6a44ee7d / 88a635dd / b5cd378b | Restored shared drop/fake timing and simple launch, physical alternative retained via simulatePhysicalActionScrimmage / lab_play_physical_qb at the documented revision. CI 46362363563: 640 matched calls/arm, no structural/replay failures; slant-flat 52/128 catches, 6.2096 yd, .8417 s receipt-to-release, matching timed control. |
| ae6c8d40 | Isolated ordinary read-order repair after contact candidate. CI 46542019082: 24/24 clean, both selected WR3 at 1.0417 s but incomplete; contact-only control had one catch/fumble and one incomplete. Not independent proof of useful passing improvement. |

Keep decision scheduling, read eligibility/utility, gaze, action readiness, launch/aim geometry, and accuracy distinct. No forced target or completion quota. Do not restore ordinal gating merely to change output distributions.

### Cognition and perception

[Native lab](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/LIQUID-STATE-NATIVE-LAB-2026-11-28.md), [causal follow-up](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/LIQUID-STATE-CAUSAL-FOLLOWUP-2026-11-28.md). Prior Nov 29 conversation records (not independently re-extracted from raw artifacts here): frozen V0/local/independent clocks small panel slant-flat 4/16,12/16,8/16 catches; RPO 4/4,3/4,0/4; inside-zone 14.56,13.68,17.91 yd. The larger 1,536-arm QB awareness/accuracy panel reported zero gaze-rate violations for independent clocks, but play-action release failed. Exact SHAs and raw artifact mapping for these conversation aggregates need verification before reuse as a formal benchmark. Preserve historical controls; no omniscient carrier or coordinates in tactical logic. Source audit identified shared carrier/phase dispatch and lexical-read limitations, so local memory alone does not prove causal correctness.

### Pursuit, contact and recovery

[Regression repair and exact source commits](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/FOOTBALL-REGRESSION-REPAIR-2026-11-29.md).

| Ordinary 64-call inside-zone panel | Mean yards | TDs | Tackle contacts/play |
|---|---:|---:|---:|
| 94101b4d older control (privileged carrier truth) | 8.200 | 8 | 3.125 |
| df72e335 regression | 27.554 | 24 | 2.5625 |
| b5cd378b partial repair | 23.494 | 16 | 2.1875 |
| Landmark only 9656bebc | 23.494 | 16 | 2.1875 |
| Landmark + intercept 91400e04 | 22.662 | 4 | 2.5 |

CI 46363360908: all three pursuit arms 64/64 clean. Landmark alone had no aggregate benefit; reject as default; keep as historical ablation. Intercept reduced TDs but median gain increased. Preserve proposed range-only a64d1248, intercept-only a596384f, combined 638f67e5; do not infer outcomes absent verified evidence. 15 vs 24 yard support sensor settings are separate from tackle eligibility/recovery. Do not restore privileged information.

Game-route 46541473523: 20/20 reconciled calls; actual matched inside-zone seed 0 / 1042: 1cb375c6 -0.007 / -0.549 yd, 0fb22006 55 (TD) / 1.204 yd, 3ca4b769 contact candidate 4.969 / 0.951 yd. Exact marker did not cause the 55-yard result. CI 46541755941 witnessed .24-second missed-tackle recovery (vs 1 second), three actual misses. Contact repair advanced independently as 80f0f545, not dependent on passing experiments. Keep run-contact controls and live carrier coordinates/stat facts intact through consolidation.

### Full-game evidence (not matched across engines)

[LP direct execution route](https://github.com/micahp/legendarypicks/blob/ad09f52edd6325a96babcd06d027344b61f06933/docs/research/V1-COMPLETE-EXECUTION-ROUTE-EVALUATION-2026-11-30.md), [LP benchmark protocol](https://github.com/micahp/legendarypicks/blob/4012b2c2ca79335adc289da774340510d3234146/docs/research/V1-COMPLETE-DESIGN.md).

- 1cb375c6: KC–BUF seed 300001, 6–3, 303 scrimmage plays, 89 s direct execution. Not a matched speed comparison.
- 0fb22006: 10/10 repaired seeds valid, 57–102 s/game; TEN–JAX scores 365–83, 355–85, 338–53. Legality repair is not gameplay acceptance. 27/27 archived transitions accepted by LP; 24 ordinary replays matched, 3 exact accepted without rounding. Frozen source manifest and per-seed inputs in linked report.
- November 29 V1 Complete family benchmark: 973/1000 valid; 0.1824 winner Brier, 0.461 prop Brier, mean total 29.83 vs actual 43.00. Distinct retrospective cohort and provenance limitations; not a current A vs D forecast comparison. Do not mix differing prop cohorts.
- No matched full-game measurements for A/C/D located in this review. LP bridge at ad09f52e admits A ordinary and B/C exact only (gridiron_bridge.py:24–30,260–291). D must be deliberately admitted on an isolated research LP revision, with actual bridge/reducer, transport, legal placement, named ratings and box-score checks; no bypass. Full-game exact and integer placement comparisons must be separate strata, especially fractional penalties.

## Preservation and next decision

Keep A and D as primary comparison targets; retain B legality/pre-repair and C contact-only as diagnostic controls. Keep exact immutable source revisions, their fixture and policy settings, and compact evidence hashes; do not equate a moving branch or historical commit with an available runtime option. Preserve split/unified, timed/instant/physical QB, progression, sensing/pursuit and contact-only controls in this ledger. Verify reachability before deleting any branch; if necessary retain immutable archival tags, not extra maintained forks. Existing explicit research paths can remain when useful. Do not introduce a combinatorial flag matrix without evidence of a real need.

Before adoption:
1. Review actual paired failures, role-owned decisions and trajectory/interaction evidence, especially A/D running and short-pass changes. Rerun stopped native test stage and known historical gates. Verify unique A contact-stat facts against D and LP consumers.
2. Use same frozen LP policy, inputs, legal-placement mode and seeds for full-game diagnostics. Start with prior KC–BUF ordinary smoke plus TEN–JAX seeds 300081/300086/300095 and a neutral control; fractional exact cases belong in separate stratum. Compare full-game validity, scores, snaps/drives, yards/attempt, sacks/turnovers, player/team stats, timings, runtime and reconciliation. No forecast selection based on this small defect panel.
3. Only after smoke, paired held-out slate winner/prop grading, with common markets, failures retained and pregame cutoff. Preserve the simple statistical baselines. Choose a candidate for coherent gameplay and separate forecast evidence, not solely by lower Brier or newer commit.

This index records evidence, not approval. Full-game, native-role completion, actual contact-stat transport parity, and archival ref retention remain unresolved.


## Expanded 1,000-call-per-checkpoint comparison (2026-12-01)

[Successful run 46670565646](https://github.com/micahp/gridiron-physics/actions/runs/46670565646), [artifact 15499703527](https://github.com/micahp/gridiron-physics/actions/runs/46670565646/artifacts/15499703527), [benchmark workflow b6a86f03](https://github.com/micahp/gridiron-physics/blob/b6a86f03db604cb03b79d2a4d039bec5426c652c/.github/workflows/four-engine-1000-call.yml). Same four immutable engines, same ordinary split call path, frozen fixture checkout 1cb375c6, 250 calls each inside zone/slant-flat/curls/four verticals; 32 fresh seed values 20000–20031 balanced across man/zone, left/right, both field directions, with 31–32 calls per cell. Identical serialized input arrays verified with cmp; SHA-256 d774804bfdbd2521b22696848681aaca9dc84a1c12338e36ae0b1281da232742. Node 22.22.0. All 4000 attempts preserved. Five A failures excluded from aggregate statistics (unreconciled and whistle_order); no replacements. This panel is a synthetic diagnostic, not a football game or an NFL frequency estimate.

### Overall

| Metric | 2e8b5a5c | 0fb22006 | 80f0f545 | 992b2ace |
| --- | ---: | ---: | ---: | ---: |
| clean | 995 | 1000 | 1000 | 1000 |
| mean_yards | 7.019 | 10.084 | 6.902 | 8.951 |
| off_td | 26 | 61 | 18 | 11 |
| def_td | 1 | 5 | 3 | 5 |
| loss | 212 | 90 | 79 | 62 |
| zero | 533 | 463 | 470 | 329 |
| positive | 250 | 447 | 451 | 609 |
| first_down_gain | 123 | 229 | 147 | 211 |
| penalty_flag | 130 | 175 | 181 | 269 |
| targets | 738 | 654 | 663 | 680 |
| catches | 199 | 198 | 198 | 357 |
| sacks | 0 | 79 | 68 | 49 |
| off_fumbles | 1 | 3 | 4 | 9 |
| off_fumbles_lost | 1 | 2 | 2 | 7 |
| interceptions | 13 | 10 | 14 | 15 |
| turnover | 14 | 12 | 16 | 21 |
| carry | 250 | 250 | 250 | 250 |
| failed_contests | 37 | 50 | 47 | 70 |
| failed_contest_incomplete_plays | 31 | 27 | 24 | 28 |
| unattributed_turnovers | 0 | 0 | 0 | 0 |

### By concept

| Metric | 2e8b5a5c | 0fb22006 | 80f0f545 | 992b2ace |
| --- | ---: | ---: | ---: | ---: |
| inside_zone / clean | 250 | 250 | 250 | 250 |
| inside_zone / mean_yards | 0.394 | 19.923 | 5.942 | 5.942 |
| inside_zone / off_td | 0 | 50 | 4 | 4 |
| inside_zone / def_td | 0 | 0 | 0 | 0 |
| inside_zone / loss | 190 | 0 | 0 | 0 |
| inside_zone / zero | 0 | 0 | 0 | 0 |
| inside_zone / positive | 60 | 250 | 250 | 250 |
| inside_zone / first_down_gain | 4 | 116 | 32 | 32 |
| inside_zone / penalty_flag | 0 | 0 | 0 | 0 |
| inside_zone / targets | 0 | 0 | 0 | 0 |
| inside_zone / catches | 0 | 0 | 0 | 0 |
| inside_zone / sacks | 0 | 0 | 0 | 0 |
| inside_zone / off_fumbles | 0 | 0 | 0 | 0 |
| inside_zone / off_fumbles_lost | 0 | 0 | 0 | 0 |
| inside_zone / turnover | 0 | 0 | 0 | 0 |
| slant_flat / clean | 250 | 250 | 250 | 250 |
| slant_flat / mean_yards | 6.720 | 6.890 | 7.470 | 8.259 |
| slant_flat / off_td | 8 | 6 | 11 | 2 |
| slant_flat / def_td | 0 | 1 | 1 | 1 |
| slant_flat / loss | 1 | 1 | 1 | 2 |
| slant_flat / zero | 207 | 198 | 195 | 122 |
| slant_flat / positive | 42 | 51 | 54 | 126 |
| slant_flat / first_down_gain | 7 | 41 | 39 | 114 |
| slant_flat / penalty_flag | 114 | 25 | 25 | 0 |
| slant_flat / targets | 250 | 250 | 250 | 250 |
| slant_flat / catches | 38 | 51 | 54 | 126 |
| slant_flat / sacks | 0 | 0 | 0 | 0 |
| slant_flat / off_fumbles | 0 | 0 | 0 | 1 |
| slant_flat / off_fumbles_lost | 0 | 0 | 0 | 1 |
| slant_flat / turnover | 5 | 1 | 1 | 3 |
| curls / clean | 245 | 250 | 250 | 250 |
| curls / mean_yards | 7.956 | -0.101 | 0.384 | 7.686 |
| curls / off_td | 6 | 1 | 1 | 4 |
| curls / def_td | 0 | 1 | 1 | 3 |
| curls / loss | 19 | 81 | 71 | 55 |
| curls / zero | 156 | 154 | 160 | 119 |
| curls / positive | 70 | 15 | 19 | 76 |
| curls / first_down_gain | 56 | 8 | 9 | 65 |
| curls / penalty_flag | 0 | 26 | 31 | 19 |
| curls / targets | 238 | 154 | 163 | 180 |
| curls / catches | 87 | 15 | 17 | 75 |
| curls / sacks | 0 | 79 | 68 | 49 |
| curls / off_fumbles | 0 | 1 | 2 | 3 |
| curls / off_fumbles_lost | 0 | 0 | 0 | 1 |
| curls / turnover | 2 | 2 | 5 | 8 |
| four_verticals / clean | 250 | 250 | 250 | 250 |
| four_verticals / mean_yards | 13.023 | 13.624 | 13.813 | 13.918 |
| four_verticals / off_td | 12 | 4 | 2 | 1 |
| four_verticals / def_td | 1 | 3 | 1 | 1 |
| four_verticals / loss | 2 | 8 | 7 | 5 |
| four_verticals / zero | 170 | 111 | 115 | 88 |
| four_verticals / positive | 78 | 131 | 128 | 157 |
| four_verticals / first_down_gain | 56 | 64 | 67 | 0 |
| four_verticals / penalty_flag | 16 | 124 | 125 | 250 |
| four_verticals / targets | 250 | 250 | 250 | 250 |
| four_verticals / catches | 74 | 132 | 127 | 156 |
| four_verticals / sacks | 0 | 0 | 0 | 0 |
| four_verticals / off_fumbles | 1 | 2 | 2 | 5 |
| four_verticals / off_fumbles_lost | 1 | 2 | 2 | 5 |
| four_verticals / turnover | 7 | 9 | 10 | 10 |

### Player role shares

Each row uses its own event-type denominator, not total plays or targets. Catch events are actual successful acquisition events; carry attribution uses handoff or observed QB crossing, with run carrier fallback; no post-catch rushing credits. Official drops are unavailable; failed receiver catch contests are inferred from a catch_contest event without same-tick successful catch by the same player, including contested failures; failed_contest_incomplete restricts to incompletion without catch, interception or flagged event. Multiple opportunities can occur in a play. Fumble row includes either side; offensive fumbles/lost separately in overall table. Turnover plays use final possession; interception event totals and lost-fumble totals need not sum to unique turnover plays (D 15+7 vs 21). The turnover attribution is a per-play first-witness diagnostic, not an audited LP stat reducer. First-down gain means final spot advances at least six yards, offensive possession retained, no TD and no event matching the penalty/interference/flag filter. Yardage/loss use signed final spot relative to original LOS, including turnover returns, not official credited offense yards. No official penalty acceptance/reduction is executed.

| Metric | 2e8b5a5c | 0fb22006 | 80f0f545 | 992b2ace |
| --- | ---: | ---: | ---: | ---: |
| carry | RB 250 (100.0%) | RB 250 (100.0%) | RB 250 (100.0%) | RB 250 (100.0%) |
| target | RB 113 (15.3%); TE 125 (16.9%); WR2 375 (50.8%); WR3 125 (16.9%) | TE 125 (19.1%); WR2 377 (57.6%); WR3 152 (23.2%) | RB 1 (0.2%); TE 125 (18.9%); WR2 379 (57.2%); WR3 158 (23.8%) | RB 31 (4.6%); TE 250 (36.8%); WR2 31 (4.6%); WR3 368 (54.1%) |
| catch | RB 52 (26.1%); TE 60 (30.2%); WR2 73 (36.7%); WR3 14 (7.0%) | TE 60 (30.3%); WR2 62 (31.3%); WR3 76 (38.4%) | TE 55 (27.8%); WR2 66 (33.3%); WR3 77 (38.9%) | RB 6 (1.7%); TE 156 (43.7%); WR2 22 (6.2%); WR3 173 (48.5%) |
| failed_contest | RB 16 (43.2%); TE 16 (43.2%); WR2 4 (10.8%); WR3 1 (2.7%) | TE 17 (34.0%); WR2 15 (30.0%); WR3 18 (36.0%) | TE 17 (36.2%); WR2 13 (27.7%); WR3 17 (36.2%) | RB 1 (1.4%); TE 38 (54.3%); WR2 2 (2.9%); WR3 29 (41.4%) |
| failed_contest_incomplete | RB 16 (51.6%); TE 12 (38.7%); WR2 2 (6.5%); WR3 1 (3.2%) | WR2 14 (51.9%); WR3 13 (48.1%) | WR2 11 (45.8%); WR3 13 (54.2%) | RB 1 (3.6%); WR2 1 (3.6%); WR3 26 (92.9%) |
| fumble | TE 1 (100.0%) | QB 1 (33.3%); TE 1 (33.3%); WR3 1 (33.3%) | QB 2 (50.0%); TE 1 (25.0%); WR3 1 (25.0%) | QB 2 (20.0%); TE 5 (50.0%); WR3 2 (20.0%); SS 1 (10.0%) |
| fumble_lost | TE 1 (100.0%) | TE 1 (50.0%); WR3 1 (50.0%) | TE 1 (50.0%); WR3 1 (50.0%) | TE 5 (71.4%); WR3 2 (28.6%) |
| turnover_committed | QB 13 (92.9%); TE 1 (7.1%) | QB 10 (83.3%); TE 1 (8.3%); WR3 1 (8.3%) | QB 14 (87.5%); TE 1 (6.3%); WR3 1 (6.3%) | QB 14 (66.7%); TE 5 (23.8%); WR3 2 (9.5%) |
| interception | REDGE 1 (7.7%); MLB 1 (7.7%); NB 1 (7.7%); RCB 5 (38.5%); SS 4 (30.8%); FS 1 (7.7%) | NB 2 (20.0%); RCB 1 (10.0%); SS 7 (70.0%) | NB 4 (28.6%); RCB 2 (14.3%); SS 8 (57.1%) | LEDGE 1 (6.7%); RDT 1 (6.7%); REDGE 1 (6.7%); NB 2 (13.3%); RCB 2 (13.3%); SS 8 (53.3%) |
| fumble_forced | WLB 1 (100.0%) | RDT 1 (33.3%); FS 2 (66.7%) | LEDGE 1 (25.0%); RDT 1 (25.0%); FS 2 (50.0%) | RB 1 (10.0%); LEDGE 1 (10.0%); RDT 1 (10.0%); NB 1 (10.0%); FS 6 (60.0%) |
| fumble_recovered | FS 1 (100.0%) | QB 1 (33.3%); FS 2 (66.7%) | QB 2 (50.0%); NB 1 (25.0%); FS 1 (25.0%) | QB 2 (20.0%); RB 1 (10.0%); NB 1 (10.0%); SS 3 (30.0%); FS 3 (30.0%) |
| turnover_recovered | REDGE 1 (7.1%); MLB 1 (7.1%); NB 1 (7.1%); RCB 5 (35.7%); SS 4 (28.6%); FS 2 (14.3%) | NB 2 (16.7%); RCB 1 (8.3%); SS 7 (58.3%); FS 2 (16.7%) | NB 5 (31.3%); RCB 2 (12.5%); SS 8 (50.0%); FS 1 (6.3%) | LEDGE 1 (4.8%); RDT 1 (4.8%); REDGE 1 (4.8%); NB 3 (14.3%); RCB 2 (9.5%); SS 10 (47.6%); FS 3 (14.3%) |
| td | TE 7 (25.9%); WR2 14 (51.9%); WR3 5 (18.5%); SS 1 (3.7%) | RB 50 (75.8%); TE 1 (1.5%); WR2 7 (10.6%); WR3 3 (4.5%); NB 2 (3.0%); SS 3 (4.5%) | RB 4 (19.0%); TE 2 (9.5%); WR2 12 (57.1%); NB 2 (9.5%); SS 1 (4.8%) | RB 4 (25.0%); TE 1 (6.3%); WR2 2 (12.5%); WR3 4 (25.0%); NB 1 (6.3%); RCB 1 (6.3%); SS 3 (18.8%) |

### Implications and unresolved gates

- A: 190/250 designed runs have negative final gain, only 4 non-TD unflagged first-down gains, no rushing TDs, zero sacks across all calls, and five invalid curls records. Do not equate its low yardage/fast runtime with realism.
- B: all 250 runs positive, 50 rushing TDs, mean 19.923 yd. C and D: all 250 runs positive, 4 rushing TDs, identical 5.942-yd mean. Contact repair strongly reduces explosive runs but **does not restore negative-yardage rushing counterplay** on these fixtures.
- D: 357 catches vs A 199, but TE+WR3 receive 618/680 targets and record 329/357 catches; WR1 receives zero targets in every arm. This may reflect the frozen route/read assignments as well as selection; vary assignments/ratings and grade actual local decisions before claiming diverse selection. No QB carries witnessed in this panel.
- D: 250/250 four-verticals flagged by the penalty-event filter, vs A 16, B 124, C 125. Thus zero unflagged non-TD first-down gains for D on that concept; raw gains/catches/TDs may be erased or changed by adjudication. Inspect the actual emitted event and restriction/contact geometry; do not equate the filter with accepted penalties. This is a major candidate blocker, alongside role concentration and all-positive designed runs.
- A vs D mean execution latency 6.414 vs 11.022 ms in this run (single sequential timing pass, not previous repeated timing study). No matched full-game scores, player box-score reconciliation, Brier comparison or production repin. Preserve all four references; no engine acceptance yet.


## External NFL statistical reference (2026-12-01)

Contextual checks for the expanded synthetic panel, not a matched actual-play comparison or a calibration target. Sources use completed seasons and clearly separate concepts/routes and aggregate rates.

### Rushing vs. real football

![Inside-zone rushing yards per carry: NFL 3.90, ordinary 0.39, exact 19.92, contact repair 5.94, main 5.94](../diagrams/gameplay-nfl-rushing.svg)

Contact repair and main are closest on average, but neither produces a stopped run in the 250-call panel. Ordinary is too easily stopped; exact is excessively explosive. The NFL figure is concept-specific, not a gameplay quota.

### Passing vs. real football

![Passing completion rate: NFL 65.3%, ordinary 26.7%, exact 29.5%, contact repair 29.0%, main 50.9%](../diagrams/gameplay-nfl-completion.svg)

Main is closest to broad NFL completion and sack benchmarks. A mixed synthetic concept panel is not the same as NFL playcalling or accepted-play statistics.

### Player usage vs. real football

![Positional target shares: NFL 59.6% WR, 22.8% TE, 17.6% RB; ordinary 67.8% WR, 16.9% TE, 15.3% RB; exact 80.9% WR, 19.1% TE, 0% RB; contact 81.0% WR, 18.9% TE, 0.2% RB; main 58.7% WR, 36.8% TE, 4.6% RB](../diagrams/gameplay-nfl-target-share.svg)

Ordinary has the more plausible overall positional allocation; main shifts targets toward TE and away from RB. The fixed play diagrams may contribute to the difference.

### Exact reference values

| Metric | Real reference | A ordinary | B exact | C contact | D main |
|---|---:|---:|---:|---:|---:|
| Inside-zone yards/carry | 3.90 (PFF 2020–22) | 0.39 | 19.92 | 5.94 | 5.94 |
| Inside-zone stopped at/below LOS | ~15% (recent NFL first-and-10 handoffs; different situation) | 76.0% | 0% | 0% | 0% |
| Catch events / (targeted throws + throwaways) | 65.3% official completions (2024, all concepts) | 26.7% | 29.5% | 29.0% | 50.9% |
| Sack plays / valid called passes | 6.9% official sack rate (2024) | 0/745 | 79/750 (10.5%) | 68/750 (9.1%) | 49/750 (6.5%) |
| Interception events / recorded throws | 2.2% official interception rate (2024) | 1.7% | 1.5% | 2.1% | 2.1% |
| WR targets / all targeted throws | 59.6% (2024) | 67.8% | 80.9% | 81.0% | 58.7% |
| TE target share | 22.8% | 16.9% | 19.1% | 18.9% | 36.8% |
| RB target share | 17.6% | 15.3% | 0% | 0.2% | 4.6% |

Sources: [PFF inside-zone concept charting](https://www.pff.com/news/fantasy-football-finding-an-edge-in-offensive-run-concepts-2023); [NFL stuffed-run analysis](https://www.edgehalla.com/nfl/data-stories/nfl-stuffed-runs-history); [PFR league passing](https://www.pro-football-reference.com/years/NFL/passing.htm); [2024 position target distribution](https://fantasyteamadvice.com/nfl/players/12040/dallas-goedert/target-distribution/2024); [PFF 2021–25 route analysis](https://www.pff.com/news/nfl-route-analysis-the-most-and-least-effective-routes-over-the-last-five-years); [PFR 2024 penalties](https://www.pro-football-reference.com/years/2024/penalties.htm).

The 2024 NFL recorded 306 defensive pass interference penalties across all regular-season games. This is not directly comparable to the broad engine event-name filter, especially D's 250/250 flagged four-verticals calls; verify actual event classification and accepted/declined/nullified play adjudication. PFF go-route target completion rate 29.4%, mean completed go-route gain 33.9 yards; engine four-verticals is a multi-route concept, not necessarily a go-route target. Do not treat either as a direct target. PFF charted drops vary by route; failed catch contests are not official drops.

Interpretation: C/D are closest on inside-zone mean but fail to exhibit any stopped runs; D is closest on broad completion and sack reference rates, and WR share, but substitutes TE targets for RB targets and concentrates within WR3. A has much more plausible RB/TE allocation in this broad comparison, but severe run and passing problems. D is a useful development candidate, not a certified realism winner. Raw engine yards, TDs, first downs, fumbles and turnovers must be reduced with legal rules and compared on common situations before a numerical realism ranking. Existing fixed synthetic fixtures start at second-and-six, near midfield, singleback 11/nickel; a real benchmark should stratify by down, distance, field position, personnel/front/coverage where available, actual charted concept, and rating/assignment variation. Use nflverse historical play-by-play plus concept charting where available; no inference of exact route concepts from PBP text. Use no-play/accepted penalty and turnover-return accounting consistently. Keep this diagnostic separate from held-out winner/prop forecast grading and Madden-style gameplay quality. No engine pins changed.

## Permanent engine benchmark (2026-12-16)

The 1,000-call comparison above is now one workload of the permanent engine benchmark. The rerun reproduces this ledger's table exactly, 20 of 20 metrics for each of the four engines. See [ENGINE-BENCHMARK.md](ENGINE-BENCHMARK.md).

## Full-game integration investigation (2026-12-17)

The Week 14 compare and the benchmark's LP games ran every engine on the ordinary path with one pass call and one
run call on every snap. The expanded pass and run policies tested on 2026-12-15 were off. The configuration
reconstruction, capability inventory, saved-game statistics and the matched policy panel are in
[ENGINE-BENCHMARK.md, Full-game integration investigation](ENGINE-BENCHMARK.md#full-game-integration-investigation-2026-12-17).
Evidence: [Week 14 compare](../evidence/week14-engine-compare-2026-12-16/) and
[integration evidence](../evidence/full-game-integration-2026-12-17/).
