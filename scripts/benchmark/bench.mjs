#!/usr/bin/env node
// One entry point for the engine benchmark (npm run benchmark:<cmd> -- ...).
//   inventory [--rev REF] [--out DIR]           test inventory with runtime capture
//   baseline  [--out DIR]                        freeze every workload, run plan "all"
//   compare   BASE HEAD [--plan ci|full] [--out DIR]
//                                                any two git refs; ci = Tier 0 + historical
//                                                1,000 + special teams + captured test scenarios
//   matrix    [--plan P] [--out DIR] [--jobs N]  run a plan (matrix.mjs)
//   query     NAME [...]                         indexed queries (query.mjs)
//   report    [--out DIR]                        REPORT.md, summary.svg, summary.json
//   package   PACKAGE.tar.gz                     portable offline package
//   verify    EXPECTED RUN_DIR                   reproducibility check
// The default run directory is $BENCH_CACHE/runs/bench-2026-12-16.
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { REPO, CACHE, revision } from './lib.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name, def) => { const i = rest.indexOf('--' + name); return i >= 0 ? rest.splice(i, 2)[1] : def; };
const explicitOut = flag('out', null);
const out = path.resolve(explicitOut ?? path.join(CACHE, 'runs', 'bench-2026-12-16'));
const node = (script, ...a) => { const r = spawnSync(process.execPath, [path.join(REPO, 'scripts/benchmark', script), ...a], { stdio: 'inherit', cwd: REPO }); if (r.status) process.exit(r.status); };
const nodePre = (script, ...a) => { const r = spawnSync(process.execPath, ['--import', path.join(REPO, 'scripts/benchmark/preload.mjs'), path.join(REPO, 'scripts/benchmark', script), ...a], { stdio: 'inherit', cwd: REPO }); if (r.status) process.exit(r.status); };

switch (cmd) {
  case 'inventory': node('inventory.mjs', '--rev', flag('rev', 'G-current-main-dev-2026-12-16'), '--out', path.join(out, 'inventory'), '--runtime', ...rest); break;
  case 'baseline': node('matrix.mjs', '--out', out, '--plan', 'all', ...rest); node('analyze.mjs', out); break;
  case 'matrix': node('matrix.mjs', '--out', out, '--plan', flag('plan', 'all'), ...rest); node('analyze.mjs', out); break;
  case 'compare': {
    const [base, head] = rest.splice(0, 2).map((r) => revision(r).label);
    const plan = flag('plan', 'ci'), dir = path.resolve(explicitOut ?? path.join(CACHE, 'runs', `compare-${base}-${head}`));
    const W = plan === 'pursuit' ? [] : plan === 'ci' ? ['runner-state-witness-v1', 'saturday-controls-v1', 'film-room-controls-v1', 'historical-1000-v1', 'special-teams-v1', 'test-scenarios-v1']
      : ['runner-state-witness-v1', 'saturday-controls-v1', 'film-room-controls-v1', 'historical-1000-v1', 'special-teams-v1', 'test-scenarios-v1', 'mobile-matrix-v1', 'mobile-matrix-current-v1', 'playable-full-game-smoke-v1'];
    const planFile = path.join(dir, 'plan.json');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(planFile, JSON.stringify([...W.map((w) => ({ workload: w, revisions: [base, head], executors: ['dispatch'], repeat: !/mobile/.test(w) })), {workload:'pursuit-panel-v1',revisions:[base,head],executors:['split','unified'],repeat:true}]));
    node('matrix.mjs', '--out', dir, '--plan', planFile, '--jobs', flag('jobs', '2'));
    node('analyze.mjs', dir, base, head);
    node('report.mjs', dir, path.join(dir, 'report'));
    break;
  }
  case 'query': node('query.mjs', out, ...rest); break;
  case 'report': node('report.mjs', out, path.resolve(flag('to', path.join(out, 'report')))); break;
  case 'package': node('package.mjs', out, path.resolve(rest[0] ?? path.join(CACHE, 'packages', `gridiron-benchmark-${Date.now()}.tar.gz`))); break;
  case 'verify': node('verify.mjs', ...(rest.length ? rest : [out, out])); break;
  case 'detail': nodePre('detail.mjs', ...rest); break;
  default: console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 14).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
}
