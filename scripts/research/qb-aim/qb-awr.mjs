// Existing AWR mechanisms at QB AWR 40, 70 and 95. Only the QB's AWR changes;
// every physical rating and every other player stays the same. Every play x
// coverage x side. ROOT carries route-shadow-v2.patch (audit only, plus the
// __QB_NO_THROW guard used for the counterfactual).
// Measures (QB responsibilities): perception (view age and confidence at the
// decision), progression (receivers looked at, time to release), anticipation
// (prediction error against the blocked-throw run), pressure recognition (time
// from a defender within 2.4 yd to the QB's own pressure cue). Information
// only: the true separation of the chosen target and of the other receivers at
// arrival in the blocked-throw run, and the play result.
// Usage: node qb-awr.mjs ROOT SEEDS OUT.jsonl PART PARTS
import {YD, loadLab, seedsOf, kernelOf, withTap, tickPos, writeRows} from './lab.mjs';
const [root, nSeeds, outFile, part, parts] = process.argv.slice(2);
const lab = await loadLab(root);
const KEEP = ['qb_launch', 'qb_route_prediction', 'qb_decision_pressure', 'qb_receiver_input', 'qb_options'];
const PRESSURE_YD = 2.4, LOOK_RAD = 15 * Math.PI / 180;
const SITUATIONS = [];
for (const play of lab.plays) for (const coverage of ['man', 'zone', 'man_blitz', 'zone_blitz'])
  for (const side of ['right', 'left']) for (const qbAwr of [40, 70, 95]) SITUATIONS.push({play, coverage, side, qbAwr});

const qbOf = (W) => W.players.find((p) => p.team === W.players[0].team && p.slot === 'QB') ?? W.players.find((p) => p.slot === 'QB');
function traced(call, noThrow) {
  const log = [];
  lab.World.prototype.auditDecision = function (type, data) { if (KEEP.includes(type)) log.push({type, t: this.t, data: structuredClone(data)}); };
  if (noThrow) globalThis.__QB_NO_THROW = true;
  try {
    return {...withTap(lab.World, () => lab.simulate(call), (W) => {
      const qb = qbOf(W);
      return {gaze: qb?.ai.gazeHeading ?? null, qb: qb?.id ?? null};
    }), log};
  } finally { delete lab.World.prototype.auditDecision; delete globalThis.__QB_NO_THROW; }
}

