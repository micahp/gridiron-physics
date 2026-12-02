# QB throw mechanics — isolated research specification

**Quarantine:** based on the archived Action Lab at 8e5e02b8, not the approved ordinary engine 2e8b5a5c. No registry admission, live policy change, repin or full-game qualification. See [scoring regression protocol](FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md) and [Action Lab baseline](FOOTBALL-ACTION-LAB-2026-11-28.md).

## Design

![Trajectory families](../diagrams/qb-throw-trajectories.svg)

![Throw mechanics](../diagrams/qb-throw-mechanics.svg)

![Capability matrix](../diagrams/qb-throw-capability-matrix.svg)

![Execution architecture](../diagrams/qb-throw-execution.svg)

Three flight families are continuous launch-angle ranges, not preset curves. Five proposed mechanic labels are planted, on-run, back-foot, across-body and off-platform. Start with the first three only; the latter two can overlap with body motion and need evidence before distinct mechanisms are added.

Existing decision archetypes: Reactive, Progression, Coverage-aware, Anticipatory, Elite field general. These are **decision profiles**, not arm strength tiers; never gate physical throws by decision label. THP governs attainable release speed, THA placement variability, AWR perception/decision timing, AGI and ACC locomotion. No verified TOR/TUP input in current rating schema; do not invent replacements. THA is held out of this first controlled test: endpoint error is numerical, not QB accuracy. Named ratings and decision-profile execution remain later work. The exact prior experimental THP 30 and 95 witnesses were 17.50 and 23.73 m/s respectively; interpolate for diagnostic sweeps, not a calibrated NFL speed mapping. Do not confuse those two rating probes with the five decision archetypes.

## First experiment

The existing shared World, QB hand action, possession transfer and ball solver run each requested isolated throw; no receiver/defender, no forced catch, no pass-selection logic. Requested distance is from initial root to fixed target, so actual release-to-target distance is also reported. Planted root is stationary; lateral and retreating root have 2 m/s commanded movement. Existing hand path is unchanged. Back-foot is a retreat proxy, not measured foot placement. Candidate retention factors (1.0, 0.90, 0.80) are explicitly authored hypotheses, **not** calibrated mechanics; control retains 1.0 in every posture. Both use the same solver and hand path. The cap applies to launch velocity relative to QB body translation. Bullet [-10,15), touch [15,32), lob [32,65) degrees are authored test bands. Infeasible requests are recorded as capability limits, not failed catches. Candidate uses the same power endpoints as the control; neither is a production configuration.

Start with a single matched pair, then expand only if useful. Run:
```sh
node scripts/qb-throw-mechanics.mjs audit-output/qb-throw-smoke
node scripts/qb-throw-mechanics.mjs audit-output/qb-throw-matrix --matrix
node scripts/qb-throw-mechanics.mjs audit-output/qb-throw-custom --matrix --powers=30,70,95
```
Default smoke: planted / bullet / 15 yd / THP 95, two arms. Matrix: 3 mechanics × 3 trajectories × 4 distances × 2 existing power probes × 2 arms = 144 cases. An optional third numeric THP is a diagnostic point, not a new QB tier. Preserve every trace, hash, failure and no-release witness. Inspect actual movement, release time, launch vector, angle, apex, endpoint error and capability. Visualize via `npm run serve` → [QB Throw Lab](../../qb-throw-lab.html); also linked from Action Lab. Both execute the same fixture. The 3D view uses the same Autonomous Playbook Renderer, full player models, stadium, field, football and pose sampler; select control or candidate to inspect the recorded player without overlapping bodies. Both trajectory overlays are actual samples. It is not anatomical animation.

Numerical gates: deterministic repeated traces; finite states; controlled release and possession; relative speed cap; angle band; numerical endpoint <=0.6 m; infeasible requested throw must not release. No desired completion rate or forced result. Stop if a simple existing control suffices or the candidate worsens mechanics; do not tune against scores. Visual acceptance, tracking classification, empirical power/retention calibration, named profiles and live integration are not certified.

## Tracking reference (next, not a prerequisite for the first script)

Reuse existing 2022/2023 inventory and holdouts, release-event aligned. Planar speed, velocity direction relative to target, heading, release distance, flight time, pressure context and acceleration may distinguish stationary, lateral and retreating throws. Body orientation is a proxy; 10 Hz tracking does not resolve feet, arm slot or vertical ball apex. Leave uncertain cases unknown. Horizontal flight speed cannot uniquely identify vertical trajectory. No computer vision or exact trajectory reconstruction prerequisite.

