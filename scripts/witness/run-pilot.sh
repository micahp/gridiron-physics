#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: bash scripts/witness/run-pilot.sh NEW_OUTPUT_DIR" >&2
  exit 2
fi
repo_root=$(git rev-parse --show-toplevel)
out_dir=$1
before_sha=ed9b6728bb9cbd643c00f016989a84a1f65e7dd9
after_sha=e4aacf92717bcf2e1ff29c975c019633a1db767b
required_node=v26.7.0
actual_node=$(node --version)
if [[ "$actual_node" != "$required_node" ]]; then
  echo "runtime mismatch: expected $required_node, got $actual_node" >&2
  exit 1
fi
git -C "$repo_root" cat-file -e "$before_sha^{commit}"
git -C "$repo_root" cat-file -e "$after_sha^{commit}"
temp_root=$(mktemp -d "${TMPDIR:-/tmp}/gridiron-witness-pilot.XXXXXX")
before_root="$temp_root/before"
after_root="$temp_root/after"
cleanup() {
  git -C "$repo_root" worktree remove --force "$before_root" >/dev/null 2>&1 || true
  git -C "$repo_root" worktree remove --force "$after_root" >/dev/null 2>&1 || true
  rmdir "$temp_root" 2>/dev/null || true
}
trap cleanup EXIT
git -C "$repo_root" worktree add --detach "$before_root" "$before_sha" >/dev/null
git -C "$repo_root" worktree add --detach "$after_root" "$after_sha" >/dev/null
node --import="$repo_root/scripts/witness/rng-draw-preload.mjs" \
  --experimental-loader="$repo_root/scripts/witness/rng-draw-loader.mjs" \
  "$repo_root/scripts/witness/compare-runner-state.mjs" "$before_root" "$after_root" "$out_dir"
