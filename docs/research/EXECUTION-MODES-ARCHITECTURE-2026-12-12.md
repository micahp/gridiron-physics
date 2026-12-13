# Execution modes architecture

**2026-12-12 | Owner architecture decision.** Gridiron keeps three football execution modes permanently. All three are supported products.

1. **Film Room:** historical football reconstruction. The recorded result is authoritative.
2. **Autonomous:** independently generated football simulation. No historical outcome is known or used.
3. **Playable:** human-controlled football gameplay.

Film Room is not deprecated. Its historical reconstruction requirements stay. Historical outcomes are authoritative in Film Room only, and Film Room reaches them through its own controller, never by warping bodies or the ball. No historical outcome constraint enters Autonomous or Playable. The direction is shared football mechanics, player models and animation infrastructure, with separate historical, autonomous and interactive controllers. No wholesale rewrite or consolidation now. The immediate product objective is the playable mobile football game.

![Execution modes: shared and mode-specific components](../diagrams/execution-modes.svg)

## 1. Components (measured on main `17b365f`)

Import closure per page, from `scripts/research/execution-modes/import-closure.mjs` ([output](../evidence/film-room-spots-2026-12-12/import-closure.json)). Playable from its branch's imports.

| Layer | Component | Film Room | Autonomous | Playable today | Class |
|---|---|---|---|---|---|
| Mechanics | `engine/world.js` (bodies, locomotion limits, collision, engagement, wraps, held ball), `engine/ball.js` (flight), `engine/constants.js`, `engine/rng.js`, `engine/routes.js` | Yes | Yes | No | Shared |
| Presentation | `web/render.js` (field, primitive player bodies, six cameras), `web/replay-pose.js`, `web/cmu-bvh.js`, `web/qb-cmu-motion.js`, `web/qb-live-replay.js`, `web/qb-replay-animation.js`, `web/vendor/` (three.js) | Yes | Yes | No (own renderer) | Shared |
| Controller | `engine/play.js` (historical director: assignments from play-by-play, tackle at the recorded spot), `engine/game.js` (game sequence) | Yes | No | No | Film Room |
| Controller consumers | `engine/what-if.js`, `web/what-if.js`, `web/prototype*.js` (matchup prototype) | Use `play.js` | No | No | Film Room |
| Controller | `engine/autonomous/` (perception, decisions, executors split and unified, contact attempts, carrier rulings, results, special teams), `engine/autonomous-run.js` | No | Yes | No | Autonomous |
| Pages | `index.html` + `web/app.js`; `autonomous.html` + `web/autonomous*.js` | Film Room | Autonomous | | Mode |
| Playable prototype | `play.html`, `web/play/{game,input,field}.js`, `web/mesh/*` (skinned body, paired tackles, tackle probability), `web/stack/*`, `web/rigged-player.js` on `feat/rigged-animation-controller` (`b7d750b`, not on main) | | | Yes | Prototype, separate loop |
| Controller | `web/playable/session.js` (Playable controller: builds the viewer's inside-zone call, steps `startInsideZone`), `web/playable/worker.js` (paces `step()` against wall time), `web/playable/page.js` + `playable.html`, `web/play/input.js` (the prototype's touch stick, unchanged) | No | Steps the autonomous run executor | | Playable (vertical slice, 2026-12-12) |

Findings:

- Film Room and Autonomous already share the mechanics and presentation layers. Their controllers are separate. No Autonomous module imports `engine/play.js`.
- Playable shares nothing on main. Its game loop, movement, tackle resolution (a probability roll) and player models are its own. It is not the engine's football.
- Each controller owns its own contact-to-outcome step: Film Room decides when contact becomes the tackle at the recorded spot (`play.js` `tryTackle`); Autonomous resolves contact attempts and rulings from ratings and rules (`contact-attempts.js`, `carrier-rulings.js`). Both use the shared `World.wrap`. This difference is by design: historical authority versus generated outcome.
- The Playable branch has the better player models (skinned mesh, hands, paired tackle clips). The shared renderer has primitive bodies.

## 2. Tests and CI

Mode-specific acceptance is now separate from shared physics invariants (`package.json`):

| Suite | Command | Contents | Mode |
|---|---|---|---|
| Shared invariants | `npm run test:shared` | `film-room-physics-invariants.mjs` (World contact solver: synthetic witnesses, then penetration and pre-snap checks on every historical play as a driver), `film-room-visual-geometry.mjs` | Shared |
| Film Room acceptance | `npm run test:mode:film-room` | `validate.mjs --strict` (recorded spots, 90% gate; speed plausibility), `historical-tackle-continuity.mjs` (whistle at the physical ball: no warping), `film-room-acceptance.mjs` (direct snap to the named runner), What-If, matchup prototype | Film Room |
| Autonomous acceptance | `npm run test:mode:autonomous` | `test:autonomous`, full-snap role regression, QB progression, viewer playbook | Autonomous |
| Playable acceptance | `npm run test:mode:playable` | `playable-acceptance.mjs`: batch, stepped, Playable and viewer runs identical with no human input (5 setups); 18 scripted human runs that reconcile, start control at the handoff, stay within vmax and replay exactly from their recorded input; rules under human control (sideline, own end zone) | Playable |
| Playable browser | `npm run test:playable:browser` | `playable.browser.mjs`: phone viewport, real touch events, two snaps to the whistle, no page errors, screenshots | Playable |

The ball-spot and direct-snap checks moved out of `film-room-physics-invariants.mjs` into the Film Room suite. The ball-spot check was a duplicate of `validate.mjs`.

