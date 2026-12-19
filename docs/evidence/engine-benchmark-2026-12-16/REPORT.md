# Gridiron engine benchmark

Run: `/root/runs/gridiron-benchmark/runs/bench-2026-12-16`. Generated 2026-12-17T01:14:50.654Z from `benchmark.sqlite` by `scripts/benchmark/report.mjs`.

## 1. Revisions

| Label | Commit | Engine tree | Role |
| --- | ---: | ---: | ---: |
| A-original-candidate | `9eb885f94203` | `c49417c17b` | Original candidate (candidate/engine-changes) |
| B-merged-candidate-pr40 | `bc8b58a3e8b0` | `c5dc7078ec` | Actual merged candidate, PR #40 |
| C-previous-main | `79af4837ca87` | `12edef378b` | Previous main |
| D-pre-pr37-dev | `523823a18588` | `95a2811982` | Dev before PR #37 |
| E-pr37-final | `447572e5105f` | `0a1d0a8532` | PR #37 final |
| F-pr38-final | `469ff1d75432` | `d911238bb9` | PR #38 final |
| G-current-main-dev-2026-12-16 | `c7c20056363d` | `d911238bb9` | Main and dev at planning time |
| H1-ordinary-2e8b5a5c | `2e8b5a5c1ca5` | `b82f792f1f` | Historical four-engine audit A: ordinary contact-stat baseline |
| H2-exact-0fb22006 | `0fb220068564` | `7eb367c308` | Historical four-engine audit B: exact placement |
| H3-contact-80f0f545 | `80f0f54551ff` | `540942573b` | Historical four-engine audit C: contact repair |
| H4-main-992b2ace | `992b2ace4024` | `61399e16cd` | Historical four-engine audit D: main checkpoint 12-01 |
| P1-pilot-before-ed9b6728 | `ed9b6728bb9c` | `eee3a80ed8` | Center-exchange pilot, before |
| P2-pilot-after-e4aacf92 | `e4aacf92717b` | `6712f339e0` | Center-exchange pilot, after |

Deduplicated arms (identical engine tree, same frozen inputs, engine-only adapter; one execution reported under both labels):

- film-room-controls-v1: G-current-main-dev-2026-12-16 = F-pr38-final
- historical-1000-v1: G-current-main-dev-2026-12-16 = F-pr38-final
- lp-bridge-week12-v1: G-current-main-dev-2026-12-16 = F-pr38-final
- mobile-matrix-current-v1: G-current-main-dev-2026-12-16 = F-pr38-final
- mobile-matrix-v1: G-current-main-dev-2026-12-16 = F-pr38-final
- runner-state-witness-v1: G-current-main-dev-2026-12-16 = F-pr38-final
- special-teams-v1: G-current-main-dev-2026-12-16 = F-pr38-final
- test-scenarios-v1: G-current-main-dev-2026-12-16 = F-pr38-final

## 2. Execution accounting

Per workload and requested executor. `unsupported` means the revision lacks the entry point or refuses admission; it is never retried on another executor.

| Workload | Executor | Revision | Planned | Recorded | Complete | Unsupported | Failed | Other status | Repeat identical | Repeat differs | Mean ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| film-room-controls-v1 | dispatch | A | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 217.5 |
| film-room-controls-v1 | dispatch | B | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 274.8 |
| film-room-controls-v1 | dispatch | C | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 284.9 |
| film-room-controls-v1 | dispatch | D | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 290 |
| film-room-controls-v1 | dispatch | E | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 263.5 |
| film-room-controls-v1 | dispatch | F | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 247.2 |
| film-room-controls-v1 | dispatch | G | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 247.2 |
| film-room-controls-v1 | dispatch | H1 | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 225.3 |
| film-room-controls-v1 | dispatch | H2 | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 220.5 |
| film-room-controls-v1 | dispatch | H3 | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 261.7 |
| film-room-controls-v1 | dispatch | H4 | 22 | 22 | 17 | 5 | 0 | 0 | 17 | 0 | 260.2 |
| historical-1000-v1 | dispatch | A | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 134.5 |
| historical-1000-v1 | dispatch | B | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 127.5 |
| historical-1000-v1 | dispatch | C | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 183.5 |
| historical-1000-v1 | dispatch | D | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 212.3 |
| historical-1000-v1 | dispatch | E | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 195.4 |
| historical-1000-v1 | dispatch | F | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 192.2 |
| historical-1000-v1 | dispatch | G | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 192.2 |
| historical-1000-v1 | dispatch | H1 | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 77.9 |
| historical-1000-v1 | dispatch | H2 | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 101.8 |
| historical-1000-v1 | dispatch | H3 | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 122.8 |
| historical-1000-v1 | dispatch | H4 | 1000 | 1000 | 1000 | 0 | 0 | 0 | 1000 | 0 | 131.7 |
| historical-1000-v1 | split | A | 1000 | 1000 | 1000 | 0 | 0 | 0 |  |  | 121.3 |
| historical-1000-v1 | split | B | 1000 | 1000 | 1000 | 0 | 0 | 0 |  |  | 118.7 |
| historical-1000-v1 | split | C | 1000 | 1000 | 1000 | 0 | 0 | 0 |  |  | 108.8 |
| historical-1000-v1 | split | D | 1000 | 1000 | 1000 | 0 | 0 | 0 |  |  | 112.1 |
| historical-1000-v1 | split | E | 1000 | 1000 | 1000 | 0 | 0 | 0 |  |  | 197.1 |
| historical-1000-v1 | split | F | 1000 | 1000 | 1000 | 0 | 0 | 0 |  |  | 203.1 |
| historical-1000-v1 | split | G | 1000 | 1000 | 1000 | 0 | 0 | 0 |  |  | 203.1 |
| historical-1000-v1 | unified | A | 1000 | 1000 | 0 | 1000 | 0 | 0 |  |  | 5.2 |
| historical-1000-v1 | unified | B | 1000 | 1000 | 0 | 1000 | 0 | 0 |  |  | 2.3 |
| historical-1000-v1 | unified | C | 1000 | 1000 | 0 | 1000 | 0 | 0 |  |  | 2.3 |
| historical-1000-v1 | unified | D | 1000 | 1000 | 0 | 1000 | 0 | 0 |  |  | 2.5 |
| historical-1000-v1 | unified | E | 1000 | 1000 | 0 | 1000 | 0 | 0 |  |  | 2.6 |
| historical-1000-v1 | unified | F | 1000 | 1000 | 0 | 1000 | 0 | 0 |  |  | 2.5 |
| historical-1000-v1 | unified | G | 1000 | 1000 | 0 | 1000 | 0 | 0 |  |  | 2.5 |
| lp-bridge-week12-20seeds-v1 | lp-bridge | E | 100 | 43 | 43 | 0 | 0 | 0 |  |  | 104471.9 |
| lp-bridge-week12-v1 | lp-bridge | A | 5 | 5 | 5 | 0 | 0 | 0 |  |  | 105291.6 |
| lp-bridge-week12-v1 | lp-bridge | B | 5 | 5 | 0 | 0 | 0 | 5 |  |  | 24856.6 |
| lp-bridge-week12-v1 | lp-bridge | C | 5 | 5 | 5 | 0 | 0 | 0 |  |  | 122934.2 |
| lp-bridge-week12-v1 | lp-bridge | D | 5 | 5 | 5 | 0 | 0 | 0 |  |  | 102655.2 |
| lp-bridge-week12-v1 | lp-bridge | E | 5 | 5 | 5 | 0 | 0 | 0 |  |  | 86714 |
| lp-bridge-week12-v1 | lp-bridge | F | 5 | 5 | 5 | 0 | 0 | 0 |  |  | 105932 |
| lp-bridge-week12-v1 | lp-bridge | G | 5 | 5 | 5 | 0 | 0 | 0 |  |  | 105932 |
| mobile-matrix-current-v1 | dispatch | A | 2016 | 2016 | 1824 | 0 | 192 | 0 |  |  | 348.3 |
| mobile-matrix-current-v1 | dispatch | B | 2016 | 2016 | 1824 | 0 | 192 | 0 |  |  | 252.5 |
| mobile-matrix-current-v1 | dispatch | C | 2016 | 2016 | 1824 | 0 | 192 | 0 |  |  | 185.5 |
| mobile-matrix-current-v1 | dispatch | D | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 214.4 |
| mobile-matrix-current-v1 | dispatch | E | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 213.4 |
| mobile-matrix-current-v1 | dispatch | F | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 233 |
| mobile-matrix-current-v1 | dispatch | G | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 233 |
| mobile-matrix-v1 | dispatch | A | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 335.6 |
| mobile-matrix-v1 | dispatch | B | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 343.7 |
| mobile-matrix-v1 | dispatch | C | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 239.6 |
| mobile-matrix-v1 | dispatch | D | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 233.9 |
| mobile-matrix-v1 | dispatch | E | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 341.2 |
| mobile-matrix-v1 | dispatch | F | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 461.4 |
| mobile-matrix-v1 | dispatch | G | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 461.4 |
| mobile-matrix-v1 | dispatch | H1 | 2016 | 2016 | 96 | 0 | 1920 | 0 |  |  | 20.4 |
| mobile-matrix-v1 | split | A | 2016 | 2016 | 2000 | 0 | 16 | 0 |  |  | 202.5 |
| mobile-matrix-v1 | split | B | 2016 | 2016 | 2000 | 0 | 16 | 0 |  |  | 186.2 |
| mobile-matrix-v1 | split | C | 2016 | 2016 | 2000 | 0 | 16 | 0 |  |  | 147.6 |
| mobile-matrix-v1 | split | D | 2016 | 2016 | 2000 | 0 | 16 | 0 |  |  | 159.2 |
| mobile-matrix-v1 | split | E | 2016 | 2016 | 2000 | 0 | 16 | 0 |  |  | 176.9 |
| mobile-matrix-v1 | split | F | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 183.9 |
| mobile-matrix-v1 | split | G | 2016 | 2016 | 2016 | 0 | 0 | 0 |  |  | 183.9 |
| mobile-matrix-v1 | unified | A | 2016 | 2016 | 192 | 1824 | 0 | 0 |  |  | 41.3 |
| mobile-matrix-v1 | unified | B | 2016 | 2016 | 192 | 1824 | 0 | 0 |  |  | 49.3 |
| mobile-matrix-v1 | unified | C | 2016 | 2016 | 240 | 1776 | 0 | 0 |  |  | 66.5 |
| mobile-matrix-v1 | unified | D | 2016 | 2016 | 240 | 1776 | 0 | 0 |  |  | 69.5 |
| mobile-matrix-v1 | unified | E | 2016 | 2016 | 240 | 1776 | 0 | 0 |  |  | 82.5 |
| mobile-matrix-v1 | unified | F | 2016 | 2016 | 240 | 1776 | 0 | 0 |  |  | 80.8 |
| mobile-matrix-v1 | unified | G | 2016 | 2016 | 240 | 1776 | 0 | 0 |  |  | 80.8 |
| playable-full-game-smoke-v1 | dispatch | A | 5 | 5 | 0 | 5 | 0 | 0 |  |  | 0.2 |
| playable-full-game-smoke-v1 | dispatch | B | 5 | 5 | 0 | 5 | 0 | 0 |  |  | 0.2 |
| playable-full-game-smoke-v1 | dispatch | C | 5 | 5 | 0 | 5 | 0 | 0 |  |  | 0.1 |
| playable-full-game-smoke-v1 | dispatch | D | 5 | 5 | 0 | 5 | 0 | 0 |  |  | 0.1 |
| playable-full-game-smoke-v1 | dispatch | E | 5 | 5 | 0 | 5 | 0 | 0 |  |  | 0.1 |
| playable-full-game-smoke-v1 | dispatch | F | 5 | 5 | 5 | 0 | 0 | 0 | 5 | 0 | 39452.8 |
| playable-full-game-smoke-v1 | dispatch | G | 5 | 5 | 5 | 0 | 0 | 0 | 5 | 0 | 30471.1 |
| runner-state-witness-v1 | dispatch | A | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 343.8 |
| runner-state-witness-v1 | dispatch | B | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 357.8 |
| runner-state-witness-v1 | dispatch | C | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 296.9 |
| runner-state-witness-v1 | dispatch | D | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 319.1 |
| runner-state-witness-v1 | dispatch | E | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 246.5 |
| runner-state-witness-v1 | dispatch | F | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 257 |
| runner-state-witness-v1 | dispatch | G | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 257 |
| runner-state-witness-v1 | dispatch | P1 | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 243.7 |
| runner-state-witness-v1 | dispatch | P2 | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0 | 257.8 |
| saturday-controls-v1 | dispatch | A | 34 | 34 | 0 | 34 | 0 | 0 |  |  | 0.1 |
| saturday-controls-v1 | dispatch | B | 34 | 34 | 0 | 34 | 0 | 0 |  |  | 0 |
| saturday-controls-v1 | dispatch | C | 34 | 34 | 34 | 0 | 0 | 0 | 34 | 0 | 203 |
| saturday-controls-v1 | dispatch | D | 34 | 34 | 34 | 0 | 0 | 0 | 34 | 0 | 204.2 |
| saturday-controls-v1 | dispatch | E | 34 | 34 | 34 | 0 | 0 | 0 | 34 | 0 | 197.6 |
| saturday-controls-v1 | dispatch | F | 34 | 34 | 34 | 0 | 0 | 0 | 34 | 0 | 199.8 |
| saturday-controls-v1 | dispatch | G | 34 | 34 | 34 | 0 | 0 | 0 | 34 | 0 | 228.5 |
| special-teams-v1 | dispatch | A | 420 | 420 | 420 | 0 | 0 | 0 | 420 | 0 | 225.9 |
| special-teams-v1 | dispatch | B | 420 | 420 | 420 | 0 | 0 | 0 | 420 | 0 | 229.4 |
| special-teams-v1 | dispatch | C | 420 | 420 | 420 | 0 | 0 | 0 | 420 | 0 | 233.9 |
| special-teams-v1 | dispatch | D | 420 | 420 | 420 | 0 | 0 | 0 | 420 | 0 | 228.9 |
| special-teams-v1 | dispatch | E | 420 | 420 | 420 | 0 | 0 | 0 | 420 | 0 | 274.9 |
| special-teams-v1 | dispatch | F | 420 | 420 | 420 | 0 | 0 | 0 | 420 | 0 | 327.1 |
| special-teams-v1 | dispatch | G | 420 | 420 | 420 | 0 | 0 | 0 | 420 | 0 | 327.1 |
| test-scenarios-v1 | dispatch | A | 2447 | 2447 | 1863 | 364 | 220 | 0 | 1863 | 0 | 173.4 |
| test-scenarios-v1 | dispatch | B | 2447 | 2447 | 1863 | 364 | 220 | 0 | 1863 | 0 | 169.9 |
| test-scenarios-v1 | dispatch | C | 2447 | 2447 | 1941 | 291 | 215 | 0 | 1941 | 0 | 290.1 |
| test-scenarios-v1 | dispatch | D | 2447 | 2447 | 2064 | 167 | 216 | 0 | 2064 | 0 | 317.8 |
| test-scenarios-v1 | dispatch | E | 2447 | 2447 | 2064 | 167 | 216 | 0 | 2064 | 0 | 311.2 |
| test-scenarios-v1 | dispatch | F | 2447 | 2447 | 2420 | 7 | 20 | 0 | 2420 | 0 | 326.7 |
| test-scenarios-v1 | dispatch | G | 2447 | 2447 | 2420 | 7 | 20 | 0 | 2420 | 0 | 326.7 |

