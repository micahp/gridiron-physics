#!/usr/bin/env node
// Behavioral difference engine and per-seed database.
//   node scripts/benchmark/analyze.mjs RUN_DIR            -> RUN_DIR/benchmark.sqlite
//   node scripts/benchmark/analyze.mjs RUN_DIR BASE HEAD  -> also prints that pair
// Every matched pair (same workload, executor, scenario id and frozen input
// hash) gets one primary status and separate eligibility and correctness
// deltas. A lost condition is reported as lost, never as a harmless migration.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { readJsonl, registry, revision, CACHE } from './lib.mjs';
import { derive } from './derive.mjs';

export const STATUSES = ['UNCHANGED', 'BEHAVIOR_CHANGED', 'INPUT_MISMATCH', 'UNSUPPORTED', 'EXECUTION_FAILURE', 'NONDETERMINISTIC', 'UNVERIFIED'];

export function listArms(runDir) {
  const arms = [];
  for (const workload of fs.readdirSync(runDir).filter((d) => fs.existsSync(path.join(CACHE, 'inputs', d, 'manifest.json'))))
    for (const dir of fs.readdirSync(path.join(runDir, workload))) {
      const [label, executor, bare] = dir.split('@');
      arms.push({ workload, label, executor, bare: bare === 'bare', dir: path.join(runDir, workload, dir) });
    }
  const dedupe = fs.existsSync(path.join(runDir, 'dedupe.json')) ? JSON.parse(fs.readFileSync(path.join(runDir, 'dedupe.json'), 'utf8')) : [];
  for (const d of dedupe) {
    const src = arms.find((a) => a.workload === d.workload && a.executor === d.executor && a.label === d.runs_as && !a.bare);
    if (src) arms.push({ ...src, label: d.label, dedupe_of: d.runs_as, shared_tree: d.shared_tree });
  }
  return arms;
}

const inputsCache = new Map();
export function scenarios(workload) {
  if (!inputsCache.has(workload)) inputsCache.set(workload, new Map(readJsonl(path.join(CACHE, 'inputs', workload, 'scenarios.jsonl.gz')).map((s) => [s.id, s])));
  return inputsCache.get(workload);
}

export function loadArm(arm) {
  const rows = fs.readdirSync(arm.dir).filter((f) => f.startsWith('part-')).flatMap((f) => readJsonl(path.join(arm.dir, f)));
  const sc = scenarios(arm.workload);
  return new Map(rows.map((r) => { const s = sc.get(r.id); return [r.id, { ...r, derived: derive(r, s?.input, s?.meta) }]; }));
}

const typeCounts = (ev) => ev.reduce((m, e) => ((m[e.type] = (m[e.type] ?? 0) + 1), m), {});
const evKey = (e) => JSON.stringify(e);

