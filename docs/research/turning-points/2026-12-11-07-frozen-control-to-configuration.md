# Frozen control → configuration comparison

**Turning point:** 2026-12-11 (R1 review, then measured) · **Recorded:** 2026-12-11 · **Status:** observed (one representative call, every engine commit since cedea53)

[All turning points](README.md) · [Previous: Ball tracking → play understanding](2026-12-11-06-ball-tracking-to-play-understanding.md)

**Before:** `simulateFrozenUnifiedScrimmage` is the frozen v0 control. A replay mismatch against the cedea53 record means something broke it.

**After:** The function is a configuration: the v0 kernel label with local possession dispatch off, over current shared engine code. It is not the cedea53 executable. Historical parity needs the historical tree. A mismatch against the old record says only that shared code changed since cedea53.

## What changed our understanding

The verifier's frozen-control hash check failed on all 48 plays at `968679b`, and also before any whole-play engine edit (`7239ba8`, `90b1619`, `aa344e2`). The owner asked to separate executable parity from a configuration comparison. Measured on `inside_zone:man:1:left:10000`: cedea53's own tree reproduces the recorded replay hash `0e75de53…` (+34.874 yd) by server and in process. The current function gives `d2498ca7…` (+50.762 yd) with the same call hash. Walking every engine commit from cedea53, the result changes at `899edf6`, `d9c3bc5`, `e92b061`, `084296c` and `2eff3a3`, all on 2026-11-30. Independently run here.

## Decision and consequence

The recorded hashes are kept and not regenerated. The mismatch is not attributed to R1. A gate that needs v0 parity must run the cedea53 tree; a gate that compares the configuration must say so and keep its own baseline. Neither gate was changed in this work.

## Reusable lesson

A function name or kernel label does not freeze code. Before reading a control mismatch as a regression, check whether the control shares mutable code with the candidate.

## Evidence limits

One call. The five change points are for this call; other calls can change at other commits. The commits were not reviewed for intent.

## Sources and related work

- [Whole-play audit, section 8.6](../WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#86-r1-review-closure-5e73339)
- [Parity probe](../../../scripts/research/position-eval/frozen-parity-probe.mjs)
- [Component progress → full-game regression](2026-12-01-component-passes-to-full-game-quarantine.md)
