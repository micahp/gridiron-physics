# Football engine configuration and comparison ledger — 2026-12-01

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
