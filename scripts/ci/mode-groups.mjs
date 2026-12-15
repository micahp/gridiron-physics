// Which execution modes a change affects (owner decision 2026-12-12).
// Usage: node scripts/ci/mode-groups.mjs [--github-output] CHANGED_PATH...
// Each mode's dependencies are measured, not listed by hand: the transitive
// closure of static and dynamic imports, literal `new URL(..., import.meta.url)`
// and `fetch(...)` references, and page <script src>, starting from the mode's
// npm suite and pages. A file in more than one mode's closure runs every mode. A file only the shared suite reaches runs the
// shared invariants. A file under engine/, web/,
// data/ or assets/ that no closure reaches still runs every mode, because a
// computed path can hide a dependency from this scan.
import { readFileSync, existsSync, statSync, readdirSync, appendFileSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..');
export const MODES = {
  shared: { suite: 'test:shared', pages: [] },
  film_room: { suite: 'test:mode:film-room', pages: ['index.html', 'film-room.html', 'what-if.html', 'prototype.html'] },
  autonomous: { suite: 'test:mode:autonomous', browser: 'test:autonomous:browser', pages: ['autonomous.html'] },
  playable: { suite: 'test:mode:playable', browser: 'test:playable:browser', pages: ['playable.html','play.html'] },
};
const ALWAYS = /^(package(-lock)?\.json|\.github\/workflows\/execution-modes\.yml|scripts\/ci\/)/;
const FAIL_SAFE = /^(engine|web|data|assets)\//;

const scripts = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts;
function suiteFiles(name, seen = new Set()) {
  if (!scripts[name] || seen.has(name)) return [];
  seen.add(name);
  const cmd = scripts[name], out = [];
  for (const m of cmd.matchAll(/npm run ([\w:-]+)/g)) out.push(...suiteFiles(m[1], seen));
  for (const m of cmd.matchAll(/(?:^|\s)((?:test|scripts)\/[\w./-]+\.m?js)/g)) out.push(m[1]);
  return out;
}

const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|^import\s*['"]([^'"]+)['"]/gm;
const URL_REF = /new URL\(\s*(['"`])([^'"`$]+)/g;
const FETCH = /fetch\(\s*['"]([^'"]+)['"]/g;
const SCRIPT = /<script[^>]*\ssrc=["']([^"']+)["']/g;
function closure(entries) {
  const seen = new Set(), stack = entries.map((e) => resolve(ROOT, e));
  const add = (p) => { if (existsSync(p)) stack.push(p); };
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f) || !existsSync(f)) continue;
    if (statSync(f).isDirectory()) { seen.add(f); for (const c of readdirSync(f)) add(join(f, c)); continue; }
    seen.add(f);
    if (!/\.(m?js|html)$/.test(f)) continue;
    const src = readFileSync(f, 'utf8'), dir = dirname(f);
    for (const m of src.matchAll(IMPORT)) { const s = m[1] || m[2] || m[3]; if (s?.startsWith('.')) add(resolve(dir, s)); }
    // A template literal keeps its literal prefix: `../data/playbooks/${id}` reaches the folder.
    for (const m of src.matchAll(URL_REF)) add(m[1] === '`' ? resolve(dir, m[2].replace(/[^/]*$/, '')) : resolve(dir, m[2]));
    // Pages fetch relative to the document, which is the repository root here.
    for (const m of src.matchAll(FETCH)) if (!/^[a-z]+:/.test(m[1])) add(resolve(ROOT, m[1]));
    if (f.endsWith('.html')) for (const m of src.matchAll(SCRIPT)) if (!/^[a-z]+:/.test(m[1])) add(resolve(dir, m[1]));
  }
  return new Set([...seen].map((f) => relative(ROOT, f)));
}

// A browser test drives the mode's own pages, which are already walked; it
// joins the closure as a leaf so editing it runs the mode. Walking it would
// follow its server root (`new URL('..')`) into the whole repository.
export const CLOSURES = Object.fromEntries(Object.entries(MODES).map(([k, m]) => [k,
  new Set([...closure([...suiteFiles(m.suite), ...m.pages]), ...(m.browser ? suiteFiles(m.browser) : [])])]));
const inside = (set, path) => set.has(path) || [...set].some((d) => path.startsWith(d + '/'));

// shared=true means the shared invariants run; every mode it reaches runs too.
export function classify(paths) {
  const g = Object.fromEntries(Object.keys(MODES).map((k) => [k, false])), why = {};
  for (const p of paths) {
    const modes = Object.keys(MODES).filter((k) => k !== 'shared' && inside(CLOSURES[k], p));
    let hit;
    if (ALWAYS.test(p) || modes.length > 1) hit = Object.keys(MODES);
    else if (modes.length === 1) hit = ['shared', ...modes];
    else if (inside(CLOSURES.shared, p)) hit = ['shared'];
    else if (FAIL_SAFE.test(p)) hit = Object.keys(MODES);
    else hit = [];
    for (const k of hit) g[k] = true;
    why[p] = hit;
  }
  return { groups: g, why };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2), gh = args[0] === '--github-output';
  const { groups, why } = classify(gh ? args.slice(1) : args);
  for (const [p, h] of Object.entries(why)) console.log(`${p}: ${h.join(',') || 'none'}`);
  const lines = Object.entries(groups).map(([k, v]) => `${k}=${v}`);
  console.log(lines.join('\n'));
  if (gh) appendFileSync(process.env.GITHUB_OUTPUT, lines.join('\n') + '\n');
}
