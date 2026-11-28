# Liquid AI remaining component sweep — 2026-11-28

Scope: source-reviewed Gridiron research `1e69031d018889c69874043ee7698c69e5d727f0`, LP integration `f766b5550f6174636ff1fc1d135a3cd86237e07b`, LP dev model handbook `eb6774794fe6a20319caa5352a890f30306cf0f9`. No policy fixes during sweep; no LP repin, host batch or production work. Latest CI [46163972557](https://github.com/micahp/gridiron-physics/actions/runs/46163972557): broad passing regression passed (fumble witness seed 27, 28 attempts); possession support fails on original run seed 19 at line 73, not the pass/interception contracts. Man audit 369 exact-truth steering decisions, 34 occluded, no delivered receiver estimates; zero zone negative-control decisions. Keep all original failures and pin witnesses only in closure stage.

## Consolidated closure queue

P0 is game legality or broken causal contract; P1 behavior realism/information boundary; P2 calibration/completeness. Source-confirmed does not mean runtime-reproduced.

| ID | Priority | Source evidence at sweep base | Required closure |
|---|---|---|---|
| Q1 | P0 | passing.js 621–647, 669–717, 811–849: retro QB reads exact positions; detailed gaze targets live receiver position; no-progression readiness uses live depth; release/engagement read directly | One causal QB path, same information budget, gaze from call/known observations; prove no hidden coordinates or private readiness, preserve pressure cues |
| Q2 | P1 | passing.js 1760–1789; executed man audit 34 occluded decisions | Bounded receiver tracking with pre-snap knowledge and local contact; prove paired cases, do not tune toward desired completion |
| Q3 | P0 | passing.js 919–980, 1076–1091, 1578–1600: active route + physical range admits intentional receiver catch with no recognition flag; coverage defenders gated, rushers exempt; receiver gaze uses exact QB position | Separate geometric contacts, deliberate receiving/defending and accidental tips; verify actual recognition, reach and uninterrupted contact identity, not only policy tests |
| Q4 | P1 | passing.js 443–512, 1515–1557: protection and check-release rank instantaneous whole-front positions/engagement; shared arbitration physically limits contact but not knowledge | Inspect actual competing targets, line responsibilities, release and pressure; no unrelated new blocking policy |
| Q5 | P1 | passing.js 1369–1407: live QB truth; 546–577 refuses shed when opponent is not O, so turnover pursuit can fail against defensive escort blocks | Correct role-relative engagement ownership and prove both possession directions; distinguish tactile contact from scouting |
| Q6 | P1 | autonomous-run.js 563–597: fixed lanes, omniscient local threats and block state; 946–1028 DB run support global cue and exact RB steering | Reuse causal observation pattern with role leverage and dynamic gaps only if needed; audit FOV/occlusion and preserve prior paired runs |
| Q7 | P1 | passing.js 1240–1273, 1673–1693; autonomous-run.js 673–703: instant team escort, carrier avoidance, loose-ball chase and fumble return all use live truth | Unified possession/recovery observation boundary; no global phase knowledge claimed solved; keep physical contact referee separate |
| Q8 | P0 | autonomous-run.js 650–729 and test/autonomous-possession-support.mjs:73: original seed 19 no defensive recovery; failed test preserved | Capture exact RNG/contact and compare pinned pre-run candidate, retain original seed and require positive recovery witness, then test actual transition and geometry |
| Q9 | P0 | special-teams.js 279–333 and 1026–1043: kick recovery uses planar distance without explicit vertical eligibility; 505–542 returner catch check lacks descending/recognition test | Replay actual ball height, trajectory, contact opportunity; separate muff/recovery and actual legal touch; no arbitrary height tuning |
| Q10 | P0 | special-teams.js 518–528: fair catch selected after catch; 558–560 airborne goal-plane immediately touchback; 561–565 untouched loose kick automatically downed | Rule-grounded pre-catch signal, ball state and boundary cases; fail closed on unsupported restarts, no fabricated recovery |
| Q11 | P0 | special-teams.js 981–1024: block selected from holder proximity before kick launch, not actual ball contact; 873–874 blocked carrier target still clamped inside field | Reproduce blocked kick and goal-plane cases, require physical contact and continuous ball/return geometry; preserve saved failures |
| Q12 | P1 | special-teams.js 336–459 and 863–934: returner has delayed air observation but coverage/escort/loose chase/return lanes read world truth; FG protection nearest rusher, static snap/kick timers | Audit all 22 actual intents and visibility, role transitions, return tackle; preserve special-team output contracts |
| Q13 | P0 | results.js 85–134: failed record can reconcile ok; events-only lacks frame checks, spot X/holder-to-event/possession-chain completeness not fully independently checked | Explicit complete/legal/reconciled distinctions; independent event+geometry+stats checks, reject unsupported output |
| Q14 | P0 | LP gridiron_bridge.py 174–201, 367–419, 476–536; autonomous_game.py 402–462, 572–746, 1185–1500, 1632+: engine pin, source/rules/stats paths separate from play debugger | Integrate only reviewed new engine, run maintained preflight + real one-seed legal game; exact 35 failed Thanksgiving seeds and original cohort remain required; nine exact play replays are not full-game acceptance |
| Q15 | P2 | LP model card and gap matrix: formation, personnel, executable concept breadth, rating evidence, clock policy, penalty scope | Do not invent new architecture; compare existing pre-snap assets, legal full-game and real held-out data before forecasting adoption |

Special teams has only punt, kickoff and field_goal schema kinds. PAT uses LP rules/bridge rather than a distinct Gridiron schema; overtime, timeout and scoring restart legality require LP game-loop verification. No claim that all possible rules are implemented. The earlier coverage gate and assigned pursuit tests are narrow and remain unadopted. Source review also identifies long receptions and seconds-long carrier acquisition as realism warnings; not grounds to tune scoring.

## Single runtime sweep

Reuse prior native tick tracer, all four pass calls in both behavior modes, exact run seed 19 plus prior run, two saved kick failures, and five authored normal/return/fair-catch/muff special teams cases. For every call require instrumented/uninstrumented event/result/status parity, all 22 callbacks at each tick. Log actual QB input source, receiver contest draw vs prior read, protection/check-release/rush choices, run support cue, actual run-fumble draw, kick recovery height and prelaunch block facts; retain first role intents and execution counts. No invented outcome, no seed sweep, no new gameplay policy. Report missing witnesses explicitly; CI pending. The LP game loop, actual original failed games, browser animation and real NFL observations are not executed by this sweep.

## Closure order after sweep

1. Close existing red regressions and preserve evidence; pin pass fumble seed 27, reproduce run seed 19 against its exact baseline; don't silently replace it.
2. Fix P0 causal and legality defects in small independently tested changes. Keep shared physics and perception; avoid duplicating role systems.
3. Close P1 role/interaction defects in a coordinated manner with same-call controls and callback-order tests. No statistical tuning until mechanisms pass.
4. Verify bridge pin, independent replay/geometry/stats, full game smoke, exact failed seeds and original cohort subject to host approval. Then separate calibration and forecast gates.

