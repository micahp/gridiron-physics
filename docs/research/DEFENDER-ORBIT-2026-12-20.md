# Defender pursuit orbit: matched physical witnesses (2026-12-20)

## Question and boundary

Can a defender repeatedly pass around a possessed football without reaching contact,
and does this happen on both runs and completed passes? Distinguish inability to
reach, contact arbitration, tackle resolution, and gap-fit opportunity. No target
score, yardage, tackle rate, or game-winner probability is used to alter mechanics.

Compared pinned dev `dcc4112c7363251fd9f1c338c33ed1e3c4f780a6` with the
observed-gap-fit research candidate `9817c3c031b56fc391400e0b86b567583c47d792`.
Eight seeds 15000–15007, alternating left/right, both assigned executors,
shotgun pass (Cover 3/Cover 1 alternating in pairs), under-center run (Cover 3),
sample fixture rosters (NE offense/CHI defense), exact legal placement,
shared-snapshot ratings. These are matched single-play experiments, not actual
IND–TEN game traces. No Week 15 prediction rerun.

## Method and results

Instrument post-integration World.step, before the executor's subsequent arm-reach
scan, recording actual/desired defender motion, actual carrier motion, separation,
engagement, cooldown, and tackle events. Skip quarterback possession, active
wraps, dead balls, down players. Diagnostic episode: same defender/carrier,
consecutive samples no more than .02 s apart, within 2 m, unengaged, not stumbling
or on miss cooldown, duration > .4 s and absolute net unwrapped relative bearing
change > 90 degrees. This is angular-motion evidence, not a classification of
all failed pursuits; a cutback, legal evasive move or closing tackle can also
qualify. The thresholds never feed the sim.

| Concept | Dev episodes | Candidate episodes | Dev mean gain (yd) | Candidate mean gain (yd) |
| --- | ---: | ---: | ---: | ---: |
| Four verticals | 5 | 5 | 16.95 | 16.95 |
| Slant flat | 0 | 0 | 3.94 | 3.94 |
| HB pitch | 12 | 2 | 33.84 | 38.37 |
| Inside zone | 13 | 6 | 20.59 | 32.71 |
| Power O | 3 | 18 | 12.97 | 26.22 |
| Total episodes | 33 | 31 | | |

All 160 snaps completed. For the sampled eligible states within the physical
arm-reach sum of radii + .12 m, 136/136 dev and 131/131 candidate ticks had a
matching tackle_contact event for the same pair within .02 s. These are
defender-ticks, not independent tackle attempts. This does not validate every
contact or tackle-resolution path: active wraps, QB possession, fumble/returns
and other concepts/rosters were not comprehensively examined. A defender moving
near the runner need not actually enter physical reach.

## Specific witnesses

* Dev split HB pitch, seed 15006, FS: 4.233–5.925 s, 1.692 s inside 2 m,
  net 102 degrees rotation; min separation .724 m (reach .729 m). At 4.733 s,
  gap 1.673 m, actual relative radial closing speed -2.09 m/s (separating),
  desired relative radial closing speed +3.78 m/s. Intent 'close and attempt
  tackle'. Eventually reaches contact; result 34.659 yd.
* Both versions unified four verticals, seed 15002, NB: 6.092–7.517 s,
  1.425 s, 95 degrees, min separation .770 m vs reach .725 m. Never within
  reach during this episode; touchdown 55 yd. Body samples advance from 6.0
  to 7.1 s between decisions at 6.18 and 7.32 s. Not evidence of stale
  observation or tackle arbitration failing.
* Candidate unified Power O, seed 15002, REDGE: 3.058–5.867 s, 2.808 s,
  150 degrees, minimum .763 m vs reach .772 m. At 3.558 s, gap 1.588 m,
  actual relative closing speed -2.06 m/s, desired +3.56 m/s. Eventually
  reaches contact; 24.662 yd. The possession timestamp remains 2.60 s but
  the body observation advances 3.2, 3.5, 3.9, 4.3, 4.6, 5.0, 5.3 s
  during the episode. The recognizer retains identity, not stale geometry.
  The local fallback latch was not invoked in this interval.

Relative closing speed is the difference of defender/runner velocity projected
onto the unit vector pointing from defender to runner; it is not the defender's
absolute speed. A positive desired closing speed with negative actual closing
speed is direct evidence of the command/motion mismatch, not proof of which
particular steering parameter is at fault.

## Trace the mechanisms

