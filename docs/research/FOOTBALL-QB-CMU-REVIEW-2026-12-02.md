# CMU QB source review and first retarget — 2026-12-02

Scope: CMU only; research branch based on the prior isolated QB Throw Lab. The 12 review windows were examined at seven sampled frames each via 2D forward-kinematic side projections along wrist displacement. These are source-skeleton diagnostics, not final player render acceptance. See [review.json](../../assets/motion/qb/cmu/review.json). The three subject-33 trial-1 windows exhibit a compact forward sweep with wrist rise and recovery; 33_01 frame 1953 selected because both feet remain nearly fixed near the swing and the window includes recovery. Several jumping/raised-arm windows appear catch-like. No source ball channel, confirmed release/plant, or professional QB mechanics. All classifications provisional. CMU trial pages confirm 60 Hz. Additional CMU subject 143 trial 22 exists but is outside this first four-recording asset comparison; no non-CMU assets.

## Phase and alignment

Original rows 1911–1995, peak right-wrist speed relative to pelvis row 1953 (clip frame 42). Anchor is an estimate, not an observed release. Support interval 1946–1960; both ankle positions near-stationary (0.24/0.18 raw BVH units). True contact and plant onset unknown. Paired subject 34 pelvis direction at row 1953 defines source aim orientation. Pre-release duration is warped onto actual physics release time; native source rate resumes after release, then blend to base. The rate ratio is reported. No root translation copied. No physical trajectory change. The existing primitive rig cannot reproduce full anatomical twist or exact foot contact; see [ownership](../animation/OWNERSHIP.md).

## Evaluation

A: original pose; B: existing coordinated arm IK; C: CMU source motion plus bounded wrist correction. Compare exact same frozen actual World trace, not two different throw probes. C is experimental and not a production motion asset. Test actual Renderer.draw and real player geometry without WebGL; measure wrist residual and source-only versus corrected pose, fixed segment length, unchanged root/ball/trace, deterministic seek/toggle, supported scope. Browser test selects C and records the actual shared renderer's close-up frames. Source skeleton review is not equivalent to reviewing those screenshots. Stop if the original source is not sufficiently QB-like or the bounded correction cannot achieve coherent release; do not force alignment or move physics. No acceptance pending execution and visual inspection.

## Executed evidence

[Source contact sheet](../../assets/motion/qb/cmu/review-contact-sheet.svg) · [machine-readable results](../../assets/motion/qb/cmu/retarget-evidence.json).

Execution commit `f8ef09cc29202f0485034b0ce18aa9cb9db9a02f`: 15 exact committed test bodies passed (3 library, 3 CMU retarget, 6 existing throw mechanics, 3 existing arm-IK regression). Connected GitHub source was executed in a V8 isolate with minimal ESM, Node file/assert/test/URL/crypto adapters (SHA-1/SHA-256 checked against standard vectors); actual World, existing renderer methods and Three r160 were used. No native Node test runner or browser executed, no visible Actions run for the branch. Asset hashes verified; source-slice equality was verified in the original library build. The browser script and CI are provided, not certified.

Matched actual planted bullet (15 yd, THP 95, seed 10000, candidate arm, 120 Hz): 114 frames; 39 held/release samples; release 0.3167 s (frame 38); same trace SHA-256 `63ed96633ec61e0ec9478796018d13c35b0c5669402ebb3a91682ef871b35e1f`.

| Metric | Original pose | Coordinated arm IK | CMU + bounded IK |
|---|---:|---:|---:|
| Mean hand-to-ball gap | 57.08 cm | 0.30 cm | 19.32 cm |
| Release hand-to-ball gap | 88.53 cm | <0.001 cm | 12.86 cm |

Root/heading/ball and immutable trace identical; repeated engine trace identical; segment lengths preserved to floating-point precision; floor grounding passes; deterministic seeking and base pose restoration pass. Maximum CMU wrist correction 12 cm; two clamped/rejected samples; no post-release correction. CMU shoe-center cumulative path before release 25.29 / 26.67 cm (not a measured planted-foot sliding metric; includes all visual repositioning). Source preparation to anchor 0.7 s compressed into 0.3167 s (2.21×). These are limitations: CMU does not beat existing IK on hand alignment, and the source motion is not independently verified as QB-grade. **Do not promote or default to CMU.** Next: inspect real shared-renderer playback, quantify support-window foot motion, and compare the additional CMU football trial 143_22 or alternative CMU throws before increasing correction complexity. Keep physics unchanged. No production or LP repin.
