# QB cognition inventory and reference games (2026-12-10)

Engine read: `candidate/engine-changes` at `943a7d4` (expanded engine plus changes 1 to 3).
Read only. Nothing in the engine was changed for this inventory.

## Result

Most QB perception and decision machinery already exists. Only two QB ratings change QB
behaviour: AWR (reaction delay, and through it the read dwell) and THA (throw error).
Everything else is the same for every QB.

## What exists on the new pass path (`engine/autonomous/passing.js`)

| Part | What it does | Rated? |
|---|---|---|
| Field of view | 220 degree cone, 38 yd range (`QB_FIELD_OF_VIEW`) | No |
| Sightlines | Bodies on the line of sight block the view, using blocker height (`observationVisibility`, `perception.js`) | QB eye height fixed at 1.72 m |
| Head turn | 5.5 rad/s toward the current read (`PLAYER_GAZE_TURN_RATE`) | No |
| Gaze target | Best usable option; if none, the next read after a dwell (`updateQbPerception`, `progressionLookSlot`) | Dwell = max(0.1 s, reaction delay), so AWR |
| Reaction delay | 0.08 to 0.34 s before a view is delivered (`ratedReactionDelay`, reference 0.18 s) | Yes, AWR |
| Memory | Projects a view forward up to 0.35 s; confidence decays over 0.7 s (`ObservationMemory`) | No |
| Decision rate | About every 0.1 s in detailed mode (`ratedDecisionInterval`) | AWR in name, scaled to 0.1 s |
| Route knowledge | Aims the head at the first route point before the first view | No |
| Receiver prediction | Straight line at the seen velocity for the full flight time | No |
| Open-receiver score | Separation, throwing lane, pressure, distance, view uncertainty (`readOptions`) | Fixed weights |
| Throw threshold | Utility above 0.62, or above 0.34 with no near pressure | No |
| Read order | Tie-breaker only, not a timer | No |
| Pressure | Seen rusher within 2.4 yd, or contact (`perceivedPressure`, `qb-pocket.js`) | No |
| Pocket | Step up, slide, escape, throwaway (`pocketLandmark`, `escapeLandmark`) | No |
| Accuracy | Error grows with distance and pressure, shrinks with THA (`preparePassLaunch`) | Yes, THA |
| Throw motion | Windup, extension, release; contact can cancel it (`qb-action.js`, `qbPhysicalAction` flag) | No |

The old (split) pass path still uses fixed timers: a 0.75 s drop, 0.35 s per read, a 0.35 s
wait after a play-action fake and a 1.35 s hold.

## Earlier evidence in this repo

[QB-PROGRESSION-PLAY-ACTION-2026-11-28](QB-PROGRESSION-PLAY-ACTION-2026-11-28.md): with an
ordinal read timer, 32 play-action cases threw 0 passes, and the 1,536-arm factorial threw to
WR2 every time. A fixed timer kept an open receiver from being thrown to. Any new delay must
come from perception, cognition or physical action, not from a timer.

## Reference games

Public sources describe mechanisms, not coefficients. EA does not publish difficulty
multipliers.

| Game | Levels | Relevant QB mechanism |
|---|---|---|
| Madden 06 to 08 | Rookie, Pro, All-Pro, All-Madden | QB vision cone; width set by AWR; throws outside the cone lose accuracy |
| Madden 22, 23 | Same | Sliders: QB Accuracy 0 to 100 (default 50), Pass Coverage, Pass Defense Reaction Time |
| Madden 23 | Same | AWR to affect CPU QB reads and pocket panic more (secondhand report of gridiron notes) |
| Madden 24 | Same | Faster progressions; low throws into tight windows on quick concepts |
| Madden 26 | Same | Reads use a model trained on receiver openness; high AWR reaches read 3 or 4, low AWR locks on read 1 or 2 |
| College Football 25, 26 | Freshman to Heisman | Slower decisions for inexperienced QBs, faster progression for elite QBs, blitz recognition, sightlines blocked by QB height |

Higher difficulty appears to add hidden CPU rating boosts and change slider defaults. The QB's
thinking itself is tied to ratings (AWR), not to the level.

Sources:
[EA Madden 22 CPU skill](https://ea.com/able/resources/madden/madden-22/pc/cpu-skill),
[EA Madden 23 game options](https://www.ea.com/able/resources/madden/madden-nfl-23/pc/game-options),
[EA forum, Madden 24 gridiron notes](https://forums.ea.com/discussions/madden-nfl-24-general-discussion-en/madden-nfl-24---gridiron-notes/8813120),
[EA forum, Madden 26 sliders](https://forums.ea.com/discussions/madden-nfl-26-general-discussion-en/madden-sliders-explained/12715252),
[Operation Sports, Madden 23 AWR](https://forums.operationsports.com/forums/forum/football/madden-nfl-football/925010-the-weirdest-rating-of-madden-23),
[2kolf, Madden 26 QB DNA](https://2kolf.com/quarterback-dna-madden-26-redefines-the-most-iconic-position-in-sports/),
[Operation Sports, vision cone](https://www.operationsports.com/evaluating-the-madden-vision-cone-20-years-later),
[Game Informer, vision cone](https://gameinformer.com/b/features/archive/2017/03/06/the-sports-desk-in-defense-of-the-madden-qb-vision-cone),
[Dot Esports, CFB 25 levels](https://dotesports.com/college-football/news/all-college-football-25-difficulty-levels-explained).

## Gaps against the reference games

1. Route knowledge is not used for the throw (tested in
   [QB-AIM-EXPERIMENTS-2026-12-10](QB-AIM-EXPERIMENTS-2026-12-10.md)).
2. AWR changes only timing. It does not change read depth, route anticipation or pressure
   recognition.
3. Thresholds, memory, field of view and pressure distance are the same for every QB.
4. No style tendencies (aggressive throws, scrambling, target fixation).
5. QB height does not change his sightlines.
6. Memory under-states how wrong an old view is. A view is moved forward for at most 0.35 s
   and its stated uncertainty grows at 1.1 m/s, so on the old path the QB throws to a
   receiver last seen at the snap, 0.75 s earlier, rated more open than receivers in view
   (measured in [QB-AIM-EXPERIMENTS-2026-12-10](QB-AIM-EXPERIMENTS-2026-12-10.md), section 6).
   Section 9 there measures the calibration by view age and tests a kinematic bound on the
   QB's memory only.
7. On the old path the QB evaluates options only after a fixed gate (about 0.9 s) and throws
   on the first decision tick after it. That tick depends on the AWR decision interval, so
   AWR 95 can release later than AWR 70 (0.983 s against 0.908 s). See section 7 of
   [QB-AIM-EXPERIMENTS-2026-12-10](QB-AIM-EXPERIMENTS-2026-12-10.md).
8. AWR does not change how many receivers the QB looks at (about 1.8 at AWR 40, 70 and 95).
   Looking is not reading: the QB scores every receiver he has a view of at once, and the
   gaze on the old path is a timer (section 11 of the experiments).

## Direction agreed on 2026-12-10

- Differentiate QBs through continuous ratings and tendencies, not universal rules and not
  separate controllers per level.
- Keep difficulty (a game setting) separate from QB ability (ratings).
- No mandatory look-at-target delay, no universal receiver fixation, no universal off-route
  cutoff. Target fixation, if added, is a tendency.
- Keep the ordinary engine as the frozen control. Test each mechanism alone on matched plays
  and seeds.
- Reference-game experiments (proposed, not run): Madden 64 across its three levels, then
  Madden 06/07 and NFL 2K5, holding the QB fixed while changing the level and then changing
  AWR while holding the level fixed.
