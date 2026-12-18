// Source-level observation around the repository's existing RNG implementation.
// The computed value and return path are unchanged.
export async function load(url, context, nextLoad) {
  const loaded = await nextLoad(url, context);
  if (!url.endsWith('/engine/rng.js')) return loaded;
  const source = typeof loaded.source === 'string' ? loaded.source : new TextDecoder().decode(loaded.source);
  const original = 'return ((t ^ (t >>> 14)) >>> 0) / 4294967296;';
  const observed = 'const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296; globalThis.__gridironRngTrace?.push({ seed, value }); return value;';
  if (!source.includes(original)) throw new Error(`RNG instrumentation anchor not found in ${url}`);
  return { ...loaded, source: source.replace(original, observed), shortCircuit: true };
}
