#!/usr/bin/env node
// Freeze a workload's complete scenario inputs once. Usage:
//   node scripts/benchmark/freeze.mjs WORKLOAD...
// Writes $BENCH_CACHE/inputs/<workload>/{scenarios.jsonl.gz,shared.json.gz,manifest.json}.
// An existing frozen workload is never rebuilt; a rebuild that would produce
// different bytes is refused (immutability check).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { CACHE, canonical, sha256, writeJsonlGz, writeJson, readJson } from './lib.mjs';
import { WORKLOADS } from './workloads.mjs';
import { snapshot } from './snapshot.mjs';

export const inputDir = (w) => path.join(CACHE, 'inputs', w);

export async function freeze(name) {
  const w = WORKLOADS[name];
  if (!w) throw new Error(`unknown workload ${name}; known: ${Object.keys(WORKLOADS).join(', ')}`);
  for (const l of ['X-frozen-fixtures-1cb375c6', 'M1-mobile-candidate-07c2f44', 'G-current-main-dev-2026-12-16', 'P1-pilot-before-ed9b6728', 'C-previous-main']) snapshot(l);
  const built = await w.build();
  const scenarios = built.scenarios.map((s) => ({ ...s, workload: name, scenario_sha256: sha256({ adapter: s.adapter, input: s.input, shared: built.shared ? sha256(built.shared) : null }) }));
  if (new Set(scenarios.map((s) => s.id)).size !== scenarios.length) throw new Error(`${name}: duplicate scenario ids`);
  const digest = sha256(scenarios.map((s) => [s.id, s.scenario_sha256]));
  const dir = inputDir(name), manifestFile = path.join(dir, 'manifest.json');
  if (fs.existsSync(manifestFile)) {
    const old = readJson(manifestFile);
    if (old.scenario_digest !== digest) throw new Error(`${name}: frozen inputs exist with digest ${old.scenario_digest}; this build gives ${digest}. Version the workload instead.`);
    return old;
  }
  writeJsonlGz(path.join(dir, 'scenarios.jsonl.gz'), scenarios);
  if (built.shared) fs.writeFileSync(path.join(dir, 'shared.json.gz'), zlib.gzipSync(canonical(built.shared), { level: 9 }));
  const manifest = { schema: 'gridiron.benchmark-scenarios.v1', workload: name, tier: w.tier, description: w.description, frozen_at: new Date().toISOString(),
    count: scenarios.length, scenario_digest: digest, adapters: [...new Set(scenarios.map((s) => s.adapter))], verification: built.verification,
    scenarios_file_sha256: sha256(fs.readFileSync(path.join(dir, 'scenarios.jsonl.gz'))), node: process.version,
    index: scenarios.map((s) => ({ id: s.id, sha: s.scenario_sha256, meta: s.meta })) };
  writeJson(manifestFile, manifest);
  return manifest;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const name of process.argv.slice(2)) { const m = await freeze(name); console.log(`${name}: ${m.count} scenarios digest=${m.scenario_digest.slice(0, 16)} ${JSON.stringify(m.verification).slice(0, 200)}`); }
}
