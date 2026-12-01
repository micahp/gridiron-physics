# Football engine configuration and comparison ledger — 2026-12-01

**Current configuration admission:** ordinary `2e8b5a5c` only. Exact and rejected main have disqualifying full-game scoring evidence; contact is unqualified. [Regression isolation plan](FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md). All prior positive candidate interpretations are historical.

> **2026-12-01 rollback:** Main executable tree is restored to ordinary engine `2e8b5a5c`. The complete rejected candidate is preserved at `archive/rejected-main-2026-12-01` (`8e5e02b8`). Later capability claims, test commands, and proposed configuration changes below refer to archived research, not the restored runtime. No promotion until matched full games and compatibility gates pass; LV 97–CLE 6 (seed 300025) is a reported rejection witness, not a verified trace diagnosis.


Decision aid for [consolidation issue #30](https://github.com/micahp/gridiron-physics/issues/30). Preserve useful alternatives as immutable reproducible controls, not as separately maintained production engines. Gameplay completeness (Madden-style coherent interactions), runtime cost, legal/statistical correctness, and winner/prop prediction are distinct axes. No winner/prop superiority, calibration, new runtime switch, pin change, branch deletion, or engine merge is implied by this document. This is a curated recent comparison index, not an exhaustive archive.

## Current checkpoint comparison: ordinary game-facing API

[Benchmark workflow at e1986171](https://github.com/micahp/gridiron-physics/blob/e1986171ea151e32d19ede0613d516933cd8a8e1/.github/workflows/four-engine-benchmark.yml), [run 46665045274](https://github.com/micahp/gridiron-physics/actions/runs/46665045274), [raw artifact 15496711888](https://github.com/micahp/gridiron-physics/actions/runs/46665045274/artifacts/15496711888). Frozen fixture checkout 1cb375c6d95bdb24caea263f5d41801016ef173f, identical ordinary call file SHA-256 1cb638f7122afffa7af4731037b938c1d4cd59e8ed0a376abfae15dbbd06f573. 4 concepts × 2 shells × 2 directions × 2 field orientations × 8 seeds (0,5,19,1042,7,23,67,311). Same runner, Node 22.22.0; separate uninstrumented timing, three fresh-process repetitions with rotated order. All ordinary calls take split dispatch; this is NOT a comparison of explicit unified kernels.

| Configuration | Immutable Gridiron SHA | Current use at LP ad09f52e |
|---|---|---|
| O: old ordinary | 1cb375c6d95bdb24caea263f5d41801016ef173f | Historical control, superseded ordinary pin |
| A: ordinary contact-stat baseline | 2e8b5a5c1ca52d3c2760295f9825272bbb1c5b19 | Ordinary integer placement admitted |
| B: exact placement / pre-contact repair | 0fb220068564f9397a96ea330df5d5eb43b6624f | Exact-placement clean source admitted |
| C: contact repair, before later QB experiments | 80f0f54551ff4ad3bd57c27bcdf0af038b868049 | Exact-placement clean source admitted |
| D: main checkpoint at measurement | 992b2ace402429f951ba49e589efce7fb99eb26b | Not admitted; candidate only |

| Metric | A | B | C | D |
|---|---:|---:|---:|---:|
| Clean / 256 | 255 | 256 | 256 | 256 |
| Inside-zone mean yards (64) | -0.2181875 | 23.4941875 | 8.0315 | 8.0315 |
| Slant-flat mean yards (64) | 5.7848125 | 8.26253125 | 8.441859375 | 6.98340625 |
| Curls mean yards (64) | 5.183890625 | -0.569625 | -1.0003125 | 7.122375 |
| Four verticals mean yards (64) | 19.52053125 | 19.3494375 | 18.431015625 | 17.8671875 |
| All 256 mean yards, including the unreconciled A result | 7.568 | 12.634 | 8.476 | 10.001 |
| Slant-flat catch events / throws | 8/64 | 18/64 | 18/64 | 35/64 |
| Curls catch events / throws | 17/62 | 4/37 | 2/39 | 20/46 |
| Four verticals catch events / throws | 28/64 | 41/64 | 41/64 | 42/64 |
| Total catch events / throws | 53/190 | 63/165 | 61/167 | 97/174 |
| Median total milliseconds / 256 raw calls | 1668.67 | 2382.72 | 2832.75 | 2782.95 |
| Mean milliseconds / call (median round) | 6.52 | 9.31 | 11.07 | 10.87 |
| Median of round p50 ms | 5.29 | 7.75 | 9.29 | 9.68 |
| Median of round p95 ms | 13.57 | 17.28 | 20.96 | 20.03 |
| Median of round peak RSS MiB | 159 | 197 | 174 | 184 |

Catch events are not certified official completion counts; final results and role decisions must be reviewed independently. Mean yardage includes every returned result, including one A curls play with unreconciled/whistle_order findings. D increases overall synthetic yardage ~32% and mean latency ~67% vs A. C and D share inside-zone aggregate results (not proof of per-play hash equality), and D has considerably more short/intermediate catches. Native test stage aborted after C recovery-opportunity, before D; do not infer the cause or certify D from this run. Older role tests may be absent. Benchmark does not contain independent cross-version role grades, matched full games, or Brier scores. Raw engine timing excludes transport/reducer/game preparation and is not a full-game speed estimate.

Separate matched exact-marked four-call panel (B/C/D, not A): 4/4 clean each. Inside-zone mean 28.102 / 2.960 / 2.960 yd (two calls each), slant-flat mean 21.792 / 21.1835 / 11.5435 yd, one catch event each. Never mix this two-call mean with the 64-call ordinary means.

## Earlier comparison inventory and alternative configurations

### Split vs unified and shared runner policy

[Unified experiment record](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/UNIFIED-SCRIMMAGE-EXPERIMENT-2026-11-28.md), [runner migration](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/UNIFIED-RUNNER-POLICY-MIGRATION-2026-11-28.md).

- Frozen split reference 2eb603552341868af78b2ce839d63b0c365fe8d1; initial unified candidate a0f4ce0360f2690aaf607a9597fc5ae87a05e940. Both 192/192 reconciled. Inside-zone split/unified 15.675/12.011 yd, slant-flat 4.825/4.825, RPO 4.446/3.052. Initial control was current default dispatch; subsequent frozen parent verification separate.
- Persistent server 09afcbfce38d4e905db7c47bd16ba302d2836fba versus cedea53e6226901ad37b83f64b8a375c46e11c15 (shared runner policy). Each 1,536 matched pairs, 3,072 executions, zero structural failures. Unified inside-zone 9.39→9.65 yd, positive gains 512→489/512, turnovers 6→11. Slant-flat 127 catches/512 throws, RPO 384 gives/512 both. Wall 128.16→131.86 s, peak RSS 186012→204480 KiB. Reuse server and rating perturbation harnesses in linked report. These are not the December ordinary API panel; research admission requires appropriate call markers/assignments.

### QB selection, timing, and physical release (independent dimensions)

[QB progression](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/QB-PROGRESSION-PLAY-ACTION-2026-11-28.md), [physical action](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/FOOTBALL-QB-LIVE-ACTION-INTEGRATION-2026-11-29.md), [repair report](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/FOOTBALL-REGRESSION-REPAIR-2026-11-29.md).

| Control | Behavior / evidence |
|---|---|
| c32db08 | Ordinal readiness: 32/32 play-action fakes, no throws; timer advantage, not proven hardcoded WR2. Failed control. |
| 3518c222 | Shared drop/fake readiness, observed route development and utility ordering. CI 46219825442: 16/16 play-action throws, 4 catches, zero sack plays; RPO catches 3/4; slant-flat 4/16 vs 8/16 on prior control. All new throws WR3; diversity not certified. |
| 60f45ae9 | Instant readiness/body feasibility control, no minimum drop/read embargo; preserve for ablation, not a production option. |
| 0fb22006 | Live unified physical QB action with hand release and contact interruption; aim frozen on action start. This mechanism is not automatically active on LP ordinary/exact split calls. |
| 6a44ee7d / 88a635dd / b5cd378b | Restored shared drop/fake timing and simple launch, physical alternative retained via simulatePhysicalActionScrimmage / lab_play_physical_qb at the documented revision. CI 46362363563: 640 matched calls/arm, no structural/replay failures; slant-flat 52/128 catches, 6.2096 yd, .8417 s receipt-to-release, matching timed control. |
| ae6c8d40 | Isolated ordinary read-order repair after contact candidate. CI 46542019082: 24/24 clean, both selected WR3 at 1.0417 s but incomplete; contact-only control had one catch/fumble and one incomplete. Not independent proof of useful passing improvement. |

Keep decision scheduling, read eligibility/utility, gaze, action readiness, launch/aim geometry, and accuracy distinct. No forced target or completion quota. Do not restore ordinal gating merely to change output distributions.

### Cognition and perception

[Native lab](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/LIQUID-STATE-NATIVE-LAB-2026-11-28.md), [causal follow-up](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/LIQUID-STATE-CAUSAL-FOLLOWUP-2026-11-28.md). Prior Nov 29 conversation records (not independently re-extracted from raw artifacts here): frozen V0/local/independent clocks small panel slant-flat 4/16,12/16,8/16 catches; RPO 4/4,3/4,0/4; inside-zone 14.56,13.68,17.91 yd. The larger 1,536-arm QB awareness/accuracy panel reported zero gaze-rate violations for independent clocks, but play-action release failed. Exact SHAs and raw artifact mapping for these conversation aggregates need verification before reuse as a formal benchmark. Preserve historical controls; no omniscient carrier or coordinates in tactical logic. Source audit identified shared carrier/phase dispatch and lexical-read limitations, so local memory alone does not prove causal correctness.

### Pursuit, contact and recovery

[Regression repair and exact source commits](https://github.com/micahp/gridiron-physics/blob/992b2ace/docs/research/FOOTBALL-REGRESSION-REPAIR-2026-11-29.md).

| Ordinary 64-call inside-zone panel | Mean yards | TDs | Tackle contacts/play |
|---|---:|---:|---:|
| 94101b4d older control (privileged carrier truth) | 8.200 | 8 | 3.125 |
| df72e335 regression | 27.554 | 24 | 2.5625 |
| b5cd378b partial repair | 23.494 | 16 | 2.1875 |
| Landmark only 9656bebc | 23.494 | 16 | 2.1875 |
| Landmark + intercept 91400e04 | 22.662 | 4 | 2.5 |

CI 46363360908: all three pursuit arms 64/64 clean. Landmark alone had no aggregate benefit; reject as default; keep as historical ablation. Intercept reduced TDs but median gain increased. Preserve proposed range-only a64d1248, intercept-only a596384f, combined 638f67e5; do not infer outcomes absent verified evidence. 15 vs 24 yard support sensor settings are separate from tackle eligibility/recovery. Do not restore privileged information.

Game-route 46541473523: 20/20 reconciled calls; actual matched inside-zone seed 0 / 1042: 1cb375c6 -0.007 / -0.549 yd, 0fb22006 55 (TD) / 1.204 yd, 3ca4b769 contact candidate 4.969 / 0.951 yd. Exact marker did not cause the 55-yard result. CI 46541755941 witnessed .24-second missed-tackle recovery (vs 1 second), three actual misses. Contact repair advanced independently as 80f0f545, not dependent on passing experiments. Keep run-contact controls and live carrier coordinates/stat facts intact through consolidation.

### Full-game evidence (not matched across engines)

[LP direct execution route](https://github.com/micahp/legendarypicks/blob/ad09f52edd6325a96babcd06d027344b61f06933/docs/research/V1-COMPLETE-EXECUTION-ROUTE-EVALUATION-2026-11-30.md), [LP benchmark protocol](https://github.com/micahp/legendarypicks/blob/4012b2c2ca79335adc289da774340510d3234146/docs/research/V1-COMPLETE-DESIGN.md).

- 1cb375c6: KC–BUF seed 300001, 6–3, 303 scrimmage plays, 89 s direct execution. Not a matched speed comparison.
- 0fb22006: 10/10 repaired seeds valid, 57–102 s/game; TEN–JAX scores 365–83, 355–85, 338–53. Legality repair is not gameplay acceptance. 27/27 archived transitions accepted by LP; 24 ordinary replays matched, 3 exact accepted without rounding. Frozen source manifest and per-seed inputs in linked report.
- November 29 V1 Complete family benchmark: 973/1000 valid; 0.1824 winner Brier, 0.461 prop Brier, mean total 29.83 vs actual 43.00. Distinct retrospective cohort and provenance limitations; not a current A vs D forecast comparison. Do not mix differing prop cohorts.
- No matched full-game measurements for A/C/D located in this review. LP bridge at ad09f52e admits A ordinary and B/C exact only (gridiron_bridge.py:24–30,260–291). D must be deliberately admitted on an isolated research LP revision, with actual bridge/reducer, transport, legal placement, named ratings and box-score checks; no bypass. Full-game exact and integer placement comparisons must be separate strata, especially fractional penalties.

## Preservation and next decision

Keep A and D as primary comparison targets; retain B legality/pre-repair and C contact-only as diagnostic controls. Keep exact immutable source revisions, their fixture and policy settings, and compact evidence hashes; do not equate a moving branch or historical commit with an available runtime option. Preserve split/unified, timed/instant/physical QB, progression, sensing/pursuit and contact-only controls in this ledger. Verify reachability before deleting any branch; if necessary retain immutable archival tags, not extra maintained forks. Existing explicit research paths can remain when useful. Do not introduce a combinatorial flag matrix without evidence of a real need.

Before adoption:
1. Review actual paired failures, role-owned decisions and trajectory/interaction evidence, especially A/D running and short-pass changes. Rerun stopped native test stage and known historical gates. Verify unique A contact-stat facts against D and LP consumers.
2. Use same frozen LP policy, inputs, legal-placement mode and seeds for full-game diagnostics. Start with prior KC–BUF ordinary smoke plus TEN–JAX seeds 300081/300086/300095 and a neutral control; fractional exact cases belong in separate stratum. Compare full-game validity, scores, snaps/drives, yards/attempt, sacks/turnovers, player/team stats, timings, runtime and reconciliation. No forecast selection based on this small defect panel.
3. Only after smoke, paired held-out slate winner/prop grading, with common markets, failures retained and pregame cutoff. Preserve the simple statistical baselines. Choose a candidate for coherent gameplay and separate forecast evidence, not solely by lower Brier or newer commit.

This index records evidence, not approval. Full-game, native-role completion, actual contact-stat transport parity, and archival ref retention remain unresolved.


## Expanded 1,000-call-per-checkpoint comparison (2026-12-01)

[Successful run 46670565646](https://github.com/micahp/gridiron-physics/actions/runs/46670565646), [artifact 15499703527](https://github.com/micahp/gridiron-physics/actions/runs/46670565646/artifacts/15499703527), [benchmark workflow b6a86f03](https://github.com/micahp/gridiron-physics/blob/b6a86f03db604cb03b79d2a4d039bec5426c652c/.github/workflows/four-engine-1000-call.yml). Same four immutable engines, same ordinary split call path, frozen fixture checkout 1cb375c6, 250 calls each inside zone/slant-flat/curls/four verticals; 32 fresh seed values 20000–20031 balanced across man/zone, left/right, both field directions, with 31–32 calls per cell. Identical serialized input arrays verified with cmp; SHA-256 d774804bfdbd2521b22696848681aaca9dc84a1c12338e36ae0b1281da232742. Node 22.22.0. All 4000 attempts preserved. Five A failures excluded from aggregate statistics (unreconciled and whistle_order); no replacements. This panel is a synthetic diagnostic, not a football game or an NFL frequency estimate.

### Overall

| Metric | 2e8b5a5c | 0fb22006 | 80f0f545 | 992b2ace |
| --- | ---: | ---: | ---: | ---: |
| clean | 995 | 1000 | 1000 | 1000 |
| mean_yards | 7.019 | 10.084 | 6.902 | 8.951 |
| off_td | 26 | 61 | 18 | 11 |
| def_td | 1 | 5 | 3 | 5 |
| loss | 212 | 90 | 79 | 62 |
| zero | 533 | 463 | 470 | 329 |
| positive | 250 | 447 | 451 | 609 |
| first_down_gain | 123 | 229 | 147 | 211 |
| penalty_flag | 130 | 175 | 181 | 269 |
| targets | 738 | 654 | 663 | 680 |
| catches | 199 | 198 | 198 | 357 |
| sacks | 0 | 79 | 68 | 49 |
| off_fumbles | 1 | 3 | 4 | 9 |
| off_fumbles_lost | 1 | 2 | 2 | 7 |
| interceptions | 13 | 10 | 14 | 15 |
| turnover | 14 | 12 | 16 | 21 |
| carry | 250 | 250 | 250 | 250 |
| failed_contests | 37 | 50 | 47 | 70 |
| failed_contest_incomplete_plays | 31 | 27 | 24 | 28 |
| unattributed_turnovers | 0 | 0 | 0 | 0 |

### By concept

| Metric | 2e8b5a5c | 0fb22006 | 80f0f545 | 992b2ace |
| --- | ---: | ---: | ---: | ---: |
| inside_zone / clean | 250 | 250 | 250 | 250 |
| inside_zone / mean_yards | 0.394 | 19.923 | 5.942 | 5.942 |
| inside_zone / off_td | 0 | 50 | 4 | 4 |
| inside_zone / def_td | 0 | 0 | 0 | 0 |
| inside_zone / loss | 190 | 0 | 0 | 0 |
| inside_zone / zero | 0 | 0 | 0 | 0 |
| inside_zone / positive | 60 | 250 | 250 | 250 |
| inside_zone / first_down_gain | 4 | 116 | 32 | 32 |
| inside_zone / penalty_flag | 0 | 0 | 0 | 0 |
| inside_zone / targets | 0 | 0 | 0 | 0 |
| inside_zone / catches | 0 | 0 | 0 | 0 |
| inside_zone / sacks | 0 | 0 | 0 | 0 |
| inside_zone / off_fumbles | 0 | 0 | 0 | 0 |
| inside_zone / off_fumbles_lost | 0 | 0 | 0 | 0 |
| inside_zone / turnover | 0 | 0 | 0 | 0 |
| slant_flat / clean | 250 | 250 | 250 | 250 |
| slant_flat / mean_yards | 6.720 | 6.890 | 7.470 | 8.259 |
| slant_flat / off_td | 8 | 6 | 11 | 2 |
| slant_flat / def_td | 0 | 1 | 1 | 1 |
| slant_flat / loss | 1 | 1 | 1 | 2 |
| slant_flat / zero | 207 | 198 | 195 | 122 |
| slant_flat / positive | 42 | 51 | 54 | 126 |
| slant_flat / first_down_gain | 7 | 41 | 39 | 114 |
| slant_flat / penalty_flag | 114 | 25 | 25 | 0 |
| slant_flat / targets | 250 | 250 | 250 | 250 |
| slant_flat / catches | 38 | 51 | 54 | 126 |
| slant_flat / sacks | 0 | 0 | 0 | 0 |
| slant_flat / off_fumbles | 0 | 0 | 0 | 1 |
| slant_flat / off_fumbles_lost | 0 | 0 | 0 | 1 |
| slant_flat / turnover | 5 | 1 | 1 | 3 |
| curls / clean | 245 | 250 | 250 | 250 |
| curls / mean_yards | 7.956 | -0.101 | 0.384 | 7.686 |
| curls / off_td | 6 | 1 | 1 | 4 |
| curls / def_td | 0 | 1 | 1 | 3 |
| curls / loss | 19 | 81 | 71 | 55 |
| curls / zero | 156 | 154 | 160 | 119 |
| curls / positive | 70 | 15 | 19 | 76 |
| curls / first_down_gain | 56 | 8 | 9 | 65 |
| curls / penalty_flag | 0 | 26 | 31 | 19 |
| curls / targets | 238 | 154 | 163 | 180 |
| curls / catches | 87 | 15 | 17 | 75 |
| curls / sacks | 0 | 79 | 68 | 49 |
| curls / off_fumbles | 0 | 1 | 2 | 3 |
| curls / off_fumbles_lost | 0 | 0 | 0 | 1 |
| curls / turnover | 2 | 2 | 5 | 8 |
| four_verticals / clean | 250 | 250 | 250 | 250 |
| four_verticals / mean_yards | 13.023 | 13.624 | 13.813 | 13.918 |
| four_verticals / off_td | 12 | 4 | 2 | 1 |
| four_verticals / def_td | 1 | 3 | 1 | 1 |
| four_verticals / loss | 2 | 8 | 7 | 5 |
| four_verticals / zero | 170 | 111 | 115 | 88 |
| four_verticals / positive | 78 | 131 | 128 | 157 |
| four_verticals / first_down_gain | 56 | 64 | 67 | 0 |
| four_verticals / penalty_flag | 16 | 124 | 125 | 250 |
| four_verticals / targets | 250 | 250 | 250 | 250 |
| four_verticals / catches | 74 | 132 | 127 | 156 |
| four_verticals / sacks | 0 | 0 | 0 | 0 |
| four_verticals / off_fumbles | 1 | 2 | 2 | 5 |
| four_verticals / off_fumbles_lost | 1 | 2 | 2 | 5 |
| four_verticals / turnover | 7 | 9 | 10 | 10 |

### Player role shares

Each row uses its own event-type denominator, not total plays or targets. Catch events are actual successful acquisition events; carry attribution uses handoff or observed QB crossing, with run carrier fallback; no post-catch rushing credits. Official drops are unavailable; failed receiver catch contests are inferred from a catch_contest event without same-tick successful catch by the same player, including contested failures; failed_contest_incomplete restricts to incompletion without catch, interception or flagged event. Multiple opportunities can occur in a play. Fumble row includes either side; offensive fumbles/lost separately in overall table. Turnover plays use final possession; interception event totals and lost-fumble totals need not sum to unique turnover plays (D 15+7 vs 21). The turnover attribution is a per-play first-witness diagnostic, not an audited LP stat reducer. First-down gain means final spot advances at least six yards, offensive possession retained, no TD and no event matching the penalty/interference/flag filter. Yardage/loss use signed final spot relative to original LOS, including turnover returns, not official credited offense yards. No official penalty acceptance/reduction is executed.

| Metric | 2e8b5a5c | 0fb22006 | 80f0f545 | 992b2ace |
| --- | ---: | ---: | ---: | ---: |
| carry | RB 250 (100.0%) | RB 250 (100.0%) | RB 250 (100.0%) | RB 250 (100.0%) |
| target | RB 113 (15.3%); TE 125 (16.9%); WR2 375 (50.8%); WR3 125 (16.9%) | TE 125 (19.1%); WR2 377 (57.6%); WR3 152 (23.2%) | RB 1 (0.2%); TE 125 (18.9%); WR2 379 (57.2%); WR3 158 (23.8%) | RB 31 (4.6%); TE 250 (36.8%); WR2 31 (4.6%); WR3 368 (54.1%) |
| catch | RB 52 (26.1%); TE 60 (30.2%); WR2 73 (36.7%); WR3 14 (7.0%) | TE 60 (30.3%); WR2 62 (31.3%); WR3 76 (38.4%) | TE 55 (27.8%); WR2 66 (33.3%); WR3 77 (38.9%) | RB 6 (1.7%); TE 156 (43.7%); WR2 22 (6.2%); WR3 173 (48.5%) |
| failed_contest | RB 16 (43.2%); TE 16 (43.2%); WR2 4 (10.8%); WR3 1 (2.7%) | TE 17 (34.0%); WR2 15 (30.0%); WR3 18 (36.0%) | TE 17 (36.2%); WR2 13 (27.7%); WR3 17 (36.2%) | RB 1 (1.4%); TE 38 (54.3%); WR2 2 (2.9%); WR3 29 (41.4%) |
| failed_contest_incomplete | RB 16 (51.6%); TE 12 (38.7%); WR2 2 (6.5%); WR3 1 (3.2%) | WR2 14 (51.9%); WR3 13 (48.1%) | WR2 11 (45.8%); WR3 13 (54.2%) | RB 1 (3.6%); WR2 1 (3.6%); WR3 26 (92.9%) |
| fumble | TE 1 (100.0%) | QB 1 (33.3%); TE 1 (33.3%); WR3 1 (33.3%) | QB 2 (50.0%); TE 1 (25.0%); WR3 1 (25.0%) | QB 2 (20.0%); TE 5 (50.0%); WR3 2 (20.0%); SS 1 (10.0%) |
| fumble_lost | TE 1 (100.0%) | TE 1 (50.0%); WR3 1 (50.0%) | TE 1 (50.0%); WR3 1 (50.0%) | TE 5 (71.4%); WR3 2 (28.6%) |
| turnover_committed | QB 13 (92.9%); TE 1 (7.1%) | QB 10 (83.3%); TE 1 (8.3%); WR3 1 (8.3%) | QB 14 (87.5%); TE 1 (6.3%); WR3 1 (6.3%) | QB 14 (66.7%); TE 5 (23.8%); WR3 2 (9.5%) |
| interception | REDGE 1 (7.7%); MLB 1 (7.7%); NB 1 (7.7%); RCB 5 (38.5%); SS 4 (30.8%); FS 1 (7.7%) | NB 2 (20.0%); RCB 1 (10.0%); SS 7 (70.0%) | NB 4 (28.6%); RCB 2 (14.3%); SS 8 (57.1%) | LEDGE 1 (6.7%); RDT 1 (6.7%); REDGE 1 (6.7%); NB 2 (13.3%); RCB 2 (13.3%); SS 8 (53.3%) |
| fumble_forced | WLB 1 (100.0%) | RDT 1 (33.3%); FS 2 (66.7%) | LEDGE 1 (25.0%); RDT 1 (25.0%); FS 2 (50.0%) | RB 1 (10.0%); LEDGE 1 (10.0%); RDT 1 (10.0%); NB 1 (10.0%); FS 6 (60.0%) |
| fumble_recovered | FS 1 (100.0%) | QB 1 (33.3%); FS 2 (66.7%) | QB 2 (50.0%); NB 1 (25.0%); FS 1 (25.0%) | QB 2 (20.0%); RB 1 (10.0%); NB 1 (10.0%); SS 3 (30.0%); FS 3 (30.0%) |
| turnover_recovered | REDGE 1 (7.1%); MLB 1 (7.1%); NB 1 (7.1%); RCB 5 (35.7%); SS 4 (28.6%); FS 2 (14.3%) | NB 2 (16.7%); RCB 1 (8.3%); SS 7 (58.3%); FS 2 (16.7%) | NB 5 (31.3%); RCB 2 (12.5%); SS 8 (50.0%); FS 1 (6.3%) | LEDGE 1 (4.8%); RDT 1 (4.8%); REDGE 1 (4.8%); NB 3 (14.3%); RCB 2 (9.5%); SS 10 (47.6%); FS 3 (14.3%) |
| td | TE 7 (25.9%); WR2 14 (51.9%); WR3 5 (18.5%); SS 1 (3.7%) | RB 50 (75.8%); TE 1 (1.5%); WR2 7 (10.6%); WR3 3 (4.5%); NB 2 (3.0%); SS 3 (4.5%) | RB 4 (19.0%); TE 2 (9.5%); WR2 12 (57.1%); NB 2 (9.5%); SS 1 (4.8%) | RB 4 (25.0%); TE 1 (6.3%); WR2 2 (12.5%); WR3 4 (25.0%); NB 1 (6.3%); RCB 1 (6.3%); SS 3 (18.8%) |

### Implications and unresolved gates

- A: 190/250 designed runs have negative final gain, only 4 non-TD unflagged first-down gains, no rushing TDs, zero sacks across all calls, and five invalid curls records. Do not equate its low yardage/fast runtime with realism.
- B: all 250 runs positive, 50 rushing TDs, mean 19.923 yd. C and D: all 250 runs positive, 4 rushing TDs, identical 5.942-yd mean. Contact repair strongly reduces explosive runs but **does not restore negative-yardage rushing counterplay** on these fixtures.
- D: 357 catches vs A 199, but TE+WR3 receive 618/680 targets and record 329/357 catches; WR1 receives zero targets in every arm. This may reflect the frozen route/read assignments as well as selection; vary assignments/ratings and grade actual local decisions before claiming diverse selection. No QB carries witnessed in this panel.
- D: 250/250 four-verticals flagged by the penalty-event filter, vs A 16, B 124, C 125. Thus zero unflagged non-TD first-down gains for D on that concept; raw gains/catches/TDs may be erased or changed by adjudication. Inspect the actual emitted event and restriction/contact geometry; do not equate the filter with accepted penalties. This is a major candidate blocker, alongside role concentration and all-positive designed runs.
- A vs D mean execution latency 6.414 vs 11.022 ms in this run (single sequential timing pass, not previous repeated timing study). No matched full-game scores, player box-score reconciliation, Brier comparison or production repin. Preserve all four references; no engine acceptance yet.


## External NFL statistical reference (2026-12-01)

Contextual checks for the expanded synthetic panel, not a matched actual-play comparison or a calibration target. Sources use completed seasons and clearly separate concepts/routes and aggregate rates.

### Rushing vs. real football

![Inside-zone rushing yards per carry: NFL 3.90, ordinary 0.39, exact 19.92, contact repair 5.94, main 5.94](../diagrams/gameplay-nfl-rushing.svg)

Contact repair and main are closest on average, but neither produces a stopped run in the 250-call panel. Ordinary is too easily stopped; exact is excessively explosive. The NFL figure is concept-specific, not a gameplay quota.

### Passing vs. real football

![Passing completion rate: NFL 65.3%, ordinary 26.7%, exact 29.5%, contact repair 29.0%, main 50.9%](../diagrams/gameplay-nfl-completion.svg)

Main is closest to broad NFL completion and sack benchmarks. A mixed synthetic concept panel is not the same as NFL playcalling or accepted-play statistics.

### Player usage vs. real football

![Positional target shares: NFL 59.6% WR, 22.8% TE, 17.6% RB; ordinary 67.8% WR, 16.9% TE, 15.3% RB; exact 80.9% WR, 19.1% TE, 0% RB; contact 81.0% WR, 18.9% TE, 0.2% RB; main 58.7% WR, 36.8% TE, 4.6% RB](../diagrams/gameplay-nfl-target-share.svg)

Ordinary has the more plausible overall positional allocation; main shifts targets toward TE and away from RB. The fixed play diagrams may contribute to the difference.

### Exact reference values

| Metric | Real reference | A ordinary | B exact | C contact | D main |
|---|---:|---:|---:|---:|---:|
| Inside-zone yards/carry | 3.90 (PFF 2020–22) | 0.39 | 19.92 | 5.94 | 5.94 |
| Inside-zone stopped at/below LOS | ~15% (recent NFL first-and-10 handoffs; different situation) | 76.0% | 0% | 0% | 0% |
| Catch events / (targeted throws + throwaways) | 65.3% official completions (2024, all concepts) | 26.7% | 29.5% | 29.0% | 50.9% |
| Sack plays / valid called passes | 6.9% official sack rate (2024) | 0/745 | 79/750 (10.5%) | 68/750 (9.1%) | 49/750 (6.5%) |
| Interception events / recorded throws | 2.2% official interception rate (2024) | 1.7% | 1.5% | 2.1% | 2.1% |
| WR targets / all targeted throws | 59.6% (2024) | 67.8% | 80.9% | 81.0% | 58.7% |
| TE target share | 22.8% | 16.9% | 19.1% | 18.9% | 36.8% |
| RB target share | 17.6% | 15.3% | 0% | 0.2% | 4.6% |

Sources: [PFF inside-zone concept charting](https://www.pff.com/news/fantasy-football-finding-an-edge-in-offensive-run-concepts-2023); [NFL stuffed-run analysis](https://www.edgehalla.com/nfl/data-stories/nfl-stuffed-runs-history); [PFR league passing](https://www.pro-football-reference.com/years/NFL/passing.htm); [2024 position target distribution](https://fantasyteamadvice.com/nfl/players/12040/dallas-goedert/target-distribution/2024); [PFF 2021–25 route analysis](https://www.pff.com/news/nfl-route-analysis-the-most-and-least-effective-routes-over-the-last-five-years); [PFR 2024 penalties](https://www.pro-football-reference.com/years/2024/penalties.htm).

The 2024 NFL recorded 306 defensive pass interference penalties across all regular-season games. This is not directly comparable to the broad engine event-name filter, especially D's 250/250 flagged four-verticals calls; verify actual event classification and accepted/declined/nullified play adjudication. PFF go-route target completion rate 29.4%, mean completed go-route gain 33.9 yards; engine four-verticals is a multi-route concept, not necessarily a go-route target. Do not treat either as a direct target. PFF charted drops vary by route; failed catch contests are not official drops.

Interpretation: C/D are closest on inside-zone mean but fail to exhibit any stopped runs; D is closest on broad completion and sack reference rates, and WR share, but substitutes TE targets for RB targets and concentrates within WR3. A has much more plausible RB/TE allocation in this broad comparison, but severe run and passing problems. D is a useful development candidate, not a certified realism winner. Raw engine yards, TDs, first downs, fumbles and turnovers must be reduced with legal rules and compared on common situations before a numerical realism ranking. Existing fixed synthetic fixtures start at second-and-six, near midfield, singleback 11/nickel; a real benchmark should stratify by down, distance, field position, personnel/front/coverage where available, actual charted concept, and rating/assignment variation. Use nflverse historical play-by-play plus concept charting where available; no inference of exact route concepts from PBP text. Use no-play/accepted penalty and turnover-return accounting consistently. Keep this diagnostic separate from held-out winner/prop forecast grading and Madden-style gameplay quality. No engine pins changed.
