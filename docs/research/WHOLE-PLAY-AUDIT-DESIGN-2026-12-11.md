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
   *Done in section 7.5 (label only).*

No universal avoidance is proposed. The diagnostic arms are not adopted and are not in the tree.

## 7. Play understanding versus ball tracking (zone blitz, seed 7, 2026-12-11)

**Outcome.** The recognizer has one state per player, and that state is the current ball
track. When the ball track fails, what the player saw about the play is lost. A seen
flight is never kept. A confirmed carrier is kept for only 0.5 s. A diagnostic arm that keeps
the observed transition, and tracks the carrier's body, removes most WLB and SS reversals with
the same play result. A head turn helps only players who already saw a transition. Five line
players (LT, C, RG, RDT, MLB) get no visual cue at all in this play, even with this arm. The
smallest justified repair is in the recognizer, not a broadcast or a timer. Nothing is adopted.

### 7.1 Recognizer and memory lifecycle (source)

- `inferPossession` returns `unknown` when the latest delivered ball sample is older than 0.5 s
  (`possession-recognition.js:7`). A carrier needs the ball and a body sample captured at the
  same instant (`:12`), and two such samples to confirm (`:25`).
- The only retention: a confirmed carrier is kept for 0.5 s after its sample, and is revoked
  by any newer ball sample that does not match a body (`:49-50`). `flight` is not kept at all.
- `possessionRole` maps `unknown`, `flight` and `candidate` to `assignment` (`:64-67`). So a
  player who has seen the ball leave the QB goes back to his pre-throw rule as soon as the
  ball track fails.
- Body and ball estimates expire on their own clock (`ObservationMemory`, 1.6 s memory,
  confidence decay 0.7 s). That part already allows a decaying estimate. The loss of play
  knowledge comes from the recognizer, not from memory.
- An existing retained cue: zone defenders keep `p.ai.throwCueAt` once they see flight
  (`passing.js:2236`). It is used only for coverage recognition delay.
- Gaze: QB, route receivers and lead blockers have a gaze separate from the body. All other
  players use body heading for the possession sensor (`passing.js:2419`, `:2751`). Body heading
  follows the controller's facing (the opponent for blockers, the QB for rushers). No line
  player or defender turns his head to acquire the ball.
- The pass rush runs while the local state is not `flight` (`passing.js:1702`), so `unknown`
  after a flight means "rush the QB".

### 7.2 Who observed what (unified, from the throw at 1.00 s)

| Group | Players | Observed |
|---|---|---|
| Saw the flight, then lost it | LG (1.63-1.86), TE (1.48-1.85), LEDGE (1.31-1.78), LDT (1.48-1.60), REDGE (1.29-1.99) | All drop to `unknown` 0.1 s after the last flight sample. LDT never gets another cue. LG, TE, LEDGE and REDGE confirm WR3 later, for 0.3 to 1.0 s, then lose him again |
| Saw no transition | LT, C, RG, RT, RDT, MLB | No flight, no carrier. RT has one unconfirmed sighting at 2.80 s |
| Back-seven reversals | WLB 5 role reversals, SS 3 after the catch | See 7.3 |

Probe ([`acquisition-probe.mjs`](../../scripts/research/position-eval/acquisition-probe.mjs),
read-only, every 0.1 s from throw to tackle, 35 samples; same visibility rule as the sensor):

| Player | Ball visible with current heading | Visible if the head turned to the ball (upper bound) | QB visible without the ball |
|---|---|---|---|
| LT | 0 | 26 (from 1.1 s) | 1 |
| LG | 3 | 6 | 0 |
| C | 0 | 0 | 1 |
| RG | 0 | 2 | 0 |
| RT | 3 | 11 (from 2.5 s) | 19 |
| TE | 11 | 20 | 7 |
| LEDGE | 7 | 16 | 20 |
| LDT | 1 | 4 | 6 |
| RDT | 0 | 11 (from 3.3 s) | 0 |
| REDGE | 10 | 34 | 27 |
| MLB | 0 | 15 (from 2.1 s) | 0 |

