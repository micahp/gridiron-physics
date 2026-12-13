// Known Playable defect (2026-12-12): with the human RB standing still after
// the handoff, the no-progress watchdog ends the play. For every defender:
// run recognized?, last intent, engaged?, distance to the runner at the end,
// and the front-fit pursue decision. Split executor (Playable). Usage:
// node stationary.mjs '{"seed":"10007","side":"left"}'
import { World } from '../../../engine/world.js';
import { runPlayableSnap } from '../../../web/playable/session.js';

const last = new Map();
const audit = World.prototype.auditDecision;
let W = null;
World.prototype.auditDecision = function (type, d) {
  W = this;
  if (type === 'front_fit' || type === 'run_support_observation') last.set(d.player_id, { type, t: this.t, ...d });
  return audit?.call(this, type, d);
};
const setup = JSON.parse(process.argv[2] ?? '{"seed":"10000"}');
console.log('setup ' + JSON.stringify(setup));
const snap = runPlayableSnap(setup, () => ({ forward: 0, left: 0 }));
const r = snap.result;
console.log(`end: ${r.terminal?.reason ?? 'failure ' + r.failure?.reason} at ${r.events.at(-1).t.toFixed(2)} s`);
const reads = new Map(r.events.filter((e) => e.type === 'defensive_run_read').map((e) => [e.player_id, e.t]));
const intent = new Map();
for (const e of r.events) if (e.type === 'decision' && e.player_id?.startsWith('D.')) intent.set(e.player_id, e.assignment);
const rb = W.players.find((p) => p.id === 'O.RB');
console.log(`RB at ${(rb.p.x / 0.9144).toFixed(1)} yd, line ${r.line_of_scrimmage}`);
console.log('| Defender | Run read | Engaged at end | Yards to RB | Last intent | Front fit: pursue, projected forward/lateral |');
console.log('|---|---|---|---|---|---|');
for (const p of W.players.filter((q) => q.team === 'D')) {
  const f = last.get(p.id);
  const fit = f?.type === 'front_fit' ? `${f.pursuit} ${f.projected_local_yards ? f.projected_local_yards.forward.toFixed(1) + ' / ' + f.projected_local_yards.lateral.toFixed(1) : '-'} (gap ${f.assigned_gap})` : '-';
  console.log(`| ${p.id} | ${reads.get(p.id)?.toFixed(2) ?? '-'} | ${p.engaged ? 'yes' : 'no'} | ${(Math.hypot(p.p.x - rb.p.x, p.p.y - rb.p.y) / 0.9144).toFixed(1)} | ${intent.get(p.id) ?? '-'} | ${fit} |`);
}
