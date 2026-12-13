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
ROUTE=1e97b97    # route-aware receiver anticipation (2026-12-11)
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
tree wt-v2 $BASE route-shadow-v2.patch
tree wt-route $ROUTE
tree wt-kin $ROUTE kinematic-uncertainty.patch
tree wt-nothrow $ROUTE no-throw.patch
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
# Follow-up of 2026-12-10: distinct situations (2 seeds each, to show how little
# seeds change), AWR at fixed physical ratings, old views, roles after release.
run route-situations route-situations.mjs "$OUT/wt-v2" "$OUT/wt-base" 2
run qb-awr qb-awr.mjs "$OUT/wt-v2" 1
node "$HERE/stale-views.mjs" "$OUT/wt-base" 6000 > "$OUT/stale-views-6000.txt"
node "$HERE/pass-roles.mjs" "$OUT/wt-base" base "$SEEDS" "$OUT/pass-roles-base-0.jsonl" & roles=$!
node "$HERE/pass-roles.mjs" "$OUT/wt-active" route "$SEEDS" "$OUT/pass-roles-route-0.jsonl"
wait "$roles"
# 2026-12-11, on the route-aware engine, seed 6000: observation uncertainty,
# check-release availability, decision gate and gaze. One process each.
node "$HERE/observation-uncertainty.mjs" "$OUT/wt-route" 6000 > "$OUT/observation-uncertainty-6000.jsonl"
node "$HERE/uncertainty-arm.mjs" "$OUT/wt-route" "$OUT/wt-kin" 6000 > "$OUT/uncertainty-arm-6000.jsonl"
node "$HERE/check-release.mjs" "$OUT/wt-route" "$OUT/wt-nothrow" 6000 > "$OUT/check-release-6000.jsonl"
node "$HERE/decision-reason.mjs" "$OUT/wt-route" 6000 > "$OUT/decision-reason-6000.jsonl"
"$PY" "$HERE/summarize.py" "$OUT" > "$OUT/summary.txt"
git -C "$REPO" rev-parse $BEFORE $BASE $ROUTE > "$OUT/revisions.txt"
echo "wrote $OUT/summary.txt"
