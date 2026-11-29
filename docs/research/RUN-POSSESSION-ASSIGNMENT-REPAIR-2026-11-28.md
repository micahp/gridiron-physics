# Run/RPO possession and assignment repair

Immediate control: 05dc14e597f83007010f0df9e037cb99cfdf449c (independent cognition default before this repair). Frozen unified v0 and split compatibility remain separate controls. No production repin.

## Defects and implementation

- The shared transferHeldBall used to change holder without pose, velocity or rotation; perception sampled the contradictory state before ballStep. Extract the exact existing held-ball pose formula to syncHeldBall and call it atomically at unified exchange. Keep old v0/split transfer behavior for frozen replay. This is still a body-anchor/reach proxy, not articulated hand transfer.
- Local teammate support previously replaced OL/TE/WR declared run block duties. Retain the declared block and use delivered local carrier recognition to select the give continuation; designated run blockers execute their own call, RPO track blockers keep mesh responsibilities until local cue. Existing contact arbitration stays authoritative. Some legacy RPO branches still use global branch state; do not certify all information boundaries.
- Gap defenders previously held a fixed landmark until observed gain exceeded three yards. Reuse the split executor's existing projected run-path threat criterion and gap targets so a defender can pursue the threatening observed runner earlier. No new tackle probabilities or ratings. Other force/alley/deep support geometry remains existing behavior.
- Possession identity now compares delivered raw ball and body samples captured at the same time. Steering still uses the extrapolated body estimate. Reject material vertical ball motion and require a second distinct sample within a bounded interval; these are authored recognition thresholds, not measured NFL cognition. Avoid comparing independent predictions as ground truth. The QB/RB mesh, fumble and flight geometry can still be ambiguous.

## Verification

    node test/autonomous-run-possession-transition.mjs
    git worktree add --detach /tmp/gridiron-pre-run-repair 05dc14e597f83007010f0df9e037cb99cfdf449c
    node scripts/verify-run-possession-repair.mjs audit-output/run-possession-192 /tmp/gridiron-pre-run-repair 4

CI uses 48 matched pairs (one seed across three concepts, four shells, both directions and sides). Full experiment 192 pairs. Inspect same-capture identity errors by actual holder/ball state, exchanges, RPO choice, release, catch, engagement and tackle facts, gains and losses. The report retains examples and every attempt; no positive outcome is forced. Exact frozen v0 replay is separately checked by verify-local-possession. Stop promotion on structural/replay failure. Compare to immediate predecessor, not just v0. Passing, rushing and RPO realism, full game, actual roster ingestion and remaining special-teams/split work are not established.

## Intermediate executed evidence and contact repair

The first default change (ba40f43, CI 46217276579) passed frozen replay and structural checks but regressed inside zone from 17.91 to 38.62 mean yards (16/16 positive). Raw-sample association (14c5862, CI 46217335587) reduced that to 30.99, still worse than immediate control; RPO mean 13.79 vs 3.52, catches remained 0/4 and sample-time association mismatches were 173/2942 vs 167/1950. No claim of improvement. Source review found a separate path defect: man/zone defenders that are physically engaged may never call tryShed until carrier recognition, despite knowing their own contact. The follow-up requests existing hazard-based release from the actual opposing block independently of visual possession, retaining own gap leverage using the existing split engaged-defender steering. Also keep designed run blockers on the mesh track until their own observation confirms a give (the first repair prematurely advanced them before exchange). No new shedding rates or tackle coefficients. Rerun the same immediate-control panel. If worse, retain evidence and isolate component changes before promotion; do not tune to these fixed seeds.
