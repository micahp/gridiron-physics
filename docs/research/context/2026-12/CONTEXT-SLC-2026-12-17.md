# 2026-12-17 — Full-game configuration discovery and legality repair

Historical handoff based on published commits, source and PR evidence, recorded Dec 17 Central time. Not a new acceptance decision or forecast qualification.

![Full-game integration before and after](../diagrams/dec17-full-game-integration.svg)

## Actual state
Main gameplay checkpoint [c7c2005](https://github.com/micahp/gridiron-physics/commit/c7c2005); dev gameplay checkpoint [9147691](https://github.com/micahp/gridiron-physics/commit/9147691), verified merge of [PR #47](https://github.com/micahp/gridiron-physics/pull/47) with head 9db0882. No main promotion or LP repin. Research evidence [b8115fd](https://github.com/micahp/gridiron-physics/commit/b8115fd) is on research/universal-witness-infra-2026-12-16, not merged in dev; branch diverges from main and should not be blindly merged.

## Turning point: the full game was exercising the old path
The saved [Week 14 launcher](https://github.com/micahp/gridiron-physics/blob/b8115fd/docs/evidence/week14-engine-compare-2026-12-16/launcher/runner.py) explicitly disables exact placement and all policies and replaces the engine pin. A historical engine gets a coordinate workaround. Every sampled scrimmage call uses singleback 11, slant-flat or inside zone, nickel over / Cover 1. LP canonical launcher does not forward expanded flags. The December 15 expanded integration was already in LP; do not rebuild it.

The separate native 1,000-call benchmark can produce sacks on the current engine; full games on fixed slant-flat produce none. Timing remains short on three of four expanded pass selections; four verticals is the longer-release selection. Earlier claims that the QB release code alone explains no sacks were superseded by call/configuration evidence, not proof QB timing is optimal.

[Saved panel statistics](https://github.com/micahp/gridiron-physics/blob/b8115fd/docs/evidence/full-game-integration-2026-12-17/football-stats-panel.json), [manifest](https://github.com/micahp/gridiron-physics/blob/b8115fd/docs/evidence/full-game-integration-2026-12-17/policy-panel/MANIFEST.md): Week 12, 5 matchups × 2 seeds per arm, clean LP 3ac0f638 and engine c7c2005 for unified arms, baseline saved legacy games. LP unified gate unchanged.

| Metric | Legacy split | Unified fixed | + pass | + pass/run |
|---|---:|---:|---:|---:|
| Completed | 10/10 | 10/10 | 6/10 | 9/10 |
| Points/team | 58.6 | 49.8 | 38.8 | 45.0 |
| Drives/team | 20.0 | 21.2 | 18.6 | 17.3 |
| 20+ yd runs | 19.4% | 2.9% | 3.4% | 2.9% |
| Negative runs | 1.3% | 10.6% | 14.0% | 17.5% |
| Zero runs | 38.4% | 10.8% | 12.7% | 7.9% |
| Sack rate | 0% | 0% | 3.6% | 6.4% |
| Median YAC | 17 | 12 | 3 | 3 |

Unified/exact placement improves the run distribution before run expansion; those two changes covary, and failing games are excluded in expanded arms. No calibrated team play selection: four pass selections (slant_flat, flat_first variant, curls, four_verticals); four runs (inside_zone, power_o, jet_sweep, pitch). Other formations/fronts, Cover 3, advanced concepts/screens/play action/RPO not exercised in this panel.

## Legality repairs and bounded rerun
Original 5 stopped games: 4 out-of-field interference spots on four verticals near goal line; 1 strip-sack recovery with missing sacker. Intermediate 485f270 repaired these; 8c36c72 capped receiver targets but allowed <6 yards overrun. Final PR #47 has four commits:
- a51954d: suppress DPI at out-of-bounds receiver centers on exact-placement path.
- 3dc5b00: serialize sacker from actual sack even if fumble/tackle is terminal. The serializer is shared; not literally confined to the exact-placement path.
- bfd48e7: cap called route waypoints, QB route model and gaze destination one yard inside end line.
- 9db0882: cap defensive man pursuit and zone landmarks at same boundary.

[Final test](https://github.com/micahp/gridiron-physics/blob/9147691/test/unified-full-game-legality.mjs) preserves five stored calls; pre-throw depth assertions <3 yd for receivers/defenders, not a strict in-bounds requirement. PR reports actual witness overruns 16–23→≤1.5 yd offense and 11.8→≤2.3 yd defense. Not equivalent to new braking physics or complete eligibility/catch rules. Test excludes post-release pursuit.
 
| Arm | c7c2005 complete | 485f270 complete | 9db0882 complete | Historical score-threshold flags |
|---|---:|---:|---:|---:|
| Expanded pass | 6/10 | 10/10 | 10/10 | 3/10 |
| Expanded pass + run | 9/10 | 10/10 | 10/10 | 5/10 |

Final panel: 20/20 complete, zero legality errors; the then-used LP score gate flagged 8 games and passed 12. The owner subsequently clarified that the score-magnitude gate was never authorized. Sack rates 4.3% and 5.5% per dropback. Results published in PR body, raw post-fix records remain on remote host /root/runs/gridiron-benchmark/runs/bench-2026-12-16/policy-panel-lp-fix9db0882. PR reports full npm test and 15 CI checks; [Execution modes run](https://github.com/micahp/gridiron-physics/actions/runs/50120125380) independently inspected, successful jobs include autonomous, playable, Film Room, shared and browser suites. No independent execution or visual witness capture in this reconstruction.

## Next discriminating work
Use canonical LP admission and reviewed policy flags, not patched bypass. Prioritize extreme movement and interaction defects across all positions and phases. Clock and fourth-down statistics are descriptive investigation leads, not scoring acceptance targets. Connect actual team playbook/personnel/defensive choices using existing admission. Verify boundary eligibility including post-release facts, deterministic split/unified controls and visual route behavior; only reopen QB release mechanics on scoped residual evidence. Preserve historical scoring evidence and separate gameplay completeness from forecasting. [LP companion](https://github.com/micahp/legendarypicks/blob/dev/docs/archive/context/2026-12/CONTEXT-SLC-2026-12-17.md).

## Owner correction — movement first, scoring is descriptive (December 17)

The owner explicitly stated that they never authorized a score-magnitude acceptance check. The current objective is coherent player movement and interactions across offense, defense and special teams: behavior need not be perfectly lifelike, but must not be extremely unrealistic. Only after that foundation is demonstrated should the team investigate what average score is appropriate for a football video game; NFL scoring is a reference, not a mandatory video-game target.

Retain the 20/20 completed / zero legality errors and historical eight score-threshold flags as separate facts. Do not call those eight games gameplay failures merely because of points, margins or totals; do not filter or reroll legal completed games to improve the distribution. Neither the panel nor passing tests establish all-player motion quality. Keep legal score accounting, game-state, causal/physical invariants, identity, provenance and deterministic replay checks distinct and intact.

Source audit: LP [score_quality.py](https://github.com/micahp/legendarypicks/blob/31e0292/scripts/nfl_sequence/models/v1_complete/scripts/nfl_sequence/score_quality.py#L16-L121) hard-codes team points >=80, margin >=70, combined total >=120 and team-history tails; [simulate_autonomous_gridiron.py](https://github.com/micahp/legendarypicks/blob/31e0292/scripts/nfl_sequence/models/v1_complete/scripts/nfl_sequence/simulate_autonomous_gridiron.py#L91-L103) conditions acceptance on this report; [batch loop](https://github.com/micahp/legendarypicks/blob/31e0292/scripts/nfl_sequence/models/v1_complete/scripts/nfl_sequence/simulate_autonomous_gridiron.py#L266-L282) aborts on a score-quality error. This is an actual conflicting runtime mechanism, not just reporting terminology. Older scoring-quarantine instructions in Gridiron AGENTS.md and the December 1 protocol conflict with this correction; do not interpret them as proof of owner approval. Runtime and active rules remain unchanged by this documentation correction. A follow-up should explicitly reconcile the rules and make magnitude diagnostics advisory while retaining score-integrity validation, verifying all callers and full-game paths. No gameplay tuning, production repin or forecast qualification authorized.

Prioritize native all-position witnesses across offense (including non-ball-carriers), defense and special teams, and integrated legal plays. Review locomotion, role actions, collision/contact, possession and transitions, and extreme movement defects using synchronized traces and observable replay. Existing tests and witnesses should be reused; count unexercised roles and scenarios as unknown, not passed. Defer numerical scoring targets until the owner approves that next phase. Statistical SLC prediction/prop evaluation remains a separate research objective.
