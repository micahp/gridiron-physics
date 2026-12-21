# Engineering turning points

A linked record of how our understanding of Gridiron Physics changed, why we zoomed out, and what evidence led us to change direction. Unlike a context summary (state at a point in time), these records preserve specific changes of reasoning. Unlike AGENTS.md (active operating rules), this is the concrete experience behind the rules. Unlike a research report, it distills the decision and reusable lesson, then links the primary evidence.

![Selected engineering turning points](../../diagrams/engineering-turning-points.svg)

**Scope:** selected entries initially recorded December 11, 2026, with subsequent dated additions. Dates refer to the documented turning point, not the start of the work or the exact moment someone first thought of it. This is not a complete project history. Existing reports remain the evidence authority; AGENTS.md and the active roadmap govern current work. These entries do not authorize a rerun or revive superseded instructions.

## Browse the cases

| Date | Turning point | What changed |
|---|---|---|
| 2026-10-23 | [Physics → football behavior](2026-10-23-physics-to-football-behavior.md) | Football behavior became the modeling challenge; reuse adequate physics, then evaluate plays, drives and games. |
| 2026-10-24 | [Statistical improvement → practical value](2026-10-24-statistical-significance-to-materiality.md) | Complexity must produce a material benefit relative to a strong cheap baseline. |
| 2026-10-25 | [Reconstruction → autonomous football](2026-10-25-replay-to-autonomous-football.md) | A genuinely autonomous snap must determine the outcome through player decisions and interactions. |
| 2026-11-28 | [Delayed coordinates → causal local cognition](2026-11-28-delayed-coordinates-to-local-cognition.md) | The timing and identity of the responsibility itself must come from legitimate information too. |
| 2026-11-29 | [NFL replication → coherent football game](2026-11-29-nfl-replica-to-football-game.md) | The product is a playable Madden-style game; NFL references guide it but do not define every acceptance target. |
| 2026-12-01 | [Component progress → full-game regression](2026-12-01-component-passes-to-full-game-quarantine.md) | A legal reconciled game can still be unacceptable; actual game behavior governs admission. |
| 2026-12-11 | [QB optimization → all-22 priorities](2026-12-11-01-qb-optimization-to-system-priority.md) | Keep the demonstrated QB improvement and stop treating every open research question as an implementation task. |
| 2026-12-11 | [Historical spot error → metric validity](2026-12-11-02-ball-spot-metric-to-rule-correctness.md) | Historical endpoint fidelity is different from prospective officiating and autonomous player behavior. |
| 2026-12-11 | [Defender pursuit → cross-role navigation](2026-12-11-03-pursuit-to-cross-role-obstruction.md) | The worse recovery with fresher information is explained by a changed path meeting another player, not by turn quality alone. |
| 2026-12-11 | [Role investigations → whole-play defect discovery](2026-12-11-04-role-audits-to-whole-play.md) | Capture a whole play once and evaluate individuals, interactions and engine integrity together, then investigate causal anomalies. |
| 2026-12-11 | [Support-role bug → possession transition](2026-12-11-05-support-role-to-possession-transition.md) | The post-catch line regression comes mostly from players who never learn of the catch, not from the support role the labels named. |
| 2026-12-11 | [Ball tracking → play understanding](2026-12-11-06-ball-tracking-to-play-understanding.md) | What a player saw about the play must outlive his current ball track; the recognizer used one state for both. |
| 2026-12-11 | [Frozen control → configuration comparison](2026-12-11-07-frozen-control-to-configuration.md) | The "frozen" v0 function shares current engine code; only the cedea53 tree reproduces the cedea53 record. |
| 2026-12-11 | [Target choice → navigation through bodies](2026-12-11-08-target-choice-to-navigation.md) | A better target did not move the body; non-carriers have no path check, the same gap behind the NB pin and receiver release. |
| 2026-12-12 | [Research cycles → bounded release evaluation](2026-12-12-09-research-cycles-to-release-evaluation.md) | Ship the mobile game: one evaluation of every exposed play; the first blockers are in the viewer, not the engine research. |
| 2026-12-17 | [Legal route target → physical end-line control](2026-12-17-end-line-target-to-motion.md) | Legal waypoints and penalty spots do not prove physically coherent motion; constrain actual steering and keep exact placement mandatory. |
| 2026-12-18 | [Live-ball ruling → statistical attribution](2026-12-18-backward-pass-statistical-fumble.md) | A grounded or opponent-acquired backward pass is a statistical fumble without changing its legal ball status. |
| 2026-12-20 | [Tackle failure → achievable pursuit and contact](2026-12-20-pursuit-intent-to-physical-approach.md) | Less orbiting can mean less contact; distinguish interception, physical approach, obstruction and tackle resolution. |
| 2026-12-21 | [QB tendencies → competitive differentiation](2026-12-21-qb-tendencies-to-competitive-differentiation.md) | Universal capabilities must preserve meaningful differences in coaching, collective execution, ratings and personal tendencies; opponent adjustments must carry real tradeoffs. |

## Follow a thread

- **Are we solving the right problem?** [Physics to football](2026-10-23-physics-to-football-behavior.md) → [replay to autonomous](2026-10-25-replay-to-autonomous-football.md) → [game objective](2026-11-29-nfl-replica-to-football-game.md) → [QB to system](2026-12-11-01-qb-optimization-to-system-priority.md) → [whole-play audits](2026-12-11-04-role-audits-to-whole-play.md) → [release evaluation](2026-12-12-09-research-cycles-to-release-evaluation.md) → [competitive differentiation](2026-12-21-qb-tendencies-to-competitive-differentiation.md).
- **Does the metric mean what we think?** [Materiality](2026-10-24-statistical-significance-to-materiality.md) → [full-game quarantine](2026-12-01-component-passes-to-full-game-quarantine.md) → [QB responsibility](2026-12-11-01-qb-optimization-to-system-priority.md) → [ball spot](2026-12-11-02-ball-spot-metric-to-rule-correctness.md) → [frozen control](2026-12-11-07-frozen-control-to-configuration.md) → [pursuit proxy validity](2026-12-20-pursuit-intent-to-physical-approach.md).
- **Where is the true cause?** [Local cognition](2026-11-28-delayed-coordinates-to-local-cognition.md) → [pursuit and obstruction](2026-12-11-03-pursuit-to-cross-role-obstruction.md) → [whole-play audits](2026-12-11-04-role-audits-to-whole-play.md) → [possession transition](2026-12-11-05-support-role-to-possession-transition.md) → [play understanding](2026-12-11-06-ball-tracking-to-play-understanding.md) → [navigation through bodies](2026-12-11-08-target-choice-to-navigation.md) → [achievable pursuit](2026-12-20-pursuit-intent-to-physical-approach.md).

## Add a new case only when our understanding changes

A case is warranted when evidence invalidates an assumption, the problem moves to a different subsystem or abstraction, the metric is exposed as misleading, a simpler alternative wins, or the owner changes the project objective. Not for each commit, routine bug fix, daily summary or speculative idea. Use YYYY-MM-DD[-NN]-descriptive-name.md and [the template](TEMPLATE.md). Record contemporaneous evidence and exact revision, date of event and recording, before/after, trigger, decision (including stopped/deferred work), reusable lesson, limits and related cases. Time/cost only if measured; don't infer effort from commit counts. Corrections are dated and linked; preserve the original conclusion and evidence. If the original date is uncertain, mark it as retrospective rather than inventing a date. Update this index and the visual timeline for substantial new entries. Keep each entry concise; link detailed existing records rather than copying them. Context summaries should link relevant new cases, not duplicate them.
