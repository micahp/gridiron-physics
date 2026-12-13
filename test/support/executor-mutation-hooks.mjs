// Gate A mutation: Node module hooks that replace one shared executor's result
// with an exception. Used only by test/play-gate-a.mjs; never loaded by the game.
const TARGETS = {
  pass: { file: '/engine/autonomous/passing.js', name: 'startLivePass', kind: 'play' },
  run: { file: '/engine/autonomous-run.js', name: 'startInsideZone', kind: 'play' },
  special: { file: '/engine/autonomous/special-teams.js', name: 'simulateAutonomousSpecialTeams', kind: 'call' }
};
let target = null;
export function initialize(data) { target = TARGETS[data?.mutate] ?? null; }
export async function resolve(specifier, context, next) {
  const r = await next(specifier, context);
  if (!target || !r.url.startsWith('file:')) return r;
  const u = new URL(r.url);
  if (u.pathname.endsWith(target.file) && !u.search) return { ...r, url: u.href + '?gate-a-mutant', shortCircuit: true };
  return r;
}
export async function load(url, context, next) {
  if (!target || !url.endsWith('?gate-a-mutant')) return next(url, context);
  const real = JSON.stringify(url.replace('?gate-a-mutant', '?real'));
  const message = JSON.stringify(`GATE-A MUTATION: ${target.name} result replaced with an exception`);
  const body = target.kind === 'play'
    ? `export function ${target.name}(...a){const p=real.${target.name}(...a);p.result=()=>{throw new Error(${message});};return p;}`
    : `export function ${target.name}(){throw new Error(${message});}`;
  return { format: 'module', shortCircuit: true,
    source: `export * from ${real};\nimport * as real from ${real};\n${body}\n` };
}
