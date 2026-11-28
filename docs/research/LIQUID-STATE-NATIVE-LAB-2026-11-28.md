# Liquid AI native state lab

Research-only implementation on the existing lab branch, preserving 07c2e1e and the original 192-pair evidence. No policy, RNG, ratings schema, officiating or LP pin changes.

## Fast-host execution

Use a clean checkout of this branch, Node 22, and Linux gzip. Do not run inside a live simulation service.

    node test/liquid-state-audit.mjs
    node scripts/liquid-state-native-lab.mjs audit-output/state-native-smoke 1
    node scripts/liquid-state-native-lab.mjs audit-output/state-native-192 4
    node scripts/liquid-state-ratings.mjs audit-output/state-ratings 8 /path/to/legendarypicks
    node scripts/liquid-playbook-witness-breakdown.mjs /path/to/playbook-lab/attempts.jsonl audit-output/playbook-witness-breakdown.json
    node scripts/liquid-state-native-lab.mjs audit-output/state-native-playbook 4 --playbook-attempts=/path/to/playbook-lab/attempts.jsonl

The first native panel has 48 pairs, the full panel 192. Each arm runs both uninstrumented and instrumented executors and compares against the frozen real-server hashes (all 1,536 rows). Retain compressed native traces on the host; do not commit bulk archives by default. Rare-event discovery preserves original attempts and bounded search results. A missing witness is a failure of evidence, not an instruction to change seeds or tune probabilities. Run the smoke before full panel; if it fails, preserve output and stop promotion.

## Evidence boundaries

- Real World callbacks before/after player controller invocation, post-arbitration, post-physics, between-step and final state. Interaction wrappers record changes at engage/disengage/wrap/collide/ballStep boundaries. Observed state labels are not a complete normative transition graph.
- Observation capture, delivery, estimate, latency and visible provenance per memory instance. Actual callback observation/reason ranges and scheduler phase wakeups are separate. Existence of a memory estimate is not proof it caused a decision; raw closure reads remain uninstrumented. Causal audit is explicitly not certified.
- Negative controls mutate real recorded callback and observation evidence and exercise the same checker. Both structural and causal findings are retained; causal findings are not suppressed.
- All 22 callbacks and frozen replay parity required for matched arms. Native tracing is not a new server protocol, nor a production-operation test.
- Rating audit executes a synthetic LP bridge filter when provided an LP checkout; initializes actual engine players and records post-initialization rating reads and physical parameters. This is not verification of all historical ingestion data. MCV/ZCV are filtered at LP and rejected by Gridiron schema; no invented coverage modifiers. QB AWR x THA is independent 2x2 with the original perturbation panel seeds and four shells. Single-rating probes cover representative roles; remaining role-rating combinations are unverified.
- Playbook breakdown separates a witnessed sequence without positive gain from partial/no observed sequence, but does not establish correct tactical intent. Existing strict positive gate remains unchanged.

The diagnostic panel is not an NFL realism gate and no full-game acceptance is claimed. Record exact commit, complete reports, unsupported cases and defects before any gameplay migration.

The optional playbook mode traces every row of the supplied existing split playbook run (including unsuccessful plays), validates exact original call and event hashes, and does not rerun the unified or rare-event panel. The copied fixture builder is deliberately frozen to the existing lab; parity checks expose drift. The 864-call full trace is potentially large; retain gzip archives on the host and record actual disk use and elapsed time. No split trace implies unified capability.
