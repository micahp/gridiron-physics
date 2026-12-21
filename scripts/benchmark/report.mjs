#!/usr/bin/env node
// Human-readable benchmark report from RUN_DIR/benchmark.sqlite.
//   node scripts/benchmark/report.mjs RUN_DIR OUT_DIR
// Writes OUT_DIR/REPORT.md, OUT_DIR/summary.svg (light background) and
// OUT_DIR/summary.json. Every number is computed from the database; nothing is
// typed in by hand. Denominators are printed next to every rate.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { registry, writeJson, readJsonl, CACHE } from './lib.mjs';
import { reduce, RECORDED } from './reducers/four-engine-1000.mjs';
import { listArms, loadArm, scenarios } from './analyze.mjs';
import { footballImpact } from './football-impact.mjs';

const [runDir, outDir] = process.argv.slice(2).map((p) => path.resolve(p));
fs.mkdirSync(outDir, { recursive: true });
const db = new DatabaseSync(path.join(runDir, 'benchmark.sqlite'), { readOnly: true });
const reg = registry(), ORDER = reg.revisions.map((r) => r.label), short = (l) => l.startsWith('rev-') ? l.slice(0,16) : l.split('-')[0];
const all = (sql, ...p) => db.prepare(sql).all(...p);
const md = [], summary = {};
const P = (...x) => md.push(...x);
const table = (head, rows) => { P(`| ${head.join(' | ')} |`, `|${head.map((_, i) => (i ? ' ---: ' : ' --- ')).join('|')}|`); for (const r of rows) P(`| ${r.join(' | ')} |`); P(''); };
const pct = (n, d) => (d ? `${((100 * n) / d).toFixed(1)}% (${n}/${d})` : `n/a (0)`);
const f3 = (x) => (x === null || x === undefined || Number.isNaN(x) ? 'n/a' : (Math.round(x * 1000) / 1000).toString());
const median = (xs) => { const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
const mean = (xs) => { const v = xs.filter((x) => Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
function bootCI(diffs, n = 2000) {
  const v = diffs.filter(Number.isFinite); if (v.length < 2) return null;
  let s = 0x9e3779b9; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ms = []; for (let i = 0; i < n; i++) { let a = 0; for (let j = 0; j < v.length; j++) a += v[Math.floor(r() * v.length)]; ms.push(a / v.length); }
  ms.sort((a, b) => a - b); return [ms[Math.floor(0.025 * n)], ms[Math.floor(0.975 * n)]];
}
const byOrder = (a, b) => ORDER.indexOf(a) - ORDER.indexOf(b);

P('# Gridiron engine benchmark', '', `Run: \`${runDir}\`. Generated ${new Date().toISOString()} from \`benchmark.sqlite\` by \`scripts/benchmark/report.mjs\`.`, '');

// 1. Revisions
P('## 1. Revisions', '');
const arms = all('SELECT DISTINCT label, commit_sha, engine_tree, web_tree FROM arms WHERE bare=0');
table(['Label', 'Commit', 'Engine tree', 'Role'], reg.revisions.filter((r) => arms.some((a) => a.label === r.label)).map((r) => {
  const a = arms.find((x) => x.label === r.label); return [r.label, `\`${r.sha.slice(0, 12)}\``, `\`${(a.engine_tree ?? '?').slice(0, 10)}\``, r.role]; }));
const ded = all('SELECT DISTINCT workload, label, dedupe_of FROM arms WHERE dedupe_of IS NOT NULL');
if (ded.length) { P('Deduplicated arms (identical engine tree, same frozen inputs, engine-only adapter; one execution reported under both labels):', ''); for (const d of ded) P(`- ${d.workload}: ${d.label} = ${d.dedupe_of}`); P(''); }

// 2. Accounting
P('## 2. Execution accounting', '', 'Per workload and requested executor. `unsupported` means the revision lacks the entry point or refuses admission; it is never retried on another executor.', '');
const acct = all(`SELECT workload, executor, label, count(*) n, sum(status='complete') complete, sum(status='unsupported') unsupported, sum(status='execution_failure') failed, sum(status NOT IN ('complete','unsupported','execution_failure')) other,
  sum(repeat_identical=1) rep_ok, sum(repeat_identical=0) rep_bad, round(avg(wall_ms),1) ms FROM executions WHERE bare=0 GROUP BY 1,2,3`);
const planned = Object.fromEntries(fs.readdirSync(path.join(CACHE, 'inputs')).map((w) => [w, JSON.parse(fs.readFileSync(path.join(CACHE, 'inputs', w, 'manifest.json'), 'utf8')).count]));
table(['Workload', 'Executor', 'Revision', 'Planned', 'Recorded', 'Complete', 'Unsupported', 'Failed', 'Other status', 'Repeat identical', 'Repeat differs', 'Mean ms'],
  acct.sort((a, b) => a.workload.localeCompare(b.workload) || a.executor.localeCompare(b.executor) || byOrder(a.label, b.label)).map((r) => [r.workload, r.executor, short(r.label), planned[r.workload], r.n, r.complete, r.unsupported, r.failed, r.other, r.rep_ok, r.rep_bad, r.ms]));
summary.accounting = acct;

// 3. Instrumentation and determinism
P('## 3. Instrumentation and determinism', '');
const bare = all(`SELECT workload, base, status, count(*) n FROM comparisons WHERE executor LIKE '%~bare' GROUP BY 1,2,3`);
if (bare.length) { P('Instrumented versus bare execution (no World observer, no RNG observer, no Math.random counter). UNCHANGED means identical result, events and trajectory hashes (bare runs record no tick or RNG digests):', ''); table(['Workload', 'Revision', 'Status', 'Executions'], bare.map((r) => [r.workload, short(r.base), r.status, r.n])); }
const nd = all('SELECT workload, label, executor, count(*) n FROM executions WHERE repeat_identical=0 GROUP BY 1,2,3');
P(nd.length ? `Nondeterministic repeats: ${nd.map((r) => `${r.workload} ${short(r.label)}@${r.executor}: ${r.n}`).join('; ')}` : 'Every repeated execution reproduced its result, final state digest and RNG digest.', '');
const mr = all('SELECT workload, label, sum(math_random>0) n FROM executions WHERE bare=0 GROUP BY 1,2 HAVING n>0');
P(mr.length ? `Executions that called Math.random: ${mr.map((r) => `${r.workload} ${short(r.label)}: ${r.n}`).join('; ')}` : 'No benchmark execution called Math.random.', '');

// 4. Historical reproduction
P('## 4. Historical 1,000-call reproduction', '', 'The 2026-12-01 aggregation (`reducers/four-engine-1000.mjs`, verbatim from workflow `b6a86f03`) applied to the rerun, checked against the ledger table. Inputs are the recovered frozen calls (fixture sha256 `d774804b…`, verified).', '');
const runs = listArms(runDir).filter((a) => a.workload === 'historical-1000-v1' && a.executor === 'dispatch' && !a.bare);
const sc = runs.length ? scenarios('historical-1000-v1') : new Map();
const hist = {};
for (const a of runs.sort((x, y) => byOrder(x.label, y.label))) { const recs = [...loadArm(a).values()]; if (recs.length === 1000) hist[a.label] = reduce(recs, sc); }
const metricsH = ['clean', 'mean_yards', 'off_td', 'def_td', 'loss', 'zero', 'positive', 'first_down_gain', 'penalty_flag', 'targets', 'catches', 'sacks', 'off_fumbles', 'off_fumbles_lost', 'interceptions', 'turnover', 'carry', 'failed_contests', 'failed_contest_incomplete_plays', 'unattributed_turnovers'];
const hl = Object.keys(hist);
const repro = hl.filter((l) => RECORDED[l.split('-').at(-1)]).map((l) => { const want = RECORDED[l.split('-').at(-1)]; const ok = metricsH.filter((k) => Math.abs(hist[l].all[k] - want[k]) < 1e-3).length; return [short(l), `${ok}/${metricsH.length}`]; });
table(['Historical arm', 'Metrics matching the ledger'], repro);
P('All registered revisions on the same 1,000 frozen calls (overall):', '');
table(['Metric', ...hl.map(short)], metricsH.map((k) => [k, ...hl.map((l) => f3(hist[l].all[k]))]));
for (const c of ['inside_zone', 'slant_flat', 'curls', 'four_verticals'])
  { P(`By concept: ${c}`, ''); table(['Metric', ...hl.map(short)], ['clean', 'mean_yards', 'off_td', 'loss', 'positive', 'catches', 'sacks', 'interceptions', 'turnover', 'penalty_flag', 'failed_contests'].map((k) => [k, ...hl.map((l) => f3(hist[l].concepts[c][k]))])); }
summary.historical = Object.fromEntries(hl.map((l) => [l, hist[l].all]));

// 5. Primary pair comparisons
P('## 5. Pairwise behavior comparisons (primary pairs)', '', 'Status per matched scenario. Eligibility (conditions) and correctness (assertions) are separate columns. A lost condition is not classified as harmless.', '');
const prim = reg.primary_pairs;
const workloads = [...new Set(all('SELECT DISTINCT workload FROM comparisons').map((r) => r.workload))].sort();
summary.pairs = [];
for (const w of workloads) {
  const rows = [];
  for (const [b, h] of prim) {
    const st = Object.fromEntries(all(`SELECT status, count(*) n FROM comparisons WHERE workload=? AND executor='dispatch' AND base=? AND head=? GROUP BY 1`, w, b, h).map((r) => [r.status, r.n]));
    if (!Object.keys(st).length) continue;
    const lab = Object.fromEntries(all(`SELECT j.value l, count(*) n FROM comparisons c, json_each(c.labels) j WHERE workload=? AND executor='dispatch' AND base=? AND head=? GROUP BY 1`, w, b, h).map((r) => [r.l, r.n]));
    const lost = all(`SELECT j.value k, count(*) n FROM comparisons c, json_each(c.conditions_lost) j WHERE workload=? AND executor='dispatch' AND base=? AND head=? GROUP BY 1 ORDER BY 2 DESC LIMIT 4`, w, b, h).map((r) => `${r.k} ${r.n}`).join(', ');
    const gained = all(`SELECT j.value k, count(*) n FROM comparisons c, json_each(c.conditions_gained) j WHERE workload=? AND executor='dispatch' AND base=? AND head=? GROUP BY 1 ORDER BY 2 DESC LIMIT 4`, w, b, h).map((r) => `${r.k} ${r.n}`).join(', ');
    const reg2 = all(`SELECT j.value k, count(*) n FROM comparisons c, json_each(c.assertions_regressed) j WHERE workload=? AND executor='dispatch' AND base=? AND head=? GROUP BY 1`, w, b, h).map((r) => `${r.k} ${r.n}`).join(', ');
    const tot = Object.values(st).reduce((a, x) => a + x, 0);
    rows.push([`${short(b)}→${short(h)}`, tot, st.UNCHANGED ?? 0, st.BEHAVIOR_CHANGED ?? 0, st.UNSUPPORTED ?? 0, st.EXECUTION_FAILURE ?? 0, st.NONDETERMINISTIC ?? 0, st.INPUT_MISMATCH ?? 0, st.UNVERIFIED ?? 0, lab.EXECUTOR_CHANGED ?? 0, lost || '-', gained || '-', reg2 || '-']);
    summary.pairs.push({ workload: w, base: b, head: h, statuses: st, labels: lab });
  }
  if (!rows.length) continue;
  P(`### ${w}`, '');
  table(['Pair', 'Matched', 'Unchanged', 'Changed', 'Unsupported', 'Exec failure', 'Nondet.', 'Input mismatch', 'Unverified', 'Executor changed', 'Top conditions lost', 'Top conditions gained', 'Assertion regressions'], rows);
}

// 6. Mechanism metrics per revision
P('## 6. Football mechanism metrics by revision', '', 'Per workload, dispatch executor, complete executions only. Rates show numerator/denominator. Catch rate uses catch opportunities (receiver catch contests) as the denominator, separate from targets. "Failed contest" is the drop proxy, not an official drop.', '');
const ex = all(`SELECT workload, label, executor, id, status, metrics, conditions, meta FROM executions WHERE bare=0 AND executor='dispatch' AND status='complete'`).map((r) => ({ ...r, m: JSON.parse(r.metrics), c: JSON.parse(r.conditions), meta: JSON.parse(r.meta) }));
const group = (w) => { const g = new Map(); for (const r of ex.filter((x) => x.workload === w)) g.set(r.label, [...(g.get(r.label) ?? []), r]); return [...g.entries()].sort((a, b) => byOrder(a[0], b[0])); };
const scrimRows = (list) => {
  const n = list.length, cnt = (f) => list.filter(f).length, M = (k) => list.map((r) => r.m[k]);
  const opp = list.reduce((s, r) => s + (r.m.catch_opportunities ?? 0), 0), cat = list.reduce((s, r) => s + (r.m.catches ?? 0), 0);
  const throws = cnt((r) => r.c.throw), runs = list.filter((r) => r.c.handoff || r.c.pitch_released);
  return { n, mean_yards: mean(M('yards')), td: cnt((r) => r.m.offense_td), turnover: cnt((r) => r.m.turnover), concept_exec: cnt((r) => r.c.concept_executed === true), concept_den: cnt((r) => r.c.concept_executed !== null),
    exchange_med: median(M('exchange_s')), ttt_med: median(M('time_to_throw_s')), throws, sacks: cnt((r) => r.m.sack), throwaways: cnt((r) => r.m.throw_away), scrambles: cnt((r) => r.m.scramble),
    opp, cat, failed: list.reduce((s, r) => s + (r.m.failed_contests ?? 0), 0), ints: list.reduce((s, r) => s + (r.m.interceptions ?? 0), 0), defl: list.reduce((s, r) => s + (r.m.deflections ?? 0), 0),
    runs: runs.length, run_yards: mean(runs.map((r) => r.m.yards)), open: cnt((r) => r.c.open_field), stuff: cnt((r) => r.m.stuff), explosive: cnt((r) => r.m.explosive),
    bt: list.reduce((s, r) => s + (r.m.broken_tackles ?? 0), 0), ta: list.reduce((s, r) => s + (r.m.tackle_attempts ?? 0), 0), contact_med: median(M('first_contact_s')),
    pitches: cnt((r) => r.c.pitch_released), pitch_rec: cnt((r) => r.c.pitch_recognized), fumbles: list.reduce((s, r) => s + (r.m.fumbles ?? 0), 0), blocks: list.reduce((s, r) => s + (r.m.blocks_engaged ?? 0), 0), sheds: list.reduce((s, r) => s + (r.m.sheds ?? 0), 0), combos: list.reduce((s, r) => s + (r.m.combination_blocks ?? 0), 0) };
};
summary.mechanisms = {};
for (const w of ['historical-1000-v1', 'mobile-matrix-v1', 'mobile-matrix-current-v1', 'saturday-controls-v1', 'test-scenarios-v1']) {
  const g = group(w); if (!g.length) continue;
  const S = g.map(([l, list]) => [l, scrimRows(list)]); summary.mechanisms[w] = Object.fromEntries(S);
  P(`### ${w}`, '');
  const R = (name, fn) => [name, ...S.map(([, s]) => fn(s))];
  table(['Metric', ...S.map(([l]) => short(l))], [
    R('Complete executions', (s) => s.n), R('Mean yards (signed final spot)', (s) => f3(s.mean_yards)), R('Offensive TD', (s) => pct(s.td, s.n)), R('Turnover', (s) => pct(s.turnover, s.n)),
    R('Concept executed', (s) => pct(s.concept_exec, s.concept_den)), R('Median snap-to-exchange s', (s) => f3(s.exchange_med)),
    R('Throws', (s) => s.throws), R('Median time to throw s', (s) => f3(s.ttt_med)), R('Sacks', (s) => pct(s.sacks, s.n)), R('Throwaways', (s) => s.throwaways), R('Scrambles', (s) => s.scrambles),
    R('Catch opportunities', (s) => s.opp), R('Catch conversion', (s) => pct(s.cat, s.opp)), R('Failed contests (drop proxy)', (s) => s.failed), R('Interceptions', (s) => s.ints), R('Deflections', (s) => s.defl),
    R('Run plays (handoff or pitch)', (s) => s.runs), R('Mean run yards', (s) => f3(s.run_yards)), R('Open field reached', (s) => pct(s.open, s.n)), R('Stuffs (run ≤ 0)', (s) => pct(s.stuff, s.runs)), R('Explosive plays', (s) => pct(s.explosive, s.n)),
    R('Tackle attempts', (s) => s.ta), R('Broken tackles', (s) => pct(s.bt, s.ta)), R('Median snap-to-first-contact s', (s) => f3(s.contact_med)),
    R('Pitches released', (s) => s.pitches), R('Pitches acquired', (s) => pct(s.pitch_rec, s.pitches)), R('Fumbles', (s) => s.fumbles), R('Block engagements', (s) => s.blocks), R('Sheds', (s) => s.sheds), R('Combination blocks', (s) => s.combos)]);
}

// Per-player production by role (mobile matrix, current workload)
P('### Per-role production (mobile-matrix-v1)', '', 'Targets, catches, carries and interceptions by lineup slot. Denominator: complete executions of that revision.', '');
{
  const g = group('mobile-matrix-v1'); const roleRows = new Map();
  for (const [l, list] of g) for (const r of list) for (const [k, v] of [['target', r.m.target_role], ['catch', r.m.receiver_role], ['carry', r.m.carrier_role], ['interception', r.m.interceptor_role]]) if (v) {
    const key = `${k} ${v}`; const row = roleRows.get(key) ?? {}; row[l] = (row[l] ?? 0) + 1; roleRows.set(key, row); }
  table(['Event and slot', ...g.map(([l]) => short(l))], [...roleRows.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, row]) => [k, ...g.map(([l]) => row[l] ?? 0)]));
}

// Paired yard differences with uncertainty
P('### Paired yard differences (dispatch, matched scenarios, head minus base)', '');
{
  const rows = [];
  for (const w of ['historical-1000-v1', 'mobile-matrix-v1', 'mobile-matrix-current-v1', 'special-teams-v1']) for (const [b, h] of prim) {
    const pairs = all(`SELECT json_extract(eb.metrics,'$.yards') yb, json_extract(eh.metrics,'$.yards') yh, json_extract(eb.metrics,'$.return_yards') rb, json_extract(eh.metrics,'$.return_yards') rh FROM comparisons c
      JOIN executions eb ON eb.workload=c.workload AND eb.label=c.base AND eb.executor=c.executor AND eb.id=c.id AND eb.bare=0 JOIN executions eh ON eh.workload=c.workload AND eh.label=c.head AND eh.executor=c.executor AND eh.id=c.id AND eh.bare=0
      WHERE c.workload=? AND c.executor='dispatch' AND c.base=? AND c.head=? AND eb.status='complete' AND eh.status='complete'`, w, b, h);
    if (!pairs.length) continue;
    const d = pairs.map((p) => (w === 'special-teams-v1' ? (p.rh ?? 0) - (p.rb ?? 0) : p.yh - p.yb)).filter(Number.isFinite);
    const ci = bootCI(d), sorted = [...d].sort((a, b2) => a - b2);
    rows.push([w, `${short(b)}→${short(h)}`, d.length, f3(mean(d)), ci ? `[${f3(ci[0])}, ${f3(ci[1])}]` : 'n/a', d.filter((x) => x !== 0).length, f3(sorted[0]), f3(sorted.at(-1))]);
  }
  table(['Workload', 'Pair', 'Pairs', 'Mean diff (yd)', '95% bootstrap CI', 'Non-zero', 'Min', 'Max'], rows);
  P('Special teams uses return yards. A non-zero difference is a changed outcome on the same frozen input.', '');
}

// All explicit revision pairs and executors, grouped by frozen concept.
P('### Matched downstream football impacts', '', 'Complete matched pairs only; excluded cases remain in execution accounting. Counts are paired event totals; timing and yards are paired means. Differences are review signals, not automatically regressions.', '');
summary.football_impact = footballImpact(db);
const fmtPair = m => m.n ? f3(m.base)+' → '+f3(m.head)+' (n='+m.n+')' : 'n/a';
table(['Workload / executor','Pair','Concept','Pairs','Changed','Yards','Orbit episodes','Reach ticks','Off TD','Contacts','Broken tackles','Blocks','First contact s'], summary.football_impact.map(g=>[g.workload+' / '+g.executor,short(g.base)+' → '+short(g.head),g.concept,g.n,g.changed,...['yards','orbit_episodes','eligible_reach_ticks','offense_td','tackle_contacts','broken_tackles','blocks_engaged','first_contact_s'].map(k=>fmtPair(g.metrics[k]))]));
P('#### Changed-outcome witnesses (up to three per concept and pair)', '', 'TD transitions first, then largest absolute yard change. Complete metrics and witness IDs are in summary.json; replay via benchmark:detail using the workload, executor, revisions and ID.', '');
table(['Workload / executor','Pair','Concept / ID','Yards','TD','First contact role','First divergent tick block','RNG block'],summary.football_impact.flatMap(g=>g.witnesses.map(w=>[g.workload+' / '+g.executor,short(g.base)+' → '+short(g.head),g.concept+' / '+w.id.replaceAll('|','/'),w.yards.join(' → '),w.td.join(' → '),w.first_contact_role.join(' → '),w.first_tick_range?.join('–')??'n/a',w.first_rng_block??'n/a'])));
// 7. Special teams
P('## 7. Special teams by revision', '');
{
  const g = group('special-teams-v1');
  if (g.length) {
    const kinds = ['kickoff', 'punt', 'field_goal'];
    const rows = [];
    for (const k of kinds) {
      const res = new Set(); for (const [, list] of g) for (const r of list.filter((x) => x.meta.kind === k)) res.add(r.m.result ?? 'none');
      for (const res1 of [...res].sort()) rows.push([`${k}: ${res1}`, ...g.map(([, list]) => { const L = list.filter((x) => x.meta.kind === k); return pct(L.filter((x) => (x.m.result ?? 'none') === res1).length, L.length); })]);
    }
    for (const yl of [5, 15, 25, 35, 45]) rows.push([`FG from yardline ${yl} (${yl + 17} yd): made`, ...g.map(([, list]) => { const L = list.filter((x) => x.meta.kind === 'field_goal' && x.meta.yardline_100 === yl && !x.meta.variant); return pct(L.filter((x) => x.m.fg_made).length, L.length); })]);
    rows.push(['Extra-point distance (yardline 15): made', ...g.map(([, list]) => { const L = list.filter((x) => x.meta.variant === 'extra_point_distance'); return pct(L.filter((x) => x.m.fg_made).length, L.length); })]);
    for (const k of ['kickoff', 'punt']) rows.push([`${k}: mean return yards (returns)`, ...g.map(([, list]) => f3(mean(list.filter((x) => x.meta.kind === k && x.m.result === 'return').map((x) => x.m.return_yards))))]);
    rows.push(['Touchdowns (all special)', ...g.map(([, list]) => list.filter((x) => x.m.touchdown).length)], ['Muffs', ...g.map(([, list]) => list.reduce((s, x) => s + (x.m.muffs ?? 0), 0))], ['Blocked kicks', ...g.map(([, list]) => list.filter((x) => x.m.blocked).length)]);
    table(['Outcome', ...g.map(([l]) => short(l))], rows);
    P('Onside kicks: no onside kind exists in `simulateAutonomousSpecialTeams` at any registered revision (unsupported, not zero occurrences). Extra points: no distinct kind; measured as field goals from yardline 15.', '');
  }
}

// 8. Execution modes
P('## 8. Execution modes', '');
const exec = all(`SELECT workload, executor, label, executor_actual, count(*) n FROM executions WHERE bare=0 AND status='complete' GROUP BY 1,2,3,4`);
table(['Workload', 'Requested', 'Revision', 'Actual executor', 'Executions'], exec.sort((a, b) => a.workload.localeCompare(b.workload) || a.executor.localeCompare(b.executor) || byOrder(a.label, b.label)).map((r) => [r.workload, r.executor, short(r.label), r.executor_actual, r.n]));
const unsup = all(`SELECT workload, executor, label, unsupported, count(*) n FROM executions WHERE bare=0 AND status='unsupported' GROUP BY 1,2,3,4`);
P('### Unsupported capability report', '');
table(['Workload', 'Executor', 'Revision', 'Reason', 'Executions'], unsup.map((r) => [r.workload, r.executor, short(r.label), (r.unsupported ?? '').slice(0, 140).replaceAll('|', '/'), r.n]));
const xpair = all(`SELECT workload, executor, base, status, count(*) n FROM comparisons WHERE executor LIKE '%~%' AND executor NOT LIKE '%bare' GROUP BY 1,2,3,4`);
if (xpair.length) { P('Same revision, different requested executor (identical frozen inputs):', ''); table(['Workload', 'Executors', 'Revision', 'Status', 'Executions'], xpair.map((r) => [r.workload, r.executor, short(r.base), r.status, r.n])); }

// 9. Full games
P('## 9. Full games', '');
const games = all(`SELECT label, id, status, metrics, unsupported FROM executions WHERE workload='playable-full-game-smoke-v1' AND bare=0`);
table(['Revision', 'Game', 'Status', 'Plays', 'Score', 'Executors', 'Failures / reason'], games.sort((a, b) => byOrder(a.label, b.label) || a.id.localeCompare(b.id)).map((g) => { const m = JSON.parse(g.metrics); return [short(g.label), g.id, g.status, m.plays ?? '-', JSON.stringify(m.score ?? null), m.executors ?? '-', g.unsupported ?? m.failures ?? 0]; }));

// LP V1 Complete bridge games (research/lp-bridge): the full stored record is read, not the database row.
const lpArms = listArms(runDir).filter((a) => a.workload === 'lp-bridge-week12-v1' && !a.dedupe_of);
if (lpArms.length) {
  P('### LP V1 Complete bridge, week 12 (seed 300001)', '', 'LP score quality is LP\'s own check against the teams\' observed scoring; `rejected` means the score is outside its limits. Yards are passing plus rushing.', '');
  const lp = lpArms.flatMap((a) => fs.readdirSync(a.dir).filter((f) => f.startsWith('part-')).flatMap((f) => readJsonl(path.join(a.dir, f))));
  const side = (t, k) => (t ? (t.A?.[k] ?? 0) + (t.B?.[k] ?? 0) : null);
  table(['Revision', 'Game', 'Status', 'Score', 'Drives', 'Plays', 'Yards', 'Turnovers', 'LP score quality'], lp.sort((a, b) => byOrder(a.revision, b.revision) || a.id.localeCompare(b.id)).map((g) => {
    const s = g.result?.summary, t = g.result?.team_stats;
    return [short(g.revision), g.id.split('|')[0], g.status, s ? `${s.away_team} ${s.away_points} - ${s.home_team} ${s.home_points}` : '-', s?.drives ?? '-', side(t, 'plays') ?? '-',
      t ? side(t, 'pass_yds') + side(t, 'rush_yds') : '-', side(t, 'turnovers') ?? '-', g.status === 'execution_failure' ? (g.error ?? '').slice(0, 80) : s?.blocker ? `blocked: ${s.blocker}` : s?.score_quality_status ?? '-'];
  }));
  summary.lp_bridge_games = lp.map((g) => ({ revision: g.revision, id: g.id, status: g.status, summary: g.result?.summary ?? null }));
}

// 10. Resources
P('## 10. Resources', '');
const res = all(`SELECT workload, executor, count(*) arms, sum(rows) rows, round(sum(wall_ms)/1000.0,1) s, max(peak_rss_kib) rss FROM arms WHERE bare=0 AND dedupe_of IS NULL GROUP BY 1,2`);
table(['Workload', 'Executor', 'Arms', 'Executions', 'Wall s (sum)', 'Peak RSS KiB'], res.map((r) => [r.workload, r.executor, r.arms, r.rows, r.s, r.rss]));

fs.writeFileSync(path.join(outDir, 'REPORT.md'), md.join('\n') + '\n');
writeJson(path.join(outDir, 'summary.json'), summary);

// Light-background SVG: share of matched scenarios changed per primary pair and workload.
{
  const ws = [...new Set(summary.pairs.map((p) => p.workload))];
  const W = 980, rowH = 18, top = 70, left = 230, barW = 600, H = top + ws.length * (prim.length * rowH + 30) + 40;
  const col = { UNCHANGED: '#c9d6e3', BEHAVIOR_CHANGED: '#e08a3c', UNSUPPORTED: '#9aa5b1', EXECUTION_FAILURE: '#c0392b', NONDETERMINISTIC: '#8e44ad', INPUT_MISMATCH: '#000', UNVERIFIED: '#ddd' };
  const s = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif" font-size="12">`, `<rect width="${W}" height="${H}" fill="#ffffff"/>`,
    `<text x="20" y="28" font-size="18" font-weight="bold" fill="#1d2731">Engine benchmark: matched scenarios by status, primary revision pairs</text>`];
  let x0 = 20; for (const [k, c] of Object.entries(col)) { s.push(`<rect x="${x0}" y="42" width="12" height="12" fill="${c}"/><text x="${x0 + 16}" y="52" fill="#333">${k}</text>`); x0 += k.length * 7 + 36; }
  let y = top;
  for (const w of ws) {
    s.push(`<text x="20" y="${y + 12}" font-weight="bold" fill="#1d2731">${w}</text>`); y += 18;
    for (const [b, h] of prim) {
      const p = summary.pairs.find((q) => q.workload === w && q.base === b && q.head === h); if (!p) continue;
      const tot = Object.values(p.statuses).reduce((a, v) => a + v, 0); let x = left;
      s.push(`<text x="30" y="${y + 12}" fill="#333">${short(b)} → ${short(h)} (n=${tot})</text>`);
      for (const k of Object.keys(col)) { const v = p.statuses[k] ?? 0; if (!v) continue; const wpx = (barW * v) / tot; s.push(`<rect x="${x.toFixed(1)}" y="${y + 2}" width="${wpx.toFixed(1)}" height="${rowH - 4}" fill="${col[k]}"><title>${k} ${v}</title></rect>`); x += wpx; }
      const ch = p.statuses.BEHAVIOR_CHANGED ?? 0; s.push(`<text x="${left + barW + 8}" y="${y + 12}" fill="#333">${((100 * ch) / tot).toFixed(1)}% changed</text>`); y += rowH;
    }
    y += 12;
  }
  s.push('</svg>');
  fs.writeFileSync(path.join(outDir, 'summary.svg'), s.join('\n'));
}
console.log(`wrote ${path.join(outDir, 'REPORT.md')} (${md.length} lines), summary.svg, summary.json`);
