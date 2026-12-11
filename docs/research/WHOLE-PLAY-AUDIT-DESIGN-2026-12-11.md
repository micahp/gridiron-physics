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

## 6. First application: slant-flat vs zone blitz, seed 7 (results, 2026-12-11)

![Slant-flat vs zone blitz whole play](../diagrams/whole-play-slant-flat-zone-blitz-7.svg)

**Outcome.** The post-catch regression is mostly not the support role. Most line players never
learn that the ball was caught, so their pre-throw pass-set and pass-rush rules run on for 2.3 s.
Two rules inside those pass rules make the episodes: (B) the engaged pass-set anchor pulls every
engaged blocker to one shared pocket point, and (A) target choice does not consider that a body is
already held. They are different mechanisms. One diagnostic arm confirms (B). No gameplay change
was made.

**Run facts.** Engine `7239ba8` plus one read-only audit line (`local_support_threat`, in the
`localDispatch` support branch; its `threat_engaged_with` field is evaluation truth, not a
controller input). Call: `panelCall` of the obstruction inventory, `slant_flat:zone_blitz:-1:7`,
SHA-256 of the call JSON `6064e849…3229`. One native `tracePlay` run per executor
([`whole-play-trace.mjs`](../../scripts/research/position-eval/whole-play-trace.mjs)). All 22
players were visited on every tick (577 split, 549 unified, 0 bad ticks). Result and events
equal a plain run. The trajectory hash is the same with and without the audit line
(split `995c0e93…`, unified `a685dca1…`). Evidence:
[trace](../evidence/whole-play-2026-12-11/slant-flat-zone-blitz-7-trace.json) (sampled every
0.05 s, all decisions with possession, dispatch, protection, shed, rush and support reasons, all
engagement changes, touch intervals),
[findings](../evidence/whole-play-2026-12-11/slant-flat-zone-blitz-7-findings.json),
SVG generator [`whole-play-svg.mjs`](../../scripts/research/position-eval/whole-play-svg.mjs).
`npm run test:autonomous` passes.

| Phase (s) | Split | Unified |
|---|---|---|
| Snap / QB receives | 0 / 0.158 | 0 / 0.158 |
| Throw | 0.908 | 1.000 |
| Catch (WR3) | 1.642 | 1.767 |
| Tackle | 4.325 (SS), +21.7 yd | 4.092 (RCB), +17.2 yd |
| Whistle | 4.808 | 4.575 |

### 6.1 Perception: line players do not learn of the catch

Unified recognition is local and visual (`possession-recognition.js`). From the catch to the
tackle, 7 of 11 line players (LT, C, RG, RT, LDT, RDT, MLB) never confirm a carrier. LG confirms
for 0.34 s, TE for 0.98 s, LEDGE for 0.59 s, REDGE from 3.98 s. A ball-visibility probe every
0.1 s (scratch, same rule as the recognizer: 190° cone, heading `p.h`, body occlusion) gives the
reason: OL sight lines are blocked by their own teammates (C: TE, LT, LG, MLB, WR2; RG: C, LT,
RDT), and LT, LDT, MLB and most of RDT face away from the flat (`outside_fov`). C, RG, LT, RT, RDT
and MLB never see the ball in flight at all. `possessionRole` maps `unknown` to `assignment`, so
these players keep their pre-throw rules: pass set against rushers and pass rush at a QB who has
no ball. In split, every player gets the catch at the same tick (1.642 s, global phase wakeup).
That is privileged, but it ends the pass rules.

Assessment: AI limitation (perception to decision transition), not an engine defect. A real
lineman learns of a completed pass from cues this model lacks (seeing the throw, a teammate's
call). Which cue is legitimate is an owner decision.

### 6.2 The nine post-catch episodes, by actual controller

The committed witness rows use the intent label. Three labels are stale: `setIntent` keeps the
old text when the free protection branch and the pass-rush branch run, and the engaged pass-set
branch writes `p.ai.assignment` back. Classification below uses the logged role dispatch and
reasons, not the label.

| Onset (s) | Pusher | Pusher state | Actual rule | Into | Kind |
|---|---|---|---|---|---|
| 1.850 | RDT | free, `unknown` | pass rush at QB (`pass_rush_read`), command 8.4 m/s | C held by MLB | A |
| 2.483 | RG | engaged with RDT, `unknown` | engaged pass-set anchor, 1.6 m/s to `at(-5.2,0)` | C | B |
| 2.625 | RDT | engaged with RG | `local_contact_shed`, straight drive 1.65 m/s | C | B |
| 3.208 | RG | engaged with RDT | engaged pass-set anchor | C | B |
| 3.425 | TE | free, confirmed carrier | support: nearest threat LDT, request queued, rejected (LDT held) | LDT held by LG | A |
| 3.542 | LT | free, `unknown` | protection target LDT; `engageBlocker` returns early (target engaged) | LDT held by LG | A |
| 4.042 | LG | engaged with LDT, `unknown` (label "maintain local block") | engaged pass-set anchor | C | B |
| 4.058 | TE | free, `unknown` (label "support recognized teammate") | protection target LDT | LDT held by LG | A |
| 4.208 | RDT | free, `unknown` | pass rush at QB | MLB held by C | A |