Prior art and evidence limits: [QB prior-art plan](FOOTBALL-QB-PRIOR-ART-2026-11-29.md), [Fleisig et al.](https://doi.org/10.1123/jab.12.2.207), [overhead football throw phases](https://pubmed.ncbi.nlm.nih.gov/12435650/), [BDB schema](https://github.com/nfl-football-ops/Big-Data-Bowl/blob/master/schema.md), [Madden 26 gameplay deep dive](https://www.ea.com/games/madden-nfl/madden-nfl-26/news/madden-26-gridiron-notes-gameplay-deep-dive). The existing plan identifies these references; no new numerical biomechanics extraction is claimed.

## Visual fidelity acceptance — owner decision

All 3D labs use the same `web/render.js` Renderer and `web/lab-replay.js` trace adapter. The QB Progression Lab is a pass-only inspection mode of the existing Action/Play Lab at `research-lab.html#progression`: it exposes delivered QB telemetry, not verified FTN calibration. Shared dark chrome matches Autonomous Playbook; light SVGs stay light. WebGL failure is disclosed and 2D is explicitly labeled. No parallel simplified 3D player renderer. Browser screenshots of actual recorded replay are required before visual acceptance; no physical calibration or new animation claim.

## 2026-12-01 owner visual defect follow-up

Reported: QB appears in the same starting pose; bullet/touch/lob appear identical. The fixture starts at the same 40-yard coordinate by design for a matched comparison; starting in generic pre-snap STANCE while already holding the ball is not intended. Isolated prepared actions now record the existing upright RUN pose (zero-speed for planted) or BACKPEDAL pose for retreat. This is not a new physical footwork mechanic. The trajectory selector previously required manual Run; changes now execute a new pair automatically and display the executed configuration. The three-family gate uses fixed 15 yd, THP 95, planted, same seed and actual launch event, angle bands, airborne sample apex, arrival time and release position. No empirical angle calibration implied.

**Contact/render disconnect is a cross-lab defect, not a reason to replace the hybrid engine.** Related owner screenshot discussion: Gridiron physics issues (2026-12-01), split-compatibility pass deflection and replay showing inconsistent contact/action/result timing. Existing renderer `web/render.js` applies `web/replay-pose.js` to recorded root and pose codes; it does not consume the actual QB action hand path. `engine/autonomous/passing.js` uses ballCatchGeometry and knockDown modifies ball velocity without articulated hand collision. Do not assume a screenshot alone proves the exact event cause. First measure the discrepancy. Throw Lab now shows cyan recorded physics hand and pink actual throwing-side forearm endpoint plus separation in metres during held-ball samples, computed from the shared renderer's world transform after pose application. This is a mesh-endpoint proxy, not a validated anatomical grasp or a physical correction. The next acceptance step is an independently verified held-ball and release hand alignment witness with real animation, plus a matched contested deflection fixture linking a specific contact event to visible action and velocity change. Never move the football to the visual mesh or fabricate a collision. Preserve existing 2.5D physics, no solver migration or repin. Browser screenshots and numerical witnesses remain unverified until the test actually runs.

## Animation-only owner direction — 2026-12-01

Preserve separate physics and animation; Madden is a qualitative interaction reference, not a claim of its internal implementation. Existing [QB prior art](FOOTBALL-QB-PRIOR-ART-2026-11-29.md) and EA gameplay notes motivate release synchronization; use standard [two-bone IK with elbow hint](https://docs.unity.cn/Packages/com.unity.animation.rigging%400.1/manual/constraints/TwoBoneIKConstraint.html) and [cosine-rule solution](https://github.com/Unity-Technologies/animation-jobs-samples/blob/master/Assets/animation-jobs-samples/Runtime/AnimationJobs/TwoBoneIKJob.cs), not a new contact solver. Compare the existing pose sampler to the same rig with a bounded two-bone throwing-side arm correction. The action trace supplies held-ball/hand and exact release samples, not an animation-driven ball. Keep torso/root/feet and all physics results unchanged. After release, blend an authored, short follow-through in the actual flight direction into ordinary arm pose; no ball chasing. Clamp unreachable targets to fixed segment lengths and a conservative authored elbow bend interval; report residual instead of stretching. This is presentation, not calibrated anatomy or measured Madden animation. Gate: compare held/release endpoint error against the original pose, unchanged trace hashes and ball/world root, deterministic scrubbing, no bone stretch, report unreachable samples. Stop at useful alignment; actual visual review still required. Full-game traces without action anchors stay on existing replay, not synthesized contacts. Foot pinning, catch/deflection and multi-player alignment are separate subsequent experiments.
