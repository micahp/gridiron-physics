#!/usr/bin/env node
// Offline driver inside the portable package (run.sh). Same arms as the
// recorded run (expected/digests.jsonl), narrowed by --workload, --rev,
// --executor; --shard I/N splits every arm's scenarios across machines.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO, CACHE } from './lib.mjs';

const [outArg, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const out = path.resolve(outArg), jobs = Number(opt.jobs ?? 2);
const arms = new Map();
for (const line of fs.readFileSync(path.join(CACHE, 'expected/digests.jsonl'), 'utf8').split('\n').filter(Boolean)) {
  const e = JSON.parse(line); arms.set(`${e.workload}|${e.label}|${e.executor}`, e);
}
const todo = [...arms.values()].filter((a) => (!opt.workload || a.workload === opt.workload) && (!opt.rev || a.label === opt.rev) && (!opt.executor || a.executor === opt.executor));
const repeatable = new Set(['historical-1000-v1', 'special-teams-v1', 'runner-state-witness-v1', 'saturday-controls-v1', 'film-room-controls-v1', 'playable-full-game-smoke-v1', 'test-scenarios-v1']);
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(CACHE, 'expected/dedupe.json'), path.join(out, 'dedupe.json'));
let i = 0;
await Promise.all(Array.from({ length: jobs }, async () => {
  while (i < todo.length) {
    const a = todo[i++];
    const code = await new Promise((res) => spawn(process.execPath, ['--import', path.join(REPO, 'scripts/benchmark/preload.mjs'), path.join(REPO, 'scripts/benchmark/execute.mjs'),
      '--rev', a.label, '--workload', a.workload, '--executor', a.executor, '--out', out, ...(opt.shard ? ['--shard', opt.shard] : []), ...(repeatable.has(a.workload) ? ['--repeat'] : [])],
      { cwd: REPO, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, BENCH_CACHE: CACHE } }).on('exit', res));
    console.log(`${code === 0 ? 'completed' : 'blocked'} ${a.workload} ${a.label}@${a.executor}`);
  }
}));
