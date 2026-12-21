# Engine benchmark

This is the canonical document for the permanent engine benchmark in `scripts/benchmark/`.
It says what the benchmark does, how to run it, and what the first full run found.
The full generated report of that run is in
[`docs/evidence/engine-benchmark-2026-12-16/REPORT.md`](../evidence/engine-benchmark-2026-12-16/REPORT.md).
Every number below comes from that report.

## What it does

- **Frozen inputs.** Each workload is built once from a pinned fixture revision. Every engine
  revision replays the same bytes. A scenario's identity is the sha256 of its canonical JSON.
  `freeze.mjs` refuses a rebuild with a different digest.
- **Any revision.** `registry.json` names the revisions. Any other git ref also works and gets
  the label `rev-<sha12>`. Each revision is extracted with `git archive`. Its git tree hash is
  computed again from the files, so the source of every run is proven.
- **Instrumented runs.** A module hook records the engine RNG draws. A `World.step` patch keeps a
  chained state hash, sampled every 6 ticks. A counter records `Math.random` calls.
  `BENCH_BARE=1` turns all of this off, so the instrumentation itself can be checked.
- **Comparison.** For each scenario, two revisions get one status: `UNCHANGED`,
  `BEHAVIOR_CHANGED`, `UNSUPPORTED`, `EXECUTION_FAILURE`, `INPUT_MISMATCH`, `NONDETERMINISTIC`
  or `UNVERIFIED`. On top of the status, labels show gained or lost football conditions and
  regressed or recovered assertions. `detail.mjs` finds the first tick that differs.
- **Storage.** `benchmark.sqlite` holds three tables: `arms`, `executions` and `comparisons`.
  `query.mjs` holds named questions, for example `dropped-catchable` and `lost-open-field`.
- **No gate.** `.github/workflows/engine-benchmark.yml` compares a pull request with its base
  and posts the report. A changed behavior is information for review, not a failure.

## Workloads

| Workload | What it runs |
| --- | --- |
| `historical-1000-v1` | The 1,000 calls of the 2026-12-01 four-engine audit |
| `mobile-matrix-v1`, `mobile-matrix-current-v1` | 2,016 mobile play calls each |
| `special-teams-v1` | 400 kicks and returns, plus 20 witnesses |
| `runner-state-witness-v1` | The runner-state witness seeds |
| `saturday-controls-v1` | 34 Saturday plays |
| `film-room-controls-v1` | 22 Film Room plays |
| `playable-full-game-smoke-v1` | 5 full Playable games |
| `lp-bridge-week12-v1` | 5 week 12 games through the LP V1 Complete bridge, seed 300001 |
| `test-scenarios-v1` | Engine calls captured from the test suite |

## How to run it

```
npm run benchmark:compare -- BASE HEAD          # two refs, CI plan
npm run benchmark:matrix -- --plan all          # every tier on every registered revision
node scripts/benchmark/lp-games.mjs --out DIR   # LP bridge games
node scripts/benchmark/analyze.mjs DIR          # build benchmark.sqlite
node scripts/benchmark/report.mjs DIR DIR/report
```

The default cache is `/root/runs/gridiron-benchmark`. Set `BENCH_CACHE` to change it. The
analysis works one workload at a time. Its peak memory on the full run was 1.6 GB.

## LP bridge

`research/lp-bridge/` is a copy of LP `scripts/nfl_sequence/models/v1_complete` at LP `6547425a`.
The copy runs a full game on any engine revision. It starts that revision's own
`engine/autonomous/slc-server.js`. Two changes were made to the copy:

- The engine commit pin was removed. `_check_engine` now reports the commit and does not refuse it.
- The stat and contact evidence gates were changed. They required one of the pinned commits.
  Now they require only a running engine session.

Inputs are in `/root/runs/week-12/v1-complete-inputs-rebuilt-2026-12-16`. CHI_DET and PHI_DAL
ratings rebuild exactly from the raw files. DEN_PIT and KC_BUF use the saved ratings, because
their raw set is not on this box.

## Revisions in the first run

| Label | Commit | What it is |
| --- | --- | --- |
| A | `9eb885f` | First candidate, before PR #40 merged |
| B | `bc8b58a` | PR #40, the merged candidate |
| C | `79af483` | Old main |
| D | `523823a` | Dev just before PR #37 |
| E | `447572e` | After PR #37 |
| F | `469ff1d` | After PR #38 |
| G | `c7c2005` | Main and dev on 2026-12-16 |
| H1 to H4 | | The four engines of the 2026-12-01 audit |

F and G have the same engine tree, so engine-only workloads run once for both.

