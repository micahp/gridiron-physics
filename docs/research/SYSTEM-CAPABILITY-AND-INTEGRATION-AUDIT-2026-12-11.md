# Gridiron Physics — system capability and integration audit

**2026-12-11 | Scope:** candidate source at `6b35662` (engine checkpoint `1e97b97`); ordinary reference `2e8b5a5c`; LP historical integration reference `fc75328`. Read with the [QB retrospective](QB-RESEARCH-SYSTEM-PRIORITIZATION-2026-12-11.md), existing [roadmap](../../ROADMAP.md), [evaluation methodology](FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md) and [scoring quarantine](FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md).

**Decision:** preserve the candidate and stop adding QB intelligence. The first system milestone is a coherent, legal all-22 game at the immediate Madden 64 qualitative reference, with a shared playable/headless engine and an independently verified LP integration. Do not interpret an engine's existence or plausible play result as proof of integration. This is a source/evidence audit and actionable handoff, not a new roadmap, executed acceptance run or release approval.

## Deliverable 1 — current ten-dimension capability assessment

Statuses: **I** = implementation inspected; **C** = scoped component/runtime witness in existing records (not independently rerun here); **P** = partial or path-dependent; **B** = known blocking gate or defect; **U** = unassessed. Multiple statuses may coexist; a component pass does not cancel a blocker. Ordinary means frozen reference, not a claim that today's production pin has been checked. Candidate means this branch, not main or LP production. No aggregate parity percentage.

| Existing roadmap dimension | Ordinary reference / historical LP | Candidate evidence and assessment | Missing evidence / next discriminating check |
| --- | --- | --- | --- |
| Movement | Legacy run/pass loops exist; no fresh movement audit | I/C/P: World integrates motion; route/runner/pursuit commands; historical snap and penetration witnesses reported repaired | Verify movement/turn/brake and legal set alignment in one split and one admitted unified call; actual visual playability remains U |
| Spatial physics | Shared World; earlier penetration witnesses | I/C/P: engaged collision projection already present; 176-play focused historical report zero penetration failures; no duplicate port | Original crowd and engaged controls; do not infer universal prospective/contact correctness |
| Ball physics | Native run/pass flight and acquisition | I/C/P: shared launch/contact helpers, physical snap/handoff, contest and recovery paths; screens report early tips, not diagnosed | Screen seed 6000 first body-contact trace; snap and loose-ball negative controls; retain actual contact eligibility |
| Player interactions | Blocking, tackles and recoveries implemented; prior regressions | I/P: split and unified controllers reuse some helpers but own different schedulers/interaction lifecycles; scoped collision/run-contact evidence | One protection/run-block interaction and one contested acquisition/tackle; distinguish opportunity, execution and resolution |
| Individual AI | Legacy role behavior not recertified | I/C/P: existing role-responsibility grader; QB anticipation implemented; local-memory and role decisions on witnessed calls | See all-position audit below; no new QB subsystem; unexercised roles are U |
| Collective AI | Supported basic team calls | I/P: all-22 test schedules actual callbacks in inside-zone and slant-flat; coordination beyond fixed panel U | Trace possession-change support/pursuit and protection/coverage together; preserve former failing seed |
| Football tactics | Ordinary run/pass and LP personnel-first historical bridge | I/P: candidate has expanded assignment playbook and packages; default unified admission is much narrower | Verify exact supported combinations, no silent substitution; use existing manifest/admission rather than a new registry |
| Rules and lifecycle | LP generates full games in earlier recorded checkpoints | I/P/B: result reconciliation, boundary/forward-progress helpers, special-team executor; historical ball-spot gate still red (79/124 reported) | Original spot failures and LP legal reducer integration; exact vs integer paths must stay labeled |
| Game balance | Ordinary control scores reported; not a calibrated baseline | B/U: rejected candidate scoring tails 97–6 and 365–83 etc.; current candidate not qualified; rating differentiation scoped | Trace original full games, then matched affected calls; no tuning toward chosen scores |
| Playability | Historical replay, not proof of human controls | I/P/U: web playbook calls same public simulator and exposes trajectory; tests check viewer/direct parity, not actual interactive controls | Render one affected play, verify input/control/animation integration and outcome ownership; no Madden parity claim |