The upper bound assumes the player knows where to look. C and RG have no sight line even then;
teammates block it. RDT and MLB rush at a QB they cannot see. For C, RG, RDT and MLB no visual
mechanism in the current sensors gives a cue in this play.

### 7.3 WLB and SS reversals

At 2.675 s and 3.525 s WLB's latest ball sample is 0.28 s and 0.63 s old.
SS, WR1 or WR2 blocks the low carried ball (eye height 1.05 m) while WR3's body (1.72 m) stays in view.
The recognizer needs a ball sample and a body sample from the same instant, so it falls back to
`unknown` or `candidate`, and both map to `assignment`: WLB returns to his zone landmark, then
re-confirms 0.37 s later. This is ball tracking failing, not play understanding failing.

### 7.4 Diagnostic arms (temporary source edits, restored and checked by hash)

- **R1, keep observed transitions.** The recognizer keeps the last observed transition
  (`released` from a flight sample, or `possession` with team and id from a confirmed carrier).
  It is replaced only by a newer observed transition. When the ball track fails, a player with a
  `possession` transition keeps that carrier identity while the carrier's body is still
  delivered; the estimate is the body estimate, with its normal age and uncertainty. A newer
  ball sample that matches another body, a loose ball or a new flight still overrides it.
- **R2, R1 plus a head turn.** A player with a transition and no current carrier turns his
  possession-sensor heading toward the last ball sample (extrapolated 0.3 s) at the existing
  gaze rate (5.5 rad/s). No movement change.

| Arm | Post-transition role decisions after the catch (of ~20 each) | Reversals | Repeated steering episodes | Result |
|---|---|---|---|---|
| Base | LG 3, TE 8, LEDGE 5, REDGE 1, LDT 0, RT 0, WLB 10, SS 16 | WLB 5, SS 3, LG/TE/LEDGE 2 | 10 | +17.2 yd, tackle 4.09 s |
| R1 | LG 11, TE 12, LEDGE 10, REDGE 1, LDT 0, RT 0, WLB 16, SS 17 | WLB 1, SS 1, LG/TE/LEDGE 1 | 12 | same |
| R2 | LG 0, TE 12, LEDGE 15, REDGE 17, LDT 12, RT 10, WLB 16, SS 17 | WLB 1, SS 1 | 9 | same |

LT, C, RG, RDT and MLB stay at 0 in every arm. R2 makes LG worse: his head stays on a frozen
point near the old flight path, and he loses WR3. A look target must follow the current best
estimate, not a fixed point. R2 also changes the unified inside-zone witness (+0.9 to +1.6 yd,
tackle 1.62 to 1.77 s), because a handoff is also a transition; that needs its own check.
Episode counts move both ways and are not an acceptance measure: R1 has more support-role grip
attempts on held bodies (finding A).

### 7.5 Intent labels (label only)

Three label writes in `passing.js`: the engaged pass-set branch writes `pass set <slot>` for
assigned blockers, the free protection branch sets `pass set <slot>` with its pick-up target, and
the non-outside pass rush sets `rush the passer`. Labels are output only; no controller reads
`p.ai.assignment`. Verified: trajectory hash and the result plus all non-`decision` events are
identical on the 6 panel plays in both executors (`whole-play-trace.mjs` now prints a
behavior-event hash without label events). In the witness, TE now reads `pass set TE` after
3.69 s, LG `pass set LG` after 3.24 s, and RDT `rush the passer`. The committed obstruction
witness rows (`fd7a869`) keep the old labels; read them with section 6.2.

### 7.6 Own-lane anchor versus pocket anchor, before the throw

[`protection-geometry.mjs`](../../scripts/research/position-eval/protection-geometry.mjs), snap
to throw, all 4 panel pass plays (split, and unified where admitted):