## 3. Instrumentation and determinism

Instrumented versus bare execution (no World observer, no RNG observer, no Math.random counter). UNCHANGED means identical result, events and trajectory hashes (bare runs record no tick or RNG digests):

| Workload | Revision | Status | Executions |
| --- | ---: | ---: | ---: |
| film-room-controls-v1 | C | UNCHANGED | 17 |
| film-room-controls-v1 | C | UNSUPPORTED | 5 |
| film-room-controls-v1 | H1 | UNCHANGED | 17 |
| film-room-controls-v1 | H1 | UNSUPPORTED | 5 |
| runner-state-witness-v1 | G | UNCHANGED | 4 |
| saturday-controls-v1 | G | UNCHANGED | 34 |

Every repeated execution reproduced its result, final state digest and RNG digest.

No benchmark execution called Math.random.

## 4. Historical 1,000-call reproduction

The 2026-12-01 aggregation (`reducers/four-engine-1000.mjs`, verbatim from workflow `b6a86f03`) applied to the rerun, checked against the ledger table. Inputs are the recovered frozen calls (fixture sha256 `d774804b…`, verified).

| Historical arm | Metrics matching the ledger |
| --- | ---: |
| H1 | 20/20 |
| H2 | 20/20 |
| H3 | 20/20 |
| H4 | 20/20 |

All registered revisions on the same 1,000 frozen calls (overall):

| Metric | A | B | C | D | E | F | G | H1 | H2 | H3 | H4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 | 995 | 1000 | 1000 | 1000 |
| mean_yards | 9.381 | 9.318 | 13.379 | 13.379 | 13.807 | 13.807 | 13.807 | 7.019 | 10.084 | 6.902 | 8.951 |
| off_td | 9 | 12 | 24 | 24 | 51 | 51 | 51 | 26 | 61 | 18 | 11 |
| def_td | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 1 | 5 | 3 | 5 |
| loss | 56 | 56 | 56 | 56 | 54 | 54 | 54 | 212 | 90 | 79 | 62 |
| zero | 317 | 317 | 317 | 317 | 286 | 286 | 286 | 533 | 463 | 470 | 329 |
| positive | 627 | 627 | 627 | 627 | 660 | 660 | 660 | 250 | 447 | 451 | 609 |
| first_down_gain | 267 | 267 | 328 | 328 | 339 | 339 | 339 | 123 | 229 | 147 | 211 |
| penalty_flag | 177 | 177 | 177 | 177 | 126 | 126 | 126 | 130 | 175 | 181 | 269 |
| targets | 680 | 680 | 680 | 680 | 689 | 689 | 689 | 738 | 654 | 663 | 680 |
| catches | 376 | 376 | 376 | 376 | 410 | 410 | 410 | 199 | 198 | 198 | 357 |
| sacks | 49 | 49 | 49 | 49 | 52 | 52 | 52 | 0 | 79 | 68 | 49 |
| off_fumbles | 9 | 9 | 12 | 12 | 11 | 11 | 11 | 1 | 3 | 4 | 9 |
| off_fumbles_lost | 6 | 6 | 8 | 8 | 6 | 6 | 6 | 1 | 2 | 2 | 7 |
| interceptions | 8 | 8 | 8 | 8 | 2 | 2 | 2 | 13 | 10 | 14 | 15 |
| turnover | 14 | 14 | 16 | 16 | 8 | 8 | 8 | 14 | 12 | 16 | 21 |
| carry | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 |
| failed_contests | 60 | 60 | 60 | 60 | 70 | 70 | 70 | 37 | 50 | 47 | 70 |
| failed_contest_incomplete_plays | 33 | 33 | 33 | 33 | 49 | 49 | 49 | 31 | 27 | 24 | 28 |
| unattributed_turnovers | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

By concept: inside_zone

| Metric | A | B | C | D | E | F | G | H1 | H2 | H3 | H4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 |
| mean_yards | 5.942 | 5.862 | 19.347 | 19.347 | 14.804 | 14.804 | 14.804 | 0.394 | 19.923 | 5.942 | 5.942 |
| off_td | 4 | 4 | 16 | 16 | 20 | 20 | 20 | 0 | 50 | 4 | 4 |
| loss | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 190 | 0 | 0 | 0 |
| positive | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 60 | 250 | 250 | 250 |
| catches | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| sacks | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| interceptions | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| turnover | 0 | 0 | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| penalty_flag | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| failed_contests | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

By concept: slant_flat

| Metric | A | B | C | D | E | F | G | H1 | H2 | H3 | H4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 |
| mean_yards | 9.383 | 9.343 | 9.228 | 9.228 | 8.568 | 8.568 | 8.568 | 6.72 | 6.89 | 7.47 | 8.259 |
| off_td | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 8 | 6 | 11 | 2 |
| loss | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 1 | 1 | 1 | 2 |
| positive | 150 | 150 | 150 | 150 | 136 | 136 | 136 | 42 | 51 | 54 | 126 |
| catches | 150 | 150 | 150 | 150 | 136 | 136 | 136 | 38 | 51 | 54 | 126 |
| sacks | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| interceptions | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 5 | 1 | 1 | 2 |
| turnover | 2 | 2 | 2 | 2 | 3 | 3 | 3 | 5 | 1 | 1 | 3 |
| penalty_flag | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 114 | 25 | 25 | 0 |
| failed_contests | 16 | 16 | 16 | 16 | 30 | 30 | 30 | 2 | 11 | 8 | 21 |

By concept: curls

| Metric | A | B | C | D | E | F | G | H1 | H2 | H3 | H4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 245 | 250 | 250 | 250 |
| mean_yards | 7.3 | 7.26 | 8.667 | 8.667 | 11.354 | 11.354 | 11.354 | 7.956 | -0.101 | 0.384 | 7.686 |
| off_td | 3 | 3 | 4 | 4 | 6 | 6 | 6 | 6 | 1 | 1 | 4 |
| loss | 50 | 50 | 50 | 50 | 24 | 24 | 24 | 19 | 81 | 71 | 55 |
| positive | 76 | 76 | 76 | 76 | 120 | 120 | 120 | 70 | 15 | 19 | 76 |
| catches | 76 | 76 | 76 | 76 | 120 | 120 | 120 | 87 | 15 | 17 | 75 |
| sacks | 49 | 49 | 49 | 49 | 24 | 24 | 24 | 0 | 79 | 68 | 49 |
| interceptions | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 2 | 2 | 5 | 7 |
| turnover | 3 | 3 | 2 | 2 | 3 | 3 | 3 | 2 | 2 | 5 | 8 |
| penalty_flag | 19 | 19 | 19 | 19 | 38 | 38 | 38 | 0 | 26 | 31 | 19 |
| failed_contests | 11 | 11 | 11 | 11 | 16 | 16 | 16 | 18 | 5 | 8 | 10 |

By concept: four_verticals

| Metric | A | B | C | D | E | F | G | H1 | H2 | H3 | H4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 |
| mean_yards | 14.9 | 14.805 | 16.273 | 16.273 | 20.502 | 20.502 | 20.502 | 13.023 | 13.624 | 13.813 | 13.918 |
| off_td | 1 | 4 | 3 | 3 | 24 | 24 | 24 | 12 | 4 | 2 | 1 |
| loss | 5 | 5 | 5 | 5 | 28 | 28 | 28 | 2 | 8 | 7 | 5 |
| positive | 151 | 151 | 151 | 151 | 154 | 154 | 154 | 78 | 131 | 128 | 157 |
| catches | 150 | 150 | 150 | 150 | 154 | 154 | 154 | 74 | 132 | 127 | 156 |
| sacks | 0 | 0 | 0 | 0 | 28 | 28 | 28 | 0 | 0 | 0 | 0 |
| interceptions | 6 | 6 | 6 | 6 | 0 | 0 | 0 | 6 | 7 | 8 | 6 |
| turnover | 9 | 9 | 8 | 8 | 2 | 2 | 2 | 7 | 9 | 10 | 10 |
| penalty_flag | 158 | 158 | 158 | 158 | 88 | 88 | 88 | 16 | 124 | 125 | 250 |
| failed_contests | 33 | 33 | 33 | 33 | 24 | 24 | 24 | 17 | 34 | 31 | 39 |

