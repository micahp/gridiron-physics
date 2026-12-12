# Mobile release evaluation

**2026-12-12 | Owner direction:** ship the mobile football game. Stop open-ended player intelligence and physics research. Reuse the playbook lab and the whole-play audit for one bounded release evaluation. No new gameplay mechanism and no production repin without review.

![Mobile release recommendation](../diagrams/mobile-release-evaluation.svg)

**Revisions.** Candidate `07c2f44` (`candidate/engine-changes`, engine as at `5e73339`). Dev `402de95` (the current viewer default). Ordinary reference `2e8b5a5c`. Viewer: [`autonomous.html`](../../autonomous.html) with [`web/autonomous-playbook.js`](../../web/autonomous-playbook.js).

## Recommendation

**Ship** the autonomous playbook viewer on phones with the **dev engine `402de95`** and **15 of the 16 exposed plays** (remove pitch). The engine is structurally clean on every exposed call: 2,016 of 2,016 dev and candidate runs completed and reconciled, every play executed its own mechanism, and every candidate run repeated exactly. The blockers are in the viewer, and each has a viewer-only fix that changes no football outcome.

**Fix before shipping** (no engine change):

1. Run the simulation in the existing Worker (`web/research-lab-worker.js`) instead of the page's main thread. Snap now freezes the page: 3.0 to 5.3 s to playable, single tasks up to 1.4 s on a desktop CPU.
2. Give each Snap a new seed and show it for replay. The fixed default seed 10000 decides most pass results across all 80 pass cells: 75% incomplete, 0 interceptions, 0 negative plays. Seed 10001 gives 54 interceptions on the same 320 calls.
3. Remove pitch from the release play list. Every pitch run has a ball jump in the movement audit (192 of 192), and 68 of 192 pitches fumble (47 lost).
4. Fix the phone layout: overlapping header links (iPhone 13, iPhone SE), a field covered by the banner and two rows of camera buttons on iPhone SE, and banner text under the camera buttons in landscape. Raise buttons from 31 px toward 44 px.
5. Smooth the ball into the catcher's hands in the renderer. The ball moves to the hands in one frame on about 86% of caught passes (839 of 2,016 candidate plays). The rendered ball is a display; the recorded catch is unchanged.
6. Remove research copy and lab links from the release page. Fix field direction to +1 (the control adds no football, and the mirrored jet sweep has a ball jump on 16 of 16 runs, against 0 of 64 unmirrored).

**Keep the candidate on its branch.** It is as clean as dev structurally, completes more passes (743 against 523 of 1,296) and has fewer negative plays, but its full suite has not run at `5e73339`. Shipping it adds an unverified change for no release need. Do not use the ordinary engine: it accepts 96 of the 2,016 exposed calls and every one of those 96 has the ball away from the carrier and a possession change at a distance.

