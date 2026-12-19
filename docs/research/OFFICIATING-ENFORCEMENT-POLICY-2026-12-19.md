# Officiating enforcement: rules and team policy (2026-12-19)

Scope: defensive pass interference (DPI) enforcement in `engine/officiating.js`,
and the Playable (`web/play/rules.js`) and Saturday (`web/saturday/rules.js`)
controllers that call it. Natural detection is exercised in the two live
workers for the cases described below.

## Mandatory rules implemented

| Rule | Behaviour | Where |
|---|---|---|
| Rule 8-5-1 (eligibility) | Pass interference is an act *more than one yard* beyond the line of scrimmage. A foul at or within one yard of the previous spot (including exactly one yard), or in the offense's own end zone, is recorded but never enforced. Boundary: a snap at 98 requires a foul beyond 99; 99 itself is not DPI, 99.01 is. | `enforcementFor` |
| Rule 11-3-3 / approved ruling 11.13 (switch try type after DPI) | After an enforced DPI on a try, a kick is spotted half the distance from the alternate try spot: opponent's 15 becomes opponent's 7.5 (progress 92.5). A two-point replay stays at the enforced spot. | `chooseTry` in `web/play/rules.js` |
| Rule 4-8-2 Article 2 (untimed down) | An accepted live-ball defensive foul on a down during which time in *any* period expires earns one untimed down; the period cannot end until it is played. More than one untimed down is allowed: a further accepted defensive foul on an untimed down earns another. Offensive fouls give no extension. | `settleScrimmage` and `period` in both controllers |

## Team decision policy (not a mandatory rule)

**Automatic election of an available untimed down.** Rule 4-8-2 Article 2(a)
lets the offense elect the extension after an accepted live-ball defensive foul.
This project always takes an available extension automatically; no election is
offered. This is a deterministic coaching policy, not a mandatory rule.
Consecutive extensions follow the same policy.

**Automatic first down over a short-of-the-sticks completion.** When a completed
pass is kept by the offense but falls short of the line to gain, the penalty
is accepted and the offense takes the automatic first down at the enforced
spot. The alternative would be to decline and keep the play's yardage, which
can leave a better field position.

This is a deterministic coaching policy of this project. It is not a mandatory
rule of the NFL rulebook. Mixed cases (a completion past the line to gain but
short of the enforced spot, for example) are resolved by the same policy and by
no source in the repository.

## Parity limit: Legendary Picks reducer

The shared DPI goal-line spot agrees with
`research/lp-bridge/scripts/nfl_sequence/penalty_enforcement.py` on five tested
placement cases (`test/pass-interference-witness.mjs`). That is the whole
claim. It does not establish parity for acceptance, clock, statistics, or
full-game reducer behaviour.

## Verification and remaining limits

The worker witnesses use Mesh against man coverage, with quarterback input at
two seconds. Seed 8 produces an accepted DPI, and seed 4 produces a declined
DPI after a longer catch. An earlier throw is a no-foul control. The test
controls the worker clock while running the normal physics and settlement.
Both Playable and Saturday display an untimed-down indicator. Completed
special-teams plays consume the untimed down, while stopped attempts retain it.

These witnesses exercise the split execution path. They do not establish
natural detection in unified execution or estimate real-world foul rates.
The shared contact detector still uses a five-yard threshold as an authored
proxy, and its physical eligibility can be narrower than Rule 8-5-1.
The LP reducer comparison remains limited to the five placement cases above.
