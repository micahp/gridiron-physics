# Throw power and WR3 regression — isolated research

Active ordinary pin 2e8b5a5c unchanged. Candidate based on c72387e8; QB decision attributes remain separately opt-in. THP only for ordinary assigned QB. LP historically strips THP, though pipeline/ratings.py derives it from air/deep/ypa (not measured arm velocity).

Legacy fixes flight time to distance/(16 yd/s), .32–1.25 s, then solves an unconstrained release. Reuse drag/gravity solver. Provisional THP 1–99 => 18–27 m/s maximum, preferred 90% of maximum, search flight times through 3.6 s for reachable observed receiver lead; full capacity fallback. Accuracy error remains independently sampled, actual vector limited if needed; no forced completion. Throwaways use capacity too. [NFL combine 2016](https://www.nfl.com/news/lynch-goff-create-most-velocity-on-combine-throws-0ap3000000640929) reports 57–59 mph among leading throwers; [Ourlads measurements](https://www.ourlads.com/story/default/Quarterback-Ball-Velocity-at-NFL-Combine-2008-2017/10243/dh/) support order of magnitude, not mapping or in-game velocity calibration. Constants are authored hypotheses. No footwork/on-the-run modifier yet. No changes to return pursuit, catches or tackle probabilities.

WR3 starts in slot at 6.6 yd lateral, WR2 at 17; NB and RCB man assignments respectively. Slant-flat sends WR3 flat, curls out, four verticals seam. All ten ae6c8d40 audit interceptions targeted WR3 flat vs Cover 1: five by own NB, five by adjacent WR2 RCB. Test each concept and swapped WR2/WR3 route and priority while preserving personnel/alignment/man assignments. Report denominators by target/route and interceptors, flight time, actual release speed. Swapped routes test assignment sensitivity, not identical geometry. Synthetic results cannot certify the original full-game regression. No promotion without original frozen call and game replay.


## Executed physical and route panel

[CI 46761579857](https://github.com/micahp/gridiron-physics/actions/runs/46761579857). Actual solver: 15-yard fixed target THP 30 flight .8237867s, release 17.4962 m/s; THP 95 .5950069s and 23.7253 m/s. THP 95 40-yard stationary target flight 1.77335s, speed 23.5672 m/s, cap 26.6327 m/s. 24 live calls completed/reconciled, 20 throws. 1,536 matched shared-snapshot calls across eight arms completed/reconciled, with zero INTs: this panel did NOT reproduce the interception defect.

| Arm | WR3 targets | WR3 catches | Authored slant-flat man WR3 targets / catches |
|---|---:|---:|---:|
| Ordinary | 52 | 9 | 0/0 |
| Contact | 59 | 15 | 0/0 |
| ae6 QB change | 87 | 20 | 16/3 |
| 86a full lead | 86 | 39 | 16/8 |
| candidate no THP | 87 | 20 | 16/3 |
| THP30 | 87 | 18 | 16/3 |
| THP95 | 87 | 24 | 16/4 |
| anticipatory + THP95 | 88 | 34 | 16/4 |

192 calls per arm; includes route swaps. In authored curls Cover 3, ae6 selected WR3 16 times, with 4 catches; full-lead 16/7; THP95 16/6. In authored four verticals these later shared-snapshot controls primarily chose TE instead of WR3 (zero WR3 throws in ae6/full lead/THP95, one in combined arm against Cover 3). When moving the flat route to WR2 and updating called priority, ae6 made 16 WR2 targets in the man cohort (9 catches). Route/slot swap changes geometry; it does not prove slot identity independent of location.

The [actual source diff](https://github.com/micahp/gridiron-physics/compare/80f0f545...ae6c8d40) changes three coupled things: ordinal readiness -> observed development and release geometry; progression priority -> utility ranking; first acceptable called read -> first ranked option. The same gaze controller and older lane risk continue to operate. No change to catch probabilities in that diff. This explains why the receiving distribution changes before considering physical flight. Do not attribute the whole effect to one changed line.

## Replayed known interception witnesses

[CI 46762275134](https://github.com/micahp/gridiron-physics/actions/runs/46762275134) retrieved the previous 4,000-call artifact, verified the original fixture SHA256, selected all 34 distinct interception-producing passing calls across the historical four engines plus 40 clean WR3 target controls, and independently matched the original result and important events for the four archived engines. 74 selected cases per arm (selection enriched for failures; not population interception rates). Case hash 7d14f4f1be37c1c60481d2ee093f265b731155e4c6545775cc33ac438d67101d.

![Interceptions and interception-return touchdowns on the 74 selected archived calls](../diagrams/qb-throw-power-interception-witnesses.svg)

| Arm | Clean | Targeted throws | Catches | INT | Defensive TD |
|---|---:|---:|---:|---:|---:|
| Ordinary | 73 | 73 | 12 | 13 | 1 |
| Exact | 74 | 69 | 13 | 10 | 5 |
| Contact | 74 | 71 | 13 | 14 | 3 |
| QB change | 74 | 69 | 14 | 13 | 3 |
| Full lead / rejected main | 74 | 69 | 24 | 15 | 5 |
| Candidate no THP | 74 | 69 | 14 | 13 | 3 |
| THP30 | 74 | 69 | 14 | 14 | 6 |
| THP95 | 74 | 69 | 15 | 14 | 1 |
| Anticipatory + THP95 | 74 | 69 | 29 | 4 | 0 |
| QB change shared snapshot | 74 | 70 | 25 | 6 | 2 |
| Rejected main shared snapshot | 74 | 70 | 38 | 3 | 1 |
| THP95 shared snapshot | 74 | 70 | 25 | 12 | 0 |

Defensive TD column is all defensive touchdowns on the selected calls; here the recorded interception rows account for those totals. No score distribution estimate from these selected calls. Ordinary has one unreconciled case, retained for diagnosis.

### Does WR3 fail on other routes?

| Arm | Flat (INT / targets) | Out (INT / targets) | Seam (INT / targets) |
|---|---:|---:|---:|
| Ordinary | — | — | 4/17 |
| Exact | — | 1/9 | 3/17 |
| Contact | — | 4/10 | 3/17 |
| QB change | 1/24 | 3/16 | — |
| Full lead | 2/24 | 5/16 | — |
| THP30 | 1/24 | 2/16 | — |
| THP95 | 2/24 | 2/16 | — |
| Anticipatory + THP95 | 0/24 | 1/16 | 0/2 |

These are the legacy-sequential selected witness cases, not league-average rates. The actual LP ordinary route uses shared snapshot. The remaining seam problem is primarily TE in later revisions, not WR3. Stronger-arm THP95 alone did not reduce INTs; in several four-verticals calls the intercepting player changed from SS to RDT/REDGE, consistent with a changed flight corridor and timing. The exact cause requires acquisition-height, defender observation, physical contest and receiver position evidence. Do not tune arm rating to suppress interceptions. No post-INT pursuit changes, no full-game qualification.

LP research wire: [228099c1](https://github.com/micahp/legendarypicks/commit/228099c10c7143086db46b03dea23cf11581babc) with [10 tests passing](https://github.com/micahp/legendarypicks/actions/runs/46762079295) (two boundary + eight launcher tests). Explicit THP-only or THP+named-attributes factor. Engine code pin 028be57e; later commits modify only research tests/docs. Actual named frozen LV-CLE calls and full-game seed 300025 remain host-only; no claims of resolution.


## Matched physical-versus-cognitive ablation and actual interception mechanism

[CI 46762646447](https://github.com/micahp/gridiron-physics/actions/runs/46762646447) passed, including original event/result parity. All new arms replay the same 74 selected calls. LP uses shared_snapshot; do not prefer a legacy-sequential result over these.

![Shared-snapshot ablation](../diagrams/qb-throw-power-shared-ablation.svg)

| Shared-snapshot arm | Targets | Catches | INT | Defensive TD |
|---|---:|---:|---:|---:|
| ae6 QB change control | 70 | 25 | 6 | 2 |
| THP30 only | 70 | 24 | 5 | 3 |
| THP95 only | 70 | 25 | 12 | 0 |
| Anticipatory only | 68 | 34 | 3 | 1 |
| Anticipatory + THP95 | 68 | 31 | 3 | 0 |
| Progression only | 70 | 17 | 9 | 4 |
| Progression + THP95 | 70 | 20 | 5 | 0 |

Legacy sequential anticipatory-only: 69 throws, 28 catches, 11 INT, 3 defensive TD. Legacy combined: 69, 29, 4, 0. Shared combined is not better on total INT than shared anticipatory alone, and loses 3 catches. Progression continues to underperform; do not change the named registry to fit the witnesses. No proof of full-game scoring repair.

### Two causal witnesses, shared snapshot

- `slant_flat:man:right:1:20019`: historical ae6 WR3 throw had lane risk 0, flight .857s, RCB uncontested interception (chance .05874, draw .04421). THP95 alone shortens flight to .710s but same RCB intercepts, same random draw; anticipatory only detects NB risk .639, still throws and RCB intercepts. Combined arm detects NB risk .470, adjusts lead and duration, and the pass is incomplete rather than intercepted. Not a complete fix to decision risk: the actual RCB was not identified as a projected threat. The same target was selected in all four arms.
- `four_verticals:man:right:1:20004`: original ae6 and anticipatory-only TE throws caught. THP95 alone and combined produce RDT uncontested interceptions. Combined nominal assessment assigns RDT static risk .16657 but projected risk zero, so flight-mode aggregate discards the static warning. At acquisition the ball is descending, z=1.91364m, vz=-1.82501m/s (chance .06058, draw .01062). This is direct evidence of a short/low trajectory becoming interceptable by a rusher; do not simply increase velocity or penalize DL catch probabilities. Receiver prediction and defender reach are only constant-velocity estimates; actual trajectory/contact can differ. Review shared ball flight / reach geometry and compare a reachable higher-arc alternative, with no outcome-driven target forcing. Preserve ability to throw a bullet when its corridor is genuinely safe.

Next focused step: compare two physically reachable trajectories (driven and higher arc) at the same target, using the same arm limit and perceived defender reach over the entire flight. Reuse solver and catch geometry, avoid new skill/rating knobs and outcome probability hacks. Measure route-break timing, own marker, neighboring marker, rushers, observed vs realized reach, actual release vector and catchable trajectory. Investigate whether RDT observation is stale/insufficient or projected corridor misclassified before selecting a general fix. Full-game LV–CLE 300025 and original ten named calls still unavailable in CI; do not promote. LP ordinary pin verified unchanged.
