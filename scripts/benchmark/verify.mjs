#!/usr/bin/env node
// Reproducibility check: compare a run's records against expected digests.
//   node scripts/benchmark/verify.mjs EXPECTED (digests.jsonl or a RUN_DIR) RUN_DIR
// Per arm: matched, mismatched (with the first ids), missing, extra.
// Status, result hash, final tick digest and RNG digest must all agree.
import fs from 'node:fs';
import path from 'node:path';
import { readJsonl } from './lib.mjs';
import { listArms } from './analyze.mjs';

const [expArg, runArg] = process.argv.slice(2);
const key = (e) => `${e.workload}|${e.label}|${e.executor}`;
function digests(src) {
  if (fs.statSync(src).isFile()) return readJsonl(src);
  return listArms(path.resolve(src)).filter((a) => !a.bare && !a.dedupe_of).flatMap((arm) => fs.readdirSync(arm.dir).filter((f) => f.startsWith('part-'))
    .flatMap((f) => readJsonl(path.join(arm.dir, f)).map((r) => ({ workload: arm.workload, label: arm.label, executor: arm.executor, id: r.id, status: r.status, result_sha256: r.result_sha256 ?? null, final_digest: r.tick_digest?.at(-1) ?? null, rng_digest: r.rng?.digest ?? null }))));
}
const exp = digests(expArg), got = new Map(digests(runArg).map((r) => [`${key(r)}|${r.id}`, r]));
const arms = new Map();
for (const e of exp) {
  const a = arms.get(key(e)) ?? { matched: 0, mismatched: 0, missing: 0, first_mismatch: [] }; arms.set(key(e), a);
  const g = got.get(`${key(e)}|${e.id}`);
  if (!g) { a.missing++; continue; }
  const same = ['status', 'result_sha256', 'final_digest', 'rng_digest'].every((k) => g[k] === e[k]);
  if (same) a.matched++; else { a.mismatched++; if (a.first_mismatch.length < 3) a.first_mismatch.push(e.id); }
}
let tm = 0, tx = 0, tmiss = 0;
for (const [k, a] of arms) { if (a.matched + a.mismatched === 0) continue; tm += a.matched; tx += a.mismatched; tmiss += a.missing; console.log(`${k}\tmatched ${a.matched}\tmismatched ${a.mismatched}\tmissing ${a.missing}${a.first_mismatch.length ? '\t' + a.first_mismatch.join(',') : ''}`); }
console.log(`TOTAL matched ${tm} mismatched ${tx} missing-in-run ${tmiss} (arms not executed are omitted); runtime ${process.version} ${process.platform} ${process.arch}`);
process.exit(tx ? 1 : 0);
