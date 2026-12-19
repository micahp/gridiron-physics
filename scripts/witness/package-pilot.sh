#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: bash scripts/witness/package-pilot.sh NEW_PACKAGE.tar.gz" >&2
  exit 2
fi
repo_root=$(git rev-parse --show-toplevel)
package_path=$1
if [[ -e "$package_path" ]]; then echo "refusing to overwrite existing package: $package_path" >&2; exit 1; fi
package_dir=$(dirname "$package_path")
mkdir -p "$package_dir"
temp_root=$(mktemp -d "${TMPDIR:-/tmp}/gridiron-witness-package.XXXXXX")
trap 'rm -rf "$temp_root"' EXIT
mkdir -p "$temp_root/inputs" "$temp_root/scripts/witness/corpora"
before_sha=ed9b6728bb9cbd643c00f016989a84a1f65e7dd9
after_sha=e4aacf92717bcf2e1ff29c975c019633a1db767b
paths=(engine web/autonomous-playbook.js web/saturday web/data/game.json test/autonomous-fixtures.mjs)
git -C "$repo_root" archive --format=tar "$before_sha" "${paths[@]}" | gzip -9 > "$temp_root/inputs/before.tar.gz"
git -C "$repo_root" archive --format=tar "$after_sha" "${paths[@]}" | gzip -9 > "$temp_root/inputs/after.tar.gz"
cp "$repo_root/scripts/witness/compare-runner-state.mjs" "$temp_root/scripts/witness/"
cp "$repo_root/scripts/witness/compare-mode-controls.mjs" "$temp_root/scripts/witness/"
cp "$repo_root/scripts/witness/rng-draw-loader.mjs" "$temp_root/scripts/witness/"
cp "$repo_root/scripts/witness/rng-draw-preload.mjs" "$temp_root/scripts/witness/"
cp "$repo_root/scripts/witness/corpora/runner-state-v1.json" "$temp_root/scripts/witness/corpora/"
cat > "$temp_root/run.sh" <<'RUNNER'
#!/usr/bin/env bash
set -euo pipefail
if [[ $# -ne 1 ]]; then echo "usage: ./run.sh NEW_OUTPUT_DIR" >&2; exit 2; fi
[[ "$(node --version)" == "v26.7.0" ]] || { echo "requires Node v26.7.0" >&2; exit 1; }
package_root=$(cd "$(dirname "$0")" && pwd)
output_dir=$1
mkdir -p "$output_dir"
temp_root=$(mktemp -d "${TMPDIR:-/tmp}/gridiron-witness-offline.XXXXXX")
trap 'rm -rf "$temp_root"' EXIT
mkdir -p "$temp_root/before" "$temp_root/after"
tar -xzf "$package_root/inputs/before.tar.gz" -C "$temp_root/before"
tar -xzf "$package_root/inputs/after.tar.gz" -C "$temp_root/after"
node --import="$package_root/scripts/witness/rng-draw-preload.mjs" \
  --experimental-loader="$package_root/scripts/witness/rng-draw-loader.mjs" \
  "$package_root/scripts/witness/compare-runner-state.mjs" "$temp_root/before" "$temp_root/after" "$output_dir/autonomous"
node --import="$package_root/scripts/witness/rng-draw-preload.mjs" \
  --experimental-loader="$package_root/scripts/witness/rng-draw-loader.mjs" \
  "$package_root/scripts/witness/compare-mode-controls.mjs" "$temp_root/before" "$temp_root/after" "$output_dir/modes"
RUNNER
cat > "$temp_root/README.txt" <<'README'
Offline Gridiron behavioral comparison pilot.

No development server, network, npm install, or Git checkout is required.
Requires Linux x64 and Node v26.7.0. Run: ./run.sh NEW_OUTPUT_DIR
The fixed Autonomous corpus contains seeds 5 and 18 and two run-gap
configurations. The mode controls include Saturday Playable seeds 29 and 49
and a Film Room direct-snap negative control. It does not discover or replace
seeds. Configs, indexed comparisons, and compressed detailed traces are saved.
README
chmod +x "$temp_root/run.sh"
tar -C "$temp_root" -czf "$package_path" .
sha256sum "$package_path"
