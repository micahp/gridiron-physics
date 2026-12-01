# 2026-11-26 — Player-state controllers and role-local observations

[Week index](../SLC-CONTEXT-2026-11-25-TO-2026-12-01.md)

![Development context for November 26](../diagrams/nov26-context.svg)

## Context and decisions

Shared-snapshot evaluation and hazard clocks reduced player-order effects; assigned pass protection, QB progression/escape/carry, coverage, interception support, kick tracking and recovery were developed. GPIA-01 matched-seed diagnostic arms separated state changes from outcomes. Live terminal progress, overtime and blocked field-goal execution were addressed. SLC threads highlighted repeated INTs, extremely low completion rates, missing legal transitions and excessive scores as defects, not training targets.

## Key source commits

- [`6b769777`](https://github.com/micahp/gridiron-physics/commit/6b769777)
- [`78a9df1a`](https://github.com/micahp/gridiron-physics/commit/78a9df1a)
- [`08582b1a`](https://github.com/micahp/gridiron-physics/commit/08582b1a)
- [`34d4f4a9`](https://github.com/micahp/gridiron-physics/commit/34d4f4a9)
- [`97ad7d58`](https://github.com/micahp/gridiron-physics/commit/97ad7d58)
- [`25a0438f`](https://github.com/micahp/gridiron-physics/commit/25a0438f)
- [`2e6559c8`](https://github.com/micahp/gridiron-physics/commit/2e6559c8)
- [`885036d4`](https://github.com/micahp/gridiron-physics/commit/885036d4)
- [`e1dd50de`](https://github.com/micahp/gridiron-physics/commit/e1dd50de)
- [`f1adc677`](https://github.com/micahp/gridiron-physics/commit/f1adc677)

## Handoff / unresolved

Actual role behavior and receiver reachability require focused tests, not just structurally complete plays. Preserve pre-change arms, all raw draws, mirrored directions and exact saved calls.

*Reconstructed December 1 from Central-time commit author dates, selected relevant branch histories and SLC model threads. This is a scoped research summary, not an exhaustive branch census or independent rerun of historical experiments. Reported thread results are identified as such; current acceptance overrides old recommendations.*
