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