## Results of the first run (2026-12-16)

### The benchmark is reliable

- The historical 1,000 calls reproduce the 2026-12-01 ledger exactly: 20 of 20 metrics for each of H1, H2, H3 and H4.
- Every repeated execution gave the same result, final state hash and RNG hash.
- No execution called `Math.random`.
- Runs without instrumentation match instrumented runs: 72 of 72 that both support.

### What each change did

| Step | Result |
| --- | --- |
| A to B (PR #40) | All 17 Film Room plays changed. 500 of 1,000 historical calls changed. Every LP game stops (see below). |
| B to C | 825 of 1,000 historical calls changed. |
| C to D | Almost no change. The historical calls, Saturday plays, runner witnesses and LP games are the same. 57 to 70 mobile calls changed. |
| D to E (PR #37) | The largest change. All 1,000 historical calls, all mobile calls, all 34 Saturday plays and all 4 runner witnesses changed. |
| E to F (PR #38) | 374 of 420 special teams scenarios changed. The historical calls did not change. 48 mobile calls changed. |
| F to G | No change in any workload. |

### Football details

- **Historical 1,000 calls, from D to E:**
  - Mean yards go from 13.38 to 13.81.
  - Offensive touchdowns go from 2.4% to 5.1%.
  - Interceptions go from 8 to 2.
  - Mean run yards go from 19.3 to 14.8.
- **Field goals, from E to F:** made field goals go from 41.9% to 69.5% of 203. From 52 yards, they go from 7.4% to 51.9%.
- **Mobile calls on A to E:** some calls are refused at input. Examples are "unsupported power blocking field" and "play-action requires unified local cognition". The engine does not crash on these. F and G accept every call.
- **Onside kicks:** no revision has an onside kick kind. They are unsupported, not zero.

### Full games through the LP bridge

| Game | A | B | C and D | E | F and G |
| --- | --- | --- | --- | --- | --- |
| CHI at DET | 13 - 53 | stops at 0 - 6 | 63 - 54 | 138 - 16 | 124 - 51 |
| DEN at PIT | 26 - 110 | stops at 0 - 7 | 56 - 102 | 13 - 41 | 51 - 64 |
| GB at LA | 15 - 102 | stops at 0 - 0 | 67 - 37 | 51 - 48 | 44 - 74 |
| KC at BUF | 6 - 70 | stops at 0 - 0 | 71 - 154 | 35 - 44 | 53 - 60 |
| PHI at DAL | 54 - 16 | stops at 0 - 0 | 83 - 30 | 23 - 58 | 20 - 57 |

- **B stops every game** within the first 8 plays. The bridge blocks it with
  `autonomous_event_generation_invalid:gridiron_final_spot_mismatch`. The cause in B is not yet found.
- **Scores are too high on every revision.** LP's score check rejects 4 of 5 games on A,
  5 of 5 on C and D, 1 of 5 on E, and 4 of 5 on F and G. E is the closest to real football, but
  it also has a 138-point game.
- One game is one seed, so these games show where each engine breaks. They do not measure
  scoring rates. The 20-seed run below measures them.

### Where the full-game points come from (20 seeds)

Workload `lp-bridge-week12-20seeds-v1`: 5 games × 20 seeds (300001 to 300020) on PR #37 and main,
100 games each, all complete. Built with `scripts/benchmark/lp-boxscore.mjs`. Per team per game.
The NFL column has approximate recent league averages for context. They are not a calibration target.

| | PR #37 | Main | NFL (approx.) |
| --- | ---: | ---: | ---: |
| Points | 59.0 | 64.6 | 23 |
| Drives | 19.7 | 20.1 | 11 |
| Points per drive | 3.00 | 3.21 | 2.0 |
| Scrimmage plays | 80.4 | 80.7 | 63 |
| Plays per drive | 4.1 | 4.0 | 5.8 |
| Yards per play | 7.8 | 7.8 | 5.4 |
| Yards per carry | 8.1 | 8.1 | 4.3 |
| Runs stopped at or behind the line | 39.3% | 38.8% | 18% |
| Completion rate | 51.3% | 50.8% | 65% |
| Plays of 20+ yards | 23.1% | 23.2% | 5% |
| Drives that end in a TD | 41.2% | 41.1% | 23% |
| Field goals made | 188/569 (33%) | 441/612 (72%) | 85% |
| Extra points made | 1044/1579 (66%) | 1434/1598 (90%) | 95% |
| Turnovers | 2.2 | 2.2 | 1.3 |

Across 100 games:

| | PR #37 | Main |
| --- | ---: | ---: |
| Runs of 20+ yards | 1,390/6,760 (20.6%) | 1,375/6,754 (20.4%) |
| Runs of 40+ yards | 212 | 219 |
| Passes of 20+ yards (per attempt) | 2,330/9,315 (25.0%) | 2,365/9,395 (25.2%) |
| Passes of 40+ yards | 95 | 82 |
| 4th downs where the offense went for it | 807 | 813 |
| Of these, converted | 213 (26%) | 228 (28%) |

Per team-game extremes (median, lowest, highest across the 200 team-games). A pass is any dropback:
an incompletion or interception counts as 0 and a sack as its yards.

| | PR #37 | Main |
| --- | ---: | ---: |
| Longest run | 48 (4 to 99) | 45 (4 to 97) |
| Worst run | 0 (-1 to 2) | 0 (-2 to 1) |
| Longest pass | 34 (23 to 93) | 35 (23 to 94) |
| Worst pass | 0 (-1 to 0) | 0 (-1 to 0) |

No run loses more than 2 yards and no dropback loses more than 1. Every team-game has a pass of 23 yards or more.

4th downs on main, 100 games (`lp-boxscore.mjs` prints the full table):

| Distance | Punt | Field goal | Go | Go converted |
| --- | ---: | ---: | ---: | ---: |
| 1 to 2 | 9 | 10 | 30 | 15 (50%) |
| 3 to 5 | 44 | 42 | 95 | 21 (22%) |
| 6 to 10 | 726 | 554 | 679 | 189 (28%) |
| 11 or more | 18 | 6 | 9 | 3 |

- 1,959 of 2,222 4th downs (88%) are 6 to 10 yards to go. Plays gain either nothing or a lot,
  so three short plays leave 4th and about 10.
- From its own 0 to 39, main goes for it on 248 of 701 4th-and-6-to-10 plays, and converts 66.

- **The offense of PR #37 and main is the same.** Every offensive rate in the table agrees to within a few tenths.
- **Kicking is the only difference.** Kicking points per team per game are 8.0 on PR #37 and
  13.8 on main. That accounts for the 5.6-point gap. PR #37's lower scores in the one-seed games came from missed kicks.
- **Both versions score about 2.8 times the NFL rate.** That is about 1.8 times as many drives,
  multiplied by about 1.6 times as many points per drive. In the 5 one-seed games, the drives
  looked like two thirds of the gap. The 20-seed run shows that the split is about even.
- **There are too many drives** for three reasons:
  - 81 scrimmage plays per team
  - only 4 plays per drive
  - about 3 failed 4th-down tries per team per game. The offense goes for it about 4 times a game and fails 72% of the time.
    An earlier version of this page said 92%. That came from a one-off count that could not be reproduced; the table above replaces it.
- **Each drive scores too much**, because 1 play in 4 gains 20 yards or more:
  - One run in five goes 20 yards or more, while 39% of runs are stopped. Runs are all or nothing.
  - One pass attempt in four gains 20 yards or more, while only half of the passes are complete. Most long passes stop between 20 and 39 yards.

### Why every full game plays the same snap

The LP bridge builds every scrimmage call in `research/lp-bridge/scripts/nfl_sequence/gridiron_bridge.py`
(the `call = {...}` block). It always sends:

- formation `singleback_11` and direction `right`
- for a pass: concept `assigned`. `GridironSession.play` then asks the engine for the
  `slant_flat` example: WR1 go, WR2 slant, WR3 flat, RB check release.
- for a run: concept `inside_zone`
- for the defense: front `nickel_over`, coverage `cover_1`, run fit `spill_force`

The team playbook file is read only for the run and pass rate. The engine supports more:
6 formations, 9 run concepts, 2 coverages and several pass examples (`slant_flat`, `flat_first`,
`curls`, `four_verticals`, `play_action`, `rpo`, `rb_screen`). The bridge can choose among 4 pass and
4 run concepts with `--expanded-pass-policy` and `--expanded-run-policy`, but only with
`--unified-engine-commit`. The benchmark runs used none of these switches.

Measured in the 200 saved games (9,572 and 9,662 dropbacks):

| | PR #37 | Main |
| --- | ---: | ---: |
| Time from snap to throw | 0.99 to 1.11 s (median 1.03) | 0.99 to 1.11 s (median 1.03) |
| Pressure at the throw | none on every throw | none on every throw |
| QB hit before the throw | 0 | 0 |
| Sacks | 0 | 0 |
| Targets to a WR | 100% | 100% |
| Air yards per completion (median) | 1 | 1 |
| Yards after catch per completion (median) | 18 | 18 |

The QB release rule is the same in the four 2026-12-01 engines, PR #37 and main: wait 0.75 s for the
drop, then throw to the first receiver whose open score is above 0.62. On this one play the flat route
is open about 1 s after the snap, so the QB throws to it every time, before the rush arrives.
The same main engine gives 52 sacks in the 1,000 historical calls (median loss 6.1 yards), because those
calls use many concepts and coverages. The zero sacks come from the single call, not from the release code.

## Full-game integration investigation (2026-12-17)

Question: did the full-game benchmarks use the football that is already implemented and tested?
Evidence is in [`docs/evidence/full-game-integration-2026-12-17/`](../evidence/full-game-integration-2026-12-17/)
and [`docs/evidence/week14-engine-compare-2026-12-16/`](../evidence/week14-engine-compare-2026-12-16/).
No gameplay code was changed for this investigation.

### A. What the full-game runs actually executed

| | Week 14 compare (2026-12-16) | This benchmark, LP games | Policy panel (2026-12-17) |
| --- | --- | --- | --- |
| LP code | `3ac0f638` (copied to the run folder, `lp/COMMIT`) | `research/lp-bridge`, a copy of LP `6547425a` | clean LP worktree at `3ac0f638` |
| Engines | `c7c2005 469ff1d 447572e 523823a 79af483 bc8b58a 9eb885f 2e8b5a5` | the registry revisions | clean Gridiron worktree at `c7c2005` |
| Launcher | `run_all.sh` → `runner.py`, which calls `simulate_autonomous_gridiron.simulate_one` | `scripts/benchmark/lp-games.mjs` | `policy-panel/run_panel.sh` |
| Executor | split (ordinary) | split (ordinary) | unified (arms 1b, 2, 3) |
| Placement | legacy integer | legacy integer | exact |
| Policy flags | `research_play_policy`, `expanded_pass_policy`, `expanded_run_policy` all false | none passed (all false) | see section D |
| Engine admission | LP's ordinary gate admits only `2e8b5a5`; `runner.py` sets `gridiron_bridge.ENGINE_COMMIT` to each engine | the copy's `_check_engine` is replaced by a tree-hash provenance check | LP's own unified gate, unchanged; it passes because the checkout is clean at the named commit |

Executed calls in the saved games (all 9,662 dropbacks and 6,754 runs on main, all 200 games on PR #37 and main):

| | Distribution |
| --- | --- |
| Formation and personnel | `singleback_11`, 11 personnel: 100% |
| Pass concept | `assigned`, filled with the `slant_flat` example: 100% |
| Run concept | `inside_zone`: 100% |
| Defensive front | `nickel_over`: 100% |
| Coverage | `cover_1`: 100% |
| Direction | `right`: 100% |

The expanded pass and run policies were committed to LP on 2026-12-15 (`9dba9bd9`, `0c6f07b2`, `6547425a`),
and all three are in `3ac0f638`. The engine commits used to test them (`5fdd3bf`, `fcac09c`, `0b6e4ea`) are all
ancestors of `c7c2005`. The 2026-12-15 test was JAX at CHI, week 13:

| Run | Engine | LP | Flags | Games |
| --- | --- | --- | --- | --- |
| restricted control | `fcac09c` | `96d98e41` | unified, exact | 28-27, 19-45 (2 of 2 passed the score check) |
| pass breadth | `5fdd3bf` | `9dba9bd9` | unified, exact, expanded pass | 35-22, 13-34, 6-23 (3 of 3 passed) |
| run breadth v3 | `0b6e4ea` | `123b226e` | unified, exact, expanded pass and run | 54-48 passed, 31-100 rejected |

So the Week 14 compare ran current main with capabilities that were implemented and tested the day before
turned off. It did not bypass them by error: `runner.py` passes the ordinary-path arguments on purpose, and LP's
`slc_cli.py` does not forward the policy flags. No LP test or document covers the expanded policies at `3ac0f638`;
the 2026-12-15 runs are the only end-to-end evidence.

### B. Capability inventory

"Engine" = implemented in Gridiron `c7c2005`. "Bridge" = the LP bridge can send it. "Coach" = LP's game logic
chooses it from game state or team tendency. "Full games" = seen in a saved full game. "End to end" = a full game
completed and passed the score check with it on.

| Capability | Engine | Bridge | Coach | Full games | End to end |
| --- | --- | --- | --- | --- | --- |
| Formations: `singleback_10/11/12`, `two_back_20/21/22` | yes (6) | `singleback_11` only | no | `singleback_11` only | `singleback_11` only |
| Personnel | 10, 11, 12, 20, 21, 22 | 11 only (`gridiron_offensive_group_unsupported` otherwise) | no | 11 | 11 |
| Pass concepts: `slant_flat`, `curls`, `four_verticals` | yes | yes (expanded pass policy) | no: uniform draw | yes, unified only | 2026-12-15 and this panel |
| Pass concept `flat_first` | LP alias: `slant_flat` with WR3 read first | yes | no | yes, unified only | yes |
| Pass examples `flood`, `smash`, `mesh`, `stick`, `dagger` | yes (`example-assignments.js`) | no | no | no | no |
| RB screen | yes (`rb_screen`) | no | no | no | no |
| Play action | yes (`play_action`, `play_action_control`) | no | no | no | no |
| RPO | yes (`rpo`) | read only (`executed_rpo_branch` validates it) | no | no | no |
| Run concepts `inside_zone`, `power_o`, `jet_sweep`, `pitch` | yes | yes (expanded run policy) | no: uniform draw | unified only | 2026-12-15 (1 of 2 passed) and this panel |
| Run concepts `outside_zone`, `duo`, `counter`, `trap`, `iso` | yes (`RUN_CONCEPTS`) | no | no | no | no |
| Defensive fronts `nickel_over`, `nickel` | yes | `nickel_over` only | no | `nickel_over` only | yes |
| Lab fronts `base_43_over/under`, `base_34_odd`, `dime_41` | yes, expanded-play admission only | no | no | no | no |
| Coverages `cover_1`, `cover_3` | yes | `cover_1` only in game calls (`cover_3` only in the start-up check) | no | `cover_1` only | `cover_1` only |
| Blitz shells `man_blitz`, `zone_blitz` | yes for example assignments | no | no | no | no |
| Run or pass | n/a | yes | yes: team-season pass rate | yes | yes |
| 4th-down choice, try choice | n/a | n/a | yes: EP candidates with a temperature | yes | yes |
| Special teams: kickoff, punt, field goal, extra point | yes | yes | yes | yes | yes |
| Onside kick | no kind in any revision | no | no | no | no |
| Two-point try concept | yes | yes | family only: the expanded concept draw is skipped for tries | yes | yes |

### C. Saved-game statistics

Script: `scripts/benchmark/lp_football_stats.py`. It reads stored games only. The NFL reference is
2026 regular season weeks 1 to 13 from the nflverse play-by-play file on this box. Week 14 is not on this box,
so it is not the reference. One EP table (mean nflverse `ep` by down, distance band and 5-yard field band) is
applied to both, so EPA uses one definition. Full output: `football-stats-20seeds.json` and `football-stats-panel.json`.

Main, 100 games (200 team-games), next to the NFL:

| | Main | NFL 2026 wk 1-13 |
| --- | ---: | ---: |
| Rush gain p10 / p25 / p50 / p75 / p90 | 0 / 0 / 1 / 12 / 29 | 0 / 1 / 3 / 6 / 9 |
| Runs: negative / zero / 1-3 / 4-9 / 10-19 / 20+ | 1.2 / 37.6 / 29.7 / 5.8 / 5.3 / 20.4% | 9.2 / 8.5 / 38.3 / 34.6 / 7.4 / 2.0% |
| Completed air yards p10 / p50 / p90 | 0 / 1 / 2 | -4 / 4 / 17 |
| YAC p10 / p50 / p90 | 0 / 18 / 26 | 0 / 3 / 13 |
| Sack rate | 0.0% | 6.6% |
| QB hit before throw | 0 of 9,662 | 2,165 of 14,166 (nflverse `qb_hit`) |
| Target share | WR 100% | not compared |
| Time to throw p10 / p50 / p90 | 0.99 / 1.03 / 1.11 s | not in play-by-play |
| EPA per play, run / pass | +0.187 / -0.021 | +0.001 / +0.071 |
| Success rate (EPA > 0), run / pass | 31.0 / 32.1% | 46.8 / 46.9% |
| Drives per team-game | 20.1 | 10.9 |
| Drive length, plays p25 / p50 / p75 | 3 / 4 / 5 | not compared |
| Drive length, clock seconds p25 / p50 / p75 | 44 / 80 / 120 | not compared |
| Live / dead seconds per snap | 3.27 / 16.2 | not in play-by-play |

- Longest and worst play per team-game, with the play that set the extreme: longest run median 45
  (`2026_12_CHI_DET_300010#12`, 97 yards); longest pass median 35 (`2026_12_DEN_PIT_300006#79`, 94); worst run
  median 0, lowest -2; worst pass median 0, lowest -1.
- Clock stoppages: 4,618 incompletions, 1,901 first downs, 109 runner out of bounds in 100 games.
- Field goals: under 30 79/87, 30-39 113/122, 40-49 119/140, 50-59 120/166, 60+ 10/97. The NFL tried 13 kicks of
  60+ in 13 weeks; main tries about 1 per game.

4th downs, main versus NFL (go = run or pass on 4th down):

| Distance | Main: punt / FG / go (converted) | NFL: punt / FG / go (converted) |
| --- | --- | --- |
| 1-2 | 9 / 10 / 30 (15) | 155 / 72 / 315 (207) |
| 3-5 | 44 / 42 / 95 (20) | 300 / 190 / 110 (50) |
| 6-10 | 726 / 554 / 679 (186) | 526 / 322 / 70 (32) |
| 11+ | 18 / 6 / 9 (3) | 484 / 169 / 46 (6) |

- Every 4th-down action in the game equals the coach's recorded choice (2,222 of 2,222).
- In 651 of 813 go tries, the coach's own EP for going was below its best alternative. The choice is drawn
  with a temperature (`decision_temperature` 1.67 at coaching quality 70), so the lower option is often taken.
- Conversion read from the next legal state: 224 of 813. Read from yards: 223. No go play had a penalty.

**The missing first-down flag.** On main, `outcome.first_down` is false on every snap, including 3,516 non-scoring
snaps that the next state shows as a first down (3,543 on PR #37). LP's legacy integer path never writes the flag. `e1_drive.py` counts first
downs from the state change instead, so LP's drive counts are right and only the raw flag is empty. On the exact
path the flag is written. Use the next legal state, not the flag, for any count on legacy-path games.

### D. Matched policy panel (2026-12-17)

Engine `c7c2005` (clean checkout), LP `3ac0f638` (clean checkout, its own gates), week 12 inputs, 5 games × seeds
300001 and 300002 per arm. Arm 1 reuses the saved benchmark games for those seeds: LP's ordinary gate admits only
`2e8b5a5`, so arm 1 cannot run on `c7c2005` without the benchmark copy's provenance check. The one-game check on
the clean checkouts reproduced the research copy's arm 3 game exactly (CHI 43, DET 48).

| | 1: split, fixed | 1b: unified, fixed | 2: unified, pass varied | 3: unified, pass and run varied | NFL wk 1-13 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Games complete | 10 / 10 | 10 / 10 | **6 / 10** | 9 / 10 | |
| Score check passed (of complete) | 3 | 4 | 5 | 6 | |
| Points per team-game | 58.6 | 49.8 | 38.8 | 45.0 | 23 |
| Drives per team-game | 20.0 | 21.2 | 18.6 | 17.3 | 10.9 |
| Points per drive | 2.64 | 1.87 | 1.90 | 2.43 | |
| Rush p10 / p50 / p90 | 0 / 1 / 29 | -1 / 7 / 13 | -1 / 6 / 13 | -2 / 7 / 16 | 0 / 3 / 9 |
| Runs of 20+ | 19.4% | 2.9% | 3.4% | 2.9% | 2.0% |
| Runs of 10-19 | 6.3% | 24.9% | 23.3% | 37.4% | 7.4% |
| Runs lost or no gain | 39.7% | 21.4% | 26.7% | 25.4% | 17.7% |
| Sack rate | 0.0% | 0.0% | 3.6% | 6.4% | 6.6% |
| Throws with a rusher within 4.5 yd | 0% | 8.7% | 19.1% | 19.6% | |
| Time to throw p50 / p90, four verticals | | | 2.00 / 4.07 s | 2.57 / 3.97 s | |
| Time to throw p50 / p90, other concepts | 1.03 / 1.11 s | 1.02 / 1.07 s | 1.00 / 1.07-1.33 s | 1.00 / 1.07-1.33 s | |
| Completed air yards p50 / p90 | 1 / 2 | 0 / 2 | 3 / 15 | 3 / 21 | 4 / 17 |
| YAC p50 / p90 | 17 / 26 | 12 / 26 | 3 / 22 | 3 / 23 | 3 / 13 |
| Targets WR / TE / RB | 100 / 0 / 0% | 100 / 0 / 0% | 80 / 14 / 7% | 80 / 15 / 5% | |
| EPA per play, run / pass | +0.11 / -0.07 | +0.23 / -0.63 | +0.13 / -0.36 | +0.26 / -0.27 | 0.00 / +0.07 |
| Live / dead seconds per snap | 3.2 / 16.1 | 3.1 / 13.4 | 3.2 / 15.1 | 3.2 / 16.4 | |
| 4th-down tries converted | 20 / 83 | 37 / 119 | 18 / 64 | 25 / 74 | |
| Coverage, formation, front | cover 1, singleback 11, nickel over in every arm | | | | |

Failures (stopped games, recorded by LP, not hidden):
- Arm 2: 3 × `autonomous_event_generation_invalid:exact_extended_geometry_invalid` (CHI_DET 300002, DEN_PIT 300002,
  GB_LA 300001) and 1 × `gridiron_action_and_live_events_do_not_classify:tackle` (GB_LA 300002).
- Arm 3: 1 × `exact_extended_geometry_invalid` (GB_LA 300001).
- Arms 1 and 1b: none.

What each step changes:
- **Split to unified (1 to 1b)** changes the runs: 20+ yard runs fall from 19% to 3%, and stuffs fall from 40% to
  21%. Runs then gain 10 to 19 yards too often. Passing gets worse: the QB still throws the flat at about 1 s, YAC
  falls, and pass EPA falls to -0.63. No sacks.
- **Pass concepts (1b to 2)** bring pressure, sacks, deeper air yards and TE and RB targets. Four verticals is the
  only concept where the QB holds the ball (median 2.0 to 2.6 s). YAC drops to the NFL median. But 4 of 10 games stop
  on legality errors.
- **Run concepts (2 to 3)** add negative runs and more 10 to 19 yard runs. Completion of games is better than arm 2
  in this small panel (9 of 10), but the geometry error still occurs.
- **Not changed by any arm:** drives per team-game (17 to 21, NFL 11) and dead time per snap (13 to 16 s). The extra
  possessions do not come from play concepts. They come from the clock and from short drives.

Ten games per arm is a smoke panel. It shows direction and failure modes only, not rates.

### Proposed repair order (no gameplay change made)

1. **Fix the legality errors first.** `exact_extended_geometry_invalid` and the tackle classification error appear
   only with the expanded pass policy. Reproduce each from its stored call (`record.autonomous_failed_transition` in the
   game file holds the call) before any larger run.
2. **Run full games on the unified executor with both policies**, through LP's own gates, as the research default.
   This uses code that exists. Keep arm 1 only as the historical control.
3. **Then the possession count.** It does not move with concepts. Measure the clock per snap against the NFL (dead
   time and snaps per game) and the 4th-down policy (the coach goes for it on 4th and 6 to 10 in 679 of 1,959 cases,
   and takes the lower-EP option in 651 of 813 tries).
4. **Then the QB release.** On three of four concepts the QB still throws by about 1.1 s. Only four verticals makes
   him wait. The release rule is a timed control (`qb_release_mode: timed_control`). Changing it is a gameplay change
   and needs its own approval.
5. **Then breadth in the bridge**: more formations, coverages (`cover_3`), fronts and the authored concepts the engine
   already has (`flood`, `smash`, `mesh`, `stick`, `dagger`, screen, play action), selected from team tendency instead
   of a uniform draw.

**Not recoverable from saved games:** intended air yards on incompletions (the target spot is not stored; the
trajectory frames are omitted) and the Week 14 per-play telemetry for seeds after the first (`runner.py` drops
`autonomous_execution` from those seeds).

### Legality fixes (gridiron-physics PR #47, merged into dev 2026-12-17)

Step 1 of the repair order. All five stopped games were replayed from their stored calls
(`test/fixtures/full-game-legality-2026-12-17/` in gridiron-physics). Each fix applies only on the exact-placement
path (`cfg.exactLegalPlacement`), so the frozen legacy path does not change. Merge commit `9147691`.

| Commit | Cause | Fix |
| --- | --- | --- |
| `a51954d` | Pass interference was called on a receiver past the end line, so the foul spot was outside the field (`exact_extended_geometry_invalid`). | No PI foul on a receiver who is out of bounds. |
| `3dc5b00` | A strip sack recovered by the defense ends as `tackle`, and the sacker list was empty (the tackle classification error). | The sacker is kept when a fumble changes the final reason. |
| `bfd48e7` | A go route ends 35 yd downfield. Near the goal line, receivers ran 16 to 23 yd past the end line before the throw. | Route points stop 1 yd inside the end line. |
| `9db0882` | A man defender's pursuit point and a free safety's zone point (12 yd deep) were past the end line. A man defender in contact pushed WR2 out the back. | Man pursuit and zone landmarks stop at the same line. Breaking on a thrown ball does not change. |

Deepest point past the end line while the QB holds the ball, on the stored calls: receivers 16 to 23 yd before,
1.5 yd after; defenders up to 11.8 yd before, 2.3 yd after. `test/unified-full-game-legality.mjs` asserts the PI
spots, a 3 yd limit for both, and the strip sack sacker, and runs in `npm run test:autonomous`.

Same panel (LP `3ac0f638`, week 12, 5 games × seeds 300001 and 300002), rerun on each engine:

| Engine | Arm 2 complete / score check passed | Arm 3 complete / score check passed | Legality errors |
| --- | ---: | ---: | ---: |
| `c7c2005` (before) | 6 / 5 | 9 / 6 | 5 |
| `485f270` (PI and sacker fixes, first route limit) | 10 / 8 | 10 / 6 | 0 |
| `9db0882` (all four) | 10 / 7 | 10 / 5 | 0 |

- Score check rejections on complete games come from LP's high-score check, not from a legality error.
- Sack rate on `9db0882`: 4.3% in arm 2, 5.5% in arm 3. The GB_LA 300002 strip sack is now recorded by LP as a sack
  with a fumble lost.
- Not done: the fixed plays are not yet watched in the browser. Main is not changed. No LP repin. Steps 2 to 5 of the
  repair order are still open.

## Known limits

- **Broken tackle rate.** It is above 100% on every revision, for example 607 of 386 on E. The
  numerator counts break events and the denominator counts tackle attempts, so they are not the
  same unit. Read it as a count.
- **Captured test calls (`test-scenarios-v1`).** 2,447 engine calls from the test suites.
  - Main completes 2,420. The other 20 failures and 7 unsupported calls are the suites' own
    negative tests, for example "prohibited outcome field" and "K.ratings_missing". These are
    refusals that the tests expect, not engine faults.
  - PR #38 to main: 2,420 unchanged.
  - PR #37 to PR #38: 802 changed. Of these, 701 are special teams calls, 90 are scrimmage plays
    and 11 are local possession calls.
- **Loaded-file pass.** All 91 arms are probed. `arm-probe.json` records every engine file that each arm loaded.
- **Portable package.** 9.4 MB. It was unpacked in a clean folder, and 5 workloads were run again
  from it on old main, PR #37 and main. `verify.sh` matched 2,994 of 2,994 recorded executions,
  with 0 mismatches.
- **Test inventory.** 177 test files, 132 run. 5 fail in a full checkout, and none of them are in
  npm commands or CI.
  - `autonomous-assignments` and `autonomous-qb-pocket` are real failures.
  - `e2-real-record-reconciliation` and `football-interaction-baseline` need setup.
  - `live-worker-host` is a helper that the inventory counts as a test.

## Continuous interaction and downstream review — 2026-12-21

The owner's goal for this benchmark is to replace repeated ad hoc engine test
panels, not merely collect more tests. Keep frozen workloads and compare
revisions through the existing matrix, database, report and detail commands.
A newly discovered defect joins a versioned workload with its original calls,
negative controls and seed range; do not cherry-pick favorable seeds. The
pursuit panel is registered in tier 0 and in both CI/full revision comparisons.
It explicitly runs split and unified, not dispatch alone.

```sh
npm run benchmark:compare -- BASE HEAD --plan pursuit --out /path/to/new-run
npm run benchmark:detail -- --workload pursuit-panel-v1 --base BASE --head HEAD --executor split --id power_o-15007
```

The focused plan runs 40 frozen calls twice per engine/executor pair (80 per
revision, plus determinism repeats). It is a fast subset of the same benchmark,
not a new test harness. The report's matched football-impact section groups
complete verified pairs by concept and executor, records event counts, yardage
and timings with paired denominators, and lists up to three changed-outcome
witnesses per concept (TD transition first, then absolute yard change).
Missing metric evidence is null; failed and unsupported calls remain in
accounting. The compact pursuit observer records orbit episodes and eligible
reach ticks without storing trajectories. These are descriptive, not pass/fail
targets. Detail can emit the interaction timeline, audited resolution draws and
optional synchronized checkpoints (`--at 5.925,6.033333 --players chi-lcb,ne-rb`).
Use full-game bridge and comparable Madden evidence for system conclusions;
the small panel cannot establish scoring or winner forecast changes.

Read [the pursuit candidate review](DEFENDER-CLOSE-APPROACH-2026-12-21.md) for
the first registered regression witness and what it exposes. An unfavorable
result is a prompt to inspect the mechanism, not a reason to reject every
improvement or prescribe a different outcome. Keep the existing independent
legal, deterministic, physical and full-game admission checks.
