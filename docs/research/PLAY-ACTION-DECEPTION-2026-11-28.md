# Play-action and deception evaluation

User correction: a fooled defender can be realistic. Do not minimize all possession identity mismatches. Separate defensive mesh confusion, offensive confusion, cross-team close contact, inconsistent geometry, post-mesh associations and observations correct at capture. Repeated decisions on one sample are not independent observations. Unknown is not recovery.

New admitted shotgun 11/nickel play-action uses existing physical mesh landmarks/reach, QB retains control, RB sells a called fake path, QB drops and reads after the physical mesh. No defensive cue or forced outcome. Body/chest-anchor proxy, not articulated hand extension, OL run-action fake, under-center fake, or bootleg. Time-matched straight-drop control uses identical routes, defense and pass protection, with RB blocking instead of fake. Actual release timing may differ. Ordinary production and frozen/split fake execution rejected.

Run node test/autonomous-play-action.mjs and node scripts/verify-play-action-deception.mjs audit-output/deception-512 4. Four concepts (inside zone, RPO, fake, no fake), four shells, both directions/sides, 4 seeds, PRC 40/95 for MLB/WLB only; 512 attempts (CI 128). Report per-play and per-defender mesh errors, distinct sample errors, actual mistaken pursuit actions, sampled mistaken spans and newer contradictory evidence/recovery latency with right censoring, cross-team associations, actual release separation, displacement 1.25 s after snap reception, outcomes. No causal certification or NFL rate estimate. Same-seed matched control; preserve every failure, no forced bite or catch. Structural/replay gates and physical fake/release witness. No production integration.

Previous block-shedding CI 46217573504 passed, with 238 unrecognized contact-shed decisions, inside zone 8/16 losses but mean 20.906 vs 17.909, RPO still 0/4 catches. No claim these are realistic.

## Server run against `ea947ad`, 2026-11-28

`node test/autonomous-play-action.mjs` failed its `physical fake and pass witness` assertion. I then ran the requested 512-attempt panel separately. It completed all 512 attempts without runtime failures, but the panel failed its required release-witness assertion (`no release witness`). Across the 128 play-action attempts, the fake occurred 128 times, with zero throws, zero catches and 155 sack events. The play-action control produced 128 throws and 66 catches across its 128 attempts. This indicates that the current play-action path does not reach a pass release in this cohort; it does not support a deception benefit claim.

Exact results are in `data/research/play-action-deception-2026-11-28/`. The run used four seeds per registered cell and is diagnostic evidence only. `causal_certified` and `full_game_valid` remain false; no parameters were tuned.