Free player into a held body (A): 5. Engaged player crowding another pair (B): 4. The support
role causes 1 of 9. The one pre-catch unified episode (0.658 s, LT into LDT held by LG) is also A,
through the same protection target rule.

**(B) mechanism.** `passing.js:1960-1966`: an engaged assigned blocker drives at 1.6 m/s toward
`at(-5.2,0)`, one pocket point for all five linemen. Near the line the drive is mostly backward.
When the blockers are pushed back toward that depth, the lateral part dominates and the guards
converge on C. Diagnostic arm `lane_anchor` (anchor at `at(-5.2, own start lane)`, temporary
source edit, restored and checked by md5): unified repeated episodes 10 to 7; all three OL-into-C
episodes (RG twice, LG once) are gone; the play result is unchanged (+17.2 yd, tackle 4.09 s,
same events except one shed at 3.36 s instead of 3.11 s). Split 5 to 6, also same result. The
remaining unified episodes are A, plus RDT's engaged straight shed drive into C.

**(A) mechanism.** Three separate choices pick a body that is already held, and none receives
feedback when no grip forms: assigned protection ranking (`rankBlockTargets`, memory path, no
occupancy term, `passing.js:568-580`; `engageBlocker` then returns early on an engaged target),
the support threat (nearest within 4 yd, `passing.js:2393-2400`; `resolveFumbleEngagements`
rejects held targets), and the pass rush (straight at the QB through the pair). The player keeps
steering into the pair until his next retarget. The only thing that now tells the arbiter the
body is held is World engagement state, which is not a legitimate player input.

### 6.3 Pre-catch and engine architecture

The trajectories differ from the first physics tick (0.008 s, REDGE by 1 mm). By 0.66 s the
executors have formed different protection pairs: split C-LDT, LT-REDGE, RG-RDT, RT-LEDGE (first
grip 0.508 s); unified LG-LDT, RG-RDT, TE-REDGE (first grip 0.233 s). Split has a global wakeup
of all players at 0.158 s (snap receipt) and at the catch; unified does not. Split arbitration
also overrides the blocker's command with a live-target lead (`resolveBlockRequests`), unified
does not. The pre-catch gap (5 against 1) follows from the different pairs; which of these two
differences causes the first divergence is not attributed.

### 6.4 Rule 2 and Rule 1 (split inside zone man, seed 10000)

Diagnostic arms only, each a temporary source edit, restored and checked by md5. Early window is
before 2.11 s (when the unified play ends).

| Arm | Repeated episodes (early / total) | Result |
|---|---|---|
| Split base | 6 / 8 | +7.1 yd, tackle 3.64 s |
| Rule 2 off: engaged run drive straight, no sideways part (`autonomous-run.js:999`) | 4 / 4 | +7.3 yd, tackle 2.94 s |
| Rule 1 on: zone block skips engaged defenders, World truth (`autonomous-run.js:560`) | 1 / 2 | +3.1 yd, tackle 2.12 s |
| Unified base | 1 / 1 | +0.9 yd, tackle 1.62 s |

Rule 2: the sideways drive is the cause of the LG-into-LT crowding (3 episodes, kind B); with the
arm they are gone. It also shortens the play, so total counts are confounded. Rule 1: skipping
held defenders removes most early split episodes (kind A), but it changes the play a lot. The arm
reads World engagement state, so it is diagnostic only. One shadow-collision tick in the Rule 2
arm was unverified (1 of 411).

### 6.5 Other whole-play observations (not investigated)

- Unified WLB and SS switch between zone and pursuit several times after the catch. Recognition
  is kept for only 0.5 s of occlusion. WLB never comes within 26 m of the carrier.
- Split RB stands still for 2.7 s after the catch (mean speed 0.14 m/s, "locate teammate carrier").
- Split LDT and REDGE never leave "shed the block" after the catch.
- In unified, LT is never engaged. RT first engages LEDGE at 4.2 s, so LEDGE is unblocked until then.
- The existing contract checks and rubric report no failures and no questionable grades for any
  player in either execution. They do not see any of the findings above.
- Not assessed: spot and officiating checks, ball flight detail, replay across machines. One
  seed; the slant-flat man control was not run.

### 6.6 Repair proposals, ranked by system impact (not implemented)

1. **Possession transition for line players (perception and decision).** Affects every unified
   pass play. Smallest step: a player who has seen the ball in flight, or sees the QB without
   the ball, does not go back to pre-throw pass rush or pass set; he locates the ball. For OL
   with no sight line, the cue (for example a teammate call) is an owner decision.
2. **Engaged pass-set anchor to own lane (B).** One line, `passing.js:1963`. Witness: removes 3
   episodes, result unchanged. Needs a pre-throw protection check (pocket, pressure) before any
   adoption.
3. **Occupancy from delivered views (A).** A body seen in contact with a delivered teammate body
   counts as held, in protection ranking, support threat choice, and the split zone block
   (Rule 1). Retarget on the next decision after a rejected grip. World engagement state stays
   diagnostic. Needs prior-art review before design.
4. **Rule 2, split engaged run drive.** Bound the sideways part to the blocker's own track
   envelope. Lower priority: split runtime only.
5. **Intent labels (observability).** Set the intent in every branch, so traces and witness rows
   are not misread. Small, no behavior change.

No universal avoidance is proposed. The diagnostic arms are not adopted and are not in the tree.
