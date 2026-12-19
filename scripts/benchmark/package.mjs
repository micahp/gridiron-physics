#!/usr/bin/env node
// Portable offline benchmark package.
//   node scripts/benchmark/package.mjs RUN_DIR NEW_PACKAGE.tar.gz
// Contains: every registered revision's engine/ plus the web/ modules the
// Playable and Saturday adapters load, each with git blob hashes; all frozen
// inputs; the benchmark scripts; and expected per-scenario digests from
// RUN_DIR. No git, network, npm install, development server or database is
// needed. On the other machine:
//   ./run.sh OUT_DIR [--workload W] [--rev LABEL] [--executor E] [--shard I/N]
//   ./verify.sh OUT_DIR      compare OUT_DIR against the expected digests
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { REPO, CACHE, registry, sha256, writeJson, readJsonl } from './lib.mjs';
import { snapshot } from './snapshot.mjs';
import { listArms } from './analyze.mjs';

const [runDirArg, pkgArg] = process.argv.slice(2);
const runDir = path.resolve(runDirArg), pkg = path.resolve(pkgArg);
if (fs.existsSync(pkg)) throw new Error(`refusing to overwrite ${pkg}`);
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR ?? os.tmpdir(), 'gridiron-bench-pkg-'));
const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const WEB = ['web/saturday', 'web/play', 'web/playable', 'web/autonomous-playbook.js', 'web/data/game.json'];
try {
  const revs = registry().revisions;
  for (const r of revs) {
    snapshot(r.label);
    const dst = path.join(tmp, 'trees', r.sha);
    const want = ['engine', ...WEB, 'package.json'].filter((p) => git('ls-tree', '--name-only', r.sha, p).trim());
    fs.mkdirSync(dst, { recursive: true });
    execFileSync('bash', ['-c', `git -C "$1" archive "$2" -- "\${@:4}" | tar -x -C "$3"`, '_', REPO, r.sha, dst, ...want]);
    const files = {};
    for (const line of git('ls-tree', '-r', r.sha, '--', ...want.filter((p) => p !== 'engine')).trim().split('\n').filter(Boolean)) { const [meta, rel] = line.split('\t'); files[rel] = meta.split(' ')[2]; }
    fs.writeFileSync(path.join(dst, 'files.json'), JSON.stringify(files, null, 1));
    fs.copyFileSync(path.join(CACHE, 'trees', r.sha, '.bench-provenance.json'), path.join(dst, '.bench-provenance.json'));
  }
  fs.cpSync(path.join(CACHE, 'inputs'), path.join(tmp, 'inputs'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true });
  fs.cpSync(path.join(REPO, 'scripts/benchmark'), path.join(tmp, 'scripts/benchmark'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ type: 'module', private: true }));
  // Expected digests: one line per execution in RUN_DIR.
  const expected = [];
  for (const arm of listArms(runDir).filter((a) => !a.bare && !a.dedupe_of))
    for (const f of fs.readdirSync(arm.dir).filter((x) => x.startsWith('part-')))
      for (const r of readJsonl(path.join(arm.dir, f)))
        expected.push({ workload: arm.workload, label: arm.label, executor: arm.executor, id: r.id, status: r.status, result_sha256: r.result_sha256 ?? null, final_digest: r.tick_digest?.at(-1) ?? null, rng_digest: r.rng?.digest ?? null });
  fs.mkdirSync(path.join(tmp, 'expected'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'expected/digests.jsonl'), expected.map((e) => JSON.stringify(e)).join('\n') + '\n');
  fs.copyFileSync(path.join(runDir, 'dedupe.json'), path.join(tmp, 'expected/dedupe.json'));
  fs.writeFileSync(path.join(tmp, 'run.sh'), `#!/usr/bin/env bash
# Offline engine benchmark. Usage: ./run.sh OUT_DIR [--workload W] [--rev LABEL] [--executor E] [--shard I/N] [--jobs N]
# Runs every frozen workload on every registered revision unless narrowed. Resumable.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=$(realpath -m "$1"); shift
echo "node $(node --version) on $(uname -sm); recorded on ${process.version} linux x64" >&2
export BENCH_CACHE="$here"
node "$here/scripts/benchmark/offline.mjs" "$out" "$@"
`);
  fs.writeFileSync(path.join(tmp, 'verify.sh'), `#!/usr/bin/env bash
# Compare an offline run against the digests recorded on the server.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
BENCH_CACHE="$here" node "$here/scripts/benchmark/verify.mjs" "$here/expected/digests.jsonl" "$1"
`);
  fs.chmodSync(path.join(tmp, 'run.sh'), 0o755); fs.chmodSync(path.join(tmp, 'verify.sh'), 0o755);
  fs.writeFileSync(path.join(tmp, 'README.txt'), `Gridiron engine benchmark, portable offline package.
Built ${new Date().toISOString()} from ${git('rev-parse', 'HEAD').trim()} (benchmark scripts) and run ${path.basename(runDir)}.
Requires Linux or macOS with Node 22 or later. No git, network, npm install, server or database.
  ./run.sh OUT [--workload W] [--rev LABEL] [--executor dispatch|split|unified] [--shard I/N] [--jobs N]
  ./verify.sh OUT
Every tree is verified before it runs: engine/ against its git tree hash, other files against git blob hashes.
Expected digests: ${expected.length} executions. The recorded runtime was ${process.version}; another Node version is reported, not refused.
A digest match on another runtime is evidence for that runtime only.
`);
  writeJson(path.join(tmp, 'MANIFEST.json'), { schema: 'gridiron.benchmark-package.v1', revisions: revs, workloads: fs.readdirSync(path.join(tmp, 'inputs')), expected_executions: expected.length, recorded_node: process.version });
  fs.mkdirSync(path.dirname(pkg), { recursive: true });
  execFileSync('tar', ['-C', tmp, '-czf', pkg, '.']);
  console.log(`${pkg} ${sha256(fs.readFileSync(pkg))} ${(fs.statSync(pkg).size / 1e6).toFixed(1)} MB, ${expected.length} expected digests`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
