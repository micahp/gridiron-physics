# 2026-12-21 — Pursuit improvement and a new Power O touchdown

[December index](README.md) · [Legendary Picks handoff](https://github.com/micahp/legendarypicks/blob/dev/docs/archive/context/2026-12/CONTEXT-SLC-2026-12-21.md)

## Matched effects

The [close-approach report](../../DEFENDER-CLOSE-APPROACH-2026-12-21.md) compared baseline [7a2df96](https://github.com/micahp/gridiron-physics/commit/7a2df96) with the momentum-aware candidate documented at [6c1e8ae](https://github.com/micahp/gridiron-physics/commit/6c1e8ae). Across 80 calls per arm, orbit episodes fell from 33 to 22. In the 24 split runs, yards per run fell from 25.40 to 21.44 and touchdowns from four to one. All 40 unified calls and 16 split passes stayed unchanged.

## What remains unresolved

Power O seed 15007 produced a new touchdown despite the aggregate reduction. The first physical divergence occurred at tick 228 after the same initial broken tackle. Keep that witness with the matched controls. [2bd8f1b](https://github.com/micahp/gridiron-physics/commit/2bd8f1b) integrated the permanent benchmark. All 160 repeats matched result, state and random-number state. The scoped panel leaves full-game acceptance open.