/** Compare one matched execution pair. */
export function comparePair(a, b) {
  const out = { id: (a ?? b).id, labels: [] };
  if (!a || !b) return { ...out, status: 'UNVERIFIED', note: !a ? 'base not executed' : 'head not executed' };
  if (a.scenario_sha256 !== b.scenario_sha256 || a.input_mismatch || b.input_mismatch) return { ...out, status: 'INPUT_MISMATCH' };
  if (a.status === 'unsupported' || b.status === 'unsupported') return { ...out, status: 'UNSUPPORTED', note: [a.unsupported && `base: ${a.unsupported}`, b.unsupported && `head: ${b.unsupported}`].filter(Boolean).join('; '),
    labels: a.status !== b.status ? [a.status === 'unsupported' ? 'CAPABILITY_GAINED' : 'CAPABILITY_LOST'] : [] };
  if (a.status === 'execution_failure' || b.status === 'execution_failure') return { ...out, status: 'EXECUTION_FAILURE', note: (b.error ?? a.error ?? '').slice(0, 300),
    labels: a.status !== b.status ? [a.status === 'execution_failure' ? 'FAILURE_RECOVERED' : 'FAILURE_INTRODUCED'] : [] };
  if (a.repeat?.identical === false || b.repeat?.identical === false) out.labels.push('NONDETERMINISTIC');
  const same = a.result_sha256 === b.result_sha256 && a.tick_digest?.at(-1) === b.tick_digest?.at(-1) && a.rng?.digest === b.rng?.digest;
  out.status = out.labels.includes('NONDETERMINISTIC') ? 'NONDETERMINISTIC' : same ? 'UNCHANGED' : 'BEHAVIOR_CHANGED';
  if (a.executor_actual !== b.executor_actual) { out.labels.push('EXECUTOR_CHANGED'); out.executor_change = `${a.executor_actual} -> ${b.executor_actual}`; }
  // Eligibility and correctness are separate dimensions.
  const ca = a.derived.conditions, cb = b.derived.conditions, aa = a.derived.assertions, ab = b.derived.assertions;
  out.conditions_gained = Object.keys(cb).filter((k) => cb[k] === true && ca[k] !== true);
  out.conditions_lost = Object.keys(ca).filter((k) => ca[k] === true && cb[k] !== true);
  out.assertions_regressed = Object.keys(ab).filter((k) => aa[k] === true && ab[k] === false);
  out.assertions_recovered = Object.keys(ab).filter((k) => aa[k] === false && ab[k] === true);
  out.assertions_failing_head = Object.keys(ab).filter((k) => ab[k] === false);
  if (out.conditions_gained.length) out.labels.push('CONDITION_GAINED');
  if (out.conditions_lost.length) out.labels.push('CONDITION_LOST');
  if (out.assertions_regressed.length) out.labels.push('ASSERTION_REGRESSION');
  if (out.assertions_recovered.length) out.labels.push('ASSERTION_RECOVERED');
  if (out.status === 'UNCHANGED') return out;
  // First observed divergence (blocks of tick_block ticks; detail.mjs resolves single ticks).
  const da = a.tick_digest ?? [], db = b.tick_digest ?? [];
  const bi = da.findIndex((h, i) => h !== db[i]);
  out.first_tick_block = bi >= 0 ? bi : da.length !== db.length ? Math.min(da.length, db.length) : null;
  out.first_tick_range = out.first_tick_block === null ? null : [out.first_tick_block * a.tick_block, (out.first_tick_block + 1) * a.tick_block - 1];
  out.ticks = [a.ticks, b.ticks];
  const ea = a.events ?? [], eb = b.events ?? [];
  let ei = ea.findIndex((e, i) => evKey(e) !== evKey(eb[i] ?? null));
  if (ei < 0 && ea.length !== eb.length) ei = Math.min(ea.length, eb.length);
  if (ei >= 0) {
    const pick = (e) => e && { type: e.type, t: e.t ?? null, player: e.player_id ?? e.carrier_id ?? e.by ?? e.defender_id ?? e.blocker_id ?? e.to ?? null, assignment: e.assignment ?? null };
    out.first_event = { index: ei, base: pick(ea[ei]), head: pick(eb[ei]) };
    const dec = (e) => e?.type === 'decision';
    const di = ea.findIndex((e, i) => dec(e) && evKey(e) !== evKey(eb[i] ?? null));
    if (di >= 0) out.first_decision = { index: di, base: pick(ea[di]), head: pick(eb[di]) };
  }
  const ra = a.rng?.blocks ?? [], rb = b.rng?.blocks ?? [];
  const ri = ra.findIndex((h, i) => h !== rb[i]);
  out.first_rng_block = ri >= 0 ? ri : ra.length !== rb.length ? Math.min(ra.length, rb.length) : null;
  out.rng_draws = [a.rng?.draws ?? null, b.rng?.draws ?? null];
  const ta = typeCounts(ea), tb = typeCounts(eb);
  out.event_types_added = Object.keys(tb).filter((k) => !ta[k]);
  out.event_types_removed = Object.keys(ta).filter((k) => !tb[k]);
  out.event_count_delta = Object.fromEntries([...new Set([...Object.keys(ta), ...Object.keys(tb)])].map((k) => [k, (tb[k] ?? 0) - (ta[k] ?? 0)]).filter(([, v]) => v));
  const ma = a.derived.metrics, mb = b.derived.metrics;
  out.metric_changes = Object.fromEntries(Object.keys({ ...ma, ...mb }).filter((k) => JSON.stringify(ma[k]) !== JSON.stringify(mb[k])).map((k) => [k, [ma[k] ?? null, mb[k] ?? null]]));
  out.outcome = [a.result, b.result].map((r) => r && { yards: r.yards_gained ?? r.return_yards ?? null, event: r.event ?? r.result ?? null, td: r.is_touchdown ?? (r.scoring === 'touchdown'), possession: r.possession_team ?? r.recovery_team ?? null });
  return out;
}

