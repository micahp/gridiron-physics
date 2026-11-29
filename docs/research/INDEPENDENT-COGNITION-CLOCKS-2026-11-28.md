# Independent cognition clocks

Default admitted unified research path; frozen v0 and split/production contracts remain unchanged. Immediate pre-change control: 7840b5d2cc90a2efcc11382bce2a0185154ba0c5. No coefficient retuning or new difficulty slider.

Physics remains fixed-step. At each pre-integration snapshot, advance all observation queues, then capture due sensory subscriptions. Tactical requests read only delivered memory and register future sensory tasks; the possession sensor is active for every upright actor. QB perception has its own nominal DECISION_HZ sensor clock, existing RoleMemory samples at 10 Hz, and rated delays remain independent of capture cadence. Gaze rotates by actual elapsed seconds. Each player's tactical deadline advances from the previous nominal deadline, not from quantized callback time. No synthetic catch-up samples or globally triggered tactical wakeups. Single-thread deterministic arbitration; no wall-clock races. RPO mesh remains a separate pre-existing integration and reads the last delivered cue before the next sensor stage. Generic sensory subscriptions begin when requested and expire after 0.5 s without refresh; their cadence is independent once subscribed. No claim that every sensory channel or every role-specific policy has been migrated.

## Tests

    node test/autonomous-cognition-clock.mjs
    node scripts/verify-local-possession.mjs audit-output/local-possession-async-192 4
    git worktree add --detach /path/to/previous-local-dispatch 7840b5d2cc90a2efcc11382bce2a0185154ba0c5
    node scripts/verify-qb-cognition.mjs audit-output/qb-cognition-8 8 /path/to/previous-local-dispatch

The QB factorial reuses seeds 11000..11007, four shells, two directions and two sides; 128 plays per rating combination per arm. Inspect launch timing, selected receiver and readiness/observation age, aim error, catch candidates, gaze speed, completion and yardage. Direct prior local-dispatch control plus historical v0 and new default. CI smaller one-seed historical v0 vs new default smoke. Hard gates: exact frozen replay, instrumentation parity, complete/reconciled plays, no excessive gaze rotation, clock tests at 60/120/240 Hz. Structural success does not prove behavioral improvement; do not retune until the matched factorial has isolated the residual defect. AWR inversion is a hypothesis under test, not declared fixed. Split/special teams, fully event-triggered cognition, additional roles' gaze controllers and RPO/mesh dependencies remain outstanding.