## 5. Pairwise behavior comparisons (primary pairs)

Status per matched scenario. Eligibility (conditions) and correctness (assertions) are separate columns. A lost condition is not classified as harmless.

### film-room-controls-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 22 | 0 | 17 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→C | 22 | 17 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| C→D | 22 | 17 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| D→E | 22 | 17 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| E→F | 22 | 17 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| F→G | 22 | 17 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 22 | 17 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |

### historical-1000-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 1000 | 500 | 500 | 0 | 0 | 0 | 0 | 0 | 0 | contact 3 | touchdown 3, contact 1 | - |
| B→C | 1000 | 175 | 825 | 0 | 0 | 0 | 0 | 0 | 0 | broken_tackle 70, open_field 12, touchdown 8, contact 6 | open_field 92, touchdown 20, broken_tackle 18, turnover 5 | - |
| C→D | 1000 | 1000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| D→E | 1000 | 0 | 1000 | 0 | 0 | 0 | 0 | 0 | 0 | contact 123, catch 111, catch_opportunity 109, broken_tackle 74 | catch_opportunity 153, catch 145, contact 135, broken_tackle 128 | - |
| E→F | 1000 | 1000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| F→G | 1000 | 1000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 1000 | 0 | 1000 | 0 | 0 | 0 | 0 | 0 | 0 | contact 127, catch 111, catch_opportunity 109, broken_tackle 106 | catch_opportunity 153, catch 145, contact 137, broken_tackle 108 | - |

### mobile-matrix-current-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 2016 | 0 | 1824 | 0 | 192 | 0 | 0 | 0 | 0 | contact 93, broken_tackle 26, touchdown 10, turnover 1 | touchdown 155, contact 9, broken_tackle 3, turnover 1 | - |
| B→C | 2016 | 0 | 1824 | 0 | 192 | 0 | 0 | 0 | 160 | touchdown 172, broken_tackle 107, fumble 73, turnover 68 | contact 121, broken_tackle 100, turnover 54, open_field 45 | - |
| C→D | 2016 | 1767 | 57 | 0 | 192 | 0 | 0 | 0 | 0 | open_field 15, broken_tackle 11, fumble 4, turnover 2 | concept_executed 16, broken_tackle 10, turnover 5, fumble 4 | - |
| D→E | 2016 | 0 | 2016 | 0 | 0 | 0 | 0 | 0 | 0 | broken_tackle 262, catch_opportunity 259, contact 243, catch 231 | broken_tackle 260, catch 257, catch_opportunity 253, contact 248 | - |
| E→F | 2016 | 1968 | 48 | 0 | 0 | 0 | 0 | 0 | 0 | touchdown 1, contact 1 | touchdown 1, contact 1 | - |
| F→G | 2016 | 2016 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 2016 | 0 | 1824 | 0 | 192 | 0 | 0 | 0 | 160 | catch_opportunity 265, broken_tackle 259, catch 241, contact 215 | contact 305, broken_tackle 267, catch_opportunity 245, catch 244 | - |

### mobile-matrix-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 2016 | 0 | 2016 | 0 | 0 | 0 | 0 | 0 | 0 | contact 93, broken_tackle 38, open_field 20, touchdown 12 | touchdown 168, broken_tackle 14, contact 9, open_field 8 | - |
| B→C | 2016 | 0 | 2016 | 0 | 0 | 0 | 0 | 0 | 176 | touchdown 185, broken_tackle 110, fumble 73, turnover 68 | contact 121, broken_tackle 102, turnover 57, open_field 48 | - |
| C→D | 2016 | 1946 | 70 | 0 | 0 | 0 | 0 | 0 | 0 | open_field 15, broken_tackle 13, fumble 7, turnover 5 | concept_executed 16, broken_tackle 13, turnover 5, fumble 5 | - |
| D→E | 2016 | 0 | 2016 | 0 | 0 | 0 | 0 | 0 | 0 | broken_tackle 264, catch_opportunity 259, contact 243, catch 231 | broken_tackle 258, catch 257, catch_opportunity 253, contact 248 | - |
| E→F | 2016 | 1968 | 48 | 0 | 0 | 0 | 0 | 0 | 0 | touchdown 1, contact 1 | touchdown 1, contact 1 | - |
| F→G | 2016 | 2016 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 2016 | 0 | 2016 | 0 | 0 | 0 | 0 | 0 | 176 | broken_tackle 288, catch_opportunity 265, catch 241, touchdown 215 | contact 305, broken_tackle 274, catch_opportunity 245, catch 244 | - |

### playable-full-game-smoke-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→C | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| C→D | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| D→E | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| E→F | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| F→G | 5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 5 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | - | - | - |

### runner-state-witness-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 4 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→C | 4 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | broken_tackle 1 | - | - |
| C→D | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| D→E | 4 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | open_field 1 | broken_tackle 2 | - |
| E→F | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| F→G | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 4 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | open_field 1 | broken_tackle 1 | - |

### saturday-controls-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 34 | 0 | 0 | 34 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→C | 34 | 0 | 0 | 34 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| C→D | 34 | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| D→E | 34 | 0 | 34 | 0 | 0 | 0 | 0 | 0 | 0 | contact 7, broken_tackle 6, open_field 3, interception 2 | broken_tackle 8, contact 4, sack 1, interception 1 | - |
| E→F | 34 | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| F→G | 34 | 34 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 34 | 0 | 0 | 34 | 0 | 0 | 0 | 0 | 0 | - | - | - |

### special-teams-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 420 | 420 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→C | 420 | 420 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| C→D | 420 | 420 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| D→E | 420 | 420 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| E→F | 420 | 46 | 374 | 0 | 0 | 0 | 0 | 0 | 0 | fg_missed 59, kick_recovery 14, blocked 14, fg_made 6 | fg_made 62, kick_recovery 14, blocked 14, touchdown 3 | - |
| F→G | 420 | 420 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 420 | 46 | 374 | 0 | 0 | 0 | 0 | 0 | 0 | fg_missed 59, kick_recovery 14, blocked 14, fg_made 6 | fg_made 62, kick_recovery 14, blocked 14, touchdown 3 | - |

### test-scenarios-v1

| Pair | Matched | Unchanged | Changed | Unsupported | Exec failure | Nondet. | Input mismatch | Unverified | Executor changed | Top conditions lost | Top conditions gained | Assertion regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A→B | 2447 | 916 | 947 | 364 | 220 | 0 | 0 | 0 | 0 | - | - | - |
| B→C | 2447 | 757 | 1106 | 364 | 220 | 0 | 0 | 0 | 156 | - | - | - |
| C→D | 2447 | 1645 | 296 | 291 | 215 | 0 | 0 | 0 | 0 | - | - | - |
| D→E | 2447 | 733 | 1331 | 167 | 216 | 0 | 0 | 0 | 0 | - | - | - |
| E→F | 2447 | 1262 | 802 | 167 | 216 | 0 | 0 | 0 | 0 | - | - | - |
| F→G | 2447 | 2420 | 0 | 7 | 20 | 0 | 0 | 0 | 0 | - | - | - |
| B→G | 2447 | 32 | 1831 | 364 | 220 | 0 | 0 | 0 | 156 | - | - | - |

## 6. Football mechanism metrics by revision

Per workload, dispatch executor, complete executions only. Rates show numerator/denominator. Catch rate uses catch opportunities (receiver catch contests) as the denominator, separate from targets. "Failed contest" is the drop proxy, not an official drop.

### historical-1000-v1

| Metric | A | B | C | D | E | F | G | H1 | H2 | H3 | H4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Complete executions | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 | 1000 |
| Mean yards (signed final spot) | 9.381 | 9.318 | 13.379 | 13.379 | 13.807 | 13.807 | 13.807 | 6.958 | 10.084 | 6.902 | 8.951 |
| Offensive TD | 0.9% (9/1000) | 1.2% (12/1000) | 2.4% (24/1000) | 2.4% (24/1000) | 5.1% (51/1000) | 5.1% (51/1000) | 5.1% (51/1000) | 2.6% (26/1000) | 6.1% (61/1000) | 1.8% (18/1000) | 1.1% (11/1000) |
| Turnover | 1.4% (14/1000) | 1.4% (14/1000) | 1.6% (16/1000) | 1.6% (16/1000) | 0.8% (8/1000) | 0.8% (8/1000) | 0.8% (8/1000) | 1.4% (14/1000) | 1.2% (12/1000) | 1.6% (16/1000) | 2.1% (21/1000) |
| Concept executed | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) | 75.0% (750/1000) |
| Median snap-to-exchange s | 0.167 | 0.167 | 0.167 | 0.167 | 0.233 | 0.233 | 0.233 | 0.167 | 0.167 | 0.167 | 0.167 |
| Throws | 680 | 680 | 680 | 680 | 689 | 689 | 689 | 738 | 654 | 663 | 680 |
| Median time to throw s | 1.042 | 1.042 | 1.042 | 1.042 | 1.108 | 1.108 | 1.108 | 1.042 | 1.042 | 1.042 | 1.042 |
| Sacks | 4.9% (49/1000) | 4.9% (49/1000) | 4.9% (49/1000) | 4.9% (49/1000) | 5.2% (52/1000) | 5.2% (52/1000) | 5.2% (52/1000) | 0.5% (5/1000) | 7.9% (79/1000) | 6.8% (68/1000) | 4.9% (49/1000) |
| Throwaways | 21 | 21 | 21 | 21 | 9 | 9 | 9 | 7 | 17 | 19 | 21 |
| Scrambles | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Catch opportunities | 436 | 436 | 436 | 436 | 480 | 480 | 480 | 236 | 248 | 245 | 427 |
| Catch conversion | 86.2% (376/436) | 86.2% (376/436) | 86.2% (376/436) | 86.2% (376/436) | 85.4% (410/480) | 85.4% (410/480) | 85.4% (410/480) | 84.3% (199/236) | 79.8% (198/248) | 80.8% (198/245) | 83.6% (357/427) |
| Failed contests (drop proxy) | 60 | 60 | 60 | 60 | 70 | 70 | 70 | 37 | 50 | 47 | 70 |
| Interceptions | 8 | 8 | 8 | 8 | 2 | 2 | 2 | 13 | 10 | 14 | 15 |
| Deflections | 518 | 518 | 518 | 518 | 376 | 376 | 376 | 403 | 302 | 298 | 641 |
| Run plays (handoff or pitch) | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 | 250 |
| Mean run yards | 5.942 | 5.862 | 19.347 | 19.347 | 14.804 | 14.804 | 14.804 | 0.394 | 19.923 | 5.942 | 5.942 |
| Open field reached | 5.0% (50/1000) | 5.0% (50/1000) | 13.0% (130/1000) | 13.0% (130/1000) | 11.4% (114/1000) | 11.4% (114/1000) | 11.4% (114/1000) | 0.4% (4/1000) | 16.6% (166/1000) | 5.0% (50/1000) | 5.0% (50/1000) |
| Stuffs (run ≤ 0) | 0.0% (0/250) | 0.0% (0/250) | 0.0% (0/250) | 0.0% (0/250) | 0.0% (0/250) | 0.0% (0/250) | 0.0% (0/250) | 76.0% (190/250) | 0.0% (0/250) | 0.0% (0/250) | 0.0% (0/250) |
| Explosive plays | 29.1% (291/1000) | 29.1% (291/1000) | 37.5% (375/1000) | 37.5% (375/1000) | 35.9% (359/1000) | 35.9% (359/1000) | 35.9% (359/1000) | 15.8% (158/1000) | 33.1% (331/1000) | 22.9% (229/1000) | 28.5% (285/1000) |
| Tackle attempts | 378 | 376 | 374 | 374 | 386 | 386 | 386 | 134 | 194 | 200 | 364 |
| Broken tackles | 157.4% (595/378) | 158.0% (594/376) | 118.7% (444/374) | 118.7% (444/374) | 157.3% (607/386) | 157.3% (607/386) | 157.3% (607/386) | 258.2% (346/134) | 242.3% (470/194) | 283.5% (567/200) | 158.2% (576/364) |
| Median snap-to-first-contact s | 3.075 | 3.075 | 3.283 | 3.283 | 3.867 | 3.867 | 3.867 | 2.175 | 1.75 | 2.008 | 3.058 |
| Pitches released | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Pitches acquired | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) |
| Fumbles | 9 | 9 | 12 | 12 | 11 | 11 | 11 | 1 | 3 | 4 | 10 |
| Block engagements | 5951 | 5946 | 6707 | 6707 | 6916 | 6916 | 6916 | 7884 | 7063 | 6009 | 5945 |
| Sheds | 2514 | 2513 | 2800 | 2800 | 3035 | 3035 | 3035 | 3055 | 2674 | 2516 | 2506 |
| Combination blocks | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### mobile-matrix-v1

