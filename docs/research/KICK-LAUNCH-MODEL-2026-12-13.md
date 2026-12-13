# Field-goal launch model (2026-12-13)

Status: built on feat/playable-full-game. Approved by Micah on 2026-12-13 ("the proposal is good. build that part").
Code: `FG_LAUNCH`, `fieldGoalLaunch` and `fieldGoalHeightAtPosts` in engine/autonomous/special-teams.js. Checks: test/autonomous-field-goal-launch.mjs.
The engine's drag (AERO.tumble) was left alone on purpose; it is shared with kickoffs and punts.

## What's wrong today
`simulateAutonomousFieldGoal` (engine/autonomous/special-teams.js) picks a height at the posts, 3.75 m plus random error (about 0.65 m on an extra point), and solves the flight backwards to hit it. A kick is good only from 3.16 m up, so about 1 kick in 5 is aimed under the bar, even from 33 yards. Across the gate B games, 124 extra points crossed under the bar, as low as 1.6 m, and kick power ran out on none of them. Kick power only caps launch speed at 16 + 0.15 x KPW m/s, so the strongest kicker (KPW 99) launches at 69 mph, the NFL average.

## Real-world baseline (ball flight)
- NFL field goals, TrackMan: ball speed 70.3 mph average, 82.5 mph max; apex 43.6 ft; height at the line of scrimmage 11.9 ft; end-over-end spin 616 rpm; "good from" 57 yd average (4th Down U averages page).
- NFL kicks on NBC broadcasts, 2018-2022: ball speed 64-78 mph (average 69.1); apex 29-50 ft (average 41); launch angle 26-40 degrees (average 33), estimated from speed and apex because the broadcast never showed it (Matan K., "Ball-Tracking Data and the Anatomy of a Field Goal").
- Camp kickers, TrackMan leaderboard: launch angles of about 26-31 degrees typical, 34.6 the highest average (Kohl's).
- Spread from kick to kick: no published human placekick numbers found. A kicking machine repeats within about 1 degree and 0.6 m/s (Pfeifer et al. 2018, Sports Engineering). Human soccer punts vary 2.5-4 degrees (not used as a baseline, only a sanity check).

## Madden 2001-2006 (second reference)
- Three presses: start the meter, stop on the upswing for power, stop on the downswing for accuracy. Over-kicking adds power, but the meter speeds up on the way down, so accuracy suffers (Madden 2004 manual; Madden 06 controls).
- The stick changes the kick's direction and its height (trajectory) before the kick.
- Kick Power sets distance and Kick Accuracy sets placement (Madden 2003 ratings guide). Players said power mattered far more than accuracy.

## What our engine's own ball physics does with real launches
The engine flies a kicked ball with gravity and drag only (AERO.tumble), with no lift. At the NFL average 70.3 mph:

| launch angle | apex | height at line | good from |
|---|---|---|---|
| 28 deg | 28 ft | 12.0 ft | 48.5 yd |
| 33 deg | 36 ft | 14.4 ft | 52 yd |
| 38 deg | 45 ft | 17.0 ft | 54 yd |

No single angle matches all three TrackMan averages: the real 11.9 ft at the line points to about 28 degrees, but the real 43.6 ft apex points to about 38. Real kicks climb higher and carry farther than drag alone allows, likely from lift off the spin, which the engine doesn't model. Changing that drag is a separate call, because kickoffs and punts share it.

## Model as built
1. **Launch speed from Kick Power:** 55 mph at KPW 25 up to 82.5 mph (NFL max) at KPW 99, straight line. KPW 70 gives 71.7 mph, about the NFL average. This replaces the power cap.
2. **Launch angle:** 35 degrees on average (between the two real readings above), with kick-to-kick error from Kick Accuracy: 1.5 degrees at KAC 99 up to 5 degrees at KAC 30.
3. **Speed error:** 0.6 m/s per kick (machine-level repeatability; no human figure found).
4. **Direction error:** keep today's left-right spread, which already scales with distance and Kick Accuracy.
5. **Height at the posts:** comes out of the flight. Nothing aims it.
6. **The meter keeps mapping to these ratings** as it does now (power press to KPW, accuracy press to KAC). The three-press meter stays on hold for your yes.

Note: in play.html the kicker's ratings come only from the meter today, not from a roster kicker, so the CPU always kicks with KPW 92-99.

## Flight paths with the proposal (engine physics)
Height at the posts at the average angle, the same kick 2 error-widths low, and the share of 4,000 kicks that go under the bar or land short (shown as an outcome, not a target):

```

KPW 50: 64.3 mph, good from 47 yd at 35°
  KAC 85 (angle σ 2.2°): 20yd: 32ft (low-2σ 26ft) under/short 0% | 33yd: 33ft (low-2σ 27ft) under/short 0% | 45yd: 17ft (low-2σ 11ft) under/short 8% | 55yd: short (low-2σ short) under/short 100% | 60yd: short (low-2σ short) under/short 100%
  KAC 70 (angle σ 3.0°): 20yd: 32ft (low-2σ 25ft) under/short 0% | 33yd: 33ft (low-2σ 24ft) under/short 0% | 45yd: 17ft (low-2σ 8ft) under/short 12% | 55yd: short (low-2σ short) under/short 100% | 60yd: short (low-2σ short) under/short 100%

KPW 70: 71.7 mph, good from 54.5 yd at 35°
  KAC 85 (angle σ 2.2°): 20yd: 34ft (low-2σ 29ft) under/short 0% | 33yd: 41ft (low-2σ 33ft) under/short 0% | 45yd: 32ft (low-2σ 24ft) under/short 0% | 55yd: 10ft (low-2σ 4ft) under/short 60% | 60yd: short (low-2σ short) under/short 100%
  KAC 70 (angle σ 3.0°): 20yd: 34ft (low-2σ 27ft) under/short 0% | 33yd: 41ft (low-2σ 31ft) under/short 0% | 45yd: 32ft (low-2σ 22ft) under/short 0% | 55yd: 10ft (low-2σ 1ft) under/short 60% | 60yd: short (low-2σ short) under/short 100%

KPW 85: 77.3 mph, good from 59.5 yd at 35°
  KAC 85 (angle σ 2.2°): 20yd: 35ft (low-2σ 30ft) under/short 0% | 33yd: 45ft (low-2σ 37ft) under/short 0% | 45yd: 41ft (low-2σ 32ft) under/short 0% | 55yd: 24ft (low-2σ 17ft) under/short 0% | 60yd: 10ft (low-2σ 4ft) under/short 53%
  KAC 70 (angle σ 3.0°): 20yd: 35ft (low-2σ 28ft) under/short 0% | 33yd: 45ft (low-2σ 34ft) under/short 0% | 45yd: 41ft (low-2σ 29ft) under/short 0% | 55yd: 24ft (low-2σ 14ft) under/short 1% | 60yd: 10ft (low-2σ 1ft) under/short 55%

KPW 99: 82.5 mph, good from 64.5 yd at 35°
  KAC 85 (angle σ 2.2°): 20yd: 36ft (low-2σ 31ft) under/short 0% | 33yd: 48ft (low-2σ 40ft) under/short 0% | 45yd: 47ft (low-2σ 38ft) under/short 0% | 55yd: 35ft (low-2σ 27ft) under/short 0% | 60yd: 24ft (low-2σ 16ft) under/short 0%
  KAC 70 (angle σ 3.0°): 20yd: 36ft (low-2σ 29ft) under/short 0% | 33yd: 48ft (low-2σ 37ft) under/short 0% | 45yd: 47ft (low-2σ 35ft) under/short 0% | 55yd: 35ft (low-2σ 23ft) under/short 0% | 60yd: 24ft (low-2σ 13ft) under/short 1%

bar 10 ft = 3.05 m; good needs 3.16 m (ball radius)
```

Power decides range. Below about 45 yards nothing goes under the bar unless the kick is blocked, so misses there come from left-right error. Near a kicker's range, accuracy starts to matter for height too.

## How it would be checked (not by make rate)
1. Height at the posts matches the integrated flight for a set speed and angle.
2. The same launch crosses lower as distance grows.
3. Short full-power kicks never go under the bar unless deflected.
4. A kick lands short only when its speed can't reach.
5. Higher KPW gives more range; higher KAC gives tighter spread.
6. Kickoffs and punts with no input come out identical (same hash as today).
7. Make rates reported as an outcome only.

## Sources
- https://4thdownu.com/kicking-punting-averages
- https://medium.com/@matan_k/ball-tracking-data-and-the-anatomy-of-a-field-goal-0c646073fbe8
- https://www.kohlskicking.com/about/trackman-leaderboard
- https://digitalcommons.unl.edu/cgi/viewcontent.cgi?article=1562&context=mechengfacpub
- https://www.inquirer.com/philly/health/science/the-physics-of-a-61-yard-field-goal-20170925.html
- https://www.video-games-museum.com/en/manual/Playstation%202/50769_us-Madden-NFL-2004.pdf
- https://StrategyWiki.org/wiki/Madden_NFL_06/Controls
- https://www.cheatcodes.com/guide/rating-categories-explained-madden-nfl-2003-ps2-31403/
