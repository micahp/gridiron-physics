# Body overlap: ordinary engine vs expanded engine (2026-12-10)

Question: does the expanded engine have the body-overlap (clipping) problem that commit
`2367b10` fixes on the ordinary engine? This decides whether change 4 is needed.

## Result

The expanded engine had no body clipping in 300 plays. The ordinary engine had 87 clipping
findings in 76 of 300 plays, up to 0.66 m of penetration, 55 of them on flood.

## Setup

- Engines: ordinary `a535995` (baseline) and expanded `402de95` (head, same engine as `dev`).
- Plays: slant_flat, flat_first, curls, four_verticals, flood, dagger, from
  `playbook-lab-v1`. 11 personnel, man coverage, right side, ball at the 45.
- Seeds 6000 to 6049. Same calls on both engines.
- Checks: `movement_audit.py`, against each engine's own physical limits. `body_clipping` is
  two body discs overlapping by more than half their combined radius.
- Scripts: [`scripts/research/movement-overlap/`](../../scripts/research/movement-overlap/).
  Run `run.sh OUT_DIR`. The replays are about 350 MB and are not committed; the original run
  is in `/root/runs/gridiron-overlap-compare-20261210` on the work host.
- Evidence: [`docs/evidence/movement-overlap-2026-12-10/`](../evidence/movement-overlap-2026-12-10/)
  (`summary.txt`, `findings.jsonl`).

## Findings (count, plays affected, max)

| Engine | Defect | Count | Plays | Max |
|---|---|---|---|---|
| ordinary | body_clipping | 87 | 76 | 0.662 m |
| ordinary | ball_away_from_carrier | 300 | 300 | 4.17 m |
| ordinary | possession_change_at_distance | 300 | 300 | 3.89 m |
| ordinary | ball_jump | 145 | 145 | 70.8 m/s |
| ordinary | displacement_without_velocity | 28 | 16 | 10.9 m/s |
| ordinary | speed_over_vmax | 3 | 3 | 10.5 m/s |
| ordinary | acquisition_beyond_reach | 2 | 2 | 2.0 m |
| ordinary | ball_flight_not_ballistic | 2 | 2 | 5.4 m/s^2 |
| expanded | ball_jump | 94 | 94 | 70.1 m/s |
| expanded | ball_flight_not_ballistic | 4 | 4 | 4.3 m/s^2 |
| expanded | displacement_without_velocity | 1 | 1 | 7.0 m/s |

Body clipping on the ordinary engine by play: flood 55, four_verticals 11, slant_flat 6,
curls 5, dagger 5, flat_first 5.

## Limits

- Six pass plays only. Runs and special teams were not checked here.
- The expanded engine still has `ball_jump` on 94 of 300 plays. That is a separate defect and
  is not investigated here.
- This shows the expanded engine does not need change 4 for overlap on these plays. It does
  not show whether `2367b10` changes anything else.
