# AGENTS.md — Gridiron Physics

## No AI attribution, ever: owner rule (2026-12-13)

**Every commit is the owner's: `micahp <micahgp@gmail.com>`.** No AI author or committer, no `Co-Authored-By` trailer for any AI, no "Generated with/by" footer, and no agent session link (for example `claude.ai/code/session_…`) in commit messages, pull request titles or descriptions, or comments. `.claude/settings.json` turns Claude Code's own attribution off; `.github/workflows/no-ai-attribution.yml` fails any push or pull request that carries attribution. If a tool adds attribution on its own, remove it before pushing, or leave the text for the owner instead of posting it.

## MECHANISM-FIRST FOOTBALL INVESTIGATION — owner direction (2026-12-20)

Tune the things that create statistics, never tune the statistics themselves. In Autonomous and Playable, a sack, gain, completion, turnover or win must emerge from the player ratings, live Liquid AI decisions, assignments, physical interactions and legal state transitions. Film Room retains separate historical reconstruction authority.

Before proposing an engine change, read the [mechanism-first, situation-conditioned evaluation protocol](docs/research/FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md#mechanism-first-situation-conditioned-evaluation--2026-12-20). Decompose aggregate differences into conditional situations (e.g. rushers versus protectors, position-group attrition, opponent matchup, down/distance, game state). Identify the actual local decision or contact defect and first divergent event using frozen calls and controls. Test counterplay and interacting factors; compare simpler alternatives, including removing outcome shortcuts. Do not add a global sack/gain probability, force a destination to engineer a play result, or adjust results to reach a desired winning team. Distinguish genuine tactical assignments and evidence-backed physical parameters from outcome controls. Use conditional and aggregate results only as downstream validation, preserve existing pace, mode, rating, rule and admission gates, and report unresolved or contradictory evidence. The catalog is not a mandate to launch new large experiments.

## COMPETITIVE DIFFERENTIATION — owner direction (2026-12-21)

Fix universal engine capabilities without turning every player or coordinator into an elite one. Read the [competitive differentiation case](docs/research/turning-points/2026-12-21-qb-tendencies-to-competitive-differentiation.md) and [evaluation constraint](docs/research/FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md#preserve-competitive-differentiation--owner-direction-2026-12-21). Separate coaching, collective execution, player tendencies, ratings, and neutral physical/legal resolution. Preserve legitimate differences and counterplay in matched rating, assignment, matchup and situational controls, including real resource costs such as a spy replacing a coverage assignment. Shared college/NFL mechanics must not flatten the distributions of personnel, coaching and schemes or use arbitrary league-wide outcome modifiers. Never guarantee successful execution or prescribe a winning team. No new QB research cycle, runtime change, engine repin or broad experiment is authorized merely by this direction.

## FOOTBALL SYSTEM IMPACT AND GAME REFERENCES — owner direction (2026-12-21)

Every engine change report must lead with the downstream football effects, not just the repaired symptom or test count. Use the [football system impact and comparable games protocol](docs/research/FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md#football-system-impact-and-comparable-games--owner-direction-2026-12-21): matched before/after player interactions, play outcomes, possession/clock and full-game statistics where applicable; label preserved controls, regressions, unmeasured effects and exact executor scope. Use actual comparable Madden gameplay (Madden 64 immediate; later editions as evidence allows) as a separate behavioral/pace/counterplay benchmark, and compare V1 Complete to complete CPU gameplay at the game level. NFL and market evidence remain separate. Reuse existing reference archives; no new emulator prerequisite, full-slate default, outcome tuning or promotion. Grade the mechanism locally; evaluate consequences across the system.

## PERMANENT BENCHMARK — owner direction (2026-12-21)

Use the [engine benchmark](docs/research/ENGINE-BENCHMARK.md#continuous-interaction-and-downstream-review--2026-12-21) to preserve and investigate unexpected football outcomes rather than continually building one-off panels. Add reproducible witnesses and unchanged controls to versioned frozen workloads; the matched report must show mechanism and downstream football effects by concept and actual/requested executor. Start with the relevant cached workload, replay its divergent witnesses, and widen only for a specific unresolved system or admission question. Favorable aggregate changes can be meaningful even with adverse individual outcomes; inspect those outcomes for newly exposed defects instead of automatically reverting the improvement or forcing the old result. Preserve scope, player differentiation, comparative Madden context and the separate full-game and forecasting gates.

## Three execution modes: owner architecture decision (2026-12-12)

**Gridiron keeps three football execution modes permanently, and all three are supported products:** Film Room (historical reconstruction), Autonomous (independently generated simulation) and Playable (human-controlled gameplay). Film Room is not deprecated; its historical reconstruction requirements stay.

- **Outcome authority.** In Film Room the recorded result is authoritative, reached through the Film Room controller (`engine/play.js`): when contact becomes the tackle, how players approach. Never by positional warping of bodies or the ball. No historical outcome constraint may enter Autonomous or Playable.
- **Architecture.** Shared football mechanics (`engine/world.js`, `ball.js`, `routes.js`, `rng.js`, `constants.js`), shared player models and animation infrastructure (`web/render.js`, pose and motion modules), and separate historical, autonomous and interactive controllers. No wholesale rewrite or consolidation now. Inventory and integration path: [execution modes architecture](docs/research/EXECUTION-MODES-ARCHITECTURE-2026-12-12.md).
- **Tests.** Shared physics invariants (`npm run test:shared`) are separate from mode acceptance (`npm run test:mode:film-room`, `npm run test:mode:autonomous`; Playable when its controller lands). CI (`.github/workflows/execution-modes.yml`) runs every affected mode on pushes to `dev` and `main` and on pull requests into them; a shared change runs all modes.
- **Product objective.** Ship the playable mobile football game. The smallest path: step the existing autonomous executor per tick and let touch input drive one player's desired velocity through the shared `World`; no second game loop.
- **Supersedes** any earlier instruction in this file, the roadmap or dated reports that treats Film Room as historical context only, deprecated or outside acceptance; that applies historical outcomes to autonomous or interactive play; or that lets the Playable prototype keep its own physics and tackle roll as the product's football. Historical findings stay as evidence.

## Dev and main run the candidate engine: owner decision (2026-12-13)

**`dev` and `main` now run the candidate engine from `candidate/engine-changes`.** The owner merged PR #40 into `dev` on 2026-12-13 (merge commit `bc8b58a`): the candidate (`9eb885f`) plus `main` at `e505d24`. CI passed all 12 checks and the full local suite passed (`npm test`, `test:shared` and every mode suite) on that tree. The owner then fast-forwarded `main` to `dev` the same day (`e505d24` to `971e915`), so both branches run the candidate engine.

The candidate changes how the QB throws: full flight-time lead (dev led by 3/4), route-aware lead along the called route, observation-based reads in place of the fixed read-order timer, and the nearest defender counted in the throwing-lane check. It also retains the observed carrier and pass events in possession recognition. Against `402de95` it completes more passes (743 against 523 of 1,296) and differs on 1,392 of 2,016 matched calls in the [mobile release evaluation](docs/research/MOBILE-RELEASE-EVALUATION-2026-12-12.md); changed decisions also shift later random draws. The share each change contributes is not measured. The evaluation's "keep the candidate on its branch" recommendation is superseded for `dev` and `main`. This is not an LP or production repin; the pin gates below still apply.

## Main runtime before the candidate: owner decision (2026-12-12)

**Main runs the expanded engine, not the ordinary engine `2e8b5a5c`.** The owner merged `dev` into `main` on 2026-12-12 as a fast-forward (`1b77bb0` to `402de95`). Main's executable tree is the expanded engine restored from `80f0f545` at `8447d75`, plus the later role-grading, test and playbook viewer commits. `2e8b5a5c` stays the ordinary reference for matched comparisons; it is no longer main's runtime.

The pin gates of the 2026-12-01 quarantine below still apply. This merge is not an LP or production repin and does not qualify any engine for LP. No LP or production repin and no configuration admission until matched full-game scoring, team differentiation, prior compatibility and focused interaction gates pass ([scoring regression protocol](docs/research/FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md)). The [mobile release evaluation](docs/research/MOBILE-RELEASE-EVALUATION-2026-12-12.md) recommends this engine (`402de95`) for the mobile playbook viewer; that recommendation is superseded by the 2026-12-13 decision above, and `main` now runs the candidate.

## Historical: scoring regression quarantine (2026-12-01)

The runtime statements in this section (main restored to `2e8b5a5c`, no experimental runtime on main) are superseded by the 2026-12-12 decision above. Its pin and admission gates remain active.

**Only `2e8b5a5c` is the active ordinary engine reference.** Main's executable tree was restored at `729c6f92`. No experimental runtime profile is admitted on main. `0fb22006` and `8e5e02b8` have disqualifying scoring tails; `80f0f545` is not yet qualified. The three proposed QB configurations are archived, not active. Preserve all historical checkpoints and traces for diagnosis; no config admission, new production pin or broad feature work until matched full-game scoring, team differentiation, prior compatibility and focused interaction gates pass. See the [scoring regression protocol](docs/research/FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md). Earlier recommendations and configuration diagrams below are historical, not current approval.

> **2026-12-01 rollback:** Main executable tree is restored to ordinary engine `2e8b5a5c`. The complete rejected candidate is preserved at `archive/rejected-main-2026-12-01` (`8e5e02b8`). Later capability claims, test commands, and proposed configuration changes below refer to archived research, not the restored runtime. No promotion until matched full games and compatibility gates pass; LV 97–CLE 6 (seed 300025) is a reported rejection witness, not a verified trace diagnosis.


## SYSTEM-LEVEL PRIORITIZATION AND STOPPING RULE — owner direction (2026-12-11)

Read the [QB research retrospective and engineering case study](docs/research/QB-RESEARCH-SYSTEM-PRIORITIZATION-2026-12-11.md) before expanding any feature or launching another research cycle. We are building a coherent all-22 football game, not optimizing one player or subsystem indefinitely. The QB investigation is the concrete example: preserve its verified findings and candidate anticipation implementation; defer additional QB cognition, memory and protection research unless a system-level assessment identifies a material blocker or higher-value need. Open research questions are not an automatic implementation queue. This pause does not waive mandatory correctness and integration gates.

For substantial work, record the system objective and concrete blocker, simplest baseline and alternatives (including removing or reusing a mechanism), role-appropriate acceptance metrics, a bounded experiment and stopping condition, and the next-best task displaced. At each checkpoint reassess marginal system value; stop, defer or change direction when the evidence warrants it. Do not confuse commits, tests, more seeds, local improvements or added complexity with meaningful product progress. Use the existing roadmap's ten-dimension capability map, inventory split/unified and playable/headless/LP execution gaps, and prioritize all-position interaction defects and the existing full-game scoring quarantine. The current [system capability and integration audit](docs/research/SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md) provides the source-indexed capability map, role audit, path inventory, blocker register and bounded server handoffs; use its G0–G7 identifiers when assigning or reviewing work. No new roadmap, broad experiment, engine repin or production promotion is authorized.

All agents, including server agents, must report exact revisions, actual execution/evidence, unresolved blockers, resource usage where measured, and a stop/continue recommendation at handoff. Grade each player on controllable responsibilities, not eventual play success; spatial anticipation accuracy is not completion probability or game forecast skill. Preserve rejected experiments and original changed-behavior witnesses. Apply the existing focused test workflow and role-responsibility acceptance below.

## Engineering turning points — owner direction (2026-12-11)

Maintain the [linked engineering turning points](docs/research/turning-points/README.md) separately from context summaries, research reports and active rules. When evidence changes our understanding of the problem, forces a zoom-out, invalidates a metric or makes a prior direction unnecessary, add a short dated case using the index template and link the original evidence and related cases. Preserve the before/after reasoning, uncertainty, what stopped and why; distinguish documented decision date from retrospective recording. Do not create a case for every commit or invent elapsed effort. Link relevant cases from context summaries and when proposing work that risks repeating a known pattern. This history explains active rules but never supersedes them or authorizes deferred work. Keep the human-readable timeline current.

## Human-readable engineering documentation — owner direction (2026-12-11)

Detailed Markdown is for agents and source/evidence traceability; SVGs are the human-readable counterpart. For substantial capability inventories, architecture audits, and development status reports (particularly long reports around 800 words or more), include a concise light-background SVG near the relevant text or link prominently to a visual index. Prefer legible responsibility → current behavior → limitations matrices, not decorative illustrations or invented readiness percentages. Show actual capabilities rather than just test counts; distinguish unimplemented, partial, unverified and scoped evidence. Do not require separate executor columns unless the difference matters. Keep visuals and source/evidence text synchronized when behavior changes. For player intelligence use the [visual position inventory](docs/research/PLAYER-AI-VISUAL-INVENTORY.md); preserve technical detail in the existing audit. Do not create new tests, models or research solely to populate a diagram.

## Documentation diagram style — owner decision (2026-11-30)

Use visual judgment for each diagram. Prefer the simplest composition that communicates the information: typography and whitespace for simple text sequences; backgrounds, outlines and color when they clarify actual groups, boundaries, states, comparisons or reading order. Avoid gratuitous repeated or nested cards. Do not mechanically remove meaningful visual structure or apply one style to every diagram. Preserve geometry, labels, evidence caveats and links. Inspect the rendered result before changing existing visual assets or claiming visual verification.

## CURRENT FOOTBALL EVALUATION PRIORITY — 2026-11-30

Maintain three independent reports: game winner prediction, player prop prediction, and video game completeness. The latter is the current engineering priority: build coherent Madden-style gameplay and improve prediction through underlying mechanisms, not forced outcomes or Brier-directed tuning. Read the [Gridiron roadmap and ten-dimension completeness rubric](https://github.com/micahp/gridiron-physics/blob/92b94aa1ef9c7a1a8086ff52dc68db93f2e5aa47/ROADMAP.md#current-evaluation-and-delivery-decision--2026-11-30) and [LP benchmark/scoring protocol](https://github.com/micahp/legendarypicks/blob/4012b2c2ca79335adc289da774340510d3234146/docs/research/V1-COMPLETE-DESIGN.md#three-category-evaluation-and-historical-benchmark--2026-11-30). Madden 64 is the immediate reference; Madden 2005/06 is later research. Historical emulator benchmarking is parallel and must not block focused repairs. Do not interpret a small retrospective slate as forecast superiority, or component success as integration. Preserve existing launch, legal, causal, accounting, cutoff and promotion gates. No new model variant, acceleration mechanism, large batch or production repin is authorized by this decision.

## HIGHEST PRIORITY — COHERENT MADDEN-STYLE INTERACTIONS (2026-11-29)

The owner corrected the product direction: build a Madden-style football game engine, not a real-time NFL replica. Use NFL statistical realism and tracking as design guides, not mandatory raw distribution targets. No new acceleration mechanism or mandatory emulator investigation. Inventory existing abstractions and clock consumption; repair blatant interaction regressions first. Read the [current simulation roadmap](ROADMAP.md#current-simulation-delivery-roadmap--owner-decision-2026-11-29). Madden 64 is the immediate interaction reference; Madden 06-level animation and complex contact are later work. Preserve existing specialization and use the simplest viable physical/contact actions; distinguish wall time, live gameplay time and legal game-clock accounting. Preserve causal outcomes, meaningful counterplay, rating differences, rules and reconciliation. Controlled capability and contested execution are outcome-neutral. Held-out forecasting is a separate LP goal. Read the binding product direction in [evaluation methodology](docs/research/FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md); it supersedes earlier mandatory NFL equivalence language and anatomical-fidelity requirements. No new role expansion or production repin. Do not blindly tune individual mechanisms to real statistics.

**Read this before editing or launching an experiment.** The roadmap's explicit supersession register also governs dated instructions below. Old active/current/next wording is historical. Mandatory 3D solver/articulation, tracking-first, acceleration-selection and large-matrix workflows are superseded for current gameplay delivery; legal rules, causal ownership, frozen controls and integration/forecast gates remain.

The [Playcaller Matrix / Film Room handoff](ROADMAP.md#playcaller-matrix--film-room-handoff--2026-11-30) links LP coaching selection to existing engine admission, the shared World and the mandatory known-defect tests. Do not conflate historical replay, autonomous execution and caller probability fitting. Keep the personnel-first target and fail closed on unsupported actions; no new playbook capability or production pin is implied.

## DEFAULT TEST WORKFLOW — SMALL FOCUSED HEADLESS TESTS (2026-11-30)

Follow [the roadmap's active work protocol](ROADMAP.md#active-work-protocol--small-focused-headless-tests-2026-11-30). Start with one actual-engine failing play and matched control (normally 1–4 plays per arm). Compare synchronized trajectories, relevant decisions/observations, contacts, ball state and phase timing. Identify first divergence and physical consequence, not just outcome totals. Change one mechanism; verify causal/legal/ownership/replay invariants; widen to a targeted 8–16 calls only if justified. Counts are defaults, not quotas. Reuse existing fixtures and compact evidence. No default large matrices, browser/emulator runs or new infrastructure. Keep mandatory known-defect and integration/release gates. Visual acceptance is distinct; small headless tests do not prove full-game or predictive validity. Stop at the simplest sufficient fix; preserve failed experiments.

## PRIOR ART BEFORE NEW GAMEPLAY MECHANISMS — 2026-11-29

Before changing a physical action, contact law, perception/decision mechanism, tactical assignment, or rules/reducer behavior, read existing repository specifications, implementations, experiments and unresolved findings. Then research relevant established methods: published biomechanics/physics, football coaching and rules sources, real tracking evidence, open implementations, and documented/reference-game behavior as appropriate. Record the source, what it establishes, applicability and limitations, simplest reusable baseline, testable hypothesis, evidence metrics and stopping conditions in the existing research record before implementation. Cite exact source or revision; distinguish measured parameters, inferred behavior, authored proxies, and unsupported assumptions. Prefer adapting established methods or eliminating redundant mechanisms over inventing parameters or parallel implementations. If evidence is unavailable, mark that gap explicitly; an uncalibrated prototype may be compared as a research arm but must not be accepted as realistic. No outcome quotas or calibration using held-out data. Preserve frozen controls and test the real headless runtime. See the [QB prior-art and reference plan](docs/research/FOOTBALL-QB-PRIOR-ART-2026-11-29.md). This does not authorize new role expansion, repins, or production promotion.

## ROLE RESPONSIBILITY ACCEPTANCE — 2026-11-30

Grade each player's controllable responsibilities using their own delivered observations, assignment, ratings, intent, motion command and interaction opportunity. Never use catches, touchdowns, gains, sack totals or team success as an individual behavior pass/fail gate. A successful action against superior opposition may lose; a poor decision may win. Distinguish contract correctness, policy quality, athletic execution, interaction resolution and whole-play outcomes. Report unexercised responsibilities explicitly, not as passes or failures. A policy-conformance check (e.g. highest utility under one experimental policy) is not proof of optimal football intelligence. Keep fixed positive/negative capability fixtures and actual native trace/replay tests. Do not force a particular receiver in a contested progression test. Independently verified repairs may advance without unrelated experimental work. No new gameplay behavior or engine repin implied.

## OUTCOME-NEUTRAL FOOTBALL ACCEPTANCE — 2026-11-29

Read [football evaluation methodology](docs/research/FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md). A legal incompletion, sack, interception, fumble or loss is a successful execution, not a test failure. Strictly gate physical/rules/causal invariants and deterministic replay; test capabilities with isolated prescribed initial conditions, not successful offensive outcomes in every contested matrix cell. Never require catches, positive yards or a desired completion rate. NFL tracking is evaluation-only population evidence for distributions, conditional relationships and feasible ranges, not a target trajectory or script. Separate controlled action witnesses, contested mechanism evidence, calibration and held-out forecast skill. No new game mechanics or repin solely because a synthetic outcome statistic moved.

## FOOTBALL STATE AND SPATIAL FACTS — 2026-11-28 research migration

Read the [state and spatial-facts contract](docs/research/FOOTBALL-SPATIAL-FACTS-AND-REDUCER-2026-11-28.md) before changing play geometry, officiating or game-state transitions. Detect physical facts in shared sensors; derive legal rulings from ordered facts and rule context; LP alone reduces authoritative next state. Exact legal ball placement and distance to gain are not integer statistics or sampler buckets. Do not fix a legal fractional position by rounding or bypassing a checker, infer a score from a rounded endpoint, use referee truth as an AI input, or add per-play special-case geometry when an existing shared primitive can express the fact. This is an incremental migration, not evidence that the full lifecycle or cross-repo precision wire is complete. Keep legacy contracts and comparison baselines intact; no running package repin, deployment or full-game validity claim without end-to-end evidence.

## FOOTBALL ATHLETIC ACTION LAB — 2026-11-28

Read [the football action lab baseline and acceptance plan](docs/research/FOOTBALL-ACTION-LAB-2026-11-28.md). Prioritize validating the athletic execution layer before adding more tactical complexity. Keep 3518c22 and 7bb4aff as exact controls; never promote a lab proxy as calibrated biomechanics or full-game functionality.

## RECENT FOOTBALL SIMULATION EVIDENCE — 2026-11-28

Read the [football simulation progress and findings index](docs/research/FOOTBALL-SIMULATION-PROGRESS-2026-11-28.md) before continuing current unified scrimmage, possession recognition, cognition clocks or rating research. It records exact controls, executed results, failed approaches, remaining blockers and reproduction runbooks. It is evidence, not a superseding normative specification.

## ACTIVE AUTONOMOUS BASELINE DECISION — 2026-11-28

**Read the [normative autonomous simulation baseline](docs/AUTONOMOUS-STAGE-ONE-SPEC-v1.md#2026-11-28-autonomous-simulation-baseline-decision-normative) before new Liquid AI, difficulty, tracking or calibration work.** Target neutral NFL Simulation; All-Pro is a qualitative reference only. Within-play perception/memory and plausible rating-dependent decisions are required; **between-play learning is OUT of the baseline** (no implementation or prerequisite). Tracking provides physical/behavioral reference distributions, not exact trajectory targets for autonomous plays. Preserve historical/conditional research tasks separately. Strict rules, causal information boundaries, reconciliation and full-game integration gates remain unchanged. Use difficulty as a controlled research instrument, not a pursuit of maximum AI intelligence. This supersedes older instructions below where they could imply exact trajectory matching or cross-play learning as autonomous acceptance requirements. No new preset implementation, engine repin, merge or production change.

## RIGGED CHARACTERS AND ANIMATION — 2026-11-20 (all character and animation work)

Applies to the rigged players (`feat/rigged-animation-controller`,
`feat/basketball-action-library`, and anything that draws an articulated
body). It does not change the replay/simulation physics rules below: the
animation shows what physics and game logic decided; it never decides an
outcome. The same rules govern The U (micahp/college-sports-rpg, `AGENTS.md`)
so the two games can share motion assets, timing and validation.

The goal is believable early-PS2-quality athletic motion on the real skinned
character in the real viewer. A passing validator, an IK target reached, or a
valid T-pose is not proof that it looks right.

1. **Recorded animation owns athletic motion.** Running, cutting, throwing,
   catching, tackling and falling come from clips (CMU mocap or authored).
   IK and corrective passes make small, bounded corrections at contact points.
   Do not build athletic motion out of corrections. If the source clip lacks
   the motion, say so and find or author a clip.
2. **No clip? Use reference images.** If no recorded clip shows the action,
   find photographs or video stills of the real action (several, not one).
   Record each source and its license. Describe every reference joint by
   joint (shoulder, elbow, wrist, hip, knee, ankle: angle and position) and
   use those descriptions as the target poses for an authored clip and as
   the acceptance reference in a side-by-side with the render. Do not commit
   an image unless its license allows it; keep the source link instead.
3. **One owner per joint, per action.** Keep a bone-ownership map for the rig
   (which pass writes which bones, in order, when it is on, and what
   overwrites it) at `docs/animation/OWNERSHIP.md`. Write it before changing
   the rig, and update it when a change alters who writes a bone.
4. **Prove the layer before you edit it.** Instrument the pipeline: record
   the pose after every stage (clip, retarget, each corrective pass, final
   skinned pose) and show which stage first makes it wrong, and that changing
   that stage changes the rendered character. Do not judge on the stick
   figure or joint numbers alone. No new corrective pass until you have shown
   the clip and the existing passes cannot handle the problem.
5. **Proof on the rendered character.** Before/after renders from the same
   cameras at the same frames, including the transitions into and out of the
   action. Measure what can be measured (`tools/validate-tackles.mjs`
   with `web/mesh/interactions.js` on the rig branches); visual realism is a
   separate acceptance criterion. If you cannot render, say visual acceptance
   is unverified.
6. **Interactions use a contact contract.** An action declares its approach,
   contact window, target, the correction allowed, the possession or outcome
   handoff, and the recovery. Two-player contact (tackle, block, catch, box-out)
   starts from coordinated clips plus simple collision, not full-body IK on
   both skeletons.
7. **Report it this way:** the observed failure and its frame; the first
   incorrect layer; the evidence; the minimum correction; the regression risk;
   the visual defects that remain.

Order of work, each stage working on the real character before the next:
movement (idle, walk, run, cut, stop) -> one player with the ball -> two-player
contact -> full plays with camera and AI. Research-branch rules below still apply.

## LATEST E1 VIEWER REPIN + OOB RESEARCH STOP — 2026-10-24

**The Gridiron E1 drive viewer HAS BEEN REPINNED** on [research branch `f2a00a0973e901c7590220cd569dde80cdf6245c`](https://github.com/micahp/gridiron-physics/commit/f2a00a0973e901c7590220cd569dde80cdf6245c) to **LP `641e1b2ea7882389778a14e6c52b58583f7e9917`**, with 25/25 agent-reported Node tests, E0a passing and all ten headless DOM checks. `drive.clock_clamped_plays` is now independently recomputed in the viewer. **Accept that as current research-viewer integration pin; previous instructions about still needing to repin from `945754` are superseded.** This does not finish LP defects **A/B/C/D** or elevate `drive_statistical_demo` to a legal complete game. LP will regenerate after those fixes, and then Gridiron repins **to the repair commit**, not merely to `641e1b2e` again. See [LP decision](https://github.com/micahp/legendarypicks/blob/dev/docs/research/E1-DRIVE-INTEGRATION-DECISION-2026-10-24.md). No contract-v1/prod change.

**OOB physics decision:** [research branch `1ea4ee63`](https://github.com/micahp/gridiron-physics/commit/1ea4ee63a98ecc379b36bc22e09acff3762ba320) has finished the 260-match/244-common OOB disc-edge audit. Candidate **NOT ADOPTED**; no player-boundary threshold change and no further unrequested M4d OOB solver work. The paired median event-timing error change was 0 frames (119 improve/28 tie/97 worsen); within-one-frame improved from 137 to 162 on common plays. p90 absolute ball-spot diagnostic rose from 1.69 yd baseline (244 crossings) to 1.96 yd candidate (257 crossings), so don't claim a strictly paired p90. 10-Hz tracking lacks true legal foot/body contact. Keep weeks 6–9 reserved and prioritize E2 full-game state/replay integration over further motion research.


## E1 VIEWER COMPLETED ON OLD FIXTURES; RE-PIN AFTER LP FIXES — 2026-10-24

**Read LP's binding [E1 integration decision](https://github.com/micahp/legendarypicks/blob/dev/docs/research/E1-DRIVE-INTEGRATION-DECISION-2026-10-24.md).** Your E1 viewer `research/gridiron-e1-drive-viewer-2026-10-24` at [`8f29df01`](https://github.com/micahp/gridiron-physics/commit/8f29df013d8281477c56247d410595854cba2e4b) is a successful **read-only research viewer for LP `94575408`**, reporting 24 Node tests, the E0a regression test, and ten headless browser renders. **It is not yet integrated with current LP head `641e1b2e`**, whose record summary adds `drive.clock_clamped_plays` and new limitation text and therefore changes fixture hashes. Keep old manifest explicitly historical; LP owner will repair A/B/C and play IDs and send **new LP SHA**. Then pin new files and hashes, extend summary checker for clock-clamped count and test nullable Q2/Q4 `field.after`, rerun Node+E0a+ten headless fixtures, commit on Gridiron isolated branch and report exact SHAs.

**Do not silently edit shared full-game `GRIDIRON-CONTRACT-v1.md`** or invent `game_id`, named teams, score, FG made/missed, halftime kickoffs, participants or 3D replay. `drive_statistical_demo` is a separate, versioned research wire profile; keep E0a single-play separately validated. Q1/Q3 quarter changes are nonterminal, `end_of_period` obsolete in E1. Normal E2 games still require **two half-opening kickoffs by different teams**. Current physics research is supporting work only: no validated post impacts, toe calls, carrier fumbles, bounce height; OOB center threshold warrants only a tightly controlled, non-blocking body-edge candidate on same 260 plays + in-bounds controls. No merge/prod action.

## CURRENT E1 INTEGRATION TASK — 2026-10-24

**Read the pinned [E1 drive-record handoff](docs/research/E1-DRIVE-RECORD-HANDOFF-2026-10-24.md) before new viewer work.** LP's `feat/nfl-sequence-e1-2026-10-24` remote head is `945754080086a1f9ae6dac06740041826395b017` (not the malformed full SHA previously pasted in chat). It has 7,200 reported checker-passing, retrospective, authored-start drives; ten pinned fixtures and eight focused transition tests. **Status: scoped E1 research, not full NFL rules compliance, not complete games**.

**hermes2 work now:** E0a only accepts `single_play_statistical_demo` (one play). Add a **separate** `drive_statistical_demo` read-only validator/viewer for E1 multi-play records; retain E0a. E1 events: `run`, `pass_complete`, `pass_incomplete`, `sack`, `interception`, `fumble_lost`, `punt`, `field_goal_attempt`. E1 terminal endings: `touchdown`, `turnover`, `turnover_on_downs`, `punt`, `field_goal_attempt`, `safety`, `halftime`, `end_of_regulation`. `quarter_change=true` is **nonterminal** in Q1/Q3: flip ends, keep the drive, no kickoff. **`end_of_period` is superseded** for active E1 fixtures. Do not infer made/missed field goals, +3/+6/+2 score, restart kickoffs, participants or physics replay. Keep `valid_full_game=false`, retrospective provenance, unknown/nullable fields and the authored direction disclosure.

**Write fixture-based tests and coordinate the E1 schema with LP.** Distinguish the E1 `e1-field-end-v2` authored-direction metadata and top-level `drive`/`start_state` from the earlier E0 one-play envelope. Keep the normal NFL game future gate: **exactly two half-opening kickoffs by opposite teams**; this has **not** been tested or implemented in E1, so don't invent it. Preserve historical Film Room. No merge or production changes.

## NON-NEGOTIABLE NORMAL-GAME HALF KICKOFFS — 2026-10-24

**In all ordinary simulated NFL games, LP MUST provide exactly two half-opening kickoff events: one in Q1, one in Q3, with DIFFERENT kicking teams.** The Q1 kickoff receiver is the Q3 kicking team and vice versa. This is **not an NFL legal impossibility claim**: a rare different coin-toss choice could legally cause one team to kick twice, but normal game simulation must give that choice **zero probability**, not merely a low weight. The rare scenario requires verified history or explicit user-requested `explicit_exception_scenario`, visibly flagged and never mixed into normal predictions.

Gridiron **must validate and visibly reject** a normal `valid_full_game` record when both `half_start` kickoffs have the same kicker, kickoff states contradict toss/defer/half choices, or a kickoff is missing. Keep post-score kickoffs separate; do not count them as half starts. **Do not infer or swap receiving teams at halftime yourself:** LP's validated kickoff and its result control possession and spot. Follow the [revised LP rules file](https://github.com/micahp/legendarypicks/blob/dev/docs/rules/NFL-2026-GAME-STATE-RULES.md), which supersedes any older language saying repeated half-kicker is just another normal simulation option.

## CANONICAL NFL 2026 GAME RULES — 2026-10-24 (LP-owned)

**Read [LP's official-rule-grounded game-state reference](https://github.com/micahp/legendarypicks/blob/dev/docs/rules/NFL-2026-GAME-STATE-RULES.md) before E0b/E1/E2 direction, quarter, kickoff, possession or game-viewer changes**, along with the [current cross-repo delivery plan](docs/END-TO-END-FOOTBALL-SIMULATOR-DELIVERY-PLAN-2026-10-24.md). A kickoff starts each half; who receives is determined by the toss/deferral/half-choice ledger. **Normal simulations require opposing half-opening kickers: the Q1 receiver kicks Q3; rare legal exceptions are explicitly forbidden in normal mode.** Q1/Q3 end changes goals and preserves the drive, with **no kickoff**; halftime ends the half and resolves **a new kickoff event**. Direction comes from the **possessing team's period-specific field-end assignment**, not a Q1/Q2 versus Q3/Q4 default or home/away. The Q2 seed-1042 `dir=+1`, `los=12` remains an explicitly authored research display assumption only.

LP E1 [`b58a19f1`](https://github.com/micahp/legendarypicks/commit/b58a19f1350897b0ded2841bcf441e70a36449af) has research-only partial drives; no punt/FG/kickoff/score/quarter model, so do not render a full legal game from it. Preserve LP outcome authority, schema checks, nulls and provenance. Gridiron may implement **honestly labeled** kickoff/quarter timeline display and E0b later, but do not invent real field ends, participant identities or unimplemented scoring/possession events. No merges or production changes.

## E0 field-direction correction, E1 unblocked — 2026-10-24

Read [NFL field-end decision](docs/research/E0-FIELD-END-CONVENTION-DECISION-2026-10-24.md). Pushed LP E0 `693e1767` and Gridiron adapter `15b0b34` share the exact same updated seed-1042 JSON. The Q2 `dir=+1`, `los=12` is **approved solely as a labeled `authored_demo_convention`**, not historical field-end evidence or NFL period logic. **Do not generalize `dir=+1` in Q1–Q2 / `dir=-1` in Q3–Q4**. NFL teams switch ends after Q1 and Q3; second-half ends are explicitly assigned. E1/E2 require **team × period** field-end assignments and tests for possession, quarter change, halftime, touchdown/turnover and los consistency. Gridiron must remove the universal quarter-to-dir validation before supporting full games; keep this fixture labeled authored, not observed. LP **may begin E1 now** on its research branch, in parallel with E0b player-specific replay prerequisites. No production edits/merge.

## E0a IMPLEMENTED AND ACCEPTED — 2026-10-24

Research branch [`research/gridiron-e0-adapter-viewer-2026-10-24` commit `629705da`](https://github.com/micahp/gridiron-physics/commit/629705da81bfc7baa75b9eb55137c9b4239ba07f) now contains a **working read-only LP record adapter and viewer**, tests and LP's pinned seed-1042 JSON copied **exactly** (matching Git blob SHA `c65a9b6699e2ca64b3e6312f9f5c64cc9e7a7a47`). See the [active gate-status update](docs/END-TO-END-FOOTBALL-SIMULATOR-DELIVERY-PLAN-2026-10-24.md#2026-10-24-e0a-implementation-accepted--move-to-e1-after-lp-acknowledgement). The coordinator inspected source and tests; implementing agent reported checks passing, but the coordinator did **not** independently run the browser or node tests. **E0a accepted for retrospective demo transport only**, not 3D playback or full v1 game validity.

**Next:** LP sequence agent explicitly acknowledges schema/null and outcome authority; then it may begin E1 drive reducer in parallel with Gridiron's E0b work. **Gridiron E0b** must obtain valid roster/participant identities and a versioned field-end direction assignment, implement/test both `los` formulas, and preserve the original LP record. Do not fabricate player movement, silently substitute historical rosters or claim this viewer resolves a physically generated play. No merges/production changes.

## E0 AGREEMENT UPDATE — 2026-10-24: adapter first, real replay when supported

[Gridiron's E0 agreement at `83749b33`](https://github.com/micahp/gridiron-physics/blob/83749b33b9a3193fb87ac7a73583ad665621376a/docs/research/GRIDIRON-E0-ADAPTER-VIEWER-INVENTORY-2026-10-24.md) is now visible remotely. It agrees to a source-immutable record, explicit `null` handling and direction-dependent `los` mapping. **It does not implement an adapter.** Read the [updated shared delivery-plan handoff](docs/END-TO-END-FOOTBALL-SIMULATOR-DELIVERY-PLAN-2026-10-24.md#2026-10-24-gridiron-e0-agreement-received--implement-transport-without-fabricated-replay) before further E0 work.

**Implement E0a now:** pure LP demo-record validator/adapter, source equality tests, deterministic state/outcome card, retrospective label, and explicit `replay unavailable` for the seed-1042 fixture's missing participant/roster/direction inputs. Do **not** call historical `simulatePlay` with invented player identities or a guessed field direction. Unit-test `dir=+1 → los=100-yardline_100` and `dir=-1 → los=yardline_100` using independent fixtures that supply versioned field-end assignments. Preserve original contract v1. **E0b actual person-specific 3D playback remains open.**

Once LP explicitly acknowledges the finalized schema and E0a passes, LP's E1 drive reducer can proceed **in parallel** with E0b roster/direction work. Do not claim original full E0 visual milestone completed before actual replay exists. [M4d movement reconciliation `433f944`](https://github.com/micahp/gridiron-physics/commit/433f944bc22f89bc568a489324a9df1baddf3b70) confirms the extra 99 plays are **92 kneels and 7 spikes**, not special teams; do not aggregate them into the 9,289-play movement benchmark.

## E0 HANDOFF STATUS — 2026-10-24: Gridiron adapter is the blocker

LP's generated-play research fixture is pushed at [`853f46f4`](https://github.com/micahp/legendarypicks/blob/853f46f4c78c0edab8138ee4c713b35ac96b7336/docs/fixtures/nfl-seq-e0-play-record-seed1042.json). Read the [shared E0 handshake and missing-field rules](docs/END-TO-END-FOOTBALL-SIMULATOR-DELIVERY-PLAN-2026-10-24.md#2026-10-24-e0-coordination-status--lp-partial-fixture-pushed-gridiron-adapter-pending). The input is a **single, retrospective, incomplete research demo**, not full-game contract-v1 conformance: it has no verified as-of source, clock-after, scores, participants or lineup; `mode=single_play_statistical_demo`, `valid_full_game=false`. No new player identities, movement, timing or scores may be invented just to render a clip. Use explicit schematic/placeholder rendering until genuine lineup inputs exist, and label it as such. Resolve the offense-relative field `yardline_100` to Gridiron absolute `los` with a pinned direction mapping, without modifying original LP state/outcome. Fail unknown event types and preserve nulls. The Gridiron agent must show an executable fixture-loading adapter and a source-record equality test and agree the demo interface with LP before E1 begins. **Do not edit shared v1 text** or claim full-game compatibility on the basis of this partial fixture.

## MOVEMENT POLICY DECISION — 2026-10-24: statistical pass, not material adoption

The [coordinator materiality decision](docs/research/MOVEMENT-POLICY-MATERIALITY-DECISION-2026-10-24.md) accepted the agents' **reported, not remotely verified** development result: a same-history constant-acceleration predictor supplies ~97% of the current controller's benefit over constant velocity, while the controller adds only ~3.72 mm at 1.0 s. The original literal prereg **passes**, but no new movement-policy complexity is approved on this evidence. A **new, explicitly post-development** future holdout policy requires ≥5 cm AND ≥5% 1-second position MAE improvement versus the strongest equal-information kinematic baseline, a game-clustered interval below zero, and no serious spatial/runtime regression. **Do not open weeks 6–9 for current-controller promotion now.**

Before future movement scoring, reconcile the reported **9,456 manifest rows / 9,388 snap plays / 9,289 scored plays** using exact IDs and exclusions. Keep the old prereg unchanged and the movement reports unmerged; source research files were **uncommitted** at the time of this decision. This does **not** supersede full-game gates E0–E2: focus on completing play → drive → game.

## Historical delivery priority — 2026-10-24: deliver one full generated NFL game (goal retained; order superseded)

**Required first read:** [End-to-end simulator delivery plan](docs/END-TO-END-FOOTBALL-SIMULATOR-DELIVERY-PLAN-2026-10-24.md). This **supersedes the immediate work ordering** of the football-first tracking directive and the 2026-10-24 observed-movement review, while keeping their verified findings and these safety rules. The goal is to connect existing LP play/drive/game generation to Gridiron Physics' existing visualization, then validate against real football. *Observed motion experiments support delivery; they do not block it.*

**Milestone gates, in order:** **E0** show one *generated* hypothetical play (LP state and player stats → immutable contract-v1 record → Gridiron 3D replay), **E1** generate a complete legal drive with matching down/distance/clock/score/possession, **E2** generate a complete two-team NFL game with reconciled scores and player stats and navigable game→drive→play viewer, **E3** evaluate play/drive/game realism and held-out future predictive skill against the existing statistical baseline. Do not skip gates or call statistical-script playback physically causal. Preserve `GRIDIRON-CONTRACT-v1.md` byte-identical in both repos; define a separate research v2 only for plays where physics actually owns the outcome.

**Critical-path owner in this repo:** Gridiron execution/viewer agent. Locate existing Three.js script playback; consume LP's deterministic generated play stream without changing outcomes; implement minimal game/drive/play navigation and provenance labels. **Critical-path owner in LP:** sequence/game-state agent, responsible for full-game legal simulation and statistical truth. Data/tracking, movement and M4d agents are *supporting*, not blocking E0–E2; stop unrelated synthetic torque/collider sweeps and broad Madden calibration. Fix narrow correctness/safety defects only when essential for a delivery gate.

**Before new work:** Map exact existing branches, commits, entry points, tests, and missing v1 interface pieces. Coordinate via one pinned cross-repo integration manifest and produce a demonstrable vertical slice before designing another framework. Research branches only; no production system modifications, automatic merges or releases.

## Superseded priority (2026-10-23; historical evidence)

**The active, cross-project source of truth is [Football-first Agent Directive](docs/FOOTBALL-FIRST-AGENT-DIRECTIVE-2026-10-23.md).** It explicitly supersedes older "next experiment" instructions in `ROADMAP.md` and dated M1b/M4b/M4c/M4d reports, without invalidating their findings.

**Goal:** Use existing movement/physics tools to simulate **real football behavior** and demonstrate improvements over observed NFL tracking, plays, drives and games. **Do not spend the next iteration inventing more general-purpose physics or re-running broad synthetic Madden-to-force sweeps.**

### Before writing code

1. Inspect this repo's current baseline, `ROADMAP.md`, the latest reports, and the Legendary Picks NFL sequence / tracking context. Search for an existing adapter, solver feature, published dataset or baseline before creating a new one.
2. Ask which **observed NFL play/trajectory** the proposed change is supposed to explain. State its source, cutoff, available future labels, and measurable baseline. If no eligible real data exist, first perform the documented **data availability audit** with LP.
3. Separate three modes: `historical_reconstruction` (observed future allowed and prominently labeled), `conditional_post_throw` (only the declared throw-time task inputs), and `prospective_from_snap` (no observed future). Never treat the first two as proof of the third.
4. Preserve results and limitations from pinned M1b/M4b/M4c/M4d experiments. They are diagnostic tools, **not** milestones that must be perfected before testing actual NFL movement.
5. Prefer **existing Rapier/Jolt** for required 3D rigid contact, established movement controllers for feasible movement, and the existing **Three.js** viewer. A simpler statistical/hybrid event model is a valid challenger if explicit and evaluated on the same eligible inputs.
6. Before a new synthetic mechanics task, identify an independently measured football failure or a specific numerical/blocking regression that motivates it, and define a small experiment with a stop condition. Fix true solver/contact safety defects without relaxing acceptance criteria; do not blindly alter historical results.
7. Do not interpret Madden STR/TKL/BTK as measured forces. Pause broad historical Madden rating training. Use only verified, permission-appropriate, as-of-eligible metadata and preserve missingness.

### Ownership and safety

- **Gridiron** owns physical execution, thin research-only adapters, 3D playback and contact/numerical instrumentation. **Legendary Picks** owns observed NFL tracking, canonical player/play joins, movement-policy training/evaluation, game-state reduction and drive/game benchmarks. One integrator owns cross-track comparison. The directive describes handoffs.
- Work in an isolated research branch/worktree for substantial changes; do not modify the shared engine checkout or production solver without approval. Do not merge research branches into `main` just because individual synthetic test suites pass.
- Preserve game/play/player identifiers, permitted decision-time inputs, versioned source hashes, solver version, replay frames and test failures. Keep bulk third-party tracking and rating tables out of Git; document access/rights before exporting or distributing them.
- Before recommending adoption, compare against simple observed-data baselines and report all denominators, missing cases, gates, known leakage risk and compute cost. An accurate replay is not an out-of-sample prediction.
- Keep legacy `engine/world.js` / `engine/play.js` experimental tackle-hold changes separate from the M4c/M4d Rapier/Jolt research code. The legacy long-distance forced-wrap + unbounded spring defect and M4d possession-retention penetration failures are real open limitations, not defaults to conceal.
- Do not change Legendary Picks live picks, official locks, grading or production data. Do not auto-push or merge other agents' branches.

## Historical work order — 2026-10-24 (superseded by current roadmap)

**The tracking feasibility and first observed movement diagnostic are complete.** Review [observed movement integration decision](docs/research/OBSERVED-FOOTBALL-MOVEMENT-REVIEW-2026-10-24.md), [LP frozen tackler labels and manifest](https://github.com/micahp/legendarypicks/blob/c780bcc6f0e5faf4818e4ea9aba82a5f3c5cc9cc/docs/research/BDB2025-TACKLER-AUDIT-2026-10-24.md), and [Gridiron's 40-play conditional movement result](https://github.com/micahp/gridiron-physics/blob/b4ba357db66fa21222cd31a3b9cf7a70a5ce6956/research/physics-3d-evaluation/m4b/m4d/football-tracking-feasibility/results/observed-tackle-movement-2026-10-24/report.md) before duplicating any data inventory.

1. **LP tracking owner:** Freeze the current 49-row event-aligned manifest. Create a *separate* from-snap selection without future tackle-event time, tackle credit, or post-snap positions as model input. Build a small all-22-player observed cohort with official game/play/player IDs, eligible initial states and grouped weeks-6–9 holdout reserved.
2. **Gridiron movement owner:** In the event-conditioned diagnostic, add a fair constant-acceleration arm (same past velocity history as current locomotion) and bounded-acceleration challenger, report paired per-play absolute errors and origin-excluded separation minima. Then reuse the existing planar locomotion as one *baseline* on the new all-player snap-anchored test, with 0.5/1.0 s horizons and no future-identified tackler. Report trajectory and team-spacing errors; do not quietly call this Rapier/Jolt 3D contact.
3. **LP game/drive owner:** Preserve NFL sequence/PBP outcome and drive benchmarks; do not infer improved tackle rate, yards, scoring or prediction skill from this 0.5s conditional movement result.
4. **Coordinator:** Require one cross-repo immutable source manifest, identical input budgets, paired metric definitions and a single reviewed outcome. Only undertake a specific physics defect fix if directly required by observed-play evaluation; no new Madden-to-force sweep.


**Stop condition:** If no suitable full-play tracking is available, narrow explicitly to the published 2026 Big Data Bowl throw-to-arrival benchmark or deliver an access blocker. Do not claim a 20–50 full-play validation was performed without the data.

## V1 Complete disk and runtime stewardship
- Keep generated game outputs outside the repository and write them only after validation passes.
- Do not persist full-resolution trajectories for batch runs; retain compact summaries and the minimum replay needed to reproduce a defect.
- Reuse pinned input datasets and caches instead of copying them into each worktree. Check free disk and memory before seeded batches; run one bounded batch at a time.
- Run Python with `/root/envs/lp-standard/bin/python` (`lp-python`) and never install packages.

The [Roadmap](ROADMAP.md) records historical milestones. The [ratings-to-physics integration review](docs/research/RATINGS-TO-PHYSICS-INTEGRATION-REVIEW-2026-10-23.md) remains the frozen decision on prior experimental mappings.
