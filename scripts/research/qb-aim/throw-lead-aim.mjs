// Grade only the QB's aim decision from his own information (change 3, full
// flight lead). For each throw, find the QB view that produced the aim and
// compare the aim with that view's straight-line prediction.
// Usage: node throw-lead-aim.mjs ROOT LABEL SEEDS OUT.jsonl PART PARTS
import {YD, loadLab, partOf, seedsOf, kernelOf, posAt, withAudit, writeRows} from './lab.mjs';
const [root, label, nSeeds, outFile, part, parts] = process.argv.slice(2);
const lab = await loadLab(root);
const rows = [];
for (const play of partOf(lab.plays, part, parts)) for (const seed of seedsOf(nSeeds)) {
  const {result: r, log} = withAudit(lab.World, ['qb_receiver_input', 'qb_launch'], () => lab.simulate(lab.call(play, seed)));
  const kernel = kernelOf(r);
  for (const L of log.filter((x) => x.type === 'qb_launch')) {
    const d = L.data;
    // The view that produced this aim: same receiver, at or before launch, on its velocity line.
    const views = log.filter((x) => x.type === 'qb_receiver_input' && x.data.receiver_id === d.target_id && x.t <= L.t + 1e-9 && x.data.estimate);
    let src = null, lead = null;
    for (const v of views.reverse()) {
      const e = v.data.estimate, v2 = e.velocity.x ** 2 + e.velocity.y ** 2;
      const k = v2 ? ((d.aim.x - e.position.x) * e.velocity.x + (d.aim.y - e.position.y) * e.velocity.y) / v2 : 0;
      if (Math.hypot(e.position.x + e.velocity.x * k - d.aim.x, e.position.y + e.velocity.y * k - d.aim.y) < 1e-6) { src = v; lead = k; break; }
    }
    if (!src) { rows.push({label, play: play.id, seed, kernel, error: 'no matching QB view'}); continue; }
    const e = src.data.estimate;
    // Where the QB's own view says the receiver will be when the ball arrives.
    const predicted = {x: e.position.x + e.velocity.x * d.flight_s, y: e.position.y + e.velocity.y * d.flight_s};
    const age = e.ageSeconds ?? (src.t - (e.observedAt ?? src.t));
    // Information only: the receiver's true state at launch and at arrival.
    const tp = d.target_position_m, tv = d.target_velocity_mps;
    const trueAim = {x: tp.x + tv.x * d.flight_s, y: tp.y + tv.y * d.flight_s};
    const arrival = posAt(r.trajectory, d.target_id, L.t + d.flight_s) ?? posAt(r.trajectory, d.target_id, r.trajectory.t0 + (r.trajectory.frames.length - 1) / r.trajectory.hz);
    rows.push({label, play: play.id, seed, kernel, flight_s: d.flight_s, lead_s: lead, lead_fraction: lead / d.flight_s,
      aim_gap_yd: Math.hypot(d.aim.x - predicted.x, d.aim.y - predicted.y) / YD,
      view_age_s: age, release_delay_s: L.t - src.t,
      view_pos_err_yd: Math.hypot(e.position.x - tp.x, e.position.y - tp.y) / YD,
      view_vel_err_yd_s: Math.hypot(e.velocity.x - tv.x, e.velocity.y - tv.y) / YD,
      old_view_cost_yd: Math.hypot(d.aim.x - trueAim.x, d.aim.y - trueAim.y) / YD,
      aim_to_receiver_at_arrival_yd: Math.hypot(arrival.x - d.aim.x / YD, arrival.y - d.aim.y / YD)});
  }
}
writeRows(outFile, rows);
console.log(label, 'part', part, 'throws', rows.length, 'errors', rows.filter((r) => r.error).length);
