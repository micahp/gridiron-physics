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

## Server execution results, 2026-11-28

Executed against Gridiron commit `d76e52c4d90367bbf3df6f4be62d9c2c8f6f4145` on Node 22. Machine-readable summaries are retained in `data/research/liquid-state-native-2026-11-28/`; detailed compressed traces remain on the fast host under `/root/runs/week-12/smoke-v1-complete-20261128/gridiron/audit-output/`.

- Native smoke: 48 paired calls plus six rare-event original/witness pairs (108 traced arms), 485.6 seconds, no hard-gate failures. All four injected negative controls were detected.
- Native 192 panel: 192 matched calls plus six rare-event original/witness pairs (396 traced arms), 1,710.6 seconds, no hard-gate failures. All four injected negative controls were detected. `causal_certified` is false: zero observed causal violations is not proof that all policy reads are authorized.
- Existing playbook witness analysis: 864 attempts across 432 cells; 165 cells lack a positive witness. These are absence-of-positive-witness counts, not necessarily absent execution; see per-attempt classifications in the JSON artifact.
- Rating panel (8 seeds, Gridiron runtime only): 44 groups, zero execution failures. `CIT` was reported unused in assigned passing; `MCV` and `ZCV` were rejected by the Gridiron player schema. The LP ingestion/filter probe did not run because the provided fast-host LP tree was a source copy without Git metadata / the expected `scripts/nfl_sequence` package path. Historical LP rating ingestion is therefore unverified.
- Full native tracing of all 864 playbook attempts was stopped after 359 attempt records when the fast-host filesystem reached 100% usage. The partial run is preserved on that host; it is not a completed panel and must not be interpreted as one. No files were deleted to recover space.

The 192-panel summary, smoke summary, rating summary and playbook breakdown JSON are committed alongside this document. Bulk traces and the incomplete playbook trace remain host-side. No gameplay parameters were tuned from these diagnostics.

The optional playbook mode traces every row of the supplied existing split playbook run (including unsuccessful plays), validates exact original call and event hashes, and does not rerun the unified or rare-event panel. The copied fixture builder is deliberately frozen to the existing lab; parity checks expose drift. The 864-call full trace is potentially large; retain gzip archives on the host and record actual disk use and elapsed time. No split trace implies unified capability.

## Bounded playbook continuation after disk exhaustion

Playbook mode now defaults to compact online checks: no full-tick JSONL archives are created. The same controller, physics, contact and observation checks still run; named-state legality checks run online, per-role coverage streams to role-state-coverage.jsonl, and every attempt retains hashes and violations. --full-traces is explicit and expensive. The script checks available space before each arm (128 MiB reserve; a single large full archive can still exceed that reserve). It never deletes old evidence.

After an operator provides free space or a separate filesystem, use a fresh output path and the original split playbook attempts input. Resume only completed records from the preserved partial run:

    node scripts/liquid-state-native-lab.mjs /new/filesystem/state-native-playbook-remaining 4 --playbook-attempts="$PLAYBOOK_ATTEMPTS" --resume-attempts="$PARTIAL_NATIVE_ATTEMPTS"

Resume verifies each prior clean arm against the original call hash, 22 callbacks per tick, and a cheap uninstrumented result/event replay. Failed/incomplete rows are not reused. Existing archives must be retained and checked separately with liquid-state-transition-check.mjs for prior role transition coverage. The compact continuation is not a reconstructed archive or a claim of complete prior matrix coverage. New output reports completed new arms, validated reused arms, combined count, and missing evidence. Existing original experiment SHA remains d76e52c. No rerun of that 192-pair panel is required.
