# Tackle failure → achievable pursuit and contact

**Turning point:** 2026-12-20 · **Recorded retrospectively:** 2026-12-21 · **Status:** observed command/motion mismatch; root mechanism hypothesis, not a validated repair.

[All turning points](README.md) · [Earlier pursuit and obstruction](2026-12-11-03-pursuit-to-cross-role-obstruction.md) · [Target choice and navigation](2026-12-11-08-target-choice-to-navigation.md)

**Before:** The IND–TEN forecast regressed after defensive changes. Orbiting around runners raised the possibility of a tackle trigger or perception defect; fewer orbit episodes appeared to be a plausible improvement.

**After:** Distinguish the defender's opportunity to pursue, perceived target, intended interception, physically attainable approach, legal contact and tackle resolution. A near defender is not necessarily in reach. A smaller orbit count can mean worse pursuit.

## What changed our understanding

The matched 160-snap panel at dev `dcc4112c7363251fd9f1c338c33ed1e3c4f780a6` and candidate `9817c3c031b56fc391400e0b86b567583c47d792` found matching contact events for all 267 sampled eligible in-reach defender-ticks. Pitch and Power O witnesses show actual separation increasing while the desired velocity requests closure. Four verticals reproduces an outside-reach orbit even with advancing body observations; the Power O witness also receives fresh body positions despite old possession-confirmation time.

Power O episodes increased from 3 to 18; total episodes decreased from 33 to 31 across the panel. Removing future intercept lead on 80 candidate calls reduced episodes from 31 to 20 but eligible in-reach ticks fell from 131 to 34 and touchdowns increased from 8 to 51. That ablation falsifies fewer orbits as sufficient evidence of better pursuit. See [the original report and source-indexed witnesses](../DEFENDER-ORBIT-2026-12-20.md).

## Decision and consequence

Keep the current runtime; reject the direct-chase intervention and do not enlarge reach, bypass ratings or introduce outcome calibration. Preserve the distinct prior obstruction finding: a physically feasible turn can still be blocked by another player. Apply the [mechanism-first evaluation protocol](../FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md#mechanism-first-situation-conditioned-evaluation--2026-12-20) and the report's conditional follow-up before any repair. Stop if the physical approach hypothesis fails its controlled contrast; do not launch more full slates or repin LP on this evidence. No measured elapsed cost available.

## Reusable lesson

Grade the controllable interaction at each stage, not the aggregate output. The same contact failure can originate in assignment, perception, path obstruction, locomotion or tackle resolution; retain valid counterplay and athletic/coaching differentiation. A proxy that improves while the underlying capability regresses is not an acceptance metric.

The subsequent [competitive differentiation decision](2026-12-21-qb-tendencies-to-competitive-differentiation.md) reinforces the need to preserve individual skill, coaching and tactical tradeoffs.

## Evidence limits

The sample is fixture-based, on pinned revisions, not IND–TEN; orbit episodes are a diagnostic heuristic, not independent failures or NFL frequencies. The sampled contact match is not complete tackle-resolution validation. Neither first divergence for the forecast nor causality of a particular steering parameter is established. No held-out or rating-isolated validation, full-game bridge verification, or new runtime repair was performed.

## Follow-up: football outcome is the evaluation — 2026-12-21

The later [scoped pursuit candidate](../DEFENDER-CLOSE-APPROACH-2026-12-21.md#football-impact-review--2026-12-21) reduced orbiting but its affected split-run sample also changed gains (25.40 → 21.44 yd), touchdowns (4 → 1), block interactions, contact player and timing; Power O regressed, and unified/passing remained unchanged. The owner corrected the handoff: report the football effects first, not the proxy. Keep the original evidence above distinct from this non-admitted repair. The [active system-impact protocol](../FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md#football-system-impact-and-comparable-games--owner-direction-2026-12-21) requires downstream context and actual comparable game references such as Madden, without making an emulator run a prerequisite or tuning to outcomes.

## Sources and related work

- [Original investigation commit](https://github.com/micahp/gridiron-physics/commit/1d9cdbd5b2d454ee66cbb7197f1bee80801a19d2)
- [Defender orbit report](../DEFENDER-ORBIT-2026-12-20.md)
- [Whole-play defect discovery](2026-12-11-04-role-audits-to-whole-play.md)
- [Metric validity and full-game regression](2026-12-01-component-passes-to-full-game-quarantine.md)
