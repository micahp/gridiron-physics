# Mechanical tracking benchmark (v1)

Measure mechanisms before tuning outcomes. This is offline, read-only analysis; it does not change the simulator, model ratings, play selection or frozen source pins. An engine with good score distributions can still fail this benchmark, and a quicker release can censor pass-rush observations.

```sh
npm run benchmark:mechanical -- --input /path/to/tracked-games --inventory-only
npm run benchmark:mechanical -- --input /path/to/tracked-games --out mechanics.sqlite --max-output-mb 256
npm run test:mechanical
node scripts/benchmark/mechanical-reference.mjs mechanics.sqlite reference.json
```

Input can be one native result, a JSON array of native results, a compressed LP record, or a directory. Prefer a directory of only relevant game files. Inventory counts recognized play boundaries, not games; use --expect for a known snap count. The database records source file hashes, per-snap missing tracking/events, players, native non-decision events, interaction episodes and numeric observations, without duplicating frame arrays. A compact play is not an observed zero; absent positions are omitted from samples. The output cap aborts and removes the partial database. Do not use inventory or this database as admission evidence for an entire untracked run.

## Measurements and diagnostic interpretation

- Every roster slot: path length, speed p90, tangential acceleration p90 from frame displacement, opponent separation, displacement and signed depth at fixed elapsed times. Distances are yards; seconds refer to the native snap timeline. Field direction is applied once, using the absolute LOS.
- OL/DL: observed blocker/defender engagement and release timestamps and durations; whistle-ended or still-open episodes are censored. Per-player forward depth and movement quantify pocket movement/penetration. Missing engagement telemetry is not proof of no contact.
- QB: release, handoff, scramble and sack event timings when emitted; nearest assigned rusher at fixed times while the QB is at risk. Count observations at each time (denominator shrinks at release/terminal). This is geometric proximity, not a pressure label or a sack opportunity guarantee.
- Receivers/DB: route assignment, first frame-scale turn proxy (change over 45 degrees above 1 yd/s), signed depth, nearest opponent distance; do not interpret nearest opponent as assigned coverage or the turn proxy as a verified route break.
- RB/LB/DB: contact, attempt, broken-tackle and actual recorded carrier spot, signed depth at these events; movement and separation. No imputed contact from proximity.
- Special teams: long snap, catch, placement, plant, foot contact, kick and whistle times when emitted, and movement by recorded slot. Special-team results lack scrimmage LOS in some versions; signed depth is not manufactured.

Use per-context samples, not aggregate scores, to compare versions. Reference JSON contains version "mechanical-v1" and a cohorts array; each cohort specifies family, scope, metric, unit, down (or null), position (or null), assignment (or null), t (or null), coverage (or null), front (or null), distance_min/distance_max (half-open), n and median. Cohorts require independently derived measurements with identical units, timing, roles and selection; null means unknown, not wildcard. Only tracked rows are compared by this helper. It reports matched sample count and median difference, not significance or a calibrated parameter. The native schema and assignment semantics must be checked against real tracking. No NFL reference data is bundled. Separate engine versions/seeds in different databases, compare aligned cohorts, and report tracking coverage and right-censoring.

Example investigation: compare pass-set movement, block episode duration and rusher proximity curves conditional on the same call/context; then check QB release and actual sacks. Do not tune sack rate directly. A matched-seed experiment should preserve unchanged mechanisms and detect regressions on held-out calls before expanding a slate.
