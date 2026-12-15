# Gridiron Saturday

From the repository root run `npm run serve` and open [Gridiron Saturday](http://localhost:8080/saturday.html). No build or asset downloads are needed. On a phone on the same trusted network, replace localhost with the computer's LAN address. Use landscape for play.

## Player motion

Run a play from scrimmage in Practice and choose **Replay** after the whistle. The half-speed sideline camera follows the ball carrier or intended target. Restart, close or let the clip return to the play result. Replay does not start another worker or settle the play again.

![Receiver before and after, 3.1 seconds after the snap](players.jpg)

The [uniform and equipment mesh](../../web/saturday/athlete.js) and [action controller](../../web/saturday/motion/playback.js) are specific to Saturday. See [joint ownership and limits](../animation/OWNERSHIP.md). Other views default to the original player factory. Screenshots in the stadium section predate the new player models.

## Hill Country Field

Open **360° Stadium view** from the title screen. Drag to orbit and change height, use the mouse wheel to zoom, or select Corner, Midfield, End zone or Upper deck. Arrow keys move the view. Press Escape or Menu to return. This is a fictional Austin venue with a continuous camera path. There is no numbered seat map.

![Corner view](hill-country/bowl.jpg)

[Title screen](hill-country/title.jpg) · [Midfield](hill-country/mid.jpg) · [End zone](hill-country/end.jpg) · [Behind the quarterback](hill-country/line.jpg) · [Live play](hill-country/play.jpg) · [Portrait](hill-country/mobile.jpg)

[Stadium construction](../../web/saturday/stadium.js) uses curved grandstands, textured crowds, roof trusses, a procedural sky and scoreboards. The same scene renders in the tour and in play. Opening Practice and selecting Slants, snapping and throwing to receiver 2 completed through a tackle in Chromium with software WebGL. A standalone build also finished a 15-second-per-quarter exhibition, Austin 7–0 Houston, with simulated touch input. [Touchdown](hill-country/touchdown.jpg) · [Halftime](hill-country/halftime.jpg) · [Final](hill-country/final0.jpg). Phone hardware performance has not been measured.

### Captures from the previous stadium

[Watch a practice run and pass](practice.mp4) · [Matchup](teams.jpg) · [Play call](calls.jpg) · [Pre-snap](ready.jpg) · [Run](rush.jpg) · [Pass](pass.jpg) · [Defense](defense.jpg) · [Tackle](tackle.jpg) · [Touchdown](touchdown.jpg) · [Half](halftime.jpg) · [Final](final0.jpg)

## First drive

Choose **Full game** for the opening kickoff, four quarters and overtime if tied. It opens with a camera intro of about 17 seconds over Hill Country Field: the crowd, each club's end zone, the lineup and a crane shot down to the field. **Skip intro**, Escape, Enter or Space starts the kickoff at once, and Rematch skips it. Choose **Quick play** to skip the kickoff: you start with first and 10 at your own 25 and play one quarter, with the same overtime if tied. Or open Matchup and tap either club to change it. You wear the colored jersey on both sides. The gold circle marks your player. In Practice, Red zone puts the offense on the opponent's 20.

| Action | Touch | Keyboard |
|---|---|---|
| Play selection | Tap a card | Click a card |
| Snap or kick | Snap or Kick | Enter |
| Steer | Drag on left | WASD or arrows |
| Throw | Numbered receiver button | 1–5 |
| Sprint | Hold Sprint while moving | Hold Shift while moving |
| Cut or close for a tackle | Cut or Tackle | Space |
| Switch defender | Switch | Q |
| Pause | Ⅱ | Escape |

Up follows the offense on every snap. On defense move down toward the quarterback. Release the stick to let the engine follow assignments. On runs the quarterback gives automatically. Wait for the handoff to cut. On passes, release after the route develops or scramble past the blue line. The gold line marks the first down. Take control after a catch or interception. A tackle command steers toward the ball briefly. Contact still has to occur.

## What runs

- [App](../../web/saturday/app.js) uses the existing stick, Three.js field and ball. It adds the menu, play diagrams, camera, receiver labels, four fictional teams, procedural stands, lighting, resolution adjustment, Web Audio and game UI. Art and sounds are generated in code. Saturday samples its action clips from the shared renderer’s actual frame history.
- [Worker](../../web/saturday/live.js) paces the simulation against elapsed time, accepts intent between ticks and sends 30 Hz frames. The gait and possession history extends as frames arrive. The camera and animation consume outcomes. Only the clock and rules reducer update match state.
- [Football](../../web/saturday/football.js) builds validated viewer calls with actual down, spot, clock and direction. All six plays use 11 personnel against a base 4–3 with man, zone or either blitz. The split [run](../../engine/autonomous-run.js) and [pass](../../engine/autonomous/passing.js) executors drive the shared World. Human movement supplies desired velocity. A human throw chooses an eligible route using visible receiver coordinates, with the existing accuracy, pressure, ball flight and contest logic. CPU quarterbacks keep their original perception and reads. The pass generator runs to completion in batch mode and yields before ticks in interactive mode. No sampled CPU drive results.
- The older prototype stays on its existing branch. Film Room, Autonomous and the inside-zone page keep their entry points. No production pin, NFL reducer or deployment changes.

## Exhibition rules and gaps

Full game: four quarters of 15, 45 (default) or 90 seconds. Quick play: one quarter of that length, which the engine sees as quarter 1 (overtime is always reported as quarter 5). The visible game clock advances with the live engine's elapsed time and during dead-ball time after in-bounds tackles and sacks. It stops after incomplete passes, out-of-bounds plays, scores and changes of possession. The 40-second play clock starts after an in-bounds down; a 25-second clock follows other ordinary downs, timeouts and quarter breaks. Delay of game moves the offense back five yards or half the distance, without consuming a down. Free kicks have no pre-snap countdown in this exhibition. The timeout button stops the game clock and resets the play clock; both sides have three per half. Pause, hidden tabs and technical loading freeze the between-play countdown. The special-teams engine owns legal clock runoff; extra points are untimed. A touchdown awards six points, followed by an untimed extra-point attempt; a score leads to a kickoff, and a safety leads to a free kick by the conceding team. The same field renders actual kick, protection, return and recovery frames. The visitor kicks to open the game and the home team kicks to open the second half. Short or illegal free kicks use simplified exhibition enforcement. Finish a touchdown try even at expiration. A regulation tie enters one additional timed exhibition quarter with two timeouts per side and a fixed opening kickoff; ties may stand after that period. This is not NFL overtime. Failures do not award points or consume a down. The final screen explicitly reports win, loss or tie.

Special teams use the existing contested simulator, not a flight-only approximation. The power meter maps to temporary effective kick ratings; returners and coverage are still CPU-controlled, and the entire special-teams sequence is computed in the worker before playback. Real rosters, a two-point play choice, NFL-specific overtime possession rules, NFL out-of-bounds clock restart nuances, CPU timeout strategy, native app packaging and real-device performance remain unverified or unimplemented. The user still initiates CPU snaps, so delay penalties on the CPU side are an exhibition simplification. The existing research and production modes are unchanged. The old screenshots, video and local-results section below are evidence of the earlier revision only, not of the updated game.

## Reproduce

Run from the project root with Node 22 or newer. Browser tests require Python Playwright and Chromium. Set CHROMIUM_PATH to an installed binary if needed.

```sh
npm run test:shared
npm run test:mode:film-room
npm run test:mode:autonomous
npm run test:mode:playable
git worktree add --detach ../saturday-baseline e63161c8dca4fef87fe5a9188a44e5a5ba16ae44
node test/saturday-rules.mjs
node test/saturday-athletes.mjs
FROZEN="$(cd ../saturday-baseline && pwd)" node test/saturday.mjs
npm run test:playable:browser
python3 test/saturday_browser.py
```

The frozen test compares all frames, terminal and events on twelve calls, then checks steering, target choice, six complete 45-second-quarter games, kicking, rulings and a growing replay. Without FROZEN it compares against current batch mode. The browser script overwrites its screenshots. The touchdown capture came from an earlier unseeded run. Add `?seed=2026` to reproduce the random call sequence. Live input timing also matters. The browser exposes `window.saturday` for phase, match, active job, selected player, input log with simulation times, terminal, recent frame intervals and renderer resource counts.

### Local results

All four repository commands above passed. The original 18-snap Playable suite still reports a no-progress failure among its accepted cases. The new frozen checks passed 12/12. Six headless exhibitions produced 136 terminals, including ten touchdowns, eight punts and four field goals. Scores were 7–10, 7–3, 21–0, 14–0, 10–7 and 3–0.

Before the stadium change, in a software-rendered Chromium run, two 15-second-quarter browser games finished 0–0 across 18 snaps with no reported page errors. The script exercised portrait menus, landscape play, simultaneous stick and sprint, receiver selection, defensive switching, halftime, rematch, a made [field goal](field_goal.jpg), and a paused and resumed punt. An earlier unseeded browser game finished 7–0. The short games highlight scoring risk. The two scripted calls on offense and immediate throws are a narrow test of balance.

That earlier run had a 33.3 ms median interval between live draws, versus 66.7 ms on another run. These are software-rendered desktop samples, with variable concurrent test load. The median of the last reported input-to-worker-frame samples per snap was about 74 ms, excluding display latency. Worker pump durations cover chunks of ticks. The renderer's resource counters are partial diagnostics. Sustained mobile frame rate, full memory use, heat, battery, sound quality and real-device touch latency remain unverified.

### Snap exchange case study

The 3D browser comparison is archived in [`docs/evidence/saturday-snap-2026-12-15`](../evidence/saturday-snap-2026-12-15/). It contains the same-seed under-center snap, shotgun snap, and Full Game opening captures. The paired gameplay captures use the same 3D camera framing before and after the center handoff animation update. The opening capture documents the added intro.
