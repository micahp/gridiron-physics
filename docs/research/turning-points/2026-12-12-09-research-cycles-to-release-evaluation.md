# Research cycles → bounded release evaluation

**Turning point:** 2026-12-12 (owner decision) · **Recorded:** 2026-12-12 · **Status:** decision, then measured

[All turning points](README.md) · [Previous: Target choice → navigation through bodies](2026-12-11-08-target-choice-to-navigation.md) · [Related: QB optimization → all-22 priorities](2026-12-11-01-qb-optimization-to-system-priority.md)

**Before:** Each witness exposed the next open question in player intelligence or physics, and the next cycle studied it. Release readiness was implied by the engine gates.

**After:** The objective is to ship the mobile game. One bounded evaluation of every exposed play decides what ships, what must be fixed first and what waits. The release blockers turned out to be in the viewer, not in the engine questions the research was pursuing.

## What changed our understanding

The owner stopped open-ended research and asked for a release recommendation. The evaluation ran every viewer-exposed cell (504 cells, 16 concepts) on four seeds on the candidate, dev and ordinary engines, plus real and extreme ratings. Dev and candidate completed and reconciled all 2,016 runs. The issues a player would meet first were viewer issues: Snap freezes the page for 3 to 5 s, the fixed default seed makes most pass calls end the same way (240 of 320 incomplete, 0 interceptions), the phone layout overlaps, and the ball snaps into the catcher's hands. One play, pitch, is unreliable enough to remove. Independently run here.

## Decision and consequence

Recommend shipping the viewer with the dev engine and 15 of 16 plays, after viewer-only fixes. The candidate stays on its branch. Navigation, A1, game balance and the blocker register wait until after release. No engine change, mechanism or repin is part of the release list.

## Reusable lesson

Before another research cycle, ask what a user of the product would meet first. Measure the exposed surface end to end once; removing a play or choosing a simpler configuration can be the whole fix.

## Evidence limits

Four seeds per cell, seeds dominate outcomes, no real phone, one real-roster pairing. The movement audit checks engine limits, not how a play looks.

## Sources and related work

- [Mobile release evaluation](../MOBILE-RELEASE-EVALUATION-2026-12-12.md) and [SVG](../../diagrams/mobile-release-evaluation.svg)
- [Evidence](../../evidence/mobile-release-2026-12-12/)
- [Target choice → navigation through bodies](2026-12-11-08-target-choice-to-navigation.md)