| Metric | A | B | C | D | E | F | G | H1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Complete executions | 2016 | 2016 | 2016 | 2016 | 2016 | 2016 | 2016 | 96 |
| Mean yards (signed final spot) | 11.33 | 9.33 | 10.573 | 10.826 | 11.615 | 11.639 | 11.639 | 13.574 |
| Offensive TD | 1.9% (39/2016) | 10.3% (207/2016) | 1.6% (32/2016) | 1.6% (32/2016) | 1.8% (36/2016) | 1.8% (36/2016) | 1.8% (36/2016) | 0.0% (0/96) |
| Turnover | 7.6% (153/2016) | 7.2% (146/2016) | 6.7% (135/2016) | 6.7% (135/2016) | 6.3% (127/2016) | 6.3% (127/2016) | 6.3% (127/2016) | 2.1% (2/96) |
| Concept executed | 100.0% (2016/2016) | 100.0% (2016/2016) | 99.2% (2000/2016) | 100.0% (2016/2016) | 100.0% (2016/2016) | 100.0% (2016/2016) | 100.0% (2016/2016) | 100.0% (96/96) |
| Median snap-to-exchange s | 0.158 | 0.158 | 0.158 | 0.158 | 0.225 | 0.225 | 0.225 | 0.167 |
| Throws | 1299 | 1299 | 1301 | 1301 | 1290 | 1290 | 1290 | 96 |
| Median time to throw s | 0.908 | 0.908 | 0.908 | 0.908 | 0.975 | 0.975 | 0.975 | 1.042 |
| Sacks | 0.2% (5/2016) | 0.2% (5/2016) | 0.1% (3/2016) | 0.1% (3/2016) | 0.5% (11/2016) | 0.5% (11/2016) | 0.5% (11/2016) | 0.0% (0/96) |
| Throwaways | 0 | 0 | 0 | 0 | 3 | 3 | 3 | 0 |
| Scrambles | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Catch opportunities | 874 | 874 | 860 | 860 | 852 | 852 | 852 | 50 |
| Catch conversion | 78.3% (684/874) | 78.3% (684/874) | 76.9% (661/860) | 76.9% (661/860) | 80.6% (687/852) | 80.6% (687/852) | 80.6% (687/852) | 90.0% (45/50) |
| Failed contests (drop proxy) | 190 | 190 | 199 | 199 | 165 | 165 | 165 | 5 |
| Interceptions | 67 | 67 | 80 | 80 | 62 | 62 | 62 | 2 |
| Deflections | 1072 | 1072 | 1208 | 1208 | 673 | 673 | 673 | 48 |
| Run plays (handoff or pitch) | 712 | 712 | 712 | 712 | 712 | 712 | 712 | 0 |
| Mean run yards | 12.836 | 10.953 | 11.433 | 12.139 | 11.426 | 11.493 | 11.493 | n/a |
| Open field reached | 9.1% (184/2016) | 8.5% (172/2016) | 9.9% (199/2016) | 9.3% (188/2016) | 9.9% (200/2016) | 9.9% (200/2016) | 9.9% (200/2016) | 0.0% (0/96) |
| Stuffs (run ≤ 0) | 16.9% (120/712) | 19.2% (137/712) | 23.7% (169/712) | 21.9% (156/712) | 26.0% (185/712) | 26.0% (185/712) | 26.0% (185/712) | n/a (0) |
| Explosive plays | 30.4% (613/2016) | 30.2% (608/2016) | 28.0% (564/2016) | 29.3% (590/2016) | 32.7% (659/2016) | 32.7% (659/2016) | 32.7% (659/2016) | 27.1% (26/96) |
| Tackle attempts | 763 | 687 | 812 | 812 | 809 | 809 | 809 | 34 |
| Broken tackles | 194.9% (1487/763) | 171.8% (1180/687) | 164.7% (1337/812) | 163.7% (1329/812) | 146.8% (1188/809) | 147.2% (1191/809) | 147.2% (1191/809) | 117.6% (40/34) |
| Median snap-to-first-contact s | 3.367 | 3.317 | 3.333 | 3.342 | 3.575 | 3.575 | 3.575 | 4.125 |
| Pitches released | 192 | 192 | 192 | 192 | 192 | 192 | 192 | 0 |
| Pitches acquired | 100.0% (192/192) | 100.0% (192/192) | 75.0% (144/192) | 75.0% (144/192) | 75.0% (144/192) | 75.0% (144/192) | 75.0% (144/192) | n/a (0) |
| Fumbles | 132 | 127 | 94 | 92 | 104 | 104 | 104 | 0 |
| Block engagements | 11536 | 11404 | 11773 | 11665 | 12112 | 12115 | 12115 | 811 |
| Sheds | 4460 | 4317 | 4568 | 4421 | 4695 | 4700 | 4700 | 399 |
| Combination blocks | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### mobile-matrix-current-v1

| Metric | A | B | C | D | E | F | G |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Complete executions | 1824 | 1824 | 1824 | 2016 | 2016 | 2016 | 2016 |
| Mean yards (signed final spot) | 11.575 | 9.55 | 10.827 | 10.812 | 11.633 | 11.656 | 11.656 |
| Offensive TD | 2.1% (39/1824) | 10.6% (194/1824) | 1.8% (32/1824) | 1.6% (32/2016) | 1.8% (36/2016) | 1.8% (36/2016) | 1.8% (36/2016) |
| Turnover | 7.3% (134/1824) | 7.3% (134/1824) | 6.6% (120/1824) | 6.7% (135/2016) | 6.3% (127/2016) | 6.3% (127/2016) | 6.3% (127/2016) |
| Concept executed | 100.0% (1824/1824) | 100.0% (1824/1824) | 99.1% (1808/1824) | 100.0% (2016/2016) | 100.0% (2016/2016) | 100.0% (2016/2016) | 100.0% (2016/2016) |
| Median snap-to-exchange s | 0.158 | 0.158 | 0.158 | 0.158 | 0.225 | 0.225 | 0.225 |
| Throws | 1299 | 1299 | 1301 | 1301 | 1290 | 1290 | 1290 |
| Median time to throw s | 0.908 | 0.908 | 0.908 | 0.908 | 0.975 | 0.975 | 0.975 |
| Sacks | 0.3% (5/1824) | 0.3% (5/1824) | 0.2% (3/1824) | 0.1% (3/2016) | 0.5% (11/2016) | 0.5% (11/2016) | 0.5% (11/2016) |
| Throwaways | 0 | 0 | 0 | 0 | 3 | 3 | 3 |
| Scrambles | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Catch opportunities | 874 | 874 | 860 | 860 | 852 | 852 | 852 |
| Catch conversion | 78.3% (684/874) | 78.3% (684/874) | 76.9% (661/860) | 76.9% (661/860) | 80.6% (687/852) | 80.6% (687/852) | 80.6% (687/852) |
| Failed contests (drop proxy) | 190 | 190 | 199 | 199 | 165 | 165 | 165 |
| Interceptions | 67 | 67 | 80 | 80 | 62 | 62 | 62 |
| Deflections | 1072 | 1072 | 1208 | 1208 | 673 | 673 | 673 |
| Run plays (handoff or pitch) | 520 | 520 | 520 | 712 | 712 | 712 | 712 |
| Mean run yards | 14.25 | 12.323 | 12.642 | 12.101 | 11.476 | 11.543 | 11.543 |
| Open field reached | 4.5% (82/1824) | 4.5% (82/1824) | 6.0% (109/1824) | 9.3% (187/2016) | 10.1% (203/2016) | 10.1% (203/2016) | 10.1% (203/2016) |
| Stuffs (run ≤ 0) | 14.6% (76/520) | 14.6% (76/520) | 20.8% (108/520) | 21.3% (152/712) | 25.6% (182/712) | 25.6% (182/712) | 25.6% (182/712) |
| Explosive plays | 29.7% (542/1824) | 29.8% (543/1824) | 27.3% (498/1824) | 29.2% (589/2016) | 32.7% (660/2016) | 32.7% (660/2016) | 32.7% (660/2016) |
| Tackle attempts | 763 | 687 | 796 | 812 | 809 | 809 | 809 |
| Broken tackles | 155.8% (1189/763) | 132.0% (907/687) | 132.3% (1053/796) | 161.5% (1311/812) | 147.1% (1190/809) | 147.5% (1193/809) | 147.5% (1193/809) |
| Median snap-to-first-contact s | 3.583 | 3.392 | 3.425 | 3.342 | 3.575 | 3.575 | 3.575 |
| Pitches released | 192 | 192 | 192 | 192 | 192 | 192 | 192 |
| Pitches acquired | 100.0% (192/192) | 100.0% (192/192) | 75.0% (144/192) | 75.0% (144/192) | 75.0% (144/192) | 75.0% (144/192) | 75.0% (144/192) |
| Fumbles | 108 | 107 | 70 | 90 | 104 | 104 | 104 |
| Block engagements | 10035 | 9919 | 10282 | 11691 | 12153 | 12156 | 12156 |
| Sheds | 4091 | 3965 | 4198 | 4417 | 4701 | 4706 | 4706 |
| Combination blocks | 0 | 0 | 0 | 24 | 22 | 22 | 22 |

### saturday-controls-v1

