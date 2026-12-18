# Policy panel manifest (2026-12-17)

- Engine: Gridiron `c7c20056363d4637bd8f594980a157253d558652`, clean `git worktree` checkout (no local changes).
- LP: `3ac0f638d746e735ebcaa2d9690dcc01bdd75ac6`, clean `git worktree` checkout, `scripts/nfl_sequence/models/v1_complete`, unmodified gates.
- Inputs: `/root/runs/week-12/v1-complete-inputs-rebuilt-2026-12-16` (week 12, CHI_DET, DEN_PIT, GB_LA, KC_BUF, PHI_DAL).
- Seeds: 300001, 300002. Python: `/root/envs/lp-py312/bin/python`.
- Command: `run_panel.sh` (arms 1b, 2, 3). Arm 1 = saved `lp-bridge-week12-20seeds-v1` main games, seeds 300001-300002.
- Per-game results: `games.jsonl`. Statistics: `../football-stats-panel.json`. Full game records stay on the box in
  `/root/runs/gridiron-benchmark/runs/bench-2026-12-16/policy-panel-lp/`.
- An earlier start of the same panel on the benchmark's bridge copy was stopped after 6 games and kept aside as
  `policy-panel-benchcopy-superseded`, because that copy replaces LP's engine admission check.
