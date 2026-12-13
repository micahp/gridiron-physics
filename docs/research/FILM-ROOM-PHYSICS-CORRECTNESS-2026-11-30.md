# Film Room physics correctness repair — 2026-11-30

Base: 9f63a2c2476a4b0559caa5b10ef14453273cac10. User witness: SEA–DEN Q2 5:15, ESPN 4018729951469, replay index 64.

## Minimal candidate and acceptance
Existing inverse-mass projection and contact impulses (docs/PHYSICS.md) are the baseline; an engagement spring is not a nonpenetration constraint. Keep collision projection/impulse active for engaged bodies; retain existing no-gameplay-callback behavior for sustained grips. Resolve coincident centers with a deterministic normal. Gate historical set-player brains until snap, except authored pre-snap penalty and special teams. No acceleration, ratings, spring, or outcome-tuning changes. Use existing procedural pose targets sampled from immutable replay time, not accumulated browser deltas. Stop adding mechanisms if targeted gates pass; separate general pile-up and visual contact acceptance.

## Actual headless A/B, full historical sequence
176 plays per arm, 144512 / 147048 ticks. Original / candidate: unauthorized pre-snap movement 141 / 0 plays; premature hit/tackle/shed/handoff 135 / 0; any engaged standing penetration >5cm 166 / 0; any standing penetration >5cm 166 / 32. Worst 67.23 / 34.05 cm. Witness all-standing 53.44 / 1.28 cm, engaged 53.44 / 0.75 cm, touchdown retained. Ball spot tolerance 76/124 both, zero timeouts and speed violations both. This branch's baseline already fails the older 90% historical spot validator. Prior main-only A/B must not be substituted for this branch. Measurements use shared World.step instrumentation at 120 Hz and full replay lateral carryover. The 5cm bound is an explicit numerical regression gate, not measured NFL anatomy. Headless V8 evaluation loaded the source modules and fixture, removing module syntax and substituting assertion/read APIs; native Node/CI remains unverified.

## Additional findings and limits
- Single-pass pairwise position projection can reopen previously solved contacts in dense crowds; worst candidate witness index 192 (4018729954551), C/RDT, 34.05cm, not an engaged pair. Attribution to projection ordering versus post-whistle/wrap motion requires a separate tick trace. All-standing strict audit is expected to fail until repaired; default tests enforce fixed snap/engaged invariants and report every residual witness. Never mark global collision correctness passed.
- Historical setupRun lines 830–832 treat the direct-snap-to-Harvey play as a QB handoff. Actual historical possession action is misrepresented. Separate replay metadata/ball-action repair needed.
- Coincident centers previously generated zero normals and no separation; targeted shared World test added.
- Procedural render sampling is deterministic, not foot IK or skinned-body contact validation. Full browser captures and anatomical foot/mesh contact are unverified.
- Shared World change affects prospective split/unified and special-team execution too. Synthetic compression/double team/shedding tests cover the shared solver; full prospective replay panel and game outcomes not yet independently verified. No production promotion, LP repin or merge.

## Required failing gates — follow-up

Default `npm run test:physics` runs both historical and actual renderer geometry test files, independently. Historical assertions collect standing penetration, direct snap recipient/first possession/no handoff, and the existing 90% historical spot accuracy gate before failing. All three are known failures from the earlier audit. Existing snap timing, engagement, coincidence, double-team and deterministic-pose checks remain. The visual file uses actual Three.js mesh transforms and renderer draw/roster methods without WebGL, checking ground contact for set linemen and oriented chest boxes for gross core intersection in two identified plays. 5cm is a numerical debugging tolerance, not an anatomical standard. Geometry tests await native execution; image acceptance is separate. `test:physics:focused` is a smoke command, not acceptance; strict is an alias for the default. CI runs historical and visual independently. No engine or gameplay changes, no LP repin.

## Roadmap connection — 2026-11-30

