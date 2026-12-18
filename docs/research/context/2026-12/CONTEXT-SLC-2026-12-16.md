# 2026-12-16 — Consumer game merges, witness infrastructure and Week 14 comparison

Historical Central-time handoff, reconstructed Dec 17 from repository history and conversation. Source commits and merge status are verified; measured behavior is reported evidence unless otherwise marked. No new runtime acceptance or owner approval implied.

## Consumer game and engine state
- PR [#37](https://github.com/micahp/gridiron-physics/pull/37) merged to main at [447572e](https://github.com/micahp/gridiron-physics/commit/447572e), Saturday exhibition gameplay; stalled-runner witness was re-pinned after the center exchange. Earlier conflict/pending reports are historical.
- PR [#38](https://github.com/micahp/gridiron-physics/pull/38) merged to main at [469ff1d](https://github.com/micahp/gridiron-physics/commit/469ff1d), consumer play.html restoration. The hip-arm release fade was extended from 5 to 10 cm. At that commit 38/76 flagged frames remained and maximum palm gap was 0.134 m.
- [c7c2005](https://github.com/micahp/gridiron-physics/commit/c7c2005) drew the actual low under-center exchange and moved the back's lower palm under the ball at the hip. Commit reports zero bad play-action-arm frames and worst palm gaps 0.126 m (RB), 0.11 m (QB). This is a rendering witness, not full browser/phone acceptance or LP repin.
- Keep Film Room, Autonomous and Playable separately supported with shared physics. Historical PR approval and test reports do not establish consumer release.

## Witness infrastructure
Revision-aware universal witness pilot [cbd62377](https://github.com/micahp/gridiron-physics/commit/cbd62377) published on research/universal-witness-infra-2026-12-16. Owner requested comparable passing, catching, rushing, kicking and special-teams witnesses across main, dev, PR #37 and earlier candidate. Reuse stored seeds and exact revisions; preserve original failure and property, not just a new outcome. No large rerun or engine promotion implied.

## Two benchmark investigations converged
Week 14: eight engine revisions, 15 matchups × 10 seeds each (1,200 games). Separate full-game engine audit and call-level witness benchmark also found high scoring, long runs and fast throws. Initial one-seed PR #37/#38 samples indicated clock/drive count and explosive gain issues, not kicking alone. Later evidence corrected the fourth-down 8% estimate (raw first-down flag absent) and separated full games from synthetic 1,000-call tests.

The Week 14 runner was LP 3ac0f638 with split executor, legacy placement, policy flags off and patched pin; baseline is a legacy configuration comparison, not evaluation of the unified game. See Dec 17 for independent configuration investigation, saved stats and repair. [Companion LP context](https://github.com/micahp/legendarypicks/blob/dev/docs/archive/context/2026-12/CONTEXT-SLC-2026-12-16.md).

## Remaining
Clock, short drives, fourth-down choices, rushing distribution, passing distribution and actual play diversity are system-level blockers; avoid another QB-only research cycle without evidence. Do not mistake successful kicking or complete game execution for realistic football.
