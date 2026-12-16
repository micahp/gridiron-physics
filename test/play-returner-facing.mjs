// play.html's kick returner runs facing the way he runs. The renderer picks the
// gait from the angle between a player's facing and his motion (game-meshes.js
// locomotion: under 55 degrees he runs, over 125 he backpedals, in between he
// shuffles sideways). The special-teams engine used to leave the returner's
// facing wherever tracking the kick had pointed it, so once he caught the ball
// he ran 60 degrees or more off his line and the gait flipped between
// shuffles and backpedals: the sideways jitter. This reads the same frames the
// page draws (engine output mirrored as special.js does) through the renderer's
// own gait choice.
import assert from 'node:assert/strict';
import { kick, returnKick } from '../web/play/football.js';
import { GameMeshes } from '../web/mesh/game-meshes.js';
import { POSE } from '../web/pose-codes.js';

const gait = GameMeshes.prototype.locomotion;
function carrierGaits(frames, roster, hz) {
  const n = roster.length, out = [];
  for (let f = 1; f < frames.length; f++) {
    const a = frames[f - 1], b = frames[f];
    for (let i = 0; i < n; i++) {
      if (roster[i].team !== 'D' || !b[i * 6 + 5] || !a[i * 6 + 5] || b[i * 6 + 4] === POSE.DOWN) continue;
      const p = { vx: (b[i * 6] - a[i * 6]) * hz, vz: (b[i * 6 + 1] - a[i * 6 + 1]) * hz, yaw: b[i * 6 + 2], carrying: true };
      if (Math.hypot(p.vx, p.vz) < 2) continue;   // yd/s: moving, not standing in a pile
      out.push({ f, gait: gait.call(null, p, { phase: 0, stiffUntil: 0 }, 1 / hz, 0) });
    }
  }
  return out;
}

let frames = 0, running = 0, plays = 0, switches = 0, carrySeconds = 0;
const tally = list => {
  if (!list.length) return;
  plays++; frames += list.length;
  running += list.filter(x => /^(carry|stiff)/.test(x.gait)).length;
  for (let k = 1; k < list.length; k++) if (list[k].gait !== list[k - 1].gait && list[k].f === list[k - 1].f + 1) switches++;
  carrySeconds += list.length / 30;
};
// The CPU's own returns, as play.html plays them when the human kicks.
for (let seed = 0; seed < 40; seed++) for (const type of ['kickoff', 'punt']) {
  const m = { side: 0, x: type === 'punt' ? 30 + seed % 20 : 35, dir: seed % 2 ? 1 : -1, q: 1, clock: 900 };
  const k = kick(m, type, 0.8 + (seed % 5) * 0.05, [seed % 4, (seed + 1) % 4 === seed % 4 ? 0 : (seed + 1) % 4], 7000 + seed);
  tally(carrierGaits(k.frames, k.roster, k.hz));
}
// Human returns: the stick steers upfield for a second after the catch, then is let go.
for (let seed = 0; seed < 12; seed++) {
  const m = { side: 1, x: 35, dir: seed % 2 ? 1 : -1, q: 1, clock: 900 };
  const s = returnKick(m, 'kickoff', 0.9, [1, 2], 9100 + seed);
  let caughtAt = null;
  for (let t = 0; t < 30 * 30 && s.step(); t++) {
    const w = s.world, carrier = w?.ball?.holder;
    if (carrier && carrier.team === 'R' && caughtAt == null) caughtAt = t;
    const steer = caughtAt != null && t - caughtAt < 30;
    s.control.x = steer ? 0.3 : 0; s.control.y = steer ? 1 : 0;
  }
  const r = s.result();
  if (r) tally(carrierGaits(r.frames, r.roster, r.hz));
}
const share = running / frames, perSecond = switches / carrySeconds;
console.log(`play returner facing: ${plays} returns, ${frames} moving carrier frames, ${(share * 100).toFixed(1)}% drawn running, ${perSecond.toFixed(2)} gait switches per second`);
assert.ok(plays >= 40, `only ${plays} returns had a moving carrier`);
assert.ok(share >= 0.97, `the returner is drawn running in only ${(share * 100).toFixed(1)}% of his moving frames; the rest are shuffles or backpedals`);
assert.ok(perSecond < 0.3, `the returner's gait flips ${perSecond.toFixed(2)} times a second`);
