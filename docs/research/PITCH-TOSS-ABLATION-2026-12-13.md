# Pitch/toss repair follow-up — 2026-12-13

## Decision

Retain merged PR #41 (main 7029f21f4b39906f3991a0edb2641bb72c392e4b). No runtime modification is recommended on the evidence below. No repin, Gridiron Saturday change, or new player-intelligence work. The goal is a playable toss with continuous ball motion, not optimizing an outcome percentage. The old four-seed panel is a deterministic geometry regression, not a population estimate of pitch reliability.

## Method and limits

Read AGENTS.md, mobile release evaluation, system capability audit, execution-mode architecture and the actual split run, world, contact and perception sources. CLAUDE.md does not exist at the inspected revision. PR #41 red and green runs: https://github.com/micahp/gridiron-physics/actions/runs/49079443184 and https://github.com/micahp/gridiron-physics/actions/runs/49079568091. The green CI log confirms 192/192 complete, 0 ball jumps, 0 carrier separation, 144 airborne acquisitions, 48 ground recoveries, 38 forced fumbles, 29 lost forced fumbles.

For follow-up, fetched the actual engine modules at the merged revision and executed the split stepper in a JavaScript isolate. Reconstructed the viewer config from its authored assignments, formation mappings and generic profile ratings; the control reproduced the CI panel totals exactly. The native Node reproduction script accompanying this report uses the viewer builder and scenario adapter directly, instead of reconstructing them. That script has not itself been run in Node here; direct clone/server access was unavailable. All ablations are in-memory source substitutions, not promoted code. The fresh panel uses four configurations (nickel/11/man, 4-3 over/12/zone, 4-3 under/21/zone blitz, 3-4 odd/11/man blitz), 32 unique string seeds each, pitch-followup-v1-0 through pitch-followup-v1-127, same matched seeds across arms. Right/forward direction only; no real roster, slider extremes, left/mirrored or physical phone checks in this follow-up.

## Original 192-call panel: isolate catch distance

All 192 completed in each arm; all had zero recorded jumps over 40 m/s. Keep 160 ms gather in every arm.

| Envelope | Air catch | Ground pickup | Carrier separation >1m | Forced fumbles | Lost forced fumbles |
|---|---:|---:|---:|---:|---:|
| 0.9m merged |144|48|0|38|29|
| Original generic reach (about 1.36m at acquisition) |192|0|192|73|48|
| 1.05m |144|48|0|43|29|

All 48 missed tosses at 0.9m and 1.05m are seed 10000, not 48 distinct catch draws. At 0.9m, first catch draw 0.9037614905 > chance 0.8900227389 at 0.8416667s, contact distance 0.875079m. At 1.05m: same draw > 0.896536103 at 0.8083333s. At original reach: same draw < 0.9038660762 at 0.7583333s, distance 1.356928m. No reason to move a threshold to convert that one seed to a catch. Wide reach gives excessive separation, despite smooth gather.

## Distinct-seed panel: 128 per arm (512 executions)

| Arm | Complete | Jumps | Separation | Air catch | Ground pickup | Forced fumbles | Lost forced fumbles | Contact draws | Sum assigned contact probabilities |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0.9m/160ms |128|0|0|121|7|3|2|186|3.5461|
| Original reach/160ms |128|0|121|121|7|3|3|183|3.9687|
| 0.9m/80ms |128|0|0|121|7|4|2|191|4.2112|
| 0.9m/240ms |128|0|0|121|7|6|1|189|4.6296|

All 128 first catch draws distinct. Current arm peak recorded ball speed 17.4832 m/s; max recorded carrier separation 0.76425m. The three bounded gather durations yield identical catch counts, not identical later contacts. Do not choose a gather duration by minimizing these few outcomes.

## Forced-fumble witness diagnosis

Original merged panel: seed 10000: 0; 10001: 21; 10002: 17; 10003: 0. Correlated low draws reuse the same RNG stream across configurations. All three successful fresh-panel fumble draws occurred well after airborne acquisition, not during the 160ms gather.

| Seed suffix | Defender | Seconds since acquisition | Draw | Assigned chance | Ball security | Contact force proxy |
|---|---|---:|---:|---:|---:|---:|
| 38 |D.RCB|2.4833|0.009943|0.033570|82|97.4071|
| 44 |D.WLB|2.7667|0.017257|0.019029|82|87.0206|
| 71 |D.SS|5.0917|0.004841|0.011456|82|81.6113|

Seed 44 had an earlier D.RCB contact draw 0.792111 > 0.033570, then a separate WLB contact. 186 contact draw opportunities in the merged fresh panel, 24 repeat same defender/carrier pair trials, shortest separation in time 0.24167s. The three successful draws do not require repeated draws from the same defender. This does not prove every repeated contact is physically independent; no causal proof warrants changing the shared tackle/fumble model here. Sum of conditional assigned probabilities is a descriptive exposure diagnostic, not an exact expected per-play fumble rate. The 3 observed forced fumbles are consistent with the assigned small per-contact chances on this sample.

Source: engine/autonomous-run.js attemptForcedFumble, startTackle, pitch acquisition and pitchGather. Distinguish contact-forced fumbles from dropped backward passes: a mishandled backward pass can itself be a statistical fumble under NFL scoring; do not treat forced fumbles alone as total fumbles. See NFL Guide for Statisticians https://www.nflgsis.com/gsis/documentation/stadiumguides/guide_for_statisticians.pdf (aborted plays/backward passes). Coaching supports catch away from body then secure against torso: https://xandolabs.com/the-lab/position-groups/wide-receivers/pass-game-mechanics-wide-receivers/all-in-wide-receiver-catching-the-football/ . Neither establishes 0.9m or 160ms as measured athlete parameters. They remain authored geometry and animation proxies. The existing 1m audit threshold is not a measured arm-reach limit. Contact timing literature also distinguishes tracking-based proximity from actual contact: https://www.nature.com/articles/s41598-025-85993-1 .

## Stop condition / next action

No evidence justifies restoring wide reach or adjusting the duration/fumble chance. Keep the geometry regression, use unique seeds for outcome diagnostics and report drops separately from forced fumbles. Do not infer NFL realism from 128 calls. The present investigation covers replay geometry and contact decisions in the split stepper; native reproduction, mirrored setups, real ratings, physical phone and full-game integration remain separate verification. Resume shared zone blocking, playbook expansion, and actual mobile game completion rather than a speculative pitch calibration cycle.
