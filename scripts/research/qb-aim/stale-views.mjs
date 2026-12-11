// Old views on curls, dagger and mesh (old pass path). For each tick before
// the release: the angle of each read from the QB's gaze, and when the QB last
// saw his eventual target. At the decision: each option's utility, its
// perceived separation and view age, against the true separation and the true
// position at that moment.
// Usage: node stale-views.mjs ROOT SEED > OUT.txt
import {YD, loadLab, withTap, tickPos} from './lab.mjs';
const [root, seed] = process.argv.slice(2);
const lab = await loadLab(root);
const deg = (a) => Math.atan2(Math.sin(a), Math.cos(a)) * 180 / Math.PI;
for (const id of ['curls', 'dagger', 'mesh']) {
  const call = lab.call(lab.plays.find((p) => p.id === id), Number(seed));
  const log = [];
  lab.World.prototype.auditDecision = function (type, data) {
    if (['qb_receiver_input', 'qb_launch', 'qb_options'].includes(type)) log.push({type, t: this.t, data: structuredClone(data)});
  };
  let run;
  try { run = withTap(lab.World, () => lab.simulate(call), (W) => ({gaze: W.players.find((p) => p.slot === 'QB').ai.gazeHeading})); }
  finally { delete lab.World.prototype.auditDecision; }
  const {result, ticks} = run;
  const L = log.find((x) => x.type === 'qb_launch'), O = log.find((x) => x.type === 'qb_options');
  const read = call.assignments.offense.QB.read_order, qbId = call.offense.lineup.QB;
  const ids = Object.fromEntries(read.map((s) => [call.offense.lineup[s], s]));
  console.log(`\n${id} seed ${seed} kernel ${result.diagnostics.scrimmage_kernel} read order ${read} target ${L.data.target_id} release ${L.t.toFixed(3)}`);
  console.log(` option evaluations before the release at: ${log.filter((x) => x.type === 'qb_options' && x.t <= L.t + 1e-9).map((x) => x.t.toFixed(3)).join(', ')}`);
  console.log(' angle of each read from the gaze (deg; the field of view is +-110), and the target view');
  for (const k of ticks.filter((k, i) => i % 6 === 0 && k.t <= L.t + 1e-9)) {
    const q = k.pos[qbId];
    const off = Object.entries(ids).map(([pid, s]) => `${s} ${deg(Math.atan2(k.pos[pid].y - q.y, k.pos[pid].x - q.x) - k.extra.gaze).toFixed(0)}`).join('  ');
    const tgt = log.filter((x) => x.type === 'qb_receiver_input' && Math.abs(x.t - k.t) < 0.026 && x.data.receiver_id === L.data.target_id).pop()?.data.estimate;
    console.log(`  t ${k.t.toFixed(2)} | ${off} | target seen at ${tgt?.observedAt?.toFixed(2) ?? '-'} age ${tgt?.ageSeconds?.toFixed(2) ?? '-'}`);
  }
  const defs = Object.values(call.defense.lineup);
  console.log(` decision at ${O.t.toFixed(3)}: perceived vs true`);
  for (const c of O.data.candidates) {
    const est = log.find((x) => x.type === 'qb_receiver_input' && x.t === O.t && x.data.receiver_id === c.id)?.data.estimate;
    const r = tickPos(ticks, c.id, O.t);
    const near = defs.map((d) => { const q = tickPos(ticks, d, O.t); return Math.hypot(q.x - r.x, q.y - r.y); }).sort((a, b) => a - b)[0];
    console.log(`  ${c.role} utility ${c.utility.toFixed(2)} | perceived separation ${c.separation.toFixed(2)} yd | seen at ${est.observedAt.toFixed(2)}`
      + ` age ${est.ageSeconds.toFixed(2)} s confidence ${est.confidence.toFixed(2)} uncertainty ${(est.uncertaintyMeters / YD).toFixed(2)} yd`
      + ` | true separation ${near.toFixed(2)} yd | seen position error ${Math.hypot(est.position.x / YD - r.x, est.position.y / YD - r.y).toFixed(2)} yd`);
  }
}
