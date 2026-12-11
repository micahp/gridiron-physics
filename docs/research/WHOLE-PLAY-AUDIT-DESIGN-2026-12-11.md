# Whole-play audit — all-22, interactions and engine integrity

**Design:** 2026-12-11, candidate `fd7a8698`. Proposed analysis workflow, not runtime qualification or authorization to change gameplay. First case: slant-flat / zone blitz, seed 7. Read the [system audit](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md), [trajectory audit](ROLE-TRAJECTORY-AUDIT-2026-11-30.md), [QB retrospective](QB-RESEARCH-SYSTEM-PRIORITIZATION-2026-12-11.md) and [evaluation methodology](FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md).

![Whole-play audit](../diagrams/whole-play-audit.svg)

## 1. Change the unit of analysis

Analyze one complete actual play, not one selected role in isolation. Earlier QB and defender experiments found lane scoring, recognition, blocking, navigation and collision issues outside the original question. Preserve individual responsibility metrics, but capture all-22 and shared state once. Run inexpensive existing checks, inspect synchronized motion and interaction timelines for anomalies beyond the stated hypothesis, then investigate only material findings. A role-specific question is a lens, not an evidence filter. Unknown bugs cannot be exhaustively detected; explicitly report unexercised responsibilities and unassessed areas.

Three independent views of the same trace:

| View | Evaluate |
|---|---|
| Individual AI | Each player's assignment, allowed information, observation accuracy, anticipated state, available choices, intent, feasibility, actual motion and recovery; rating influence where relevant |
| Interactions | Actual pair/group contact and ownership, protection vs rush, gap/leverage, route vs coverage, traffic, support/pursuit, contest and possession transitions |
| Engine integrity | Scheduler and arbitration, physical motion/collision, snap/mesh/ball flight, legal acquisition/ownership, boundary/down/spot, terminal result, deterministic replay and reconciliation |

Separate strict contract failures, weak policy, athletic execution, plausible mistakes, legal contested outcomes and missing evidence. Never grade an individual's intelligence by yards, catches, sacks or play success. Truth is evaluation-only for decisions; referee/physics resolves actual contact. Historical reconstruction and held-out prediction remain separate evaluations. Preserve legitimate football transitions (e.g. block → fall/recovery → route → receive); do not ban them to improve a metric.

## 2. Reuse one native trace

