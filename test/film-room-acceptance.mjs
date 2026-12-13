// Film Room acceptance: historical reconstruction keeps the recorded result.
// Mode-specific; shared physics invariants are in film-room-physics-invariants.mjs.
// The recorded-spot gate is test/validate.mjs --strict; contact continuity
// (whistle at the physical ball, no warping) is historical-tackle-continuity.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulatePlay } from '../engine/play.js';
import { nextBallY } from '../engine/game.js';

const game = JSON.parse(readFileSync(new URL('../web/data/game.json', import.meta.url)));
let previous = null, target = null, targetSource = null;
for (const current of game.plays) {
  if (current.kind === 'admin') continue;
  const r = simulatePlay(game, current, { ballY: nextBallY(previous, current) });
  if (!r) continue;
  previous = r;
  if (current.id === '4018729951469') { target = r; targetSource = current; }
}
assert.ok(target, 'direct-snap witness present');
// A historically identified direct snap goes to the named runner: no QB touch or handoff.
const snap = target.events.find((e) => e.type === 'snap');
const firstPossession = target.frames.flatMap((f, k) => target.roster.flatMap((p, j) => f[j * 6 + 5] > .5 ? [{ id: p.id, t: target.t0 + k / target.hz }] : []))[0];
const handoffs = target.events.filter((e) => e.type === 'handoff');
assert.match(targetSource.text, /Direct snap to R\.Harvey/i, 'fixture provenance');
assert.equal(targetSource.carrier, '4568490', 'historical direct-snap recipient');
const pass = snap?.to === targetSource.carrier && firstPossession?.id === targetSource.carrier && handoffs.length === 0;
console.log('FILM_ROOM_ACCEPTANCE ' + JSON.stringify({ check: 'direct-snap-possession', pass, play: targetSource.id }));
assert.ok(pass, 'direct snap reaches the named runner without a handoff');