Source anchors (candidate unless noted): [World](../../engine/world.js#L179), [run loop](../../engine/autonomous-run.js#L310), [pass/unified loop](../../engine/autonomous/passing.js#L215), [schema](../../engine/autonomous/schema.js#L79), [result conversion/reconciliation](../../engine/autonomous/results.js#L12), [role grader](../../test/role-responsibility-checks.mjs), [full snap test](../../test/full-snap-role-regression.mjs), [viewer call](../../web/autonomous-playbook.js#L53), [viewer regression](../../test/autonomous-viewer-playbook.mjs), [Film Room evidence](FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md), [collision closure](MOVEMENT-OVERLAP-COMPARE-2026-12-10.md), [QB evidence](QB-AIM-EXPERIMENTS-2026-12-10.md). The earlier graphical capability map is historical; this table is the refreshed evidence overlay in the existing roadmap, not a new readiness scoring system.

## Deliverable 2 — all-position role-responsibility audit

**Human-readable view:** [Player AI — visual inventory](PLAYER-AI-VISUAL-INVENTORY.md) — individual SVG capability matrices for offense, defense and special teams. These summarize current behavior and limitations rather than grading every path.

Use the current all-22 test and role-specific tests, not another agent framework. The native full-snap test checks role callbacks, assignment identity, actual steering, contact/possession transitions and trace-based role checks in a small inside-zone/slant-flat panel across split/unified. The grader records passed/failed/not_exercised. The role-special-rating test adds focused rating and special-teams checks. Existing evidence does not establish exhaustive coverage, decision optimality or every slot's full state graph.

| Role group (all 22 scrimmage players covered by assignment, not all positions in every package) | Existing controller / evidence | Controllable responsibility and next test | Status |
| --- | --- | --- | --- |
| QB | passing.js readOptions 851–919, qbDecision 1022+, preparePassLaunch 963+; route anticipation test | Delivered observations, anticipated location and availability, chosen intent, physical release relative to intended placement. Preserve current work; only reopen on demonstrated blocker | I/C/P; deferred refinements |
| RB / FB | autonomous-run.js offenseBrain 930+, shared runner-policy.js; passing.js check-release 1993+, carrierBrain 2135+ | Choose lane from local observations, steer, execute protection/route assignment, receive or transfer legally. Test one blocked/open lane and check-release vs active threat; not yards gained | I/P |
| WR | passing.js route steering 2031+, ball-estimation 2114+, catchCandidates 1217+ | Reach assigned landmark or justified interruption; recognize ball from delivered observations, adjust within athletic limits, contest only eligible ball. Compare clean-flight and early-tip screen/flood witnesses; no catch quota | I/P; tracking witness open |
| TE | same route/ball controller plus rankBlockTargets 550+, assignedRunBlock 1840+ | Execute called block or route, no simultaneous incompatible assignment, transition to receiving/support based on allowed information. Exercise TE block and route in existing admitted packages | I/P |
| LT/LG/C/RG/RT | autonomous-run.js chooseBlockTarget 532+, engageBlocker 627+; passing.js rankBlockTargets 550+, resolveBlockRequests 618+ | Eligible opponent, leverage, protection gap, combo/handoff and release; C physical snap/ownership. One double-team and one rusher crossing assignment; measure reach/steering/contact not rush yards | I/P |
| Interior DL / EDGE | autonomous-run.js defenseBrain 1030+, passing.js rushPasser 1687+, shedDue 663+ | Rush lane/gap responsibility, observed QB/ball, legal engagement and shed, pursue when opportunity exists. Paired engaged/unengaged rush; no sack quota | I/P |
| LB (including MLB) | run defenseBrain 1030+, passing defenseBrain 2175+, localDispatch 2321+; historical MLB occlusion regression | Run fit, man assignment/zone, local recognition, pursuit and tackle eligibility; preserve initial alignment fallback and verify actual steering, not intent-label change | I/C/P |
| CB | passing defenseBrain 2175+, coverageBallOpportunity 85+, contest candidates | Assigned man/zone, observation and leverage, reaction to recognized flight and valid breakup/interception opportunity. One visible and one occluded receiver; no interception quota | I/P |
| S / nickel/dime DB | same defense/coverage/pursuit paths, formation-alignment slot mapping | Depth/leverage, zone/man transfer and contain, local possession recognition. Exercise deep and underneath responsibilities; package mapping and assignment compatibility | I/P |
| All carrier-support and pursuit roles after acquisition | passing.js observedCarrierPursuit 1741+, localDispatch 2321+; possession-support test | Enter search or retain existing local contact, perceive new carrier before remote steering, stop incompatible routes, block/pursue legally. Seed 0 changed catch behavior; preserve it and new negative seed 10; inspect acquisition transition, not catch frequency | I/C/P |

Special teams are separate 22-player calls, not a missing twenty-third scrimmage player:

| Role | Existing evidence | Required verification |
| --- | --- | --- |
| K/P and snap/hold/protection | [special-teams.js](../../engine/autonomous/special-teams.js#L141), [native special-team fixtures](../../test/autonomous-special-teams.mjs) | Legal snap/launch, eligible rating source, intended vs delivered kick, block geometry and timing; no make quota |
| Returner | chooseReturnLane 479+, muff/return/recovery fixtures | Delivered ball observation, eligible catch/fair catch/muff and lane choice; recovery ownership, end-line and touchback rules |
| Coverage/blockers | role-special-rating regression and special-team test | Local recognition, assignment, reach and block/tackle opportunity; no return-yard quota |

**No new role-specific controller is recommended by default.** Start with the already implemented controllers and their existing witnesses. Role grades may use truth only for evaluation at the correct time; a successful play is not evidence of good cognition. If a role is never exercised on a fixture, explicitly mark it unexercised. For each changed mechanism, record one positive opportunity and one impossible/negative control, then verify the actual integrated path. Do not search seeds merely to force outcomes.

### Position evaluation inventory, 2026-12-11 (G5)

**Scope.** Owner direction of 2026-12-11: apply the QB method to every position, using the existing graders. First deliverable: what each position is graded on today, on which executor, and what is missing. First pass at `6c57c2b` ([inventory-6c57c2b.json](../evidence/position-eval-2026-12-11/inventory-6c57c2b.json)); this section shows the state after the grader corrections below, at `ed2301c` ([inventory-ed2301c.json](../evidence/position-eval-2026-12-11/inventory-ed2301c.json)). Reproduce with `node scripts/research/position-eval/inventory.mjs OUT.json` (105 s, 181 MB, one process). The player AI behind each row: [player AI capability detail](#player-ai-capability-detail-2026-12-11-g5) and the [visual inventory](PLAYER-AI-VISUAL-INVENTORY.md).

**Instrument.** The full-snap panel has 6 distinct scenarios (calls). Each runs on the split runner and on the default research runner, so 12 executions. The default runner sends rb_screen and flood to `split-compatibility`, which is the same split code: those 2 pairs are duplicate split executions with identical grades. So there are 10 distinct scenario and executor pairs: 6 split and 4 `unified-local-possession-v1` (inside zone x2, slant_flat x2). Offense is singleback_11; defense is nickel. No FB, NT, base 4-3 or dime slot is exercised. Special teams: one punt, one kickoff and one field goal on the special-teams executor. Sample counts are repeated decisions inside these executions, duplicates included. They are not player frequencies.

**Terms.** A row is one player in one execution for one check that the grader expects from that player's assignment. A row is a responsibility, not a demonstrated physical opportunity. Example: 34 catch-contest rows means 34 player-execution pairs with a route; it does not mean 34 balls arrived at a receiver.

**Result.** 0 hard failures and 0 questionable rubric grades. This is not a clean bill of health: many checks never fire.

Hard = `role-responsibility-checks.mjs` (contract), rubric = `role-decision-quality.mjs` (independent, reasonable/questionable/not assessable). S = split (including split-compatibility), U = unified.

| Position (slots) | Responsibility | Evidence now | Gap |
| --- | --- | --- | --- |
| QB | Observation, read window, intent, release | Hard: 4 checks pass in all 8 pass executions (6 distinct). Rubric read choice: 2 reasonable, 6 not assessable | Hold or escape: 2 cases, both not assessable. Placement error is measured only in QB research, not in the role suite |
| RB | Lane choice and steering | Hard: 4 run executions. Rubric lane choice: 1 reasonable, 57 not assessable in full plays; mirrored controlled fixture 2 of 2 reasonable | Full-play lane quality is mostly not assessable. Cut timing, pursuit avoidance: no evaluator |
| RB | Check-release, route, ball read | Hard check-release: 6 executions. Ball read: split only (screen and flood are not admitted to unified) | Ball security: no evaluator |
| FB | Lead block, protection | None. No FB slot in the panel formation | Gap: no witness. `lead_block_read` is now graded as `lead_block_target`, but no panel execution emits it |
| WR1-3 | Route execution (depth, break timing, deviation) | Only a gate that the route index never goes back | Gap: no route evaluator |
| WR1-3, TE, RB | Ball read and adjustment | Hard ball read: 34 rows, 2 not exercised. Rubric ball adjustment: 134 reasonable | Catch contest: 2 samples in 34 responsibility rows over 8 pass executions. How many balls were catchable is not measured |
| WR1-3, TE | Run blocking | Hard block target on both executors (U from `shared_run_block`, a newly exercised contract check) | Leverage and sustain: no evaluator |
| TE | Block, route, transition | Block on 10 executions; route on flood only (split) | Block to route or support transition: no evaluator |
| LT, LG, C, RG, RT | Target, protection priority | Hard block target: all 82 block rows exercised, 0 failures (U run blocks from `shared_run_block`). Rubric protection priority: 59 reasonable, 225 not assessable | The rubric skips engaged decisions: 35% of OL decisions on S, 40% on U. Leverage and recovery: no evaluator |
| LG, RG | Pull | `pull_block` is expected by the grader | No pull concept in the panel |
| OL | Combo and double team | Split-only capability test (`autonomous-playbook-capabilities.mjs`) | No unified witness, no grade of either player |
| C | Snap | Gate: snap goes to QB before receive | Snap accuracy and timing: no evaluator |
| LEDGE, LDT, RDT, REDGE | Rush target | Hard: 34 rows, all pass | Rush path quality, containment: no evaluator |
| LEDGE, LDT, RDT, REDGE | Gap fit | Hard gap fit on both executors. U: the pre-recognition landmark fit is now logged (`assigned_gap_fit`, a newly exercised contract check); all 4 DL slots have unified samples. Rubric gap fit leverage (all slots): 104 reasonable, 14 not assessable | The rubric still grades only `front_fit` and `local_front_fit`, so U landmark fits have contract grades only |
| DL and others | Engaged shed (U) | Hard `engaged_shed` (new contract check): 310 samples in 19 rows (own engagement, opposing opponent) | Shed quality: no evaluator. The rubric skips 54% (S) and 66% (U) of DL decisions as engaged |
| All (U) | Possession role after recognition | Hard `possession_role_dispatch` (new contract check): 2216 samples in 88 rows; the role must follow from what was seen | None for the contract |
| MLB, WLB | Fit, man, zone, pursuit | All four fire on both executors. Rubric pursuit (all slots): 609 reasonable, 227 not assessable | Run fit on U: MLB 0 samples, WLB 4. Both start in man or zone (pre-snap task), so they fit only after recognition |
| LCB, RCB, NB | Man target, zone ball read, ball contest | Hard man and zone read pass on both executors. Rubric ball attack: 9 reasonable | Leverage and break reaction: no evaluator. Open-field pursuit near the line is not graded (see pursuit witness, ROLE-TRAJECTORY-AUDIT) |
| SS, FS | Zone ball read, pursuit | Hard and rubric fire on both executors | Deep responsibility and threat priority: no evaluator |
| All defenders | Tackle and forced fumble | Hard `tackle_contest` and `forced_fumble_contest` (newly exercised contract checks) read both loops' draws, failed draws included. S: 8 of 90 rows exercised, 12 samples. U: 4 of 44 rows, 4 samples. `tackle_draw_record`: every tackle event matches a draw | Sacks have no finish draw (contact ends the play); only their fumble draw is graded. Assist tackles are not graded |
| K, P | Aim and power | Isolated KAC rating test (execution) | Intended versus actual flight is not graded per kick |
| LS, holder | Snap, hold, placement | Ordered snap, hold and release check on the field goal | Delivery accuracy: no evaluator |
| KR, PR | Track, fair catch, lane | Rubric: track 6 reasonable and 57 not assessable; fair catch 1; return lane 4 reasonable and 9 not assessable. Muff fixtures | Thin samples |
| Coverage units | Lane, pursuit | Lane 646 reasonable, 24 not assessable; pursuit 255 reasonable, 117 not assessable | None in this panel |
| Return blockers | Block | 20 roles across punt and kickoff | Gap: no evaluator |
| Field-goal units | Protection, rush gap | Protection 8; rush gap 261 | None in this panel |

**Lifecycle columns not covered anywhere.** "Adapt" (a decision changes when the observed geometry changes) has only the RB mirrored fixture and the QB paired coverage fixture. Position groups (line protection as a unit, zone handoffs in the secondary) have no evaluator.

**Gaps ranked by game impact (my judgment, not measured).**

1. Engaged OL and DL decisions are not graded by the rubric (35% to 66% of their decisions), and shed has no quality evaluator. Run and pass protection results depend on these.
2. WR route execution has no evaluator.
3. Open-field pursuit while the carrier is within 3 yd of the line is not graded (pursuit witness below).
4. Catch contest fires rarely (2 samples in 34 responsibility rows).
5. FB, pull, NT and base-front slots have no witness.
6. Return blockers and RB ball security have no evaluator.

### Grader corrections, 2026-12-11 (G5)

Owner direction of 2026-12-11: two bounded grader corrections, then stop. Code `ed2301c`.

**Tackle semantics (pass loop, also used by unified).** On contact, `startTackle` (`passing.js:1610`) first draws a forced fumble (`attemptForcedFumble`, logged as `forced_fumble_draw`). If it succeeds, the ball comes loose and there is no finish draw. If it fails, one finish draw follows. Success emits the `tackle_attempt` event; failure emits `broken_tackle`. Before this change, only the fumble draw was logged as a reason, and the event existed only for success. A sack is different: contact with the QB ends the play after the fumble draw, with no finish draw. The split run loop already logged both draws (`run_fumble_draw`, `run_tackle_draw`).

**Instrumentation (read-only).** `tackle_draw` logs every finish draw, success or failure, with the fields of `run_tackle_draw`. The `rand()` call is the same single call, in the same order. `assigned_gap_fit` logs the unified pre-recognition gap landmark (`passing.js:2214`), which had no log. Engine output (result, events, executor) is identical to `75e45fe` in 20 of 20 runs: the 6 panel scenarios and 4 more (rpo, play_action, slant_flat seed 6002, inside zone man_blitz), on both runners; the 2 refused calls (play_action on split) refuse in the same way. The full-snap test also confirms that tracing does not change the result or events.

**Grader.** Each diagnostic is graded by its own responsibility:

| Diagnostic | Check | Contract |
| --- | --- | --- |
| `run_tackle_draw`, `tackle_draw` | `tackle_contest` | Opponent of the carrier; chance in [0,1]; draw in [0,1); success equals draw < chance; no finish draw after a successful forced fumble on the same contact |
| `run_fumble_draw`, `forced_fumble_draw` | `forced_fumble_contest` | Same draw contract |
| `tackle_attempt`, `broken_tackle` events | `tackle_draw_record` | A logged draw with the same defender, carrier, time and result |
| `shared_run_block`, `rpo_block_track` | `block_target` | Opposing target; from delivered memory, or the assignment landmark with no observed target |
| `lead_block_read` | `lead_block_target` | Opposing target from delivered memory. Not exercised in this panel |
| `assigned_gap_fit` | `gap_fit` | The declared gap, a finite landmark |
| `local_contact_shed` | `engaged_shed` | Own physical engagement with an opponent; not a gap fit |
| `local_role_dispatch` | `possession_role_dispatch` | The role follows from the delivered knowledge (carrier of own team: support; opponent: pursuit; loose ball: recover; else assignment); not a gap fit |

**Controls.** The full-snap test forges one field in a real reason from the panel and requires a named finding: a teammate block target, a wrong gap, a teammate shed opponent, a role that does not match the knowledge, a flipped tackle or fumble result, a finish draw after a successful fumble, and a tackle event with its draw removed. All 7 checks catch their forgeries (36 forgeries over the 12 executions). Positive witnesses are the real samples in the table above.

**What these are.** Newly exercised contract checks. They show that the tackle, fumble, block, gap-fit, shed and possession-role diagnostics obey their contracts. They grade no decision quality, and no gameplay or player intelligence changed.

**Split grades.** Every split check that existed before keeps the same samples, failures and status. New samples on split come only from the new checks and from pass-loop tackles that were not graded before. The rubric grades are unchanged.

**Verification.** Full-snap role test: pass, 0 findings. `test:autonomous`: pass. `test:physics`: 4 of 5 files pass; the only failure is the known historical ball-spot gate (G1, deferred).

**Stopped here.** No engaged-block grader, route grader or new test infrastructure was started.

### Whole-play analysis upgrade — 2026-12-11

[Whole-play audit design](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md) — visual workflow, shared all-22/interaction/engine screening, line interaction ledger and phase-aware slant-flat zone-blitz investigation. Reuse native traces and existing checks. Prioritize post-catch role and engagement behavior; no new gameplay mechanism or completed diagnosis implied.

**First application (zone blitz, seed 7), [results](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#6-first-application-slant-flat-vs-zone-blitz-seed-7-results-2026-12-11), [SVG](../diagrams/whole-play-slant-flat-zone-blitz-7.svg).**
Most unified line players never learn of the catch, so pre-throw rules run on. Two separate
mechanisms then cause the episodes: the engaged pass-set anchor (one shared pocket point) and
target choice that ignores held bodies. Support role: 1 of 9. No gameplay change.

**Play understanding versus ball tracking, [results](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#7-play-understanding-versus-ball-tracking-zone-blitz-seed-7-2026-12-11).**
The recognizer has no memory of what a player saw about the play, apart from the current ball
track: a seen flight is never kept, a carrier for 0.5 s. Keeping observed transitions (arm R1)
removes most WLB/SS reversals. Five line players get no visual cue at all. The pocket-anchor
comparison has no long-hold witness. Intent labels corrected, label only. No gameplay change.

**R1 candidate and protection witness, [results](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#8-r1-candidate-and-a-controlled-protection-witness-2026-12-11).**
R1 (`968679b`, candidate, not promoted) keeps observed events apart from the ball track: WLB
reversals 5 to 1, SS 3 to 1, and rushers who saw the forward pass stop rushing the QB; result
unchanged. A controlled protection witness ends in a sack caused by a free guard targeting a
blocked defender (finding A); the own-lane anchor gives the same sack and is not adopted. The
local-possession verifier's frozen-control check already fails at `7239ba8` (pre-existing).

**R1 status (owner, 2026-12-11).** R1 stays on the candidate branch, not promoted. Its review
fixes are at `5e73339`, the latest engine revision. At that revision the corrected unit
controls (`test/local-possession-recognition.mjs`) pass and the 6 panel plays keep the
`968679b` hashes. The full verification suite (`test:autonomous`, full-snap role regression,
run possession transition, local-possession verifier) has **not** run at `5e73339`; the
earlier passes were at `968679b`.

**Frozen control.** The cedea53 tree reproduces its recorded hashes; the current
`simulateFrozenUnifiedScrimmage` is a configuration over mutable code and does not
([section 8.6](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#86-r1-review-closure-5e73339)). The
historical hashes are kept, not regenerated.

**Mechanism A (free protectors), [section 9](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#9-mechanism-a-free-protectors-steering-into-held-bodies-2026-12-11).**
Four diagnostic patches (A1 fixed window, A1 contact refresh, A2 occupancy, A3 arbitration)
and their evidence are preserved; none is implemented (owner, 2026-12-11). Better target
choice moves the free LG to the free rusher but does not get him there: the sack stays. See
[interaction layers](#interaction-layers-2026-12-11).

### Obstruction inventory, 2026-12-11 (G5)

Owner question: after the NB/WR2 pin, how often does a player keep pushing into a body he is not
blocking or tackling? Read-only. `node scripts/research/position-eval/obstruction-inventory.mjs
OUT.jsonl` (48 s, 210 MB, one process) at `4d9edf0`. Evidence: [sustained
episodes](../evidence/position-eval-2026-12-11/obstruction-episodes-4d9edf0.jsonl),
[summary](../evidence/position-eval-2026-12-11/obstruction-summary-4d9edf0.json) and the
[NB/WR2 per-tick witness](../evidence/position-eval-2026-12-11/nb-wr2-witness-4d9edf0.jsonl).

**Instrument.** The full-snap panel without its 2 duplicate split executions: 10 executions
(6 split, 4 `unified-local-possession-v1`). Contact pairs come from a shadow copy of
`World.collide` run on cloned bodies before the real step. The shadow's positions and velocities
match the real World on all 4,189 panel collision ticks (and all 1,736 control ticks), so every pair is an exact contact pair, not a
guess from changed state. Instrumented results and events equal plain runs. Definitions are
diagnostic, not football thresholds:

| Kind | Definition |
|---|---|
| Blocking contact | The pair is in a grip, or engages within 0.2 s |
| Tackling contact | A wrap, a tackle or sack event between them, or carrier against opponent |
| Incidental collision | Other contact, shorter than 0.25 s (gaps of 2 ticks or less merge) |
| Sustained unengaged obstruction | Other contact, 0.25 s or longer |
| Repeated steering into it | A player commands into the other body (cosine above 0.5, command above 1 m/s) on half or more of the ticks and in 2 or more strategic decisions |
| Navigation or recovery | After separation, speed back to 80% of the speed before contact within 0.5 s; "steered away" if his last decision in contact points away |

Observability is checked at the first contact: in view (190 degree cone and sightline from his own
heading) and in his own role memory (a view of the other player 0.6 s old or newer).

**Controls.** Jet sweep 1800 right, run twice. With fresher NB views, the NB/WR2 contact is found:
a one-tick collision at 3.608 s, then a sustained unengaged episode from 3.892 to 4.308 s with 3
NB decisions into WR2. (Between those, they stay within 5 mm of touching, so exact overlap splits
the pin in two.) The baseline has no NB/WR2 episode.

**Result: widespread, on both executors.**

| | Split (6) | Unified (4) | All (10) |
|---|---|---|---|
| Incidental collisions | 155 | 95 | 250 |
| Blocking contacts | 53 | 42 | 95 |
| Tackling contacts | 10 | 5 | 15 |
| Sustained unengaged episodes | 54 | 22 | 76 |
| With repeated steering into the body | 36 (6 of 6 executions) | 16 (4 of 4) | 52 (10 of 10) |
| Pushing players (player-executions) | 36 | 14 | 50 |

Pushing players, by group (67 pushing sides in 52 episodes): OL 33, DL 19, TE 4, DB 4, WR 3, RB 2,
LB 2. Unified pushers are only OL, DL and TE.

- **Duration:** median 0.56 s, longest 1.65 s.
- **Commanded against actual:** median command 3.21 m/s, actual speed 1.19 m/s, speed along the
  command 0.82 m/s. Median speed loss from before the contact: 0.53 m/s.
- **Who is pushed:** an opponent who is blocked by someone else, 24 sides (mostly a second blocker
  on a defender with no combination grip); a free opponent, 22 (12 while the pusher is himself
  engaged); a teammate, 21.
- **Observable:** the body was in view at first contact for 55 of 67 sides, and in own role
  memory for 40 (all 20 unified sides; 20 of 47 split sides).
- **Outcome:** 36 separate and recover; 5 separate without recovery; 15 are still in contact when
  the play ends; 11 were already slow before contact. Only 13 of 67 steered away before
  separation.
- **Outside the line:** receivers run their release through press defenders on the screen (WR1,
  WR2, WR3, 0.31 to 0.72 s, commanding about 9.4 to 10 m/s and moving 2.8 to 3.2 m/s); the LCB pushes the
  WLB, a teammate, for 0.77 s; the MLB pushes the RDT, a teammate; two RB runs push into their own
  guards; the WLB pushes the RT.

**Reading.** Unengaged body contact is not a modeled interaction. It is neither a block, a shed
nor a path choice. Players see the body, keep steering into it, and are held only by the collision
step. In the line this is often a second blocker or a rusher in traffic; in the open field it is
the NB/WR2 kind of pin. Some of this contact is normal football. The defect candidate is the
repeated steering into a visible body with no avoidance, release or engagement decision. The
counts are repeated events in 10 executions, not frequencies.

**Existing avoidance (for later reuse; nothing implemented).**

- Ball carrier: steps away from the nearest observed opponent within 3.2 yd
  (`carrierBrain`, `passing.js:2140`).
- RB open field: a lateral offset away from the closest observed defender ahead
  (`runner-policy.js:126-133`); an emergency lane switch when a defender is within 1.1 m ahead
  (`runner-policy.js:159-166`); lane scores from observed threats and support (`:64-87`).
- Blockers: an explicit combination request lets a second blocker grip an engaged defender
  (`withCombinationBlocking`, `World.engage` with `combination`). Since 2026-12-13 a split
  zone blocker skips a defender another, non-partner teammate has held for at least his own
  reaction delay, and takes the next level instead (`chooseBlockTarget`, `autonomous-run.js`).
  Before, 48 of 64 split inside-zone plays had a blocker stuck on such a defender for over
  0.43 s (up to 7.6 s); after, none. The unified executor already skipped held defenders.
  Regression: `test/zone-blocking-regression.mjs`.
- None of these applies to non-carriers or to teammates, and pursuit (`seek`) has none. All of
  them use delivered views, so a pursuer version could use the same information boundary.

**Stopped.** No steering, perception, collision, reach, rating or pin change. The affected SVG
cells (OT, OG, C, TE, edge, DT/NT, WR, RB, CB/NB, LB) were updated and rendered.

#### Matched executors and two contrasting witnesses (owner follow-up, 2026-12-11)

Owner recount on the 4 scenarios both executors run (screen and flood are split only): repeated
steering into an unengaged body, split 25 and unified 16 (inside zone man 8 and 1, inside zone
zone 6 and 2, slant flat man 6 and 3, slant flat zone blitz 5 and 10). Pushing sides: OL 19 and
11, DL 10 and 7, TE 1 and 2, RB 2 and 0, LB 1 and 0. Recomputed here from the committed evidence:
the same. Per second of play (collision steps at 120 Hz): unified is lower in 3 of 4 scenarios
and higher on zone blitz (2.19 against 1.04 per s).

Trace: `node scripts/research/position-eval/obstruction-inventory.mjs OUT.jsonl inside_zone:man:1`
and `... slant_flat:zone_blitz`, which add each pushing player's controller intents and reasons.
Both reproduce the committed counts.

| Witness | Phase | Split | Unified |
|---|---|---|---|
| Inside zone man | Before 2.11 s (unified whistle) | 6 | 1 |
| Inside zone man | After | 2 | 0 |
| Zone blitz | Before the catch (1.64 s split, 1.77 s unified) | 5 | 1 |
| Zone blitz | After the catch | 0 | 9 |

**Confound.** The inside zone plays differ in result: unified is tackled at 1.62 s for +0.9 yd,
split at 3.64 s for +7.1 yd. Part of the 8 against 1 is play length. In the shared window it is
still 6 against 1.

**Before possession changes, unified has fewer episodes. Candidate causes (not established):**

1. *Second blocker on a blocked defender.* The split zone block picks a defender in its track
   envelope from its own views, with no check for an existing block (`chooseBlockTarget`,
   `autonomous-run.js:532-563`). The RG and RT then push into a DT or edge that the C or TE already
   holds. The unified run block skips a defender who is engaged with someone else
   (`passing.js:1859`, using the tick engagement state). Note: that state is read from the World,
   not from the blocker's own views.
2. *Engaged drive direction.* An engaged split run blocker drives forward and sideways away from
   the lane at 2 m/s (`autonomous-run.js:998-1000`); the engaged LG drives into the LT for up to
   1.5 s (3 episodes). An engaged unified run blocker drives toward a point on its own track
   (`passing.js:1851-1855`).
3. The zone blitz pre-catch difference (5 against 1) is in pass protection, which both executors
   share in `passing.js`. It is not explained yet. The trajectories differ from the snap, so it may
   be path dependence rather than a mechanism.

**After the catch, unified has more. Source: the local possession roles (`localDispatch`).**
Engaged linemen in the support role keep driving 2 yd straight ahead ("maintain local block",
`passing.js:2388-2390`), and the RG and LG push into the C. A free TE in "support recognized
teammate" steers at the nearest seen threat within 4 yd (`passing.js:2391-2399`), which is an LDT
already blocked, so no grip forms. Engaged DTs in "shed opposing block" push toward their gap
(`passing.js:2335-2345`) into the C. On split, after the catch, these players take other branches,
and no episode starts.

**Correction (whole-play trace, 2026-12-11).** The paragraph above read the controller from the
intent label. Three labels are stale. By logged role dispatch, only 1 of the 9 post-catch
episodes comes from the support role (TE). The rest come from pre-throw pass-set and pass-rush
rules that keep running because 7 of 11 line players never confirm the catch. See
[whole-play audit section 6](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#6-first-application-slant-flat-vs-zone-blitz-seed-7-results-2026-12-11).

**Reading.** The architecture difference matters in both directions. Unified removes the split
run-blocking patterns before possession changes, but its post-possession roles create a new
pattern of their own. Neither executor has a body avoidance or "do not push a body you cannot
grip" rule. The gain is not proven to be from the architecture as such: candidates 1 and 2 are
specific controller rules that differ between the loops, and candidate 1 reads the World's
engagement state. Two witnesses and 4 matched scenarios are not a frequency estimate.

**Possible next discriminating checks (not started, one at a time):** run the split inside zone
with candidate 1's engaged-defender skip, or candidate 2's track-point drive, as a diagnostic
patch, and see whether its pre-possession episodes fall to the unified level; and trace one
post-catch unified lineman with the support role kept off the engaged path. No mechanism is
proposed for adoption.

### Player AI capability detail, 2026-12-11 (G5)

Technical detail behind the [visual player AI inventory](PLAYER-AI-VISUAL-INVENTORY.md), in the
format of the [QB cognition inventory](QB-COGNITION-INVENTORY-2026-12-10.md), which stays the QB
record. Engine read at `ed2301c`; line numbers are at that commit. Read only. It reuses the Liquid
AI records: [play audit format](LIQUID-AI-PLAY-AUDIT.md), [remaining component
sweep](LIQUID-AI-REMAINING-COMPONENT-SWEEP-2026-11-28.md), [causal
follow-up](LIQUID-STATE-CAUSAL-FOLLOWUP-2026-11-28.md), [cognition
clocks](INDEPENDENT-COGNITION-CLOCKS-2026-11-28.md) and [local possession
dispatch](LOCAL-POSSESSION-DISPATCH-2026-11-28.md). "Split" is `engine/autonomous-run.js` for
runs and `engine/autonomous/passing.js` for passes; "unified" is `passing.js` with
`unifiedScrimmage` and `localPossessionDispatch`.

**Result.** Every position perceives through the same delayed, view-limited memory, and decides on a rated
cadence. Most rating effects are on timing, body limits and contact. A few ratings also change
decision policy: BCV and AGI in the RB lane scores, PUR in some pursuit targets and AWR in the
punt fair-catch choice (table below). Position differences come mostly from the assignment and
the controller branch. There is no route, coverage (MCV, ZCV) or release rating in the schema.
On assigned (lab) calls, no diagnostic in the G5 panel logs a true-position source (see the
source count below).

#### Rating effects by kind

| Kind | Ratings and where |
|---|---|
| Decision timing | AWR (offense) or PRC (defense): reaction delay, decision cadence, run read delay (`autonomous-run.js:655`), ball recognition delay (`passing.js:2235`), post-possession pursuit delay (`passing.js:1748`); RB AWR read interval (`runner-policy.js:147`); PUR pursuit start delay on the unassigned legacy path only (`passing.js:2195`) |
| Decision policy | BCV (read skill weights observed threats) and AGI (cut cost) in the RB lane score (`runner-policy.js:83-84`); PUR lead scale in assigned turnover and fumble-return pursuit (`passing.js:1772`) and in legacy pursuit (`passing.js:1800`, `:2202`), but not in the assigned post-catch intercept or the split run-loop pursuit; AWR sets the punt fair-catch probability (`special-teams.js:465`) |
| Physical execution | SPD, ACC, STR, AGI body limits (`autonomous-run.js:282`); THA throw error (`passing.js:967`); KPW, KAC kick power and accuracy |
| Contact skill | RBK, IBL, PBK with STR (engagement); PMV, FMV, BSH (shed); TAK, STR against BTK, ELU, CAR (tackle and fumble); CTH with AWR (catch); PRC in deflection and interception chances (`passing.js:1358`); TAK tackle reach on special teams (`special-teams.js:727`) |

#### Shared machinery (all positions)

| Part | What it does | Rated? |
|---|---|---|
| Field of view | 190 degree cone for role memory (`perception.js:234`), receivers and defenders (`passing.js:60`); QB 220 degrees | No |
| Sightlines | Bodies on the line of sight block the view (`observationVisibility`, `perception.js`) | No |
| Reaction delay | 0.158 s + (70 - rating) x 0.0026, held to 0.12 to 0.30 s in role memory (`retro-cadence.js:33`, `perception.js:211`) | Yes, AWR (offense), PRC (defense) |
| Memory | Samples every 0.10 s per target (`RoleMemory`); projects the last view forward with its old velocity; confidence decays | No |
| Decision cadence | 0.22 s at rating 1 to 0.08 s at 99 (`retroDecisionInterval`, `retro-cadence.js:5`) | Yes, AWR or PRC |
| Knowledge | Own assignment, own route or landmark, formation alignment. No opponent play call | No |
| Possession recognition (unified) | Each player forms a local hypothesis of who has the ball from delivered views, then takes a role: support, pursuit, recover or assignment (`possession-recognition.js:64`) | Through the delay |
| Body limits | Top speed, force, drive and lateral acceleration scale with SPD, ACC, STR, AGI (`autonomous-run.js:282`) | Yes |
| Contact skill | Block engagement strength from RBK, IBL or PBK with STR (`passing.js:297`); shed hazard compares PMV, FMV, BSH with PBK or RBK (`passing.js:665`) | Yes |
| Tackle | Forced-fumble draw (TAK, STR, closing speed against CAR), then a finish draw (TAK against BTK or ELU, STR, closing speed) (`passing.js:1510`, `:1610`) | Yes |

#### RB

| | |
|---|---|
| Perception | Delivered views of the front through role memory (`rb-front` channel); views of threats after the catch |
| Knowledge | Called aiming gap, run side, check-release task, route |
| Decision policy | Shared runner policy (`runner-policy.js`): scores lanes from observed blockers and defenders, holds or switches a lane; a cut costs more for low AGI. Check-release: block a seen threat, else release (`check_release_read`). Carrier: steer away from seen threats (`passing.js:2151`) |
| Actions | Mesh, take the handoff, steer to the lane, cut, protect, release, catch, carry |
| Rating differentiation | AWR (read interval 0.075 to 0.16 s, delay, cadence), BCV (lane read skill), AGI (cut cost), CAR (fumble), BTK or ELU (break tackle), body ratings |
| Remaining limitations | Full-play lane choice is mostly not assessable (1 reasonable in 58). Ball security is only the fumble draw; no carry-hand or contact choice. Pursuit avoidance has no evaluator |

#### FB

| | |
|---|---|
| Perception | Same as RB. Lead blocker reads threats ahead of the seen carrier (`lead-block-threat`, `passing.js:1829`) |
| Knowledge | Lead or block assignment |
| Decision policy | Lead block: nearest seen threat ahead of the carrier (`leadRunBlock`, `passing.js:1809`) |
| Actions | Lead block, protect, route, carry |
| Rating differentiation | RBK, IBL, STR, body ratings, AWR |
| Remaining limitations | No FB slot in any graded panel. `lead_block_target` is graded but not exercised |

#### WR and TE (receiving)

| | |
|---|---|
| Perception | Ball flight through their own ball memory (190 degrees, 55 yd, `passing.js:2080`); defender views through role memory |
| Knowledge | Own route points (`routes.js`), screen release, block task |
| Decision policy | Run the route points in order; after an observed throw, steer to the estimated catch point (`receiver_ball_read`); contest only a recognized ball |
| Actions | Release, route steps, adjust to the ball, catch, block, carry |
| Rating differentiation | Body ratings shape the route path; AWR (delay, cadence); CTH with AWR in the catch chance (`contact-attempts.js:62`); RBK for blocks |
| Remaining limitations | No route rating: all receivers run the same route points, so route quality differs only by body limits. No leverage or release choice against press. No route evaluator. Catch contest fired 2 times in 34 responsibility rows |

#### TE (blocking) and OL (LT, LG, C, RG, RT)

| | |
|---|---|
| Perception | Pass protection: seen rushers in the protection area (`protection_target`, memory). Run: named or zone-track target from memory (`shared_run_block`, `passing.js:1860`) |
| Knowledge | Block, zone block, pull, combination or protection area |
| Decision policy | Rank opposing targets (`rankBlockTargets`, `passing.js:550`), engage a seen target, hold the landmark when none is seen. Authored combination blocking for a shared first-level threat (`withCombinationBlocking`) |
| Actions | Pass set, engage, drive, release to the second level, pull. C: physical snap (`resolvePhysicalSnap`) |
| Rating differentiation | PBK, RBK, IBL with STR (engagement), body ratings, AWR. The snap has no rating |
| Remaining limitations | Engaged decisions are a fixed drive or hold; the independent rubric skips them (35% to 40% of OL decisions). No leverage, hand or recovery choice. Pull and combo have no unified witness. Snap accuracy is not modeled as a skill. Free protectors: target choice ignores held rushers, and there is no path around a teammate's block ([interaction layers](#interaction-layers-2026-12-11)) |

#### DL (LEDGE, LDT, RDT, REDGE)

| | |
|---|---|
| Perception | QB through memory or a landmark (`pass_rush_read`); run carrier through local recognition (unified) or the run read (split) |
| Knowledge | Rush lane (inside or outside), gap |
| Decision policy | Pass: rush the seen QB, keep outside leverage on an outside lane (`rushPasser`, `passing.js:1692`). Unified run: attack the gap landmark "without reading the opponent play call" (`passing.js:2214`), then after recognition fit or pursue (`local_front_fit`). Split run: gap fit after a PRC read delay (0.16 to 0.35 s, `autonomous-run.js:655`). Engaged: try to shed, push toward the gap |
| Actions | Rush, fit, shed, pursue, sack on contact, tackle |
| Rating differentiation | PMV, FMV, BSH (shed), TAK, STR, body ratings, PRC |
| Remaining limitations | No rush move choice; the move ratings act only in the shed hazard. No contain evaluator. The rubric skips 54% to 66% of DL decisions as engaged. No NT or base-front slot in the panel |

#### LB (MLB, WLB)

| | |
|---|---|
| Perception | Role memory; run read; ball flight (recognition delay from PRC, 0.08 to 0.30 s, `passing.js:2235`) |
| Knowledge | Gap fit, man target, zone landmark, blitz lane |
| Decision policy | Fit the gap or attack a seen threat (split `front_fit`; unified after recognition); man: track the seen target or search from the assigned landmark; zone: hold the landmark and break on the seen ball; pursue with a PUR lead |
| Actions | Fit, cover, blitz, break on the ball, contest, pursue, tackle |
| Rating differentiation | PRC (reads, recognition), PUR (pursuit lead and delay), TAK, STR, BSH, body ratings |
| Remaining limitations | On unified runs, LBs that start in man or zone fit only after recognition (MLB had 0 unified fit samples). No coverage rating |

#### CB and NB

| | |
|---|---|
| Perception | Man target through memory (`man_coverage_tracking`); ball through own ball memory; carrier through run support views |
| Knowledge | Man target slot, zone landmark, run support responsibility (force, alley, deep) |
| Decision policy | Man: follow the seen receiver, search from the landmark when unseen; zone: landmark, then break on the seen ball; run support: open-field intercept to a lead target from the seen carrier (`run_pursuit_geometry`) |
| Actions | Cover, break, deflect or intercept, force, pursue, tackle |
| Rating differentiation | PRC (recognition, and in the deflection and interception chances, `passing.js:1358`), PUR, TAK, body ratings |
| Remaining limitations | No MCV or ZCV, so coverage skill differs only by PRC and body. No leverage evaluator. The jet sweep NB near miss is reproduced (0.853 m against a 0.727 m reach). The cause is not established: with fresher views the closest approach is 0.782 m, still a miss ([pursuit revisit](ROLE-TRAJECTORY-AUDIT-2026-11-30.md#revisit-2026-12-11-g5)) |

#### S (SS, FS)

| | |
|---|---|
| Perception | As CB |
| Knowledge | Deep or underneath zone, alley or deep run support |
| Decision policy | As CB; deep support keeps depth until the carrier passes the first level |
| Actions | As CB |
| Rating differentiation | As CB |
| Remaining limitations | No threat-priority logic beyond the zone landmark and the seen ball. Deep responsibility has no evaluator |

#### Special teams

| Position | Perception and decision | Rating differentiation | Remaining limitations |
|---|---|---|---|
| K, P | Aim at a target (`special_kick_aim`); no in-play decision | KPW (power), KAC (accuracy) (`special-teams.js:252`, `:1006`) | Intended against actual flight is not graded per kick |
| LS, holder | Ordered snap, hold, release | None | No delivery accuracy model |
| KR, PR | Own ball memory (`ratedReactionDelay`, `special-teams.js:303`); fair catch; return lane from seen threats | CTH, AWR (catch, fair catch), body ratings | Thin graded samples |
| Coverage | Lane, then pursue the seen returner | TAK (tackle reach, `special-teams.js:727`), body ratings, AWR | None in the graded panel |
| Return blockers | Engage a coverage player | RBK, IBL, BSH, STR | No evaluator |

#### Reads of true positions

Source count, G5 panel (6 scenarios, both runners, every diagnostic with a `source` or
`target_source` field): 0 live-truth sources. All 616 `possession_pursuit` decisions log
`delivered_carrier_estimate`: on assigned calls, post-catch, turnover and fumble-return pursuit
go through `observedCarrierPursuit` (`passing.js:1746`), which steers from the delayed carrier
estimate. Assigned zone defenders face a pocket landmark (`passing.js:2279`), not the QB.

The true-position branches exist only on the unassigned legacy path. They are labeled in their
diagnostics:

| Where | What |
|---|---|
| `passing.js:2195-2207` | Legacy post-catch pursuit from the true carrier (`live_carrier_truth`) |
| `passing.js:1800-1804` | Legacy turnover-return pursuit from the true carrier (`live_carrier_truth`) |
| `passing.js:2315` | Legacy zone defender faces the true QB position |
| `passing.js:858`, `:1705`, `:1975` | QB read, rush target and protection read (`live_truth`, `live_qb_truth`, `live_rusher_truth`) |
| Special teams | Global lifecycle phase for scheduling (causal follow-up); scheduling only |

#### Gaps against the evaluation framework

1. Rated decision policy exists only for the RB lane score, some pursuit leads and the punt
   fair catch. Elsewhere, a high and a low rated player choose the same way when they see the
   same thing; ratings change only when and how well they act.
2. Engaged players (OL, DL) have a fixed engaged policy and no evaluator.
3. Receivers have no route or release skill; defenders have no coverage skill.
4. Positions with no witness: FB, NT, base-front LB, pull, return blockers.

5. Interaction is one control step for non-carriers: choose a target, steer straight at it.
   Path feasibility, engagement and recovery are not separate decisions (next section).

No change is proposed here. Owner direction of 2026-12-11: report before further
implementation.

#### Interaction layers, 2026-12-11

A player's interaction with another body has four layers. The engine has them to different
degrees, and a repair in one does not repair the next. Source at `5e73339`; evidence is
existing, not new runs.

![Interaction layers](../diagrams/interaction-layers.svg)

| Layer | What exists now | Gap |
|---|---|---|
| Target selection | From delivered views. Protection ranks threats by distance to the pocket and the blocker (`rankBlockTargets`), with no occupancy term; run blocks use named or zone-track targets; pursuit aims at the delayed carrier estimate; routes are fixed points | Free protectors pick held rushers (finding A). Receivers have no release choice |
| Path feasibility | None for non-carriers: `seek` steers straight at the target point. Only the carrier (`carrierBrain`) and the RB lane policy (`runner-policy.js`) steer around observed bodies | Nobody checks whether the straight path runs through another player |
| Physical engagement | `World.engage` grips within r + r + 0.15 m, refuses an engaged defender unless the block is a combination; `resolveBlockRequests` picks a free ranked rusher already in range; sheds by rated hazard; tackles by reach | Unengaged contact is only the collision step: no hand fighting, release or give-way |
| Recovery | Shed cooldowns (blocker 0.7 s, defender 0.35 s). No re-route after contact | 36 of 67 pushing sides recover speed; 13 steer away before separation |

**Three witnesses, one shared gap.**

- *Protection witness, free LG ([section 9](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#9-mechanism-a-free-protectors-steering-into-held-bodies-2026-12-11)).*
  Target selection is the visible fault: LG targets LDT, held by C, for 2.15 s. Arm A1 fixes
  the choice (free RDT targeted 0.9 s). The path to RDT runs through C, LG stays at about
  2 m/s, and RDT sacks at 2.66 s in every arm.
- *Jet sweep, NB into WR2 ([obstruction inventory](#obstruction-inventory-2026-12-11-g5),
  [pursuit revisit](ROLE-TRAJECTORY-AUDIT-2026-11-30.md#revisit-2026-12-11-g5)).* Target
  selection works. Fresher views change the aim, the new path meets WR2 at 3.61 s, and the NB
  drives into him; closest approach to the runner 0.782 m against 0.727 m reach.
- *Receiver release against press (obstruction inventory; protection witness).* There is no
  release choice, and the route runs through the CB: commands of 9.4 to 10 m/s, actual
  2.8 to 3.2 m/s, contact 0.31 to 0.72 s on the panel and over 1 s on the witness.

In all three, the player sees the other body and has no step between choosing a target and
contact that asks whether the straight path is open. Some contact is normal football. The
missing capability is cross-role; a fix inside one position's target rule does not reach it.
No navigation mechanism is proposed or started (owner, 2026-12-11).

## Deliverable 3 — execution-path inventory and minimal consolidation plan

### Actual source routing

The ordinary reference [simulator at 2e8b5a5c](https://github.com/micahp/gridiron-physics/blob/2e8b5a5c/engine/autonomous/simulator.js#L123) exposes a run/pass dispatcher. The candidate's public [simulator.js](../../engine/autonomous/simulator.js#L137-L235) validates the call, computes research admission and dispatches as follows:

| Path | Actual entry and destination | Dependency / reason to retain |
| --- | --- | --- |
| Ordinary / nonresearch | simulateAutonomousPlay → executeSplit → simulateInsideZone or simulatePassPlay → toResultRecord → reconcileResult | Legacy contract and frozen comparison; not interchangeable with admitted lab modes |
| Expanded split compatibility | same dispatcher with lab call outside unified admission; labels split-compatibility + reason | Supports expanded diagrams/packages beyond narrow unified admission; actual supported cells still need evidence |
| Admitted unified | simulateAutonomousPlay → executeUnified → scenarioFromCall with pass/assigned conversion → simulatePassPlay(unifiedScrimmage, localPossessionDispatch) → record/reconciliation | Shared run/pass world for admitted calls; timed QB release default |
| Historical unified v0 executable | The cedea53 tree (a worktree at `cedea53`, server `lab_play` or in process); records in `data/research/unified-scrimmage-server-cedea53/` | The only source of historical v0 parity. Reproduces its recorded hash on the representative call. Hashes kept, never regenerated |
| Mutable v0 configuration | simulateFrozenUnifiedScrimmage → executeUnified(localPossessionDispatch=false) on current code | A configuration comparison, not the historical executable. Diverges from the cedea53 record at `899edf6` and four later commits ([section 8.6](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#86-r1-review-closure-5e73339)); never default |
| Physical-action arm | simulatePhysicalActionScrimmage → admission → executeUnified(localPossessionDispatch=true, qbPhysicalAction=true) | Experimental release arm; not default |
| Special teams | simulateAutonomousSpecialTeams → separate World lifecycle/result | Different kick/return/recovery rules; share lower-level mechanics, not forced into scrimmage loop |
| Research viewer | web/autonomous-playbook.js buildViewerCall → same public simulateAutonomousPlay with inspect callback → trajectory/events | Existing viewer test compares inspected vs direct result; human input/interactive execution not established |
| Historical Film Room | historical replay/renderer and physics tests | Different input contract, not autonomous forecast execution; do not treat replay as proof of autonomous AI |
| LP direct game execution | historical LP bridge _check_engine / build_call / GridironSession.play → pinned engine → map_scrimmage_result → reducer/accounting | Separate process/runtime and contract gates; actual current branch/pin not verified here |
| LP portable packs | historical frozen model-family packaging path | Preserve immutable artifacts; do not create pack compiler by default |

Unified gate: lab v1, assignments, singleback_11, nickel_over/nickel, shared_snapshot, exact legal placement, retro behavior. Inside zone requires under-center and exact matching diagram; assigned shotgun pass admits slant_flat, rpo, play_action, play_action_control, slant_flat_double_primary for supported man/zone/blitz shells. Play-action outside admission throws; admitted failure is never retried on split. See [admission lines 195–228](../../engine/autonomous/simulator.js#L195-L228). Expanded split and unified are not equivalent. The [playbook capability test](../../test/autonomous-playbook-capabilities.mjs#L5) explicitly imports split as its simulator; do not claim those tests prove unified coverage.

Shared source already includes World/ball, formation alignment, RoleMemory, runner-policy, scrimmage-mechanics, contact-attempts, carrier rulings and result reconciliation. Reuse these; identify differences at the remaining controllers and phase boundaries before extracting anything. Known duplicate semantics include blocking selection, pursuit/tackle/recovery, scheduling/perception cadence and possession dispatch. The split-path QB evaluation timer and movement timer are different constraints; the unified path still has its authored timed release control. These are evidence of coupled policies, not a mandate to rewrite QB AI.

### Consolidation sequence (no code changes authorized by this report)

1. Make a call/contract coverage matrix **from the existing manifest and actual callers**, one row per representative concept/package/front/mode. Record exact assignment equality, chosen kernel, admission reason, status, reconciled result and unsupported cells. Begin with existing inside-zone, slant-flat, power, jet, screen and play-action fixtures; no exhaustive Cartesian product. Stop once each required path and incompatibility has a witness.
2. Isolate full-game scoring failures first. Preserve ordinary and archived controls. If a concrete defect crosses two executors, share the existing smallest mechanism with matched positive/negative tests; do not delete either loop just to reduce LOC.
3. Widen unified admission one proven necessary concept at a time only if actual split vs unified runtime evidence, role/ownership/rules/replay gates and LP bridge compatibility pass. A legal play outcome can differ; compare invariants and opportunity quality, not identical yards. Keep unsupported calls fail-closed. Do not bypass exact assignment admission or force production onto a research config.
4. Retire a path only after actual callers have migrated, required capabilities and contract compatibility are proven, archived comparison artifacts remain reproducible and the full-game quarantine is cleared. If shared helpers already solve the problem, stop without a full merge. The architecture target is one authoritative mechanism per responsibility where justified, not one giant loop.

## Deliverable 4 — integration blocker register and server handoff

Priority follows existing quarantine and roadmap; do not launch all work simultaneously. Blocker severity is not an estimated probability or performance ranking.

| ID / priority | Concrete issue and evidence | Next task / owner | Stop or acceptance criterion |
| --- | --- | --- | --- |
| G0 P0 | Full-game scoring extremes at rejected revisions; attribution missing | LP/server: recover original LV–CLE 300025 and TEN–JAX 300081/086/095 records and immutable inputs; run existing isolation protocol | Every point and possession explained; first divergent mechanism isolated or precise evidence gap recorded. No scoring clipping or reroll |
| G1 P0 | Historical spot accuracy reported 79/124 vs 90% gate | GP/server: original failed spot witnesses, separate physical whistle/forward progress from historical replay mismatch | Original gate resolved with correct facts or explicit owner-approved replacement of invalid metric; never warp ball/carrier to match history |
| G2 P0 | Cross-role ball lifecycle: screen tips ~1–1.5 m after release; flood/smash ball reads absent in some cases | GP/server: one existing screen and one flood witness, trace first contact identity, release geometry, receiver recognition, contest eligibility and ordered possession events | Identify actual cause/responsible role or falsify candidate; no QB blame by incompletion; fix only demonstrated defect |
| G3 P0 | Candidate LP compatibility not established; prior exact/integer and roster admission errors | LP/server: use pinned historical bridge/control and inspect current branch; verify one real immutable named-game call through lineup, family selection, engine, result and reducer | Valid identities/ratings, correct admitted kernel, engine provenance, reconciled result, exact legal state and accounting; no arbitrary pin bypass |
| G4 P1 | Old negative-control seed 0 now catches | GP: preserve original seed and compare first divergent aim/possession facts; test new seed 10 and original positive witness | Original evidence retained, possession search/observation/steering invariants pass; result change explained rather than hidden |
| G5 P1 | Expanded concepts depend on split; all-position coverage incomplete | GP: representative coverage matrix and role graders using existing fixtures | Each required path has source and actual runtime witness or explicit unsupported/unexercised label; no new mechanics solely to fill a table |
| G6 P1 | Actual viewer/control/headless parity unverified | Desktop/server as appropriate: existing viewer test and one actual rendered interaction; identify input ownership and replay vs playable distinction | Same mechanics for equivalent inputs; no renderer changes to outcome; report unimplemented controls separately |
| G7 deferred | QB stale-view uncertainty, availability inference, gate/cadence, future coverage/placement research | Preserve research checkpoint | Reopen only with named system blocker and approved bounded experiment; no automatic implementation |

### Register status updates

**G2, 2026-12-11 (GP, this host).** Scoped diagnostic finding, accepted by the owner. Not a
validation of the whole cross-role ball lifecycle. Detail: [QB experiments, section 8, G2
trace](QB-AIM-EXPERIMENTS-2026-12-10.md#g2-trace-of-2026-12-11-audit-blocker-g2).

- Screen seed 6000 (split): the first contact is a valid body tip by the unblocked left edge
  rusher (contact 1.69 m, body bound 1.96 m). The QB's delivered estimate put that rusher
  2.09 m along and 0.42 m off the throwing line (truth 2.03 m and 0.37 m, evaluation only).
  The lane estimate skipped the defender nearest the receiver, so it gave lane 0. Fixed on
  the candidate branch: lane 0.53, utility 1.04 (threshold 0.62). The same throw, tip and
  interception follow. No weight, threshold, throw height, accuracy or contact rule changed.
- Flood seeds 6001 and 6005: the back is in his check at the release and free at arrival
  (section 10), so this is not an availability failure. The ball is deflected at the catch
  point by the rusher who was next to the back.
- Verification: `test/autonomous-lane-risk.mjs` recomputes the lane from the QB's delivered
  estimates on every decision tick, with an obstructing and an off-lane nearest-defender
  witness on each of split and unified. It fails on the original engine. `test:autonomous`
  passes. rb_screen and flood were added to the full-snap role panel; it passes with no
  findings. `test:physics`: 4 of 5 files pass; the only failure is the known
  historical ball-spot defect (79 of 124), unchanged (G1).
- Unresolved: lane judgment and release height over a near seen rusher (QB, paused); the
  contest at the catch point on flood (separation at arrival, receiver ball recognition,
  defender contest); catch contest and tackle contest are not exercised by the new panel
  rows; body tips have no role check of their own; other screen seeds not traced. Stop G2
  here.
- Owner decision, 2026-12-11: the scoped lane-estimation repair (`732d89e`) is accepted on
  the candidate branch. The unchanged screen interception is not a failure of the lane
  correction. QB work stops. The ball-lifecycle limitations and the unexercised
  responsibilities above stay open; this acceptance does not close them. No repin.

**G1, 2026-12-11 (GP, this host).** Diagnostic only; gate still red at 79 of 124. Detail:
[Film Room record, G1 section](FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md#g1-diagnosis-of-the-historical-ball-spot-gate-2026-12-11).

- The gate measures historical reconstruction accuracy on `engine/play.js`, not prospective
  officiating. That engine spots the ball at the whistle; it has no forward-progress rule.
- Of the 45 original failures (preserved as evidence): 35 motion (the forward-progress spot
  also misses), 8 spot rule, 2 without a wrap. A forward-progress spot fixes 8 and breaks 8,
  so the gate stays at 79.
- Most motion misses start the wrap early: a designated tackler may wrap within 2.6 yd of
  the recorded spot (`play.js:305-309`) while the gate allows 1 yd. 13 of 22 early wraps are
  inside that window; 9 start more than 2.6 yd short and are not traced.
- Unresolved, owner decisions: keep this as a reconstruction gate or replace it; a
  forward-progress spot for officiating, judged on its own witnesses; trace the 9 far-early
  wraps. No warp, no spot edit, no gate change.
- Owner decision, 2026-12-11: G1 is deferred until further instructions. The gate stays red
  at 79 of 124. The preserved failure witnesses and the diagnosis stay as they are.

**G5, 2026-12-11 (GP, this host).** [Position evaluation
inventory](#position-evaluation-inventory-2026-12-11-g5) and [grader
corrections](#grader-corrections-2026-12-11-g5). The full-snap test records the actual
executor. 6 distinct scenarios, 12 executions (2 duplicate split executions), 10 distinct
scenario and executor pairs (6 split, 4 unified); 0 hard failures, 0 questionable grades.
Tackle and forced-fumble draws are now contract-checked on both loops, failed draws included;
unified run blocks, landmark gap fits, engaged sheds and possession roles have their own
contract checks, each with forged negative controls. These are newly exercised contract checks,
not a gameplay or intelligence change. The panel logs no live-truth source on assigned calls.
The NB near miss is reproduced; one fresher-view counterfactual narrows it (0.853 to 0.782 m)
but does not remove it, so its cause is not established. Engine output unchanged (20 of 20 runs). Open:
engaged-block quality, routes, open-field pursuit near the line, FB, pull and NT slots. The
player AI detail is in [player AI capability detail](#player-ai-capability-detail-2026-12-11-g5).
Stopped; no further grader or fixture work started. [Obstruction inventory](#obstruction-inventory-2026-12-11-g5): 52 episodes of repeated
steering into an unengaged body in all 10 distinct executions, both executors, 50 player-executions;
mostly OL and DL, also WR, DB, LB and RB. The affected cells of the [visual inventory](PLAYER-AI-VISUAL-INVENTORY.md)
SVGs were updated at `ed2301c` and checked in a headless Chromium render (no clipped or
overlapping text).

**Register reassessment after the whole-play work, 2026-12-11 (GP, this host).** Gameplay
research stops here (owner). Status from committed evidence; nothing re-run for this entry.

| ID | Status now | Change from this work |
|---|---|---|
| G0 P0 | Open. LP/server task; no new evidence on this host | None. Still the first system blocker under the scoring quarantine |
| G1 P0 | Deferred by the owner; gate red at 79 of 124 | None |
| G2 P0 | Scoped lane repair accepted; catch-point contest and body tips open | None |
| G3 P0 | Open. LP/server task | None |
| G4 P1 | Open; not exercised in this work | Related gate defect found: the local-possession verifier compares the mutable v0 configuration with cedea53 records, so its frozen check fails on every play since `899edf6`. A unified candidate cannot pass that gate as defined |
| G5 P1 | Open | R1 candidate kept, full suite not run at `5e73339`. Mechanism A: four patches preserved, none implemented. New cross-role finding: no path feasibility for non-carriers ([interaction layers](#interaction-layers-2026-12-11)). Position-specific optimization cycles stopped |
| G6 P1 | Open | None |
| G7 | Deferred | None |

**Candidate entry, not added (owner decision).** Cross-role path feasibility: non-carriers
steer straight into visible bodies (protection, pursuit, receiver release). It is an
all-position interaction defect in the sense of the stopping rule, but any mechanism needs the
prior-art step first. No navigation work is started.

**Reading for the next selection (no task selected).** The P0 blockers G0 and G3 are LP and
server work and stay first. On this host, the open items that block verification, not
gameplay, are the frozen-control gate definition (historical executable against a labeled
configuration baseline, G4) and the full suite at `5e73339` for R1 (G5). Path feasibility is
the largest gameplay interaction gap found, and waits for an owner decision.

### LP boundary — source-based historical trace, current integration unverified

At LP [fc75328](https://github.com/micahp/legendarypicks/commit/fc75328bba317eb4c68177ac588dbe3ea0f662f1), [gridiron_bridge.py](https://github.com/micahp/legendarypicks/blob/fc75328bba317eb4c68177ac588dbe3ea0f662f1/scripts/nfl_sequence/gridiron_bridge.py#L174) checks engine identity, build_call (261+) constructs validated calls, _validate_result (388+) requires reconciliation, GridironSession.play (524+) executes the request, reduce_result (579+) maps state. [autonomous_game.py](https://github.com/micahp/legendarypicks/blob/fc75328bba317eb4c68177ac588dbe3ea0f662f1/scripts/nfl_sequence/autonomous_game.py#L577) prepares personnel-first calls, commits participation only on appropriate actual execution, maps scrimmage results (631+) and has separate special teams/tries (1205+, 1553+). This is the inspected historical source boundary, not a statement about the current LP pin or a live end-to-end test.

For G0/G3 follow the [existing isolation protocol](FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md), including frozen references, original inputs and engine revisions, independent score/clock/accounting gates and exact vs integer separation. The referenced LP score-inspection script was not available at dev in this audit (404); locate the correct branch/server path before scheduling it. The historical [LP execution-route report](https://github.com/micahp/legendarypicks/blob/ad09f52edd6325a96babcd06d027344b61f06933/docs/research/V1-COMPLETE-EXECUTION-ROUTE-EVALUATION-2026-11-30.md) documents failures and later exact-placement recoveries. Do not treat old failures as still present at current LP head without verification. Do not conflate legal full games with plausible score distributions.

### Proposed assignments and bounded workflow

- **LP/fast host:** G0 first, with G3 input/provenance checks. Use existing saved traces before new compute. If missing, report exact missing file/hash and use the smallest same-input reproduction authorized by the owner. Do not run a broad seed batch.
- **GP/slow host:** G1 or G2, whichever original witness is accessible and directly actionable; one independent repair at a time. Run focused existing controls; then mandatory suites. G4 follows only if relevant to changed runtime or release.
- **Desktop/reference research:** G6 one representative rendered interaction; optional existing Madden reference work does not block P0 repair.
- **Reviewer:** inspect actual source and committed evidence, compare the result with this register, update the existing roadmap capability statuses. Do not accept an agent's report as independent runtime verification.

Do not assume host assignment or availability is live. Each task must name a revision, failing witness, baseline, decision metric, legal/causal gate, budget and stopping condition. Start 1–4 matched plays per arm; widen to 8–16 only for an unresolved hypothesis or existing mandatory gate. Full-game acceptance uses its existing protocol, not these sample counts. At handoff report what was not exercised, exact failed checks, evidence paths, resource usage if measured, and whether to stop or continue.

## Independent LP product delivery (separate from engine acceptance)

The owner defined two season outcomes: correctly predict the Super Bowl winner and enable head-to-head playoff-bracket competition. This is not a mandate to change LP from this branch. Keep winner forecasts on frozen, cutoff-safe inputs and report probabilities and subsequent scoring separately. Deliver bracket competition without making it dependent on the candidate engine or perfect QB cognition. LP owns product design and any permitted competition/payout implementation. Current bracket feature status, legal/payment requirements and deployment are not assessed here; no claim of delivery.

## Audit coverage and limitations

Inspected the candidate simulator dispatch and admission, run/pass controller entry points and selected responsibility functions, World and shared helper imports, schema/result boundaries, role grader, native fixture definitions, viewer adapter/test, special-team test, prior reports, ordinary simulator and historical LP bridge/game boundary. This is a targeted source inventory, not a line-by-line adversarial audit of every controller or every possible call; statuses reflect that limitation. No native Node, browser, emulator, server or LP full-game execution in this review. No new runtime measurements. Prior test results are attributed to existing reports, not independent reruns. Current LP head, live production engine, actual saved host traces, complete playable-input path and all possible assignment cells remain unverified. No engine changes or production admission. Use the report to select the next bounded task, not to spawn seven new research projects.

## Follow-up: full-game runtime coverage (2026-12-17)

The capability inventory in
[ENGINE-BENCHMARK.md, Full-game integration investigation](ENGINE-BENCHMARK.md#full-game-integration-investigation-2026-12-17)
records, for each formation, concept, front, coverage and special-teams kind, whether it is implemented in the
engine, sent by the LP bridge, chosen by the coach, seen in saved full games and validated end to end. It also
records the executor, placement mode and policy flags that the Week 14 compare actually used.
