// G2: at the QB launch tick, true distance of each defender to the target and
// the lane geometry of each defender against the QB->aim line.
import {loadLab, YD} from './lab.mjs';
const [root, playId, seed] = process.argv.slice(2);
const lab = await loadLab(root);
const call = lab.call(lab.plays.find((p) => p.id === playId), Number(seed));
const slotOf = {}; for (const [s, id] of Object.entries(call.offense.lineup)) slotOf[id] = 'O.' + s;
for (const [s, id] of Object.entries(call.defense.lineup)) slotOf[id] = 'D.' + s;
let snap = null, opts = null;
lab.World.prototype.auditDecision = function (type, data) {
  if (type === 'qb_options') opts = data;
  if (type === 'qb_launch' && !snap) snap = {t: this.t, data: structuredClone(data), opts: structuredClone(opts),
    players: this.players.map((p) => ({s: slotOf[p.id], x: p.p.x, y: p.p.y}))};
};
try { lab.simulate(call); } finally { delete lab.World.prototype.auditDecision; }
console.log('launch keys', Object.keys(snap.data), JSON.stringify(snap.data).slice(0, 600));
const chosen = snap.opts?.candidates?.find((c) => c.id === snap.data.target_id);
console.log('chosen option', JSON.stringify(chosen));
const P = Object.fromEntries(snap.players.map((p) => [p.s, p]));
const qb = P['O.QB'], tgt = P[slotOf[snap.data.target_id]];
const aim = snap.data.aim ?? chosen?.aim ?? tgt;
const ux = aim.x - qb.x, uy = aim.y - qb.y, len = Math.hypot(ux, uy);
console.log('qb', (qb.x / YD).toFixed(2), (qb.y / YD).toFixed(2), 'target', (tgt.x / YD).toFixed(2), (tgt.y / YD).toFixed(2), 'aim', (aim.x / YD).toFixed(2), (aim.y / YD).toFixed(2), 'len m', len.toFixed(2));
for (const p of snap.players.filter((p) => p.s.startsWith('D.'))) {
  const rx = p.x - qb.x, ry = p.y - qb.y, along = (rx * ux + ry * uy) / len, perp = Math.abs(rx * uy - ry * ux) / len;
  console.log(p.s.padEnd(8), 'to target yd', (Math.hypot(p.x - tgt.x, p.y - tgt.y) / YD).toFixed(2), 'along m', along.toFixed(2), 'perp m', perp.toFixed(2));
}
