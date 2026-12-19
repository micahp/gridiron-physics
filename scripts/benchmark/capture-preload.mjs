// Test capture preload: node --import .../capture-preload.mjs test/x.mjs
// Writes BENCH_CAPTURE_OUT (JSON) at exit: engine entry calls with seeds and
// input hashes, up to BENCH_CAPTURE_MAX distinct inputs, World instances and
// ticks, RNG seeds drawn from, and Math.random calls.
import { register } from 'node:module';
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const MAX = Number(process.env.BENCH_CAPTURE_MAX ?? 400);
const canonical = (v) => JSON.stringify(v, function (k, x) {
  if (ArrayBuffer.isView(x)) return Array.from(x);
  if (x && typeof x === 'object' && !Array.isArray(x)) return Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]]));
  return x;
});
const cap = { calls: {}, inputs: new Map(), worlds: new WeakSet(), worldCount: 0, ticks: 0, rngSeeds: new Map(), rngDraws: 0, notes: new Set(), mathRandom: 0 };
globalThis.__benchCapture = {
  call(name, input) {
    let json = null, h = null;
    try { json = canonical(input); h = createHash('sha256').update(name + json).digest('hex'); } catch { h = 'unserializable'; }
    const c = (cap.calls[name] ??= { calls: 0, distinct: new Set(), seeds: new Set() });
    c.calls++; c.distinct.add(h); if (input && input.seed !== undefined) c.seeds.add(String(input.seed));
    if (json && !cap.inputs.has(h) && cap.inputs.size < MAX) cap.inputs.set(h, { entry: name, input: JSON.parse(json) });
  },
  tick(w) { if (!cap.worlds.has(w)) { cap.worlds.add(w); cap.worldCount++; } cap.ticks++; },
  rng(seed) { cap.rngDraws++; const k = String(seed); cap.rngSeeds.set(k, (cap.rngSeeds.get(k) ?? 0) + 1); },
  note(s) { cap.notes.add(s); },
};
const random = Math.random;
Math.random = function () { cap.mathRandom++; return random(); };
register('./capture-hooks.mjs', import.meta.url);
process.on('exit', (code) => {
  if (!process.env.BENCH_CAPTURE_OUT) return;
  const baseSeeds = [...cap.rngSeeds.keys()].filter((s) => !s.includes(':'));
  writeFileSync(process.env.BENCH_CAPTURE_OUT, JSON.stringify({
    exit_code: code, calls: Object.fromEntries(Object.entries(cap.calls).map(([k, v]) => [k, { calls: v.calls, distinct_inputs: v.distinct.size, seeds: [...v.seeds].slice(0, 500), seed_count: v.seeds.size }])),
    worlds: cap.worldCount, ticks: cap.ticks, rng_draws: cap.rngDraws, rng_base_seeds: baseSeeds.slice(0, 500), rng_base_seed_count: baseSeeds.length, rng_stream_count: cap.rngSeeds.size,
    math_random_calls: cap.mathRandom, notes: [...cap.notes], inputs_kept: cap.inputs.size, inputs_truncated: Object.values(cap.calls).reduce((s, v) => s + v.distinct.size, 0) > cap.inputs.size,
    inputs: [...cap.inputs.entries()].map(([sha, v]) => ({ sha, ...v })),
  }));
});
