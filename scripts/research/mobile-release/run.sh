#!/usr/bin/env bash
# Mobile release evaluation: every viewer-exposed play on the candidate, dev
# and ordinary engines, plus real and extreme rating profiles on the candidate.
# Report: docs/research/MOBILE-RELEASE-EVALUATION-2026-12-12.md
# Usage: scripts/research/mobile-release/run.sh OUT_DIR
# About 9,600 executions on 2 workers (about 25 minutes on a 4-core host) and
# about 2.2 GB of gzip replays. Engine trees are extracted with git archive.
set -euo pipefail
OUT=$(realpath -m "$1")
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(git -C "$HERE" rev-parse --show-toplevel)
PY=${LP_PYTHON:-/root/envs/lp-py312/bin/python}
[ ! -e "$OUT" ] || { echo "OUT_DIR exists: $OUT" >&2; exit 1; }
mkdir -p "$OUT/trees/dev" "$OUT/trees/ordinary"
git -C "$REPO" archive 402de9500fea56462d06e29c06d750498f9ee74e engine test web package.json | tar -x -C "$OUT/trees/dev"
git -C "$REPO" archive 2e8b5a5c1ca52d3c2760295f9825272bbb1c5b19 engine test package.json | tar -x -C "$OUT/trees/ordinary"
echo "candidate=$(git -C "$REPO" rev-parse HEAD)" > "$OUT/revisions.txt"
cd "$REPO"
SEEDS=10000,10001,10002,10003
run() { node "$HERE/runner.mjs" "$OUT" "$@" > "$OUT/log-$1-$3.txt" 2>&1; }
( run cand . generic $SEEDS right:1 1; run cand-mirror . generic 10000 left:-1; run cand . slider_low 10000,10001 right:1
  run ordinary "$OUT/trees/ordinary" generic $SEEDS right:1 ) &
( run dev "$OUT/trees/dev" generic $SEEDS right:1; run cand . real 10000,10001 right:1; run cand . slider_high 10000,10001 right:1 ) &
wait
for arm in "$OUT"/*/coverage.json; do "$PY" "$REPO/scripts/research/movement-overlap/movement_audit.py" "$(dirname "$arm")" > "$(dirname "$arm")/audit.log"; done
"$PY" "$HERE/analyze.py" "$OUT" > "$OUT/summary.txt"
echo "wrote $OUT/summary.txt"
