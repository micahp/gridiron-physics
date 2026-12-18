#!/usr/bin/env node
// Universal test and scenario inventory.
//   node scripts/benchmark/inventory.mjs --rev LABEL --out DIR [--runtime] [--only a,b] [--jobs 2]
// Static part: every file under test/ is discovered and classified (helper,
// deterministic, stochastic, search, integration, browser, python, shell).
// Runtime part (--runtime): each Node test file runs in the revision's tree
// under capture-preload.mjs, which records the engine entry calls it makes,
// their seeds and complete inputs, World instances, RNG seeds and Math.random.
// A file with no seed reference is not assumed deterministic, and a passing
// file is not assumed to exercise any behavior: the runtime columns say.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, execFileSync } from 'node:child_process';
import { REPO, CACHE, revision, treeDir, writeJson } from './lib.mjs';
import { snapshot } from './snapshot.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] === undefined ? true : all[i + 1]]] : a), []));
const rev = revision(args.rev ?? 'G-current-main-dev-2026-12-16');
snapshot(rev.label);
// --root runs in a full clean checkout of the same commit (tests that read docs/ or other top-level paths).
const root = args.root ? path.resolve(args.root) : treeDir(rev.sha), out = path.resolve(args.out);
if (args.root) {
  const head = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (head !== rev.sha || execFileSync('git', ['-C', root, 'status', '--porcelain'], { encoding: 'utf8' }).trim()) throw new Error(`--root ${root} is not a clean checkout of ${rev.sha}`);
}
fs.mkdirSync(path.join(out, 'capture'), { recursive: true });

const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'fixtures' ? [] : walk(`${d}/${e.name}`)) : /\.(mjs|js|py|sh)$/.test(e.name) ? [`${d}/${e.name}`] : []);
const files = walk('test').sort();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const ciYml = fs.existsSync(path.join(root, '.github')) ? '' : execFileSync('git', ['-C', REPO, 'show', `${rev.sha}:.github/workflows/execution-modes.yml`], { encoding: 'utf8' });
const commands = (f) => Object.entries(pkg.scripts ?? {}).filter(([, c]) => c.includes(f)).map(([n]) => n);
const fixtureRefs = (src) => [...new Set([...src.matchAll(/fixtures\/([\w.-]+\.json)/g)].map((m) => m[1]))];

