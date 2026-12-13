# Historical spot error → metric validity

**Turning point:** 2026-12-11 · **Recorded retrospectively:** 2026-12-11 · **Status:** historical reasoning record, not new authorization.

[All turning points](README.md) · [Previous: QB optimization → all-22 priorities](2026-12-11-01-qb-optimization-to-system-priority.md) · [Next: Defender pursuit → cross-role navigation](2026-12-11-03-pursuit-to-cross-role-obstruction.md)

**Before:** The red 79/124 ball-spot gate appeared to be a general football-engine correctness problem.

**After:** Historical endpoint fidelity is different from prospective officiating and autonomous player behavior.

## What changed our understanding

5368b22 diagnoses 45 historical failures: 35 movement mismatches, 8 would pass with a forward-progress proxy, 2 lack a carrier wrap. The proxy fixes eight and breaks eight previously passing plays. Historical tackle selection uses recorded endpoints and tacklers.

## Decision and consequence

Preserve benchmark and failures. Distinguish historical reconstruction from legal spot adjudication; defer remaining far-early wrap traces and any gate/rule changes pending separate controlled evidence. Do not infer autonomous defender dependence from historical replay.

## Reusable lesson

Verify that a metric measures the objective before optimizing it. Keep separate acceptance contracts for replay, autonomous actions and rules.

## Evidence limits

Gate remains red; no forward-progress implementation or gate separation established by this diagnosis. The proxy is not a complete football rule. No elapsed effort is inferred from dates or commit counts.

## Sources and related work

- [Film Room G1 record](../FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md)
- [System audit G1](../SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md)
- [Diagnostic commit](https://github.com/micahp/gridiron-physics/commit/5368b22)