export function compareArms(A, B) {
  const ids = [...new Set([...A.keys(), ...B.keys()])];
  return ids.map((id) => comparePair(A.get(id), B.get(id)));
}

function build(runDir, preferred = []) {
  const file = path.join(runDir, 'benchmark.sqlite');
  fs.rmSync(file, { force: true });
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE arms(workload, label, executor, bare, commit_sha, engine_tree, web_tree, loaded_engine_digest, node, rows, dedupe_of, wall_ms, peak_rss_kib, rng_instrumentation, foreign_modules);
    CREATE TABLE executions(workload, label, executor, bare, id, scenario_sha, status, executor_actual, wall_ms, ticks, rng_draws, math_random, result_sha, final_digest, rng_digest, repeat_identical, error, unsupported, meta, metrics, conditions, assertions);
    CREATE TABLE comparisons(workload, executor, base, head, id, status, labels, executor_change, first_tick_block, first_tick_range, first_event, first_decision, first_rng_block, event_types_added, event_types_removed, event_count_delta, conditions_gained, conditions_lost, assertions_regressed, assertions_recovered, assertions_failing_head, metric_changes, outcome, note);
    CREATE INDEX ex_key ON executions(workload, label, executor, id); CREATE INDEX cmp_key ON comparisons(workload, executor, base, head, status);`);
  const insA = db.prepare('INSERT INTO arms VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  const insE = db.prepare('INSERT INTO executions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  const insC = db.prepare('INSERT INTO comparisons VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  const allArms = listArms(runDir), loaded = new Map();
  const get = (arm) => { const k = arm.dir; if (!loaded.has(k)) loaded.set(k, loadArm(arm)); return loaded.get(k); };
  const J = (v) => (v === undefined || v === null ? null : JSON.stringify(v));
  // One workload at a time, so only that workload's arms are held in memory.
  for (const wl of [...new Set(allArms.map((a) => a.workload))]) {
    buildWorkload(allArms.filter((a) => a.workload === wl), { insA, insE, insC, J, get, db, preferred });
    loaded.clear(); inputsCache.delete(wl);
  }
  return db;
}

function buildWorkload(arms, { insA, insE, insC, J, get, db, preferred }) {
  db.exec('BEGIN');
  for (const arm of arms) {
    const meta = fs.readdirSync(arm.dir).filter((f) => /^arm-\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(arm.dir, f), 'utf8')));
    const probe = fs.existsSync(path.join(arm.dir, 'arm-probe.json')) ? JSON.parse(fs.readFileSync(path.join(arm.dir, 'arm-probe.json'), 'utf8')) : null;
    const m0 = { ...(meta[0] ?? {}), ...(probe ? { loaded_engine_digest: probe.loaded_engine_digest, rng_instrumentation: probe.rng_instrumentation, foreign_modules_loaded: probe.foreign_modules_loaded } : {}) }, rows = get(arm);
    insA.run(arm.workload, arm.label, arm.executor, arm.bare ? 1 : 0, revision(arm.label).sha, m0.provenance?.trees?.engine ?? null, m0.provenance?.trees?.web ?? null, m0.loaded_engine_digest ?? null, m0.runtime?.node ?? null, rows.size,
      arm.dedupe_of ?? null, meta.reduce((s, x) => s + (x.wall_ms ?? 0), 0), Math.max(0, ...meta.map((x) => x.peak_rss_kib ?? 0)), m0.rng_instrumentation ?? null, J(m0.foreign_modules_loaded));
    for (const r of rows.values())
      insE.run(arm.workload, arm.label, arm.executor, arm.bare ? 1 : 0, r.id, r.scenario_sha256, r.status, r.executor_actual ?? null, r.wall_ms ?? null, r.ticks ?? null, r.rng?.draws ?? null, r.math_random_calls ?? null,
        r.result_sha256 ?? null, r.tick_digest?.at(-1) ?? null, r.rng?.digest ?? null, r.repeat ? (r.repeat.identical ? 1 : 0) : null, r.error ?? null, r.unsupported ?? null, J(r.meta), J(r.derived.metrics), J(r.derived.conditions), J(r.derived.assertions));
  }
  // Every pair of registered revisions within (workload, executor), plus executor pairs per revision and bare-vs-instrumented.
  const reg = registry(), order = [...new Set([...preferred, ...reg.revisions.map((r) => r.label)])];
  const groups = new Map();
  for (const a of arms.filter((x) => !x.bare)) { const k = `${a.workload}|${a.executor}`; groups.set(k, [...(groups.get(k) ?? []), a]); }
  const write = (workload, executor, base, head, rows) => { for (const c of rows) insC.run(workload, executor, base, head, c.id, c.status, J(c.labels), c.executor_change ?? null, c.first_tick_block ?? null, J(c.first_tick_range),
    J(c.first_event), J(c.first_decision), c.first_rng_block ?? null, J(c.event_types_added), J(c.event_types_removed), J(c.event_count_delta), J(c.conditions_gained), J(c.conditions_lost), J(c.assertions_regressed),
    J(c.assertions_recovered), J(c.assertions_failing_head), J(c.metric_changes), J(c.outcome), c.note ?? null); };
  for (const [k, list] of groups) {
    const [workload, executor] = k.split('|');
    list.sort((x, y) => order.indexOf(x.label) - order.indexOf(y.label));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) write(workload, executor, list[i].label, list[j].label, compareArms(get(list[i]), get(list[j])));
  }
  const byRev = new Map();
  for (const a of arms.filter((x) => !x.bare)) { const k = `${a.workload}|${a.label}`; byRev.set(k, [...(byRev.get(k) ?? []), a]); }
  for (const [k, list] of byRev) {
    const [workload] = k.split('|');
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++)
      write(workload, `${list[i].executor}~${list[j].executor}`, list[i].label, list[j].label, compareArms(get(list[i]), get(list[j])));
  }
  for (const b of arms.filter((x) => x.bare)) {
    const inst = arms.find((x) => !x.bare && x.workload === b.workload && x.label === b.label && x.executor === b.executor);
    if (!inst) continue;
    // Bare runs have no tick or RNG digests: compare result, events and trajectory only.
    const I = get(inst), B = get(b);
    write(b.workload, `${b.executor}~bare`, b.label, b.label + '@bare', [...B.values()].map((x) => { const y = I.get(x.id);
      return { id: x.id, labels: [], status: !y ? 'UNVERIFIED' : x.status !== y.status ? 'BEHAVIOR_CHANGED' : x.status === 'unsupported' ? 'UNSUPPORTED'
        : x.result_sha256 === y.result_sha256 && x.trajectory_sha256 === y.trajectory_sha256 ? 'UNCHANGED' : 'BEHAVIOR_CHANGED' }; }));
  }
  db.exec('COMMIT');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [runDir, base, head] = process.argv.slice(2);
  const db = build(path.resolve(runDir), base && head ? [revision(base).label, revision(head).label] : []);
  const rows = db.prepare(`SELECT workload, executor, base, head, status, count(*) n FROM comparisons ${base ? 'WHERE base=? AND head=?' : ''} GROUP BY 1,2,3,4,5 ORDER BY 1,2,3,4,5`).all(...(base ? [revision(base).label, revision(head).label] : []));
  for (const r of rows) console.log([r.workload, r.executor, r.base, r.head, r.status, r.n].join('\t'));
}