* `engine/autonomous/perception.js:327–339`: intercept solves a constant-speed
  point-reach equation using defender max speed; no current defender velocity,
  deceleration, lateral acceleration, or delay on the next change of command.
  PUR changes the aim point, not physical acceleration.
* `engine/autonomous/passing.js:401–407` and
  `engine/autonomous-run.js:406–412`: seek computes target direction and
  speed using assumed stopping deceleration. Unified pursuit uses 20 m/s²
  at passing.js:2769; split pass at 2017 uses 20 too; split run's close-tackle
  support at autonomous-run.js:1308–1315 instead commands .99 vmax directly.
* `engine/world.js:128–195`: actual desired-velocity response, propulsive,
  longitudinal brake, lateral acceleration and traction limits are enforced
  independently, with finite heading rate. A physically unreachable direction
  change won't instantly occur despite the AI's requested velocity.
* `engine/autonomous/passing.js:2667–2703` contains retained-carrier fallback
  and search policy; `engine/autonomous/possession-recognition.js:165–183`
  separates possession-event time from continuing body tracking. Do not infer
  stale geometry from possession time. The fallback could still merit a
  separate test, but was not observed as the cause in the Power O witness.
* Final physical arm-reach scans: passing.js:3265–3273 and
  autonomous-run.js:1653–1662. These are reached in both assigned executors.
  Contact evidence is emitted by startTackle (passing.js:1843,
  autonomous-run.js:896).

## Falsification: remove intercept lead (not a fix)

In-memory module override replaces the future lead with the current delivered
estimate (does not alter perception, physics, tackle reach or RNG).
Repeat all 80 candidate snaps.

| Concept | Candidate episodes | Direct episodes | Candidate mean gain | Direct mean gain | Candidate / direct plays with contact |
| --- | ---: | ---: | ---: | ---: | ---: |
| Four verticals | 5 | 1 | 16.95 | 31.28 | 11 / 3 |
| Slant flat | 0 | 0 | 3.94 | 3.99 | 7 / 6 |
| HB pitch | 2 | 0 | 38.37 | 55.00 | 14 / 2 |
| Inside zone | 6 | 4 | 32.71 | 50.26 | 16 / 6 |
| Power O | 18 | 15 | 26.22 | 39.06 | 16 / 6 |

Orbit episodes decrease 31 to 20 while eligible near-contact ticks decrease
131 to 34, and touchdowns increase 8 to 51. All 16 pitch plays score.
REDGE witness changes from tackle at 24.662 yd to 55-yd touchdown.
Reject the intervention: fewer episodes can mean defenders never get close.
This identifies a need for interception, not evidence that every existing
intercept is physically realizable. No engine changes from this experiment.

## Next controlled experiment

Separate tactical interception (where he intends to meet the runner) from the
short-range maneuver (how he gets his body into legal contact). Compare the
constant-speed point intercept with a motion-aware intercept using the athlete's
current velocity, rated lateral acceleration, braking and known traction limits,
and delivered observations only. Test stationary, straight, lateral, and cutting
targets with matched physical speeds and approach angles, then reproduce these
three play witnesses and blocking/leverage controls. Require meaningful contact
opportunities without cheating (no position jumps, radius growth, unobserved
carrier state, prescribed yardage, or global tackle adjustments), preservation of
valid evasive plays, and no new regressions on held-out concepts/seeds. Compare
radial closing speed, attainable turn radius, commanded vs actual acceleration,
time to contact and successful vs missed tackles; scores remain consequences.
Only after a physical mechanism is validated should full games be re-run.

## Reproduce

Run Node 24 and Python 3. Copy these two diagnostic scripts into a checkout of
the exact pinned dev for the baseline; candidate script is committed on the
research branch. Run from repository root:
```sh
for concept in four_verticals slant_flat pitch inside_zone power_o; do
  node scripts/trace-defender-orbit.mjs 15000 8 "$concept" both baseline > "baseline-$concept.jsonl"
  # Run direct only on the candidate checkout.
  node scripts/trace-defender-orbit.mjs 15000 8 "$concept" both direct > "direct-$concept.jsonl"
done
python scripts/summarize-defender-orbit.py baseline-*.jsonl direct-*.jsonl
```
Tracing vs untraced candidate Power O unified seed 15002 produced identical
result and captured event sequence; in-memory direct probe reproduced the prior
source-copy intervention's 55-yd touchdown. Added explicit body timestamp audit
for the two unified witnesses after the main panels. This is a diagnostic, not
a new runtime test suite or a validated fix. Production dev/main unchanged.
