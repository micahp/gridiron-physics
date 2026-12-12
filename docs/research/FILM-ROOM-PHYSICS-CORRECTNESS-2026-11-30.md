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

**Limits.** The replay is chaotic: the same three constants at nearby values give 106 to 116 of 124. The chosen values (2 m/s², 3 m, 1 m/s) sit in the most stable region measured (113 to 114). Two plays that passed before now fail (161, 172; both driven back). The constants are fitted on the one game the gate measures; a second historical game would test them. `test/routes.mjs` fails on unmodified main too (source hash pin); not related.
