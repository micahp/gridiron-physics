#!/usr/bin/env node
// Run a benchmark plan: workloads x registered revisions x executors.
//   node scripts/benchmark/matrix.mjs --out RUN_DIR --plan PLAN [--jobs 2]
// PLAN: tier0 | tier1 | tier2 | tier3 | tier4 | executors | all, or a JSON file
// of {workload, revisions, executors, repeat}. Engine-only workloads on
// revisions with identical engine trees run once; the result is recorded as
// shared by every label (dedupe.json). Each arm resumes where it stopped.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO, registry, revision, writeJson } from './lib.mjs';
import { snapshot } from './snapshot.mjs';
import { freeze } from './freeze.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const out = path.resolve(args.out), jobs = Number(args.jobs ?? 2);
const reg = registry(), ENGINES = reg.engine_set, HIST = reg.historical_set;
// Adapters whose execution loads only engine/ (verified per arm from loaded_engine_files).
const ENGINE_ONLY = new Set(['pursuit-panel-v1', 'historical-1000-v1', 'mobile-matrix-v1', 'mobile-matrix-current-v1', 'special-teams-v1', 'runner-state-witness-v1', 'film-room-controls-v1', 'test-scenarios-v1']);
const PLANS = {
  tier0: [
    { workload: 'pursuit-panel-v1', revisions: ENGINES, executors: ['split','unified'], repeat: true },
    { workload: 'runner-state-witness-v1', revisions: [...ENGINES, 'P1-pilot-before-ed9b6728', 'P2-pilot-after-e4aacf92'], executors: ['dispatch'], repeat: true },
    { workload: 'saturday-controls-v1', revisions: ENGINES, executors: ['dispatch'], repeat: true },
    { workload: 'film-room-controls-v1', revisions: [...ENGINES, ...HIST], executors: ['dispatch'], repeat: true }],
  tier1: [{ workload: 'historical-1000-v1', revisions: [...HIST, ...ENGINES], executors: ['dispatch'], repeat: true }],
  tier2: [{ workload: 'mobile-matrix-v1', revisions: [...ENGINES, 'H1-ordinary-2e8b5a5c'], executors: ['dispatch'] },
    { workload: 'mobile-matrix-current-v1', revisions: ENGINES, executors: ['dispatch'] }],
  tier3: [{ workload: 'special-teams-v1', revisions: ENGINES, executors: ['dispatch'], repeat: true }],
  tier4: [{ workload: 'playable-full-game-smoke-v1', revisions: ENGINES, executors: ['dispatch'], repeat: true }],
  executors: [{ workload: 'mobile-matrix-v1', revisions: ENGINES, executors: ['split', 'unified'] },
    { workload: 'historical-1000-v1', revisions: ENGINES, executors: ['split', 'unified'] }],
};
PLANS.tests = [{ workload: 'test-scenarios-v1', revisions: ENGINES, executors: ['dispatch'], repeat: true }];
PLANS.all = [...PLANS.tier0, ...PLANS.tier1, ...PLANS.tier3, ...PLANS.tier4, ...PLANS.tier2, ...PLANS.executors];
const plan = PLANS[args.plan] ?? JSON.parse(fs.readFileSync(args.plan, 'utf8'));

const arms = [], dedupe = [];
for (const p of plan) {
  await freeze(p.workload);
  for (const ex of p.executors) {
    const seen = new Map();
    for (const label of p.revisions) {
      const prov = snapshot(label);
      const key = ENGINE_ONLY.has(p.workload) ? prov.trees.engine : `${prov.trees.engine}:${prov.trees.web}`;
      if (seen.has(key)) { dedupe.push({ workload: p.workload, executor: ex, label, runs_as: seen.get(key), shared_tree: key, basis: ENGINE_ONLY.has(p.workload) ? 'engine tree' : 'engine+web trees' }); continue; }
      seen.set(key, label);
      arms.push({ workload: p.workload, label, executor: ex, repeat: !!p.repeat });
    }
  }
}
fs.mkdirSync(out, { recursive: true });
const dedupeFile = path.join(out, 'dedupe.json');
const priorDedupe = fs.existsSync(dedupeFile) ? JSON.parse(fs.readFileSync(dedupeFile, 'utf8')) : [];
const merged = [...priorDedupe.filter((d) => !dedupe.some((x) => x.workload === d.workload && x.executor === d.executor && x.label === d.label)), ...dedupe];
writeJson(dedupeFile, merged);
const status = arms.map((a) => ({ ...a, state: 'planned' }));
const statusFile = path.join(out, `plan-${args.plan.replace(/\W/g, '_')}.json`);
const save = () => writeJson(statusFile, { plan: args.plan, jobs, arms: status, dedupe });
save();

let next = 0;
async function worker() {
  while (next < status.length) {
    const a = status[next++];
    a.state = 'attempted'; a.started = new Date().toISOString(); save();
    const log = path.join(out, 'logs', `${a.workload}__${a.label}@${a.executor}.log`);
    fs.mkdirSync(path.dirname(log), { recursive: true });
    const code = await new Promise((res) => {
      const child = spawn(process.execPath, ['--import', './scripts/benchmark/preload.mjs', 'scripts/benchmark/execute.mjs', '--rev', a.label, '--workload', a.workload, '--out', out, '--executor', a.executor, ...(a.repeat ? ['--repeat'] : [])],
        { cwd: REPO, stdio: ['ignore', fs.openSync(log, 'a'), fs.openSync(log, 'a')] });
      child.on('exit', res);
    });
    a.state = code === 0 ? 'completed' : 'blocked'; a.exit = code; a.finished = new Date().toISOString(); save();
    console.log(`${a.state} ${a.workload} ${a.label}@${a.executor}`);
  }
}
await Promise.all(Array.from({ length: jobs }, worker));
