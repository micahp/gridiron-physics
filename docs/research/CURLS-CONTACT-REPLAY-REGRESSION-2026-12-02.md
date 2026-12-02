# Curls contact and replay regression — 2026-12-02

Base: `8e5e02b82a9da5eef34063a6060dcc5395289b86`. Test: `ec41d30c627ac9e5db544847d1351d89fa3456e4`. The live viewer commit and collapsed ratings are not verified. No production pin or gameplay change.

Execution: retrieved all 29 engine/viewer dependencies through the GitHub connector and executed actual source in an isolated V8 JavaScript runtime using a custom import/export loader (live getter bindings), not native Node module resolution. The test's readFileSync reads retrieved autonomous.js; the runtime uses a JSON clone substitute for structuredClone on audit payloads. Replay controller exercised with DOM and renderer stubs. No physics behavior mocked. Instrumented results and events compared against uninstrumented execution. Node/CI and rendered geometry verification remain outstanding. Two unreferenced Git blobs were used temporarily to transfer repository source between isolated connector calls; no branch references point to those blobs.

## Updated suite execution

22 checks passed, 4 failed, 7 unexercised/diagnostic. The suite intentionally exits nonzero. All arms use 11 personnel, zone, right side and direction +1, seed 300025, OL 76, DL 75, RB 78. Default QB accuracy 75.

| Arm | Outcome | Free-flight steps | Free-flight errors |
|---|---|---:|---:|
| Curls/base 3–4 odd, THA 75 | WR2 catch, tackle +18.78 yd | 152 | 0 |
| Curls/base 3–4 odd, THA 85 | WR2 target, incomplete | 179 | 0 |
| Slant-flat/nickel, THA 75 | WR3 catch, tackle +19.71 yd | 105 | 0 |

All three passed executor identity, observer parity, reconciliation, unobstructed integration, accounting for between-tick airborne changes, and the standing disc penetration gate (0.05 m tolerance). The control changes concept and front, not solely executor. Curls THA 75 differs from the screenshot's incompletion; THA 85 is a reproduced mechanism witness, not confirmation of the screenshot's hidden rating. Receiver opportunity checks are diagnostics, not passed responsibility gates. The two Curls arms passed sampled defender recognition timing, unified control had no qualifying recognition samples.

### Four failing checks

- Curls acquisition, 2.183333 s: position delta 1.205965 m between air and held states. Actor WR2 recognized the ball. Ball center 1.327419 m from player center in the plane at contact.
- Slant-flat acquisition, 1.883333 s: position delta 1.282507 m. WR3 recognized the ball. Planar distance 1.265649 m.
- Curls THA 85 deflection, 1.966667 s: D.NB recognized the ball; planar separation 1.138186 m, height 2.380951 m. Velocity changed from (12.80639,-12.50074,-4.24890) to (3.84192,-3.75022,-2.89956) m/s, magnitude of change 12.599764 m/s. No position jump, no body-tip event and no catch-contest event. Five surrounding 30 Hz frames all show RUN, with sampled arm rotation (+0.09394,-0.09394) rad. Existing broad catch-reach test passes, but visible action gate fails.
- Replay rewind: show final at 2 s, scrub to 1 s, final remains shown.

Source anchors at base: engine/autonomous/contact-attempts.js:54 (catch geometry), engine/autonomous/passing.js:1179–1422 (candidate/contest/deflection), web/replay-pose.js (pose sampler), web/autonomous.js:314 onward (draw/scrub).

The acquisition continuity budget 0.30 m is an authored presentation diagnostic, not measured football biomechanics; the arm-action test is a coarse pose proxy, not a proof of actual hand/ball mesh collision. Both require visual acceptance after repair.

## Narrow sensitivity panel

Fixed Curls seed 300025, THA 65/50 complete; THA 85/95 incomplete via D.NB deflection. At THA 75, seeds 300024/300026 complete; 300027/300028 incomplete via D.NB deflection with planar distances 0.502/0.731 m and RUN pose. No desired outcome is a gate; these are controlled opportunities.

## Next repair

Keep free-flight solver unchanged. Establish continuous catch acquisition and action-specific deflection presentation on actual contact events; separate incidental body tips from intentional swats. Fix replay result rewind independently. Re-execute the three-arm witness before widening. No new solver, forced outcomes, or promotion based on these tests.
