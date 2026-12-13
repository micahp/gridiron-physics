#!/usr/bin/env bash
# Ordinary engine (a535995) vs expanded engine (402de95): body overlap and the
# other movement checks on 6 pass plays x 50 seeds.
# Report: docs/research/MOVEMENT-OVERLAP-COMPARE-2026-12-10.md
# Usage: scripts/research/movement-overlap/run.sh OUT_DIR
# The replays take about 350 MB. Temporary worktrees are removed at the end.
set -euo pipefail
OUT=$(realpath -m "$1")
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(git -C "$HERE" rev-parse --show-toplevel)
PY=${LP_PYTHON:-/root/envs/lp-py312/bin/python}
[ ! -e "$OUT" ] || { echo "OUT_DIR exists: $OUT" >&2; exit 1; }
mkdir -p "$OUT"
git -C "$REPO" worktree add -q --detach "$OUT/wt-baseline" a535995d141dbe6334543b505d402971be24f491
git -C "$REPO" worktree add -q --detach "$OUT/wt-head" 402de95
trap 'git -C "$REPO" worktree remove --force "$OUT/wt-baseline"; git -C "$REPO" worktree remove --force "$OUT/wt-head"' EXIT
node "$HERE/runner.mjs" "$OUT" "$OUT/wt-baseline" "$OUT/wt-head" > "$OUT/run.log"
"$PY" "$HERE/movement_audit.py" "$OUT" > "$OUT/audit-run.log"
"$PY" "$HERE/summarize.py" "$OUT" > "$OUT/summary.txt"
echo "wrote $OUT/summary.txt"