**After release:** run-play fumble frequency (128 of 736 generic run plays, seed-driven, lower with real ratings), the seed-driven interception swings, the remaining small movement defects, real-roster profiles as a user option, path feasibility and the other blocker-register items, better player models (the prototype's skinned mesh), and the decision on the touch-controlled prototype, which does not use the engine.

## 1. What "the mobile game" is today

Two surfaces exist. They do not share gameplay code.

| Surface | Where | Football engine | Input | Status |
|---|---|---|---|---|
| Autonomous playbook viewer | `autonomous.html`, on `dev` and the candidate | Yes: the real `simulateAutonomousPlay` for every snap | Play setup form, Snap, play/pause, scrub, speed, six cameras, tap to inspect a player | Phone layout rules exist (`web/autonomous.css`, `max-width: 920px`). Tested in the browser only at 1440 x 1000 |
| Playable prototype | `play.html` on `feat/rigged-animation-controller` (`b7d750b`, not in `dev`) | No. Its own game loop (`web/play/game.js`, 1,331 lines). Tackles are a probability roll | Virtual stick and action buttons (`web/play/input.js`), keyboard | Not tested on a real phone ([context summary](CONTEXT-SUMMARY-PLAYABLE-GAME-2026-11-18.md#7-open-issues)) |

This evaluation tests the engine through the viewer, because that is the only surface where the engine decides the play. Section 6 assesses both surfaces for models, animation, camera, controls and phone use.

## 2. Existing evidence (inventory, not rerun)

| Kind | Evidence | What it covers | What it does not cover |
|---|---|---|---|
| Playbook-wide | [Playbook execution lab](PLAYBOOK-EXECUTION-LAB-2026-11-28.md), manifest `test/fixtures/playbook-lab-v1.json`, `scripts/verify-playbook-lab.mjs` | 15 concepts, 2 default seeds (0 to 31 extended), both sides and directions, four shells; structural and mechanism witnesses | The viewer's 11/12/21 x five-front matrix. The 2026-11-30 viewer note says every cross-product cell was not run |
| Playbook-wide | `test/autonomous-viewer-playbook.mjs` | Each viewer concept and representative package and front; roster, frame and event parity | Not every cell, one seed |
| Playbook-wide | [Configuration ledger](FOOTBALL-ENGINE-CONFIGURATION-LEDGER-2026-12-01.md) | 1,536 matched pairs per arm on inside zone, slant-flat and RPO (server `09afcbfc` versus `cedea53`) | Older engines; three concepts |
| Movement integrity | [Movement overlap compare](MOVEMENT-OVERLAP-COMPARE-2026-12-10.md), `scripts/research/movement-overlap/` | Six pass plays x 50 seeds on dev `402de95` versus ordinary `a535995`; 20 movement checks against each engine's own limits | Runs, other packages and fronts; dev still had `ball_jump` on 94 of 300 plays |
| All-22 | [Whole-play audit](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md), [position inventory](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#position-evaluation-inventory-2026-12-11-g5), obstruction inventory | Six panel plays, every role graded on its own responsibilities; contact episodes; interaction layers | Panel only (11 personnel, nickel); one seed per witness |
| Rating sensitivity | [Liquid state native lab](LIQUID-STATE-NATIVE-LAB-2026-11-28.md), `scripts/liquid-state-ratings.mjs` | 44 single-rating groups x 8 seeds, zero execution failures; CIT unused in assigned passing; MCV and ZCV rejected by the schema | Real rosters. `data/research/liquid-state-lab-192/rating-sensitivity.json` says `not_run` |
| Real ratings | `scripts/liquid-lp-rating-ingest.py`, `scripts/liquid-named-rating-init.mjs` | The tools to send LP named ratings through the bridge and record initialized players | No output from these tools exists on this host. LP ingestion is unverified |
| Phone layout | `test/week7-mobile.browser.mjs` | Week 7 page on iPhone 13, iPhone SE and a landscape phone | Not the playbook viewer |

## 3. Bounded evaluation design

**Question.** For each play the viewer exposes, is it safe to show on a phone with the candidate engine, compared with dev and the ordinary engine, and do real player ratings or the exposed slider range cause bad behavior?

**Matrix.** Every exposed cell: concept x package x front x shell, as `viewerSetupSupported` allows (504 cells, 16 concepts). Calls come from the viewer's own `buildViewerCall`, so each engine gets the same JSON input. An engine that rejects the call is recorded as unsupported; nothing is retried with a different call.

| Arm | Engine | Profiles | Seeds | Side, direction | Runs |
|---|---|---|---|---|---|
| cand-generic | candidate | viewer default (OL 76, DL 75, RB 78, THA 75) | 10000 to 10003 | right, +1 | 2,016, each run twice for determinism |
| cand-mirror | candidate | default | 10000 | left, -1 | 504 |
| dev-generic | dev | default | 10000 to 10003 | right, +1 | 2,016 |
| ordinary-generic | ordinary | default | 10000 to 10003 | right, +1 | 2,016 |
| cand-real | candidate | Real players, `data/ratings.json`: DEN offense, SEA defense, best overall per slot, real mass | 10000, 10001 | right, +1 | 1,008 |
| cand-slider_low | candidate | Exposed extremes: OL 40, DL 99, RB 40, THA 1 | 10000, 10001 | right, +1 | 1,008 |
| cand-slider_high | candidate | Exposed extremes: OL 99, DL 40, RB 99, THA 99 | 10000, 10001 | right, +1 | 1,008 |

**Checks per run.** Status and failure reason; result reconciliation; `simulation_failure` events; whether the play's own mechanism happened (handoff to the RB, WR3 jet handoff after motion, backward pitch, RPO read, play-action fake, screen release, or a throw or sack); repeat hash; wall time; and the unchanged movement audit (`movement_audit.py`: speed, teleport, acceleration, clipping, contact at distance, block held apart, ball and possession checks). Outcomes (touchdowns, gains of 40 yards or more, losses of 10 or more, plays longer than 12 s, turnovers) are reported, not graded.

**Stopping rule.** One pass. No per-play investigation, no engine edit, no tuning. Each finding gets a release class and, at most, one sentence of cause from the existing evidence.

**Displaced work.** Navigation (path feasibility), A1, the G4 frozen-gate definition and the R1 full suite stay where the [blocker register](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#register-reassessment-after-the-whole-play-work) left them.

**Scripts.** [`scripts/research/mobile-release/`](../../scripts/research/mobile-release/): `runner.mjs` (matrix), `analyze.py` (summary), `run.sh` (the whole run). Evidence: [`docs/evidence/mobile-release-2026-12-12/`](../evidence/mobile-release-2026-12-12/).

## 4. Results: every exposed play

Source: [`summary.txt`](../evidence/mobile-release-2026-12-12/summary.txt), [`summary.json`](../evidence/mobile-release-2026-12-12/summary.json). Raw replays (1.7 GB) and per-arm coverage are on the work host in `/root/runs/gridiron-mobile-release-20261212`.

### 4.1 Structure and determinism

| Arm | Runs | Complete | Unsupported | Reconciliation fail | Mechanism not executed | Repeat differs | Wall p50 / p95 / max |
|---|---|---|---|---|---|---|---|
| candidate | 2,016 | 2,016 | 0 | 0 | 0 | 0 of 2,016 | 74 / 313 / 1,271 ms |
| candidate mirror | 504 | 504 | 0 | 0 | 0 | not run | 74 / 266 / 1,323 ms |
| dev | 2,016 | 2,016 | 0 | 0 | 0 | not run | 81 / 325 / 1,376 ms |
| ordinary | 2,016 | 96 | 1,920 | 0 | 0 | not run | 61 / 268 / 370 ms |

The ordinary engine accepts only six pass plays (slant-flat, flat-first, curls, four verticals, flood, dagger) in 11 personnel against the nickel front. It rejects the rest for formation (864), front (384), concept, route or assignment. Wall times are desktop Node; a phone is slower.

Executor: 64 of 2,016 exposed calls run on the unified kernel (11 personnel, nickel: inside zone, slant-flat, RPO, play action). The other 1,952 run on split compatibility. The viewer therefore shows mostly the split executor.

### 4.2 Movement audit (unchanged `movement_audit.py`)

Plays with each hard defect, all four seeds:

| Defect | candidate (2,016) | dev (2,016) | ordinary (96 run) | What a viewer sees |
|---|---|---|---|---|
| ball_jump (ball moves over 40 m/s between frames) | 839 | 648 | 47 | Ball snaps into the catcher's hands or the pitch receiver's hands in one frame |
| ball_flight_not_ballistic | 66 | 77 | 0 | Slight bend in a thrown or loose ball (up to 5 m/s² unexplained) |
| speed_over_vmax | 44 | 24 | 3 | Rare; up to 10.6 m/s |
| displacement_without_velocity | 28 | 20 | 0 | Rare one-frame step, up to 0.34 yd |
| ball_away_from_carrier | 0 | 0 | 96 | Carried ball drawn up to 4.2 m from the carrier |
| possession_change_at_distance | 0 | 0 | 96 | Catch from 3.9 m away |
| body_clipping | 0 | 0 | 18 | Bodies overlap up to 0.63 m |

Ball jumps occur at catches and pitch acquisitions only: about 86% of caught or advanced passes, and no incomplete pass. The candidate has more because it completes more passes. Pitch has a ball jump on 192 of 192 runs.

### 4.3 Outcomes (reported, not graded)

The seed sets most of the result, whatever the play or defense (all 80 pass cells per seed):

| Seed | Candidate pass plays: incomplete, interceptions, negative | Candidate run plays: fumbles, lost |
|---|---|---|
| 10000 (viewer default) | 240, 0, 0 of 320 | 40, 29 of 184 |
| 10001 | 64, 54, 32 | 36, 20 |
| 10002 | 152, 13, 13 | 52, 37 |
| 10003 | 88, 0, 5 | 0, 0 |

Dev shows the same pattern (seed 10000: 255 incomplete, 2 interceptions). This matches the known shared random-stream behavior (roadmap seed diagnostic). For a player who keeps the default seed, every pass call looks the same.

Per play over four seeds on the candidate: pitch 13 touchdowns, 47 lost fumbles in 192; power O 19 lost fumbles in 192; four verticals 22 interceptions in 160; RB screen 20 touchdowns in 160. The candidate and dev give the same result on 624 of 2,016 matched calls; run plays are nearly identical (128 against 127 fumbles over four seeds).

## 5. Ratings: real players and the exposed slider range

Same cells, seeds 10000 and 10001 (1,008 runs per arm). Plays with each hard defect:

| Arm | Complete | ball_jump | displacement | speed over vmax | ball not ballistic | ball away from carrier | Pitch fumbles |
|---|---|---|---|---|---|---|---|
| generic (viewer default) | 1,008 | 395 | 11 | 16 | 39 | 0 | 55 of 96 |
| real (DEN offense, SEA defense) | 1,008 | 368 | 51 | 6 | 14 | 0 | 13 of 96 |
| slider low (OL 40, DL 99, RB 40, THA 1) | 1,008 | 331 | 12 | 4 | 27 | 84 | 11 of 96 |
| slider high (OL 99, DL 40, RB 99, THA 99) | 1,008 | 357 | 7 | 24 | 13 | 0 | 0 of 96 |

- **Real profiles introduce no new failure class.** All runs complete and reconcile. Fumbles fall (pitch 55 to 13; pitch, power O, inside zone and jet sweep together 70 to 25). Displacement steps rise from 11 to 51 plays, mostly real WR1 (36) and FS (11), up to 0.35 yd in one frame. Release impact: low.
- **Slider extremes move results the expected way:** low gives 0 touchdowns and 7 long gains (generic 39 and 83); high gives 62 and 145. The only new defect is on pitch at the low extreme (84 runs, ball 1.33 m from the RB for one frame), which removing pitch also removes.
- The real roster comes from `data/ratings.json` (Film Room DEN and SEA). Best overall per slot gives a 71 QB (J. Stidham) and a 55 DE at left edge. LP named-rating ingestion is still unverified.

## 6. Models, animation, camera, controls and phone use

Measured with a scratch probe that repeats the checks in `test/week7-mobile.browser.mjs` on the playbook viewer (iPhone 13, iPhone SE, landscape 750 x 342), headless Chromium 148 with software GL, while the engine runs above shared the host. Screenshots inspected for inside zone and four verticals in Broadcast, All-22 and Follow. Not a real phone: frame rate and simulation time on a phone are not measured.

| Area | Playbook viewer (engine) | Playable prototype (no engine) | Release impact |
|---|---|---|---|
| Player models | Primitive bodies: cylinder limbs, sphere helmet (`web/render.js` `buildPlayer`). Readable at Follow distance; 15 to 20 px tall in portrait Broadcast | Smooth skinned mesh from signed-distance shapes, hands, about 15k triangles on phones (`bd81bfc`) | Acceptable for a first release if the copy does not promise more |
| Animation | Replay pose from the engine (stance, run, down) for all 22; CMU motion for the admitted QB only (`402de95`). No catch, tackle or block animation | 33 hand-authored actions, paired tackles, hand-held ball; still reads as hand-written up close | Acceptable; tackles and catches read as bodies meeting, not as animations |
| Camera | Six modes with fixed vertical field of view (`render.js` `updateCamera`). Portrait Broadcast frames the play but players are small; Follow is the clearest on a phone | Game camera plus test cameras | Default to Follow or All-22 on narrow portrait screens (a viewer setting, not engine) |
| Controls | Setup form, Snap, play/pause, scrub, speed, camera buttons, tap to inspect. All in view on the three phones; page does not scroll away (week 7 checks pass) | Virtual stick, action buttons, keyboard | Viewer controls work. Buttons are 31 px tall, under the common 44 px touch target |
| Layout defects | Header links overlap and clip on iPhone 13 and iPhone SE. On iPhone SE the field is 168 px tall and the banner plus two rows of camera buttons cover most of it. In landscape the banner text runs under the camera buttons | Not measured | Must fix: these are visible on first load |
| Responsiveness | The whole play is simulated on the main thread at Snap (`autonomous.js` `createPlay`). Snap to playable took 3.0 to 5.3 s, with single main-thread tasks up to 1.4 s (4.6 to 9.3 s and 2.8 s while the engine runs shared the host). The Action Lab already runs the same engine in a Worker (`web/research-lab-worker.js`) | 60 fps headless desktop; phone not measured | Must fix before release: a frozen page for seconds after Snap. Reuse the existing Worker path |
| Copy | Research labels: "prospective execution", "Research calls only; not LP full-game admission", links to Action Lab and Film Room, decision panels | Game copy | Must fix: the release page should not read as a lab |
| Errors | No page errors on the three phones | Not measured | None |

The probe is [`scripts/research/mobile-release/phone-probe.mjs`](../../scripts/research/mobile-release/phone-probe.mjs). Results: [`phone-probe-idle.json`](../evidence/mobile-release-2026-12-12/phone-probe-idle.json), [`phone-probe-loaded.json`](../evidence/mobile-release-2026-12-12/phone-probe-loaded.json). Screenshots: [iPhone 13 Broadcast](../evidence/mobile-release-2026-12-12/iphone13-inside_zone-broadcast.png), [iPhone SE All-22](../evidence/mobile-release-2026-12-12/iphoneSE-four_verticals-all22.png), [landscape Follow](../evidence/mobile-release-2026-12-12/landscape-four_verticals-follow.png).

## 7. Findings by release impact

| # | Finding | Evidence | Class | Smallest action |
|---|---|---|---|---|
| 1 | Snap freezes the page while all 22 players are simulated | 3.0 to 5.3 s, tasks up to 1.4 s, desktop | Blocker | Use the existing Worker path |
| 2 | Default seed fixes most outcomes | Seed 10000: 240 of 320 passes incomplete, 0 interceptions | Blocker | New seed per Snap, shown for replay |
| 3 | Phone layout: overlapping header, covered field (iPhone SE), label under camera buttons (landscape) | Screenshots | Blocker | CSS only |
| 4 | Pitch: ball jump every run, 35% fumbles | 192 of 192; 68 of 192 | Blocker for pitch | Remove pitch from the release list |
| 5 | Ball snaps to the catcher in one frame | 839 of 2,016 plays, all at catches | Fix before ship | Renderer smoothing of the drawn ball only |
| 6 | Research copy and lab links | Page text | Fix before ship | Release copy |
| 7 | Mirrored jet sweep ball jump | 16 of 16 mirrored, 0 of 64 not | Fix before ship | Fix field direction at +1 |
| 8 | Engine choice | Dev and candidate both clean; candidate full suite not run | Decision | Ship dev `402de95`; keep the candidate on its branch |
| 9 | Ordinary engine coverage | 96 of 2,016 calls; carried-ball and catch-distance defects on all 96 | Not viable | Do not ship |
| 10 | Tap targets 31 px | Probe | Fix before ship | CSS only |
| 11 | Run-play fumbles, seed-driven interception swings | 128 of 736 run plays; 0 to 54 interceptions per seed | After release | Full-game balance work (scoring quarantine) |
| 12 | Real-profile one-frame steps (WR1, FS) | 51 against 11 plays | After release | None for release |
| 13 | Small movement defects (speed over vmax, bent ball flight) | 2% to 3% of plays | After release | None for release |
| 14 | Players small in portrait Broadcast | Screenshots | After release | Default camera per aspect |
| 15 | Primitive player models, no catch or tackle animation | `render.js` | After release | Reuse the prototype's skinned mesh later |
| 16 | Touch prototype is a separate game without the engine | `web/play/game.js` imports | Owner decision | Do not ship it as the engine's game |
| 17 | Path feasibility and other all-22 interaction gaps | [Turning point 08](turning-points/2026-12-11-08-target-choice-to-navigation.md), register | After release | Register, unchanged |

None of the release items needs a new gameplay mechanism, an engine change or a repin.

## 8. Limits

- Four seeds per cell; side and direction mirrored on one seed. Seeds dominate outcomes, so outcome counts are per seed, not rates.
- The movement audit checks each engine against its own limits. It does not judge football quality or how a play looks; a person must still watch a sample in the viewer.
- No real phone. Wall times are desktop. Phone CPU, GPU, memory and battery are unmeasured.
- The real roster is one pairing (DEN offense, SEA defense) from the Film Room data, not LP named ratings.
- Candidate and dev differ on 1,392 of 2,016 matched calls; this evaluation does not explain why.
- The playable prototype was assessed from its branch and summary only, not run.