| Play, executor | Throw (s) | Closest defender to QB (m) | Pocket width at throw (yd), pocket / lane | OL lateral drift (yd), pocket / lane | Share of samples with adjacent OL < 1 m |
|---|---|---|---|---|---|
| slant-flat man, split | 0.91 | 5.26 both | 2.88 / 3.00 | 0.52 / 0.49 | 0.74 both |
| slant-flat man, unified | 1.00 | 4.75 both | 2.84 / 2.94 | 0.57 / 0.53 | 0.65 both |
| zone blitz, split | 0.91 | 5.26 both | 2.96 / 3.07 | 0.49 / 0.47 | 0.74 both |
| zone blitz, unified | 1.00 | 4.75 both | 2.86 / 2.93 | 0.47 / 0.40 | 0.65 both |
| rb screen, split | 1.66 | 2.06 both | 5.29 / 5.80 | 1.36 / 1.17 | 0.85 both |
| flood, split | 1.03 | 5.26 both | 2.75 / 2.94 | 0.56 / 0.51 | 0.76 both |

Before the throw the own-lane anchor gives a slightly wider pocket and less drift, with the
same QB pressure and no new free rusher. That is not acceptance: every throw here is at or
before 1.66 s, and the anchor drive matters most in long engagements. A scan of the existing
pass concepts (slant-flat, stick, play action, play-action control, double primary, flood; 4
shells; 2 seeds) found no QB hold longer than 1.49 s on the unified path. **Evidence gap:** no
existing witness has a long pass set. The pocket anchor's convergence is seen only after the
catch, in players who keep pass-setting. The engaged run anchor, combination blocks and screen
releases were not changed by the arm.

### 7.7 Smallest justified repair proposal (not implemented)

1. **Two layers in the recognizer.** Keep a per-player observed transition (release seen,
   possession change seen, with team and last carrier id) for the rest of the play, replaced
   only by a newer observed transition. Let the current ball and carrier track decay as now.
   Do not revoke a known carrier only because the ball sample is missing while his body is
   delivered. This is R1. It is local, uses only delivered observations, and has no timer or
   broadcast.
2. **Role mapping for "released, carrier unknown".** Today it maps to `assignment`. It should
   stop rules aimed at the QB (pass rush, pass-set anchor) and use the existing search
   behaviors (`scanForObservation`, the locate branches) until a carrier is confirmed. Not
   yet tested; needs a separate arm.
