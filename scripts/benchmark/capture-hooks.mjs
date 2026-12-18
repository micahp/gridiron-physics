// Module hooks for test capture (capture-preload.mjs). Each engine entry point
// is wrapped by appended code: the same function runs with the same arguments
// and its return value is passed through. The wrapper records the entry name,
// the seed and a copy of the input, so a test's scenarios become replayable.
const ENTRIES = {
  '/engine/autonomous/simulator.js': ['simulateAutonomousPlay', 'simulateSplitScrimmage', 'simulateUnifiedScrimmage', 'simulatePhysicalActionScrimmage', 'simulateLocalPossessionScrimmage', 'startUnifiedSnap'],
  '/engine/autonomous/special-teams.js': ['simulateAutonomousSpecialTeams'],
};
const RNG_ORIGINAL = 'return ((t ^ (t >>> 14)) >>> 0) / 4294967296;';
const RNG_OBSERVED = 'const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296; globalThis.__benchCapture?.rng(seed); return value;';
export async function load(url, context, nextLoad) {
  const loaded = await nextLoad(url, context);
  if (!url.startsWith('file:')) return loaded;
  const key = Object.keys(ENTRIES).find((k) => url.endsWith(k));
  const isRng = url.endsWith('/engine/rng.js'), isWorld = url.endsWith('/engine/world.js');
  if (!key && !isRng && !isWorld) return loaded;
  let text = typeof loaded.source === 'string' ? loaded.source : new TextDecoder().decode(loaded.source);
  if (isRng) text = text.includes(RNG_ORIGINAL) ? text.replace(RNG_ORIGINAL, RNG_OBSERVED) : text + '\nglobalThis.__benchCapture?.note("rng anchor missing");\n';
  if (isWorld) text += '\n;{const __s=World.prototype.step;World.prototype.step=function(...a){globalThis.__benchCapture?.tick(this);return __s.apply(this,a);};}\n';
  if (key) for (const name of ENTRIES[key])
    if (new RegExp(`export\\s+(async\\s+)?function\\*?\\s+${name}\\b`).test(text))
      text += `\n;{const __o=${name};${name}=function(...a){globalThis.__benchCapture?.call(${JSON.stringify(name)},a[0]);return __o.apply(this,a);};}\n`;
  return { ...loaded, source: text, shortCircuit: true };
}
