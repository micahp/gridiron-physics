# Engineering case study — QB research, diminishing returns, and system-level progress

**Date:** 2026-12-11  
**Audience:** All coding, research, review and server agents working on Gridiron Physics and its Legendary Picks integration.  
**Status:** Owner-requested retrospective and development operating guidance. Research checkpoint: `06c46f5` on `candidate/engine-changes`. This is not an engine admission, deployment, or authorization to run another experiment.

## Executive decision

We are building a football game, not a quarterback. The objective is coherent autonomous all-22 football with meaningful player differences, shared physical interactions, legal outcomes, and usable playable/headless execution. Madden 64 is the immediate qualitative gameplay reference; later fidelity and NFL-equivalent prediction are separate questions. A believable player does not need to be an optimal player.

Pause further QB feature expansion at the current research checkpoint. Preserve the implemented anticipation improvement, the open findings and failed alternatives. Reopen specific QB work only when the system-level review establishes that it is a material blocker or the highest-value next task. Do not treat the outstanding research questions as a checklist that must be exhausted before moving on. Mandatory correctness and release gates still apply.

The existing [roadmap and ten-dimension completeness rubric](../../ROADMAP.md#current-evaluation-and-delivery-decision--2026-11-30) already define the system objective. Update that capability map and use it; do not build a second roadmap or invent a new maturity score. The [full-game scoring quarantine](FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md) remains binding.

## 1. How we got here

The investigation began with concrete football behavior problems: disproportionate WR2 targeting, artificial ordinal release timers, blocked play-action, and poor receiver anticipation. It was legitimate to investigate these mechanisms. Earlier [progression and play-action research](QB-PROGRESSION-PLAY-ACTION-2026-11-28.md) showed that a timer could suppress a better observed option; a 1,536-arm experiment targeting WR2 every time did not prove intelligence or diversity.

Subsequent work progressed from full-flight lead to route-aware anticipation, from narrow seed-heavy panels to distinct situations, then to memory uncertainty, check-release availability, awareness/cadence, and evaluation methodology. The detail is valuable, but every new question opened another research direction. A local investigation was starting to become an indefinite subsystem project while the larger football engine still had unresolved interaction and integration defects.

There is no measured total person-hour, wall-clock or compute-cost accounting for the entire investigation. The evidence below is a concrete record of scope, not an invented cost estimate. Counts are overlapping panels and must not be summed as independent evidence.

| Checkpoint | Work and result | Disposition |
| --- | --- | --- |
| [943a7d4](https://github.com/micahp/gridiron-physics/commit/943a7d4) | Full-flight lead on the supported assigned paths; aim matches the intended formula | Preserve as a correctness improvement, not proof of better football decisions |
| [8ea05af](https://github.com/micahp/gridiron-physics/commit/8ea05af) | Route anticipation experiments, cognition inventory, movement comparison; initial 360-play panel represented about 11 distinct situations | Preserve research; reject compulsory head-turn, target fixation and arbitrary off-route cutoff |
| [21c0f4f](https://github.com/micahp/gridiron-physics/commit/21c0f4f) | Change 4 collision correction already present; reported regression witnesses include 176 historical plays | Close duplicate port; ball-spot failure remains separate |
| [f0e96d8](https://github.com/micahp/gridiron-physics/commit/f0e96d8) | 576 plays, 540 throws, 503 graded throws, 297 distinct graded states; 540/540 recorded pre-release comparisons matched. Simple route lead: median error 2.66 to 1.47 yd, mean 3.00 to 1.94 yd | Choose simplest predictor; no numerical deceleration model |
| [1e97b97](https://github.com/micahp/gridiron-physics/commit/1e97b97) | Implemented simple called-route anticipation with endpoint stop; native formula test on both pass paths; agent reported autonomous suite pass | Retain candidate, not production admission |
| [7af910d](https://github.com/micahp/gridiron-physics/commit/7af910d) | 1,531 estimates from 128 decision ticks; current uncertainty covers only 10% of errors at 0.5–0.8 s; kinematic candidate covers 100% in that bucket | Archive candidate; reachable bound is not expected error, and suppressing throws is not an acceptance metric |
| [b90de78](https://github.com/micahp/gridiron-physics/commit/b90de78) | 64 situations, 92 graded decision ticks; projected-threat availability estimator 84/92 correct; always-available baseline also 84/92 | Archive research; compare both classes and existing assignment contract before adopting |
| [9771374](https://github.com/micahp/gridiron-physics/commit/9771374) | 72 plays across AWR levels; 15/18 split-path throws per level occur at first evaluation after fixed gate; gaze is not read depth | Known architectural limitation, not an instruction to add another timer |
| [06c46f5](https://github.com/micahp/gridiron-physics/commit/06c46f5) | Corrected QB metrics; same-time observation comparisons and future-time anticipation comparisons separated | Preserve methodology across all roles |

Source records: [QB aim experiments and evidence](QB-AIM-EXPERIMENTS-2026-12-10.md), [cognition inventory](QB-COGNITION-INVENTORY-2026-12-10.md), [collision comparison](MOVEMENT-OVERLAP-COMPARE-2026-12-10.md), [committed JSONL evidence](../evidence/qb-aim-2026-12-10/), and [experiment scripts](../../scripts/research/qb-aim/). Reviews inspected source and selected committed evidence; they did not independently rerun the engine. The expanded 297-state comparison was shadow-only; its simple predictor improved 191 states, tied 70, worsened 36 (independently recalculated from JSONL). The recorded state hash is not exhaustive controller-state equivalence. A rerun was interrupted by low host memory; the known historical ball-spot check remains red (reported 79/124). Seed 0 in the possession negative control changed behavior and was replaced by seed 10; retain the original as a regression witness and diagnose the divergence rather than hiding it. None of these results establish full-game readiness or Madden parity.

## 2. The central evaluation correction

The owner repeatedly corrected both the coding agent and reviewer: a positive play does not demonstrate good QB AI; a negative play does not demonstrate bad QB AI. Evaluate the individual against controllable responsibilities and information actually available at the decision. A QB controls his perception and use of information, choice, timing, intended placement and athletic execution within his abilities; he does not control the receiver's catch, defender's response, or eventual outcome.

Keep formula conformance, same-tick observation accuracy, receiver-position anticipation at expected arrival, anticipated receiving availability and risk, intended placement, and actual delivery separate. Spatial prediction error is not completion prediction, play success or game-winner forecast skill. An accurate estimate of receiver center does not establish that it is the best aim point. Do not compare a current separation estimate with a future separation and call that future prediction accuracy. Ground truth is evaluation-only.

Flood/smash and screen illustrate why this matters: tips and receiver recognition can dominate play outcomes despite better intended spatial estimates. The check-release back can be unavailable at release yet free at arrival. Do not infer QB fault from incompletion, nor credit QB intelligence for a lucky deflection. Trace the causal mechanism and evaluate the responsible role. This principle applies equally to all 22 players.

## 3. What is enough for now?

The candidate QB already has called-route knowledge, delayed perception, within-play memory, receiver anticipation, utility-based target evaluation, lane and pressure cues, pocket movement, and rating-dependent throw error. Awareness has demonstrated differences in observation freshness and pressure-cue timing. These are scoped capabilities, not a claim that every path, action or rating is calibrated. Scramble/escape, sequential progression, release feasibility, and full-game behavior still need relevant verification.

The remaining QB research is real but not automatically urgent: stale memory calibration, check-release inference, decision-gate/cadence coupling, future defender and lane anticipation, placement in an attainable receiving window, and deeper cognition. Existing proposals remain archived, not accepted or rejected forever. Do not turn them into an unconditional implementation queue. If reopened, compare the simplest alternatives, including removing a gate or reusing an existing mechanism; preserve the no-hidden-information contract. Perception, evaluation, movement and release are distinct; a drop landmark need not become another evaluation embargo.

The old split and unified paths have different perception and timing behavior. Repeatedly implementing and testing the same improvement across both is a signal to inventory architectural duplication. Establish actual callers, supported concepts, contracts, frozen controls, feature gaps and barriers to consolidation. Do not blindly merge paths, delete compatibility gates, or replace the engine; the scoring-regression evidence makes that unsafe.

## 4. Reusable operating rules for every agent and every feature

Before a substantial work item, write a short decision record in the existing task/report (not a new bureaucracy):
- **System objective and blocker:** Which user-visible or integration capability is currently prevented? What is the concrete failing witness?
- **Baseline and alternatives:** What already exists? Can we simplify, remove, reuse or repair it instead of adding another subsystem? What is the strongest contrary evidence?
- **Acceptance:** Define role-appropriate metrics, causal/legal/physical invariants and actual runtime path. Separate implementation correctness, component performance, integrated behavior and predictive validity.
- **Budget and stopping rule:** Start with the existing focused workflow (normally 1–4 matched plays per arm; widen to 8–16 only if justified). Choose a bounded scope and compute/time budget appropriate to the task. State in advance what result is enough, what falsifies the hypothesis, and when to stop, defer or escalate.
- **Opportunity cost:** Identify the next-best system task that this work displaces. Use the existing capability map and active release blockers to rank it.

At each experiment or implementation checkpoint, ask: Did this change remove the blocker? Is the added complexity measurably better than the simple control? Is the next experiment still necessary for the product, or merely interesting? Are we solving the same class of problem on another path? Stop when the stated criterion is met. If the answer is unknown, obtain the smallest discriminating evidence, not another broad matrix by default.

Do not count commits, tests, new parameters, seed volume, research artifacts or an improving isolated metric as system progress. Do not tune against desired play outcomes. Do not silently repin failing fixtures. Report unexercised responsibilities, failed controls, missing integrations and limitations. Carry forward negative findings so another agent does not rerun an already rejected approach. A new technical question does not itself authorize another implementation.

For server agents: report the objective, exact branch/SHA, evidence location, blockers, actual run scope and resource cost where measured, acceptance status and recommended stop/continue decision at handoff. Do not launch expensive experiments just because there is idle compute. Use the smallest useful test; retain compact traces and reproducible commands. Do not claim another agent's summary is independent verification. Review actual source and follow the affected execution paths to their outputs.

## 5. System-level next work (proposed order; no automatic launch authorization)

1. Refresh the **existing** ten-dimension roadmap capability map from current evidence. Distinguish restored ordinary, candidate split/unified, playable and LP bridge paths. Show implemented vs component-verified vs integrated vs unassessed. No percentage of Madden parity.
2. Inventory all-position responsibilities: WR/TE routes and ball recognition; RB run/receiving/protection; OL leverage and assignment; DL rush/gaps; LB run fits/coverage; DB coverage/ball response; QB; special teams. Audit actual perception → decision → movement → contact → resolution → recovery and collective interaction. Prioritize fundamental missing or broken interactions over fine refinement of a single agent. Screen deflections and receiver tracking are concrete open witnesses, not proven root causes.
3. Identify duplicated execution paths and the minimal feasible consolidation plan. Keep frozen controls, compatibility checks and legal/rules gates; do not make a consolidation rewrite a new project without evidence.
4. Resolve full-game scoring and integration blockers under the existing quarantine. Reuse preserved failing inputs and traces, verify actual LP bridge/reducer and accounting; preserve known ball-spot and other mandatory regression gates. No repin or production promotion on isolated improvements.
5. Maintain separate Legendary Picks delivery priorities: the owner's 2026 NFL season goals are correctly predicting the Super Bowl winner and enabling head-to-head playoff bracket competition. Neither requires perfect QB cognition; do not conflate these goals with simulator completeness. LP owns forecast evaluation and bracket delivery; this report does not authorize changes in that repository.

**Success criterion for the process:** agents can explain why the next task advances the whole system, what evidence will make them stop, and which work was explicitly deferred. The point is not to do less engineering indiscriminately; it is to spend engineering effort where it makes the largest meaningful contribution to the football game.
