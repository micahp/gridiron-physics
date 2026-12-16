// When play.html is waiting on a kickoff or safety kick call, the field shows
// that kick's own lineup, the dynamic kickoff of docs/PHYSICS.md: the kicker on
// the spot, ten cover men across the field on the receivers' 40 (25 yards past
// the spot), the return team spread across the 35 to 30 set-up zone and the
// returner deep. Two things were wrong. The call screen kept whatever the last
// play left on the field (for example the extra point's formation), and the
// engine lined the return team up in two tight rows of five behind the kicker,
// which reads as a scrimmage formation.
import assert from 'node:assert/strict';

// Just enough browser for game.js to load in node; the WebGL view is replaced below.
const element = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'classList' ? { add() {}, remove() {}, toggle() {} } : k === 'style' ? { setProperty() {} } : typeof k === 'string' ? (() => element()) : undefined, set: (t, k, v) => (t[k] = v, true) });
globalThis.window = globalThis;
globalThis.document = { getElementById: element, createElement: element, addEventListener() {}, documentElement: element(), hidden: false };
globalThis.location = { search: '' };
globalThis.requestAnimationFrame = () => 0;
const realError = console.error; console.error = () => {};
const { Game } = await import('../web/play/game.js');
console.error = realError;
const { match, resolveToss } = await import('../web/play/rules.js');

function called(setup) {
  const g = Object.create(Game.prototype);
  const shown = [];
  g.view = { prepare: (...a) => shown.push(a), select() {}, draw() {} };
  g.teams = [0, 1]; g.random = () => 0.5;
  g.callPanel = (items, message) => { g.panel = { items, message }; };
  g.setPhase = p => { g.phase = p; };
  g.m = match(240, 'toss'); setup(g.m);
  g.showCalls();
  return { g, shown };
}

const cases = [
  ['you receive the opening kickoff', m => resolveToss(m, 0, 'receive')],
  ['you kick the opening kickoff', m => resolveToss(m, 0, 'kick')],
  ['safety kick from your 20', m => { resolveToss(m, 0, 'kick'); m.pending = 'safety_kick'; m.x = 20; }],
];
for (const [name, setup] of cases) {
  const { g, shown } = called(setup);
  const m = g.m;
  assert.ok(['kickoff', 'safety_kick'].includes(m.pending), name + ': not a free kick state');
  assert.match(g.panel.message, /Kickoff|Safety free kick/, name + ': the call panel is not the kick call');
  assert.equal(shown.length, 1, name + ': the field was not given the kick lineup while the kick is being called');
  const [roster, , frame, , kind] = shown[0];
  assert.equal(kind, m.pending, name + ': lineup drawn as the wrong kind of play');
  const at = id => { const i = roster.findIndex(r => r.id === id); assert.ok(i >= 0, name + ': no ' + id); return { x: frame[i * 6], y: frame[i * 6 + 1] }; };
  const spot = m.dir === 1 ? m.x : 100 - m.x, upfield = m.dir;
  const kicker = at('O.K'), ball = { x: frame[roster.length * 6], y: frame[roster.length * 6 + 1] };
  assert.ok(Math.abs(kicker.x - spot) < 0.6, `${name}: kicker at ${kicker.x.toFixed(1)}, kick spot ${spot}`);
  assert.ok(Math.abs(ball.x - spot) < 0.6, `${name}: ball at ${ball.x.toFixed(1)}, kick spot ${spot}`);
  const past = p => (p.x - spot) * upfield;   // yards past the kick spot, toward the receivers
  const cover = roster.filter(r => r.id.startsWith('O.C')).map(r => at(r.id));
  assert.equal(cover.length, 10, name + ': ten cover men');
  for (const c of cover) assert.ok(Math.abs(past(c) - 25) <= 1, `${name}: cover man ${past(c).toFixed(1)} yards past the spot, not on the receivers' 40`);
  const ys = cover.map(c => c.y).sort((a, b) => a - b);
  assert.ok(ys[9] - ys[0] > 40, name + ': cover men are not spread across the field');
  assert.ok(cover.filter(c => c.y < ball.y).length >= 4 && cover.filter(c => c.y > ball.y).length >= 4, name + ': fewer than four cover men on a side of the ball');
  const blockers = roster.filter(r => r.id.startsWith('D.B')).map(r => at(r.id));
  assert.equal(blockers.length, 10, name + ': ten return blockers');
  for (const b of blockers) assert.ok(past(b) >= 30 && past(b) <= 35, `${name}: return blocker ${past(b).toFixed(1)} yards past the spot, outside the set-up zone`);
  const bys = blockers.map(b => b.y).sort((a, b) => a - b);
  assert.ok(bys[9] - bys[0] > 25, name + ': return blockers are bunched, not spread across the set-up zone');
  const returner = at('D.R');
  assert.ok(past(returner) >= 45, `${name}: returner ${past(returner).toFixed(1)} yards past the spot, not deep in the landing zone`);
}
console.log(`play kick lineup: ${cases.length} free kick calls show the kick lineup`);
