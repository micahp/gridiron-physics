# Target choice → navigation through bodies

**Turning point:** 2026-12-11 (owner decision after the mechanism A comparison) · **Recorded:** 2026-12-11 · **Status:** observed (one controlled witness, two earlier witnesses); decision to stop

[All turning points](README.md) · [Previous: Frozen control → configuration comparison](2026-12-11-07-frozen-control-to-configuration.md) · [Related: Defender pursuit → cross-role navigation](2026-12-11-03-pursuit-to-cross-role-obstruction.md)

**Before:** The protection witness sack comes from a free guard who targets a rusher already held by a teammate (finding A). Fix the target rule and the guard picks up the free rusher.

**After:** Target selection, path feasibility, physical engagement and recovery are separate layers. A repair to target choice moved the guard's target but not his body: the path to the free rusher ran through his own center. The same missing layer, a path check for non-carriers, explains the nickelback pinned on WR2 and receivers running through press defenders. It is cross-role, not a guard or nickelback defect.

## What changed our understanding

Four diagnostic arms at `5e73339` on the protection witness (split) and the zone-blitz play. The best one (A1, a refused grip refreshed by contact) cut the guard's time on a held rusher from 2.15 to 1.25 s and had him target the free RDT for 0.9 s. RDT still sacked at 2.66 s in every arm: the guard started 1.2 m away, touching C, and moved at about 2 m/s. Occupancy inferred from teammates' positions (A2) was wrong in 61 of 200 samples, most of all right after a shed. Earlier: the jet sweep nickelback, given fresher views, aimed better and met WR2 instead (case 03); receivers command about 10 m/s into press defenders and move about 3 m/s. Run here; source read at `5e73339`.

## Decision and consequence

A1 is not implemented. All four patches and their evidence are kept. The capability inventory now separates the four layers. No new position-specific optimization cycle, no navigation work, no promotion or repin. Gameplay research stops, and the system blocker register is reassessed before another implementation task is chosen.

## Reusable lesson

When a repair changes what a player wants but not what his body does, check the next layer before tuning the first one again. If the same gap appears in several positions, record it once, as a shared capability, and stop the per-position work.

## Evidence limits

One controlled split witness and one panel play per executor, one seed each. The NB and receiver evidence comes from earlier read-only panels. The four layers are a description of the existing code, not a design. Some contact is normal football; how much is a defect is not measured.

## Sources and related work

- [Whole-play audit, section 9](../WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#9-mechanism-a-free-protectors-steering-into-held-bodies-2026-12-11)
- [Interaction layers](../SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#interaction-layers-2026-12-11) and [SVG](../../diagrams/interaction-layers.svg)
- [Mechanism A patches and evidence](../../evidence/whole-play-2026-12-11/mechanism-a/)
- [Defender pursuit → cross-role navigation](2026-12-11-03-pursuit-to-cross-role-obstruction.md)
- [QB optimization → all-22 priorities](2026-12-11-01-qb-optimization-to-system-priority.md)
