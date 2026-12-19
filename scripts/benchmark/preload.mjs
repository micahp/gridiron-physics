// Benchmark process preload: --import ./scripts/benchmark/preload.mjs
// globalThis.__benchLoadedSync: URLs of every evaluated module (hooks.mjs).
// globalThis.__gridironRngTrace: RNG draws as [seed, value, seed, value, ...].
// globalThis.__benchMathRandom: Math.random calls (an engine source of
// nondeterminism), counted without changing any returned value.
import { register } from 'node:module';

globalThis.__gridironRngTrace = [];
globalThis.__benchLoadedSync = new Set();
register('./hooks.mjs', import.meta.url);

globalThis.__benchMathRandom = 0;
if (!process.env.BENCH_BARE) {
  const random = Math.random;
  Math.random = function () { globalThis.__benchMathRandom++; return random(); };
}
