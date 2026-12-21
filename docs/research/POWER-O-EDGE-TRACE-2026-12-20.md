# Power O edge trace | d278bf46

The observed-gap candidate lets the blocker clearance calculation in
engine/autonomous/scrimmage-mechanics.js lines 195–199 request retreat.
Even an unengaged DL gets a target farther downfield as blockers climb.
The unified decision at engine/autonomous/passing.js lines 2748–2756 keeps
using that fit after recognition when the projected runner is outside
the observed gap and behind its moving front. Split uses the same fit in
engine/autonomous-run.js lines 1157–1177.

In unified left Power O seed 13001 the free left edge was +2.63 yd at
1.783 s, the actual carrier was -1.51 yd and the fit requested +3.09 yd
from LT and TE observations. Positive is toward the defense. There was no
guard engagement with this edge before the runner crossed. The safety
made first contact at +26.77 yd. Constraining only this defender's
blocker-derived longitudinal target to his own depth when it requested
retreat moved first contact to +0.02 yd by that edge. The gain went from
31.054 to 1.70 yd. The same intervention still allowed 27.62 yd in split.
This isolates one causal contribution. Runner positions in the trace are
post hoc measurements and never supplied to the controller.

## Counterexamples and controls

Mean first-contact depth in yards. Eight plays per cell, singleback 11,
under center, cover 3, synthetic personnel. Repeated paths occur across seeds.

| Call and seeds | Split baseline | Split line | Unified baseline | Unified line |
|---|---:|---:|---:|---:|
| Power alternating 13000–7 | 14.83 | 9.71 | 22.64 | 6.10 |
| Power left 14000–7 | 24.97 | 19.03 | 26.38 | 0.24 |
| Power right 14000–7 | 4.74 | 0.11 | 23.51 | 20.52 |
| Inside zone alternating 13000–7 | 18.58 | 20.60 | 8.79 | 12.58 |

Masking only the puller's delivered gap-boundary observations left split
Power O contact at 15.26 and unified at 15.85 yards on 13000–7. Physical
blocking and other observations remained active. This does not test all
pull recognition. Restricting the line experiment to free DL produced
13.53 and 10.54 yards respectively. The global intervention fails the
inside-zone control. Keep it diagnostic. Investigate why moving boundaries
continue to own the fit when a blocker has passed the defender, including
engaged contact and left/right assignment differences. No production
changes, matchup causality or full-game evidence.

## Reproduction

Use Node 24.24.0 from this branch. Each arm runs in an isolated process.
The hook asserts the expected candidate source before changing it in memory.
Edge affects only chi-ledge, line affects all DL and free excludes engaged DL.
Mask hides only the pulling guard from the defensive-gap-boundary channel.

```sh
for arm in baseline edge mask line free; do
  node scripts/trace-power-gap.mjs "$arm" 13000 8
done
for arm in baseline line; do
  for side in left right; do
    node scripts/trace-power-gap.mjs "$arm" 14000 8 "$side"
  done
  node scripts/trace-power-gap.mjs "$arm" 13000 8 alternating inside_zone
done
```

Trace columns are elapsed seconds, decision, defender and RB coordinates,
target, boundary IDs, engaged opponent, pursuit flag and velocity in m/s.
Coordinates are yards relative to the snap. The trace covers the play-side
edge through 2.2 seconds. Block engagements are listed through 2.3 seconds.
