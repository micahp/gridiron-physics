# Legal route target → physical end-line control

**Turning point:** 2026-12-17 · **Recorded:** 2026-12-17 · **Status:** observed defect, targeted repair and owner placement decision

[All turning points](README.md) · [Prior ball-spot decision](2026-12-11-02-ball-spot-metric-to-rule-correctness.md)

![End-line movement and legality](2026-12-17-end-line-control.svg)

**Before:** constrain route destinations and protect the legal event output.

**After:** evaluate the movement that leads to the event. A valid waypoint does not prove the body can stop there.

## Evidence and decision

Saved calls showed both receiver and defender body centres beyond the end line. The existing seek controller requested braking beyond the physical envelope; tactical commands were held between decisions. The targeted repair constrains desired speed using existing traction and athlete limits and refreshes it between decisions. It also constrains initial defensive depth and protects modeled forward-pass acquisition. Exact placement is mandatory in active engine execution, independent of play selection; historical revisions retain their own behavior.

The four measured before/after cases in the diagram come from the isolated repair, not a new full-game test. The paths are explanatory schematics. Preserve independent legal-output validation; do not round away a defect or treat a valid end state as proof of physical realism.

## Reusable lesson

When a destination is legal but execution crosses a boundary, inspect actual velocity, stopping capability, controller cadence, and legal contact eligibility separately. Fix the cause without teleporting bodies or targeting a scoring distribution.

## Evidence limits

Body centres do not implement grounded-feet catch rules, and unassigned coverage and forced-out exceptions remain unresolved. This is not evidence that all 22 players move realistically, or that full-game scoring or forecast skill is calibrated.

## Sources

- [Isolated end-line investigation](../../evidence/2026-12-17-end-line-control.md)
- [Mandatory exact placement integration](../../evidence/2026-12-17-mandatory-exact-placement.md)
- [Movement-first owner correction](https://github.com/micahp/gridiron-physics/commit/54a53c85ad44133afd92fabfce2c2cc6073d5656)
- [Merged witness research](https://github.com/micahp/gridiron-physics/commit/bc92088325bd96ba88936fb0ce90e58582c61cc0)
