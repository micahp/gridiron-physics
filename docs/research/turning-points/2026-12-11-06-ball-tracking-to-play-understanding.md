# Ball tracking → play understanding

**Turning point:** 2026-12-11 (owner reframing, then measured) · **Recorded:** 2026-12-11 · **Status:** observed (one play, one seed); repair is a proposal

[All turning points](README.md) · [Previous: Support-role bug → possession transition](2026-12-11-05-support-role-to-possession-transition.md)

**Before:** Line players fail after the catch because they never see the ball; the fix is better sight or a way to tell them.

**After:** The recognizer stores one state per player, and that state is the current ball track. When the track fails, what the player already saw about the play (a release, a possession change) is lost too. Play understanding must be kept separately from ball tracking, and may outlive it.

## What changed our understanding

The owner asked to separate the two. The whole-play trace at `90b1619` showed: a seen flight is never kept; a confirmed carrier is kept 0.5 s; `unknown`, `flight` and `candidate` all map to the pre-throw assignment. WLB reverts to zone 5 times while WR3's body is in view, because a hidden ball breaks the same-instant ball and body match. A diagnostic arm that keeps observed transitions cut WLB reversals from 5 to 1 and SS from 3 to 1, with the same play result. A head-turn arm helped only players who had seen a transition. Five line players got no visual cue at all. Independently run here.

## Decision and consequence

Recorded, not adopted. The proposal order is: two layers in the recognizer, a role for "released, carrier unknown", active gaze toward the current best estimate, and only then inference or teammate communication for players who saw nothing. No broadcast, timer or perfect possession knowledge. The own-lane protection anchor stays unevaluated: no existing witness has a long pass set.

## Reusable lesson

Do not let a sensor's current state stand for what the agent knows. Losing a track should lower confidence in position and identity, not erase an event the agent already observed.

## Evidence limits

One play, one seed. The arms change controller inputs. Episode counts moved both ways and are not acceptance. The head-turn upper bound assumes the player knows where to look.

## Sources and related work

- [Whole-play audit, section 7](../WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#7-play-understanding-versus-ball-tracking-zone-blitz-seed-7-2026-12-11)
- [Whole-play SVG](../../diagrams/whole-play-slant-flat-zone-blitz-7.svg)
- [Local cognition, 2026-11-28](2026-11-28-delayed-coordinates-to-local-cognition.md)
