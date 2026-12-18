// Full-game opening: a skippable camera script over the live scene.
import assert from 'node:assert/strict';
import {SHOTS, INTRO_SECONDS, introShot} from '../web/saturday/intro.js';
import {clubs} from '../web/saturday/football.js';

const home = clubs[0], away = clubs[1], W = 160 / 3;
assert.ok(INTRO_SECONDS >= 12 && INTRO_SECONDS <= 20, 'opening runs 12–20 seconds: ' + INTRO_SECONDS);
assert.ok(SHOTS.every(s => s.dur >= 2.5 && s.dur <= 4.5), 'each shot holds 2.5–4.5 seconds');
assert.deepEqual(SHOTS.map(s => s.id), ['crowd', 'home', 'away', 'line', 'crane']);

const seen = [];
let last = -1;
for (let t = 0; t < INTRO_SECONDS; t += 1 / 30) {
  for (const dir of [1, -1]) {
    const s = introShot(t, home, away, {x: 25, y: W / 2}, dir);
    assert.equal(s.done, false);
    for (const v of [...s.position, ...s.look, s.fov, s.fade, s.caption]) assert.ok(Number.isFinite(v), 'finite at ' + t);
    assert.ok(s.fade >= 0 && s.fade <= 1 && s.caption >= 0 && s.caption <= 1);
    // Inside the bowl: above the turf, inside the sideline benches and end lines.
    const [x, y, z] = s.position;
    assert.ok(y > 1 && y < 40 && x > -12 && x < 112 && z > -26 && z < W + 4, 'camera inside the bowl at ' + t + ': ' + s.position);
    assert.ok(Math.hypot(...s.look.map((v, i) => v - s.position[i])) > 4, 'camera looks past its own position');
  }
  const s = introShot(t, home, away);
  assert.ok(s.index >= last, 'shots never go backwards');
  last = s.index;
  if (!seen.includes(s.title)) seen.push(s.title);
}
// Every cut fades through black and every caption is gone by the cut.
let start = 0;
for (const [i, shot] of SHOTS.entries()) {
  if (i) assert.ok(introShot(start + .01, home, away).fade > .9, 'cut into ' + shot.id + ' fades from black');
  assert.equal(introShot(start + shot.dur - .01, home, away).caption, 0, shot.id + ' caption cleared before the cut');
  start += shot.dur;
}
assert.deepEqual(seen, ['Hill Country Field', 'Austin Comets', 'Houston Orbit', 'AUS vs HOU', 'Gridiron Saturday']);
// The lineup shot follows the ball for either direction of play.
const line = SHOTS.findIndex(s => s.id === 'line');
const mid = SHOTS.slice(0, line).reduce((a, s) => a + s.dur, 0) + SHOTS[line].dur / 2;
const a = introShot(mid, home, away, {x: 70, y: 20}, -1);
assert.ok(Math.abs(a.look[0] - 70) < 2 && Math.abs(a.look[2] - 20) < 1, 'line shot looks at the ball');
assert.equal(introShot(INTRO_SECONDS, home, away).done, true);
assert.equal(introShot(INTRO_SECONDS + 5, home, away).done, true);
console.log('SATURDAY_INTRO', JSON.stringify({seconds: INTRO_SECONDS, shots: SHOTS.map(s => s.id), titles: seen}));