| Metric | C | D | E | F | G |
| --- | ---: | ---: | ---: | ---: | ---: |
| Complete executions | 34 | 34 | 34 | 34 | 34 |
| Mean yards (signed final spot) | n/a | n/a | n/a | n/a | n/a |
| Offensive TD | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) |
| Turnover | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) |
| Concept executed | 100.0% (34/34) | 100.0% (34/34) | 100.0% (34/34) | 100.0% (34/34) | 100.0% (34/34) |
| Median snap-to-exchange s | 0.158 | 0.158 | 0.225 | 0.225 | 0.225 |
| Throws | 26 | 26 | 25 | 25 | 25 |
| Median time to throw s | 0.908 | 0.908 | 0.975 | 0.975 | 0.975 |
| Sacks | 0.0% (0/34) | 0.0% (0/34) | 2.9% (1/34) | 2.9% (1/34) | 2.9% (1/34) |
| Throwaways | 0 | 0 | 0 | 0 | 0 |
| Scrambles | 0 | 0 | 0 | 0 | 0 |
| Catch opportunities | 0 | 0 | 0 | 0 | 0 |
| Catch conversion | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) |
| Failed contests (drop proxy) | 0 | 0 | 0 | 0 | 0 |
| Interceptions | 2 | 2 | 1 | 1 | 1 |
| Deflections | 9 | 9 | 10 | 10 | 10 |
| Run plays (handoff or pitch) | 8 | 8 | 8 | 8 | 8 |
| Mean run yards | n/a | n/a | n/a | n/a | n/a |
| Open field reached | 23.5% (8/34) | 23.5% (8/34) | 14.7% (5/34) | 14.7% (5/34) | 14.7% (5/34) |
| Stuffs (run ≤ 0) | 0.0% (0/8) | 0.0% (0/8) | 0.0% (0/8) | 0.0% (0/8) | 0.0% (0/8) |
| Explosive plays | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) | 0.0% (0/34) |
| Tackle attempts | 18 | 18 | 15 | 15 | 15 |
| Broken tackles | 88.9% (16/18) | 88.9% (16/18) | 186.7% (28/15) | 186.7% (28/15) | 186.7% (28/15) |
| Median snap-to-first-contact s | 3.808 | 3.808 | 3.792 | 3.792 | 3.792 |
| Pitches released | 0 | 0 | 0 | 0 | 0 |
| Pitches acquired | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) |
| Fumbles | 3 | 3 | 3 | 3 | 3 |
| Block engagements | 166 | 166 | 186 | 186 | 186 |
| Sheds | 64 | 64 | 81 | 81 | 81 |
| Combination blocks | 0 | 0 | 0 | 0 | 0 |

### test-scenarios-v1

| Metric | A | B | C | D | E | F | G |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Complete executions | 1863 | 1863 | 1941 | 2064 | 2064 | 2420 | 2420 |
| Mean yards (signed final spot) | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Offensive TD | 0.0% (0/1863) | 0.0% (0/1863) | 0.0% (0/1941) | 0.0% (0/2064) | 0.0% (0/2064) | 0.0% (0/2420) | 0.0% (0/2420) |
| Turnover | 0.0% (0/1863) | 0.0% (0/1863) | 0.0% (0/1941) | 0.0% (0/2064) | 0.0% (0/2064) | 0.0% (0/2420) | 0.0% (0/2420) |
| Concept executed | 0.0% (0/1863) | 0.0% (0/1863) | 0.0% (0/1941) | 0.0% (0/2064) | 0.0% (0/2064) | 0.0% (0/2420) | 0.0% (0/2420) |
| Median snap-to-exchange s | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Throws | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Median time to throw s | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Sacks | 0.0% (0/1863) | 0.0% (0/1863) | 0.0% (0/1941) | 0.0% (0/2064) | 0.0% (0/2064) | 0.0% (0/2420) | 0.0% (0/2420) |
| Throwaways | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Scrambles | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Catch opportunities | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Catch conversion | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) |
| Failed contests (drop proxy) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Interceptions | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Deflections | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Run plays (handoff or pitch) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Mean run yards | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Open field reached | 0.0% (0/1863) | 0.0% (0/1863) | 0.0% (0/1941) | 0.0% (0/2064) | 0.0% (0/2064) | 0.0% (0/2420) | 0.0% (0/2420) |
| Stuffs (run ≤ 0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) |
| Explosive plays | 0.0% (0/1863) | 0.0% (0/1863) | 0.0% (0/1941) | 0.0% (0/2064) | 0.0% (0/2064) | 0.0% (0/2420) | 0.0% (0/2420) |
| Tackle attempts | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Broken tackles | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) |
| Median snap-to-first-contact s | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Pitches released | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Pitches acquired | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) | n/a (0) |
| Fumbles | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Block engagements | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sheds | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Combination blocks | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### Per-role production (mobile-matrix-v1)

Targets, catches, carries and interceptions by lineup slot. Denominator: complete executions of that revision.

| Event and slot | A | B | C | D | E | F | G | H1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| carry O.RB | 648 | 648 | 600 | 600 | 600 | 600 | 600 | 0 |
| carry O.WR3 | 64 | 64 | 64 | 64 | 64 | 64 | 64 | 0 |
| catch O.RB | 69 | 69 | 69 | 69 | 77 | 77 | 77 | 12 |
| catch O.TE | 84 | 84 | 88 | 88 | 78 | 78 | 78 | 11 |
| catch O.WR1 | 111 | 111 | 95 | 95 | 114 | 114 | 114 | 0 |
| catch O.WR2 | 123 | 123 | 111 | 111 | 81 | 81 | 81 | 12 |
| catch O.WR3 | 297 | 297 | 298 | 298 | 337 | 337 | 337 | 10 |
| interception D.LDT | 2 | 2 | 2 | 2 | 0 | 0 | 0 | 0 |
| interception D.LEDGE | 18 | 18 | 18 | 18 | 8 | 8 | 8 | 0 |
| interception D.MLB | 1 | 1 | 4 | 4 | 1 | 1 | 1 | 0 |
| interception D.NB | 24 | 24 | 16 | 16 | 11 | 11 | 11 | 0 |
| interception D.RCB | 0 | 0 | 0 | 0 | 14 | 14 | 14 | 2 |
| interception D.RDT | 2 | 2 | 2 | 2 | 0 | 0 | 0 | 0 |
| interception D.REDGE | 0 | 0 | 9 | 9 | 6 | 6 | 6 | 0 |
| interception D.SS | 18 | 18 | 27 | 27 | 18 | 18 | 18 | 0 |
| interception D.WLB | 2 | 2 | 2 | 2 | 4 | 4 | 4 | 0 |
| target O.RB | 152 | 152 | 140 | 140 | 111 | 111 | 111 | 16 |
| target O.TE | 166 | 166 | 220 | 220 | 169 | 169 | 169 | 16 |
| target O.WR1 | 181 | 181 | 157 | 157 | 176 | 176 | 176 | 0 |
| target O.WR2 | 264 | 264 | 216 | 216 | 169 | 169 | 169 | 32 |
| target O.WR3 | 536 | 536 | 568 | 568 | 665 | 665 | 665 | 32 |

### Paired yard differences (dispatch, matched scenarios, head minus base)

| Workload | Pair | Pairs | Mean diff (yd) | 95% bootstrap CI | Non-zero | Min | Max |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| historical-1000-v1 | A→B | 1000 | -0.064 | [-0.115, -0.024] | 8 | -10 | 0 |
| historical-1000-v1 | B→C | 1000 | 4.061 | [3.376, 4.787] | 619 | -24.962 | 52.355 |
| historical-1000-v1 | C→D | 1000 | 0 | [0, 0] | 0 | 0 | 0 |
| historical-1000-v1 | D→E | 1000 | 0.428 | [-0.816, 1.619] | 810 | -60.365 | 91.61 |
| historical-1000-v1 | E→F | 1000 | 0 | [0, 0] | 0 | 0 | 0 |
| historical-1000-v1 | F→G | 1000 | 0 | [0, 0] | 0 | 0 | 0 |
| historical-1000-v1 | B→G | 1000 | 4.489 | [3.319, 5.63] | 816 | -57.473 | 91.61 |
| mobile-matrix-v1 | A→B | 2016 | -2 | [-2.313, -1.687] | 336 | -42.732 | 38.727 |
| mobile-matrix-v1 | B→C | 2016 | 1.243 | [0.681, 1.806] | 1192 | -70 | 130 |
| mobile-matrix-v1 | C→D | 2016 | 0.253 | [0.111, 0.399] | 63 | -30.621 | 51.289 |
| mobile-matrix-v1 | D→E | 2016 | 0.789 | [-0.147, 1.747] | 1671 | -83.684 | 71.139 |
| mobile-matrix-v1 | E→F | 2016 | 0.024 | [-0.012, 0.079] | 10 | -13.35 | 47.101 |
| mobile-matrix-v1 | F→G | 2016 | 0 | [0, 0] | 0 | 0 | 0 |
| mobile-matrix-v1 | B→G | 2016 | 2.309 | [1.368, 3.288] | 1691 | -70 | 109.746 |
| mobile-matrix-current-v1 | A→B | 1824 | -2.025 | [-2.329, -1.726] | 229 | -30 | 38.727 |
| mobile-matrix-current-v1 | B→C | 1824 | 1.277 | [0.662, 1.901] | 1159 | -70 | 130 |
| mobile-matrix-current-v1 | C→D | 1824 | 0.243 | [0.103, 0.395] | 51 | -30.621 | 51.289 |
| mobile-matrix-current-v1 | D→E | 2016 | 0.82 | [-0.111, 1.784] | 1671 | -83.684 | 71.139 |
| mobile-matrix-current-v1 | E→F | 2016 | 0.024 | [-0.012, 0.079] | 10 | -13.35 | 47.101 |
| mobile-matrix-current-v1 | F→G | 2016 | 0 | [0, 0] | 0 | 0 | 0 |
| mobile-matrix-current-v1 | B→G | 1824 | 2.514 | [1.545, 3.525] | 1499 | -70 | 109.746 |
| special-teams-v1 | A→B | 420 | 0 | [0, 0] | 0 | 0 | 0 |
| special-teams-v1 | B→C | 420 | 0 | [0, 0] | 0 | 0 | 0 |
| special-teams-v1 | C→D | 420 | 0 | [0, 0] | 0 | 0 | 0 |
| special-teams-v1 | D→E | 420 | 0 | [0, 0] | 0 | 0 | 0 |
| special-teams-v1 | E→F | 420 | 0.819 | [-0.355, 2.062] | 112 | -72 | 82 |
| special-teams-v1 | F→G | 420 | 0 | [0, 0] | 0 | 0 | 0 |
| special-teams-v1 | B→G | 420 | 0.819 | [-0.355, 2.062] | 112 | -72 | 82 |

Special teams uses return yards. A non-zero difference is a changed outcome on the same frozen input.

## 7. Special teams by revision

