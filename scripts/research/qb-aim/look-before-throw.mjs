// Paused arm: QB looks at his target before throwing (look-before-throw.patch,
// which also carries an early route lead with a 2.5 yd cutoff). Reports the
// age of the QB's view at release and the aim against the receiver at arrival.
// The receiver adjusts to the ball after the throw, so the arrival miss is
// information only.
// Usage: node look-before-throw.mjs ROOT LABEL SEEDS OUT.jsonl PART PARTS
import {YD, loadLab, partOf, seedsOf, kernelOf, posAt, withAudit, writeRows} from './lab.mjs';
const [root, label, nSeeds, outFile, part, parts] = process.argv.slice(2);
const lab = await loadLab(root);
const rows = [];
for (const play of partOf(lab.plays, part, parts)) for (const seed of seedsOf(nSeeds)) {
  const {result: r, log} = withAudit(lab.World, ['qb_receiver_input', 'qb_launch'], () => lab.simulate(lab.call(play, seed)));
  const kernel = kernelOf(r);
  const launches = log.filter((x) => x.type === 'qb_launch');
  if (!launches.length) { rows.push({label, play: play.id, seed, kernel, no_throw: true}); continue; }
  for (const L of launches) {
    const d = L.data;
    // The QB's latest view of the target at release.
    const src = log.filter((x) => x.type === 'qb_receiver_input' && x.data.receiver_id === d.target_id && x.t <= L.t + 1e-9 && x.data.estimate).pop();
    if (!src) { rows.push({label, play: play.id, seed, kernel, error: 'no QB view'}); continue; }
    const e = src.data.estimate;
    const f = posAt(r.trajectory, d.target_id, L.t + d.flight_s) ?? posAt(r.trajectory, d.target_id, r.trajectory.t0 + (r.trajectory.frames.length - 1) / r.trajectory.hz);
    rows.push({label, play: play.id, seed, kernel, target: d.target_id, release_t: L.t,
      view_age_at_release_s: (e.ageSeconds ?? (src.t - (e.observedAt ?? src.t))) + (L.t - src.t),
      aim_to_receiver_at_arrival_yd: Math.hypot(f.x - d.aim.x / YD, f.y - d.aim.y / YD)});
  }
}
writeRows(outFile, rows);
console.log(label, 'part', part, 'rows', rows.length);
