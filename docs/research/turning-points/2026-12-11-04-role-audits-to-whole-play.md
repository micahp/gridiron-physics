# Role investigations → whole-play defect discovery

**Turning point:** 2026-12-11 · **Recorded retrospectively:** 2026-12-11 · **Status:** historical reasoning record, not new authorization.

[All turning points](README.md) · [Previous: Defender pursuit → cross-role navigation](2026-12-11-03-pursuit-to-cross-role-obstruction.md) · [Next: Support-role bug → possession transition](2026-12-11-05-support-role-to-possession-transition.md)

**Before:** Investigate QB, then defenders, then receivers with position-specific questions and graders; aggregate obstruction counts suggest unified is better.

**After:** Capture a whole play once and evaluate individuals, interactions and engine integrity together, then investigate causal anomalies.

## What changed our understanding

Four matched scenarios show 25 split vs 16 unified repeated-steering episodes; zone blitz worsens 5→10. Phase traces show onset before catch 5→1, after catch 0→9; two split episodes span the catch. Unified support/shed and continued protection/rush behavior affect linemen after acquisition; the inside-zone comparison has play-length and controller-rule confounds.

## Decision and consequence

Use the whole-play design at 7239ba8, start with zone blitz seed 7 post-catch, pay special attention to line engagement, local recognition, role retention and arbitration. Investigate engaged movement and occupied-target rules afterward only as justified. Retain existing native trace/graders; no global avoidance or new generic grading framework.

## Reusable lesson

A structural change can solve one interaction and introduce another. Analyze by phase and first divergence, not by one total or one position. More tests are not automatically more intelligence.

## Evidence limits

No causal ablation or new gameplay fix is established. The observed episode counts are screening evidence; the unified skip reads physics engagement state, which is an information-boundary question. Full-game gates remain. No elapsed effort is inferred from dates or commit counts.

## Sources and related work

- [Whole-play design](../WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md)
- [Phase-aware evidence](../SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#matched-executors-and-two-contrasting-witnesses-owner-follow-up-2026-12-11)
- [Controller evidence](https://github.com/micahp/gridiron-physics/commit/fd7a869)
