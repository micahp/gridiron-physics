// Information-acquisition probe (2026-12-11), read-only. For selected players,
// every 0.1 s from the throw to the tackle, ball visibility with the current
// possession-sensor heading, with a head turned toward the ball (occlusion
// only), and whether the QB is visible with no ball at his body.
// Usage: node acquisition-probe.mjs [CONCEPT SHELL DIR SIDE SEED] [IDS,...]
import { World } from '../../../engine/world.js';
import { observationVisibility } from '../../../engine/autonomous/perception.js';
import { simulateAutonomousPlay } from '../../../engine/autonomous/simulator.js';
import { panelCall } from './whole-play-trace.mjs';

const args = process.argv.slice(2);
const spec = args.length >= 5 ? [args[0], args[1], +args[2], args[3], args[4]] : ['slant_flat', 'zone_blitz', -1, 'left', '7'];
const call = panelCall(spec);
const ids = (args[5] ?? 'ne-lt,ne-lg,ne-c,ne-rg,ne-rt,ne-te,chi-ledge,chi-ldt,chi-rdt,chi-redge,chi-mlb,chi-wlb,chi-ss').split(',');
const FOV = 190 * Math.PI / 180, CARRY_M = 0.9;
const step = World.prototype.step, rows = [];
let thrown = null;
World.prototype.step = function (...a) {
  const t = this.t, b = this.ball;
  if (thrown == null && b.state === 'air') thrown = t;
  if (thrown != null && !this.livePlayEnded && Math.round(t * 120) % 12 === 0) {
    const ball = { id: 'role-ball', p: { x: b.x, y: b.y }, r: .11 }, eye = Math.max(.2, b.z);
    const qb = this.players.find(p => p.roleKey === 'QB' || p.slot === 'QB');
    for (const id of ids) {
      const p = this.players.find(q => q.id === id);
      const heading = p.ai?.gazeHeading != null && p.team === 'O' && call.assignments.offense[p.slot]?.kind === 'route' ? p.ai.gazeHeading : p.h;
      const body = observationVisibility(p, ball, this.players, { heading, fieldOfView: FOV, targetEyeHeight: eye });
      const turned = observationVisibility(p, ball, this.players, { heading: Math.atan2(b.y - p.p.y, b.x - p.p.x), fieldOfView: FOV, targetEyeHeight: eye });
      const qbSeen = observationVisibility(p, qb, this.players, { heading, fieldOfView: FOV });
      const qbEmpty = qbSeen.visible && Math.hypot(qb.p.x - b.x, qb.p.y - b.y) > CARRY_M;
      rows.push({ t: +t.toFixed(2), id, slot: p.slot, body: body.visible ? 'visible' : body.reason, turned: turned.visible ? 'visible' : turned.reason,
        qb_visible: qbSeen.visible, qb_visibly_empty: qbEmpty, ball_state: b.state });
    }
  }
  return step.apply(this, a);
};
simulateAutonomousPlay(structuredClone(call));
World.prototype.step = step;
const summary = {};
for (const r of rows) {
  const s = summary[r.slot] ??= { samples: 0, body_visible: 0, turned_visible: 0, qb_visibly_empty: 0, first_turned_visible: null, first_qb_empty: null };
  s.samples++;
  if (r.body === 'visible') s.body_visible++;
  if (r.turned === 'visible') { s.turned_visible++; s.first_turned_visible ??= r.t; }
  if (r.qb_visibly_empty) { s.qb_visibly_empty++; s.first_qb_empty ??= r.t; }
}
console.log(JSON.stringify({ play: call.play_id, thrown_at: thrown, summary, ...(process.env.ROWS ? { rows } : {}) }));
