# QB prior art and empirical reference plan — 2026-11-29

> **2026-11-29 owner clarification (takes precedence):** Read [binding Madden-style product direction](FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md). NFL tracking and statistical realism guide gameplay design; raw NFL timing/distribution equivalence is not required. Choose acceleration and compensations versus Madden, retaining causal rules, balance and accounting. Earlier realism requirements are subordinate to this direction. Existing research and controls remain evidence, not mandatory numerical targets.

Decision: do not add another throw-timing, hand-path, receiver-choice, pocket-movement, or defensive-response parameter before checking existing evidence. Current physical action integration 0fb22006 is an uncalibrated proxy; 3518c222, 60f45ae9 and 6a44ee7d remain comparison controls. Do not use a desired completion percentage as a target.

## Sources and applicable mechanisms

| Source | Use | Limitation |
|---|---|---|
| Fleisig et al. (1996), [Kinematic and Kinetic Comparison between Baseball Pitching and Football Passing](https://doi.org/10.1123/jab.12.2.207) | Stride, pelvis/trunk and upper-extremity sequencing; release geometry | Laboratory throw, not tactical release timing |
| [Electromyographic Analysis and Phase Definition of the Overhead Football Throw (2002)](https://pubmed.ncbi.nlm.nih.gov/12435650/) | Cocking, acceleration, release and follow-through phases | Descriptive study; not universal phase durations |
| [Kinematic Sequencing of the Football Pass Using Inertial Motion Analysis (2025)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12317801/) | Measured joint timing/coordination | Pilot study; not a full NFL population |
| [DeepQB](https://www.sloansportsconference.com/research-papers/deepqb-deep-learning-with-player-tracking-to-quantify-quarterback-decision-making-performance) | Receiver-choice and decision-quality baselines | Predictive evaluation is not a causal perceptual controller; future/hidden features cannot become policy inputs |
| [NFL NGS completion probability](https://www.nfl.com/news/next-gen-stats-introduction-to-completion-probability-0ap3000000964655) | Conditional catch difficulty and evaluation features | Reference/evaluator, not a sampled completion override |
| [NFL NGS route recognition](https://www.nfl.com/news/next-gen-stats-intro-to-new-route-recognition-model) and [BDB schema](https://github.com/nfl-football-ops/Big-Data-Bowl/blob/master/schema.md) | Route labels, event alignment, tracking metrics | Individual route labels do not establish entire play concept; tracking does not resolve hand or foot joint motion |
| [EA Madden NFL 26 gameplay deep dive](https://www.ea.com/games/madden-nfl/madden-nfl-26/news/madden-26-gridiron-notes-gameplay-deep-dive) | Documented animation and pocket-to-scramble/feet-set transitions, varied throw styles | Public developer description, not source code or calibrated physics. Retro Madden remains a qualitative comparison until actual controlled emulator traces exist. |

Sources identified from public abstracts and developer documentation; full numerical parameter extraction and reproduction not completed.

## Reuse existing data, not a new download by default

See [Part B tracking coverage](PART-B-TRACKING-COVERAGE-2026-10-28.md) and `data/playbooks/research-2026-10-28-partb-tracking-inventory/inventory_summary.json`. 2022 weeks 1–5: 9,456 tracked plays, 5,502 with route labels. Preserve weeks 6–9 as reserved. The separate 2023 weeks 1–7 reference has 5,580 passing plays with targeted receiver tracks; preserve its documented validation split and verify event/feature support before use. Raw tracking access, route combination label reliability and cohort counts for slant-flat must be rechecked. These inventories are not concept-specific completion statistics.

## Next headless experiment (before another mechanics change)

- Identify slant+flat route combinations on the same side, check actual formation/coverage and manually validate a sample of concept classifications; do not conflate targeted slant/flat with a called slant-flat concept. Count denominator, sacks, scrambles, throwaways and incompletions separately. Report uncertain/unknown calls.
- Measure snap-to-release (not just reception-to-release), release body speed/position/drop depth, receiver separation and position, pass flight and catch outcomes by coverage, pressure, route depth and target. Extract uncertainty and quantiles. Do not infer actual QB gaze, limb motion, hand release phase or pressure truth from centre-of-body tracking alone.
- Compare frozen instant, timed and physical-action arms using same call inputs, ratings and seeds, with real reference distributions as evaluation-only. No changes to catch odds or accuracy to match a quota. Compare causal/physical gates first, then held-out distribution and predictive gates.
- Read full biomechanics sources and extract measured parameters with sample/context/units; compare the current authored 0.317 s hand-path proxy and release speed/height to applicable measurements. A reference-game emulator can test behavior under fixed inputs, not reveal proprietary code by assumption.
- Stop if the existing simple control matches empirical behavior as well as a more elaborate mechanism or if evidence does not support a proposed parameter. Record negative findings. Do not promote an arm on completion rate alone.

No gameplay changes in this document. No actual slant-flat reference cohort or biomechanical calibration run has yet been executed. Full game integration, named ratings, and held-out calibration remain open.