const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rows = [];
SITUATIONS.forEach((s, n) => {
  if (n % Number(parts) !== Number(part)) return;
  for (const seed of seedsOf(nSeeds)) {
    const call = lab.call(s.play, seed, {coverage: s.coverage, side: s.side, qbAwr: s.qbAwr});
    const routeIds = Object.entries(call.assignments.offense).filter(([, t]) => t.kind === 'route').map(([slot]) => call.offense.lineup[slot]);
    const defenseIds = Object.values(call.defense.lineup);
    const A = traced(call, false);
    const L = A.log.find((x) => x.type === 'qb_launch');
    const end = L ? L.t : Infinity;
    const qbId = A.ticks[0]?.extra.qb;
    // Progression: the route runner nearest the QB's gaze centre (within 15 deg), per tick, before the release.
    const looked = [];
    for (const k of A.ticks) {
      if (k.t > end + 1e-9 || k.extra.gaze == null) continue;
      const q = k.pos[qbId];
      const best = routeIds.map((id) => ({id, off: Math.abs(angle(Math.atan2(k.pos[id].y - q.y, k.pos[id].x - q.x) - k.extra.gaze))}))
        .sort((a, b) => a.off - b.off)[0];
      if (best && best.off <= LOOK_RAD && looked.at(-1) !== best.id) looked.push(best.id);
    }
    const B = L ? traced(lab.call(s.play, seed, {coverage: s.coverage, side: s.side, qbAwr: s.qbAwr}), true) : A;
    // Pressure recognition on the run where the QB keeps the ball.
    const trueAt = B.ticks.find((k) => defenseIds.some((id) => Math.hypot(k.pos[id].x - k.pos[qbId].x, k.pos[id].y - k.pos[qbId].y) <= PRESSURE_YD))?.t ?? null;
    const cue = B.log.find((x) => x.type === 'qb_decision_pressure' && x.data.level !== 'none' && (trueAt == null || x.t >= trueAt - 1e-9));
    const early = B.log.find((x) => x.type === 'qb_decision_pressure' && x.data.level !== 'none');
    const row = {play: s.play.id, coverage: s.coverage, side: s.side, qb_awr: s.qbAwr, seed, kernel: kernelOf(A.result),
      result: A.result.result?.event ?? null, threw: !!L, release_t: L?.t ?? null, target: L?.data.target_id ?? null,
      looked, looked_count: new Set(looked).size, gaze_switches: Math.max(0, looked.length - 1),
      decisions_before_release: A.log.filter((x) => x.type === 'qb_options' && x.t <= end + 1e-9).length,
      pressure_true_t: trueAt, pressure_cue_t: cue?.t ?? null, pressure_lag_s: trueAt != null && cue ? cue.t - trueAt : null,
      pressure_cue_before_true: !!early && (trueAt == null || early.t < trueAt - 1e-9)};
    if (!L) { rows.push(row); continue; }
    const inputs = A.log.filter((x) => x.type === 'qb_receiver_input' && Math.abs(x.t - L.t) < 1e-9 && x.data.estimate);
    const target = inputs.find((x) => x.data.receiver_id === L.data.target_id)?.data.estimate;
    const P = A.log.filter((x) => x.type === 'qb_route_prediction' && x.t <= L.t + 1e-9);
    const predOf = (id) => P.filter((x) => x.data.receiver_id === id).pop()?.data;
    const sepAt = (id, t) => {
      const r = tickPos(B.ticks, id, t);
      return r ? Math.min(...defenseIds.map((d) => { const q = tickPos(B.ticks, d, t); return Math.hypot(q.x - r.x, q.y - r.y); })) : null;
    };
    const tp = predOf(L.data.target_id), truth = tickPos(B.ticks, L.data.target_id, L.t + tp.flight);
    const others = routeIds.filter((id) => id !== L.data.target_id).map((id) => ({id, sep: predOf(id) ? sepAt(id, L.t + predOf(id).flight) : null}))
      .filter((o) => o.sep != null);
    const chosen = A.log.filter((x) => x.type === 'qb_options' && x.t <= L.t + 1e-9).pop()?.data.candidates
      .find((c) => c.id === L.data.target_id);
    rows.push({...row, target_view_age_s: target?.ageSeconds ?? null, target_confidence: target?.confidence ?? null,
      // Intended placement vs the ball's launch target (THA error draw).
      delivery_err_yd: Math.hypot(L.data.to.x - L.data.aim.x, L.data.to.y - L.data.aim.y) / YD,
      // The QB's own estimate of the receiving window when he chose the target.
      perceived_target_sep_yd: chosen?.separation ?? null,
      views_at_release: inputs.length, mean_view_age_s: inputs.length ? inputs.reduce((a, x) => a + x.data.estimate.ageSeconds, 0) / inputs.length : null,
      straight_err_yd: truth ? Math.hypot(tp.straight.x / YD - truth.x, tp.straight.y / YD - truth.y) : null,
      ctrl_decel_err_yd: truth && tp.route?.ctrl ? Math.hypot(tp.route.ctrl.decel.x / YD - truth.x, tp.route.ctrl.decel.y / YD - truth.y) : null,
      info_target_sep_yd: sepAt(L.data.target_id, L.t + tp.flight), info_best_other_sep_yd: others.length ? Math.max(...others.map((o) => o.sep)) : null});
  }
});
writeRows(outFile, rows);
console.log('awr part', part, 'rows', rows.length);
