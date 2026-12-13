// Route prediction across distinct situations: every play x coverage (man,
// zone, man_blitz, zone_blitz) x side x receiver SPD. SHADOW_ROOT carries
// route-shadow-v2.patch: it logs the straight-line, route and
// controller-matched predictions without using them, and blocks throws when
// __QB_NO_THROW is set. BASE_ROOT is the unpatched engine; every play must
// match it byte for byte. The blocked-throw run must match the real run in
// the complete world state at every tick up to the release, and in every
// event and audit record before it.
// Usage: node route-situations.mjs SHADOW_ROOT BASE_ROOT SEEDS OUT.jsonl PART PARTS
import crypto from 'node:crypto';
import {YD, loadLab, seedsOf, kernelOf, withTap, tickPos, stateText, writeRows} from './lab.mjs';
const [root, base, nSeeds, outFile, part, parts] = process.argv.slice(2);
const lab = await loadLab(root);
const baseSim = (await loadLab(base)).simulate;
const sha = (text) => crypto.createHash('sha256').update(text).digest('hex');
const hash = (r) => sha(JSON.stringify(r.trajectory.frames) + JSON.stringify(r.result) + JSON.stringify(r.events));
const KEEP = ['qb_launch', 'qb_route_prediction', 'qb_decision_pressure'];
const SETTLE = ['curl', 'hitch', 'stick', 'rb_screen'];
export const SITUATIONS = [];
for (const play of lab.plays) for (const coverage of ['man', 'zone', 'man_blitz', 'zone_blitz'])
  for (const side of ['right', 'left']) for (const receiverSpd of [null, 65, 95]) SITUATIONS.push({play, coverage, side, receiverSpd});

// One run with every audit record and the per-tick state taps.
function traced(call, noThrow) {
  const log = [];
  lab.World.prototype.auditDecision = function (type, data) { log.push({type, t: this.t, text: stateText(data), data: KEEP.includes(type) ? structuredClone(data) : null}); };
  if (noThrow) globalThis.__QB_NO_THROW = true;
  try { return {...withTap(lab.World, () => lab.simulate(call)), log}; }
  finally { delete lab.World.prototype.auditDecision; delete globalThis.__QB_NO_THROW; }
}

const rows = [];
SITUATIONS.forEach((s, n) => {
  if (n % Number(parts) !== Number(part)) return;
  for (const seed of seedsOf(nSeeds)) {
    const opts = {coverage: s.coverage, side: s.side, receiverSpd: s.receiverSpd};
    const A = traced(lab.call(s.play, seed, opts), false);
    const key = {play: s.play.id, coverage: s.coverage, side: s.side, receiver_spd: s.receiverSpd, seed, kernel: kernelOf(A.result)};
    const same = hash(A.result) === hash(baseSim(lab.call(s.play, seed, opts)));
    const L = A.log.find((x) => x.type === 'qb_launch');
    if (!L) { rows.push({...key, same, no_throw: true, result: A.result.result?.event ?? null}); continue; }
    const launch = L.data;
    const B = traced(lab.call(s.play, seed, opts), true);
    // Complete pre-release state: every tick up to the release, every event
    // and audit record before it.
    const preA = A.ticks.filter((k) => k.t <= L.t + 1e-9), preB = B.ticks.slice(0, preA.length);
    const firstTick = preA.findIndex((k, i) => k.hash !== preB[i]?.hash);
    const before = (list) => sha(JSON.stringify(list.filter((x) => x.t < L.t - 1e-9).map((x) => x.text ?? x)));
    const auditMatch = before(A.log) === before(B.log);
    const eventMatch = before(A.result.events) === before(B.result.events);
    const P = A.log.filter((x) => x.type === 'qb_route_prediction' && x.data.receiver_id === launch.target_id
      && x.t <= L.t + 1e-9).pop().data;
    const pressure = A.log.filter((x) => x.type === 'qb_decision_pressure' && x.t <= L.t + 1e-9).pop();
    const truth = tickPos(B.ticks, launch.target_id, L.t + P.flight);
    const row = {...key, same, target: launch.target_id, t: L.t, flight: P.flight,
      prerelease_ticks: preA.length, prerelease_state_match: firstTick < 0, first_divergent_tick_t: firstTick < 0 ? null : preA[firstTick].t,
      prerelease_audit_match: auditMatch, prerelease_event_match: eventMatch, situation: preA.at(-1).hash.slice(0, 16),
      straight_matches_aim: Math.hypot(P.straight.x - launch.aim.x, P.straight.y - launch.aim.y) < 1e-6,
      route: P.route?.route ?? null, view_age_s: P.route?.view_age_s ?? null, seen_speed_yd_s: P.route?.speed_yd_s ?? null,
      ctrl_index: P.route?.ctrl?.index ?? null, ctrl_final_index: P.route?.ctrl?.final_index ?? null, route_points: P.route?.ctrl?.points ?? null,
      near_yd: P.route?.ctrl?.near_yd ?? null, pressure_yd: pressure ? pressure.data.distance_yards : null,
      pressure_level: pressure ? pressure.data.level : null};
    if (!truth) { rows.push({...row, no_truth: true}); continue; }
    const err = (a) => a ? Math.hypot(a.x / YD - truth.x, a.y / YD - truth.y) : null;
    const r = P.route;
    rows.push({...row, straight_err_yd: err(P.straight), stop_err_yd: err(r?.aim), extend_err_yd: err(r?.extend),
      settle_extend_err_yd: err(r ? (SETTLE.includes(r.route) ? r.aim : r.extend) : null),
      ctrl_hold_err_yd: err(r?.ctrl?.hold), ctrl_decel_err_yd: err(r?.ctrl?.decel)});
  }
});
writeRows(outFile, rows);
console.log('situations part', part, 'rows', rows.length);
