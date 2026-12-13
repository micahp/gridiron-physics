// Kinematic uncertainty arm (2026-12-11), QB memory only. Each call runs on
// the unpatched engine (HEAD), on the patched engine with the incumbent model
// (must equal HEAD) and on the patched engine with kinematic-uncertainty.patch.
// Graded on the QB's own information at the decision: each option's stated
// view age, uncertainty and perceived separation, against the true separation
// at the same tick. Results are information only.
// Usage: node uncertainty-arm.mjs HEAD_ROOT PATCHED_ROOT SEED > OUT.jsonl
import crypto from 'node:crypto';
import {loadLab, YD} from './lab.mjs';
const [headRoot, armRoot, seed] = process.argv.slice(2);
const head = await loadLab(headRoot), arm = await loadLab(armRoot);
const hash = (x) => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);

function run(lab, call, model) {
  const log = [], pos = new Map();
  globalThis.__QB_UNCERTAINTY = model;
  lab.World.prototype.auditDecision = function (type, data) {
    if (['qb_options', 'qb_launch', 'qb_receiver_input'].includes(type)) log.push({type, t: this.t, data: structuredClone(data)});
  };
  const step = lab.World.prototype.step;
  lab.World.prototype.step = function (...args) {
    const out = step.apply(this, args);
    pos.set(this.t, Object.fromEntries(this.players.map((p) => [p.id, {x: p.p.x / YD, y: p.p.y / YD}])));
    return out;
  };
  try { return {result: lab.simulate(structuredClone(call)), log, pos}; }
  finally { lab.World.prototype.step = step; delete lab.World.prototype.auditDecision; delete globalThis.__QB_UNCERTAINTY; }
}

function summary(call, {result, log, pos}) {
  const L = log.find((x) => x.type === 'qb_launch');
  const O = L ? log.filter((x) => x.type === 'qb_options' && x.t <= L.t + 1e-9).pop() : log.filter((x) => x.type === 'qb_options').pop();
  const defs = Object.values(call.defense.lineup);
  const options = (O?.data.candidates ?? []).map((c) => {
    const at = pos.get(O.t), r = at?.[c.id];
    const trueSep = r ? Math.min(...defs.map((d) => Math.hypot(at[d].x - r.x, at[d].y - r.y))) : null;
    return {id: c.id, role: c.role, utility: c.utility, separation_yd: c.separation, age_s: c.observationAge,
      uncertainty_yd: c.observationUncertainty / YD, true_separation_now_yd: trueSep};
  });
  return {kernel: result.diagnostics.scrimmage_kernel === 'unified-local-possession-v1' ? 'new' : 'old',
    events: hash(result.events), target: L?.data.target_id ?? null, release: L?.t ?? null, decision_t: O?.t ?? null,
    options, result: result.events.findLast?.((e) => ['pass_complete', 'pass_incomplete', 'interception', 'sack', 'touchdown'].includes(e.type))?.type ?? null};
}

for (const play of head.plays) for (const coverage of ['man', 'zone', 'man_blitz', 'zone_blitz']) for (const side of ['right', 'left']) {
  const call = head.call(play, Number(seed), {coverage, side});
  const h = summary(call, run(head, call, undefined));
  const base = summary(call, run(arm, call, 'linear'));
  const kin = summary(call, run(arm, call, 'kinematic'));
  console.log(JSON.stringify({play: play.id, coverage, side, seed: Number(seed), base_equals_head: base.events === h.events, base, kin}));
}
