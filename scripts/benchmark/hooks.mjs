// Module hooks for benchmark processes (registered by preload.mjs).
// 1. Every evaluated .js/.mjs module appends its own URL to
//    globalThis.__benchLoadedSync (synchronous, in the main thread), so the
//    record of the actually loaded engine cannot lose entries.
// 2. engine/rng.js draws are observed. The computed value and the return
//    path are unchanged; a missing anchor is reported, never skipped.
// BENCH_BARE=1 disables both (instrumentation check).
const ORIGINAL = 'return ((t ^ (t >>> 14)) >>> 0) / 4294967296;';
const OBSERVED = 'const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296; globalThis.__gridironRngTrace?.push(seed, value); return value;';
export async function load(url, context, nextLoad) {
  const loaded = await nextLoad(url, context);
  if (process.env.BENCH_BARE || !url.startsWith('file:') || !/\.m?js$/.test(url) || url.includes('/scripts/benchmark/')) return loaded;
  let text = typeof loaded.source === 'string' ? loaded.source : new TextDecoder().decode(loaded.source);
  if (url.endsWith('/engine/rng.js'))
    text = text.includes(ORIGINAL) ? text.replace(ORIGINAL, OBSERVED) + '\n;globalThis.__benchRngStatus = "observed";\n' : text + '\n;globalThis.__benchRngStatus = "anchor-missing";\n';
  text += '\n;globalThis.__benchLoadedSync?.add(import.meta.url);\n';
  return { ...loaded, source: text, shortCircuit: true };
}
