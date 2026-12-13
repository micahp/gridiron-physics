# Support-role bug → possession transition

**Turning point:** 2026-12-11 · **Recorded:** 2026-12-11 · **Status:** observed (one play, one seed); repair proposals are hypotheses

[All turning points](README.md) · [Previous: Role audits → whole-play defect discovery](2026-12-11-04-role-audits-to-whole-play.md) · [Next: Ball tracking → play understanding](2026-12-11-06-ball-tracking-to-play-understanding.md)

**Before:** The unified zone-blitz regression (0 to 9 episodes after the catch) comes from the local possession support roles ("maintain local block", "support recognized teammate", "shed opposing block").

**After:** Only 1 of the 9 comes from the support role. 7 of 11 line players never confirm the catch, so pre-throw pass-set and pass-rush rules keep running for 2.3 s. Two different rules inside them make the episodes: an engaged anchor toward one shared pocket point (engaged crowding), and target choice that ignores held bodies (free player into a held body).

## What changed our understanding

A whole-play native trace at `7239ba8`, all 22 players, read by logged role dispatch rather than by intent label. Three intent labels were stale: the label stayed after the rule changed. A ball-visibility probe showed OL sight lines blocked by teammates and DL facing away. A diagnostic arm that anchors each engaged blocker in its own lane removed the three OL-into-C episodes with the same play result. Independently run here; not reproduced by another agent.

## Decision and consequence

Recorded, not adopted. The first repair candidate moves from the support controller to the possession transition for line players (which legitimate cue tells a lineman the ball is gone is an owner decision), then the shared pass-set anchor, then occupancy from delivered views. No universal avoidance. Disabling the support role would not have fixed 8 of 9 episodes.

## Reusable lesson

An intent label is a claim about the controller, not the controller. Read the dispatched rule and its reasons before naming a cause. When a regression appears "after an event", first check whether the players know the event happened.

## Evidence limits

One play, one seed. The lane-anchor arm is a diagnostic, not a protection-quality check. The pre-catch divergence between executors (first physics tick) is not attributed. Existing graders flagged none of these behaviors.

## Sources and related work

- [Whole-play audit, section 6](../WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#6-first-application-slant-flat-vs-zone-blitz-seed-7-results-2026-12-11)
- [Whole-play SVG](../../diagrams/whole-play-slant-flat-zone-blitz-7.svg)
- [Earlier support-role reading, with correction](../SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#matched-executors-and-two-contrasting-witnesses-owner-follow-up-2026-12-11)
- Commit `c234b15`