function classify(file, src) {
  const exportsOnly = /^\s*export\s/m.test(src) && !/assert|throw new Error|process\.exit\(1\)|test\(/.test(src);
  const browser = /\.browser\.mjs$/.test(file) || /from ['"]playwright|chromium\.launch/.test(src);
  const kind = file.endsWith('.py') ? 'python' : file.endsWith('.sh') ? 'shell' : browser ? 'browser' : exportsOnly ? 'helper'
    : /for\s*\(\s*(let|const)\s+seed\b|FIND_SEEDS|seedSearch|searchSeeds|for\s*\(let s\s*=/.test(src) ? 'search'
    : /spawn\(|fetch\(|createServer|listen\(/.test(src) ? 'integration' : 'unit-or-scenario';
  const seedLines = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /\bseed\b|\.seed\b|seed=|FIND_SEEDS/i.test(l));
  const seedValues = [...new Set([...src.matchAll(/\bseed\s*[:=]\s*['"]?([A-Za-z0-9_-]+)/gi)].map((m) => m[1]).filter((v) => !['seed', 'undefined', 'null'].includes(v)))];
  const mechanisms = [];
  for (const [re, m] of [[/pass|throw|catch|receiver|route|qb|quarterback|progression|sack/i, 'passing-receiving'], [/run|rush|zone|gap|pitch|sweep|power|handoff|runner|carrier/i, 'running'],
    [/block|protection|double.team|combination/i, 'offensive-line'], [/tackle|pursuit|coverage|defens|front|contain/i, 'defense'], [/kick|punt|field.goal|special|return|muff|touchback/i, 'special-teams'],
    [/contact|momentum|collision|overlap|physics|possession|fumble|boundary|safety|clock|rule/i, 'shared-physics-rules'], [/film|historical|replay|what-if|prototype/i, 'film-room'], [/playable|saturday|play-gate|play-/i, 'playable']])
    if (re.test(file) || re.test(src.slice(0, 1500))) mechanisms.push(m);
  return { kind, seed_reference_count: seedLines.length, seed_values_static: seedValues, direct_rng_api: /Math\.random|from\s+['"][^'"]*\/rng(?:\.js)?['"]/.test(src),
    assertion_count: (src.match(/\bassert(\.\w+)?\(|\bok\(|\bequal\(|throw new Error/g) ?? []).length,
    negative_control_hint: /negative|control|must not|should not|never/i.test(src), mechanisms };
}

const rows = files.map((f) => {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const name = path.basename(f);
  return { id: f, path: f, ...classify(f, src), fixtures: fixtureRefs(src), test_commands: commands(f), in_ci_workflow: ciYml.includes(name),
    history: execFileSync('git', ['-C', REPO, 'log', '-n', '5', '--format=%h %cs %s', rev.sha, '--', f], { encoding: 'utf8' }).trim().split('\n').filter(Boolean) };
});

async function runOne(row) {
  const capFile = path.join(out, 'capture', row.path.replaceAll('/', '__') + '.json');
  const t0 = Date.now();
  const code = await new Promise((res) => {
    const child = spawn(process.execPath, ['--import', path.join(REPO, 'scripts/benchmark/capture-preload.mjs'), ...(/node --test [^&]*/.test(row.test_commands.map((c) => pkg.scripts[c]).join(' ')) && pkg.scripts['test:physics']?.includes(row.path) ? ['--test'] : []), row.path],
      { cwd: root, env: { ...process.env, BENCH_CAPTURE_OUT: capFile }, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = ''; child.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
    const timer = setTimeout(() => child.kill('SIGKILL'), Number(args.timeout ?? 900) * 1000);
    child.on('exit', (c, sig) => { clearTimeout(timer); row.runtime_stderr_tail = err.split('\n').filter((l) => !/ExperimentalWarning|--trace-warnings/.test(l)).slice(-4).join(' | ').slice(0, 600); res(sig ? `signal:${sig}` : c); });
  });
  row.runtime = { exit: code, wall_s: Math.round((Date.now() - t0) / 100) / 10 };
  if (fs.existsSync(capFile)) {
    const cap = JSON.parse(fs.readFileSync(capFile, 'utf8'));
    fs.writeFileSync(capFile + '.gz', zlib.gzipSync(JSON.stringify(cap))); fs.rmSync(capFile);
    Object.assign(row.runtime, { entry_calls: cap.calls, worlds: cap.worlds, ticks: cap.ticks, rng_draws: cap.rng_draws, rng_base_seeds: cap.rng_base_seeds.slice(0, 50), rng_base_seed_count: cap.rng_base_seed_count,
      math_random_calls: cap.math_random_calls, inputs_kept: cap.inputs_kept, inputs_truncated: cap.inputs_truncated, notes: cap.notes });
  } else row.runtime.capture = 'missing';
}

if (args.runtime) {
  const only = args.only ? new Set(String(args.only).split(',')) : null;
  const queue = rows.filter((r) => ['unit-or-scenario', 'search', 'integration'].includes(r.kind) && (!only || only.has(r.path)));
  let i = 0;
  await Promise.all(Array.from({ length: Number(args.jobs ?? 2) }, async () => { while (i < queue.length) { const r = queue[i++]; await runOne(r); console.error(`${r.path} exit=${r.runtime.exit} ${r.runtime.wall_s}s worlds=${r.runtime.worlds ?? '-'}`); } }));
}

// Re-running a subset (--only) updates those rows in an existing inventory.
const prevFile = path.join(out, 'test-inventory.json');
if (args.only && fs.existsSync(prevFile)) {
  const prev = new Map(JSON.parse(fs.readFileSync(prevFile, 'utf8')).tests.map((t) => [t.path, t]));
  for (const r of rows) if (!r.runtime && prev.get(r.path)?.runtime) { r.runtime = prev.get(r.path).runtime; r.runtime_root = prev.get(r.path).runtime_root; }
}
for (const r of rows) if (r.runtime && !r.runtime_root) r.runtime_root = args.root ? 'full checkout' : 'benchmark tree (engine, web, test, scripts, top-level files)';
// Coverage disposition: every file gets one.
for (const r of rows) {
  const rt = r.runtime;
  r.determinism = r.kind === 'helper' ? 'helper (no assertions of its own)' : !rt ? 'not run in Node capture' : rt.math_random_calls > 0 ? 'NONDETERMINISTIC SOURCE: calls Math.random' : (rt.rng_draws ?? 0) > 0 || rt.worlds > 0 ? 'seeded engine (deterministic by seed)' : 'no engine RNG or World observed';
  r.disposition = r.kind === 'helper' ? 'helper: covered through the tests that import it'
    : r.kind === 'browser' ? 'browser: runs in CI playable-browser / autonomous-browser jobs; not captured in Node'
    : r.kind === 'python' || r.kind === 'shell' ? `${r.kind}: static entry only`
    : !rt ? 'not executed by this inventory run'
    : rt.exit !== 0 ? `EXECUTED, FAILED (exit ${rt.exit})`
    : rt.inputs_kept > 0 ? 'executed: engine scenarios captured and replayable (test-scenarios workload)'
    : rt.worlds > 0 ? 'executed: drives World/executors through a path without a captured entry (stepped, Saturday, Film Room or Playable)'
    : 'executed: no engine simulation observed (static, schema or data check)';
}
const totals = {}; for (const r of rows) { totals[r.kind] = (totals[r.kind] ?? 0) + 1; }
const dispositions = {}; for (const r of rows) { const k = r.disposition.split(':')[0]; dispositions[k] = (dispositions[k] ?? 0) + 1; }
writeJson(path.join(out, 'test-inventory.json'), { schema: 'gridiron.test-inventory.v2', revision: rev, node: process.version, generated: new Date().toISOString(),
  files: rows.length, kinds: totals, dispositions, legacy_static_classification_at_523823a: { likely_seed_dependent: 62, seed_reference_review: 15, no_seed_reference_found: 75, files: 152 }, tests: rows });
console.log(JSON.stringify({ files: rows.length, kinds: totals, dispositions }));
