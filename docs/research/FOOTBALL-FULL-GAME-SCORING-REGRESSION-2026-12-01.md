# Full-game scoring regression — isolation protocol

**Active default:** ordinary `2e8b5a5c`. Main's executable tree restored at `729c6f92`. Do not treat a legal, reconciled game as statistically acceptable. No other engine is eligible for the configuration registry.

## Known full-game witnesses

| Engine | LV–CLE seed 300025 | Status |
|---|---|---|
| [Ordinary](https://github.com/micahp/gridiron-physics/tree/archive/ordinary-2e8b5a5c) | LV 0 – CLE 11 (reported) | Active control, not proof of complete realism |
| [Exact](https://github.com/micahp/gridiron-physics/tree/archive/exact-0fb22006) | LV 7 – CLE 28 (reported; earlier archive has same H–A score) | Rejected for normal use: TEN–JAX 365–83, 355–85, 338–53 |
| [Contact](https://github.com/micahp/gridiron-physics/tree/archive/contact-80f0f545) | Not measured on the matched witness | Unqualified |
| [Rejected main](https://github.com/micahp/gridiron-physics/tree/archive/rejected-main-2026-12-01) | LV 97 – CLE 6 (reported) | Rejected |

Source for exact extremes: [LP execution-route report](https://github.com/micahp/legendarypicks/blob/ad09f52edd6325a96babcd06d027344b61f06933/docs/research/V1-COMPLETE-EXECUTION-ROUTE-EVALUATION-2026-11-30.md). TEN–JAX original seeds 300081, 300086, 300095. The 97-point trace remains on the run host; no attribution to a mechanism has been verified. Preserve that JSON and its input hashes, the other score records, local repin commit, and prior failing compatibility fixtures.

## Narrowest useful commit sequence

The ordinary branch diverges from the research lineage at `1cb375c6`; 2e8 is two commits ahead on its side, 0fb is 116 ahead on the research side. Do not run a linear bisect treating 2e8 as an ancestor. Between contact and rejected main the diff contains only passing changes plus special-teams instrumentation.

| Order | Checkpoint | Change |
|---|---|---|
| 1 | 80f0f545 | Contact-repaired baseline, ordinal read and 75% flight lead |
| 2 | ae6c8d40 | Observed readiness and utility-prioritized receiver selection |
| 3 | 86a4b220 | Full flight-time lead for explicit ordinary reads |
| 4 | 2e4a8aca | Special-teams decision audit calls (intended instrumentation only; verify output parity) |
| 5 | 992b2ace | Consolidated engine; subsequent 8e5e02b8 is documentation-only relative to this engine |

Source: [actual comparison](https://github.com/micahp/gridiron-physics/compare/80f0f545...992b2ace). If the contact arm already exhibits the failure, move backward into 0fb…80f, including 88a635dd (QB/gaze), d9c3bc5f (World projection/direct snap), 084296c5 (mesh/pursuit), 0548debf (tackle recovery), and 3ca4b769 (shared run contact). If 0fb is already bad, investigate from shared ancestor 1cb375c6 through earlier research changes, including 232ce548 (special teams/contact), 15982a46, 639b3ffd, 64ec2972 (kick rules), and the spatial-sensor migration. These are source-based candidates, not established culprits. No new generic engine architecture.

## Run and diagnose

1. On the existing simulation host, inspect the saved original LV–CLE traces with `scripts/nfl_sequence/inspect_score_regression.py` from LP. Attribute every point to offensive TD/defensive TD/kick return/FG/safety/try, then inspect score-producing plays, possession starts, turnovers, drive counts, snap counts and legal game-clock debit. Compare pregame ratings and slot assignments; look for first divergent score-producing decision, not only final score. Preserve input and output hashes and all attempts.
2. Reproduce ordinary and rejected main with the same immutable snapshot, named players/ratings, participation field/snap counts, playbook, coaching policy, random-stream mode, database, LP runtime and ordinary placement mode. Use clean isolated research LP/engine checkouts with an explicit recorded candidate SHA; the bridge deliberately rejects arbitrary engines. Do not disable validation or change the active pin. Exact placement is a separate labeled factor, not a substitute for the same-mode comparison. Keep exact historical runs for the three TEN–JAX seeds as known rejection controls.
3. Run contact first, then ae6c8d40, 86a4b220 and 2e4a8aca only if they narrow the source. Same seed alone does not prove same play calls after trajectories diverge. Replay the first affected actual call(s) through each checkpoint with identical inputs, including the earlier failing special-team/run recovery tests, and compare event facts and RNG consumption. Test both sides, mirrored roles, and opposite rating advantages. If the result is nonmonotonic, do not use binary search as proof; use one-change matched ablation.
4. For any repair, re-run the original extreme witnesses, prior failed compatibility tests, and matched full games on representative strong/weak offensive and defensive teams. Judge score tails, total/margin errors, possessions, snap count, scoring decomposition, player/team stat reconciliation and rating differentiation separately from winner Brier and prop Brier. Use cutoff-safe references and preserve all rejected outcomes. A lucky plausible result is not qualification.

The score-quality gate in LP is an investigation/release stop, not a model adjustment. It must not clip points, force expected teams to win, reroll seeds or report only the surviving favorable games. No promotion until the full-game evidence and prior compatibility tests pass. Configuration research archive: [5622ce76](https://github.com/micahp/gridiron-physics/tree/archive/gameplay-config-v1-unqualified). The profile feature is not merged and must not be used as a baseline.
