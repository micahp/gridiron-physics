// Position evaluation inventory (2026-12-11). Runs the existing all-22 and
// special-teams role tests and groups their own grades by slot and actual
// executor. It adds no grader. Usage: node inventory.mjs OUT.json
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const run = test => execFileSync('node', [test], { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n');
const tagged = (lines, tag) => lines.filter(l => l.startsWith(tag + ' ')).map(l => JSON.parse(l.slice(tag.length + 1)));

const full = run('test/full-snap-role-regression.mjs');
const rows = new Map();
const row = (ctx, slot, team) => {
  const key = [ctx.call, ctx.kernel, slot].join('|');
  if (!rows.has(key)) rows.set(key, { call: ctx.call, runner: ctx.kernel, executor: ctx.executor, slot, team, hard: {}, rubric: {} });
  return rows.get(key);
};
for (const r of tagged(full, 'FULL_SNAP_ROLE_RESPONSIBILITIES'))
  for (const role of r.roles) {
    const x = row(r.ctx, role.slot, role.team);
    x.assignment = role.assignment;
    for (const [name, c] of Object.entries(role.checks)) x.hard[name] = { samples: c.samples, failures: c.failures, status: c.status };
  }
for (const r of tagged(full, 'FULL_SNAP_DECISION_QUALITY'))
  for (const role of r.roles) {
    const x = row(r.ctx, role.slot, role.team);
    for (const [rule, c] of Object.entries(role.checks ?? {}))
      x.rubric[rule] = { reasonable: c.reasonable, questionable: c.questionable, not_assessable: c.not_assessable };
  }
for (const r of tagged(full, 'FULL_SNAP_ROLE_COVERAGE'))
  for (const c of Object.values(r.roles)) {
    const x = row(r.ctx, c.slot, c.team);
    Object.assign(x, { decisions: c.decisions, engaged_decisions: c.engagedDecisions, contacts: c.contacts, mechanisms: c.mechanisms });
  }

const special = tagged(run('test/role-special-rating-regression.mjs'), 'SPECIAL_ROLE_DECISIONS').flatMap(r =>
  r.roles.map(role => ({ kind: r.kind, executor: 'special-teams', role: role.role, team: role.team,
    rubric: Object.fromEntries(Object.entries(role.checks ?? {}).map(([k, c]) => [k, { reasonable: c.reasonable, questionable: c.questionable, not_assessable: c.not_assessable }])) })));

writeFileSync(process.argv[2], JSON.stringify({ scrimmage: [...rows.values()], special }, null, 1) + '\n');
console.log(`wrote ${rows.size} scrimmage rows and ${special.length} special-teams rows`);