See [Playcaller Matrix / Film Room handoff](../../ROADMAP.md#playcaller-matrix--film-room-handoff--2026-11-30). Use one or a few actual-engine matched witness plays to diagnose each defect, then targeted checks. The required full known-defect gate remains mandatory; focused smoke is not acceptance. Shared World corrections need prospective autonomous witnesses independent of historical outcomes before promotion. Coaching tendency research changes play selection, not physics or historical spot constraints.


## Full-snap role regression — 2026-11-30

Test-first commit 0b3b83b08082115396f90eda6fd1eead41f12902. Added a dense three-player contact witness (previous single-pass projection can reopen an earlier pair), and a focused prospective panel: inside zone/man, inside zone/zone, slant-flat/man, slant-flat/zone blitz, two field directions, split and unified entry paths (8 full snaps, 176 role-snap slots). Actual World callbacks, per-player state/assignment/intent/decision, movement, contacts, local observation delivery, named state transitions, possession and whistle are checked. The ordinary historical and renderer geometry gates remain required; the prospective role test is an additional independent CI suite, not a replacement. Valid negative offensive outcomes are allowed. No NFL rate target, new tactical mechanic, or new roster role. Named transition coverage is not a complete tactical graph; special teams, additional packages and nonadmitted concepts remain separate.

Candidate changes: bounded repeated inverse-mass position projection after the original contact pass, no repeat impulses/callbacks/random draws; 5 mm early-exit residual, eight additional passes (numerical solver controls, not anatomical calibration). Explicit historical direct-snap text routes the snap to the named carrier and waits for reception before creating the carry state, without a handoff. Source candidate only; native CI required for exact historical witness, crowd separation, actual mesh geometry and prospective outcome/causal checks. Historical spot mismatch and actual visual acceptance are not declared resolved. Frozen LP package and production pins unchanged.

Native first candidate CI [46371440233](https://github.com/micahp/gridiron-physics/actions/runs/46371440233): zero standing penetration failures across the whole historical game, direct-snap recipient and first possession correct with no handoff. Prior source-only crowd witness 32 failing plays, native candidate zero. Isolated actual collision-method A/B in V8: 29.25 cm -> 0.457 cm residual; two contact callbacks in each arm; center of mass preserved. Historical ball-spot gate still red (79/124 versus 90% required). Do not warp the runner or rewrite physical whistle spots to improve this metric; previous historical tackle-continuity repair deliberately removed that teleport.

All eight full-snap role traces executed in native CI; five findings were stable block/rush intent labels, not missing controller callbacks. Replace the label-change quota with actual scheduled decisions and nonzero steering; retain role identities/assignments, causal timing, collision, possession and reconciliation checks; add target and route checks. Native renderer observed 468/468 floating set-stance samples and 13 core overlaps. Candidate grounds the existing shoe primitive using its analytic support point and centers the existing torso lean over the physical core. Renderer correction is presentation-only, deterministic from replay time, not an IK/biomechanics claim. Re-run actual mesh tests before acceptance.

Second native run [46371814638](https://github.com/micahp/gridiron-physics/actions/runs/46371814638): geometry suite passed (468 set stance samples, zero floating or below ground; 336 replay frames, 47,683 checked pairs, zero core intersections). This is primitive mesh geometry, not visual style approval. Role tests isolated the MLB assigned RB man coverage in slant-flat/man seed 10000, in both split and unified: 21/17 strategic evaluations and 97/264 observations, but zero steering and displacement, despite 21/17 man-tracking audit rows. Source fallback sought the defender's own starting point and turned gaze by +0.4 repeatedly; it could remain trapped behind an occluded offensive line. Candidate reuses the public pre-snap receiver alignment (frozen once at setup) to move laterally while keeping the defender's initial depth and facing that landmark until delayed observation becomes available. No private opponent route, actual live position or outcome input. Same policy for split and unified; regression verifies the fallback coordinate equals initial defender depth and initial receiver lateral position. Native verification pending. Historical spot gate remains red (no forced spot edits).

## G1 diagnosis of the historical ball-spot gate (2026-12-11)

Audit blocker G1 ([register](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#deliverable-4--integration-blocker-register-and-server-handoff)). Revision `732d89e`, historical path `engine/play.js`. Read only: no engine or gate change. Script: `scripts/research/g1-ball-spot/spot-split.mjs` (same play loop and expected spot as the gate). Evidence: `docs/evidence/g1-ball-spot-2026-12-11/` (all 124 rows, and the gate's own failure list). The 45 failing plays and their spots match the gate's list exactly. 11.6 s on one process.

What the gate measures: historical reconstruction accuracy. It compares the replayed end spot with the recorded spot (1 yd, or 1.5 yd out of bounds). It does not measure prospective officiating. The historical engine spots the ball where it is at the whistle (`whistle()`, `play.js:365`). It has no forward-progress rule.

| Class of the 45 failures | Count |
|---|---|
| Motion: forward-progress spot also misses | 35 |
| Spot rule: the forward-progress spot would pass | 8 |
| No wrap on the carrier (punt out of bounds, interception out of bounds) | 2 |

Forward progress here is the farthest forward ball point of the final carrier from the first wrap on him to the whistle.

- Spot rule: a forward-progress spot fixes 8 failures and breaks 8 plays that pass now. The gate stays at 79 of 124. So a forward-progress rule is an officiating-correctness question, not a fix for this gate. On 73 of 124 plays the ball goes back more than 0.1 yd after the wrap (median 0.23 yd).
- Motion: in 22 of the 35, the wrap starts more than 1 yd short of the recorded spot. In 11 it starts within 1 yd; in 2 it starts past it. After the wrap the ball moves little (median 0.19 yd). Misses are mostly short (23 short, 12 long).
- Cause of most early wraps: `tryTackle` (`play.js:305-309`) lets a designated tackler start the wrap when the carrier is within 2.6 yd of the recorded spot (others 1.1 yd), or after a 1.4 s wait. The gate allows 1 yd. 13 of the 22 early wraps are inside the 2.6 yd window. 9 start more than 2.6 yd short (3.2 to 10.9 yd); their trigger is not traced.

Not done: no change to the tackle window, the spot rule or the gate. Narrowing the window toward the recorded spot moves the replay toward history; it does not make officiating more correct, and it must not warp the carrier. Owner decisions: (1) whether this gate stays a reconstruction gate on the historical path; (2) whether the historical path needs a forward-progress spot for officiating correctness, judged on its own witnesses and not on this gate; (3) whether to trace the 9 wraps that start more than 2.6 yd short.

## G1 resolution: historical end-spot regression (2026-12-12)

Owner decision, 2026-12-12: Film Room is a supported product. Historical outcomes stay authoritative in Film Room, without positional warping. See the [execution modes architecture](EXECUTION-MODES-ARCHITECTURE-2026-12-12.md). Diagnosis reused: [G1 diagnosis](https://github.com/micahp/gridiron-physics/blob/candidate/engine-changes/docs/research/FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md#g1-diagnosis-of-the-historical-ball-spot-gate-2026-12-11) (`5368b22`), script `scripts/research/g1-ball-spot/spot-split.mjs`.

**Cause.** Pre-merge main `1b77bb0` matched 123 of 124 recorded spots because `updateTackle` pulled the carrier and tackler to the recorded spot during the fall. `8447d75` (restore of the expanded engine, merged to main on 2026-12-12) removed that warp, correctly, and nothing replaced it. Same test file on both trees: 123 of 124 before, 79 of 124 after.

**Fix (Film Room controller only, `engine/play.js`).** No body or ball is moved to the spot. The historical controller decides when contact becomes the tackle and how players approach:

1. A contact becomes the tackle once the carrier is within 0.5 yd of the recorded spot along his approach, or earlier if the predicted pile end is within 0.5 yd. The pile slide is predicted at 0.33 yd per m/s of shared forward speed (fit on 101 tackles; correlation 0.75). Earlier contact stays a broken tackle. Before: any designated tackler within 2.6 yd, any defender within 1.1 yd, or anyone after 1.4 s of waiting.
2. The carrier approaches the spot at a speed he can stop from (2 m/s²), measured along his approach, so a sack or a loss retreats to its spot.
3. A defender within 3 m of the carrier closes at 1 m/s relative to the carrier's intended motion, and after the wrap stops on contact. This removed pursuers driving the pile forward.
4. The stall timer starts a tackle only under the same spot rule.
5. An out-of-bounds punt lands on the sideline at the recorded spot (before: 1.6 yd past it and 0.4 yd outside). This also fixes the one play that failed before the merge.

**Result.** 114 of 124 (gate 90%). `test/historical-tackle-continuity.mjs` passes (whistle at the physical ball on all 101 tackles), and so do the shared invariants, visual geometry, What-If and the matchup prototype. Evidence: `docs/evidence/film-room-spots-2026-12-12/` (`spots-before-402de95.jsonl`, `spots-after.jsonl`).

**Classification of the 45 failures at `402de95`** (owner categories):

| Category | Plays | Meaning |
|---|---|---|
| Physical execution defect in the historical controller | 35 | Tackle started too early (window up to 2.6 yd, waiting rule, stall timer), defenders drove the pile, carrier overshot the spot. Fixed by items 1 to 4 |
| Incorrect historical interpretation | 9 | 8 piles driven back after the wrap: the recorded spot is forward progress, the replay spots the ball at rest. 1 out-of-bounds punt aimed past the sideline spot. The punt is fixed (item 5). The forward-progress plays are open (see below) |
| Reconstruction limitation | 1 | Interception return out of bounds, no wrap (play 154). No direct change; it passes after the fix because the other players' paths changed |
| Invalid test assumption | 0 | The gate measures what Film Room promises: the recorded result |

**Remaining 10 (114 of 124).**

| Class | Plays | Next step |
|---|---|---|
| Pile driven back after the wrap (forward progress) | 4, 25, 161, 172, 137 | Owner decision: a forward-progress spot fixes these (measured), but it conflicts with the continuity contract "whistle at the physical ball". Forward progress is a rule, not warping; the contract needs an explicit exception if adopted |
| Catch at speed with 0 to 2 yd after the catch | 77, 168, 182 | Route timing: the receiver runs through the catch point at speed and cannot stop within 1 yd. Needs a catch-and-stop approach when the recorded YAC is small |
| Pile slide prediction | 8 (sack), 41 | Slide model is linear in speed; a sack pile and a fast pile slide differ |

**Limits.** The replay is chaotic: the same three constants at nearby values give 106 to 116 of 124. The chosen values (2 m/s², 3 m, 1 m/s) sit in the most stable region measured (113 to 114). Two plays that passed before now fail (161, 172; both driven back). The constants are fitted on the one game the gate measures; a second historical game would test them. `test/routes.mjs` failed on unmodified main too; resolved below.

### Forward progress: three separate spots (2026-12-12, owner decision)

Owner decision: forward progress is a legitimate football rule. Film Room now keeps three spots apart:

| Spot | Meaning | Where |
|---|---|---|
| Physical ball | Where physics leaves the ball when the play dies | `result.end.physical`, whistle `physical`, `tackle_complete.physical_spot_m` |
| Legal dead-ball spot | After a tackle, the forward-progress point; otherwise the physical spot (last in-bounds point for out of bounds) | `result.end.x/y`, whistle `spot`, `tackle_complete.legal_spot_x` |
| Recorded historical spot | The play-by-play result | `result.expectEndX` (unchanged) |

Rule (NFL Rule 7-2-1 and 3-2-4, forward progress): the legal spot is the most forward ball position *while the carrier is wrapped by an opponent*, from the wrap to the whistle. Not the maximum over the whole play: a runner who retreats on his own gets no credit. No body or ball moves. The Film Room controller is unchanged (a version that also made the pile-slide prediction ignore backward slides scored the same 115 and was reverted, so the controller stayed unchanged for the second-game test).

`test/historical-tackle-continuity.mjs` now checks, on all 101 tackles: the whistle's physical spot is the physical ball; the legal spot is the forward-progress point and the record's end; the legal spot is never behind the physical ball and is a point the ball reached in the replay frames (a +1 yd mutation of the legal spot fails it). 37 tackles are driven back more than 0.05 yd; the most is 1.28 yd.

Result: **115 of 124** (gate 90%). Evidence: `docs/evidence/film-room-spots-2026-12-12/spots-forward-progress.jsonl`.

- Fixed by the rule: 4, 25, 161, 172 (driven back).
- Newly failing: 82, 127, 171. In each, a head-on tackler drives the carrier back 0.4 to 0.95 yd. The controller's pile-slide prediction aimed the *physical* rest point at the recorded spot, so the forward-progress point is now past it. Play 127 also starts from a wrong line of scrimmage (see the data defects below).

### Second historical game: unchanged controller (2026-12-12)

ESPN is not used. `pipeline/build_game_nflverse.py` builds the same game schema from nflverse play-by-play (`pbp_2026_week7.csv.gz`, sha256 `30f31f1faf184be5a3014395c6830ed81ac5f60a03790e3e4a849dc020a70396`, from `gridiron-playbooks-research/data/raw`, not tracked) and a rated roster: `data/teams/week7-six-2026-10-24.json` for week 7, `data/ratings.json` (nflverse `gsis` ids) for SEA-DEN. Lineups beyond the named participants are depth estimates, as in the ESPN build. Built files: `test/fixtures/film-room/`. Reproduce: `node test/validate.mjs --game test/fixtures/film-room/2026_07_SF_ATL.json`.

**Parser check against the existing game.** The nflverse SEA-DEN build agrees with the ESPN build on 114 of the 124 spot plays (same kind, line of scrimmage and recorded spot). The 10 differences ([diff](../evidence/film-room-second-game-2026-12-12/sea-den-espn-vs-nflverse.txt)):

- 8 punts (gate indices 14, 80, 96, 111, 127, 146, 165, 178) start from the mirrored line of scrimmage (for example 88 instead of 12). ESPN's `start.yardsToEndzone` equals the punter's own yard line on every DEN punt; the possession text ("DEN 12") is right. Their recorded landing and end spots are right, so 7 passed; 127 failed.
- Index 154 is an interception that was reversed on replay; the real play is an incompletion. It passed the gate as an interception return. Earlier this report called it a reconstruction limitation; it is an incorrect historical interpretation from the source.
- Index 166 is a run nullified by offensive holding ("No Play"). Correction: this is **not** a source defect. The run happened and ended at SEA 33, which is its recorded spot. The ESPN build keeps other no-play snaps as the actions that happened (27, 63, 88, 148); the nflverse build drops the action (`presnap`). Both are choices, not errors.

**Source data fix (owner approved, 2026-12-12).** `pipeline/build_game.py` now takes the line of scrimmage from the possession text when it parses, and reads a pass from the ruling after "REVERSED.". It rebuilds from the cached raw files with no network call (the unchanged builder reproduced `web/data/game.json` byte for byte first; pbp sha256 `a6ddee607edda2d530bc65fd869c0eb2f8019ea0d962b020e039dae52c840399`). Exactly 9 plays change: the 8 punts' `los` and 154 (`int` to `incomplete`, defender K. Abrams-Draine). No other field in the file changes. File sha256 `9e793b8d…` to `5ffa93c6…`.

Gate after the fix: **115 of 123** (93.5%). 127 now passes; 154 has no spot and leaves the gate. Evidence: `docs/evidence/film-room-spots-2026-12-12/spots-source-fixed.jsonl`.

**Results, same engine and controller.**

| Game file | Spots matched | Share | Speed violations | Timeouts |
|---|---|---|---|---|
| SEA-DEN, ESPN build (the gate, before the source fix) | 115 / 124 | 92.7% | 0 | 0 |
| SEA-DEN, ESPN build (the gate, after the source fix) | 115 / 123 | 93.5% | 0 | 0 |
| SEA-DEN, nflverse build | 109 / 122 | 89.3% | 0 | 0 |
| SF-ATL week 7, nflverse build | 103 / 115 | 89.6% | 0 | 1 |

The nflverse SEA-DEN differs from the gate in lineups, in the play ids (the replay's random seed) and in the 10 corrected plays. The 6-play drop on the same game measures how much of 115 is specific to this file and these seeds. SF-ATL is one play short of 90%.

**SF-ATL failures (12),** with facts in [`2026_07_SF_ATL.spots.jsonl`](../evidence/film-room-second-game-2026-12-12/2026_07_SF_ATL.spots.jsonl) (`scripts/research/film-room-second-game/classify.mjs`):

| Class | Plays | Same class on SEA-DEN |
|---|---|---|
| Catch at speed with 0 to 1 yd after the catch: the receiver runs through the spot (0.1 to 0.8 yd of forward progress adds to it) | 22, 34, 123, 133, 142, 150 | 77, 168, 182 |
| Kick return slides past the spot | 1, 92 | 8, 41 (slide prediction) |
| Out-of-bounds return ends at the wrong spot | 15, 153 | none |
| Long catch-and-run overshoots | 167 | none |
| No tackle: the play times out | 164 (QB run up the middle) | none |

Play 142 (SF-ATL) and SEA-DEN nflverse index 145 end with the legal spot past the goal line on plays that were not touchdowns. By rule that would be a touchdown. Film Room reports it as a spot discrepancy; it does not clamp the spot.

**Reading.** The controller transfers to a new game at about the same rate (89.6%), so the constants are not badly overfitted to SEA-DEN. The main shared defect is the small-YAC catch: 6 of 12 failures on SF-ATL and 3 of 8 on SEA-DEN. It needs a catch-and-stop approach in the Film Room controller, not a constant change. No tuning was done after this evaluation.

### Unresolved discrepancies on the gate (8 of 123, after forward progress and the source fix)

| Play | Kind | Error (yd) | Class |
|---|---|---|---|
| 77, 168, 182 | complete | -1.31, +2.93, +1.46 | Small-YAC catch at speed |
| 8 | sack | -2.64 | Pile slide prediction (sack pile) |
| 41 | complete | -1.04 | Pile slide prediction |
| 137 | sack | -1.76 | Driven back; the forward-progress point is still 1.76 yd short |
| 82, 171 | complete | +1.01, +1.02 | Head-on tackle: slide prediction aimed the physical rest point at the spot |


Errors are unchanged by the source fix. 127 (punt, -1.75 yd with the mirrored line of scrimmage) passes after it.

The original ten (2026-12-12 morning): 4, 25, 161, 172 are now fixed by forward progress; 137, 77, 168, 182, 8 and 41 remain as above.

### Route replay hash test (2026-12-12)

`test/routes.mjs` pinned SHA-256 hashes of four whole historical replays from `7dd7613`, the commit that extracted `engine/routes.js` from the historical director. Bisect from `7dd7613` to `fd9d9de`: the first commit that changes the hashes is `67f6621`, the intended removal of the tackle warp, which changes tackles and not routes. The nine original route offsets are equal at `7dd7613` and now; `routes.js` has only gained routes since. So the test was not wrong about routes; it measured the whole replay. Fix, without refreshing hashes: the test now pins the nine original route offsets taken from `7dd7613` and checks that the four replays are deterministic. Whole-replay outcomes are covered by the Film Room acceptance suite. It runs in `test:shared`.
