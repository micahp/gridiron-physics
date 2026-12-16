#!/usr/bin/env node
// Indexed queries over RUN_DIR/benchmark.sqlite (built by analyze.mjs).
//   node scripts/benchmark/query.mjs RUN_DIR NAME [--base L] [--head L] [--workload W] [--executor E] [--limit N] [--json]
//   node scripts/benchmark/query.mjs RUN_DIR --sql "SELECT ..."
//   node scripts/benchmark/query.mjs RUN_DIR --list
// "Dropped a catchable pass" uses the failed receiver catch contest: a contest
// with no same-tick catch by that receiver. The engine publishes no official
// drop, so this is the closest observable and is labeled as such.
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { revision } from './lib.mjs';

const argv = process.argv.slice(2), runDir = path.resolve(argv[0]);
const opt = Object.fromEntries(argv.slice(1).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 2 - 1 + 1]?.startsWith?.('--') || all[i + 1] === undefined ? true : all[i + 1]]] : a), []));
const name = argv[1]?.startsWith('--') ? null : argv[1];
const db = new DatabaseSync(path.join(runDir, 'benchmark.sqlite'), { readOnly: true });
const lab = (x) => (x ? revision(x).label : null);

// Pair filters default to every primary pair in the registry order when not given.
const pairWhere = (o) => [o.base ? `c.base='${lab(o.base)}'` : null, o.head ? `c.head='${lab(o.head)}'` : null, o.workload ? `c.workload='${o.workload}'` : null,
  `c.executor='${o.executor ?? 'dispatch'}'`].filter(Boolean).join(' AND ');
const join = `FROM comparisons c JOIN executions eb ON eb.workload=c.workload AND eb.label=c.base AND eb.executor=c.executor AND eb.id=c.id AND eb.bare=0
  JOIN executions eh ON eh.workload=c.workload AND eh.label=c.head AND eh.executor=c.executor AND eh.id=c.id AND eh.bare=0`;
const cols = `c.workload, c.base, c.head, c.id, c.status, c.labels`;