| Outcome | A | B | C | D | E | F | G |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| kickoff: muff | 27.4% (29/106) | 27.4% (29/106) | 27.4% (29/106) | 27.4% (29/106) | 27.4% (29/106) | 27.4% (29/106) | 27.4% (29/106) |
| kickoff: return | 54.7% (58/106) | 54.7% (58/106) | 54.7% (58/106) | 54.7% (58/106) | 54.7% (58/106) | 54.7% (58/106) | 54.7% (58/106) |
| kickoff: short_of_landing_zone | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) |
| kickoff: touchback | 17.0% (18/106) | 17.0% (18/106) | 17.0% (18/106) | 17.0% (18/106) | 17.0% (18/106) | 17.0% (18/106) | 17.0% (18/106) |
| punt: fair_catch | 29.2% (31/106) | 29.2% (31/106) | 29.2% (31/106) | 29.2% (31/106) | 29.2% (31/106) | 29.2% (31/106) | 29.2% (31/106) |
| punt: muff | 23.6% (25/106) | 23.6% (25/106) | 23.6% (25/106) | 23.6% (25/106) | 23.6% (25/106) | 23.6% (25/106) | 23.6% (25/106) |
| punt: return | 46.2% (49/106) | 46.2% (49/106) | 46.2% (49/106) | 46.2% (49/106) | 46.2% (49/106) | 46.2% (49/106) | 46.2% (49/106) |
| punt: touchback | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) | 0.9% (1/106) |
| field_goal: blocked | 8.9% (18/203) | 8.9% (18/203) | 8.9% (18/203) | 8.9% (18/203) | 8.9% (18/203) | 8.9% (18/203) | 8.9% (18/203) |
| field_goal: made | 41.9% (85/203) | 41.9% (85/203) | 41.9% (85/203) | 41.9% (85/203) | 41.9% (85/203) | 69.5% (141/203) | 69.5% (141/203) |
| field_goal: missed | 49.3% (100/203) | 49.3% (100/203) | 49.3% (100/203) | 49.3% (100/203) | 49.3% (100/203) | 21.7% (44/203) | 21.7% (44/203) |
| FG from yardline 5 (22 yd): made | 88.9% (24/27) | 88.9% (24/27) | 88.9% (24/27) | 88.9% (24/27) | 88.9% (24/27) | 92.6% (25/27) | 92.6% (25/27) |
| FG from yardline 15 (32 yd): made | 59.3% (16/27) | 59.3% (16/27) | 59.3% (16/27) | 59.3% (16/27) | 59.3% (16/27) | 96.3% (26/27) | 96.3% (26/27) |
| FG from yardline 25 (42 yd): made | 55.6% (15/27) | 55.6% (15/27) | 55.6% (15/27) | 55.6% (15/27) | 55.6% (15/27) | 85.2% (23/27) | 85.2% (23/27) |
| FG from yardline 35 (52 yd): made | 7.4% (2/27) | 7.4% (2/27) | 7.4% (2/27) | 7.4% (2/27) | 7.4% (2/27) | 51.9% (14/27) | 51.9% (14/27) |
| FG from yardline 45 (62 yd): made | 0.0% (0/27) | 0.0% (0/27) | 0.0% (0/27) | 0.0% (0/27) | 0.0% (0/27) | 29.6% (8/27) | 29.6% (8/27) |
| Extra-point distance (yardline 15): made | 56.0% (28/50) | 56.0% (28/50) | 56.0% (28/50) | 56.0% (28/50) | 56.0% (28/50) | 88.0% (44/50) | 88.0% (44/50) |
| kickoff: mean return yards (returns) | 25.483 | 25.483 | 25.483 | 25.483 | 25.483 | 28.931 | 28.931 |
| punt: mean return yards (returns) | 4.02 | 4.02 | 4.02 | 4.02 | 4.02 | 4.286 | 4.286 |
| Touchdowns (all special) | 2 | 2 | 2 | 2 | 2 | 4 | 4 |
| Muffs | 64 | 64 | 64 | 64 | 64 | 64 | 64 |
| Blocked kicks | 18 | 18 | 18 | 18 | 18 | 18 | 18 |

Onside kicks: no onside kind exists in `simulateAutonomousSpecialTeams` at any registered revision (unsupported, not zero occurrences). Extra points: no distinct kind; measured as field goals from yardline 15.

## 8. Execution modes

| Workload | Requested | Revision | Actual executor | Executions |
| --- | ---: | ---: | ---: | ---: |
| film-room-controls-v1 | dispatch | A | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | B | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | C | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | D | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | E | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | F | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | G | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | H1 | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | H2 | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | H3 | film-room:play.js | 17 |
| film-room-controls-v1 | dispatch | H4 | film-room:play.js | 17 |
| historical-1000-v1 | dispatch | A | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | B | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | C | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | D | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | E | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | F | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | G | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | H1 | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | H2 | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | H3 | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | dispatch | H4 | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | split | A | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | split | B | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | split | C | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | split | D | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | split | E | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | split | F | split:ordinary(no kernel diagnostic) | 1000 |
| historical-1000-v1 | split | G | split:ordinary(no kernel diagnostic) | 1000 |
| lp-bridge-week12-20seeds-v1 | lp-bridge | E | lp-bridge:v1-complete:slc-server@447572e5105f | 43 |
| lp-bridge-week12-v1 | lp-bridge | A | lp-bridge:v1-complete:slc-server@9eb885f94203 | 5 |
| lp-bridge-week12-v1 | lp-bridge | C | lp-bridge:v1-complete:slc-server@79af4837ca87 | 5 |
| lp-bridge-week12-v1 | lp-bridge | D | lp-bridge:v1-complete:slc-server@523823a18588 | 5 |
| lp-bridge-week12-v1 | lp-bridge | E | lp-bridge:v1-complete:slc-server@447572e5105f | 5 |
| lp-bridge-week12-v1 | lp-bridge | F | lp-bridge:v1-complete:slc-server@469ff1d75432 | 5 |
| lp-bridge-week12-v1 | lp-bridge | G | lp-bridge:v1-complete:slc-server@469ff1d75432 | 5 |
| mobile-matrix-current-v1 | dispatch | A | split:split-compatibility | 1760 |
| mobile-matrix-current-v1 | dispatch | A | unified:unified-local-possession-v1 | 64 |
| mobile-matrix-current-v1 | dispatch | B | split:split-compatibility | 1760 |
| mobile-matrix-current-v1 | dispatch | B | unified:unified-local-possession-v1 | 64 |
| mobile-matrix-current-v1 | dispatch | C | split:split-compatibility | 1600 |
| mobile-matrix-current-v1 | dispatch | C | unified:unified-local-possession-v1 | 224 |
| mobile-matrix-current-v1 | dispatch | D | split:split-compatibility | 1776 |
| mobile-matrix-current-v1 | dispatch | D | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-current-v1 | dispatch | E | split:split-compatibility | 1776 |
| mobile-matrix-current-v1 | dispatch | E | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-current-v1 | dispatch | F | split:split-compatibility | 1776 |
| mobile-matrix-current-v1 | dispatch | F | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-current-v1 | dispatch | G | split:split-compatibility | 1776 |
| mobile-matrix-current-v1 | dispatch | G | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | dispatch | A | split:split-compatibility | 1952 |
| mobile-matrix-v1 | dispatch | A | unified:unified-local-possession-v1 | 64 |
| mobile-matrix-v1 | dispatch | B | split:split-compatibility | 1952 |
| mobile-matrix-v1 | dispatch | B | unified:unified-local-possession-v1 | 64 |
| mobile-matrix-v1 | dispatch | C | split:split-compatibility | 1776 |
| mobile-matrix-v1 | dispatch | C | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | dispatch | D | split:split-compatibility | 1776 |
| mobile-matrix-v1 | dispatch | D | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | dispatch | E | split:split-compatibility | 1776 |
| mobile-matrix-v1 | dispatch | E | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | dispatch | F | split:split-compatibility | 1776 |
| mobile-matrix-v1 | dispatch | F | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | dispatch | G | split:split-compatibility | 1776 |
| mobile-matrix-v1 | dispatch | G | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | dispatch | H1 | split:ordinary(no kernel diagnostic) | 96 |
| mobile-matrix-v1 | split | A | split:ordinary(no kernel diagnostic) | 2000 |
| mobile-matrix-v1 | split | B | split:ordinary(no kernel diagnostic) | 2000 |
| mobile-matrix-v1 | split | C | split:ordinary(no kernel diagnostic) | 2000 |
| mobile-matrix-v1 | split | D | split:ordinary(no kernel diagnostic) | 2000 |
| mobile-matrix-v1 | split | E | split:ordinary(no kernel diagnostic) | 2000 |
| mobile-matrix-v1 | split | F | split:ordinary(no kernel diagnostic) | 2016 |
| mobile-matrix-v1 | split | G | split:ordinary(no kernel diagnostic) | 2016 |
| mobile-matrix-v1 | unified | A | unified:unified-local-possession-v1 | 192 |
| mobile-matrix-v1 | unified | B | unified:unified-local-possession-v1 | 192 |
| mobile-matrix-v1 | unified | C | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | unified | D | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | unified | E | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | unified | F | unified:unified-local-possession-v1 | 240 |
| mobile-matrix-v1 | unified | G | unified:unified-local-possession-v1 | 240 |
| playable-full-game-smoke-v1 | dispatch | F | playable-full-game:gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 5 |
| playable-full-game-smoke-v1 | dispatch | G | playable-full-game:gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 5 |
| runner-state-witness-v1 | dispatch | A | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | B | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | C | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | D | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | E | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | F | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | G | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | P1 | split:ordinary(no kernel diagnostic) | 4 |
| runner-state-witness-v1 | dispatch | P2 | split:ordinary(no kernel diagnostic) | 4 |
| saturday-controls-v1 | dispatch | C | saturday:split | 34 |
| saturday-controls-v1 | dispatch | D | saturday:split | 34 |
| saturday-controls-v1 | dispatch | E | saturday:split | 34 |
| saturday-controls-v1 | dispatch | F | saturday:split | 34 |
| saturday-controls-v1 | dispatch | G | saturday:split | 34 |
| special-teams-v1 | dispatch | A | special-teams | 420 |
| special-teams-v1 | dispatch | B | special-teams | 420 |
| special-teams-v1 | dispatch | C | special-teams | 420 |
| special-teams-v1 | dispatch | D | special-teams | 420 |
| special-teams-v1 | dispatch | E | special-teams | 420 |
| special-teams-v1 | dispatch | F | special-teams | 420 |
| special-teams-v1 | dispatch | G | special-teams | 420 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay:ordinary | 109 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay:split-compatibility | 634 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay:unified-local-possession-v1 | 268 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousSpecialTeams:special-teams | 733 |
| test-scenarios-v1 | dispatch | A | simulateLocalPossessionScrimmage:unified-local-possession-v1 | 45 |
| test-scenarios-v1 | dispatch | A | simulateSplitScrimmage:ordinary | 25 |
| test-scenarios-v1 | dispatch | A | simulateUnifiedScrimmage:unified-local-possession-v1 | 49 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay:ordinary | 109 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay:split-compatibility | 634 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay:unified-local-possession-v1 | 268 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousSpecialTeams:special-teams | 733 |
| test-scenarios-v1 | dispatch | B | simulateLocalPossessionScrimmage:unified-local-possession-v1 | 45 |
| test-scenarios-v1 | dispatch | B | simulateSplitScrimmage:ordinary | 25 |
| test-scenarios-v1 | dispatch | B | simulateUnifiedScrimmage:unified-local-possession-v1 | 49 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay:ordinary | 109 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay:split-compatibility | 502 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay:unified-local-possession-v1 | 452 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousSpecialTeams:special-teams | 733 |
| test-scenarios-v1 | dispatch | C | simulateLocalPossessionScrimmage:unified-local-possession-v1 | 70 |
| test-scenarios-v1 | dispatch | C | simulateSplitScrimmage:ordinary | 26 |
| test-scenarios-v1 | dispatch | C | simulateUnifiedScrimmage:unified-local-possession-v1 | 49 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay:ordinary | 109 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay:split-compatibility | 586 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay:unified-local-possession-v1 | 480 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousSpecialTeams:special-teams | 733 |
| test-scenarios-v1 | dispatch | D | simulateLocalPossessionScrimmage:unified-local-possession-v1 | 81 |
| test-scenarios-v1 | dispatch | D | simulateSplitScrimmage:ordinary | 26 |
| test-scenarios-v1 | dispatch | D | simulateUnifiedScrimmage:unified-local-possession-v1 | 49 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay:ordinary | 109 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay:split-compatibility | 586 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay:unified-local-possession-v1 | 480 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousSpecialTeams:special-teams | 733 |
| test-scenarios-v1 | dispatch | E | simulateLocalPossessionScrimmage:unified-local-possession-v1 | 81 |
| test-scenarios-v1 | dispatch | E | simulateSplitScrimmage:ordinary | 26 |
| test-scenarios-v1 | dispatch | E | simulateUnifiedScrimmage:unified-local-possession-v1 | 49 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay:ordinary | 109 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay:split-compatibility | 938 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay:unified-local-possession-v1 | 480 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousSpecialTeams:special-teams | 733 |
| test-scenarios-v1 | dispatch | F | simulateLocalPossessionScrimmage:unified-local-possession-v1 | 81 |
| test-scenarios-v1 | dispatch | F | simulateSplitScrimmage:ordinary | 30 |
| test-scenarios-v1 | dispatch | F | simulateUnifiedScrimmage:unified-local-possession-v1 | 49 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay:ordinary | 109 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay:split-compatibility | 938 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay:unified-local-possession-v1 | 480 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousSpecialTeams:special-teams | 733 |
| test-scenarios-v1 | dispatch | G | simulateLocalPossessionScrimmage:unified-local-possession-v1 | 81 |
| test-scenarios-v1 | dispatch | G | simulateSplitScrimmage:ordinary | 30 |
| test-scenarios-v1 | dispatch | G | simulateUnifiedScrimmage:unified-local-possession-v1 | 49 |

