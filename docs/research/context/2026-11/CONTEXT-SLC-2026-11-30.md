# 2026-11-30 — Contact repair, role grading and consolidation

[Week index](../SLC-CONTEXT-2026-11-25-TO-2026-12-01.md)

![Development context for November 30](../diagrams/nov30-context.svg)

## Context and decisions

Film Room inspection exposed pre-snap motion, player overlap and weak open-field tackling. Focused regression gates, world contact projection, direct-snap possession, mesh/pursuit and contact recovery repairs were developed. Contact checkpoint 80f0f545 was compared to earlier split calls. The ordinary 1cb lineage received contact evidence only, resulting in 2e8b5a5c; do not confuse that with the newer contact-repair mechanics. QB observed-read commit ae6c8d40 and full-flight-lead commit 86a4b220 modified the ordinary split pass path. Independent role graders separated player decisions from outcomes, including RB, pursuit, gap responsibility, special teams and ratings. Special-team audit instrumentation was added. These later commits became the rejected candidate, not the active engine.

## Key source commits

- [`899edf62`](https://github.com/micahp/gridiron-physics/commit/899edf62)
- [`0b3b83b0`](https://github.com/micahp/gridiron-physics/commit/0b3b83b0)
- [`d9c3bc5f`](https://github.com/micahp/gridiron-physics/commit/d9c3bc5f)
- [`084296c5`](https://github.com/micahp/gridiron-physics/commit/084296c5)
- [`0548debf`](https://github.com/micahp/gridiron-physics/commit/0548debf)
- [`3ca4b769`](https://github.com/micahp/gridiron-physics/commit/3ca4b769)
- [`80f0f545`](https://github.com/micahp/gridiron-physics/commit/80f0f545)
- [`fdf8a612`](https://github.com/micahp/gridiron-physics/commit/fdf8a612)
- [`2e8b5a5c`](https://github.com/micahp/gridiron-physics/commit/2e8b5a5c)
- [`ae6c8d40`](https://github.com/micahp/gridiron-physics/commit/ae6c8d40)
- [`86a4b220`](https://github.com/micahp/gridiron-physics/commit/86a4b220)
- [`731898b8`](https://github.com/micahp/gridiron-physics/commit/731898b8)
- [`2e4a8aca`](https://github.com/micahp/gridiron-physics/commit/2e4a8aca)
- [`4cf40b43`](https://github.com/micahp/gridiron-physics/commit/4cf40b43)

## Handoff / unresolved

Role-specific positive and negative controls are needed; do not claim full-game validity from 1,000 synthetic plays. Preserve each mechanism checkpoint and historical tests. The QB changes must be revisited in light of December 1 scoring evidence.

*Reconstructed December 1 from Central-time commit author dates, selected relevant branch histories and SLC model threads. This is a scoped research summary, not an exhaustive branch census or independent rerun of historical experiments. Reported thread results are identified as such; current acceptance overrides old recommendations.*