const Q = {
  'dropped-catchable': { doc: 'Executions where an offensive receiver failed a catch contest (no same-tick catch). Proxy for a drop.',
    sql: (o) => `SELECT workload, label, executor, id, json_extract(metrics,'$.failed_contests') failed_contests, json_extract(metrics,'$.receiver_role') receiver, json_extract(metrics,'$.target_role') target FROM executions WHERE bare=0 AND json_extract(conditions,'$.failed_contest')=1 ${o.workload ? `AND workload='${o.workload}'` : ''} ${o.head ? `AND label='${lab(o.head)}'` : ''} AND executor='${o.executor ?? 'dispatch'}'` },
  'completion-to-interception': { doc: 'Matched pairs: base completed a catch, head was intercepted.',
    sql: (o) => `SELECT ${cols} ${join} WHERE ${pairWhere(o)} AND json_extract(eb.conditions,'$.catch')=1 AND json_extract(eh.conditions,'$.interception')=1` },
  'lost-open-field': { doc: 'Runner reached open field in base, not in head.', sql: (o) => `SELECT ${cols}, json_extract(eb.metrics,'$.open_field_s') base_open_field_s ${join} WHERE ${pairWhere(o)} AND c.conditions_lost LIKE '%"open_field"%'` },
  'new-missed-tackles': { doc: 'Head has more broken tackles than base.', sql: (o) => `SELECT ${cols}, json_extract(eb.metrics,'$.broken_tackles') base_bt, json_extract(eh.metrics,'$.broken_tackles') head_bt ${join} WHERE ${pairWhere(o)} AND json_extract(eh.metrics,'$.broken_tackles') > json_extract(eb.metrics,'$.broken_tackles')` },
  'qb-release-timing': { doc: 'Time from snap to throw changed.', sql: (o) => `SELECT ${cols}, json_extract(eb.metrics,'$.time_to_throw_s') base_s, json_extract(eh.metrics,'$.time_to_throw_s') head_s ${join} WHERE ${pairWhere(o)} AND json_extract(eb.metrics,'$.time_to_throw_s') IS NOT json_extract(eh.metrics,'$.time_to_throw_s')` },
  'pitch-unrecognized': { doc: 'Pitch acquired in base, not in head.', sql: (o) => `SELECT ${cols} ${join} WHERE ${pairWhere(o)} AND c.conditions_lost LIKE '%"pitch_recognized"%'` },
  'return-to-touchback': { doc: 'Kick returned in base, touchback in head.', sql: (o) => `SELECT ${cols}, json_extract(eb.metrics,'$.return_yards') base_return ${join} WHERE ${pairWhere(o)} AND json_extract(eb.conditions,'$.return')=1 AND json_extract(eh.conditions,'$.touchback')=1` },
  'conditions-lost': { doc: 'Every condition present in base and missing in head, counted by condition (use --base/--head).',
    sql: (o) => `SELECT c.workload, j.value condition, count(*) n FROM comparisons c, json_each(c.conditions_lost) j WHERE ${pairWhere(o)} GROUP BY 1,2 ORDER BY 3 DESC` },
  'conditions-gained': { doc: 'Every condition missing in base and present in head, counted.', sql: (o) => `SELECT c.workload, j.value condition, count(*) n FROM comparisons c, json_each(c.conditions_gained) j WHERE ${pairWhere(o)} GROUP BY 1,2 ORDER BY 3 DESC` },
  'after-pr37-disappeared': { doc: 'Behaviors present at D (pre-#37 dev) and missing at E (PR #37 final).', sql: () => Q['conditions-lost'].sql({ base: 'D-pre-pr37-dev', head: 'E-pr37-final' }) },
  'original-missing-on-main': { doc: 'Behaviors present at A (original candidate) and missing at G (current main).', sql: () => Q['conditions-lost'].sql({ base: 'A-original-candidate', head: 'G-current-main-dev-2026-12-16' }) },
  'changed-while-passing': { doc: 'Behavior changed while every correctness assertion holds on both sides.',
    sql: (o) => `SELECT c.workload, c.base, c.head, count(*) n FROM comparisons c WHERE ${pairWhere(o)} AND c.status='BEHAVIOR_CHANGED' AND (c.assertions_failing_head IS NULL OR c.assertions_failing_head='[]') AND (c.assertions_regressed IS NULL OR c.assertions_regressed='[]') GROUP BY 1,2,3` },
  'assertion-regressions': { doc: 'Correctness assertions that held in base and fail in head.', sql: (o) => `SELECT c.workload, c.base, c.head, j.value assertion, count(*) n FROM comparisons c, json_each(c.assertions_regressed) j WHERE ${pairWhere(o)} GROUP BY 1,2,3,4` },
  'executor-changes': { doc: 'Matched executions whose actual executor differs.', sql: (o) => `SELECT c.workload, c.base, c.head, c.executor_change, count(*) n FROM comparisons c WHERE ${pairWhere(o)} AND c.executor_change IS NOT NULL GROUP BY 1,2,3,4` },
  'status-summary': { doc: 'Primary status counts per pair.', sql: (o) => `SELECT c.workload, c.executor, c.base, c.head, c.status, count(*) n FROM comparisons c WHERE ${pairWhere(o)} GROUP BY 1,2,3,4,5` },
};

if (opt.list || (!name && !opt.sql)) { for (const [k, v] of Object.entries(Q)) console.log(`${k.padEnd(28)} ${v.doc}`); process.exit(0); }
const sql = opt.sql ?? Q[name]?.sql(opt);
if (!sql) throw new Error(`unknown query ${name}; --list shows the names`);
const rows = db.prepare(sql + (opt.limit ? ` LIMIT ${Number(opt.limit)}` : '')).all();
if (opt.json) console.log(JSON.stringify(rows, null, 1));
else { if (rows.length) console.log(Object.keys(rows[0]).join('\t')); for (const r of rows) console.log(Object.values(r).join('\t')); console.error(`${rows.length} rows`); }
