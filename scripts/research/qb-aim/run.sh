#!/usr/bin/env bash
# Rebuild the QB aim experiments of 2026-12-10 from committed revisions.
# Report: docs/research/QB-AIM-EXPERIMENTS-2026-12-10.md
# Usage: scripts/research/qb-aim/run.sh OUT_DIR [SEEDS]
# OUT_DIR must be new. Temporary engine worktrees are made in OUT_DIR and
# removed at the end. Four workers per run.
set -euo pipefail
OUT=$(realpath -m "$1"); SEEDS=${2:-30}
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(git -C "$HERE" rev-parse --show-toplevel)
PY=${LP_PYTHON:-/root/envs/lp-py312/bin/python}
[ ! -e "$OUT" ] || { echo "OUT_DIR exists: $OUT" >&2; exit 1; }
mkdir -p "$OUT"
BEFORE=6c4d54f   # before change 3 (3/4 flight lead on the old path)
BASE=943a7d4     # change 3: full flight lead on both pass paths
trees=()
tree() { git -C "$REPO" worktree add -q --detach "$OUT/$1" "$2"; trees+=("$OUT/$1")
  if [ -n "${3:-}" ]; then git -C "$OUT/$1" apply "$HERE/$3"; fi; }
cleanup() { for t in "${trees[@]}"; do git -C "$REPO" worktree remove --force "$t"; done; }
trap cleanup EXIT
tree wt-before $BEFORE
tree wt-base $BASE
tree wt-look $BASE look-before-throw.patch
tree wt-shadow $BASE route-shadow.patch
tree wt-active $BASE route-active.patch
# Each call writes OUT/<name>-<part>.jsonl.
run() { local name=$1 script=$2 pids=(); shift 2
  for p in 0 1 2 3; do node "$HERE/$script" "$@" "$OUT/$name-$p.jsonl" "$p" 4 & pids+=($!); done
  for pid in "${pids[@]}"; do wait "$pid"; done; }
run throw-lead-aim-before throw-lead-aim.mjs "$OUT/wt-before" before "$SEEDS"
run throw-lead-aim-after throw-lead-aim.mjs "$OUT/wt-base" after "$SEEDS"
run throw-lead-outcome throw-lead-outcome.mjs "$OUT/wt-before" "$OUT/wt-base" 50
run look-before look-before-throw.mjs "$OUT/wt-base" before "$SEEDS"
run look-after look-before-throw.mjs "$OUT/wt-look" after "$SEEDS"
run route-shadow route-shadow.mjs "$OUT/wt-shadow" "$OUT/wt-base" "$SEEDS"
run route-active-base route-active.mjs "$OUT/wt-shadow" base "$SEEDS"
run route-active-active route-active.mjs "$OUT/wt-active" active "$SEEDS"
"$PY" "$HERE/summarize.py" "$OUT" > "$OUT/summary.txt"
git -C "$REPO" rev-parse $BEFORE $BASE > "$OUT/revisions.txt"
echo "wrote $OUT/summary.txt"
