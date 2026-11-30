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
