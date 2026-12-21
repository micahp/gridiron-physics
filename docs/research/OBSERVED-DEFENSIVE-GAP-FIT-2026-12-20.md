# Observed defensive gap-fit candidate — not admitted
Control: dcc4112c7363251fd9f1c338c33ed1e3c4f780a6 (dev, Week 15 unified pin).
Objective: remove fixed field-depth steering for declared defensive gap fits from split and unified, not change scoring or calibrate forecasts. Prior code used -0.8 / +0.45 / +0.85 yards as target depths. Shared RoleMemory already supplies rating-dependent delayed and occluded observations.

Coaching reference: USA Football, [Defensive line techniques for defeating one-on-one blocks](https://blogs.usafootball.com/blog/583/defensive-line-techniques-for-defeating-one-on-one-blocks), single-gap shoulder leverage and block-specific reads; [Basic ILB Run Reads in the Multiple 3-4 Defense](https://xsandos.americanfootballquarterly.com/basic-ilb-run-reads-in-the-multiple-3-4-defense/), back flow and line keys. These establish qualitative responsibilities, not numerical control coefficients or acceptance statistics.

Candidate: observed adjacent offensive bodies, gap-side shoulder for DL with body-radius physical clearance, LB own depth while diagnosing, recognized runner threat against moving boundary; no delivered boundary means no invented target. Applies to declared gap_fit branches only, not all defensive coverage and legacy unassigned run logic. Reuses existing decision cadence, perception, ratings, locomotion and contact. The initial no-observation phase may make DL get-off too passive; pre-snap key acquisition and explicit pull/down/reach-block recognition are not implemented.

## Executed results
All 64 matched candidate run snaps completed. Average yards (descriptive, not acceptance targets):

| Set | Split control | Split candidate | Unified control | Unified candidate |
|---|---:|---:|---:|---:|
| inside zone 12000–12015 | 13.40 | 18.45 | 25.97 | 20.30 |
| inside zone 13000–13007 | 15.58 | 22.98 | 30.27 | 12.55 |
| power O 13000–13007 | 5.82 | 23.17 | 13.88 | 26.65 |

16-seed inside zone first contact depth: split 4.59 -> 12.44 yd; unified 18.96 -> 8.99 yd. Ordinary assigned-pass control: 48/48 recorded result/event metric rows unchanged. New test exercises translations, observer isolation, mirror, missing observations, shoulder and LB depth, both native controllers and deterministic replay. Existing role memory, front fit rule (legacy helper), unified admission, unified runner policy, run concepts and run possession transition passed. Full suite not executed: partial source reconstruction lacks additional tests/fixtures. No production pin, server matchup or playable validation.

Reproduce on control and candidate:
```sh
node test/observed-defensive-gap-fit.mjs # candidate only
node scripts/verify-observed-defensive-gap-fit.mjs inside_zone 12000 16
node scripts/verify-observed-defensive-gap-fit.mjs inside_zone 13000 8
node scripts/verify-observed-defensive-gap-fit.mjs power_o 13000 8
```

Stop: not admitted. Split and power O regressions; do not replace one arbitrary target with another or tune to yardage. Next inspect first bad power O trace for blocker-key association under pull and defender pre-snap observation. Compare role-level leverage, assignment, and contact before replaying actual frozen Week 15 matchups. No claims of causation for IND–TEN.
