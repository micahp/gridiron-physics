# Scoped defender close-approach repair — 2026-12-21

Status: implementation candidate, not admitted to dev/main or LP. Baseline
`7a2df96b78588e06f5e6a169db020cea68c173af`. Existing
[orbit investigation](DEFENDER-ORBIT-2026-12-20.md) established commanded
closure versus actual separation; no additional full-slate run is needed.
The next task displaced is broader pursuit/coverage work until this candidate
is evaluated.

The split-run support branch explicitly directed .99 vmax straight at the last
observed carrier once leverage collapsed. This does not account for transverse
relative momentum, and the same command persists until the tactical clock
fires. The correction is scoped to this already-selected close-contact action:
derive a braking/turning envelope from own rated lateral acceleration, shared
traction and relative speed; blend the existing command toward velocity-matched
closing in that envelope; refresh motor feedback between decisions using only
the cached delivered estimate, bounded by the existing 0.35s prediction cap.
No new reads, tactical clock, tackle radius, rating override, position/velocity
clamp, or contact/RNG intervention. Ordinary unassigned, initial fit and
long-range leverage behavior, split pass, unified pass/run, and Film Room are
unchanged. Human drive clears the cached approach command.

The bounded control is an authored steering approximation, not a proof of
optimal interception or a calibrated physiological model. The physical executor
still constrains motion. A controlled two-second motor panel exercises the
actual Player.locomote implementation: transverse approach reaches the
geometric opportunity in both mirrors where the previous direct command does
not; stationary target still reachable; faster target remains unreachable.
No tackle outcome is required. Also test copied cached observation, actual
motion not mutated, maximum desired speed and engagement guard.

## Matched 80-snap native replay

Existing trace scripts, same seeds 15000–15007, split and unified, assigned
sample fixtures exact legal placement. All 80 calls complete per arm.

| Concept | Episodes before/after | Eligible in-reach ticks before/after | Plays with contact before/after | TD before/after |
|---|---:|---:|---:|---:|
| Pitch | 12 / 1 | 27 / 36 | 16 / 16 | 4 / 0 |
| Power O | 3 / 4 | 46 / 43 | 16 / 16 | 0 / 1 |
| Inside zone | 13 / 12 | 41 / 37 | 16 / 16 | 0 / 0 |
| Four verticals | 5 / 5 | 14 / 14 | 11 / 11 | 1 / 1 |
| Slant flat | 0 / 0 | 8 / 8 | 7 / 7 | 0 / 0 |

All sampled eligible in-reach ticks match contact events. These are repeated
ticks, not independent opportunities or NFL rates. Split pitch seed 15006
first contact changes from FS 5.925s to NB 5.275s; do not claim the same
defender was guaranteed to tackle. Passing controls unchanged because scope
is split-run close support only. Power O seed 15007 new touchdown and orbit
must be retained as an unresolved regression witness. Broader candidate
applying the approach to front fit, post-catch and open-field pursuit was
rejected: changed passing controls and worsened Power O. A projected
straight-line contact guard was also rejected because it worsened Power O.

Reproduce using the existing trace script and summary:

```sh
for c in pitch power_o inside_zone four_verticals slant_flat; do
  node scripts/trace-defender-orbit.mjs 15000 8 "$c" both baseline > "$c.jsonl"
done
python3 scripts/summarize-defender-orbit.py *.jsonl
node test/pursuit-approach.mjs
```

This is partial repair evidence, not full-game engine or forecast validation.
No LP repin; preserve the branch for review. Do not expand the intervention to
all positions or accept the new Power O result on aggregate episode reduction.

## Football impact review — 2026-12-21

