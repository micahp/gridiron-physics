# 2026-11-29 — Regression isolation, gameplay target and pursuit controls

[Week index](../SLC-CONTEXT-2026-11-25-TO-2026-12-01.md)

![Development context for November 29](../diagrams/nov29-context.svg)

## Context and decisions

The engine investigated headless cross-revision regression census and passing readiness alternatives, including physical QB action. Timed research baseline was restored in 88a635dd; pursuit observations, intercept geometry and landmark state were examined independently. Owner set gameplay-first Madden 64 interactions and pace compensation as the target, not NFL trajectory imitation. Outcome-neutral evaluator removed forced positive-yardage gates. The exact placement checkpoint 0fb22006 and later contact repair remained candidates rather than approved full-game engines.

## Key source commits

- [`08f25306`](https://github.com/micahp/gridiron-physics/commit/08f25306)
- [`dd99949e`](https://github.com/micahp/gridiron-physics/commit/dd99949e)
- [`6a44ee7d`](https://github.com/micahp/gridiron-physics/commit/6a44ee7d)
- [`0fb22006`](https://github.com/micahp/gridiron-physics/commit/0fb22006)
- [`3623962a`](https://github.com/micahp/gridiron-physics/commit/3623962a)
- [`799b0fc8`](https://github.com/micahp/gridiron-physics/commit/799b0fc8)
- [`f66cd1c8`](https://github.com/micahp/gridiron-physics/commit/f66cd1c8)
- [`88a635dd`](https://github.com/micahp/gridiron-physics/commit/88a635dd)
- [`b5cd378b`](https://github.com/micahp/gridiron-physics/commit/b5cd378b)
- [`9656bebc`](https://github.com/micahp/gridiron-physics/commit/9656bebc)
- [`91400e04`](https://github.com/micahp/gridiron-physics/commit/91400e04)

## Handoff / unresolved

Separate physical legality, role mechanism, statistical realism and predictive performance. Match calls/seeds/ratings and measure trajectory changes; no claim that better play-level results imply a better game.

*Reconstructed December 1 from Central-time commit author dates, selected relevant branch histories and SLC model threads. This is a scoped research summary, not an exhaustive branch census or independent rerun of historical experiments. Reported thread results are identified as such; current acceptance overrides old recommendations.*
