// Per-defender run-recognition trace for chosen plays of compare.mjs.
// Unified executor: assignment, handoff, first geometric sight of the
// runner with the ball, first coherent ball+runner sample, first confirmed
// carrier recognition, role transition, pursuit start, engagement, and the
// final intent. Split executor: run-read time for the same call.
// Reporting hooks only (World.prototype wrappers); nothing steers.
// Usage: node trace.mjs 3 36 23 1
import { World } from '../../../engine/world.js';
import { YD } from '../../../engine/constants.js';
import { observationVisibility } from '../../../engine/autonomous/perception.js';
import { runBoth, setupFor } from './compare.mjs';

let T = null;
const audit = World.prototype.auditDecision, step = World.prototype.step;
World.prototype.auditDecision = function (type, d) {
  if (!T || !d?.player_id?.startsWith('D.')) return audit?.call(this, type, d);
  const r = T.row(d.player_id);
  if (type === 'local_possession_recognition') {
    if (d.candidate_id === 'O.RB') r.coherent ??= this.t;
    if (d.kind === 'carrier' && d.carrier_id === 'O.RB') r.recognized ??= this.t;
    r.lastKnown = d.kind + (d.candidate_id ? ':' + d.candidate_id : '');
  }
  if (type === 'local_role_dispatch' && d.role === 'pursuit' && d.target_id === 'O.RB') r.transition ??= this.t;
  if (type === 'local_pursuit_action' && d.target_id === 'O.RB') r.pursuit ??= this.t;
  if (type === 'local_front_fit') { if (d.pursue) r.fitCommit ??= this.t; else r.fitHold = (r.fitHold ?? 0) + 1; }
  if (type === 'local_contact_shed') r.sheds = (r.sheds ?? 0) + 1;
  return audit?.call(this, type, d);
};
World.prototype.step = function (...args) {
  const out = step.apply(this, args);
  if (T) {
    const rb = this.players.find((p) => p.id === 'O.RB');
    const carrying = this.ball.holder === rb && this.ball.state === 'held';
    if (carrying) T.carry ??= this.t;
    for (const d of this.players.filter((p) => p.team === 'D')) {
      const r = T.row(d.id);
      if (T.carry != null && d.engaged) r.engagedAfterHandoff = (r.engagedAfterHandoff ?? 0) + args[0];
      if (!carrying || r.visible != null) continue;
      const v = observationVisibility(d, rb, this.players, { heading: d.h, maxDistance: 55 * YD });
      if (v.visible) r.visible = this.t;
      else r.hidden[v.reason] = (r.hidden[v.reason] ?? 0) + 1;
    }
  }
  return out;
};

const fmt = (x) => (x == null ? '   -  ' : x.toFixed(2).padStart(6));
const task = (a) => {
  if (!a) return '-';
  const pre = a.pre_snap ? ` (pre ${a.pre_snap.kind}${a.pre_snap.target_slot ? ' ' + a.pre_snap.target_slot : ''})` : '';
  return `${a.kind}${a.gap ? ' ' + a.gap : ''}${a.responsibility ? ' ' + a.responsibility : ''}${a.target_slot ? ' ' + a.target_slot : ''}${pre}`;
};
for (const i of process.argv.slice(2).map(Number)) {
  const rows = new Map();
  T = { carry: null, row: (id) => { if (!rows.has(id)) rows.set(id, { hidden: {} }); return rows.get(id); } };
  const { call, record, unified, split } = runBoth(i);
  T = null;
  const ev = unified.events, handoff = ev.find((e) => e.type === 'handoff')?.t, whistle = ev.find((e) => e.type === 'whistle')?.t;
  const sread = new Map(split.events.filter((e) => e.type === 'defensive_run_read').map((e) => [e.player_id, e.t]));
  const shandoff = split.events.find((e) => e.type === 'handoff')?.t;
  const lastIntent = new Map();
  for (const e of ev) if (e.type === 'decision' && e.player_id?.startsWith('D.')) lastIntent.set(e.player_id, e.assignment);
  const read = new Map(ev.filter((e) => e.type === 'defensive_run_read').map((e) => [e.player_id, e.t]));
  console.log(`\n## Play ${i} ${JSON.stringify(setupFor(i))}`);
  console.log(`unified: ${record.result?.is_touchdown ? 'touchdown' : record.result?.event} ${record.result?.yards_gained?.toFixed(1)} yd; handoff ${handoff?.toFixed(2)} s, ball in RB hands ${T?.carry ?? ''}, whistle ${whistle?.toFixed(2)} s | split: ${split.terminal?.reason} ${split.terminal?.yards_gained?.toFixed(1)} yd, handoff ${shandoff?.toFixed(2)} s`);
  console.log('| Defender | Assignment | Sees runner | Coherent sample | Recognized | Event | Role to pursuit | Pursuit move | Fit commit | Engaged s | Final intent | Split read |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [id, r] of [...rows].sort()) {
    const why = r.recognized == null
      ? (r.visible == null ? `never visible (${Object.entries(r.hidden).map(([k, n]) => `${k} ${n}`).join(', ')})` : `visible, last read ${r.lastKnown ?? 'none'}`)
      : '';
    console.log(`| ${id} | ${task(call.assignments.defense[id.slice(2)])} | ${fmt(r.visible)} | ${fmt(r.coherent)} | ${fmt(r.recognized)} | ${fmt(read.get(id))} | ${fmt(r.transition)} | ${fmt(r.pursuit)} | ${fmt(r.fitCommit)} | ${(r.engagedAfterHandoff ?? 0).toFixed(2)} | ${lastIntent.get(id) ?? '-'}${why ? ' · ' + why : ''} | ${fmt(sread.get(id))} |`);
  }
}
