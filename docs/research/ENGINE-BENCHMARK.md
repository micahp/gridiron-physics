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
