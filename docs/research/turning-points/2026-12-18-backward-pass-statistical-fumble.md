# Live-ball ruling → independent statistical attribution

**Turning point:** 2026-12-18 · **Recorded:** 2026-12-18 · **Status:** observed defect and targeted reporting repair

[All turning points](README.md) · [Ball-spot metric versus rule correctness](2026-12-11-02-ball-spot-metric-to-rule-correctness.md)

**Before:** The pitch had a correct backward-pass recovery record, but no fumble in the statistical result.

**After:** The legal status of a loose backward pass and its statistical classification are separate. The passer gets a fumble if the lateral hits the ground or is acquired by the opposition; a teammate's clean airborne acquisition does not count as a fumble.

## Evidence and decision

On baseline dev 68595fa, default pitch seed 10000 missed its intended airborne acquisition and was recovered by O.RB. The legal result was a tackle with offensive possession, but the statistical fumble was missing.

Both split and unified execution now record ground contact and/or opponent acquisition, with canonical statistical fumble and recovery events where applicable. The fumble is attributed to O.QB (not the intended receiver), no forced-fumble credit is invented, and a defensive acquisition of a backward pass is not an interception. The event carries statistical_only and ball_status: backward_pass so it cannot activate physical fumble handling or change the legal advancement rules. Separate recovery and terminal coordinates are retained.

The default unified witness reports a pitch release at about 0.575 s, ground contact at 1.25 s, O.RB recovery at 2.317 s, and a tackle at 4.275 s (about -5.87 yards). Split ground contact is about 1.142 s. No new release, movement, recovery-selection or RNG logic was introduced. Sixteen matched before/after plays (eight seeds per executor) had identical frame hashes and terminal spots. The pitch regression covers 192 calls plus pinned default, clean-air, defensive and human-input witnesses. The goal-line execution test covers 20 witnesses, including eight pitches in both directions and executors.

## Reusable lesson

Do not conflate an officiating event, a physical state transition, and a statistical charge. Cross-check all three from the same saved play; do not change the movement to fit a box score.

## Evidence limits

The repair is not a fix for the missed pitch, player pursuit or recovery mechanics. It does not implement every statistical yard-allocation rule, validate the Legendary Picks box-score reducer, or establish full-game realism. Geometric return displacement is not a complete official statistical yardage ledger. No new full-game run or model repin.

## Sources

- [NFL 2026 Official Playing Rules](https://media.nfl.com/content/dam/communications/Official%20Playing%20Rules/2026%20Official%20Playing%20Rules.pdf), Rule 8, Section 7, Articles 1–3; approved ruling 8.102.
- [NFL Guide for Statisticians](https://www.nflgsis.com/gsis/Documentation/StadiumGuides/Guide_for_Statisticians.pdf), Laterals (p. 17), Aborted Plays (pp. 27–28).
- [Shared backward-pass reporting](../../../engine/autonomous/backward-pass-reporting.js), [result reconciler](../../../engine/autonomous/results.js), [pitch regression](../../../test/autonomous-pitch-regression.mjs), [goal-line execution](../../../test/goal-line-momentum-execution.mjs).
