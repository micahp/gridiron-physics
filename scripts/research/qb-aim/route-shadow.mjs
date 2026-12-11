// Shadow test: straight-line vs route-based receiver prediction from the QB's
// own view, graded against the receiver's path in a matching run where the
// throw is blocked. SHADOW_ROOT carries route-shadow.patch: it logs the route
// prediction without using it, and blocks throws when __QB_NO_THROW is set.
// BASE_ROOT is the unpatched engine; every play must match it byte for byte.
// Usage: node route-shadow.mjs SHADOW_ROOT BASE_ROOT SEEDS OUT.jsonl PART PARTS
import crypto from 'node:crypto';
import {YD, loadLab, partOf, seedsOf, kernelOf, posAt, withAudit, writeRows} from './lab.mjs';
const [root, base, nSeeds, outFile, part, parts] = process.argv.slice(2);
const lab = await loadLab(root);
const baseSim = (await loadLab(base)).simulate;
const hash = (r) => crypto.createHash('sha256').update(JSON.stringify(r.trajectory.frames) + JSON.stringify(r.result)).digest('hex');
const rows = [];
for (const play of partOf(lab.plays, part, parts)) for (const seed of seedsOf(nSeeds)) {
  const {result: A, log} = withAudit(lab.World, ['qb_route_prediction', 'qb_launch'], () => lab.simulate(lab.call(play, seed)));
  const same = hash(A) === hash(baseSim(lab.call(play, seed)));
  const kernel = kernelOf(A);
  const L = log.find((x) => x.type === 'qb_launch');
  if (!L) { rows.push({play: play.id, seed, kernel, same, no_throw: true}); continue; }
  const P = log.filter((x) => x.type === 'qb_route_prediction' && x.data.receiver_id === L.data.target_id && x.t <= L.t + 1e-9).pop();
  globalThis.__QB_NO_THROW = true;
  let B; try { B = lab.simulate(lab.call(play, seed)); } finally { delete globalThis.__QB_NO_THROW; }
  const atA = posAt(A.trajectory, L.data.target_id, L.t), atB = posAt(B.trajectory, L.data.target_id, L.t);
  const truth = posAt(B.trajectory, L.data.target_id, L.t + P.data.flight);
  const row = {play: play.id, seed, kernel, same, target: L.data.target_id, t: L.t, flight: P.data.flight,
    diverged_before_release: Math.hypot(atA.x - atB.x, atA.y - atB.y) > 1e-6,
    route: P.data.route?.route ?? null, near_yd: P.data.route?.near_yd ?? null, seg: P.data.route?.seg ?? null,
    view_age_s: P.data.route?.view_age_s ?? null,
    straight_matches_aim: Math.hypot(P.data.straight.x - L.data.aim.x, P.data.straight.y - L.data.aim.y) < 1e-6};
  if (!truth) { rows.push({...row, no_truth: true}); continue; }
  const err = (a) => a ? Math.hypot(a.x / YD - truth.x, a.y / YD - truth.y) : null;
  rows.push({...row, straight_err_yd: err(P.data.straight), route_err_yd: err(P.data.route?.aim ?? null), extend_err_yd: err(P.data.route?.extend ?? null)});
}
writeRows(outFile, rows);
console.log('shadow part', part, 'rows', rows.length);
