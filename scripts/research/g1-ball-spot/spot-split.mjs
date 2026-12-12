// G1: for each historical ball-spot witness, separate the whistle spot rule
// from the replayed motion. Same play loop and expected spot as
// test/film-room-physics-invariants.mjs. Usage: node spot-split.mjs ROOT > OUT.jsonl
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root = process.argv[2];
const load = (f) => import(pathToFileURL(resolve(root, f)).href);
const {World} = await load('engine/world.js');
const {simulatePlay} = await load('engine/play.js');
const {nextBallY} = await load('engine/game.js');
const {YD} = await load('engine/constants.js');
const game = JSON.parse(readFileSync(resolve(root, 'web/data/game.json')));
let track, previous = null;
const step = World.prototype.step;
World.prototype.step = function (...a) {
  const out = step.apply(this, a);
  const h = this.ball.holder;
  if (h) {
    if (track.holder !== h.id) track.holder = h.id, track.holderTeam = h.team, track.best = null, track.since = this.t;
    track.positions.push({t: this.t, x: this.ball.x / YD});
    track.lastHeld = {t: this.t, x: this.ball.x / YD, id: h.id, team: h.team};
    track.seq.push({t: this.t, x: this.ball.x / YD, id: h.id});
  }
  return out;
};
try {
  for (let i = 0; i < game.plays.length; i++) {
    const cur = game.plays[i]; if (cur.kind === 'admin') continue;
    track = {holder: null, positions: [], seq: [], lastHeld: null};
    const r = simulatePlay(game, cur, {ballY: nextBallY(previous, cur)}); if (!r) continue;
    previous = r;
    let expected = null;
    if (['run', 'scramble', 'complete', 'sack', 'kneel'].includes(cur.kind) && !cur.td) expected = cur.los + cur.dir * (cur.gain ?? 0);
    if (cur.kind === 'int' || (['punt', 'kickoff'].includes(cur.kind) && cur.returner && !cur.fairCatch && !cur.touchback)) expected = cur.end;
    if (cur.kind === 'punt' && (cur.fairCatch || cur.oob)) expected = cur.land;
    if (expected == null) continue;
    const tolerance = /out_of_bounds/.test(r.end.reason) ? 1.5 : 1;
    const error = Math.abs(r.end.x - expected);
    // Carrier direction: offense plays forward along dir; returns go the other way.
    const cdir = ['int', 'punt', 'kickoff'].includes(cur.kind) ? -cur.dir : cur.dir;
    const final = track.lastHeld?.id;
    const held = track.seq.filter((s) => s.id === final);
    const fp = held.length ? held.reduce((m, s) => (s.x * cdir > m * cdir ? s.x : m), held[0].x) : null;
    const tackle = r.events.find((e) => e.type === 'tackle_complete');
    // Forward progress: the farthest forward ball point of the final carrier
    // from the first wrap on him to the whistle (driven back after contact).
    const wrap = r.events.find((e) => e.type === 'wrapped' && e.on === final);
    const after = wrap ? held.filter((s) => s.t >= wrap.t - 1e-9) : [];
    const fpc = after.length ? after.reduce((m, s) => (s.x * cdir > m * cdir ? s.x : m), after[0].x) : null;
    console.log(JSON.stringify({i, id: cur.id, kind: cur.kind, oob: !!cur.oob, expected, whistle_spot: r.end.x, reason: r.end.reason, error, tolerance, pass: error <= tolerance,
      max_carry_spot: fp, wrap_spot: after[0]?.x ?? null, wrap_signed_yd: after.length ? (after[0].x - expected) * cdir : null, wrap_t: wrap?.t ?? null, forward_progress_spot: fpc, fp_error: fpc == null ? null : Math.abs(fpc - expected),
      driven_back_yd: fpc == null ? null : (fpc - r.end.x) * cdir,
      sim_signed_yd: (r.end.x - expected) * cdir, carrier: final ?? null,
      tackle_physical_x: tackle ? tackle.physical_spot_m.x / YD : null}));
  }
} finally { World.prototype.step = step; }
