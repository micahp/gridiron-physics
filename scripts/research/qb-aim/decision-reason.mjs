// Decision gate, cadence and gaze (2026-12-11). For each play at QB AWR 40,
// 70 and 95: when the QB perceived (capture ticks), when he evaluated options,
// why he threw (the utility and threshold of the chosen option, and whether
// the information behind it was already delivered before the old path's
// fixed gate), and where his gaze was against the receivers he evaluated and
// the one he threw to. Read only: nothing in the engine changes.
// Usage: node decision-reason.mjs ROOT SEED > OUT.jsonl
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadLab} from './lab.mjs';
const [root, seed] = process.argv.slice(2);
const lab = await loadLab(root);
const {ObservationMemory} = await import(pathToFileURL(resolve(root, 'engine/autonomous/perception.js')).href);
const capture = ObservationMemory.prototype.capture, advance = ObservationMemory.prototype.advance;
const angle = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI;

for (const play of lab.plays) for (const coverage of ['man', 'zone']) for (const awr of [40, 70, 95]) {
  const call = lab.call(play, Number(seed), {coverage, qbAwr: awr});
  const qbId = call.offense.lineup.QB, read = call.assignments.offense.QB.read_order ?? [];
  const slotOf = Object.fromEntries(Object.entries(call.offense.lineup).map(([s, id]) => [id, s]));
  const perceive = [], options = [], gaze = [];
  let launch = null, receivedAt = null, memory = null;
  ObservationMemory.prototype.capture = function (observer, ...rest) { this.owner ??= observer?.id; return capture.call(this, observer, ...rest); };
  ObservationMemory.prototype.advance = function (now) {
    if (this.owner === qbId) { memory = this; if (perceive.at(-1) !== now) perceive.push(now); }
    return advance.call(this, now);
  };
  lab.World.prototype.auditDecision = function (type, data) {
    if (type === 'qb_options') options.push({t: this.t, candidates: data.candidates.map((c) => ({slot: slotOf[c.id], utility: c.utility, ready: c.ready,
      observed_at: c.observedAt ?? null, age: c.observationAge, separation: c.separation}))});
    if (type === 'qb_launch') launch ??= {t: this.t, slot: slotOf[data.target_id]};
  };
  const step = lab.World.prototype.step;
  lab.World.prototype.step = function (...args) {
    const out = step.apply(this, args);
    receivedAt ??= this.ball.receivedAt ?? null;
    const qb = this.players.find((p) => p.id === qbId);
    if (qb.hasBall && qb.ai.gazeHeading != null) {
      // Angle of each called read from the gaze; the gazed read is the closest.
      const off = Object.fromEntries(read.map((s) => {
        const r = this.players.find((p) => p.id === call.offense.lineup[s]);
        return [s, angle(Math.atan2(r.p.y - qb.p.y, r.p.x - qb.p.x) - qb.ai.gazeHeading)];
      }));
      gaze.push({t: this.t, gazed: read.slice().sort((a, b) => off[a] - off[b])[0], off, look_slot: qb.ai.progressionLookSlot ?? null});
    }
    return out;
  };
  let result;
  try { result = lab.simulate(call); }
  finally {
    lab.World.prototype.step = step; delete lab.World.prototype.auditDecision;
    ObservationMemory.prototype.capture = capture; ObservationMemory.prototype.advance = advance;
  }
  const until = launch?.t ?? Infinity;
  const before = gaze.filter((g) => g.t <= until + 1e-9);
  const final = options.filter((o) => o.t <= until + 1e-9).at(-1) ?? null;
  const chosen = launch && final?.candidates.find((c) => c.slot === launch.slot);
  const delay = memory?.reactionDelaySeconds ?? null;
  const gazeAtRelease = before.at(-1) ?? null;
  console.log(JSON.stringify({play: play.id, coverage, awr, seed: Number(seed), kernel: result.diagnostics.scrimmage_kernel === 'unified-local-possession-v1' ? 'new' : 'old',
    received_at: receivedAt, reaction_delay: delay,
    perceive_ticks: perceive.filter((t) => t <= until + 1e-9), option_ticks: options.filter((o) => o.t <= until + 1e-9).map((o) => o.t),
    release: launch?.t ?? null, target: launch?.slot ?? null,
    chosen: chosen ? {utility: chosen.utility, separation: chosen.separation, age: chosen.age, observed_at: chosen.observed_at,
      delivered_at: chosen.observed_at != null && delay != null ? chosen.observed_at + delay : null} : null,
    best_other: final ? final.candidates.filter((c) => c.slot !== launch?.slot).sort((a, b) => b.utility - a.utility)[0] ?? null : null,
    evaluated: final?.candidates.length ?? 0, fresh_at_decision: final?.candidates.filter((c) => c.age <= (delay ?? 0) + 0.1).length ?? 0,
    gazed_reads: [...new Set(before.map((g) => g.gazed))], gazed_at_release: gazeAtRelease?.gazed ?? null,
    target_off_gaze_deg: launch && gazeAtRelease ? gazeAtRelease.off[launch.slot] ?? null : null}));
}
