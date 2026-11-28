# Football spatial facts and authoritative game-state reduction — 2026-11-28

Status: incremental research implementation, not full-game acceptance. Control: Gridiron dev 459d8b14; LP kick-rule candidate db48c6c7. Neutral NFL Simulation remains the target; no between-play learning or exact trajectory reconstruction.

## Ownership

Physics integrates actual motion and contact. Spatial sensors emit measured, immutable facts (absolute metres, step fraction, observation kind, contact point, identities where available); they never award possession, fouls, points or a whistle. Plane crossing is not proof of legal out-of-bounds contact or a catch. A shared within-play adjudicator must consume ordered facts with context (play phase, actual control, last touch, eligibility, direction, impetus, progress) and apply rule precedence. It emits a ruling and legal placement, not sampled yards or guessed scores. LP alone owns the authoritative next game state, clock, score, series and restart. Integer statistics and sampler buckets are projections, never authoritative placement. AI observes through its existing limited perception; referee sensors are not AI inputs.

## First vertical slice

The existing loose-kick boundary/ground calculations move into `engine/autonomous/spatial-sensors.js`; the existing kick adjudication consumes those facts. No physics constants or contact thresholds changed. The shared plane functions also expose ordered goal and sideline observations for future run/pass/return migrations. The current body/ball centre proxies are unchanged; legal body-part ground contact and pylon reach are not certified. Ground contact uses the existing 0.1-m proxy and unbounced segment. Exact coincident facts remain distinct; rule precedence belongs to adjudication, not alphabetical sort. The current kick ground-vs-boundary tolerance is retained. The module does not create a second event bus or referee.

## Remaining migration

1. Use sensors for run, pass, return, loose-ball and goal-line decisions; include player support contacts, possession and swept body-ball contacts. Remove duplicate geometry only after parity and adversarial corner tests. Preserve time-of-impact order and distinguish observed contacts from rule conclusions.
2. Centralize within-play legal rulings, with explicit tie precedence, momentum/impetus, fair catch, kickoff release, penalties and clock start/stop. Do not claim complete officiating from plane tests.
3. LP precision-capable possession reducer and game lifecycle: exact legal yardline/line to gain, direction mapping, score/clock/timeout/period, pending try/free kick, and possession transitions. Legacy integer contracts are separately versioned; migration requires explicit wire/checker/next-snap/box-score tests. No rounding legal fractional penalty spots to get a pass.
4. Test both directions, same-step boundary/score ordering, fractional/half-distance continuation, invalid facts, deterministic replay and full-game valid-game yield against frozen controls. No repin or production changes until cross-repo gates pass.

## Carrier migration continuation

The held-ball boundary adjudicator is now shared by run, pass, punt/free-kick return and blocked field-goal return. The special-teams input admits the explicitly versioned exact snap coordinate; ordinary v1 calls keep their old bounds. Field-goal plane measurement uses the same plane sensor. Ball centre remains a proxy, not a legal foot/pylon contact model; tackle, catch, impetus and foul detection are not globally consolidated by this change.
