# Gridiron Physics — Roadmap

## Three execution modes: owner architecture decision (2026-12-12)

**Gridiron keeps three football execution modes permanently, and all three are supported products:** Film Room (historical reconstruction), Autonomous (independently generated simulation) and Playable (human-controlled gameplay). Film Room is not deprecated; its historical reconstruction requirements stay.

- **Outcome authority.** In Film Room the recorded result is authoritative, reached through the Film Room controller (`engine/play.js`): when contact becomes the tackle, how players approach. Never by positional warping of bodies or the ball. No historical outcome constraint may enter Autonomous or Playable.
- **Architecture.** Shared football mechanics (`engine/world.js`, `ball.js`, `routes.js`, `rng.js`, `constants.js`), shared player models and animation infrastructure (`web/render.js`, pose and motion modules), and separate historical, autonomous and interactive controllers. No wholesale rewrite or consolidation now. Inventory and integration path: [execution modes architecture](docs/research/EXECUTION-MODES-ARCHITECTURE-2026-12-12.md).
- **Tests.** Shared physics invariants (`npm run test:shared`) are separate from mode acceptance (`npm run test:mode:film-room`, `npm run test:mode:autonomous`; Playable when its controller lands). CI (`.github/workflows/execution-modes.yml`) runs every affected mode on pushes to `dev` and `main` and on pull requests into them; a shared change runs all modes.
- **Product objective.** Ship the playable mobile football game. The smallest path: step the existing autonomous executor per tick and let touch input drive one player's desired velocity through the shared `World`; no second game loop.
- **Supersedes** any earlier instruction in this file, the roadmap or dated reports that treats Film Room as historical context only, deprecated or outside acceptance; that applies historical outcomes to autonomous or interactive play; or that lets the Playable prototype keep its own physics and tackle roll as the product's football. Historical findings stay as evidence.

## Immediate priority — isolate full-game scoring regression (2026-12-01)

*Runtime statement superseded on 2026-12-12: main runs the expanded engine after the dev merge (`402de95`); see AGENTS.md. The scoring quarantine's pin gates still apply.* The restored ordinary engine `2e8b5a5c` was the only active default; the newer engine and its configuration branch were quarantined. First run and inspect same-input LV–CLE 300025 and known TEN–JAX extreme seeds across frozen checkpoints, then narrow individual mechanism changes. [Exact commit sequence, required evidence and release gate](docs/research/FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md). No further promotion on isolated play-panel results. Historical roadmap sections describe archived capabilities, not the restored runtime.

> **2026-12-01 rollback:** Main executable tree is restored to ordinary engine `2e8b5a5c`. The complete rejected candidate is preserved at `archive/rejected-main-2026-12-01` (`8e5e02b8`). Later capability claims, test commands, and proposed configuration changes below refer to archived research, not the restored runtime. No promotion until matched full games and compatibility gates pass; LV 97–CLE 6 (seed 300025) is a reported rejection witness, not a verified trace diagnosis.


