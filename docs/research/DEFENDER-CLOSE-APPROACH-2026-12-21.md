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