3. **Active acquisition through the existing gaze mechanism.** Give a possession gaze to
   players who know of a transition, aimed at the current best estimate (carrier body, or the
   ball's extrapolated flight), not a fixed point. R2 shows the gain and the frozen-point
   failure.
4. **Players who saw nothing (LT, C, RG, RDT, MLB here).** No current visual mechanism reaches
   them. Options in order: inference from what they can see (opponents or teammates turning to
   pursue, a QB seen without the ball), then teammate communication. Owner decision after 1-3.
5. **Pass-set anchor.** Keep the pocket anchor until a long-hold witness exists. The own-lane
   anchor is not rejected; it is unevaluated where it matters.

**Limits.** One play, one seed, unified executor. The arms change controller inputs and so
are not behavior-neutral. No officiating, ball-flight or replay checks beyond the hashes.

## 8. R1 candidate and a controlled protection witness (2026-12-11)

**Outcome.** R1 is committed as a research candidate (`968679b`), not promoted. It keeps what a
player saw apart from his current ball track. On the zone-blitz witness, WLB reversals fall from
5 to 1 and SS from 3 to 1, and rushers who saw the forward pass stop rushing the QB. The play
result is unchanged. Players who saw nothing are unchanged. The protection witness shows that the
sack comes from a free guard who targets a defender who is already blocked, not from the anchor.
The own-lane anchor gives the same sack and is not adopted.

![Zone blitz with R1](../diagrams/whole-play-slant-flat-zone-blitz-7-r1.svg)

### 8.1 R1 design (`possession-recognition.js`, `passing.js`)

- **Retained observations.** The recognizer's existing per-player state now also holds `events`:
  `airborne` (first airborne sample), `forwardPass` (first airborne sample moving forward at
  3 m/s or more), `possession` (last confirmed carrier: id, team, slot, time) and `latest` (the
  newest of flight, loose ball, possession or contradiction). Events last for the snap. They are
  replaced only by newer observations.
- **Airborne is not a pass.** A shotgun snap, pitch or lateral moves backward and is retained
  only as `airborne`. Only a forward-moving airborne ball marks `forwardPass`.
- **Current hypothesis.** If the ball track fails (`unknown`), or the same player is seen as a
  `candidate`, the last confirmed carrier stays current only while (a) his body is still
  delivered by the existing role memory channel (`possession-cue-body`, normal 1.6 s memory and
  confidence decay) and not down, and (b) the newest event is that possession. Past possession
  is never current by itself.
- **Contradiction.** A ball sample taken at the same instant as the carrier's body sample, but
  not carried by him, sets `latest` to `contradiction`. The carrier is then not restored when the
  ball is lost, and the older 0.5 s rule is blocked too. A new flight, loose ball or another
  confirmed carrier also replaces him.
- **Obsolete assignment.** `possessionRole` is unchanged. One gate changes: a rusher who saw a
  forward pass does not go back to rushing the QB when the ball track fails. He keeps the
  existing flight behavior (hold the gap landmark). The label says `hold the gap` (label only).
- **Not changed:** gaze, OL behavior after a seen release, zone defenders after flight is lost,
  communication, split executor, admission. No second memory system.

### 8.2 Verification

- Unit controls in `test/local-possession-recognition.mjs` (scripted delivered memory): snap is
  airborne but not a forward pass; forward pass is retained after the ball is lost; handoff
  carrier is kept while his body is delivered; the hypothesis ends when the body is no longer
  delivered (event kept); a contradicting ball sample changes the belief and is not undone by
  losing the ball; a seen loose ball is not undone; a turnover carrier replaces the earlier one.
- Existing verifier `scripts/verify-local-possession.mjs`, 48 plays (inside zone, slant-flat,
  RPO; 4 shells; both directions and sides; seed 10000):
  [evidence](../evidence/whole-play-2026-12-11/local-possession-verifier-968679b/). Its
  carrier rule now has two branches: a ball-evidence carrier keeps the old 0.5 s check; a
  retained carrier needs an earlier observed possession of that player, nothing newer and a body
  sample at most 1.6 s old. 0 violations. 5,466 retained rows; 5,463 name the actual holder at
  that tick. The 3 others are one earlier misrecognition (WR3 saw LEDGE as carrier at 1.40 s on
  RPO left), kept 0.28 s; the old 0.5 s rule kept the same row. Ball-evidence rows: 5,978 of
  6,053. The panel has no fumble or interception; loose ball and turnover are covered by the
  unit controls only.
- **Pre-existing blocker:** the verifier's frozen-control hash check fails on all 48 plays. It
  also fails at `7239ba8`, `90b1619` and `aa344e2` (checked on two calls), before any engine
  edit in this work. Not caused by R1. Investigated in section 8.6.
- At `968679b`: `npm run test:autonomous`, `test/full-snap-role-regression.mjs` and
  `test/autonomous-run-possession-transition.mjs` pass. (Not re-run at `5e73339`; see 8.6.) Split trajectories and events are
  identical on the 6 panel plays; the 4 unified ones change.

### 8.3 Zone-blitz whole play under R1

| Player | Base: post-transition role decisions after catch, reversals, QB-rush decisions | R1 |
|---|---|---|
| WLB | 10 of 19, 5 reversals | 16 of 19, 1 reversal |
| SS | 16 of 20, 3 | 17 of 20, 1 |
| LEDGE | 5 of 20, 2; 14 QB-rush | 0; 0 QB-rush (holds gap) |
| REDGE | 1 of 19, 1; 12 QB-rush | 0; 0 QB-rush (holds gap) |
| RT | 0 | 10 of 19 |
| TE | 8 of 19, 2 | 12 of 19, 1 |
| LG | 3 of 20, 2 | 0 |
| LT, C, RG, LDT, RDT, MLB | 0 (RDT 5, MLB 5 QB-rush) | 0 (RDT 5, MLB 7 QB-rush) |

Result unchanged: +17.2 yd, tackle 4.09 s. LG and LEDGE lose their brief carrier confirmations on
the changed path; LEDGE now holds his gap and is engaged by the QB (QB support role) from 2.38 s.

**Obstruction episodes** (repeated steering; [R1](../evidence/whole-play-2026-12-11/slant-flat-zone-blitz-7-obstruction-r1.jsonl),
[earlier arm](../evidence/whole-play-2026-12-11/slant-flat-zone-blitz-7-obstruction-arm-r1.jsonl)):
base 10, earlier R1 arm 12, candidate 11. They are kept, not tuned away. Every new episode is
one of the two known mechanisms on a changed path:

| Onset (s) | Pusher | Rule | Into | Kind |
|---|---|---|---|---|
| 2.883, 3.450, 3.658 | LT, saw nothing | protection target LDT (held by LG) | TE, MLB, TE | A |
| 3.183 | MLB, saw nothing, after shedding C at 3.11 s | pass rush at QB | C | A |
| 3.267 | RB, retained carrier (R1) | support threat LEDGE, held by the QB | LEDGE | A |
| 4.042 | LG engaged with LDT; MLB free | pocket anchor; pass rush at QB | each other | B and A |

The RB episode is the one R1 causes directly: R1 keeps the RB in his support role longer, and the
support threat rule picks a defender who is already held (finding A). The fix belongs to target
choice, not to R1. In the earlier arm, the two extra episodes were LEDGE (A, rushing through C
after he lost the flight; removed by the rush gate) and LT/MLB (A).

### 8.4 Controlled protection witness

No existing scenario holds the ball long: the panel throws by 1.66 s, and a scan of all example
pass concepts (slant-flat, stick, play action, double primary, flood, four verticals, dagger,
smash, curls, mesh; 4 shells; 2 seeds) found at most 2.16 s, on the split path. So one
**controlled** witness was built
([`protection-witness.mjs`](../../scripts/research/position-eval/protection-witness.mjs)):
existing four-verticals routes (RB and five OL block) against man coverage with WR1, WR2 and WR3
each covered by two defenders, MLB on the TE, and a four-man rush; seed 7, direction +1, right.
Only the defensive call is changed; the QB logic is not. It routes to the split executor
(unified admission unchanged); the pass-set rule is shared code. The QB holds, escapes at 2.53 s
and is sacked by RDT at 2.66 s.

![Protection witness](../diagrams/whole-play-protection-witness-7.svg)

| Measure, snap to sack ([geometry](../evidence/whole-play-2026-12-11/protection-witness-7-geometry.jsonl)) | Pocket anchor | Own-lane anchor |
|---|---|---|
| Sack | RDT, 2.658 s, -6.0 yd | RDT, 2.658 s, -6.0 yd |
| First defender within 2 yd of QB | 2.408 s | 2.458 s |
| Pocket width at sack | 3.49 yd | 3.51 yd |
| OL mean depth / lateral drift | 3.13 / 0.73 yd | 3.23 / 0.79 yd |
| Adjacent OL closer than 1 m | 91% of samples | 91% |
| Repeated steering episodes | 9 | 10 |

**Individual responsibilities (pocket anchor; own-lane the same unless noted).**

- LT: engages LEDGE 0.71-1.56 s, loses him to a shed, does not re-engage. Own lane adds an
  episode into LEDGE, now held by the RB (A).
- LG: never engages in 2.66 s. His targets (LDT, then RDT) are held by C and RG; when RDT is
  free from 1.78 s, LG still targets LDT, pushes at about 5 m/s and stays 1.4 m behind C.
  Episodes into LDT 0.58-1.10 s and 2.15-2.66 s, and into RG (all A).
- C: holds LDT 0.56 s to the sack.
- RG: holds RDT 0.56-1.81 s, loses him to a shed, and cannot re-engage for 0.7 s (existing
  shed cooldown). This is a contested loss, not a defect by itself.
- RT: REDGE 0.71-1.71 s and again 2.46 s to the sack. RB: picks up LEDGE at 1.91 s.
- RDT: free from 1.78 s, passes 1.3 m from the free LG, sack at 2.66 s.

**Coupled interactions.** Engaged pairs crowd each other (REDGE into RG, LDT into RDT, LEDGE
into RB; B) with either anchor. Receivers and press defenders stay in contact for over 1 s (WR1
and LCB, WR2 and RCB), a known receiver limit.

**Assessment.** The anchor does not decide this protection. The failure is a free blocker whose
target rule ignores that his man is already blocked (A), plus a fair shed loss. The own-lane
anchor shows no material benefit before the throw on the 4 panel plays
([geometry](../evidence/whole-play-2026-12-11/panel-pass-plays-anchor-geometry.jsonl), engine
`aa344e2`) or on this witness, and adds one A episode here. **Not adopted.** Its after-catch
crowding benefit (section 6) remains, but that is better addressed by R1 plus the
after-release role.

### 8.5 Effect on the repair list

1. R1: ready for review as a candidate. Remaining gaps it does not address: OL who saw the
   release keep pass-setting; zone defenders who lose the flight go back to their landmark;
   players who saw nothing.
2. Finding A (occupancy-aware target choice for free protectors, the support threat and the
   split zone block) rises: it now has a sack witness and appears in every investigation. It
   needs a legitimate occupancy cue from delivered views, not World engagement state.
3. Own-lane anchor: deferred; no evidence of benefit.

**Limits.** One play and one controlled witness, one seed each. The witness runs on split.
The verifier panel has no turnovers. R1 changes controller inputs; episode counts are a screen,
not acceptance.

### 8.6 R1 review closure (`5e73339`)

R1 stays on the candidate branch; not promoted. Four review findings:

1. **Two timestamps.** A retained carrier now has `observedAt` (the possession evidence: the
   last co-temporal ball and body sample) and `trackedAt` (the body sample that keeps the
   hypothesis current). Before, `observedAt` was overwritten by the body sample. The audit row
   has both (`observed_at_s`, `tracked_at_s`) and the verifier checks them separately:
   `observed_at_s` must equal the recorded possession event; `tracked_at_s` must be at most
   1.6 s old.
2. **Legacy fallback.** The old 0.5 s carrier hold ran after R1 and could restore a carrier R1
   had rejected (body down or not delivered). Measured: 0 restorations in 36,170 panel rows.
   It was removed anyway, because every earlier carrier has a possession event, so the hold
   could only act on a rejection. A unit control now covers it (a down carrier is not kept).
3. **Forward airborne is evidence, not proof.** `forwardPass` is renamed `forwardAirborne`.
   `passEvidence` is set only when no loose ball was seen before it. Negative controls: a
   forward-moving ball on the ground (z 0.1 m, 6 m/s) is loose, not airborne; a forward bounce
   after a seen loose ball is `forwardAirborne` with `afterLoose`, and is not pass evidence. The
   rush gate reads `passEvidence`.
4. **Frozen control.** One representative call, `inside_zone:man:1:left:10000`
   (call sha256 `1ae4e89e…`; record `data/research/unified-scrimmage-server-cedea53/attempts.jsonl`,
   replay hash `0e75de53…`, +34.874 yd).
   - **Historical executable parity holds.** cedea53's own tree, through its server
     (`lab_play`) and in process, gives the same call hash, kernel `unified-scrimmage-v0`,
     +34.874 yd and replay hash `0e75de53…`.
   - **The current "frozen" function is a configuration comparison.**
     `simulateFrozenUnifiedScrimmage` is `executeUnified(call,false)`: the same kernel label
     with local possession dispatch off, over current shared engine code. At `5e73339` it gives
     +50.762 yd, hash `d2498ca7…`. The call hash is unchanged.
   - **Change points** (every engine commit from cedea53 walked):
     `899edf6` blocking and replay physics (+39.331 yd), `d9c3bc5` contact projection (same yards,
     new hash), `e92b061` man coverage fallback (+36.092), `084296c` mesh facing and pursuit
     (+50.762), `2eff3a3` tackle event fields (same yards, new hash). All are before this work.
   - **Consequence.** A replay check of the current frozen function against the cedea53 record
     cannot pass after `899edf6` and does not measure R1. Historical parity needs the historical
     tree: run
     [`frozen-parity-probe.mjs`](../../scripts/research/position-eval/frozen-parity-probe.mjs)
     against a cedea53 worktree. The hashes were not regenerated.

Not run on `5e73339`: the full autonomous suites and the verifier (stopped by the owner). Run:
unit test `test/local-possession-recognition.mjs` passes; the 6 panel plays have the same
trajectory and behavior-event hashes as `968679b`.

## 9. Mechanism A: free protectors steering into held bodies (2026-12-11)

**Outcome.** The smallest justified candidate repair is **A1 with contact refresh**:
a protector whose grip attempt on a rusher in contact range produces no engagement ranks that
rusher last for 0.7 s (the existing blocker shed cooldown). The refusal stays fresh while he
keeps touching that still-held body. It is a diagnostic arm, not implemented: the exact
patch is [`a1_contact.patch`](../evidence/whole-play-2026-12-11/mechanism-a/a1_contact.patch).
It improves LG's target choice on the protection witness. It does not remove the sack, and it
does not cover blockers who never touch the held body.

![Mechanism A on the protection witness](../diagrams/whole-play-protection-witness-7-mechanism-a.svg)

**Owner decision, 2026-12-11.** A1 is not implemented. All four diagnostic patches and their
evidence stay in [`mechanism-a/`](../evidence/whole-play-2026-12-11/mechanism-a/). The finding
is recorded as a cross-role gap ([interaction layers](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#interaction-layers-2026-12-11),
[turning point 08](turning-points/2026-12-11-08-target-choice-to-navigation.md)). Gameplay
research stops here; no navigation work.

### 9.1 Source

- `rankBlockTargets` (protection branch, `passing.js`) ranks delivered threats by distance to
  the pocket (0.55) and to the blocker (0.45). It has no occupancy term. The legacy branch
  without assignments had one, from physics truth (`engagedAtTick`); the assignment branch
  dropped it, correctly, because truth is not allowed.
- `engageBlocker` returns at once when its chosen target is engaged. So the alternative-target
  arbitration in `resolveBlockRequests` never runs for that blocker. Arbitration accepts only
  free candidates already in grip range (centres at most r + r + 0.15 m).
- Run blocking (named targets, zone tracks) returns before the protection branch. Combination
  blocks live in the split run path (`autonomous-run.js`), and unified rejects them. Pass
  protection has no intentional physical double team.

### 9.2 Free protectors, snap to throw or sack

[Audit](../../scripts/research/position-eval/free-protector-audit.mjs) (physics truth used
only to grade, never as an input; [rows](../evidence/whole-play-2026-12-11/mechanism-a/free-protector-audit.jsonl)).

| Witness | Protector | Free | Target held by a teammate | Held target in grip range | Free DL meanwhile |
|---|---|---|---|---|---|
| Protection, split | LG | 2.70 s | 2.15 s (LDT by C, RDT by RG) | 1.60 s | RDT 0.90, REDGE 0.90, LEDGE 0.50 s |
| Protection, split | LT | 1.85 s | 0.90 s | 0.75 s | RDT 0.80, REDGE 0.65 s |
| Zone blitz, unified | LT, C, RT | 1.00 s each | 0.75 s each | 0.30 to 0.40 s | LEDGE 0.75 s |

LG is never in grip range of a free rusher. RDT sheds RG at 1.81 s and sacks at 2.66 s.

### 9.3 Three alternatives (temporary arms, engine `5e73339`, patches in the evidence folder)

| | Information | Protection witness | Zone blitz | Counterexample |
|---|---|---|---|---|
| A1 local feedback, fixed 0.7 s | Own refused grip in contact range | LG held-target 2.15 to 1.50 s; RDT free targeted 0.65 s; sack 2.66 s | Unified: C picks up MLB at 1.13 s (base 1.36 s) | Refusal expires at 1.81 s, when RDT gets free; LG goes back to LDT |
| **A1 contact refresh (candidate)** | Same, refreshed while touching | Held-target 1.25 s; in grip of a held body 1.60 to 0.30 s; RDT free targeted 0.90 s; sack 2.66 s | Same C pickup | Next choice can also be held (flood: LG to LEDGE, held by LT) |
| A2 occupancy inference | Delivered teammate within 1.0 m of the threat | LT takes LEDGE at 0.53 s; QB throws at 1.41 s; touchdown | Split: LG engages LDT, RG picks up MLB. Unified: RT takes free LEDGE | Proximity calls 61 of 200 free-rusher samples occupied; blind after a shed (RDT near RG 1.81 to 2.36 s) |
| A3 arbitration reuse | Existing in-range arbitration | No change for LG; sack 2.66 s | Split identical; unified events change, same result | LG never has a free rusher in grip range |

Relative velocity does not repair A2: engaged OL and DL pairs move at up to 2.36 m/s (p95)
relative to each other, while free pairs under 1.0 m move at 1.32 m/s (p50) on split. A2 also
changes the line's pickup at the snap (a rusher next to any lineman reads as taken), which is a
protection-scheme change, not a repair of mechanism A.

### 9.4 Whole-play screen for the candidate

- **Panel (6 plays, both executors):** inside zone (both) and RB screen are identical, so run
  blocking is unchanged. Slant-flat man and zone blitz split change trajectory, not events.
  Zone blitz unified and flood change events. No play result changes.
- **Protection responsibilities.** Areas are unchanged (same filter). No double team or
  combination path is touched. A legal transfer back to a refused rusher is possible 0.7 s after
  contact ends. Not exercised on these witnesses.
- **QB, receivers, rushers.** Witness: same sack time and sacker. Zone blitz: same throw, catch
  and tackle. In unified, the earlier C pickup changes the post-catch line paths.
- **Obstruction episodes** ([witness](../evidence/whole-play-2026-12-11/mechanism-a/protection-witness-7-obstruction-a1-contact.jsonl),
  [zone blitz](../evidence/whole-play-2026-12-11/mechanism-a/slant-flat-zone-blitz-7-obstruction-a1-contact.jsonl),
  [zone blitz base](../evidence/whole-play-2026-12-11/mechanism-a/slant-flat-zone-blitz-7-obstruction-base-both.jsonl)).
  Witness 9 to 9: LG into RG is gone, and LT into LEDGE (held by the RB) is new. Zone blitz
  split 5 to 4; unified 11 to 16, all from 1.88 s on. The new unified protector episodes
  (RG into C, C into REDGE) are blockers who target a held rusher they never touch, so A1
  cannot see them. The rest are defenders crowding pairs (B) and the support-threat rule
  (TE into REDGE), on changed paths. Counts are a screen, not acceptance.

### 9.5 Assessment and stop

- **Target selection:** improved for a blocker in contact with a held rusher. Not improved for
  one who is blocked from reaching it.
- **Legitimate information:** the refusal is the blocker's own physical attempt in contact. The
  ranking reads only his own refusal record, not engagement state. The contact refresh repeats
  that attempt on a body he is still touching.
- **Feasible alternatives and recovery:** on the witness the alternative (RDT) is not reachable:
  LG starts 1.2 m away, touching C, at about 2 m/s; RG has the existing 0.7 s cooldown. That is
  path and contact, which this work does not change.
- **Not adopted:** A2 (wrong cue after sheds; changes the scheme), A3 (no effect). A1 fixed
  window (relapse).
- **Deferred:** own-lane anchor, gaze, teammate communication, the support-threat rule's
  occupied target, and blockers who steer at a held rusher behind another body.

**Limits.** One controlled witness (split) and one panel play per executor; one seed each.
The suites and the local-possession verifier were not run on these arms.
