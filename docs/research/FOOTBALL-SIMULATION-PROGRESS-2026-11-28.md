# Football simulation: recent improvements and research findings

**Research snapshot:** 2026-11-28 (US Central); implementation head `ed875ea7ebdbdec9837c2b76515e9b311838c5d7`.  
**Scope:** Gridiron Physics autonomous NFL simulation and its Legendary Picks integration, primarily the November 23–28 work. This is a retrospective/evidence index, not a replacement for the normative [Stage One specification](../AUTONOMOUS-STAGE-ONE-SPEC-v1.md), historical experiment records, or production acceptance. The latest development is on `research/liquid-ai-state-lab-2026-11-28`. No production merge or LP repin is implied.

## Executive summary — what we learned

We are moving from separate outcome-producing play executors toward a shared live football world, with players reacting to what they actually observe and the rules engine adjudicating what actually happened. That is progress toward the research hypothesis that a physically and tactically plausible sports-game engine can produce useful simulations without sportsbook outcome inputs. It is not yet evidence of superior forecasting.

- Shared physical facts and exact legal placement reduce duplicated geometry and keep statistical yardage from corrupting the next legal snap. The LP game reducer owns authoritative game state.
- One unified 22-player scrimmage path now executes admitted inside-zone, slant-flat and RPO calls; the split executors remain explicit controls/compatibility paths. Running and passing cannot simply be declared unified when their tactics, contact, perception and rules remain different.
- Real native state traces revealed that successful completion and callback counts do not establish realistic or causal intelligence. A player can have delayed coordinates and still receive privileged global possession/phase information.
- Local possession recognition and independent simulation-time cognition clocks now replace those global dispatch/wakeup dependencies in the admitted unified path. Separate sensory acquisition, latency, decisions and physical motion; avoid adding extra reaction delays when reusing a ball observation.
- QB accuracy and awareness must be tested independently. Historical v0 produced an inverted awareness effect. The latest small matched experiment reverses the direction and eliminates measured gaze-rate violations, but the larger factorial and realistic passing distributions remain unverified.
- Positive outcome witnesses, mechanism execution, legality, calibration and predictive value are different gates. A legal incompletion or loss is not an implementation failure. Large trace archives are not progress; compact online checking is preferable when it preserves the required evidence.

## Architecture and capability history

