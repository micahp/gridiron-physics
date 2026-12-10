# Full playbook movement audit, 2026-12-10

This audit asks one question: does unrealistic player movement or physical interaction
contribute to simulation outcomes? It does not grade predictive accuracy, football
intelligence, yardage or scoring. Outcomes are recorded for reference only. Acceleration
settings, ratings, the playbook and the Legendary Picks production pin were not changed, and
no defect was repaired.

The primary metric is the physical movement defect rate.

## Result

Every one of the 480 play, seed and engine combinations is accounted for. 300 executed and
were checked. 180 are unsupported, each with an exact reason. There were no execution failures.

On the 70 play and seed pairs that all three engines executed (slant_flat, flat_first, curls,
four_verticals, flood, dagger and inside_zone, seeds 6000 to 6009):

| Engine | Revision | Movement fail | Fail without the snap-flag defect |
|---|---|---:|---:|
| Original baseline | `a535995` | 70 of 70 | 44 of 70 |
| Baseline with collision repair | `2367b105` | 60 of 70 | 36 of 70 |
| Expanded research engine (archive) | `80f0f545` | 20 of 70 | 20 of 70 |

All 429 findings trace to four mechanisms. None is unattributed.

| Mechanism | Baseline | Collision repair | Archive | Code |
|---|---:|---:|---:|---|
| Snap keeps the center as carrier while the ball is in the air | 60 of 70 | 60 of 70 | 0 | `engine/autonomous/passing.js` 1891 to 1911 |
| Catch, interception or pitch moves the ball into the body in one frame | 30 of 33 acquisitions | 36 of 39 acquisitions | 60 of 64 acquisitions | `passing.js` 1176 to 1180 (`pCarrierReset`) |
| Engaged block pair skips body collision (bodies pass through) | 29 of 70 | 0 of 70 | 0 of 160 | `engine/world.js` 300: `if (b.down \|\| a.engaged === b) continue;` |
| Fumbled ball has 16 times the tumbling drag | 1 of 70 | 2 of 70 | 2 of 160 | `passing.js` 1203: `W.ball.k = 0.28` |

### 1. Snap possession flag (baseline and collision repair)

The snap launches the ball on a 0.16 s flight with no holder, but `center.hasBall` stays true
until the quarterback receives it. For 4 frames the recorded carrier is the center while the
ball is up to 4.2 m away, and possession then passes from center to quarterback in one frame
across a 3.9 m gap. It occurs on every pass play these engines executed (60 of 60). The
archive engine's swept-chest snap reception does not have it.
See [inspection 3](inspection/3-baseline-slant_flat-6000-ball_away_from_carrier.png).

### 2. Ball moves into the body on acquisition (all engines)

On a catch, interception or pitch, the ball is moved from its flight position to the carry
anchor (0.6 body radius in front of the carrier, 1.05 m high) in a single step. The largest
jump is 2.3 m in one frame (69 m/s). The rate per acquisition is the same in all three
engines (91 to 94 percent), so the archive engine's lower per-execution rate reflects fewer
catches, not a different mechanism.
See [inspection 4](inspection/4-collision-curls-6000-ball_jump.png).

### 3. Engaged bodies pass through each other (baseline only)

The baseline collision pass skips a pair when one player is engaged with the other. Blockers
and their defenders sink into each other by up to 0.66 m, close to the full sum of their radii
(0.70 m for C and RDT), for up to 0.43 s. The repeated pairs are WR1 and LCB, WR2 and RCB, LT and LDE on
inside_zone (33 episodes, every seed) and RT and REDGE on flood (every seed). When the grip
ends, positional correction pushes the bodies apart in one frame at up to 9.5 m/s
(`displacement_without_velocity`, 5 cases). Commit `2367b105` removes the skip, and the
collision repair engine has zero clipping and zero unexplained displacement.
See [inspection 1](inspection/1-baseline-inside_zone-6000-body_clipping.png) and
[inspection 2](inspection/2-baseline-flood-6000-body_clipping.png).

