# Native audit follow-up

The running d76e52c panel is frozen. This follow-up is diagnostic only; no change to player policies, production pins or physical coefficients.

## Known information boundary findings

- passing.js:1681-1693 and 1969-1975 dispatch on shared carrier identity/team rather than recognition; delayed target coordinates do not repair premature dispatch.
- passing.js:2110, autonomous-run.js:1355, special-teams.js:495 and 1041 use global lifecycle phase for scheduling. A scheduling event is not a local recognition event.
- autonomous-run.js:650-679 uses delivered ball and player estimates to identify a runner on exact-placement calls; legacy branch checks the actual ball holder first.
- special-teams.js:496-545 uses shared loose-ball/carrier/protected-muff state before observing target position. Physical contact tests are mixed into tactical code and require classification.

## Experiments

Run from the research checkout:

    node test/liquid-state-causal-checks.mjs
    node scripts/liquid-policy-read-audit.mjs audit-output/policy-reads 1
    node scripts/liquid-state-transition-check.mjs /path/to/state-native-192/traces audit-output/state-transition-check

Repeat the offline checker for the split playbook archives. No large new trace run is required. Read observer records counts/source stacks of direct controller reads of other players and live ball properties; does not install the existing auditDecision hook, avoiding evaluation-only argument reads. Verify result/event replay parity. Sensor and physics helper tags are not proofs of authorization; direct accesses need source review. No accessor can intercept captured local variables or identity comparisons; inventory captures candidate lexical sites separately. No raw trace means no claim of absence.

Transition checker applies explicit minimal graphs for the named QB, runner and run-recognition state variables, plus actor identity and finite physical fields across controller, arbitration, contact, between-step and terminal boundaries. Unknown state values are not silently allowed. These graphs are intentionally narrow and source-derived; they do not certify all football role responsibilities or the free-text intent system. The appropriate next architectural repair is shared locally recognized possession/role dispatch, after tracing and preserving existing controls. Do not add artificial state labels merely to satisfy coverage.

## Actual named-player rating ingestion

Use the same frozen roster, rating profile, participation field/hash, snap-count inputs, playbook manifest and **existing LP-approved engine root** as a prior server preflight. This script invokes the actual LP AutonomousGameExecution preflight, participation selection, build_call / special teams call, bridge filtering, and pinned server session. Both teams, run/pass/punt/kickoff/field goal, ten attempts per seed. No historical outcomes or seed replacement. Do not repin LP to the lab. Example (use existing actual input paths, not invented files):

    python3 scripts/liquid-lp-rating-ingest.py --lp-root "$LP_ROOT" --snapshot "$SNAPSHOT" --participation-field "$FIELD" --participation-sha256 "$FIELD_SHA" --participation-snap-counts "$SNAPS" --participation-snap-counts-sha256 "$SNAPS_SHA" --playbook-dir "$PLAYBOOK_DIR" --playbook-manifest "$PLAYBOOK_MANIFEST" --engine-root "$LP_APPROVED_ENGINE" --rating-profile "$RATINGS" --output audit-output/lp-named-ratings
    node scripts/liquid-named-rating-init.mjs audit-output/lp-named-ratings/calls.jsonl audit-output/named-rating-init

Add --exact-legal-placement only if that was the prior approved research pin; otherwise use the existing ordinary engine. Preserve failures and inspect differences; no new production pin. These scripts measure the actual input file, raw named-player rows, transmitted ratings and initialized physics/ratings, including source/transmitted MCV/ZCV population. They do not prove correctness of the ratings estimation model, all game-specific rosters, or causal rating behavior.
