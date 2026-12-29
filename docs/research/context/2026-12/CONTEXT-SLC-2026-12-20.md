# 2026-12-20 — Defender pursuit diagnosis and perception cost

[December index](README.md) · [Legendary Picks handoff](https://github.com/micahp/legendarypicks/blob/dev/docs/archive/context/2026-12/CONTEXT-SLC-2026-12-20.md)

## Mechanics

[359b7f7](https://github.com/micahp/gridiron-physics/commit/359b7f7) restored split contact evidence and pursuit ratings and tied deep quarterback reads to route stems. The [orbit investigation](../../DEFENDER-ORBIT-2026-12-20.md) compared [dcc4112](https://github.com/micahp/gridiron-physics/commit/dcc4112) with the observed-gap-fit candidate [9817c3c](https://github.com/micahp/gridiron-physics/commit/9817c3c) across matched seeds and mirrored directions. Separate the opportunity to reach the runner from contact arbitration and tackle resolution. [fb3ee4e](https://github.com/micahp/gridiron-physics/commit/fb3ee4e) formalized that investigation approach.

## Performance

[52497a4](https://github.com/micahp/gridiron-physics/commit/52497a4) indexed subscriptions by observer, channel and target while preserving the flat map’s order and expiry behavior. The commit reports the same sampled outcomes apart from timing, with one dev seed falling from 118 to 76 seconds. That single timing observation does not establish a general speedup.