### 4. Fumbled ball drag (all engines)

A fumble sets the ball drag constant to 0.28, against 0.0175 for a tumbling ball
(`engine/ball.js`). The loose ball loses about 4.5 m/s^2 of horizontal speed in the air,
which gravity and normal drag cannot explain. All 5 findings come 0.1 to 0.4 s after a fumble.
The audit recorded 7 fumbles in total.

### Replay format issues (not movement defects)

- In every engine, the last frame is recorded at the whistle from the world state after the
  final physics step, and frames carry no timestamps. Rates over the last frame are not
  measurable, so the checks use grid frames only.
- In the archive jet_sweep, frames start at pre-snap motion (1.125 s before the snap), but
  events count from the snap and the trajectory says `t0 = 0`. Event times in the replay are
  1.125 s off from the frames. The audit shifts them onto the frame clock.

## Coverage

16 distinct plays (the 15 plays of `test/fixtures/playbook-lab-v1.json` plus play_action),
10 seeds (6000 to 6009), 3 engines: 480 combinations.

| Play | Family | Baseline | Collision repair | Archive |
|---|---|---|---|---|
| slant_flat | pass | 10 fail | 10 fail | 8 pass, 2 fail |
| flat_first | pass | 10 fail | 10 fail | 9 pass, 1 fail |
| curls | pass | 10 fail | 10 fail | 9 pass, 1 fail |
| four_verticals | pass | 10 fail | 10 fail | 8 pass, 2 fail |
| flood | pass | 10 fail | 10 fail | 10 fail |
| dagger | pass | 10 fail | 10 fail | 6 pass, 4 fail |
| rb_screen | pass | unsupported: route `rb_screen` | unsupported: route `rb_screen` | 10 pass |
| smash | pass | unsupported: route `hitch` | unsupported: route `hitch` | 2 pass, 8 fail |
| mesh | pass | unsupported: route `drag_low` | unsupported: route `drag_low` | 4 pass, 6 fail |
| stick | pass | unsupported: route `stick` | unsupported: route `stick` | 4 pass, 6 fail |
| rpo | pass | unsupported: RB assignment `mesh_runner` | unsupported: RB assignment `mesh_runner` | 10 pass |
| play_action | pass | unsupported: RB assignment `mesh_runner` | unsupported: RB assignment `mesh_runner` | 10 fail |
| inside_zone | run | 10 fail | 10 pass | 10 pass |
| power_o | run | unsupported: concept `power_o` | unsupported: concept `power_o` | 10 pass |
| jet_sweep | run | unsupported: concept `jet_sweep` | unsupported: concept `jet_sweep` | 10 pass |
| pitch | run | unsupported: concept `pitch` | unsupported: concept `pitch` | 10 fail |

Every execution, with its defects, replay path and reference outcome, is in
[coverage-matrix.csv](coverage-matrix.csv) and [coverage-matrix.json](coverage-matrix.json).
Every finding, with players, frame, time, measured value, limit, replay, viewer link and
mechanism, is in [findings.jsonl](findings.jsonl). Rates by engine, play family, category and
mechanism are in [summary.json](summary.json).

## What the checks measure

Each check uses the engine's own physical model (`engine/world.js`, `engine/ball.js`) plus a
stated tolerance, not NFL norms. Hard checks fail an execution. Soft checks mark it for visual
inspection.

