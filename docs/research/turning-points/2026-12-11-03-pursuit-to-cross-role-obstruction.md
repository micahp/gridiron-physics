# Defender pursuit → cross-role navigation

**Turning point:** 2026-12-11 · **Recorded retrospectively:** 2026-12-11 · **Status:** historical reasoning record, not new authorization.

[All turning points](README.md) · [Previous: Historical spot error → metric validity](2026-12-11-02-ball-spot-metric-to-rule-correctness.md) · [Next: Role investigations → whole-play defect discovery](2026-12-11-04-role-audits-to-whole-play.md)

**Before:** A nickelback passes a runner without attempting a tackle; stale information appears a plausible cause.

**After:** The worse recovery with fresher information is explained by a changed path meeting another player, not by turn quality alone.

## What changed our understanding

Jet sweep 1800: closest approach 0.853→0.782 m, still outside 0.727 m reach. Fresher arm collides with WR2 at ~3.608 s (5.62→2.95 m/s), then drives into him. A 10-execution read-only panel finds 52 repeated-steering episodes, concentrated in OL/DL, not only DBs.

## Decision and consequence

Do not adopt zero delay, increase reach or tune to tackles. Distinguish intentional block/contest, unengaged obstruction, occupied targets and crowding. Preserve traces and reuse existing mechanisms before designing avoidance.

## Reusable lesson

Follow unintended consequences downstream; an apparent perception problem can expose a shared locomotion/interaction limitation. Don't turn every contact into an avoidance requirement.

## Evidence limits

The panel is small, episode thresholds diagnostic, not NFL frequencies. Visibility at onset is not proof of consumed information. Contact pair shadow verified final state, not all callbacks. No navigation repair adopted. No elapsed effort is inferred from dates or commit counts.

## Sources and related work

- [Role trajectory and counterfactual record](../ROLE-TRAJECTORY-AUDIT-2026-11-30.md)
- [Obstruction evidence and inventory](../SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#obstruction-inventory-2026-12-11-g5)
- [Obstruction commit](https://github.com/micahp/gridiron-physics/commit/38931e9)