**Status:** Living engineering and research roadmap  
**Established:** 2026-10-22  
**Source of research learnings:** [Legendary Picks simulation learnings](https://github.com/micahp/legendarypicks/blob/dev/docs/SIMULATION-LEARNINGS.md)  
**Related repositories:** [Gridiron Physics](https://github.com/micahp/gridiron-physics) · [Legendary Picks](https://github.com/micahp/legendarypicks)

> **North star:** Simulate a football game in which real, pregame-eligible players with estimated abilities make football decisions and physically interact in three dimensions. Those interactions should produce the individual play results, which change downs, drives, field position, clock, scoring, and ultimately game outcomes. Then demonstrate which parts look like real football and whether they improve held-out predictions.

## Current system assessment and next assignments — 2026-12-11

**Visual player intelligence:** [Player AI — visual inventory](docs/research/PLAYER-AI-VISUAL-INVENTORY.md).

The [system capability and integration audit](docs/research/SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md) is the current source/evidence overlay for this roadmap's existing ten dimensions. It includes the all-position role audit, actual execution-path admission inventory, staged consolidation plan, and prioritized blocker register with server handoffs and stopping conditions. Read it together with the [QB research retrospective](docs/research/QB-RESEARCH-SYSTEM-PRIORITIZATION-2026-12-11.md). No new runtime qualification was performed; candidate findings do not apply automatically to the restored ordinary reference or LP production.

| Dimension | Current assessment (candidate, not production) |
| --- | --- |
| Movement | Partial; scoped historical and role witnesses, prospective/visual coverage incomplete |
| Spatial physics | Scoped collision repair demonstrated in reports; wider interaction coverage incomplete |
| Ball physics | Partial; physical transfers and flight exist, early screen tip/recognition witness unresolved |
| Player interactions | Partial; blocking/contact/recovery path differences need targeted verification |
| Individual AI | Partial; existing role grader and QB anticipation improvement; defer further QB refinement |
| Collective AI | Partial; all-22 panel exists, coordinated transitions beyond it not verified |
| Football tactics | Partial; expanded split support, narrow unified admission |
| Rules and lifecycle | Blocked by historical spot gate and unverified candidate LP integration |
| Game balance | Blocked by full-game scoring quarantine; current candidate unqualified |
| Playability | Partial viewer adapter; actual interactive controls and reference parity unverified |

**Next work:** LP/fast host: recover original scoring-regression traces and verify input/bridge provenance (G0/G3). GP/slow host: one original ball-spot or cross-role ball-lifecycle witness (G1/G2), whichever is accessible and actionable. Desktop: representative viewer/control parity check (G6), optional reference research. Reviewer: verify evidence and update these statuses. The assignments are proposed, not a live host schedule. Do not start all tasks simultaneously or reopen QB research by default. Preserve existing gates, original failing witnesses and frozen controls. The current report supersedes the older provisional status/assignment figures below where they conflict; those figures are retained as historical checkpoints pending visual maintenance. No production repin.

## Historical at-a-glance checkpoint (2026-11-30)

![Gridiron Physics capability map: scoped demonstrated, partial, known-defect and unverified capabilities grouped into physical engine, football intelligence, full-game simulation and video game quality.](docs/diagrams/roadmap-capability-map.svg)

**Latest frozen V1 Complete checkpoint:** winner Brier **0.1824** (best of seven models, ten actual matchups); props **0.461** (different quote cohort, not a paired comparison); **973/1,000** valid simulations. Madden 64/'95 Brier and gameplay parity are unmeasured. [Grading report](https://github.com/micahp/legendarypicks/blob/1cdd7f39/docs/reports/slc-family-v1-complete-100-2026-11-29.md) · [Benchmark protocol](https://github.com/micahp/legendarypicks/blob/4012b2c2ca79335adc289da774340510d3234146/docs/research/V1-COMPLETE-DESIGN.md#three-category-evaluation-and-historical-benchmark--2026-11-30).

Capability statuses are the provisional 2026-11-30 assessment, not a new exhaustive source/runtime audit. Demonstrated means scoped capability exists, not fully verified end-to-end. Known defects take precedence over successful component demonstrations. See [Film Room correctness evidence](docs/research/FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md), [evaluation methodology](docs/research/FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md) and the active priorities below.

![Next agent assignments: desktop Madden research, slow-host Gridiron Physics repairs, fast-host Legendary Picks integration and grading, with ChatGPT cross-repository review.](docs/diagrams/roadmap-agent-assignments.svg)

**Handoff:** Gridiron interaction fixes and LP integration converge at the next integrated gameplay checkpoint; the desktop benchmark runs independently. Host assignments are proposed, not a live utilization report. No new simulation launch, production repin or fast-host approval is implied. Once focused repairs, actual bridge verification and failed-seed replays are complete, consider the matched 10-matchup × 10-seed regression before a larger batch. Report all three evaluation categories independently.

**Maintenance:** Update these two editable SVGs in place when a documented capability changes status, an agent's next task changes or a new checkpoint supersedes this one. Cite exact evidence, note blocked and unverified paths, preserve earlier evidence in research reports, and never assign a percentage of parity from these labels. Keep this section short and at the top; the detailed specifications and history remain below.

## Current evaluation and delivery decision — 2026-11-30

**Primary product:** a coherent playable football video game with autonomous headless execution. Madden 64 is the immediate gameplay/interaction reference; Madden NFL 2005/06 is a later reference. Better prediction through better underlying football is a research hypothesis, not a substitute for gameplay acceptance. Do not optimize Brier scores by distorting mechanics, force favorable play outcomes, or require NFL-equivalent raw rates. This decision governs the dated priorities below; all legal, causal, replay and accounting gates remain.

### Three independent evaluation categories

| Category | Measures | Interpretation |
| --- | --- | --- |
| Game winner prediction | Win-probability Brier/log loss, calibration, winner accuracy, score/margin/total errors, uncertainty, eligible-game coverage | LP evaluates on identical cutoff-valid games against frozen SLC, simple and market baselines. |
| Player prop prediction | Common-quote Brier/log loss, calibration, player/game/market coverage, workload and conditional stat distributions | LP verifies identity, participation and ratings provenance; use identical quote populations, account for correlated quotes, separate missing output from known zero. |
| Video game completeness (current engineering priority) | Mechanism correctness, integration, counterplay, balance and playability | Evaluate below. No prediction score can waive a gameplay defect; a prediction regression alone does not invalidate a mechanically correct change. |

| Completeness dimension | Evidence required |
| --- | --- |
| Movement | Set stance/snap timing, acceleration, heading, turning, braking and coherent recovery; actual trajectory and mirrored controls. |
| Spatial physics | Eligible collision, separation, nonpenetration/pileups, field and goal geometry; crowded and no-contact controls. |
| Ball physics | Snap, handoff, flight, bounce, catch/recovery and continuous possession; ordered facts, reach and negative controls. |
| Player interactions | Blocking, engagement, shed, tackle, break tackle, assist, contested acquisition and recovery; no phantom contact or incompatible actions. |
| Individual AI | Role-specific observation, decision, intent, motion, interaction, resolution and recovery; no hidden truth or stale pursuit abandonment. |
| Collective AI | All-22 coordination, pocket/protection, route spacing, coverage, containment, support and counterplay across actual plays. |
| Football tactics | Personnel-first legal lineup, formation, executable concept, assignments, man/zone/blitz, situational selection and special teams; verify admission and no silent substitution. |
| Rules and lifecycle | Ordered physical facts, legal rulings, exact state, downs, clock, score, restart, penalties, OT and independently reconciled box scores. |
| Game balance | Meaningful success and failure, rating differentiation, pace, opportunity/efficiency tradeoffs and coupled timings; separate live gameplay time, wall time and legal game clock. |
| Playability | Controls, switching, camera, animation, feedback, readable contact and shared playable/headless outcomes; actual rendered/interactive verification. |

For each dimension, record scope, exact code/config/fixture, status (missing / implemented / component verified / integrated verified / reference quality), blockers, test evidence and next falsifiable question. Unknown is unassessed, not zero. Do not average maturity labels into a purported percentage of Madden parity; critical defects remain blockers. The earlier ~80% estimate is qualitative. Reference quality requires comparable observed gameplay evidence, not merely passing local tests.

### Work order and experiment cadence

1. **P0 interaction correctness:** keep the existing Film Room, role, strict physics and run-contact tests. Resolve snap/posture, direct-snap ownership, penetration/pileups, pursuit, blocking and tackle/recovery defects using the focused protocol below. Inspect perception -> decision -> movement -> interaction -> resolution -> recovery for every relevant role, and then the coordinated all-22 play. Test both eligible and ineligible opportunities; a legitimate missed tackle, incompletion or negative run passes structural acceptance.
2. **P0 execution integration:** verify shared mechanics on supported ordinary, assigned split, unified and playable paths plus LP's actual bridge/reducer. Do not remove admission guards blindly. Start with Inside Zone, Power O, Slant-Flat, Jet Sweep; unsupported LP concepts are explicit admission probes. Keep exact-placement/frozen references distinct. Repair goal-plane, end-line and fractional-spot blockers from the original failing calls and re-run the original seeds, never silently replace them.
3. **P1 collective tactics:** reuse the existing playbook (Inside Zone, Power O, Jet Sweep, Pitch, Slant-Flat, Screen, Four Verticals, Play Action, RPO where supported) and man/zone/blitz controls. Audit actual support before enabling calls. Connect Playcaller Matrix through personnel-first selection; no new registry or broad role expansion unless a gap is demonstrated. Use full playbook regression periodically, not every edit.
4. **P1/P2 balance and playability:** use existing game records to decompose scoring into possessions, snaps, clock debit, drive efficiency, contact, passing, red-zone execution and player utilization. Fix demonstrated causes, not aggregate points or prop probabilities. Evaluate reference pace and compensations without adding acceleration mechanisms by default. Actual visual/control checks at the affected boundary.
5. **Parallel reference-game research (not a blocker):** reuse the existing Windows BizHawk Madden 64 runner and archive; expand to historical matchup selection, roster identity and verified game/player counters. Start Madden 64, then Madden '95, Madden 2000 and Madden 2005/06 as resources warrant. Whether mid-2000s Madden first achieved useful predictive realism is untested. LP owns the [benchmark and scoring protocol](https://github.com/micahp/legendarypicks/blob/v1-complete/docs/research/V1-COMPLETE-DESIGN.md#three-category-evaluation-and-historical-benchmark--2026-11-30). No new emulator prerequisite for repairing known defects.
6. **Periodic independent scoring:** freeze checkpoints and report the three categories side by side. Use the same historical matchup/input cohort for engine comparisons and the same current games/quotes for SLC comparisons; report failures, coverage, uncertainty and compute. No new statistical variant or large batch merely to improve the leaderboard. A forecast superiority claim requires held-out evidence, not repeated seeds of ten games.

Milestones: A = coherent Madden 64-level gameplay (independent completeness assessment); B = measure predictive performance relative to Madden 64 (winner and props separately, no assumed superiority); C = investigate Madden 2005/06-level fidelity and predictive performance. A and B may run in parallel. Do not advance fidelity targets solely on the basis of Brier.

## P0 physical correctness — 2026-11-30

[Film Room snap, contact and pose repair evidence](docs/research/FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md). Mandatory known-defect gates: `npm run test:physics` (also `test:physics:strict`); deliberately red until remaining historical and visual correctness defects are resolved. `test:physics:focused` is a smoke test only, not acceptance. `test:physics:roles` adds a fixed prospective all-22 snap-to-whistle role regression in split and unified execution; run independently alongside historical and renderer suites. No shared-engine promotion until prospective runtime and visual verification. Investigate pile-up projection, direct-snap handling, foot/mesh contact and existing historical spot mismatch before more gameplay features.

## Current simulation delivery roadmap — owner decision, 2026-11-29

**Primary target:** a coherent Madden 64-level football game with an autonomous headless mode. Madden NFL 06 is a later fidelity reference, not a requirement for the first playable game. The owner's ~80% estimate is qualitative, not a measured completeness claim. Do not introduce acceleration, reconstruct NFL biomechanics, or add animation/contact complexity as a prerequisite. Understand current abstractions and clock consumption, correct obvious game-interaction defects, and make the systems we already have work together. NFL statistics guide diagnosis; Madden is optional reference evidence, not a gate. Predictive validity is separately evaluated in LP.

**Specialization:** sports/business logic owns rules, legal game state, clock, play selection, personnel and ratings; role controllers own intent and permitted observations; the physical environment owns motion, contact, ball state and possession facts; officiating owns legal rulings; LP owns authoritative reducer and boxscore accounting. Rendering owns animation, not football outcomes. Shared playable and headless mechanics must not fork silently. Existing architecture remains; no additional general subsystem is authorized by this decision.

### Active work protocol — small focused headless tests (2026-11-30)

Start with the smallest actual-engine experiment that answers the question. Reuse the failing play, frozen control, fixed seed and existing instrumentation. No default large playbook matrix, hundreds of simulations, browser run, emulator session or new research infrastructure.

1. Identify one observable defect, the expected behavior, ownership boundary and falsifiable acceptance/stop condition. Trace the real execution path before editing.
2. Reproduce in one or a few matched plays (normally 1–4 per arm initially), with a mirrored or negative control when relevant. Hold seed, diagram, ratings, geometry and pre-snap state fixed; change one mechanism.
3. Execute the actual headless engine. Compare time-aligned all-22 and ball trajectories, role observations/decisions, separation, gap/route/leverage, contact opportunities, actual contacts, possession and whistle timing as applicable. Identify the first divergence and its physical consequence; retain compact traces and representative replays. Outcomes alone are insufficient.
4. If the interaction improves and legal, causal, ownership and deterministic replay invariants hold, run a small targeted regression (normally 8–16 matched calls). Counts are starting defaults, not quotas. Widen only for a specific unresolved question, affected integration boundary or acceptance/release gate.
5. Stop when the defect is fixed or the simpler mechanism suffices. Discard extra complexity without demonstrated benefit. Preserve negative evidence. Never require positive yardage, catches, touchdowns or NFL rates.

Existing mandatory correctness tests (including the Film Room known-defect gates above) remain in force. Small tests diagnose and repair defects; they do not establish full-game integration, calibration or forecast skill. Browser/visual checks are reserved for rendered/playable claims or relevant integration gates; emulator research is optional.

### Playcaller Matrix / Film Room handoff — 2026-11-30

This is the same delivery workstream as the Playcaller Matrix discussion, not a second physics project. The historical LP [coaching ledger](https://github.com/micahp/legendarypicks/blob/ea761cebcd9ce912c0ae6bd529cbb126af7b9aff/data/research/coaching-ledger-2010-2023.csv), [caller validation](https://github.com/micahp/legendarypicks/blob/ea761cebcd9ce912c0ae6bd529cbb126af7b9aff/docs/research/PLAYCALL-COACHING-VALIDATION-2023.md) and [situational matrix](https://github.com/micahp/legendarypicks/blob/ea761cebcd9ce912c0ae6bd529cbb126af7b9aff/docs/research/NFL-SITUATIONAL-RESEARCH-MATRIX-2010-2026.md) inform LP's sports logic (coaching tendencies, run/pass intent, situational decisions), not movement or contact. The caller term is a modest tuning-validation result on 2023, not a held-out gain or a fitted formation/concept distribution. The 448 team-season ledger is not a library of executable diagrams. Unknown callers remain unknown; use cutoff-safe evidence and an explicit baseline without the caller term.

**Target handoff:** legal game state and eligible roster → personnel/formation → supported play family/concept and assignments (caller/state tendencies may weight available choices) → pinned Gridiron execution → physical facts and trajectories → officiating → LP game-state/clock/boxscore reduction. Fourth-down and administrative choices remain LP rules/policy. Do not give the AI unsupported diagrams, infer historical play assignments from the caller name, force the eventual receiver or use a sampled historical outcome in autonomous execution. Reuse existing playbook and runtime admission; no new registry/service unless a demonstrated gap requires it.

**Personnel-first boundary — implemented in moving LP branches; focused native verification pending:** [ordinary V1 Complete candidate](https://github.com/micahp/legendarypicks/commit/fc75328bba317eb4c68177ac588dbe3ea0f662f1), [exact-placement candidate](https://github.com/micahp/legendarypicks/commit/77a18eccf16cd80f0186dca02a195df1e7b520be). The older 50c15508 adapter selected family before lineup; the moving baseline already selected persistent offensive skill players first but built the complete lineup afterward and bypassed persistence on two-point tries. The existing bridge now invokes the family selector only after all 22 slots are resolved, supplies copied personnel/formation/front and supported families, rejects unsupported families before execution, and shares prepare/commit across ordinary scrimmage and tries (actual snap required to commit). Existing singleback 11/nickel and run/pass support remain; no new formation or fitted player-conditioned weights. The pinned engine stays unchanged in each mode. Gridiron's [research admission](engine/autonomous/simulator.js) still restricts diagrams; ordinary and research APIs are not interchangeable. Focused checks: [ordinary](https://github.com/micahp/legendarypicks/actions/runs/46367339687) and [exact-placement](https://github.com/micahp/legendarypicks/actions/runs/46367349156); no full-game or production promotion implied.

**P0 physical correctness first:** Film Room witness SEA–DEN Q2 5:15 / ESPN 4018729951469 (index 64), and crowd overlap witness 4018729954551 (index 192). The [Film Room evidence and required failing gates](docs/research/FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md) are part of this roadmap. Diagnose one defect with a small headless test: snap timing/set posture, engaged/non-engaged overlap, direct snap recipient and first possession, historical spot mismatch, renderer foot/core geometry. Keep historical replay distinct from free prospective execution: verify shared World changes in the autonomous path with the same legal pre-snap call and fixed seed; do not feed historical result into it. A historical replay's spot check is not a prospective yardage target. The default `npm run test:physics` / strict gate remains required and deliberately red while known defects remain; `test:physics:focused` is smoke only. Actual renderer geometry and visual acceptance remain required at their relevant boundary, not every headless diagnostic iteration.

**Small integration sequence:** (1) one fixed caller-free supported call, trace LP selection and engine admission; (2) one matched caller-feature comparison at fixed state/personnel, inspect probabilities and support before drawing; (3) one unsupported diagram negative control (reject or explicit documented compatibility, never silent fallback); (4) execute one or a few accepted calls with all-22 trajectories and contact facts, then reconcile LP next state. Expand only for a specific unresolved question or game integration gate. Distinguish play-selection validity, interaction quality and held-out predictive skill. No catch/yardage/TD quotas; no new acceleration, contact solver or elaborate animation dependency.

### Active priorities

| Order | Work | Exit evidence |
|---|---|---|
| P0 — scoped verification passed | Timed QB baseline, spatial pocket/local cognition, explicit physical release, throwaway intent and duplicate run gaze repair at b5cd378b. | [640 matched calls per arm](https://github.com/micahp/gridiron-physics/actions/runs/46362363563), [action lab](https://github.com/micahp/gridiron-physics/actions/runs/46362363495), [browser lab](https://github.com/micahp/gridiron-physics/actions/runs/46362363456) passed. Full-game integration and visual interaction acceptance remain separate. |
| P0 | Undo ordinary split run regression originating at df72e335 (8.20 → 27.55 yd; partial gaze repair 23.49). Separate blocking assignment/engagement changes, carrier recognition, gap/force support and pursuit. | Same frozen 64-call inside-zone panel. [First pursuit experiment](https://github.com/micahp/gridiron-physics/actions/runs/46363360908) passed structural/replay checks but landmark-only had no outcome improvement; remove the extra state. Intercept reduced TDs but median gain rose. Next isolate existing 24-yard support sight range and existing interception geometry (a64d1248/a596384f/638f67e5); preserve original controls. Contact/recognition/coverage evidence, not a yardage quota. No tackle probability or speed retuning to compensate for absent pursuit. |
| P1 | Stabilize contact across existing playbook: block/engage/shed, reach/catch/drop/breakup, tackle/break tackle, loose ball/recovery, possession transfer. Correct missing contacts, phantom contacts, unrealistic spacing, and state interruptions. | Controlled contact/no-contact and success/failure witnesses, valid contested outcomes, mirrored geometry tests; review complete 22-player plays and interactive viewer. |
| P1 | Explain repeated QB release timing, cross-target catches and field direction differences; compare actual target/aim/route/pressure/contact traces. | Matched and mirrored calls with diagnostic phase windows; fix actual causal defects, preserve legal non-target catches. |
| P1 | Existing exact placement and LP reducer integration, named rosters, ratings, playbook breadth, full drives/games and box scores. | Pinned adapter smoke, previous failed seeds, independent reconciliation, explicit unsupported situations. No silent fallback or production repin before acceptance. |
| P2 | Inventory existing time compression and abstractions: physics tick, movement, decisions, snap/mesh/release/flight, contact resolution, dead-ball runoff, display/game clock, wall time. | Actual measured play and game-clock debit; compare with existing Madden 64 archive and NFL guide. No new speed multiplier or selective acceleration unless a demonstrated gameplay need justifies it. |
| P2 | Optional desktop Madden probe; controlled contact/throw/recovery and clock traces. | Confirm hook and units via video and replay; useful for specific unresolved interactions, not a blocker. |
| Later | Madden 06-like directional contact, dragging, multi-player tackles, contextual animation, more detailed body mechanics. | Only after basic game is coherent, and only if a simpler design demonstrably cannot meet the desired experience. |

Minimum acceptable contact fidelity now: a physically eligible contact may trigger rating-dependent success/failure, readable engagement/release or fall/recovery, valid ball ownership and legal result. A simple fall animation is acceptable; a teleport, impossible tackle, unresponsive defense, repeated opportunity rolls, or invisible possession transition is not. Existing World.wrap, contact impulses, grip/shed and ball acquisition are the starting point; do not add skeletal constraints or duplicate resolution paths.

Existing evidence: [regression repair](docs/research/FOOTBALL-REGRESSION-REPAIR-2026-11-29.md), [Madden/ Grid lifecycle analysis](https://github.com/micahp/legendarypicks/blob/a1e51103ff266c558abf5aff99ceddef38fecdf6/docs/research/MADDEN64-GRIDIRON-PLAY-LIFECYCLE-2026-11-29.md), [Madden 64 25-game audit](https://github.com/micahp/legendarypicks/blob/madden-on-main/docs/research/MADDEN64-25-GAME-VALIDATION-AND-AI-INVESTIGATION-2026-11-26.md). Existing 0fb22006 is an experimental reference, 1cb375c6 remains frozen LP V1 Complete. This roadmap supersedes earlier calibration-first, mandatory emulator, and acceleration-selection language for gameplay; earlier milestones remain historical evidence.

## Status of earlier directions — explicit supersession register

The November 29 delivery direction, November 30 headless protocol and current physical-correctness gates above govern today's work. Everything below preserves the original research history, including past requirements, next tasks, results and failures. Old "active", "mandatory", "next" and unchecked milestone language is not an instruction to resume obsolete work.

| Historical direction | Current status |
|---|---|
| Film Room as historical context only; restored ordinary engine `2e8b5a5c` as main's only runtime; Playable prototype with its own physics and tackle roll | **Superseded 2026-12-12.** Three supported execution modes over shared mechanics, with separate controllers; Film Room keeps recorded outcomes without warping; main runs the expanded engine. See the top section and [execution modes architecture](docs/research/EXECUTION-MODES-ARCHITECTURE-2026-12-12.md). |
| Mandatory genuine 3D rigid-body player contact, articulated joints, solver migration (M1/M2/M4b–d) | **Superseded as baseline requirements; deferred research.** Simple geometry- and rating-dependent contact is sufficient when coherent at Madden 64 fidelity. Preserve the original Rapier/Jolt results and no-adoption decision. |
| NFL tracking-first task order, exact trajectory reconstruction and raw NFL statistical equivalence | **Superseded as gameplay gates.** Generated trajectories are evaluated for causal, plausible interactions, not exact historical paths; tracking is optional reference. Historical reconstruction is separate. |
| New acceleration selection and mandatory Madden emulator measurements | **Superseded.** Understand existing abstractions and clock use; no new acceleration mechanism or emulator dependency. |
| Broad synthetic sweeps, large rating/solver matrices and mandatory browser runs on every edit | **Superseded as default workflow.** Small focused headless tests first; expand only when justified. |
| E0–E3 delivery, M0 contracts, M4 drives, M5 special teams, M6 forecasting, M7 inspectability | **Goals retained; historical status and work order superseded.** Use current P0/P1/P2 priorities and existing interfaces; don't restart completed work from stale checkboxes. |
| Exact placement, half-kickoff policy, rules, causal ownership, deterministic replay, independent accounting, no unearned promotion | **Active.** Simpler gameplay and smaller tests do not weaken these invariants. |
| Between-play learning exclusion, frozen controls and chronological held-out forecasting | **Active.** Forecast skill is a separate LP milestone. |

## Autonomous baseline decision — 2026-11-28 (retained constraints; historical calibration sequence)

The [normative Stage One baseline](docs/AUTONOMOUS-STAGE-ONE-SPEC-v1.md#2026-11-28-autonomous-simulation-baseline-decision-normative) controls new autonomous football work: target neutral NFL Simulation (All-Pro qualitative reference), retain within-play perception and memory, exclude between-play learning, and evaluate tracking-derived plausibility/distributions rather than require exact historical paths. B0 frozen executor → B1 shared perception candidate → B2 rating-dependent decisions → B3 calibrated NFL Simulation → optional B4 difficulty sensitivity. Close open causal/legality regressions and verify real game integration before calibration claims. Older motion-research milestones and their trajectory scores are preserved as separate research evidence, not prerequisites for a plausible autonomous game.

## Historical E1/OOB decisions — 2026-10-24 (evidence retained)

- **E1 research viewer checkpoint accepted:** [Gridiron `f2a00a09`](https://github.com/micahp/gridiron-physics/commit/f2a00a0973e901c7590220cd569dde80cdf6245c) now pins LP `641e1b2e` and validates the `clock_clamped_plays` summary; agent reports 25 Node passes, E0a regression and 10 headless fixture renders. LP defects A/B/C + play IDs remain and must be fixed before final research-contract acceptance; then Gridiron repins to **new repair SHA**. No complete-game or 3D claim.
- **OOB candidate NOT ADOPTED:** [M4d paired disc-edge report `1ea4ee63`](https://github.com/micahp/gridiron-physics/commit/1ea4ee63a98ecc379b36bc22e09acff3762ba320) has unchanged median paired timing error despite more near-frame detections and mixed better/worse spot outcomes. Reported p90 baseline/candidate spots use different available-crossing denominators, so no matched-p90 claim. Keep existing 0.3-yard center threshold unchanged. Stop this research line pending independent legal contact labels. Weeks 6–9 reserved.
- **Critical next milestone E2:** Two half-opening kickoffs by different teams in normal mode, toss/choice ledger, drive→score/try→kickoff transitions, clock/quarter and game stats. All physical gaps remain honest and non-blocking for LP game-state development.


This document translates the cross-project research notebook into **concrete Gridiron Physics milestones**. It is a roadmap, not proof that the proposed architecture has been implemented. Keep research claims, existing behavior, hypotheses and accepted implementation separate.

## MOVEMENT RESEARCH DECISION — 2026-10-24: stop polishing millimeters

[Coordinator review and new prospective holdout policy](docs/research/MOVEMENT-POLICY-MATERIALITY-DECISION-2026-10-24.md): agent-reported equal-history full-play snap movement experiment **passed the original preregistered statistical gate** but yielded only **3.72 mm** lower 1-second MAE for legacy locomotion versus constant acceleration, versus **113.2 mm** gained by acceleration over constant velocity. About **97%** of the total observed improvement is explainable by the simple acceleration extrapolation. The original rule had no materiality floor. **Decision:** accept literal pass; **decline complexity/adoption**. Add a *prospective, post-development* ≥5 cm AND ≥5% 1-second gain rule before any future weeks-6–9 held-out scoring; don't use that reserved cohort for this candidate yet.

**Research artifacts not yet pushed** at the time of review; reported denominators **9,456 local manifest rows, 9,388 included snap plays, 9,289 scored plays** require play-ID reconciliation. Historic origin-anchored minimum-separation metric is invalid as evidence of tackle timing; absolute original RMSE must be relabeled or corrected. This **does not delay** E0/E1/E2 game integration.

## NORMAL HALF-KICKOFF POLICY — 2026-10-24

**Product rule (not legal-rule claim):** two opening-half kickoffs per normal simulated game, **one by each team**. The team receiving Q1 kicks Q3; the team kicking Q1 receives Q3. Coin toss and deferral must still be modeled, but **the legal exception in which one team kicks twice has zero sampling probability and is forbidden in normal mode**. Permit it only as explicit exceptional test or verified historical reconstruction, never ordinary forecast input. Require **hard assertions** for the two `half_start` events, different kickers, coin-toss/choice ledger and kickoff-determined ball possession. Track scoring kickoffs separately. Consult the [revised LP rules contract](https://github.com/micahp/legendarypicks/blob/dev/docs/rules/NFL-2026-GAME-STATE-RULES.md). This overrides prior permissive wording.

## NFL 2026 rulebook gate — 2026-10-24: halftime is a kickoff, not a field flip

**Source of truth for the game-state engine:** [LP NFL 2026 rules reference](https://github.com/micahp/legendarypicks/blob/dev/docs/rules/NFL-2026-GAME-STATE-RULES.md) and the [official NFL rulebook](https://operations.nfl.com/rules-officiating/2026-nfl-rulebook). The user correctly identified that the earlier field-direction discussion omitted the **second-half kickoff and coin-toss/deferral choices**. A game must resolve first-half and second-half kicking/receiving rights from the choice ledger; the opening receiver **MUST** kick to open Q3 in **normal simulated games**. A legally possible exception is not included in normal predictions. Q1 and Q3 **change goals and continue the drive** with no kickoff; halftime **terminates that half's drive, resolves choices and restarts with a kickoff**. No universal `quarter<=2:dir=+1` rule. Research E0 authored coordinates must stay labeled as authored, not observed NFL choices.

**Verified LP E1 research:** [`b58a19f1`](https://github.com/micahp/legendarypicks/commit/b58a19f1350897b0ded2841bcf441e70a36449af) contains four demonstration drives and 4,396/4,800 completed under the **limited** E1 checker; 404 end in thin-cell failure. Its **2,075 turnovers on downs** are an artifact of no punt/FG decision, and its no-kickoff/score/halftime/quarter-change model **does not establish full NFL legality**. Next critical path: correct game transition model, fourth-down decisions, legal scoreboard and clock and two half-kickoffs before describing a complete game. Remain research-only; keep E0b physical playback separate.

## Historical delivery priority — 2026-10-24: full end-to-end football game (goal retained; order superseded)

**Source of truth:** [End-to-end football simulator delivery plan](docs/END-TO-END-FOOTBALL-SIMULATOR-DELIVERY-PLAN-2026-10-24.md) and [Gridiron AGENTS.md](AGENTS.md). This **supersedes earlier suggestions** that further independent tracking, contact, balance, grip, Madden rating or solver experiments must complete before a game can be generated.

**End product:** Same conceptual NFL game across both products: LP generates legal, coherent play/drive/game events and internally consistent player statistics; Gridiron renders and makes the game inspectable/playable. A later research executor can substitute physical/hybrid interactions **one play mechanism at a time** and compare against the unchanged statistical-only game baseline. Neither visual replay nor one good observed trajectory is proof of superior prediction.

**Immediate acceptance gates:** **E0** one hypothetical generated play and immutable LP→Gridiron v1 payload→3D replay; **E1** one complete legal drive; **E2** one regulation game with both teams, player stats and score/clock/possession reconciled; **E3** validate real football play/drive/game distributions, costs and fresh prospective/chronological forecast performance against simpler statistical baselines. Existing v1 script playback remains v1; physical causal outcomes require separately versioned v2. Do not invent a new common contract if v1 already handles this first vertical slice.

**Agent priorities:** LP sequence/state agent owns E0–E2 statistical game authority; Gridiron integration/viewer agent owns E0–E2 rendering; LP tracking/movement + physics/Madden agents provide specific E3 enhancements **without blocking first game**. One coordinator tracks code and source SHAs, shared event IDs, done/failed gate evidence and reproducible demonstration. No live forecast/release/production changes or unapproved merges.

## Historical benchmark result — 2026-10-24: real 2022 NFL movement (not a gameplay prerequisite)

**Coordinator review:** [Observed football movement integration review](docs/research/OBSERVED-FOOTBALL-MOVEMENT-REVIEW-2026-10-24.md), source commit `b66d969`. [Gridiron 40-development-play report](https://github.com/micahp/gridiron-physics/blob/b4ba357db66fa21222cd31a3b9cf7a70a5ce6956/research/physics-3d-evaluation/m4b/m4d/football-tracking-feasibility/results/observed-tackle-movement-2026-10-24/report.md) used the LP [tackle audit and 49-row manifest](https://github.com/micahp/legendarypicks/blob/c780bcc6f0e5faf4818e4ea9aba82a5f3c5cc9cc/docs/research/BDB2025-TACKLER-AUDIT-2026-10-24.md). Both research branch remote heads were verified to match `b4ba357` and `c780bcc6`. Uses 2022 tracking packaged for the **2025** Big Data Bowl, unofficial mirror, user-reported rights.

**Observed, conditional:** 40 weeks-2–5 development plays, separate from five week-1 exploratory visuals and four exclusions. The 0.5-second pre-**known tackle event** two-actor movement test reduced the median per-play separation RMSE from **0.170 m constant velocity** to **0.141 m** with a past-acceleration proposal through existing legacy planar `Player.locomote()`; median signed event-separation error **+0.245→+0.133 m**. This does **not** use M4c Rapier/Jolt 3D or tackle/contact resolution, and does **not** predict tackle occurrence or who will tackle. Choosing actor and origin relative to eventual tackle is hindsight conditioning. The controller has *more past-acceleration input* than the constant-velocity arm, so fair pure-acceleration baselines remain to be tested. The zero median minimum-separation error may be dominated by the identical anchored starting position.

**Now next:** Preserve the existing 49-play event-conditioned manifest. LP data owner creates a new **snap-anchored, all-22-player** eligible cohort with no event time or eventual tackler as model input; Gridiron benchmarks equal-history constant acceleration and bounded kinematics, then the unchanged locomotion on the same from-snap data. Score horizon-wise XY trajectory, nearest defender selected **at origin**, pair/team spacing, turn/speed constraints, and observed football endpoints separately. Weeks 6–9 are reserved for *future comparison*, though aggregate dataset profiling already inspected them. Do not expand synthetic tackling or Madden-attribute sweeps.

## Superseded priority override — 2026-10-23: observed NFL football first

**Source of truth:** [Football-first Agent Directive](docs/FOOTBALL-FIRST-AGENT-DIRECTIVE-2026-10-23.md) and [repo agent instructions](AGENTS.md). This **supersedes the work ordering** of older M1–M4d "next" experiments, not their measured results. We are not building a general-purpose physics engine or treating Madden ratings as physical laws.

**Next evidence, in order:** (1) establish actual available NFL tracking and permitted post-cutoff outcomes; (2) run cheap historical movement baselines and one behavior challenger on the *same eligible* NFL intervals; (3) replay from permitted initial information in existing Three.js / movement / Rapier/Jolt research adapters and compare against recorded trajectories/interactions; (4) use the existing LP NFL sequence baseline to evaluate real plays, drives and game results; (5) open a **narrow, observed-failure-driven** physics defect task only when needed. If tracking does not contain full post-snap play intervals, benchmark the explicitly narrower throw-time conditional motion task; **do not fake a full-play holdout**.

**Stop by default:** further free-standing synthetic contact sweeps, generically inventing solvers/controllers/grip algorithms, broad Madden rating model training, solver adoption and new production physics code. Existing M4c/M4d/legacy failures stay recorded, and explicit safety defect fixes remain possible after controlled reproduction. Statistical/hybrid contact fallbacks are valid challengers, not cheating when disclosed and fairly evaluated.

**Owners:** LP tracking and movement agents own data, information cutoffs and baselines; Gridiron owns execution/replay; LP sequence agent owns play/drive/game grading; one integrator owns adoption decisions. Reproducibility, no future leakage, source rights and no unauthorized production changes remain mandatory.

## Original ground rules (3D mandate superseded; causal and accounting requirements retained)

1. **[SUPERSEDED for current gameplay baseline; deferred 3D research] Everything physically modeled should live in 3D.** Preserve the existing **Three.js 3D viewer**, camera modes, and assets. The existing ball flies in 3D, but the custom player's underlying collision/contact model is primarily horizontal circles and impulses with 3D character animation. That is **not** the final player-contact architecture. Use actual 3D rigid bodies, orientations, volumetric collision shapes, forces/torques and, where required, physically effective articulated joints. A visually 3D animation does not satisfy this.
2. **Outcomes must be caused, not secretly supplied.** In prospective physics mode, no historical end spot, actual tackler, forced catch, predetermined interception, or postgame information can determine the outcome. Preserve historical outcome-constrained reconstruction as a **separate, visibly labeled mode**.
3. **A solver isn't a football brain.** Rapier/Jolt can resolve 3D contacts and joints; football policies must still determine coverage, route running, passing, blocking, tackling intentions, body control and recovery. Validate the policies independently of the solver.
4. **Player ratings are estimates, not truth.** Make uncertainty/imputed data visible, trace attributes into controllers and physics, and test realistic perturbations rather than only extreme interventions.
5. **Simulate linked events.** A pass rush can change throw timing; that changes the ball/receiver/defender interaction; a catch can create YAC; a tackle determines the spot; the spot determines the next down; drives determine scoring opportunities.
6. **Measure separately:** physically valid motion, realistic play outcomes, realistic drives, realistic game-score and player-stat distributions, and **actual forecast skill**. Do not substitute one measure for another.
7. **Retain the statistical baseline.** Physical causality is a research hypothesis, not automatic predictive superiority. Compare it to the existing NFL statistical sequence model, a hybrid, and held-out real drives on aligned samples.
8. **No unearned promotion.** This roadmap does not authorize production forecasts, wagers, replacing functioning components without tests, or training against historical future information.

## Where we stand (as of 2026-10-22)

| Area | State | Evidence / boundary |
| --- | --- | --- |
| Historical film-room reconstruction | **Implemented, historically constrained** | 22-player, 120 Hz replay of the Seahawks–Broncos game on `main`; uses historical ball spots/credited outcomes; this is not forecasting |
| Player ratings and 3D viewer | **Implemented with known limitations** | Approximately 35 estimated ratings plus physical body attributes; Three.js renders players and 3D ball flight; contact solver remains predominantly planar |
| Patriots–Bears playbook and pregame roster work | **Pushed on feature branch** | [`feat/patriots-bears-playbook-2026-10-22`](https://github.com/micahp/gridiron-physics/tree/feat/patriots-bears-playbook-2026-10-22) and [playbooks documentation](https://github.com/micahp/gridiron-physics/blob/feat/free-run-pass-physics/docs/PLAYBOOKS.md); 2025 tendencies are charted **attribute combinations**, not licensed full play designs |
| Prospective free-run / free-pass experiments | **Research prototype, not calibrated** | [`feat/free-run-pass-physics`](https://github.com/micahp/gridiron-physics/tree/feat/free-run-pass-physics); runs gain/lose yards, passes can complete/drop/be broken up; fixed seeds reproduce examples |
| Free-play smoke distribution | **Measured, unvalidated** | [Outcome probe](https://github.com/micahp/gridiron-physics/blob/feat/free-run-pass-physics/docs/research/FREE-PHYSICS-OUTCOME-PROBE-2026-10-22.md): earlier 60-seed/team snapshot had 14/60 NE and 11/60 CHI catches; a **newer, separate 200-seed/team** smoke run reports **41.5% NE** and **44.0% CHI** catches, after targeted mechanics changes. Neither is a league-calibrated completion estimate or reliable prediction |
| Rare physical events | **Partial / unsupported** | Free-mode sacks/interceptions have code paths, but zero observed in the early 60-seed/team probe. Real prospective fumbles/recoveries and physics-resolved FG misses are not established. Do not substitute statistical outcomes and claim physical execution |
| Full game generator | **Separate statistical model, not yet physical game** | [NFL sequence v0.1](https://github.com/micahp/legendarypicks/blob/feat/gridiron-pbp-engine/docs/NFL-SEQUENCE-INTEGRATION-v0.1.md) owns legal states, choices and an outcome-sampling baseline. Physics integration and shared ownership of prospective outcomes require an explicit new interface |
| Drive evaluation | **Completed diagnostic, failures identified** | [2022–2023 held-out drive evaluation](https://github.com/micahp/legendarypicks/blob/feat/gridiron-pbp-engine/docs/DRIVE-EVAL-nfl-sequence-v0.1-2026-10-22.md), 543 games × 100 seeds, is a **statistical-only** result, not a physics-integrated result |
| Established 3D solver | **To evaluate** | Rapier 3D vs Jolt; no decision or migration has been validated yet |

**Important interface caveat:** The shared [`GRIDIRON-CONTRACT-v1.md`](https://github.com/micahp/gridiron-physics/blob/main/docs/GRIDIRON-CONTRACT-v1.md) currently describes **Legendary Picks as owner of sampled play outcomes**, with Gridiron rendering those outcomes. That remains valid for the *statistical-script playback* path. A physically causal experiment needs a **versioned v2/experimental execution contract** in which LP supplies **state, action and allowed inputs** while physics resolves the play **without LP's preselected result**, then LP's reducer applies the resulting events. Do **not** silently reinterpret or edit the byte-identical v1 contract in one repository.

## Historical priority order and milestone gates (work order superseded)

### M0. Freeze the existing baseline and interfaces

**Goal:** Ensure we can measure improvement instead of losing a reference when the physics solver changes.

- [ ] Record SHA + test commands for `main`, Patriots–Bears playbook, and free-run/pass feature branches.
- [ ] Keep three distinct run modes and clear UI labels: `historical_reconstruction`, `statistical_script_playback` (outcome-constrained), and `prospective_physics` (outcomes unconstrained).
- [ ] Specify one versioned input for pre-snap state/action, ratings, formation, players, field direction, seed, rules and source provenance.
- [ ] Specify one versioned **physical play-result event** consumed by the game-state reducer: run gain/loss, completion/incompletion, sack, turnover, out of bounds, touchdown, elapsed time and player statistics.
- [ ] Preserve matchable play IDs and immutable result/frame logs so a rendered replay cannot secretly change an already-scored forecast.
- [ ] Resolve mismatch in reported simulated drive counts: game-level evaluation **22.08** vs drive evaluator **22.89** drives/game, including kickoff/administrative counting conventions.

**Gate:** Existing historical replay, prospective mock outputs and statistical sequence evaluation remain reproducible, distinguishable and independently runnable. No observed outcome can leak into the prospective result.

### M1. Evaluate a real 3D physics foundation (deferred research)

**Goal:** Stop depending on horizontal-only player contact in a project intended to simulate 3D physical interactions.

- [ ] Audit the current renderer vs world solver: which 3D visuals are physically driven, which are animated, and which player contacts only use horizontal circles.
- [ ] Prototype **Rapier 3D** and **Jolt** without rewriting the whole site. Evaluate a representative headless Node runner and browser/Three.js binding.
- [ ] Build one RB and one defender using actual **3D rigid bodies with orientation**, volumetric colliders and collision/constraint feedback.
- [ ] Test head-on, oblique, rear, side and low-speed contact; mass and speed changes; attempted wrap, missed wrap, drag, fall and escape. Don't pick the result through a random `tackleWon` gate.
- [ ] Test grounded player balance and fall/recovery controls; decide where articulated joints/active ragdolls are necessary. A capsule-only collision prototype is a starting experiment, **not** final tackle realism.
- [ ] Verify 3D ball collision interaction with bodies; maintain believable projectile dynamics.
- [ ] Test identical seed/initial condition repeatability, 22-player simulation stability, performance on Node/browser/mobile, and licenses.

**Gate:** A documented head-to-head comparison recommends a solver with reproducible **physical** 3D collisions and a practical migration boundary, with a working tackle prototype whose outcome isn't secretly anchored or selected. If neither candidate meets requirements, report the failure rather than committing blindly.

**Decision today:** **No solver adopted yet.** Three.js stays the renderer; replace or refactor the underlying player physics layer only after M1 evidence.

### M1 research result — 2026-10-22 (committed, not adopted)

**Status: comparative prototype completed; migration gate still open.** See [3D physics evaluation report](https://github.com/micahp/gridiron-physics/blob/e130f3a101adae59a276613a81c34956e22de1fb/research/physics-3d-evaluation/REPORT.md), [machine-readable results](https://github.com/micahp/gridiron-physics/blob/e130f3a101adae59a276613a81c34956e22de1fb/research/physics-3d-evaluation/results.json) and [commit `e130f3a`](https://github.com/micahp/gridiron-physics/commit/e130f3a101adae59a276613a81c34956e22de1fb). Branch: `research/3d-physics-engine-evaluation`, based on `feat/free-run-pass-physics` at `7385acb`. Main production physics files were not modified.

**Measured:** Both Rapier 3D and Jolt resolved genuine 3D dynamic body contacts and falls using five rigidly attached 3D colliders per player. Head-on, side, rear, fast, slow and oblique collisions were exercised. In a controlled escape-with-strength-motor scenario, **both carriers still fell**. A football-shaped rigid body made receiver contact under both engines, but neither a secure catch nor ball control/deflection outcome was modeled. The figures represent **contact feasibility**, not completed NFL actions.

**Runtime:** On one AMD EPYC / Node 22 host, 1,000 22-player episodes each simulating 0.25 seconds / 30 physics steps / 110 player colliders: **Rapier 7.62 ms per episode; Jolt 3.53 ms**. Jolt was about 2.16× faster in this *proxy only*. Costs of articulated players, balance controllers, grasp, ball handling, full plays, startup and mobile performance were **not** measured. Cross-platform determinism was **not** demonstrated; fixed initial-state replay worked within the harness. Its seed was metadata because the test had no random behavior policy.

**Architecture finding:** Preserve custom **football decisions and locomotion/balance controllers** but pass dynamic forces/torques into a mature solver for 3D contact. Do not preserve the existing planar contact integrator as the player collision authority. Keep Three.js. Rapier remains the **first integration candidate**, Jolt an active challenger. **No production solver change is justified yet.**

**Next M1b gate, before selecting or migrating the solver:**

- [ ] Build a physically resolved **wrap/grab and grip-release** scenario with an actual hold/constraint and measured failure, not just impact, tilt or a random success draw.
- [ ] Demonstrate a successful **broken tackle** with controlled differences in balance, momentum, contact geometry or grip force; a strength motor that still falls is not a broken tackle.
- [ ] Add **upright balance, grounded recovery and control** to avoid treating any rigid-body tip as completed football tackling.
- [ ] Demonstrate **ball-hand contact and secure possession**, and a physically driven incomplete/deflection alternative. Merely colliding with the receiver torso does not count as a catch.
- [ ] Rerun both engines under the **same** controllers, shapes and grasp/ball policies; compare football outcomes and runtime, not uncalibrated cross-engine impulses.
- [ ] Test 22-player full-play-length and repeated-drive scenes, memory and startup, browser/mobile, cross-machine replay, and multi-player piles.
- [ ] Keep a strict migration seam (`engine/physics3d/`) so historical reconstruction and existing tests continue working.

**Decision rule:** Promote a solver only when a grasp/balance/ball-control prototype passes physically meaningful football cases and remains reproducible and performant. If both pass, compare measured integration costs and validated results, not the 0.25-second speed proxy alone.

### M1 contact-energy follow-up — 2026-10-23 (diagnostic, not adoption)

**Source:** [3D engine evaluation revision `ba5661a`](https://github.com/micahp/gridiron-physics/commit/ba5661ac912d89e2d66ae1cb56fdd55d0bfa0eef), [report](https://github.com/micahp/gridiron-physics/blob/ba5661ac912d89e2d66ae1cb56fdd55d0bfa0eef/research/physics-3d-evaluation/REPORT.md), and [1,440-frame contact-energy ledger](https://github.com/micahp/gridiron-physics/blob/ba5661ac912d89e2d66ae1cb56fdd55d0bfa0eef/research/physics-3d-evaluation/results/contact-energy.json). Branch `research/3d-physics-engine-evaluation`; no production physics changes.

- **Question:** Does the Jolt 60°/6 m/s lower carrier peak tilt arise from coupled energy transfer into the defender or from numerical/accounting differences? Follow-up traced two angles/speeds, each engine and dynamic/kinematic defender modes (8 runs × 180 frames).
- **Observed:** Jolt 60° 4/6/8 m/s peak carrier tilts **86.4° / 58.0° / 67.7°** vs Rapier **84.4° / 90.0° / 92.7°**. The quaternion tilt metric was independently checked; a kinematic-defender control does not reproduce the 6 m/s dynamic reversal. The energy ledger heuristically labels the central Jolt case as dominated by defender-motion energy activity rather than the measured normal-impulse residual; corresponding Rapier case is residual-dominant.
- **Do not overinterpret:** Jolt normal impulses are inferred from point-velocity change; Rapier reports solver impulses. Normal-only impulse work is not total contact work; tangential friction, damping, positional correction and kinematic external work remain unmeasured. A large residual is **not proof of nonphysical energy** or a broken solver. Ground/body contact persisted every frame, so the strict contact-free gravity-only conservation bound had **zero qualifying frames** and remains untested.
- **Interpretation:** Paired-player and ground-contact dynamics can produce nonmonotonic tilt even when an isolated impulse response is monotone. The scene still has no active balance controller, grasp, grip break, articulated limbs, secure catch or football-level tackle outcome.
- **Next gate:** Construct a truly contact-free ballistic/gravity control that exercises the energy bound; when evaluating tackle realism, include full external-force/contact work or explicitly report what is missing. Prioritize physical grasp/balance/catch scenarios rather than inferring football quality from energy-ledger heuristics.

**Related work outside this repo:** [Legendary Picks NFL v0.2 clock intervention `b439fe8`](https://github.com/micahp/legendarypicks/blob/b439fe86e5e0fe6896bcbd87911d2e4e4803ba5e/docs/DRIVE-EVAL-nfl-sequence-v0.2-clock-2026-10-22.md) improved kneel timing and drive endings but still lacks realistic clock runoff. It changes the **statistical play-call model**, not the 3D physics layer, and is not a production predictive improvement.

### M2. Build and validate core physical football interactions (goal retained; advanced 3D requirements superseded)

**Goal:** A tackle, blocked rusher and pass should be genuine 3D interactions that can fail or succeed for explainable reasons.

- [ ] Runner locomotion: controlled acceleration, turns, lateral cuts, balance and ball carriage in 3D; avoid animation that contradicts body geometry.
- [ ] Blocking: engagement, contact angle, leverage, resistance, block shedding, pursuit and pocket collapse.
- [ ] Tackling: attempt, arm/torso contact, grip or constraint, drag, assisted tackle, failed wrap, true after-contact movement and falls. Record what *physically* caused loss of possession or stop.
- [ ] Passing: QB posture/release, throw trajectory, receiver route position, defender positioning and physically meaningful contest/reach/catch or deflection.
- [ ] Instrument intermediate events: contact positions and normals, impulses, forces/torques, orientation, foot/ground contacts, receiver separation, ball position/height, QB time-to-throw, time-to-pressure, carry termination.
- [ ] Test paired scenarios with only one changed geometry/control input. Replays must show *why* the outcome changed.
- [ ] Compare feasible tracking/film examples without implying source footage provides the missing biomechanics.

**Gate:** At least one independently resolved run, tackle/broken tackle, completion/incompletion and defender contest per matchup direction, with annotated diagnostic replay, physically plausible geometry, stable simulation, and no hidden statistical target spot.

### M3. Player-rating and behavioral sensitivity audit (historical plan; focused tests by default)

**Goal:** Make ratings change *behavior and physical capacity* rather than simply assigning a success label.

- [ ] Trace `SPD/ACC/AGI/STR`, `THA/THP/AWR`, `CTH/RTE`, `PBK/RBK`, `PMV/FMV/BSH`, `TAK/PUR`, `BTK/ELU/CAR`, `MCV/ZCV/CIT`, and kicker ratings from historical source → computed attribute → solver/controller → observable event.
- [ ] Track per-attribute uncertainty, production volume, imputed combine inputs and missingness.
- [ ] Run **paired-seed, one-at-a-time** changes of realistically sized ±5/±10 rating points. Report response direction, magnitude, uncertainty and unsupported effects.
- [ ] Separate movement-derived influences (e.g., speed affecting separation) from random skill checks (e.g., catch probability after reaching the ball).
- [ ] Audit failure modes: bad pass timing, receiver-ball misalignment, impossible contact, overly frequent broken tackles, unused ratings and unearned team skill advantages.
- [ ] Preserve real roster eligibility and stable IDs; no post-kickoff data in a pregame snapshot.

**Gate:** Core ratings have documented, interpretable sensitivity curves; important nonresponses or unrealistic effects remain explicitly open. No unverified ratings are presented as measured player capabilities.

### M3 research result — 2026-10-22 (ratings audit, no engine changes)

**Status: reproducible diagnostic completed; ratings are not validated or adopted.** The ratings agent pushed [commit `c9d4e6f`](https://github.com/micahp/gridiron-physics/commit/c9d4e6f51630f911a671d1b60f23513d8e5e7e30) on [`research/rating-audit-2026-10-22`](https://github.com/micahp/gridiron-physics/tree/research/rating-audit-2026-10-22), based on `feat/free-run-pass-physics` at `7385acb`. See [35-rating inventory](https://github.com/micahp/gridiron-physics/blob/c9d4e6f51630f911a671d1b60f23513d8e5e7e30/docs/RATING-AUDIT-2026-10-22.md), [paired-seed rating probes](https://github.com/micahp/gridiron-physics/blob/c9d4e6f51630f911a671d1b60f23513d8e5e7e30/docs/RATING-PROBE-2026-10-22.md), and JSON results. The engine itself was **not modified**.

- **Attribute wiring:** Of **35 player ratings**, **16 are referenced in engine logic and 19 are not**. This is an engine-read audit, not a claim that all 19 are unrelated to physical performance: e.g. sprint `vmax` is calculated directly from a measured/imputed 40-yard time, while visible `SPD` comes from that same underlying input. The `+10` WR1 pass null probe found **0/200** event/end-state changes for each of the 19 unread ratings, within that specific scenario.
- **Critical correctness defect:** Sack chance consults **the QB's `PBK`** against defender `PMV`, rather than the actual blocker or modeled rush/contact. All seven QBs in the snapshot have a `PBK=48` low-confidence placeholder. This needs an explicit mechanism/correctness fix, not new rating data alone.
- **Defensive interception placeholder:** `CIT` is 48 for **all 64 CB/S/LB/EDGE** players in the snapshot, yet the interception path reads defender `CIT`. This rating is derived for receivers, whose `CIT` isn't read by their catch path.
- **Weak or thresholded sensitivity:** Drake Maye's `THA=91` aim-error standard deviation is only about **2.3 cm**, against receiver horizontal reach of radius +1.6 m; +5/+10 THA changed **0/200** outcomes, −5/−10 only **1/200**. `max(BTK, ELU)` and `max(ELU, AGI)` create threshold effects: Henderson's smaller BTK changes are masked, while ELU +10 moved mean run gain **2.07 → 4.46 yards** in one controlled scenario. Odunze `CTH+10` moved catch rate **0.560 → 0.650**, consistent with the hand-authored formula, not independently validated.
- **Probe coverage failure:** **0 sacks, 0 pressures, 0 INT and 0 pass breakups across 6,000 pass-probe executions**. In these scenarios defenders did not reach the QB/ball, so pass-rush and interception sensitivities remain **unmeasured**. All baseline throws ended in catch or drop; this is not realistic pass-outcome coverage.
- **Seed diagnostic:** A `THP` change shifted release/ball timing and random draw consumption, causing 37–49% outcome flips and nonmonotonic catch totals. Paired play IDs do **not** guarantee aligned random substreams after a branch divergence; establish event-specific draw streams or fixed-trajectory controls before causal attribution.
- **Uncertainty:** Forty times were imputed for **50/84 NE (60%)** and **40/82 CHI (49%)** players; Maye's six combine drills were all imputed. Several formula-derived attributes inherit the low `0.15` placeholder-confidence label instead of evidence-appropriate confidence. All OL `PBK` confidence is zero. This limits physical-strength claims.
- **Coverage:** The agent probed **10 of the 16 engine-read attributes** on one route/run formation per case. This is a research audit, **not** a complete cross-position validation harness, historical Madden-data study, or NFL validation.

**M3 next gates (coordinate with M1/M2 3D solver work):**

- [ ] Classify every attribute as physical input, independent controller input, derived/display-only, intentionally reserved, or wiring defect; don't fabricate effects just to use all 35.
- [ ] Instrument real *opportunities* for QB pressure/sack, defender pass contest/INT, incompletion, and true tackle contacts; create scenarios that reach those mechanics and ensure failures remain possible.
- [ ] Correct the QB-PBK sack dependency behind dedicated regression tests, then transition to a physics-based blocker/rusher/QB contact and decision model.
- [ ] Replace placeholder defender `CIT` with a documented eligible, defensible estimator or keep it explicitly unvalidated; distinguish interception opportunity from hand-catch success.
- [ ] Give `THA` meaningful, measurable effects on release/targeting under actual 3D coverage and receiver separation, but **do not arbitrarily widen throws** to match league rates.
- [ ] Audit and decompose `ELU/AGI/BTK` masking and `THP` timing/RNG divergence; require controlled policies and stable event-specific streams in sensitivity tests.
- [ ] Repair confidence propagation for formula-derived attributes and publish individual ratings with uncertainty, especially imputed drills and OL estimates.
- [ ] Evaluate on multiple routes, pressure states, player pairs, and calibrated physical events; compare to real observed conditional outcomes with named denominators and held-out cuts.
- [ ] Keep historical Madden rating availability, licensing and training as a separate **feasibility study**. Better rating targets won't cure unwired behaviors or invalid interactions.

**Promotion rule:** Realistic changes in estimated ratings must produce intelligible changes in *causal intermediate events*, and those changes must be calibrated independently; a matched formula alone isn't validation.

### M4. **One complete physical drive per offense**, then full games

**Goal:** Establish the missing link between a believable play and a believable *possession*.

- [ ] Connect a **prospective action-selection** adapter: statistical generator chooses play/formation/participants given state, but **does not hand physics an answer**.
- [ ] Physically resolve every eligible run/pass. After each result, use LP's legal game-state reducer to update ball spot, first down, possession, clock, team and player counters.
- [ ] Generate **one full Patriots offensive drive against Bears defense**, then **one Bears drive against Patriots defense**, with different seeds and no manually forced outcome.
- [ ] Render the entire sequence in Three.js (play chooser, field position, down/distance, score, clock, replay and provenance).
- [ ] Compare full drives against real NFL examples: runs/passes, snaps/drive, first downs, net yards, time elapsed, conversion opportunities and ending categories.
- [ ] Give all unsupported branches (punt, field goal, penalty, safety, turnover recovery) explicit **statistical fallback / not-physically-modeled** labels. Keep fallback share in evaluations.
- [ ] Extend to full games **only after** drive-state reconciliation and possession continuity pass.

**Gate:** Two independently executed, reproducible drives complete with valid legal state, traceable player outcomes and no fabricated physics. Differences from statistically generated outcomes are recorded, not suppressed.

### M1b result — 2026-10-23: physical grip and balance research completed

**Source:** [M1b report](https://github.com/micahp/gridiron-physics/blob/research/m1b-physical-tackling-grip-balance/research/physics-3d-evaluation/m1b/REPORT.md), [versioned research branch](https://github.com/micahp/gridiron-physics/tree/research/m1b-physical-tackling-grip-balance), commit `75b07d2`. Changes remain off `main`.

**Observed:** Both Rapier and Jolt produce contact-dependent **retained-grip tackle**, **grip overload followed by fall, recovery and escape**, and **clean missed-contact attempt**, plus bounded-torque balance recovery/failure and asymmetric falls. The grip is a compliant torso-to-torso spring/damper applying forces/torques, **not** articulated hands, arms or solver-native grasp constraints. The broken-tackle demonstration includes the carrier falling and recovering; it is not yet an upright break. Variations in strength advantage, low grip height and stronger drive were inconclusive; only a weak grip capacity consistently created escapes in the current controlled sweep. No calibrated NFL tackle thresholds established.

**Energy control:** Isolated airborne gravity-only run (2,400 steps at 1/1200 s): max relative frame drift **Rapier 1.225%**, **Jolt 2.286%**, inside the experiment's 4% tolerance. This is a different timestep/harness than prior 120 Hz energy controls; it does not overturn them or prove exact conservation.

**Continuous 22-player proxy:** 100 seconds simulated per repeat, 3 repeats/engine, median wall time per simulated second **Rapier 54.92 ms**, **Jolt 33.79 ms**. Not a production speed verdict; body representation, iteration defaults and exposed diagnostics differ. Process memory deltas are too noisy to rank.

**Viewer:** [M1b Three.js replay UI](https://github.com/micahp/gridiron-physics/blob/research/m1b-physical-tackling-grip-balance/research/physics-3d-evaluation/m1b/index.html) can select Rapier/Jolt and four animations, scrub frames and overlay colliders, contacts, torque and grip. This is the foundation for a **per-version immutable visual regression archive**, but it is not yet a public hosted archive.

**Decision:** M1b **controlled feasibility accepted**, neither solver adopted into production. Move next to M4b adversarial gang-tackle / half-sack / tush-push / loose-ball pileups with archived fixed-camera recordings, and a matched secure ball–hand contact/possession test. When evaluating agent reports, distinguish a completed specific controlled case from unimplemented biomechanical mechanism.

### M4b. Adversarial many-body football physics and visual regression archive (deferred research)

**Requirement, 2026-10-23:** Before replacing the low-level player solver or claiming realistic tackling, stress-test the highest-contact situations in true 3D and keep a reviewable **visual archive for each tested version**. This runs as **isolated physics research** on the current `research/3d-physics-engine-evaluation` workstream, not a production migration.

**Mandatory scenario fixtures:** (1) fumble with a truly loose 3D football and 2-v-2, 4-v-4 and crowded pileup/recovery attempts; (2) simultaneous 2-, 3-, and 4-defender tackles of a moving carrier with defenders approaching from multiple angles; (3) two-defender shared quarterback sack and a one-defender counterfactual; (4) tush push / short-yardage scrum with offensive and defensive lines and a quarterback/carrier being driven forward. Include near-miss, failed grip and recovered balance controls. Progress from simplified geometry to articulated contacts explicitly; never label mere torso contact a secure fumble recovery or a completed tackle.

**Physical questions:** contact stacking, penetration, stability, friction and traction, balance/recovery, grip and release, forces/torques through multiple bodies, ball escape/occlusion and secure possession, frame-safe outcome attribution (half sack requires two defenders meaningfully contributing, not a random label), and ball spot/forward progress derived from the simulated sequence. Distinguish raw physical events from official scorer attribution. The presence of 22 bodies on a field is not a multi-body pileup benchmark.

**Archive output:** Each versioned fixture has pinned seed, solver/version/WASM hash, code commit, player shape/controller/ratings/input snapshot, timestep, starting geometry, duration, contact/energy/constraint-event JSON, and **actual viewable browser replay/video** at fixed All-22, sideline and contact-close cameras. Three.js remains the viewer. A viewer index should choose fixture × solver × version and play/pause/scrub a deterministic recorded transform timeline with contact/constraint overlays. Preserve prior clips and representative golden frames; never overwrite a historical version in place. Keep manageable visual artifacts under a versioned research folder; use an explicitly linked versioned release/artifact store if video sizes are excessive. Programmatic tests should check event invariants and finite state; visual diffs are diagnostics, not an excuse to reject legitimate solver rendering changes.

**Acceptance:** Every fixture runs headlessly and in Chromium with fixed seeds, every replay can be reopened at a pinned version, and contact outcomes are demonstrated or explicitly labeled unsupported. Benchmark warm/cold, memory and time-to-simulate full-contact intervals on both Rapier and Jolt where feasible. Do **not** choose a solver on the earlier 0.25-second low-contact proxy alone.

**Latest research correction:** [Gridiron physics commit `edd4057`](https://github.com/micahp/gridiron-physics/commit/edd4057d97af61700fdec9bca3433f9065bf63d1) extends contact testing to 900 ticks and withdraws the prior Jolt “energy diverted into defender motion” attribution: the limited normal-impulse ledger **cannot identify** the mechanism. Contact-free tackle-scale gravity controls measured max per-step / cumulative energy drift **Rapier 0.090421 / 4.222032 J**, **Jolt 0.360987 / 16.963764 J**, exceeding the earlier 0.05 J-per-step hypothesis. These values apply to the controlled free-fall configurations, **not** full player-contact energy conservation.

### M4b result — 2026-10-23: multi-contact archive complete; football mechanism gates still open

**Evidence:** [M4b report](https://github.com/micahp/gridiron-physics/blob/f7a346fbba76601a1f6cd6e3ef9713a0f8d4ce8b/research/physics-3d-evaluation/m4b/REPORT.md) and [commit `f7a346f`](https://github.com/micahp/gridiron-physics/commit/f7a346fbba76601a1f6cd6e3ef9713a0f8d4ce8b) on `research/m4b-multiplayer-contact-archive`. **No production solver change or engine adoption.** The branch and `research/m1b-physical-tackling-grip-balance` have diverged, so isolate/adapt the valuable mechanisms before integration rather than merging the entire experimental branch history.

**Observed:** 16 controlled 7.5-second scenarios, two rigid proxy body profiles, Rapier/Jolt, 64 current replay files, 41-input sweeps / **164 stress runs** with zero nonfinite states. The versioned Three.js archive supports synchronized replay across solver/profile/commit and three fixed cameras, with 60 referenced screenshots and 10 VP9 videos. Runs and failures remain archived. Local viewer: `npm run serve` then `http://localhost:8080/research/physics-3d-evaluation/m4b/archive/`.

**Causal-contact boundaries:** Opposing two-defender tackle and compound two-rusher quarterback contact each physically occur within one 120-Hz step; the latter has **no completed sack**. Some three-defender and staged-sack fixtures have **no body contact**. A compound eight-player pile releases a dynamic football, but configured impulses/contact-triggered release are **not force-derived grip failure**, and secure possession/recovery is **unimplemented**. An eight-player tush push and 22-player line produce contacts, but snap reception, official spot and first-down outcome remain unresolved. No articulated player bodies or hands.

**Numerical concern:** Maximum reported player-proxy penetration is **0.300 m (Rapier capsule)**, **0.307 m (Jolt capsule)**, **0.250 m (compound)**. This is too large to ignore in crowded contact, even though simulation stays finite; record maximum **and duration/distribution** of penetration before/after solver/controller changes. Neither solver has been validated against NFL tackle, joint or pileup behavior.

**Next gated tasks:**
- [ ] Converge M1b balance/grip event vocabulary and M4b many-body archive on **one research adapter** without production changes; replay historical fixtures exactly for regression.
- [ ] Fix no-contact intended interaction cases, with explicit per-fixture physical opportunity assertions and passed/failed/inconclusive criteria.
- [ ] Diagnose deep penetration under line/pile loads; compare timestep, collider sizing, solver iterations, effective material, balance/drive force and spawn geometry using the same scenes on both engines. Do not simply clip positions to hide overlap.
- [ ] Create a **physically derived** ball release: contact force/constraint loading causes cradle or hand-proxy attachment failure. Demonstrate both retained and lost possession, then an *actual secure recovery* requiring sustained hand/ball control, versus deflection and failed recovery.
- [ ] Make a completed joint sack and credible short-yardage ball possession/forward progress possible before adopting football outcome labels; retain separately attributed physical contributors versus official grading.
- [ ] Preserve pinned screenshot/video/replay archive per code/solver version; control artifact sizes and validate archive integrity. No solver promotion until mechanism + numerics + independently calibrated outcomes pass.

**Decision:** M4b **research infrastructure completed**; **physical football mechanisms still partially missing**. Do not promote either solver or claim NFL predictive validity.

### Cross-sport movement research result — 2026-10-23: hockey v0.1 shared movement interface

**Evidence:** [Legendary Picks ten-game hockey multi-agent movement report](https://github.com/micahp/legendarypicks/blob/e43c09fe7d1f955794717099f53be3392ee8e6ea/docs/research/NHL-MULTI-AGENT-MOVEMENT-REPORT-2026-10-23.md) and [Gridiron hockey controller/replay research](https://github.com/micahp/gridiron-physics/tree/896e71e533259b39df6223183ed2b052b9ab7487/research/hockey-movement-v0.1); research commits LP `e43c09f`, Gridiron `896e71e`. Both off main/development and production solvers unchanged.

**Working infrastructure:** A separate sport-neutral `engine/movement/` API offers `initializeMovementScene`, `proposeMovement`, `stepMovement`, `recordMovementFrame` and `replayMovement`; hockey supplies rink geometry, independently learned policy and explicit ordinal 2D position constraints. A browser-validated Three.js four-panel viewer compares observed tracks with M0 independent, M1 interaction-aware and M2 interaction-plus-constraints policies. **206** archived scenes, **seven** reference clips, and exact reported archived-vs-browser policy path parity (**0.00000 ft**) demonstrate a reproducible research/UI seam without modifying the NFL solver or invoking Rapier/Jolt.

**Failed model promotion gate:** Ten previously examined *anonymized high-calibre hockey* games, **200** rollout starts, prediction at +1/+5/+15/+30/+45 **ordinal Image Id increments (not seconds)**. Autonomous +45 position error M0 **13.575 ft**, M1 **12.178 ft**, M2 **12.170 ft**; but M1 worsened the +1 position error **0.200→0.205 ft**, violating the frozen rule. At +45, M1 also worsened **pair-distance error 7.929→8.554 ft** and **team spacing 5.615→6.674 ft**. M2 reduced boundary violations **0.069→0** and below-floor pairs **0.395→0.109 per scored state**, but its +45 position improvement relative to M1 was not established. Thus these policies do not establish coherent joint movement or physical dynamics and are **not adopted**.

**Important scope:** There is **no documented subsecond timebase**, verified across-game athlete identities, reliable event/tracking alignment, physical contact labels, known puck possession or true 3D motion. The rink-side display is a camera rendering of 2D positions. Puck advancement is an explicitly nonphysical helper. There is no licensed NHL live-forecast upgrade or evidence that these ordinal controls map to football locomotion. Any shared code merge should be **an isolated infrastructure-only PR**, not a model or solver change.

**Next cross-sport movement gate:** Analyze relative pair distances, defense/teammate spacing and coordinated cut/closing trajectories over the full rollout, not just individual end-position or global occupancy; evaluate a shared-state joint policy with correlated movement intents and a preregistered short-horizon **plus** pair-spacing success criterion. Preserve M0, archived negative findings and per-version viewers; don't use the ten inspected games as a new untouched validation set. Time-calibrated physical claims await independent timestamped, identity-validated tracking.

### M4c result — 2026-10-23: force-derived control and shared takedowns work; penetration tails still fail

**Source:** [M4c report](https://github.com/micahp/gridiron-physics/blob/8ead484e08de6acdc934f33fe279347713dc289e/research/physics-3d-evaluation/m4b/M4C-REPORT.md), [preregistered gates](https://github.com/micahp/gridiron-physics/blob/8ead484e08de6acdc934f33fe279347713dc289e/research/physics-3d-evaluation/m4b/M4C-PREREG.md), branch `research/m4c-contact-possession-resolution`, final commit `8ead484e` (simulation source `82a484fe`). Production solver unchanged.

**Controlled mechanisms:** Shared M1b/M4b research interface preserves original three M1b tackle outcomes and 16 M4b cases. Both solvers demonstrated independent two-defender contact and completed takedown, completed shared and staggered sacks, grip release with a second grip retained, upright multi-grip escape, retained two-point ball control during contact, force-overload fumble, failed hand-proxy recovery, secure sustained two-point recovery, and center-to-QB reception during short-yardage scrums. Competing ball recovery remains unresolved; the throw-window ball departs QB before later fall but never completes a pass/catch. The three-defender upright fixture makes contact but does not reach a fall condition. Grips and catches remain *force-based rigid-body proxies*, **not articulated hands or empirically calibrated mechanics**.

**Matrix and numerical gates:** **104/104** mechanism-assertion runs (13 fixtures × 2 engines × 2 nominal seeds × 2 input configurations) passed, with **57** sensitivity runs finite. Seeds are fixture identifiers; no random draws exercised. At fixed 120 Hz across 52 runs/engine and 55,104 step samples, measured maximum penetration **Rapier 0.11874 m**, **Jolt 0.10294 m** (both under preregistered 0.15 m per-run max), but **20/104** runs exceeded the registered **0.05 m per-run p95** and **10/104** exceeded **0.025 m per-run duration-weighted mean** thresholds. Pooled statistics including zero-contact frames cannot replace per-run gates. M4b maxima of 0.300/0.307 m are different scenarios/geometry, not a controlled numerical improvement estimate. A Jolt 1/60-second sensitivity case reached **0.24261 m max / 0.15925 m p95**; robustness is timestep-sensitive. Cross-machine/release determinism is not established.

**Decision:** **M4c mechanism milestone accepted, numerical gate incomplete, no solver promotion.** Prefer **Rapier as first telemetry-rich isolated ratings-to-physics prototype**, retaining Jolt as active competitor. Jolt currently lacks comparable exposed native contact impulses in this JS wrapper; estimates are not identical measurements. No NFL outcome-rate validity or production readiness established.

**Next gated experiment:** Freeze a small football-mechanism suite at **1/120 s**, use matched athlete geometry and independently varied *measured physical parameters* to test acceleration, balance, grip strength, ball security, blocking and tackling. Contrast Gridiron's current estimated inputs with carefully mapped Madden 27 rating *proxies* in a separate immutable research snapshot; do not convert 0–99 ratings directly to SI forces without an explicit calibrated sensitivity mapping. Trace each change to contact/force/intermediate outcomes, preserve neutral controls, and report unused attributes. In parallel, isolate problematic p95/duration-weighted penetration fixtures, vary solver/timestep/geometry independently, and explicitly retain failure status. Do not activate the production solver or choose a winner before numerical and empirical gates pass.

### M4d and legacy tackle-hold research — 2026-10-23: ratings affect behavior but remain uncalibrated

**Research sources:** [M4d Madden 27 input pilot](https://github.com/micahp/gridiron-physics/blob/research/m4d-madden27-tackle-pilot/research/physics-3d-evaluation/m4b/m4d/M4D-MADDEN27-INPUT-PILOT.md), on `research/m4d-madden27-tackle-pilot` (**one commit ahead of M4c**); [legacy tackle-hold experiment](https://github.com/micahp/gridiron-physics/blob/0db20fef9a3a939581ad1a27d8cb2829428946f6/docs/research/TACKLE-HOLD-COUNTERFACTUAL-2026-10-23.md), commit `0db20fe`, on `research/gridiron-tackle-physics-2026-10-23`. Both isolated; **no shipped code or `main` solver adoption**.

**M4d controlled findings:** Agent imported EA's official Madden NFL 27 Week 6 player page values for Saquon Barkley (103 kg, STR 81) and Zack Baun (102 kg, STR 80) into the M4c `possession-retained` fixture, with generic controls and same-EA-weight conditions. Other Madden ratings (BTK/TRK/CAR/TKL/HTP) stayed unused; directly passing STR into M4c balance controller is uncalibrated. **12 runs** (3 configurations × 2 solvers × 2 exact repeats) stayed finite. EA-listed weights preserved contact; EA weights plus STR caused **Rapier to lose runner-defender contact**, while Jolt still contacted. Neither engine demonstrated a completed tackle; all **12/12 failed M4c per-run 0.05 m p95 penetration**, and all 6 Rapier runs failed 0.025 m weighted-mean penetration. Two identical repeats do not prove broader robustness.

**Legacy alternative:** Separate `world.js`/`play.js` research branch scales *post-wrap* drag by `gripFactor(TAK)/gripFactor(max(BTK,ELU))`, using estimated Gridiron ratings and an arbitrary 0.5–1.5 scalar, **not Madden values**. Two-body contact-travel sweep changes monotonically in expected directions; across 200 seeded NE–CHI full-play probes changes are modest and may mix selection/time effects. The checked-in legacy prototype distribution fixture **fails**, which the agent disclosed and did not regenerate. This is a research behavior change, not physics validation.

**Decision:** Preserve both as separate ablation reports. **Do not merge legacy 2D/2.5D hold physics into M4c 3D solver or onto `main`**; translating a rating directly to an SI force or a controller scale is unvalidated. M4d provides first evidence of *parameter sensitivity*, not realistic player-specific dynamics. Published Madden ratings also should not override independently measured mass when available.

**Next falsifiable task:** Within a branch **forked directly from M4c**, isolate the Rapier contact discontinuity by changing mass and STR separately, with tiny param sweeps near the 80→81 STR threshold and matched Jolt runs, logging exact starting state, contact opportunities, contact events, balance control torque, applied forces, minimum gap, penetration, step-by-step trajectories and grip/carry loads. Repeat on multiple already-passing M4c scenes and negative controls; record whether contact appears/disappears because of true trajectory differences or instrumentation, and improve p95/mean numerical gates **without relaxing registered criteria**. Only after that evaluate a bounded, explicitly hypothetical rating→physical-parameter function and compare against field outcomes. Keep legacy branch independently testable, not production-active.

### Research coordination gate — 2026-10-23: freeze one Madden-to-contact comparison protocol

Two independently completed, isolated experiments use the same NE–CHI player pairing, but **different football models**: the [M4d NE–CHI Rapier/Jolt physical-input pilot](https://github.com/micahp/gridiron-physics/blob/research/m4d-ne-chi-madden27-probe/research/physics-3d-evaluation/m4b/m4d/M4D-NE-CHI-INPUT-PILOT.md) and the [legacy 200-play tackle-hold probe](https://github.com/micahp/gridiron-physics/blob/research/madden27-tackle-physics-probe/research/madden27-tackle-hold-probe/REPORT.md). Both use Madden 27 Week 6 player details for TreVeyon Henderson and Devin Bush, but legacy scales post-wrap drag with TAK/BTK/ELU, while M4d passes only EA-listed masses and uncalibrated STR into an existing balance controller. Their absolute outcomes cannot be used as a cross-engine A/B or proof of real NFL validity.

**Active coordination contract:** [Ratings-to-Physics Coordination, 2026-10-23](docs/research/RATINGS-TO-PHYSICS-COORDINATION-2026-10-23.md), commit `d98efd0`. Assign distinct ownership to 3D M4c/M4d physics, legacy `engine/world.js`/`play.js` tackle hold, and one report-only integration coordinator. All contributors freeze source hashes, exact engine refs, player profiles, predeclared comparisons, failure numerics, within-implementation paired changes and supported/unsupported units. No permission to merge either legacy engine modifications or Madden-to-force mappings into `main` or LP production.

**Immediate action:** Run the same *questions* using separately controlled within-engine ablations and publish one normalized, failure-aware comparison, including the Barkley/Baun Rapier contact disappearance, no completed tackle in the NE–CHI M4d fixture, and legacy post-wrap carrier-travel reversal. Neither pilot satisfies the existing M4c penetration distribution gates. Integration choice follows coordinator review, not two independent agent completion messages.

### 2026-10-23 research gate: role-centred tackle hold exposes far-wrap acceleration defect

### Integrated ratings-to-physics review — 2026-10-23: M4d audit completed

### M5. Rare events and special teams

**Goal:** The engine can eventually produce both ordinary and exceptional outcomes for football reasons.

- [ ] Sacks: pass-protection breakdown, pursuit, QB evasion and contact **before** ball release.
- [ ] Interceptions: arrival geometry, catchability, defender hands/contests and return opportunity.
- [ ] Fumbles: physical ball-control/release condition, genuinely loose 3D football, recoverability, possession and return yards.
- [ ] Kicks: FG attempt policy belongs to the game-state layer; physics resolves foot/ball interaction, distance, crossbar/uprights, wind/drag as relevant, makes/misses and potential blocks/returns.
- [ ] Include punts, kickoffs, PAT/2-point decisions, penalties, timeouts and clock events through versioned rules/appropriately labeled temporary fallbacks. Separate rules policy from solver.
- [ ] Measure **opportunities until event**, not merely event totals. Name denominators: sacks/dropbacks, interceptions/pass attempts, fumbles/carries or plays with possession, FG misses/attempts at known distances.
- [ ] Compare event distributions and return outcomes to historical rates with uncertainty, including zero-event samples and conditional splits.

**Gate:** Supported events arise from real mechanics in matched examples; event frequencies and opportunity distributions are measured rather than invented to match a benchmark. Unsupported mechanics remain listed publicly.

### M6. Realism and forecasting evaluations

**Goal:** Determine whether the extra physical detail actually helps.

- [ ] Reuse the [drive evaluation's definitions](https://github.com/micahp/legendarypicks/blob/feat/gridiron-pbp-engine/docs/DRIVE-EVAL-nfl-sequence-v0.1-2026-10-22.md) and source manifests.
- [ ] Run a **paired** comparison on identical eligible pre-snap states and frozen pregame inputs: **A** statistical-only outcome sampler, **B** physical resolution, **C** predeclared hybrid/fallback.
- [ ] Measure physics quality, play outcome distribution, **drive endings**, points/drive, possessions, score variance/tails, player-stat joint coherence, and held-out probability quality (Brier/log loss, MAE/CRPS as applicable).
- [ ] Identify origins of errors rather than directly increasing scoring: clock/kneels, down-conditional pass yardage, 4th-down choices, red-zone behavior, kick placement, defensive-return scores.
- [ ] Compare against simple and stronger incumbent baselines, never only an unskilled constant.
- [ ] Report performance and compute budget for 1 play, 1 drive, 1 game and many seeded games; consider surrogate models for expensive micro-interactions.
- [ ] Preserve chronological train/tuning/holdout separation and prospective locks; no repeated holdout tuning.

**Gate:** Physics or hybrid earns adoption only with demonstrated value on the chosen metric and no unacceptable regression elsewhere. An impressive animation alone cannot pass the gate.

### M7. Playable research product and operations

**Goal:** Make the simulation inspectable and repeatable without confusing a prototype with a validated prediction.

- [ ] Keep **Three.js** for all camera modes and actual 3D player/ball rendering. Upgrade animation to follow physical rigid-body/joint states instead of only playing the result label.
- [ ] Add physics-debug mode: collider geometry, contact normals, constraints, forces, player centers of mass, trajectories, hit and throw timing, and provenance.
- [ ] In the browser: select matchup, lineup/ratings snapshot, play/drive, seed and run mode; rerun identical seed or vary one input.
- [ ] Show side-by-side statistical vs physics results with a **visible** baseline and confidence limitations.
- [ ] Check mobile performance and memory; keep rendering separate from high-volume headless simulation.
- [ ] Export versioned immutable scripts and physics frames that can be independently audited or replayed.

**Gate:** Another researcher can reproduce a specific play and drive, understand why the result occurred, and see the boundary between observation, generated decision, physical execution and statistical fallback.

## The current statistical baseline we are trying to improve

The following is a **Legacy/LP statistical sequence evaluation**, not a Gridiron Physics result. Test seasons 2022–2023, 543 games, 100 seeded simulated games per actual game. Trained on 2010–2021.

| Per-game / per-drive measure | Real | Statistical sim |
| --- | ---: | ---: |
| Team points per game | **21.83** | **18.59** |
| Team score standard deviation | **9.66** | **8.30** |
| Offensive TD-ended drives/game (both teams) | **4.54** | **3.73** |
| Punts/game (both teams) | **8.18** | **9.50** |
| Field-goal attempts/game (both teams) | **3.91** | **4.17** |
| FG make rate | **85.5%** | **84.9%** |
| Mean FG attempt distance | **39.2 yd** | **36.6 yd** |
| Third-down conversion | **40.4%** | **38.7%** |
| Fourth-down go share | **18.8%** | **14.4%** |
| Red-zone entry → TD | **54.9%** | **48.2%** |
| Drives ending in kneel/game | **0.97** | **0.07** |

The mean gap of **3.24 points per team** is “roughly one field goal,” **not** a proposed points adjustment. The average score and spread of outcomes both need work. Statistical model v0.1 has **no modeled team-strength outcome adjustment** and a winner Brier **0.2543** versus a **0.2466** constant home-win baseline. That is **not** an adopted forecasting edge.

## How we will work and record decisions

**Repositories have different jobs:**

- **Gridiron Physics** owns physical actors and contact, behavioral execution, replay visualization, physical ratings and micro-interaction tests.
- **Legendary Picks** owns the probabilistic baseline, historical data, game rules/reducer, locked forecasts and scoring evaluation.
- **Shared** owns schemas, identity, as-of snapshots, reproducibility and the explicit v1 playback vs future physically causal experiment distinction.

**Branch practice:** Development experiments run on separate branches/worktrees. Keep the baseline, source and evaluation outputs immutable. Do not merge unvalidated solver/behavior changes into the production forecasting path. The fact that this roadmap is on `main` does not mean any experimental implementation has been promoted.

**Experiment record (append per milestone):**

```md
### YYYY-MM-DD — [experiment / change]
- Status: proposed | in progress | tested | adopted | rejected | blocked
- Question and hypothesis:
- Branch, commit and input-as-of snapshot:
- Baseline, variant and controlled difference:
- Historical sample / restrictions / denominators:
- Seed setup, count and runtime:
- Physical / play / drive / game metrics + uncertainty:
- Representative replays or result files:
- Unexpected results and limitations:
- Decision and rationale:
- Next falsifiable test:
```

**Update rules:** Link the source experiment and commit, preserve negative findings, label assumptions, and annotate any superseded conclusions. Avoid overwriting old evaluation figures with newer experiments that use a different denominator or scenario. Review the [LP research notebook](https://github.com/micahp/legendarypicks/blob/dev/docs/SIMULATION-LEARNINGS.md) when changing cross-project architecture or evaluation claims.

## Decision log

| Date | Type | Decision |
| --- | --- | --- |
| 2026-10-22 | **Requirement** | All prospective player contact that claims physical causality must be computed in genuine 3D, not a 3D visual playback of 2D contact. |
| 2026-10-22 | **Keep** | Three.js is the existing renderer and continues to draw the field, models, ball, cameras and replays. |
| 2026-10-22 | **Evaluation, not adoption** | Compare Rapier 3D and Jolt to replace the custom low-level player physics solver; no winner yet. |
| 2026-10-22 | **Research result, not adoption** | Both Rapier and Jolt passed 3D contact/fall feasibility and receiver-ball contact; neither demonstrated wrap escape or secure catches. Rapier remains first candidate; Jolt's simpler proxy benchmark was faster. Require grip/balance/ball possession and full-play comparisons before solver promotion. |
| 2026-10-22 | **Keep separate** | Historical reconstruction, statistical-script playback and free prospective physics have different sources and claims. |
| 2026-10-22 | **Metric priority** | Evaluate realistic **drives** and scoring pathways, not just isolated plays or final averages. |
| 2026-10-24 | **Game-first delivery gate** | E0 one generated play → E1 full drive → E2 full game → E3 observed-play/drive/game evaluation; tracking/physics/Madden experiments may enhance but not block E0–E2. [Delivery plan](docs/END-TO-END-FOOTBALL-SIMULATOR-DELIVERY-PLAN-2026-10-24.md) supersedes prior next-task work order. |
| 2026-10-23 | **Priority change: football-first** | Stop generic synthetic contact/Ratings sweeps by default; reproduce real NFL tracked movement, play and drive outcomes using established solvers, cheap baselines and explicit input cutoffs. [Agent directive](docs/FOOTBALL-FIRST-AGENT-DIRECTIVE-2026-10-23.md) is authoritative for the next task. |
| 2026-10-22 | **No premature forecasting claims** | LP sequence v0.1 and prototype free-physics distributions are research baselines until validated. |
| 2026-10-22 | **Rating audit, not adoption** | 16/35 attribute reads; QB PBK sack mismatch, defender CIT placeholder, THA near-inert and 6,000 unpressured/uncontested pass probes. Fix opportunities, mapping and uncertainty before rating-model promotion. |

## Historical next actions — 2026-10-24 (delivery goals retained; order superseded)

1. **E0, one play:** LP sequence agent and Gridiron viewer owner jointly inventory their existing game generator/reducer and Three.js playback adapters, freeze source branches and agree one v1 generated-play example. Demonstrate a complete synthetic play's event, clock/spot/player stats and consistent replay without altering the outcome.
2. **E1, one drive:** Generate a full legal possession with down/distance, first downs, clock, possession and drive ending correctly advanced by LP. Render every play in Gridiron using the same immutable sequence; test state and stat invariants.
3. **E2, one game:** Connect two-team possessions into a full regulation game with explicit handling or disclosed statistical fallbacks for kicks, turnovers, rules and rare events. Deliver game→drive→play navigation, final score and team/player box-score reconciliation, seeded reproducibility and runtime/cost evidence.
4. **E3, reality check:** Compare sampled play/drive/game conditional and joint distributions to NFL PBP, retaining the LP statistical baseline. Test from-snap movement and mature 3D physics as selective *research challengers*, not prerequisites. Separate visual realism, play/drive fidelity and future prediction skill. Do not declare an inspected holdout fresh.
5. **Integrator:** Keep one pinned cross-repo manifest and a per-gate pass/fail ledger, including unsupported outcomes, numerical defects and source rights. No broad Madden rating or synthetic contact optimization without a documented play/drive/game metric and an explicit stop rule.

**The standard:** First finish a reproducible, legally coherent simulated NFL game; then earn more realistic player-level mechanisms and better Legendary Picks projections by measurement. Statistical rendering is labeled as such; a prospective physical/hybrid game is a later separately validated executor.