| Check | Category | Limit | Severity |
|---|---|---|---|
| speed_over_vmax | acceleration and deceleration | recorded speed above the player's v_max (archetype x SPD) + 2% | hard |
| acceleration_without_contact | acceleration and deceleration | acceleration above traction (0.95 g) x 1.25 with nobody within arm's reach | hard |
| heading_snap | directional changes | heading turn faster than 9 rad/s x 1.5 | soft |
| body_clipping | penetration and clipping | overlap deeper than half the combined radii, both standing | hard |
| overlap_with_downed_player | penetration and clipping | same, one player down | soft |
| collision_at_distance | contact distance | `hit` impulse between bodies more than 0.10 m apart | hard |
| contact_event_at_distance | contact distance | block, tackle, shed or fumble contact more than 1.0 m apart (edge to edge) | hard |
| block_held_at_distance / block_gap_brief | blocking engagement | engaged pair apart more than 1.0 m for over / under 0.3 s | hard / soft |
| multiple_carriers, ball_away_from_carrier | possession and ball | more than one carrier; ball over 1.0 m from its carrier | hard |
| ball_below_ground, ball_jump | ball trajectory | ball under 0 m; ball faster than 40 m/s between frames | hard |
| ball_flight_not_ballistic | ball trajectory | free-flight acceleration beyond gravity plus maximum drag | hard |
| unexplained_possession_change | possession transfers | carrier change with no matching event within 3 frames | hard |
| possession_change_at_distance | possession transfers | direct carrier change between bodies over 1.0 m apart | hard |
| acquisition_beyond_reach | ball acquisition | loose ball acquired more than 2.0 m from the body | soft |
| spot_beyond_forward_progress | ball trajectory | whistle spot more than 0.5 yd past the furthest carried ball position | hard |
| downed_player_self_propels / instant_recovery_at_speed | recovery and transitions | a downed player speeds up alone; rises already above 3 m/s | hard / soft |
| displacement_without_velocity | teleportation | movement faster than the recorded velocity by 0.5 m/s alone or 3.0 m/s in contact | hard |

Pursuit is covered only through these speed, acceleration and contact checks on the pursuers.
There is no pursuit-angle check, because pursuit angles are football intelligence.

## Verification

- The checker found nothing on a clean archive inside_zone replay, then caught each fault
  injected into a copy of it: a 2 yd teleport, a body placed on another body, a 3 yd ball
  jump, two carriers, a 14 m/s speed and a 0.3 yd jolt.
- An early run flagged many players at once in the second-to-last frame. The cause was the
  off-grid last frame (see format issues). An early run also flagged every contact in the
  archive jet_sweep. The cause was the 1.125 s event clock offset. Both were fixed in the
  checker, not the engines.
- Visual inspection: the five images in [inspection/](inspection/) were rendered from the
  replays and looked at by eye. Each confirms its finding. No other execution was inspected
  by eye. "Movement pass" means every automated check passed, not that a person watched it.

## Limits

- The inventory is the playbook-lab-v1 fixture plus play_action. Special-teams plays in
  `engine/autonomous/special-teams.js` are not in it and were not run.
- flat_first reuses the slant_flat routes with a different read order (WR3 first).
- inside_zone uses the original team-neutral matched fixture in all three engines. The other
  plays use one authored call (11 personnel, man coverage, right side, yardline 45). The
  archive runs with its required research settings (`research_playbook_version`,
  `shared_snapshot`, `retro` for passes), so its inputs are matched only where it supports them.
- Player radius and v_max come from the archetype table and SPD rating, which is how all three
  engines build players. The checks do not cover detailed block leverage or tackling form.

## Reproduce

```
node runner.mjs <out>          # from a checkout of research/expanded-playbook-collision at e2a923a,
                               # with a535995 at /root/gridiron-physics and 2367b105 at /tmp/gridiron-panel-integration
node inside-runner.mjs         # replays the matched inside_zone fixture in all three engines
python3 movement_audit.py      # writes coverage-matrix.json and findings.jsonl
python3 summarize_audit.py     # writes summary.json and coverage-matrix.csv
python3 render_defect.py '<json spec>'   # one inspection image
```

Python checks ran on CPython 3.12.13 with numpy 2.4.4 and matplotlib 3.11.2. Replays are
gzip-compressed JSON; `movement_audit.py` and the viewer read them directly. Open
[viewer.html](viewer.html) through a local HTTP server, for example
`python3 -m http.server` in this folder. The viewer accepts `?engine=&play=&seed=&frame=`.
