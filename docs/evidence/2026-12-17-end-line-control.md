# End-line steering and receiver eligibility, 2026-12-17

Base: Gridiron dev 54a53c85ad44133afd92fabfce2c2cc6073d5656 (PR 47 merge 9147691 included). Local experiment only; no push, repin, or production promotion.

## Objective and reproduced defects

The goal is physically coherent all-22 movement, not NFL score calibration. Five existing fixtures from the policy panel were replayed through the native live and batch entry points, using 120 Hz physics ticks. All five already completed at the base revision, but the old test accepted up to three yards of pre-release end-line overshoot and omitted flight.

- Receiver and defender desired velocity could reverse while bodies continued outward. The authored seek deceleration (11–16 m/s²) exceeded the actual available braking envelope; tactical cadence held commands between decisions. The existing world already provides rated traction, acceleration and braking. Reuse it; do not clamp actual positions or velocities.
- One free safety began 2.356 yards past the end line. Formation depth was not constrained by the end-zone boundary.
- Four original catches were credited to receivers whose centre had already left the field. CHI–DET had no prior recorded deflection; the other three did, so their prior departure alone does not prove illegal first touching.

Reference: NFL 2026 Playing Rules, Rule 8 §1 Arts. 3–8, https://media.nfl.com/content/dam/communications/Official%20Playing%20Rules/2026%20Official%20Playing%20Rules.pdf . The engine models body-centre geometry, not grounded feet, and this is not complete enforcement of the NFL catch process or exceptions for illegal contact.

## Intervention

Bound initial defensive depth to the existing one-yard-inside landmark. In exact assigned route, man/zone coverage and observed flight pursuit, regulate desired longitudinal speed using existing per-player agility and traction limits, locomotion response time and physics tick; when the stopping envelope is exhausted, request braking rather than simultaneous cutting. Refresh between tactical decisions, do not modify physical velocity/position or collision forces. The one-yard route landmark already existed; this is an authored controller proxy, not a biomechanics calibration. Keep possession, contact, loose-ball and human control authorities separate.

Maintain observed-by-official centre boundary history for forward-pass acquisition, independent of perception. Reject out-of-field candidates and first acquisitions by previously out-of-bounds offensive receivers until a modeled legal deflection; preserve exact-path DPI protection. A swept out-of-bounds body contact ends the pass incomplete; a swept reentered ineligible body contact without a legal-touching precursor fails closed because the full penalty reducer is not available. Forced-out-by-foul exceptions and full illegal-touching enforcement need separate rules/reducer integration. The guard cannot establish grounded feet or prove every physical contact is an intentional first touch.

## Native replay evidence

Signed distances in yards relative to opponent end line (positive = outside, negative = inside); deepest player while the QB held the ball:

| Saved call | Base O | Changed O | Base D | Changed D |
|---|---:|---:|---:|---:|
| CHI–DET arm 2 | +0.657 | -0.341 | +1.195 | -1.000 |
| DEN–PIT arm 2 | +0.465 | -0.296 | +1.152 | -1.000 |
| GB–LA arm 2 | +0.755 | -0.339 | +2.356 | -1.000 |
| GB–LA arm 3 | +1.484 | -0.698 | +0.674 | -1.009 |

Original four all complete; changed outcomes are three sacks and one pass/catch touchdown, versus four throws/catches at base. Only the latter exercises forward flight in original revised witnesses (deepest O -0.300 yards). Eight additional seed perturbations (original integer seed +1 and +2, not replacement seeds) all completed without observed route/coverage end-line departure; one had a forward throw. The strip-sack control remained byte-identical (JSON SHA256 1b339e1b77e72d6088504b9922064108a413f5eb042961fe9d6a5544943de092). Two default legacy pass controls at LOS 35 and 95 were also byte-identical. No score-magnitude check or calibration.

The revised regression checks native ticks including initial alignment and flight when exercised. It checks live/batch event equality and retains strip sack attribution. An explicitly test-only one-tick position injection reproduces reentry: the first catch opportunity is rejected while the returned receiver is inbounds, and a later defender deflection restores eligibility. This is a controlled guard witness, not a natural movement test.

Targeted checks executed: unified-full-game-legality, unified-pass-admission, autonomous-route-anticipation, autonomous-receiving-state, autonomous-coverage-reaction, autonomous-pitch-regression (192 calls complete). The playable unified-live test could not execute because the partial source checkout lacked web/playable/session.js. Full CI and LP full games were not run. The final boundary-specific body-tip filter was verified on the stored calls, perturbations and controlled witness; other targeted test results precede that last filter change.

Stop here for review. Do not infer general gameplay realism, NFL scoring accuracy, complete catch officiating or LP admission from this evidence. LP dev 60312a52c6b0b35d6d85f614165d4d3479ded414 still explicitly forces legacy placement in slc_cli.py:1159 and the nested launcher defaults exact false at line 324. Changing that path requires separating frozen replay registration from a reviewed active unified engine pin; not part of this patch.