Pin exact engine SHA, immutable validated call/hash, seed, diagrams, personnel, profiles, actual kernel, admission reason, and timing mode. Use the actual dispatcher and split comparator, not a custom micro-simulator. Existing [tracePlay](../../scripts/liquid-state-native-trace.mjs#L80-L124) exposes before state, each actor's callback before/after, delivered memory and reason ranges, post-arbitration, post-physics and events. Reuse existing full-snap contract and decision graders, trajectory audit, QB anticipation diagnostics and obstruction screening. One native run per call/arm; stream aggregate checks with onTick, retain sparse whole-play trajectories and short native-tick windows around anomalies, compact findings plus exact repro commands. Do not rerun separately by position. Check all-22 visitation even in streaming mode (existing retained-tick assertion is conditional).

Record phase boundaries and relative-to-snap time: pre-snap, snap/control, exchange/drop, protection/route/coverage, release, flight, acquisition, subsequent carrier recognition/role changes, tackle/recovery, whistle. Different runtimes can produce different valid events and durations; match initial inputs, compare phase-aligned windows and common exposure, not ordinal frame equality. Distinguish physics cadence, strategic decisions, and legal game clock. Trace hypotheses through perception → intent → request → arbitration → motion → interaction → result. Compare estimated position with same-time truth; anticipated position with future truth at the declared arrival. Identify whether error arises before or after the decision.

Add instrumentation only when a required fact is missing. The [obstruction inventory](../../scripts/research/position-eval/obstruction-inventory.mjs) uses a shadow collision solver; final position/velocity parity is valuable but does not prove every pair's callback order. Prefer a minimal optional read-only fact at the native collision site (pair IDs, impulse vs projection-only, normal, pre/post velocities, engagement and local contact). Use existing hooks. Record selected/candidate block requests, eligibility and rejection reasons if unavailable. No second solver, new grader framework or extra RNG. Verify unchanged result, ordered events, trajectory and relevant state with observation off/on before relying on new instrumentation. Diagnostic truth must not enter controllers. Do not build infrastructure simply to fill a table.

## 3. Linemen: first-class interaction ledger

For LT/LG/C/RG/RT, TE/RB/FB when protecting, all DL and blitzing LB/DB, record:

- Own task, area/gap/track, observed threats and rank, requested target, reachable alternatives, rejected request or winning arbitration, actual engagement owner(s), combination/handoff eligibility, shed/release/cooldown.
- Command before/after arbitration, actual velocity, displacement, leverage relative to assignment and opposing body, intended vs incidental contact, whether actor is already engaged with a different player, local awareness at decision, and recovery/retargeting.
- Phase and possession hypothesis, retained/abandoned assignment, QB pocket geometry and rusher access, release and subsequent support/pursuit.

Maintain a time-indexed contact graph using actual pairs. Distinguish an intended grip, legally authorized double team, ordinary contact, teammate crowding while engaged, free actor obstructed by an occupied opponent, and actual ball contest. A lineman moving slowly under load is not necessarily wrong. A free rusher or second blocker repeatedly commanding movement into an occupied body may be a different mechanism from two engaged linemen crowding each other. Do not use blanket avoidance or automatically allow second blockers to grip. Preserve intentional contact, assignments and counterplay.

Use existing obstruction thresholds as screening heuristics, not realism laws. Count episodes, participant occurrences, actor-executions, exposure and durations separately. Avoid treating 120-Hz ticks as independent samples. Check whether the body was actually observed/delivered at the relevant decision, not merely in a hypothetical sight cone. Don't require all flagged contact to disappear. Review ordinary contact and unflagged whole-play motion as negative controls.

## 4. First case: slant-flat — zone blitz

Exact original witness `slant_flat:zone_blitz:-1:7` (left, offense direction -1, yardline_100 55, singleback 11/nickel, shotgun, cover_3, retro, shared_snapshot, exact placement); preserve exact JSON/hash in runtime output. [Fixture](../../scripts/research/position-eval/obstruction-inventory.mjs), [assignments](../../engine/autonomous/example-assignments.js#L27-L95): WR1 go, WR2 slant, WR3 flat, RB check-release, five OL plus TE block; four DL rush plus direct MLB blitz.

Independently recalculated from [original summary](../evidence/position-eval-2026-12-11/obstruction-summary-4d9edf0.json), [episode rows](../evidence/position-eval-2026-12-11/obstruction-episodes-4d9edf0.jsonl) and [new controller-context rows](../evidence/position-eval-2026-12-11/obstruction-witnesses-with-controllers.jsonl), committed at `fd7a8698`.

| Screened measure | Split | Unified |
|---|---:|---:|
| Collision ticks | 577 | 549 |
| Incidental / blocking episodes | 20 / 8 | 39 / 16 |
| Sustained unengaged episodes | 13 | 15 |
| Repeated inward steering episodes | 5 | 10 |
| Sum of flagged pair durations (overlap possible) | 4.100 s | 5.009 s |
| Pushing participant occurrences | 6 | 11 |
| Already engaged at onset | 3 | 5 |
| Recent memory at onset | 3 | 11 |
| Contacting teammate | 2 | 4 |
| Flagged episodes STARTING before catch (reported 1.64 / 1.77 s) | 5 | 1 |
| Flagged episodes STARTING after catch | 0 | 9 |

Two split episodes extend beyond catch; onset counts do not mean no post-catch split obstruction. All flagged pushers here are OL/DL/TE. Counts double, flagged duration grows ~22%; counts are not established defects. Normalized count per collision-second (including any pre-snap) also rises. Other shared scenarios improve (8→1, 6→2, 6→3). Inside-zone duration differs; do not infer causal architectural superiority from aggregate scores.

### Prioritize post-catch role/engagement behavior

| Unified interval (World s) | Actual witness | Investigation |
|---|---|---|
| 0.658–1.083 | LT and LDT push; LG grips LDT | Early protection selection, eligibility and arbitration |
| 1.850–2.400 | Free RDT pushes C engaged with MLB; 8.60 m/s command, 1.31 actual; logs pass_rush_read | Determine perceived phase, rush command and whether current contact warrants alternate path |
| 2.483–3.167 / 2.625–3.217 | RG engaged with RDT pushes C; RDT pushes C | Examine coupled grips and drive direction; RG remains in pass set in reported intents |
| 3.425–3.833 / 4.058–4.575 | TE supporting teammate pushes LDT gripped by LG | Target selection vs physical rejection, local observation and legal alternate |
| 4.042–4.433 | LG maintaining block pushes teammate C | Support command vs existing engagement/line geometry |

New context rows reveal multiple different policies, not nine identical support bugs. Some post-catch episodes still show pass-set or pass-rush behavior. Diagnose actual local recognition and dispatch, not global catch timestamp alone.

Source hypotheses:
- [localDispatch](../../engine/autonomous/passing.js#L2332-L2400): incoming opposing block has shed priority independent of ball recognition; engaged support seeks straight-ahead point; free support chooses nearest observed threat and queues contact. [resolveFumbleEngagements](../../engine/autonomous/passing.js#L643-L653) rejects occupied target. Trace local knowledge, role, selected threat and rejection; don't give hidden grip state to player.
- [rankBlockTargets / engageBlocker / resolveBlockRequests](../../engine/autonomous/passing.js#L550-L640): assigned protection can rank occupied defender; early return prevents request if preferred defender engaged; arbitration otherwise selects free reachable candidate. Split arbitration may override command from live target lead while unified does not. Test actual request/command ownership before concluding causation.
- [engaged pass-set policy](../../engine/autonomous/passing.js#L1959-L1996) and [scheduler](../../engine/autonomous/passing.js#L2405-L2431): pocket drive vs local support/shed and independent decision cadence vs split phase wakeups. Track phase-aligned first divergence. Existing [run-block comparison](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#matched-executors-and-two-contrasting-witnesses-owner-follow-up-2026-12-11) also identifies an engaged-target skip and track-point drive. The skip reads World engagement state; do not port as AI knowledge without justification.

## 5. Execution and stopping rule

Start with zone blitz matched pair only, reuse saved evidence and existing filter; run native traces only for missing facts. Compare slant-flat man seed 10000 (same offense, improvement) and inside-zone man seed 10000 (large improvement) if necessary, maximum three matched pairs / six research executions for initial pass. A single existing unified-v0 switch comparison is optional only for a named unresolved dispatch hypothesis, not a frozen historical executable. No broad batch or seed hunt. Reuse controls and pin actual revision.

Output compact findings: play/kernel/revision, phase/time, actors, expected responsibility or invariant, observed facts, first divergence, affected layers, competing explanations, confidence, source/repro, action/defer. Rank legal/causal/physical failures first, then recurring structural behavior preventing plausible football, then policy and evidence gaps. Record valid differences and unassessed areas. Do not assign aggregate AI scores. For human review produce one readable SVG per analyzed play with phase timeline and line interaction/engagement graph, notable cross-role anomalies, first causal finding; exact positions only if measured. Detailed Markdown/compact JSON for agents. Keep existing visual inventory synchronized only for durable capability changes.

Stop at a reproducible causal witness with a smallest justified repair proposal, or a precise missing-evidence blocker. Do not implement in this pass. If occupied-target request/ownership is causal, propose smallest assignment/arbitration repair using legitimate local information. If grip drive is causal, propose role-aware execution repair. If genuinely free navigation remains, compare simplest existing runner avoidance/recovery reuse after prior-art review. Keep intentional contacts legal. Do not build universal avoidance, rewrite unified, adopt zero delay, widen admission or repin. The full-game scoring quarantine, historical spot gate, and LP integration blockers remain independent.

**Limitations:** design and committed evidence review only; no new simulations, actual causal ablation, native pair instrumentation or runtime certification. The reported catch timestamps are not independently reproduced. The new source hypotheses remain hypotheses. No engine, grader, rating or production pin changes.
