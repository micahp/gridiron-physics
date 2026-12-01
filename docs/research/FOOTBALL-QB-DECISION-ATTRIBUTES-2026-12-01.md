# QB decision attributes — research V1 (2026-12-01)

**Not a promoted engine.** Base ae6c8d40; ordinary 2e8b5a5c remains active. Direct identity assignment (GSIS); physical ratings remain the physical input. No conversion from AWR or overall rating. Scope: ordinary assigned pass with called progression; named registry is opt-in through GRIDIRON_QB_ATTRIBUTES=qb-attributes-v1 for CLI/server. Missing QB is refused. No RPO/unified/exact placement admission; running and special teams are unchanged.

| Profile | Implemented behavior |
|---|---|
| reactive | Current-observation window; utility order |
| progression | Current-observation window; prefer called priority among viable options |
| coverage_aware | Include predicted defender arrival and static lane; called priority |
| anticipatory | Nominal physical flight, observed moving defender reach; full flight lead; utility order |
| field_general | Anticipatory plus adaptive gaze selection; not yet demonstrated real defensive manipulation |

All five include the receiver's nearest defender in lane assessment. Forecasts use delivered observations, uncertainty and the existing ball solver, not actual future positions. The scalar hazard is a decision heuristic, NOT a fitted interception probability. No catch/tackle probability, return pursuit, run mechanics or kick change. The QB uses neutral cognitive cadence rather than AWR in the selected experiment; accuracy, movement and contact ratings retain their pre-existing implementation. Arm strength / throwing on the run are not newly implemented here; existing schema has THA but no THP rating and launch speed is not independently constrained by THP.

## First named assignments (provisional hypotheses; not calibrated or approved)

- Fernando Mendoza, 00-0041562: anticipatory. Draft scouting highlights leverage recognition, timing and anticipation, not proof of NFL elite processing. [PFF draft guide](https://www.pff.com/news/draft-pff-2026-nfl-draft-guide-fernando-mendoza-indiana); [ID crosswalk](https://football.nathanite.com/player/14984).
- Deshaun Watson, 00-0033537: progression. 2026 pre-Week-12 analysis emphasizes timing/rhythm and inconsistency outside structure. [Browns Film Breakdown](https://www.brownsfilmbreakdown.com/p/the-opening-drive-922-the-blueprint); [ID crosswalk](https://bigballsdata.com/nfl/cleveland-browns).

No other QB assigned yet. Review the frozen roster and cutoff-safe film evidence before filling the registry; do not substitute a team default, infer from numeric ratings, or choose assignments to improve a known game's score. The mappings are hypotheses, not five-level official NFL grades.

## Sources and test protocol

[USA Football basic reads](https://blogs.usafootball.com/blog/7291/basic-knowledge-about-reads/), [coverage identification](https://blogs.usafootball.com/blog/697/follow-this-formula-to-identify-pass-coverages), [read families](https://xandolabs.com/the-lab/position-groups/quarterback/pass-game-mechanics-quarterback/using-read-families-to-train-qb-progressions/).

Test direct geometry, genuinely open flat, crossing/closing defenders, mirrored live calls, actual decision-to-release witnesses, server and CLI identity admission, unknown IDs and ordinary run parity. Synthetic tests cannot certify the LV-CLE scoring regression. On the host replay the ten original calls and matched clean/non-intercepted calls with identical inputs; run all profiles in the same full-game seed before any production admission. Separate the return investigation: interception distance to goal, actual return gain, available pursuit/tackle opportunity, reaction and tackle success; do not impose a pick-six quota. Keep the 77 remaining LV points investigation open. Validate all original TEN-JAX extreme seeds and compatibility before admission.

## Executed first gate

[CI 46757096414](https://github.com/micahp/gridiron-physics/actions/runs/46757096414) passed. Six arms of 16 mirrored synthetic slant-flat calls: all 96 completed/reconciled, each threw 16 passes. Catches control/reactive/progression/coverage-aware/anticipatory/field-general: 3/3/0/0/11/11; interceptions zero in every arm; touchdowns zero. The two called-priority arms produced no catches, a serious warning, not an accepted solution. The anticipatory and field-general arms are indistinguishable in this panel. CLI and persistent-server transport matched, unknown identities rejected, running-call parity verified. No original LV–CLE replay or full game performed. Do not tune the registry to manufacture plausible scores.
