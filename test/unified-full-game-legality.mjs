import assert from 'node:assert/strict';
import fs from 'node:fs';
import { simulateLocalPossessionScrimmage } from '../engine/autonomous/simulator.js';
import { FIELD_W_YD } from '../engine/constants.js';

// Five unified calls that stopped LP full games in the 2026-12-17 policy panel, stored as LP sent them.
const dir = new URL('./fixtures/full-game-legality-2026-12-17/', import.meta.url);
const calls = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.call.json'))
  .map((f) => [f.replace('.call.json', ''), JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))]));
assert.equal(Object.keys(calls).length, 5);

// Deepest player of a team past the end line while the QB still holds the ball.
// Chasing a thrown ball is not a route or a coverage point, so those frames do not count.
const deepestBeforeThrow = (r, team, slot = /./) => {
  const { roster, frames } = r.trajectory, qb = roster.findIndex((p) => p.team === 'O' && p.slot === 'QB');
  let deepest = -Infinity;
  for (const fr of frames.filter((fr) => fr[qb * 6 + 5] === 1)) roster.forEach((p, i) => {
    if (p.team === team && slot.test(p.slot)) deepest = Math.max(deepest, fr[i * 6] - 110, -10 - fr[i * 6]);
  });
  return deepest;
};

// Four verticals near the goal line: receivers ran past the end line and drew a foul spot behind it.
for (const name of ['2-unified-pass_2026_12_CHI_DET_300002', '2-unified-pass_2026_12_DEN_PIT_300002',
  '2-unified-pass_2026_12_GB_LA_300001', '3-unified-pass-run_2026_12_GB_LA_300001']) {
  const r = simulateLocalPossessionScrimmage(structuredClone(calls[name]));
  assert.equal(r.status, 'complete', name);
  for (const e of r.events.filter((x) => x.type === 'pass_interference')) {
    assert.ok(e.spot.x >= -10 && e.spot.x <= 110 && e.spot.y >= 0 && e.spot.y <= FIELD_W_YD,
      `${name}: pass interference spot ${JSON.stringify(e.spot)} is outside the field`);
  }
  // Called routes stop one yard inside the end line. Before that limit the go and seam
  // runners reached 16 to 23 yards past it before the throw.
  const routeDepth = deepestBeforeThrow(r, 'O', /^WR|^TE$/);
  assert.ok(routeDepth < 3, `${name}: a route runner went ${routeDepth.toFixed(1)} yards past the end line`);
  // Zone landmarks and man pursuit points stop at the same line. Before that limit a free
  // safety's deep zone point sat 12 yards past it.
  const coverDepth = deepestBeforeThrow(r, 'D');
  assert.ok(coverDepth < 3, `${name}: a defender went ${coverDepth.toFixed(1)} yards past the end line`);
}

// Strip sack: the defense recovers, so the final reason is tackle. The sacker must still be listed.
{
  const name = '2-unified-pass_2026_12_GB_LA_300002';
  const a = simulateLocalPossessionScrimmage(structuredClone(calls[name]));
  const b = simulateLocalPossessionScrimmage(structuredClone(calls[name]));
  const sack = a.events.find((e) => e.type === 'sack');
  assert.ok(sack, `${name}: the stored witness sack no longer occurs`);
  assert.ok(a.events.some((e) => e.type === 'fumble' || e.type === 'fumble_recovery') || a.result.fumble, `${name}: no fumble`);
  assert.deepEqual(a.participants.sackers, [sack.defender_id]);
  assert.deepEqual(a.participants, b.participants);
  assert.equal(a.events.length, b.events.length);
}

console.log('unified full-game legality: 5 stored calls ok');
