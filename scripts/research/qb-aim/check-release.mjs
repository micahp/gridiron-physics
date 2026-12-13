// Check-release availability (2026-12-11). At every QB decision tick on plays
// with a check-release back, record what the QB has (his delivered view of the
// back and of each defender, the time since the snap, the expected arrival
// time) and the truth at arrival (has the back released, is he engaged). The
// truth comes from the same call with the throw blocked (no-throw.patch), so
// the back's later movement does not depend on the decision. Read only.
// Usage: node check-release.mjs HEAD_ROOT NO_THROW_ROOT SEED > OUT.jsonl
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadLab, YD} from './lab.mjs';
const [headRoot, noThrowRoot, seed] = process.argv.slice(2);
const head = await loadLab(headRoot), blocked = await loadLab(noThrowRoot);
const memoryOf = async (root) => (await import(pathToFileURL(resolve(root, 'engine/autonomous/perception.js')).href)).ObservationMemory;
const headMemory = await memoryOf(headRoot);

function run(lab, Memory, call, noThrow) {
  const qbId = call.offense.lineup.QB, backId = call.offense.lineup[Object.entries(call.assignments.offense).find(([, t]) => t.check_release)[0]];
  const ests = new Map(), decisions = [], ticks = new Map();
  let receivedAt = null, spot = null, launch = null;
  const capture = Memory?.prototype.capture, estimate = Memory?.prototype.estimate;
  if (Memory) {
    Memory.prototype.capture = function (observer, ...rest) { this.owner ??= observer?.id; return capture.call(this, observer, ...rest); };
    Memory.prototype.estimate = function (id, now) {
      const e = estimate.call(this, id, now);
      if (e && this.owner === qbId) { if (!ests.has(now)) ests.set(now, new Map()); ests.get(now).set(id, structuredClone(e)); }
      return e;
    };
  }
  lab.World.prototype.auditDecision = function (type, data) {
    if (type === 'qb_options') decisions.push({t: this.t, candidates: data.candidates.map((c) => ({id: c.id, utility: c.utility}))});
    if (type === 'qb_launch') launch ??= {t: this.t, target: data.target_id};
  };
  const step = lab.World.prototype.step;
  lab.World.prototype.step = function (...args) {
    spot ??= {x: this.ball.x, y: this.ball.y};
    const out = step.apply(this, args);
    const qb = this.players.find((p) => p.id === qbId), back = this.players.find((p) => p.id === backId);
    receivedAt ??= this.ball.receivedAt ?? null;
    ticks.set(this.t, {qb: {x: qb.p.x, y: qb.p.y}, back: {x: back.p.x, y: back.p.y}, released: !!back.ai.protectionReleased, engaged: !!back.engaged});
    return out;
  };
  if (noThrow) globalThis.__QB_NO_THROW = true;
  let result;
  try { result = lab.simulate(structuredClone(call)); }
  finally {
    delete globalThis.__QB_NO_THROW;
    lab.World.prototype.step = step; delete lab.World.prototype.auditDecision;
    if (Memory) { Memory.prototype.capture = capture; Memory.prototype.estimate = estimate; }
  }
  return {qbId, backId, ests, decisions, ticks, receivedAt, spot, launch, result};
}

const near = (ticks, t) => { let best = null; for (const k of ticks.keys()) if (best == null || Math.abs(k - t) < Math.abs(best - t)) best = k; return best != null && Math.abs(best - t) < 0.01 ? ticks.get(best) : null; };
for (const play of head.plays) for (const coverage of ['man', 'zone', 'man_blitz', 'zone_blitz']) for (const side of ['right', 'left']) {
  const call = head.call(play, Number(seed), {coverage, side});
  if (!Object.values(call.assignments.offense).some((t) => t.check_release)) continue;
  const h = run(head, headMemory, call, false), cf = run(blocked, null, call, true);
  const defense = new Set(Object.values(call.defense.lineup));
  // The blocked run must match the real run up to the release.
  const until = h.launch?.t ?? Infinity;
  const matches = [...h.ticks].every(([t, a]) => t > until + 1e-9 || JSON.stringify(cf.ticks.get(t)) === JSON.stringify(a));
  const release = cf.result.events.find((e) => e.type === 'protection_release' && e.player_id === h.backId)?.t ?? null;
  const dir = call.situation.offense_direction ?? 1, los = h.spot.x;
  const pocket = {x: los - dir * 5.2 * YD, y: h.spot.y};
  for (const d of h.decisions) {
    if (h.launch && d.t > h.launch.t + 1e-9) break;
    const seen = h.ests.get(d.t) ?? new Map(), back = seen.get(h.backId), self = h.ticks.get(d.t)?.qb;
    if (!back || !self) continue;
    const flight = Math.min(1.25, Math.max(0.32, Math.hypot(back.position.x - self.x, back.position.y - self.y) / (16 * YD)));
    const arrival = d.t + flight, atArrival = near(cf.ticks, arrival);
    // Seen rushers in the zone the back protects (the called check: block a
    // rusher who reaches the pocket area, else release).
    const defenders = [...seen.entries()].filter(([id, e]) => defense.has(id) && !e.down && e.confidence > 0.12);
    const inZone = (p) => Math.hypot(p.x - pocket.x, p.y - pocket.y) < 3.2 * YD && (p.x - los) * dir / YD < 1.5;
    const threats = defenders.filter(([, e]) => inZone(e.position));
    // The same zone with each seen rusher moved on at his seen velocity to the
    // end of the called check (0.9 s after the snap), or now if that has passed.
    const check = Math.max(d.t, (h.receivedAt ?? 0) + 0.9);
    const threatsAtCheck = defenders.filter(([, e]) => inZone({x: e.position.x + e.velocity.x * (check - d.t), y: e.position.y + e.velocity.y * (check - d.t)}));
    console.log(JSON.stringify({play: play.id, coverage, side, seed: Number(seed), t: d.t, received_at: h.receivedAt, pre_release_match: matches,
      decision_final: !!h.launch && Math.abs(d.t - h.launch.t) < 1e-9, thrown_to_back: !!h.launch && Math.abs(d.t - h.launch.t) < 1e-9 && h.launch.target === h.backId,
      qb: {back_age: back.ageSeconds, back_forward_yd: (back.position.x - los) * dir / YD, back_forward_speed: back.velocity.x * dir,
        back_speed: Math.hypot(back.velocity.x, back.velocity.y), back_candidate: d.candidates.some((c) => c.id === h.backId),
        back_utility: d.candidates.find((c) => c.id === h.backId)?.utility ?? null, flight, arrival,
        since_snap_at_arrival: h.receivedAt == null ? null : arrival - h.receivedAt, seen_threats: threats.length, seen_threats_at_check: threatsAtCheck.length,
        nearest_seen_defender_to_back_yd: Math.min(...defenders.map(([, e]) => Math.hypot(e.position.x - back.position.x, e.position.y - back.position.y) / YD))},
      truth: {released_now: !!h.ticks.get(d.t)?.released, engaged_now: !!h.ticks.get(d.t)?.engaged, release_t: release,
        known_at_arrival: !!atArrival, available_at_arrival: atArrival ? atArrival.released && !atArrival.engaged : null,
        engaged_at_arrival: atArrival ? atArrival.engaged : null}}));
  }
}
