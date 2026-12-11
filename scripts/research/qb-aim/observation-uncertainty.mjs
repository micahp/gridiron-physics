// Stale observation uncertainty (2026-12-11). For every estimate the QB's
// memory gives at a decision tick (receivers and defenders), compare the true
// position error at that moment with the stated uncertainty of the incumbent
// model and of a kinematic model. Read only: nothing in the engine changes.
// The truth is the player's exact position at the same engine tick.
// Usage: node observation-uncertainty.mjs ROOT SEED > OUT.jsonl
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadLab} from './lab.mjs';
const [root, seed] = process.argv.slice(2);
const lab = await loadLab(root);
const {ObservationMemory} = await import(pathToFileURL(resolve(root, 'engine/autonomous/perception.js')).href);

// Kinematic model: the part of the motion the estimate leaves out. Within the
// projection horizon h the estimate holds the seen velocity, so the receiver
// can be off by at most 0.5 a t^2. After h the estimate stops, so he can be
// off by the distance he can run, with speed at most min(vmax, seen + a t).
// a is the target's cutting limit (alat) and vmax his top speed: both come
// from his public physical profile.
export function kinematic(age, h, seen, a, vmax, base = 0.12) {
  const p = Math.min(age, h);
  let r = base + 0.5 * a * p * p;
  for (let t = h, dt = 0.005; t < age - 1e-12; t += dt) r += Math.min(vmax, seen + a * (t + dt / 2)) * Math.min(dt, age - t);
  return r;
}

const capture = ObservationMemory.prototype.capture, estimate = ObservationMemory.prototype.estimate;
for (const play of lab.plays) for (const coverage of ['man', 'zone', 'man_blitz', 'zone_blitz']) for (const side of ['right', 'left']) {
  const call = lab.call(play, Number(seed), {coverage, side});
  const offense = new Set(Object.values(call.offense.lineup));
  const qbId = call.offense.lineup.QB, ests = [], decisions = new Set(), truth = new Map(), body = new Map();
  let launch = null;
  ObservationMemory.prototype.capture = function (observer, ...rest) { this.owner ??= observer?.id; return capture.call(this, observer, ...rest); };
  ObservationMemory.prototype.estimate = function (id, now) {
    const e = estimate.call(this, id, now);
    if (e && this.owner === qbId) ests.push({id, now, e: structuredClone(e), h: this.maxPredictionSeconds});
    return e;
  };
  lab.World.prototype.auditDecision = function (type, data) {
    if (type === 'qb_options') decisions.add(this.t);
    if (type === 'qb_launch') launch ??= {t: this.t, target: data.target_id};
  };
  const step = lab.World.prototype.step;
  lab.World.prototype.step = function (...args) {
    const out = step.apply(this, args);
    truth.set(this.t, Object.fromEntries(this.players.map((p) => [p.id, {x: p.p.x, y: p.p.y}])));
    for (const p of this.players) if (!body.has(p.id)) body.set(p.id, {vmax: p.vmax, alat: p.alat, slot: p.slot});
    return out;
  };
  let result;
  try { result = lab.simulate(call); }
  finally {
    lab.World.prototype.step = step; delete lab.World.prototype.auditDecision;
    ObservationMemory.prototype.capture = capture; ObservationMemory.prototype.estimate = estimate;
  }
  const seen = new Set();
  for (const {id, now, e, h} of ests) {
    if (!decisions.has(now) || seen.has(`${now}|${id}`)) continue;
    seen.add(`${now}|${id}`);
    const at = truth.get(now)?.[id], b = body.get(id);
    if (!at || !b) continue;
    const speed = Math.hypot(e.velocity.x, e.velocity.y);
    console.log(JSON.stringify({play: play.id, coverage, field_side: side, seed: Number(seed), kernel: result.diagnostics.scrimmage_kernel === 'unified-local-possession-v1' ? 'new' : 'old',
      t: now, id, slot: b.slot, side: offense.has(id) ? 'O' : 'D', thrown: launch && Math.abs(launch.t - now) < 1e-9 && launch.target === id,
      age: e.ageSeconds, seen_speed: speed, error_m: Math.hypot(e.position.x - at.x, e.position.y - at.y),
      // Diagnostic only: the error if the projection did not stop at h.
      unclamped_error_m: Math.hypot(e.position.x + e.velocity.x * Math.max(0, e.ageSeconds - h) - at.x,
        e.position.y + e.velocity.y * Math.max(0, e.ageSeconds - h) - at.y),
      incumbent_m: e.uncertaintyMeters, kinematic_m: kinematic(e.ageSeconds, h, speed, b.alat, b.vmax), confidence: e.confidence}));
  }
}