CI: [`.github/workflows/execution-modes.yml`](../../.github/workflows/execution-modes.yml) runs on pushes to `dev` and `main` and on pull requests into them. A `changes` job maps the changed paths to groups with [`scripts/ci/mode-groups.mjs`](../../scripts/ci/mode-groups.mjs): each mode's dependencies are its measured import closure (static and dynamic imports, `new URL(..., import.meta.url)`, page fetches and scripts) from its npm suite and pages, not a hand-written list. A file in more than one mode's closure runs every mode; a file in one closure runs the shared invariants and that mode; an unreached file under `engine/`, `web/`, `data/` or `assets/` runs every mode. `test/ci-mode-groups.mjs` checks the classification in the `changes` job. A manual run runs everything. The older per-topic workflows are unchanged.

Measured, not assumed: the autonomous suite imports the historical director (`test/autonomous-kneel.mjs`, `autonomous-spike.mjs`, and the `autonomous-rules.mjs` source hashes), so `engine/play.js` runs every mode. Playable steps the autonomous run executor, so `engine/autonomous-run.js` and `engine/autonomous/` run Autonomous and Playable.

## 3. Smallest integration path toward the playable mobile game

Goal: a human controls one player while the engine's own football runs the other 21, on a phone. No rewrite.

**Status 2026-12-12: steps 1 to 5 and 7 done for one play (inside zone, branch `feat/playable-inside-zone`).**

- Step 1. `simulateInsideZone` is now `startInsideZone` plus a loop: the old `while` body is `tick()`, the post-loop code is a cached `result()`. `simulateInsideZone` calls `step()` to the whistle, so batch and Playable run one loop body. Exact parity: 104 full records (4 run concepts, 3 fronts, 2 shells, 2 sides, 2 seeds through the viewer, and 8 unassigned seeds) hash identical before and after the change.
- Step 2. One hook, `humanDrive`, before the decision cadence check: while the running back carries the ball after the handoff (no tackle, fumble or loose pitch), the stick `{forward, left}` sets his desired velocity (`p.dv`, scaled by his own `vmax`). `World` applies his limits; the executor resolves blocks, contact, tackles, fumbles, the whistle and the result. A null stick leaves him to his own brain, which is why the parity holds with an idle stick.
- Step 3. Inside zone, 11 personnel, the viewer's own call (`buildViewerCall`). The viewer runs nickel inside zone on the unified executor, which is not steppable yet, so Playable refuses nickel (fails closed) and offers 4-3 over, 4-3 under and 3-4 odd, which the viewer runs on the same split executor.
- Step 4. A module worker paces `step()` against wall time and posts recorded frames; the page only draws. Cost measured in Node on this host: 0.5 to 0.9 ms per 1/120 s tick. Phone cost is not measured yet.
- Step 5. `web/play/input.js` copied unchanged from the prototype. A chase camera (new `chase` mode in `web/render.js`, presentation only) looks straight downfield, so stick up is forward and stick right is the engine's offense-left (+y attacking +x; the renderer draws field y as three.js z).
- Step 7. Playable acceptance and CI job above.

Findings from the slice (not fixed; no new player intelligence):

- Fixed 2026-12-12: a carrier who stood still was not always tackled (unblocked gap fits 3.4 and 3.8 yd away held their landmarks until the 3.5 s no-progress watchdog ended the play). Both executors now share `frontFitPursues`: a runner behind the line who is not advancing toward it is attacked. All 21 scripted Playable snaps resolve; detail in [local possession dispatch](LOCAL-POSSESSION-DISPATCH-2026-11-28.md#run-recognition-audit-2026-12-12).
- A fumble ends human control; the engine runs the loose ball and any return (one scripted run: the running back recovered his own fumble and the fumble-return brain scored).
- The shared pose sampler (`web/replay-pose.js`) caches per record object and assumes a complete record; the page hands the renderer a new record object per frame chunk.

Next: play a snap on a physical phone; measure tick cost and frame rate there.

1. **Step the existing autonomous executor.** It now runs a whole play in one loop (`engine/autonomous/passing.js:2568`, `engine/autonomous-run.js:1354`). Expose the same loop body as one tick at a time. Headless runs keep stepping to the end, so there is still one loop and one code path.
2. **One control hook.** An optional input for one player id sets that player's desired velocity (`p.dv`) each tick, in place of his autonomous brain. `World` already turns `dv` into motion within each player's own speed, acceleration, cutting and traction limits, so the human gets the same physics as everyone else. No new mechanism.
3. **First vertical slice: inside zone, human runs after the handoff.** The carrier is the simplest role to hand over: blocking, pursuit, tackling, whistle and result stay autonomous. Then a receiver after the catch, then the QB.
4. **Run it in the existing Worker** (`web/research-lab-worker.js` pattern) so the main thread stays free on phones. The mobile release evaluation measured 3 to 5 s of blocked main thread at Snap.
5. **Reuse the prototype's input** (`web/play/input.js`: virtual stick and buttons) as the input layer only. Keep its game loop and probability tackle out.
6. **Later:** move the prototype's skinned bodies and clips into the shared presentation layer, driven by the engine's pose codes. Animation shows what physics decided; it never decides an outcome.
7. **Acceptance for Playable:** deterministic replay of a recorded input stream, the shared invariants, and possession and rules checks from the autonomous suite. Add a Playable path group and job to CI.

Not part of this path: navigation (path feasibility for non-carriers), new player intelligence, engine consolidation, Film Room changes.

## 4. Film Room regression (G1), resolved

The historical end-spot gate fell from 123 to 79 of 124 when the dev merge removed Film Room's positional warp. The Film Room controller now reaches 114 of 124 without warping, 115 of 124 with forward progress as the legal spot, and 115 of 123 after 9 source defects in the game file were fixed (154 became an incompletion and left the gate). Detail and the classification of every failure: [Film Room record, G1 resolution](FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md#g1-resolution-historical-end-spot-regression-2026-12-12).