Runtime candidate: [8e46112](https://github.com/micahp/gridiron-physics/commit/8e46112ac6fb8386dc3bc07c0b5c13a9a1dc8084), compared with baseline `7a2df96`. The user identified the missing report dimension: fewer orbit episodes are not the football outcome. Using the previously executed matched traces (eight seeds per concept/executor), the 24 affected split-run plays show:

| Split-run concept | Mean yards before | After | First contact from snap before/after (s) | Contact events before/after | Broken tackles before/after | TD before/after | Block engagements before/after |
|---|---:|---:|---:|---:|---:|---:|---:|
| HB Pitch (8) | 44.83 | 32.21 | 5.925 / 5.275 | 10 / 19 | 6 / 11 | 4 / 0 | 132 / 109 |
| Inside Zone (8) | 16.16 | 13.97 | 2.713 / 2.893 | 23 / 19 | 15 / 11 | 0 / 0 | 79 / 76 |
| Power O (8) | 15.20 | 18.14 | 2.015 / 2.017 | 27 / 24 | 19 / 17 | 0 / 1 | 72 / 76 |
| All 24 | 25.40 | 21.44 | — | 60 / 62 | 40 / 39 | 4 / 1 | 283 / 261 |

Mean rushing gain fell 15.6% on this selected panel, not a representative season. All 24 plays had contact both arms; terminal tackles went 20 → 23, TDs 4 → 1, no fumble event in these 24 traces. HB Pitch first contact moved from FS to NB in all eight cases, 0.65s sooner; broken tackles increased as opportunities increased (6/10 vs 11/19 events), not evidence of a change to intrinsic tackle skill. Inside Zone gain decreased although initial contact was slightly later, implying a later interaction requires inspection. Power O split seed 15007 went from 32.375-yard tackle to 55-yard TD: NB contact at 1.783s is unchanged, subsequent LCB attempts shift, and the original final LCB tackle at 5.925s disappears. This witnesses changed interactions, not a requirement to force the defender to win. Blocking engagement counts reflect changed play duration, movement and other interactions; not an isolated change in blocking ability.

Unified results unchanged in this panel (Pitch 22.85, Inside Zone 25.02, Power O 10.74 yd/run in both arms); both passing concepts unchanged across both executors. This rules out extrapolating the split-only result to the Week 15 unified V1 Complete arm. No new LP full-game runs, team differentiation, clock/possession outcome, player-prop or winner forecast evidence. The full autonomous suite ran during development; final committed motor, pursuit rating, pitch regression and 80-call panel were rerun. This is a candidate, not admission; no runtime merge/repin. Historic raw scratch traces were summarized in the prior review, not independently rerun in this documentation update.

### Comparable-game context

Under the existing [Madden 64 25-game CPU archive](https://github.com/micahp/legendarypicks/blob/madden-on-main/docs/research/MADDEN64-25-GAME-VALIDATION-AND-AI-INVESTIGATION-2026-11-26.md), rushing gains were 0.91 yd/carry over 609 candidate rush attempts and combined scoring 46.26 per 60 elapsed game-clock minutes across one SEA–GB matchup at mixed quarter lengths. The latest [Week 15 aggregate grades](https://github.com/micahp/legendarypicks/blob/e3c4016cc3ca963947336c7a41c46f13f1767258/docs/evaluation/week-15/REPORT.md) show combined points about 124.0 main / 192.5 dev over their common 13-game cohort at different pins. Neither is a matched benchmark for these 24 selected run plays. They raise a system question about play/drive opportunity, execution efficiency and scoring rather than a target for rushing or tackle rates. Use the [existing Madden play lifecycle comparison](https://github.com/micahp/legendarypicks/blob/a1e51103ff266c558abf5aff99ceddef38fecdf6/docs/research/MADDEN64-GRIDIRON-PLAY-LIFECYCLE-2026-11-29.md) and [updated system-impact protocol](https://github.com/micahp/gridiron-physics/blob/dev/docs/research/FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md#football-system-impact-and-comparable-games--owner-direction-2026-12-21) for matched gameplay/possession/clock evidence; no new emulator run or Madden-equivalence claim here. The remaining 21.44 yd/run in these selected fixtures is a downstream concern, not an NFL or Madden calibration target.

## Power O 15007: benchmark-native investigation (2026-12-21)

The original runtime comparison is now reproduced in the permanent
`pursuit-panel-v1` workload (40 calls × both executors × both revisions).
All 160 executions completed; all 160 repeats matched result, state and RNG.
19 of 40 split calls changed (8 pitch, 7 Power O, 4 inside zone); all 40
unified and 16 split pass calls were unchanged. The compact orbit observer
reproduces the prior combined episode counts, 33 → 22 across 80 calls per arm.
The 24 split run calls reproduce 25.40 → 21.44 yd/run and 4 → 1 TD.
This is meaningful scoped improvement, not admission or NFL equivalence.

For the new Power O TD, use the built-in benchmark detail command, not a
new one-off test. Comparing baseline `7a2df96` and runtime-identical
candidate documentation pin `6c1e8ae`:

| Evidence | Baseline | Candidate |
| --- | --- | --- |
| NB first contact/broken tackle | 1.783s | same |
| First physical divergence | tick 228 / 1.908s, NB | sub-mm position and velocity change |
| First changed event: LG–NB hit | 2.425s | 2.433s |
| First LCB contact | 4.333s | 4.342s |
| Fourth failed LCB contact | 5.683s | 5.792s |
| NB subsequent failed contact | 5.775s | 5.950s |
| LCB next eligible contact | 5.925s, tackle | absent |
| End | 32.375 yd tackle | 55 yd TD |

The first four LCB tackle draws are identical (0.96885, 0.81779, 0.63734,
0.71415); all fail in both arms. At the baseline's final successful contact,
chance 0.39839 and draw 0.00140, the candidate LCB is still on its legitimate
miss cooldown until 6.03167s (last attempt was later). At 5.925s the LCB is
0.752m away versus baseline 0.715m. At the first post-cooldown sampled tick
6.03333s it is 0.780m away; it does not recover another tackle opportunity.
At 6.4s separation grows to 0.898m while desired velocity remains nearly
straight downfield (10.168, -0.045 m/s), and the runner eventually scores.
The same pulling RG reaches the same LDE at 3.658s in both versions; event
index comparison alone can misleadingly suggest a different assignment.
The first RNG stream divergence is an additional engagement-hazard draw,
not evidence that changing tackle probability caused the touchdown.

Source: `engine/autonomous-run.js` startTackle (around 882–925), support
branch (around 1210–1320), cadence callback (around 1510–1525), and
`engine/autonomous/perception.js` pursuitApproach/refreshPursuitApproach.
The next issue to examine is **post-broken-tackle reacquisition**: the
defender must recover balance, reacquire a delivered estimate and close
relative to the moving runner. Do not shorten miss cooldown, grant contact,
force tackles, inflate ratings or restore the old trajectory to get this
seed's result. Test whether stale heading/motor feedback in the existing
reacquire branch prevents legitimate counterplay; distinguish this from
a rational evasion. The witness identifies a lost opportunity, not proof
that the candidate should have won the tackle or that every late contact
must occur. Keep the complete panel for any subsequent repair, plus
the established broader and full-game gates. No runtime change here.
