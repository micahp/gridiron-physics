# Consumer game integration — original play.html

This branch starts from main `a1ed8a235835fedd60fbd3813e6fd9dcc48800cb`, not the separate Astra Saturday frontend. It restores the original `play.html` layout, procedural field, stadium, and original smooth skinned mesh/animation sources from `b7d750b`. No licensed legacy rig or proprietary team assets are included. The old probabilistic tackle and random CPU-drive loop is not restored.

Launch: `npm run serve`, open `http://localhost:8080/play.html`. On a phone on the same trusted network substitute the host's LAN address. The existing `playable.html` remains an inside-zone diagnostic; Film Room and Autonomous remain separate products.

## Runtime
- `web/play/game.js`: launch, teams, controls, play selection, clocks, scores, down/spot/possession, quarter breaks, final and rematch.
- `web/play/live.js`: actual worker stepping of shared split run and pass executors, or contested special-teams simulation. Input changes intent before future physics steps. No random score table.
- `web/play/football.js`: viewer call, six supported concepts, four shells, human selection, desired velocity; `rules.js` receives actual terminal/clock data; `special.js` uses existing special-teams engine.
- `web/play/visual.js`: receives authoritative engine frames and uses original skinned models, field, stadium and presentation-only animations. Frame poses/positions never feed back into the outcome. The old paired-tackle presentation code is present in its visual dependency but no synthetic struggle or positional outcome controller is invoked.

## Verification
`npm run test:play-full` checks isolated state, batch/stepped parity, steering, targets, kicking and six headless games. `npm run test:playable:browser` retains the diagnostic browser test and adds the actual consumer entry point, clock and timeout sequence, real touch/keyboard input, two complete short games and rematch, with screenshots. This document is an implementation record, not a statement that the new tests passed. Check the Actions run.

## Known limitations
Exhibition clock/OT rules are simplified, not a full NFL ruleset; CPU timeout decisions and user-controlled special-teams returns/coverage are absent. Six concepts and four defensive shells are the current supported set. The original advanced paired tackle animations are not integrated with authoritative live contact events. A known stationary-carrier no-progress failure remains a release blocker if observed. Actual mobile performance, physical-device input, enjoyment/balance, and App Store packaging have not been established. Do not claim a complete release until the product gates are satisfied. No Legendary Picks production pin or deployment is changed.