### Unsupported capability report

| Workload | Executor | Revision | Reason | Executions |
| --- | ---: | ---: | ---: | ---: |
| film-room-controls-v1 | dispatch | A | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | A | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | A | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | A | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | A | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | B | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | B | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | B | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | B | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | B | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | C | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | C | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | C | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | C | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | C | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | D | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | D | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | D | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | D | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | D | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | E | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | E | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | E | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | E | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | E | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | F | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | F | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | F | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | F | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | F | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | G | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | G | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | G | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | G | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | G | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | H1 | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | H1 | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H1 | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H1 | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | H1 | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | H2 | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | H2 | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H2 | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H2 | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | H2 | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | H3 | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | H3 | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H3 | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H3 | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | H3 | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| film-room-controls-v1 | dispatch | H4 | engine/play.js simulatePlay returns null for play 4018729952075 (End of Half) | 1 |
| film-room-controls-v1 | dispatch | H4 | engine/play.js simulatePlay returns null for play 401872995275 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H4 | engine/play.js simulatePlay returns null for play 4018729953829 (Official Timeout) | 1 |
| film-room-controls-v1 | dispatch | H4 | engine/play.js simulatePlay returns null for play 4018729954049 (Two-minute warning) | 1 |
| film-room-controls-v1 | dispatch | H4 | engine/play.js simulatePlay returns null for play 4018729954471 (End of Regulation) | 1 |
| historical-1000-v1 | unified | A | unified admission: unified experiment accepts assigned inside zone or assigned quick pass/RPO only | 1000 |
| historical-1000-v1 | unified | B | unified admission: unified experiment accepts assigned inside zone or assigned quick pass/RPO only | 1000 |
| historical-1000-v1 | unified | C | unified admission: unified experiment accepts implemented assigned run or pass concepts only | 1000 |
| historical-1000-v1 | unified | D | unified admission: unified experiment accepts implemented assigned run or pass concepts only | 1000 |
| historical-1000-v1 | unified | E | unified admission: unified experiment accepts implemented assigned run or pass concepts only | 1000 |
| historical-1000-v1 | unified | F | unified admission: unified experiment accepts implemented assigned run or pass concepts only | 1000 |
| historical-1000-v1 | unified | G | unified admission: unified experiment accepts implemented assigned run or pass concepts only | 1000 |
| mobile-matrix-v1 | unified | A | unified admission: unified experiment accepts assigned inside zone or assigned quick pass/RPO only | 448 |
| mobile-matrix-v1 | unified | A | unified admission: unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot | 1360 |
| mobile-matrix-v1 | unified | A | unified admission: unified screen release not yet supported | 16 |
| mobile-matrix-v1 | unified | B | unified admission: unified experiment accepts assigned inside zone or assigned quick pass/RPO only | 448 |
| mobile-matrix-v1 | unified | B | unified admission: unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot | 1360 |
| mobile-matrix-v1 | unified | B | unified admission: unified screen release not yet supported | 16 |
| mobile-matrix-v1 | unified | C | unified admission: unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot | 1760 |
| mobile-matrix-v1 | unified | C | unified admission: unified screen release not yet supported | 16 |
| mobile-matrix-v1 | unified | D | unified admission: unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot | 1760 |
| mobile-matrix-v1 | unified | D | unified admission: unified screen release not yet supported | 16 |
| mobile-matrix-v1 | unified | E | unified admission: unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot | 1760 |
| mobile-matrix-v1 | unified | E | unified admission: unified screen release not yet supported | 16 |
| mobile-matrix-v1 | unified | F | unified admission: unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot | 1760 |
| mobile-matrix-v1 | unified | F | unified admission: unified screen release not yet supported | 16 |
| mobile-matrix-v1 | unified | G | unified admission: unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot | 1760 |
| mobile-matrix-v1 | unified | G | unified admission: unified screen release not yet supported | 16 |
| playable-full-game-smoke-v1 | dispatch | A | no web/playable/full-game.js (Playable full game absent) | 5 |
| playable-full-game-smoke-v1 | dispatch | B | no web/playable/full-game.js (Playable full game absent) | 5 |
| playable-full-game-smoke-v1 | dispatch | C | no web/playable/full-game.js (Playable full game absent) | 5 |
| playable-full-game-smoke-v1 | dispatch | D | no web/playable/full-game.js (Playable full game absent) | 5 |
| playable-full-game-smoke-v1 | dispatch | E | no web/playable/full-game.js (Playable full game absent) | 5 |
| saturday-controls-v1 | dispatch | A | no web/saturday/football.js (Saturday Playable absent) | 34 |
| saturday-controls-v1 | dispatch | B | no web/saturday/football.js (Saturday Playable absent) | 34 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported offensive concept: counter | 32 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported offensive concept: duo | 32 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported offensive concept: iso | 32 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported offensive concept: outside_zone | 32 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported offensive concept: trap | 32 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported physical parameter alat for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported physical parameter drive for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported physical parameter f0 for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported physical parameter height for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported physical parameter radius for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported physical parameter reach for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported physical parameter vmax for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported power blocking field | 113 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported rating THP for O.QB | 48 |
| test-scenarios-v1 | dispatch | A | simulateAutonomousPlay: unsupported rating THP for O.WR3 | 1 |
| test-scenarios-v1 | dispatch | A | simulateLocalPossessionScrimmage: local possession research admission: outside_tested_assignment_diagrams | 24 |
| test-scenarios-v1 | dispatch | A | simulateLocalPossessionScrimmage: unsupported power blocking field | 11 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported offensive concept: counter | 32 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported offensive concept: duo | 32 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported offensive concept: iso | 32 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported offensive concept: outside_zone | 32 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported offensive concept: trap | 32 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported physical parameter alat for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported physical parameter drive for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported physical parameter f0 for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported physical parameter height for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported physical parameter radius for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported physical parameter reach for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported physical parameter vmax for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported power blocking field | 113 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported rating THP for O.QB | 48 |
| test-scenarios-v1 | dispatch | B | simulateAutonomousPlay: unsupported rating THP for O.WR3 | 1 |
| test-scenarios-v1 | dispatch | B | simulateLocalPossessionScrimmage: local possession research admission: outside_tested_assignment_diagrams | 24 |
| test-scenarios-v1 | dispatch | B | simulateLocalPossessionScrimmage: unsupported power blocking field | 11 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported offensive concept: counter | 32 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported offensive concept: duo | 32 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported offensive concept: iso | 32 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported offensive concept: outside_zone | 32 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported offensive concept: trap | 32 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported physical parameter alat for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported physical parameter drive for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported physical parameter f0 for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported physical parameter height for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported physical parameter radius for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported physical parameter reach for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported physical parameter vmax for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | C | simulateAutonomousPlay: unsupported power blocking field | 113 |
| test-scenarios-v1 | dispatch | C | simulateLocalPossessionScrimmage: unsupported power blocking field | 11 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported offensive concept: counter | 32 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported offensive concept: duo | 32 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported offensive concept: iso | 32 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported offensive concept: outside_zone | 32 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported offensive concept: trap | 32 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported physical parameter alat for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported physical parameter drive for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported physical parameter f0 for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported physical parameter height for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported physical parameter radius for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported physical parameter reach for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | D | simulateAutonomousPlay: unsupported physical parameter vmax for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported offensive concept: counter | 32 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported offensive concept: duo | 32 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported offensive concept: iso | 32 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported offensive concept: outside_zone | 32 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported offensive concept: trap | 32 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported physical parameter alat for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported physical parameter drive for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported physical parameter f0 for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported physical parameter height for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported physical parameter radius for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported physical parameter reach for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | E | simulateAutonomousPlay: unsupported physical parameter vmax for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay: unsupported physical parameter alat for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay: unsupported physical parameter drive for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay: unsupported physical parameter f0 for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay: unsupported physical parameter height for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay: unsupported physical parameter radius for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay: unsupported physical parameter reach for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | F | simulateAutonomousPlay: unsupported physical parameter vmax for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay: unsupported physical parameter alat for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay: unsupported physical parameter drive for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay: unsupported physical parameter f0 for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay: unsupported physical parameter height for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay: unsupported physical parameter radius for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay: unsupported physical parameter reach for ne-wr1 | 1 |
| test-scenarios-v1 | dispatch | G | simulateAutonomousPlay: unsupported physical parameter vmax for ne-wr1 | 1 |

Same revision, different requested executor (identical frozen inputs):

