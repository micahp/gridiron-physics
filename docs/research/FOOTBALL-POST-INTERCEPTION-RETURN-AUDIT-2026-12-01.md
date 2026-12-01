# Post-interception returns — separate investigation (2026-12-01)

**No pursuit or tackling mechanics changed.** Derived from the ten intercepted plays in [4326f9c audit](https://github.com/micahp/gridiron-physics/blob/4326f9c/docs/research/FOOTBALL-INTERCEPTION-AUDIT-AE6C8D40-2026-12-01.md), not independent replay. Distances use the rounded interception ball coordinates and the offensive player's recorded position at interception. Counts of potential pursuers goal-side are geometric, not assertions that they were unblocked, aware or able to tackle.

| Play | Return yards | TD | Nearest offensive role | Distance (yd) | Goal-side offensive players (TD only) | Broken tackle events | Recorded tackle_attempt events |
|---|---:|---|---|---:|---:|---:|---:|
| 11 | 25 | No | WR3 | 2.3 | — | 0 | 1 |
| 96 | 37 | Yes | WR3 | 4.2 | 8 | 1 | 0 |
| 99 | 34 | No | WR3 | 4.1 | — | 2 | 1 |
| 111 | 32 | Yes | WR3 | 4.1 | 7 | 1 | 0 |
| 129 | 27 | Yes | WR3 | 4.0 | 7 | 1 | 0 |
| 134 | 27 | No | WR3 | 2.6 | — | 0 | 1 |
| 147 | 7 | Yes | WR3 | 2.0 | 9 | 0 | 0 |
| 204 | 24 | Yes | WR3 | 2.3 | 9 | 1 | 0 |
| 207 | 27 | Yes | WR3 | 2.0 | 9 | 1 | 0 |
| 281 | 34 | No | WR3 | 4.1 | — | 1 | 1 |

Mean return 27.4 yd; TD returns mean 25.7 yd, non-TD mean 30 yd. The six TDs include five broken-tackle events; do not confuse absent tackle_attempt event with absence of physical tackle opportunity. All ten have WR3 nearest at interception. The 7-yard TD is a very short field, not by itself proof of implausible pursuit. Five other returns reached goal from 24–37 yd out with seven to nine offensive players goal-side longitudinally. Need actual frames/contact clocks to distinguish bad angles, delayed possession recognition, existing engagements, return escort blocks, missed tackles and legitimate short fields.

Source: [passing.js ae6c8d40, observedCarrierPursuit](https://github.com/micahp/gridiron-physics/blob/ae6c8d40/engine/autonomous/passing.js#L1690-L1758). Turnover pursuit retains fixed lead; post-catch pursuit uses bounded kinematic interception. First compare frozen acquisition states with unchanged returner, pursuer and blocking parameters; compare recognition latency, route-to-pursuit transition, goal-side interception angle, actual eligible contact, attempt/break/finish and return distance conditional on distance to goal. Test no-pursuit-opportunity legitimate returns as negative controls. Keep QB attributes and return changes in separate arms. No arbitrary return-yards cap or pick-six quota.

Six pick-sixes produced only 20 points for LV and 20 for CLE; remaining LV 77 points require independent drive/scoring decomposition. No full-game scoring repair established.