| Area | Implemented / evidence | Boundaries |
|---|---|---|
| Local player perception | Shared `RoleMemory`, delayed/occluded observations, bounded extrapolation and independent within-play memory; [49e1cf21](https://github.com/micahp/gridiron-physics/commit/49e1cf21bb37544659d8978bd9196328feb22ac2) and [component sweep](LIQUID-AI-REMAINING-COMPONENT-SWEEP-2026-11-28.md). | Physical truth remains for contact/referee; not all controller reads are certified. No between-play learning. |
| Timing and special teams | [83ab5bcb](https://github.com/micahp/gridiron-physics/commit/83ab5bcb0e56793178e44987d55316d8648c1c94): actual rated strategic cadence; post-launch physical block contact, ground recovery, and natural blocked-kick return witnesses. CI [46170978757](https://github.com/micahp/gridiron-physics/actions/runs/46170978757): 26/26 autonomous suites, 17/17 component calls and six positive witnesses. | Witnesses are capabilities, not frequencies; some prior asserted outcomes were invalid physics proxies. |
| Kick rules | [e37d5668](https://github.com/micahp/gridiron-physics/commit/e37d5668cdd9967e6743491461024b61dcf56b13): landing-zone versus direct end-zone touchback, last-touch muff/OOB, fair-catch protection and recovery branches. [CI 46173008883](https://github.com/micahp/gridiron-physics/actions/runs/46173008883): 27/27 suites. | Dynamic kickoff setup/release, onside, broader interference, impetus and certain loose-kick/snap exceptions remain. |
| Spatial/rule ownership | [Spatial facts and reducer contract](FOOTBALL-SPATIAL-FACTS-AND-REDUCER-2026-11-28.md): common plane facts, held-ball boundary adjudication across run/pass/return, exact versioned snap/placement; physical facts separate from legal rulings and authoritative LP reduction. | Ball/body-center proxies do not prove legal foot, hand or pylon contact; comprehensive officiating unfinished. |
| Playbook breadth | Executable diagrams for slant-flat, flat-first, curls, four verticals, screen, flood, smash, mesh, stick, dagger, inside zone, power O, jet sweep, pitch and RPO across declared fixture scope; additional personnel/shell fixtures. LP four-pass-concept selection research baseline is separate. | Main 864-play strict positive-witness gate fails. Split capability cannot establish unified capability or a complete game-facing playbook. |
| Unified scrimmage | [Unified experiment](UNIFIED-SCRIMMAGE-EXPERIMENT-2026-11-28.md): one World, native 22-player callbacks, snap, mesh, exchange, routes, contact and terminal processing for admitted inside zone/slant-flat/RPO. [Shared runner policy migration](UNIFIED-RUNNER-POLICY-MIGRATION-2026-11-28.md) reuses existing runner policy. | Singleback 11, nickel, exact placement, shared snapshot, admitted retro diagrams; other research calls remain labeled split compatibility, never silent retry after unified failure. |
| Native diagnostics | [State lab](LIQUID-STATE-NATIVE-LAB-2026-11-28.md), [causal follow-up](LIQUID-STATE-CAUSAL-FOLLOWUP-2026-11-28.md): actual callbacks, before/after state, arbitration/contact/physics, delivered memory provenance, negative controls, source-located property reads, narrow legality checks, rating wiring. | Captured closure variables and all role-specific tactical graphs not certified; named LP ingestion needs valid inputs. |
| Local possession | [b007103](https://github.com/micahp/gridiron-physics/commit/b0071031f160e469be764ff4c69dc7eaa06b0d90), default [ce71c65](https://github.com/micahp/gridiron-physics/commit/ce71c654684320a9de09cc7a8f82216db9e4be26); [7840b5d](https://github.com/micahp/gridiron-physics/commit/7840b5d2cc90a2efcc11382bce2a0185154ba0c5) reuses delivered flight sample and removes circular receiver gaze gate. | Association of visible geometry is an authored heuristic, not a guarantee of correct control. RPO mesh, contact and residual shared state need review. |
| Independent cognition | [3f0eba2](https://github.com/micahp/gridiron-physics/commit/3f0eba280d1ef7598c35c178b676f884f3c86251), tests [ed875ea](https://github.com/micahp/gridiron-physics/commit/ed875ea7ebdbdec9837c2b76515e9b311838c5d7); [clock design and experiments](INDEPENDENT-COGNITION-CLOCKS-2026-11-28.md). | Default for admitted unified calls. Split/special teams not migrated to independent clocks; no locally triggered event interrupts yet. |

### Current execution model

```text
Pre-snap call + named roster + legal game context
                      |
          Shared physical world (fixed tick)
                      |
     Pre-integration sensory sampling / delivery
         |                                 |
  Observer-local memory             Physical contact facts
         |                                 |
  Individual decision deadlines      Rule adjudication
         |                                 |
  Assigned tactics / observed         Legal result + spot
  possession / action intent               |
         |                            LP game reducer
         +--> deterministic arbitration --> physical integration
```

The independent clocks are simulation-time deadlines, not 22 wall-clock threads. Each tactical actor evaluates at its own AWR/PRC-dependent rate; existing RoleMemory nominal capture cadence is 10 Hz, QB perception has its own nominal clock, and observations are delivered on physics ticks once their rated delay expires. Actual elapsed time drives head rotation. Deadline advancement avoids accumulating quantization drift and never invents historical samples. Generic sensory subscriptions still originate in tactical requests and expire if unused. These are implementation choices, not measured NFL cognitive parameters.

Local recognition uses delayed ball/body geometry, requires distinct observations to confirm a candidate, rejects ambiguous associations and limits stale memory. Recognized opponents trigger pursuit/leverage; recognized teammates trigger support; unknown state preserves the assigned role. The referee can use actual holder and contact facts; policy must not use referee truth. This removes specific global dispatch paths, not every hidden read.

Research default: `simulateAutonomousPlay` / `simulateUnifiedScrimmage` / NDJSON `lab_play` for admitted calls. Explicit frozen control: `simulateFrozenUnifiedScrimmage` / `lab_play_unified_v0`; split control: `simulateSplitScrimmage` / `lab_play_split`. Ordinary game `play` rejects research inputs. The LP production pin is not advanced.

## Empirical results

### Persistent unified v0 — 1,536 matched play pairs

Source: [unified experiment](UNIFIED-SCRIMMAGE-EXPERIMENT-2026-11-28.md); committed summaries and attempts at [09afcbfc](../../data/research/unified-scrimmage-server-09afcbfc/) and [cedea53](../../data/research/unified-scrimmage-server-cedea53/). Same 48 diagram/shell/direction/side cells, 32 seeds per cell.

| Metric | 09afcbfc | cedea53 (shared runner policy) |
|---|---:|---:|
| Matched pairs | 1,536 | 1,536 |
| Structural failures | 0 | 0 |
| Inside-zone mean yards | 9.39 | 9.65 |
| Inside-zone positive plays | 512/512 | 489/512 |
| Inside-zone losses | 0 | 23 |
| Slant-flat catches | 127/512 | 127/512 |
| RPO gives | 384/512 | 384/512 |
| Elapsed seconds | 128.16 | 131.86 |
| Peak server RSS (KiB) | 186,012 | 204,480 |

The runner-policy change restores some negative runs but does not repair excessive average gains. These are synthetic play results, not full-game statistics.

### Native role-state audit — frozen d76e52c

Source: [f9c8d7a evidence](https://github.com/micahp/gridiron-physics/commit/f9c8d7a408e5c5fb8633670d1d6976bfe5cde910), [native summary](../../data/research/liquid-state-native-2026-11-28/native-192-summary.json), [smoke summary](../../data/research/liquid-state-native-2026-11-28/smoke-summary.json).

- 48-pair smoke plus six rare-event original/witness pairs: 108 traced arms, 485.6 seconds.
- 192-pair panel plus six rare-event original/witness pairs: 396 traced arms, 1,710.6 seconds; no hard-gate failures, all four injected negative controls detected, no recorded causal flags. The report explicitly says `causal_certified:false`.
- 864-play split witness breakdown: 432 cells, 165 without positive witnesses. Among 330 attempts in those cells: 178 sequence-without-positive, 148 partial sequence, 4 no observed sequence; no structural failures. Largest missing-cell counts: power O 34, RB screen 25, curls 24, slant-flat 18. These classifications are sequence proxies, not a proven tactical graph.
- Full 864 native archives stopped at 359 attempt records because the filesystem filled. Retain prior evidence; [73eea99](https://github.com/micahp/gridiron-physics/commit/73eea995d6e44c9ff43d22625a589739f015f334) adds compact online checks, streamed role coverage, free-space guard and hash-validated resume. Remaining 505 only if all 359 qualify. Compact continuation not yet demonstrated on the fast host.

### Rating isolation — eight seeds, frozen unified v0

Source: [engine-only sensitivity](../../data/research/liquid-state-native-2026-11-28/rating-sensitivity-engine-only.json). 44 groups, no execution failures. QB factorial: 128 plays per combination; same seeds, calls and other ratings.

| AWR | THA | Catches / throws | Mean yards | Mean aim error (m) |
|---:|---:|---:|---:|---:|
| 40 | 40 | 48/128 | 11.45 | 1.217 |
| 40 | 95 | 54/128 | 13.37 | 0.749 |
| 95 | 40 | 6/128 | 0.48 | 1.205 |
| 95 | 95 | 0/128 | -0.27 | 0.734 |

THA moves placement error in the expected direction, but AWR inversion is independent of THA. Do not introduce a completion bonus. CIT was reported unused in this assigned pass path; MCV/ZCV rejected by schema. LP bridge filtering also excludes MCV/ZCV from scrimmage calls, but actual named-roster ingestion failed because the supplied LP tree lacked the expected package path/Git metadata. Do not assert historical rating provenance from the synthetic probe.

### Local recognition and independent clocks — identical 48-pair CI panels

Each row of play statistics is based on 16 calls per concept, same fixed seed across each shell/direction/side cell. Historical v0 is verified against frozen hashes.

| Metric | Frozen v0 | Initial local default ce71c65 | Flight repair 7840b5d | Independent clocks ed875ea |
|---|---:|---:|---:|---:|
| Inside-zone mean yards | 14.56 | 17.35 | 13.68 | 17.91 |
| Slant-flat mean yards | 5.99 | 0.00 | 24.13 | 15.40 |
| Slant-flat catches | 4/16 | 0/16 | 12/16 | 8/16 |
| RPO mean yards | 4.67 | 9.82 | 7.36 | 3.52 |
| RPO catches / throws | 4/4 | 2/4 | 3/4 | 0/4 |
| Structural failures | 0 | 0 | 0 | 0 |

CI: [ce71c65](https://github.com/micahp/gridiron-physics/actions/runs/46213773287), [7840b5d](https://github.com/micahp/gridiron-physics/actions/runs/46214003288), [ed875ea](https://github.com/micahp/gridiron-physics/actions/runs/46216291009).

The initial local gate double-delayed ball acquisition and did not look toward the passer until recognizing flight. Reusing delivered observations and proactive gaze restored catch witnesses. Independent clocks improve causal timing but have mixed outcomes versus the immediate predecessor. In the latest run, recognition mismatches at sample time were 0/2,757 inside-zone, 0/1,529 slant-flat and 167/1,950 RPO. These are correlated recognition records, not unique plays or independent accuracy trials. RPO recognition and passing need targeted diagnosis.

### Latest QB cognition factorial — one-seed CI smoke, not the eight-seed experiment

[CI 46216291009](https://github.com/micahp/gridiron-physics/actions/runs/46216291009), job 141201050669, engine `ed875ea`. All steps passed, including independent clock tests at 60/120/240 Hz, native trace, causal controls, 48-pair frozen comparison and QB factorial. The factorial is 16 calls per combination per arm (64 v0 and 64 new), not 128 per combination. Same seed 11000 and four shells, two directions, two sides.

| AWR | THA | V0 catches /16 | New catches /16 | V0 mean yards | New mean yards | New mean release (s) |
|---:|---:|---:|---:|---:|---:|---:|
| 40 | 40 | 2 | 6 | 5.30 | 10.25 | 0.992 |
| 40 | 95 | 2 | 6 | 6.42 | 15.65 | 0.992 |
| 95 | 40 | 0 | 8 | 0.00 | 14.27 | 0.950 |
| 95 | 95 | 0 | 8 | 0.00 | 17.17 | 0.950 |

Historical v0 recorded 496 gaze-rate violations across 64 calls; new default recorded zero. New selected-observation mean age was approximately 0.333 s at AWR 40 and 0.192 s at AWR 95; all four groups selected WR2 in this fixture. Higher THA reduced aim error within each AWR group (new mean 0.753→0.459 m and 0.751→0.457 m). The live clock smoke observed 9 sensor samples/20 strategic decisions at AWR 40 and 8/33 at AWR 95, with sample times independent of decision times. These are actual executed checks, not inferred config values.

**Interpretation:** The scheduling repair removes a demonstrated nonphysical rate coupling and the awareness inversion is absent in this small panel. It does not isolate the contribution of clock changes from local possession/flight repair because the CI comparison is against v0. It does not establish realistic completions, target diversity, timing or yardage. The full matched three-arm eight-seed experiment has since completed; see the follow-up below.

## Legendary Picks integration status

LP research branch `research/football-state-reducer-2026-11-28` at [4adf446b](https://github.com/micahp/legendarypicks/commit/4adf446b0e197092bdc38d22ce1e336fff9ed9af) contains the separate rules/reducer research integration, including RPO attribution through an exact drive, independent audit and player box-score CI work. See [LP phase 7 execution gates](https://github.com/micahp/legendarypicks/blob/4adf446b0e197092bdc38d22ce1e336fff9ed9af/docs/research/FOOTBALL-PHASE-7-EXECUTION-GATES-2026-11-28.md). Earlier LP pass breadth evidence reported that a bounded observed-carrier intercept reduced mean clean positive gain on the 768-call panel from 44.55 to 30.42 yards, and a distinct flat-first call gave short/medium/explosive witnesses. This exposed excessive YAC and play selection as distinct defects; it did not establish realistic full games. Do not confuse those prior engine pins/experiments with current unified head.

No proof of current-branch named historical roster execution, exact failed Thanksgiving seed closure, full-game yield, cross-repo integration of the latest controller, or predictive performance is available here. Ordinary production SLC model branches remain separate. The current simulation research should not be represented as outperforming statistical or market models.

## Design principles and next work

Madden/retro sports games are behavioral references, not an oracle or an exact implementation specification. Neutral NFL Simulation is the objective; All-Pro is qualitative only. Separate CPU-style controls for perception/recognition, coverage technique, pass placement, catch/contact, blocking, pursuit and ball security are a useful future experimental interface. Do not invent modern Madden proprietary formulas or add difficulty presets to conceal defective mechanics. AWR/PRC should not silently substitute for MCV/ZCV/CIT. Verify the actual data/contract/initialization/consumer chain before enabling new ratings.

| Priority | Question / stop condition |
|---|---|
| P0 | Three-arm QB factorial completed at ed875ea; investigate target progression (all 1,536 throws targeted WR2), excessive yards and outcome distributions before promotion. |
| P0 | Explain RPO false associations, absent catch witnesses, and remaining mesh/global information. Inspect observed versus actual possession around exchange and pull; do not fit coefficients to CI seeds. |
| P0 | Explain excessive inside-zone and YAC: gap fit/force, block ownership, defender leverage, pursuit, physical contact and tackle eligibility. Separate actual blocking success from omniscient or late dispatch. |
| P1 | Finish compact 864-play trace evidence, keep original seeds and failed cases; classify absent versus unsuccessful sequence and evaluate legal transition graphs. |
| P1 | Complete named LP roster/rating audit with correct checkout, pinned source inputs and hashes; audit MCV/ZCV/CIT and role-specific ratings before changing admission or behavior. |
| P1 | Integrate independent clocks and local possession into split and special teams with explicit controls; close rule/clock/goal-line, punt exchange and other unsupported situations. |
| P1 | Run pinned LP bridge, original failed seeds, full-game structural and independent box-score/reducer gates. Then compare held-out NFL distributions and forecasts against simple statistical and market baselines. |

Use the existing [normative acceptance gates](../AUTONOMOUS-STAGE-ONE-SPEC-v1.md) and [causal follow-up](LIQUID-STATE-CAUSAL-FOLLOWUP-2026-11-28.md). Stop promotion on hard failures, preserve every attempt, distinguish unknown/unsupported from pass. Do not build additional policy layers until matched evidence shows value beyond simpler alternatives.

## Reproduction index

Node 22, clean research checkout; fresh output directories. Detailed prerequisites and commands are maintained in linked runbooks, not duplicated here.

- [Independent cognition](INDEPENDENT-COGNITION-CLOCKS-2026-11-28.md): `node test/autonomous-cognition-clock.mjs`; `node scripts/verify-local-possession.mjs <out> 4`; `node scripts/verify-qb-cognition.mjs <out> 8 <exact-7840b5d-worktree>`.
- [Native state lab](LIQUID-STATE-NATIVE-LAB-2026-11-28.md): historical frozen tracing, compact continuation, original witness and rating data. Preserve the 359 existing records; do not delete bulk evidence automatically.
- [Causal follow-up](LIQUID-STATE-CAUSAL-FOLLOWUP-2026-11-28.md): direct-read inventory, narrow transition checks and real LP named-player ingestion commands.
- [Unified scrimmage](UNIFIED-SCRIMMAGE-EXPERIMENT-2026-11-28.md): persistent server pairs and fixed historical manifests; default has since changed, so explicitly use frozen controls for historical comparison.
- [LP phase 7](https://github.com/micahp/legendarypicks/blob/4adf446b0e197092bdc38d22ce1e336fff9ed9af/docs/research/FOOTBALL-PHASE-7-EXECUTION-GATES-2026-11-28.md): actual pinned package and full-game gate requirements.

Evidence in this retrospective comes from committed summaries, existing research docs and completed CI logs. It does not independently rerun the fast-host experiments, inspect the entire compressed native trace corpus or certify a complete tactical graph. Update this summary with new exact SHAs and evidence, without rewriting failed experiments as successes.

## Subsequent evidence — full QB factorial and play-action

[71dd8c1 committed server data](../../data/research/qb-cognition-2026-11-28/summary.json): 1,536 arms, 128 throws per rating cell per architecture, zero recorded failures. Catch counts for AWR/THA 40/40, 40/95, 95/40, 95/95: V0 48,54,6,0; previous local dispatch 62,54,110,118; independent clocks 80,102,96,108. Measured gaze-rate violations total 3968,2560,0 respectively. The awareness inversion was already reversed by the previous local dispatch; do not attribute that entire recovery to independent clocks. Independent clocks remove the measured rate coupling and reduce the extreme catch-rate sensitivity to AWR, but do not consistently improve catches vs immediate control. All throws target WR2; no evidence of receiver progression. Mean yards 22.57 in the high/high new cell are not calibrated. This panel executes ed875ea, not latest branch code. Raw compressed attempts not independently replayed in this retrospective.

[Run repair](RUN-POSSESSION-ASSIGNMENT-REPAIR-2026-11-28.md), CI 46217573504: 238 unrecognized contact-shed decisions; 8/16 inside-zone losses but mean 20.906; RPO still zero catches on four throws. [Play-action](PLAY-ACTION-DECEPTION-2026-11-28.md) adds a physical fake and a matched control; CI [46219183093](https://github.com/micahp/gridiron-physics/actions/runs/46219183093) failed the fake-and-pass witness gate, so play-action capability is not demonstrated. Broader panel was skipped. Preserve the gate; log closest mesh, QB options, actual terminal and release events and run diagnostic panel even after smoke failure. Do not optimize away plausible defender deception or tune rates before the mechanism is verified.
