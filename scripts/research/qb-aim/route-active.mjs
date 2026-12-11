// Active test: grade the QB's actual aim against the receiver's path in a
// matching run where the throw is blocked. Run once on the shadow engine
// (straight-line aim) and once on route-active.patch (route aim).
// Outcome fields are information only.
// Usage: node route-active.mjs ROOT LABEL SEEDS OUT.jsonl PART PARTS
import {YD, loadLab, partOf, seedsOf, kernelOf, posAt, withAudit, writeRows} from './lab.mjs';
const [root, label, nSeeds, outFile, part, parts] = process.argv.slice(2);
const lab = await loadLab(root);
const rows = [];
for (const play of partOf(lab.plays, part, parts)) for (const seed of seedsOf(nSeeds)) {
  const {result: A, log} = withAudit(lab.World, ['qb_launch'], () => lab.simulate(lab.call(play, seed)));
  const kernel = kernelOf(A);
  const res = A.result ?? {};
  const out = {event: res.event, yards: res.yards_gained, turnover: !!res.turnover};
  const L = log[0];
  if (!L) { rows.push({label, play: play.id, seed, kernel, no_throw: true, ...out}); continue; }
  globalThis.__QB_NO_THROW = true;
  let B; try { B = lab.simulate(lab.call(play, seed)); } finally { delete globalThis.__QB_NO_THROW; }
  const a = posAt(A.trajectory, L.data.target_id, L.t), b = posAt(B.trajectory, L.data.target_id, L.t);
  const truth = posAt(B.trajectory, L.data.target_id, L.t + L.data.flight_s);
  const row = {label, play: play.id, seed, kernel, target: L.data.target_id, release_t: L.t, flight: L.data.flight_s,
    diverged: Math.hypot(a.x - b.x, a.y - b.y) > 1e-6, ...out};
  rows.push(truth ? {...row, aim_err_yd: Math.hypot(L.data.aim.x / YD - truth.x, L.data.aim.y / YD - truth.y)} : {...row, no_truth: true});
}
writeRows(outFile, rows);
console.log(label, 'part', part, 'rows', rows.length);