| Workload | Executors | Revision | Status | Executions |
| --- | ---: | ---: | ---: | ---: |
| historical-1000-v1 | dispatch~split | A | UNCHANGED | 1000 |
| historical-1000-v1 | dispatch~split | B | UNCHANGED | 1000 |
| historical-1000-v1 | dispatch~split | C | UNCHANGED | 1000 |
| historical-1000-v1 | dispatch~split | D | UNCHANGED | 1000 |
| historical-1000-v1 | dispatch~split | E | UNCHANGED | 1000 |
| historical-1000-v1 | dispatch~split | F | UNCHANGED | 1000 |
| historical-1000-v1 | dispatch~split | G | UNCHANGED | 1000 |
| historical-1000-v1 | dispatch~unified | A | UNSUPPORTED | 1000 |
| historical-1000-v1 | dispatch~unified | B | UNSUPPORTED | 1000 |
| historical-1000-v1 | dispatch~unified | C | UNSUPPORTED | 1000 |
| historical-1000-v1 | dispatch~unified | D | UNSUPPORTED | 1000 |
| historical-1000-v1 | dispatch~unified | E | UNSUPPORTED | 1000 |
| historical-1000-v1 | dispatch~unified | F | UNSUPPORTED | 1000 |
| historical-1000-v1 | dispatch~unified | G | UNSUPPORTED | 1000 |
| historical-1000-v1 | split~unified | A | UNSUPPORTED | 1000 |
| historical-1000-v1 | split~unified | B | UNSUPPORTED | 1000 |
| historical-1000-v1 | split~unified | C | UNSUPPORTED | 1000 |
| historical-1000-v1 | split~unified | D | UNSUPPORTED | 1000 |
| historical-1000-v1 | split~unified | E | UNSUPPORTED | 1000 |
| historical-1000-v1 | split~unified | F | UNSUPPORTED | 1000 |
| historical-1000-v1 | split~unified | G | UNSUPPORTED | 1000 |
| mobile-matrix-v1 | dispatch~split | A | BEHAVIOR_CHANGED | 48 |
| mobile-matrix-v1 | dispatch~split | A | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | dispatch~split | A | UNCHANGED | 1952 |
| mobile-matrix-v1 | dispatch~split | B | BEHAVIOR_CHANGED | 48 |
| mobile-matrix-v1 | dispatch~split | B | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | dispatch~split | B | UNCHANGED | 1952 |
| mobile-matrix-v1 | dispatch~split | C | BEHAVIOR_CHANGED | 224 |
| mobile-matrix-v1 | dispatch~split | C | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | dispatch~split | C | UNCHANGED | 1776 |
| mobile-matrix-v1 | dispatch~split | D | BEHAVIOR_CHANGED | 224 |
| mobile-matrix-v1 | dispatch~split | D | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | dispatch~split | D | UNCHANGED | 1776 |
| mobile-matrix-v1 | dispatch~split | E | BEHAVIOR_CHANGED | 224 |
| mobile-matrix-v1 | dispatch~split | E | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | dispatch~split | E | UNCHANGED | 1776 |
| mobile-matrix-v1 | dispatch~split | F | BEHAVIOR_CHANGED | 240 |
| mobile-matrix-v1 | dispatch~split | F | UNCHANGED | 1776 |
| mobile-matrix-v1 | dispatch~split | G | BEHAVIOR_CHANGED | 240 |
| mobile-matrix-v1 | dispatch~split | G | UNCHANGED | 1776 |
| mobile-matrix-v1 | dispatch~unified | A | BEHAVIOR_CHANGED | 128 |
| mobile-matrix-v1 | dispatch~unified | A | UNCHANGED | 64 |
| mobile-matrix-v1 | dispatch~unified | A | UNSUPPORTED | 1824 |
| mobile-matrix-v1 | dispatch~unified | B | BEHAVIOR_CHANGED | 128 |
| mobile-matrix-v1 | dispatch~unified | B | UNCHANGED | 64 |
| mobile-matrix-v1 | dispatch~unified | B | UNSUPPORTED | 1824 |
| mobile-matrix-v1 | dispatch~unified | C | UNCHANGED | 240 |
| mobile-matrix-v1 | dispatch~unified | C | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | dispatch~unified | D | UNCHANGED | 240 |
| mobile-matrix-v1 | dispatch~unified | D | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | dispatch~unified | E | UNCHANGED | 240 |
| mobile-matrix-v1 | dispatch~unified | E | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | dispatch~unified | F | UNCHANGED | 240 |
| mobile-matrix-v1 | dispatch~unified | F | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | dispatch~unified | G | UNCHANGED | 240 |
| mobile-matrix-v1 | dispatch~unified | G | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | split~unified | A | BEHAVIOR_CHANGED | 176 |
| mobile-matrix-v1 | split~unified | A | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | split~unified | A | UNSUPPORTED | 1824 |
| mobile-matrix-v1 | split~unified | B | BEHAVIOR_CHANGED | 176 |
| mobile-matrix-v1 | split~unified | B | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | split~unified | B | UNSUPPORTED | 1824 |
| mobile-matrix-v1 | split~unified | C | BEHAVIOR_CHANGED | 224 |
| mobile-matrix-v1 | split~unified | C | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | split~unified | C | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | split~unified | D | BEHAVIOR_CHANGED | 224 |
| mobile-matrix-v1 | split~unified | D | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | split~unified | D | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | split~unified | E | BEHAVIOR_CHANGED | 224 |
| mobile-matrix-v1 | split~unified | E | EXECUTION_FAILURE | 16 |
| mobile-matrix-v1 | split~unified | E | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | split~unified | F | BEHAVIOR_CHANGED | 240 |
| mobile-matrix-v1 | split~unified | F | UNSUPPORTED | 1776 |
| mobile-matrix-v1 | split~unified | G | BEHAVIOR_CHANGED | 240 |
| mobile-matrix-v1 | split~unified | G | UNSUPPORTED | 1776 |

## 9. Full games

| Revision | Game | Status | Plays | Score | Executors | Failures / reason |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | playable_full_game|1 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| A | playable_full_game|2 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| A | playable_full_game|3 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| A | playable_full_game|4 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| A | playable_full_game|5 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| B | playable_full_game|1 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| B | playable_full_game|2 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| B | playable_full_game|3 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| B | playable_full_game|4 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| B | playable_full_game|5 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| C | playable_full_game|1 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| C | playable_full_game|2 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| C | playable_full_game|3 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| C | playable_full_game|4 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| C | playable_full_game|5 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| D | playable_full_game|1 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| D | playable_full_game|2 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| D | playable_full_game|3 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| D | playable_full_game|4 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| D | playable_full_game|5 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| E | playable_full_game|1 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| E | playable_full_game|2 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| E | playable_full_game|3 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| E | playable_full_game|4 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| E | playable_full_game|5 | unsupported | - | null | - | no web/playable/full-game.js (Playable full game absent) |
| F | playable_full_game|1 | complete | 132 | [7,68] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| F | playable_full_game|2 | complete | 125 | [14,72] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| F | playable_full_game|3 | complete | 117 | [7,70] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| F | playable_full_game|4 | complete | 126 | [7,76] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| F | playable_full_game|5 | complete | 123 | [14,62] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| G | playable_full_game|1 | complete | 132 | [7,68] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| G | playable_full_game|2 | complete | 125 | [14,72] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| G | playable_full_game|3 | complete | 117 | [7,70] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| G | playable_full_game|4 | complete | 126 | [7,76] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |
| G | playable_full_game|5 | complete | 123 | [14,62] | gridiron.autonomous-special-teams.v1+gridiron.autonomous-pass.v1+gridiron.autonomous-inside-zone.v1 | 0 |

### LP V1 Complete bridge, week 12 (seed 300001)

LP score quality is LP's own check against the teams' observed scoring; `rejected` means the score is outside its limits. Yards are passing plus rushing.

| Revision | Game | Status | Score | Drives | Plays | Yards | Turnovers | LP score quality |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 2026_12_CHI_DET | complete | CHI 13 - DET 53 | 57 | 218 | 546 | 11 | passed |
| A | 2026_12_DEN_PIT | complete | DEN 26 - PIT 110 | 53 | 217 | 1539 | 7 | rejected |
| A | 2026_12_GB_LA | complete | GB 15 - LAR 102 | 75 | 260 | 1038 | 13 | rejected |
| A | 2026_12_KC_BUF | complete | KC 6 - BUF 70 | 56 | 206 | 612 | 7 | rejected |
| A | 2026_12_PHI_DAL | complete | PHI 54 - DAL 16 | 47 | 193 | 782 | 4 | rejected |
| B | 2026_12_CHI_DET | incomplete | CHI 0 - DET 6 | 2 | 6 | 3 | 1 | blocked: autonomous_event_generation_invalid:gridiron_final_spot_mismatch |
| B | 2026_12_DEN_PIT | incomplete | DEN 0 - PIT 7 | 1 | 8 | 84 | 0 | blocked: autonomous_event_generation_invalid:gridiron_final_spot_mismatch |
| B | 2026_12_GB_LA | incomplete | GB 0 - LAR 0 | 1 | 3 | 0 | 0 | blocked: autonomous_event_generation_invalid:gridiron_final_spot_mismatch |
| B | 2026_12_KC_BUF | incomplete | KC 0 - BUF 0 | 1 | 3 | 2 | 0 | blocked: autonomous_event_generation_invalid:gridiron_final_spot_mismatch |
| B | 2026_12_PHI_DAL | incomplete | PHI 0 - DAL 0 | 1 | 3 | 2 | 0 | blocked: autonomous_event_generation_invalid:gridiron_final_spot_mismatch |
| C | 2026_12_CHI_DET | complete | CHI 63 - DET 54 | 59 | 223 | 909 | 14 | rejected |
| C | 2026_12_DEN_PIT | complete | DEN 56 - PIT 102 | 64 | 228 | 1612 | 8 | rejected |
| C | 2026_12_GB_LA | complete | GB 67 - LAR 37 | 76 | 251 | 628 | 11 | rejected |
| C | 2026_12_KC_BUF | complete | KC 71 - BUF 154 | 63 | 230 | 2257 | 12 | rejected |
| C | 2026_12_PHI_DAL | complete | PHI 83 - DAL 30 | 54 | 198 | 1054 | 8 | rejected |
| D | 2026_12_CHI_DET | complete | CHI 63 - DET 54 | 59 | 223 | 909 | 14 | rejected |
| D | 2026_12_DEN_PIT | complete | DEN 56 - PIT 102 | 64 | 228 | 1612 | 8 | rejected |
| D | 2026_12_GB_LA | complete | GB 67 - LAR 37 | 76 | 251 | 628 | 11 | rejected |
| D | 2026_12_KC_BUF | complete | KC 71 - BUF 154 | 63 | 230 | 2257 | 12 | rejected |
| D | 2026_12_PHI_DAL | complete | PHI 83 - DAL 30 | 54 | 198 | 1054 | 8 | rejected |
| E | 2026_12_CHI_DET | complete | CHI 138 - DET 16 | 50 | 203 | 1588 | 6 | rejected |
| E | 2026_12_DEN_PIT | complete | DEN 13 - PIT 41 | 35 | 166 | 844 | 3 | passed |
| E | 2026_12_GB_LA | complete | GB 51 - LAR 48 | 34 | 171 | 1412 | 4 | passed |
| E | 2026_12_KC_BUF | complete | KC 35 - BUF 44 | 35 | 136 | 885 | 3 | passed |
| E | 2026_12_PHI_DAL | complete | PHI 23 - DAL 58 | 41 | 161 | 792 | 4 | passed |
| F | 2026_12_CHI_DET | complete | CHI 124 - DET 51 | 47 | 194 | 1638 | 2 | rejected |
| F | 2026_12_DEN_PIT | complete | DEN 51 - PIT 64 | 46 | 202 | 1072 | 3 | rejected |
| F | 2026_12_GB_LA | complete | GB 44 - LAR 74 | 43 | 181 | 1403 | 4 | rejected |
| F | 2026_12_KC_BUF | complete | KC 53 - BUF 60 | 39 | 142 | 1090 | 4 | rejected |
| F | 2026_12_PHI_DAL | complete | PHI 20 - DAL 57 | 40 | 160 | 838 | 2 | passed |

## 10. Resources

| Workload | Executor | Arms | Executions | Wall s (sum) | Peak RSS KiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| film-room-controls-v1 | dispatch | 10 | 220 | 110.5 | 175624 |
| historical-1000-v1 | dispatch | 10 | 10000 | 3034.8 | 266500 |
| historical-1000-v1 | split | 6 | 6000 | 902.5 | 255248 |
| historical-1000-v1 | unified | 6 | 6000 | 21.7 | 144596 |
| lp-bridge-week12-20seeds-v1 | lp-bridge | 1 | 43 | 0 | 0 |
| lp-bridge-week12-v1 | lp-bridge | 6 | 30 | 0 | 0 |
| mobile-matrix-current-v1 | dispatch | 6 | 12096 | 3202.2 | 405536 |
| mobile-matrix-v1 | dispatch | 7 | 14112 | 4365 | 385272 |
| mobile-matrix-v1 | split | 6 | 12096 | 2382.2 | 379644 |
| mobile-matrix-v1 | unified | 6 | 12096 | 821.3 | 380536 |
| playable-full-game-smoke-v1 | dispatch | 7 | 35 | 669 | 261892 |
| runner-state-witness-v1 | dispatch | 8 | 32 | 0.1 | 85164 |
| saturday-controls-v1 | dispatch | 7 | 238 | 0.1 | 85164 |
| special-teams-v1 | dispatch | 6 | 2520 | 1336 | 195228 |
| test-scenarios-v1 | dispatch | 6 | 14682 | 8034.6 | 426532 |

