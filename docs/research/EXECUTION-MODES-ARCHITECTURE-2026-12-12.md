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
| Playable | `play.html`, `web/play/{game,input,field}.js`, `web/mesh/*` (skinned body, paired tackles, tackle probability), `web/stack/*`, `web/rigged-player.js` on `feat/rigged-animation-controller` (`b7d750b`, not on main) | | | Yes | Playable, separate loop |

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
| Playable | none on main | Add with the Playable controller | Playable |

The ball-spot and direct-snap checks moved out of `film-room-physics-invariants.mjs` into the Film Room suite. The ball-spot check was a duplicate of `validate.mjs`.

CI: [`.github/workflows/execution-modes.yml`](../../.github/workflows/execution-modes.yml) runs on pushes to `dev` and `main` and on pull requests into them. A `changes` job maps the changed paths to groups. A shared change runs the shared invariants and every mode. A mode change runs the shared invariants and that mode. A manual run runs everything. The older per-topic workflows are unchanged.

## 3. Smallest integration path toward the playable mobile game

Goal: a human controls one player while the engine's own football runs the other 21, on a phone. No rewrite.

1. **Step the existing autonomous executor.** It now runs a whole play in one loop (`engine/autonomous/passing.js:2568`, `engine/autonomous-run.js:1354`). Expose the same loop body as one tick at a time. Headless runs keep stepping to the end, so there is still one loop and one code path.
2. **One control hook.** An optional input for one player id sets that player's desired velocity (`p.dv`) each tick, in place of his autonomous brain. `World` already turns `dv` into motion within each player's own speed, acceleration, cutting and traction limits, so the human gets the same physics as everyone else. No new mechanism.
3. **First vertical slice: inside zone, human runs after the handoff.** The carrier is the simplest role to hand over: blocking, pursuit, tackling, whistle and result stay autonomous. Then a receiver after the catch, then the QB.
4. **Run it in the existing Worker** (`web/research-lab-worker.js` pattern) so the main thread stays free on phones. The mobile release evaluation measured 3 to 5 s of blocked main thread at Snap.
5. **Reuse the prototype's input** (`web/play/input.js`: virtual stick and buttons) as the input layer only. Keep its game loop and probability tackle out.
6. **Later:** move the prototype's skinned bodies and clips into the shared presentation layer, driven by the engine's pose codes. Animation shows what physics decided; it never decides an outcome.
7. **Acceptance for Playable:** deterministic replay of a recorded input stream, the shared invariants, and possession and rules checks from the autonomous suite. Add a Playable path group and job to CI.

Not part of this path: navigation (path feasibility for non-carriers), new player intelligence, engine consolidation, Film Room changes.

## 4. Film Room regression (G1), resolved

The historical end-spot gate fell from 123 to 79 of 124 when the dev merge removed Film Room's positional warp. The Film Room controller now reaches 114 of 124 without warping. Detail and the classification of every failure: [Film Room record, G1 resolution](FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md#g1-resolution-historical-end-spot-regression-2026-12-12).
