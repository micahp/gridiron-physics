// Playable full game (owner request 2026-12-16): playable.html offers a full
// game next to the single inside-zone snap. The full game is play.html's own
// game code (web/play/rules.js, cpu.js, football.js, special.js), driven by
// web/playable/full-game.js; this test steps the same calls synchronously.
// It checks game flow only: kickoff formation, players set before the snap,
// clock and quarters, possession changes, halftime kickoff, overtime and the
// final. No outcome or scoring rate is a pass condition.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { scrimmage, kick, returnKick } from '../web/play/football.js';
import { executorOf } from '../web/play/executors.js';

const html = await readFile(new URL('../playable.html', import.meta.url), 'utf8');
const mode = html.match(/<select id="mode"[\s\S]*?<\/select>/)?.[0] ?? '';
assert.match(mode, /value="single"/, 'playable.html: no single-play mode option');
assert.match(mode, /value="game"/, 'playable.html: no full-game mode option');

const { createFullGame } = await import('../web/playable/full-game.js');
const FIELD_W = 53.333;

// What live.js posts as 'ready': the roster and its first frame, before the snap.
function ready(job) {
  if (job.kick) { const f = kick(job.m, job.kick, 1, job.teams, job.seed); return { roster: f.roster, frame: f.frames[0] }; }
  const s = scrimmage(job.m, job.teams, job.concept, job.shell, job.side, job.seed);
  return { roster: s.play.roster, frame: s.play.frames[0] };
}

// What live.js posts as 'end' once the play is stepped to the whistle. The
// player's input: none, except a throw to the first route on its own passes
// (the human quarterback only throws when a receiver is picked).
function play(job) {
  if (job.kick) {
    if (['kickoff', 'safety_kick', 'punt'].includes(job.kick) && job.m.side === 1) {
      const r = returnKick(job.m, job.kick, job.power, job.teams, job.seed);
      while (r.step());
      const o = r.result();
      return { executorId: o.executorId, terminal: o.terminal, failure: o.failure, special: o.special, carrier_id: o.carrier_id };
    }
    const f = kick(job.m, job.kick, job.power, job.teams, job.seed);
    return { executorId: f.executorId, terminal: f.terminal, failure: f.failure, special: f.special, carrier_id: f.carrier_id };
  }
  const s = scrimmage(job.m, job.teams, job.concept, job.shell, job.side, job.seed);
  if (job.m.side === 0 && s.routes.length) s.control.target = s.routes[0];
  while (s.play.step());
  const r = s.play.result();
  return { executorId: executorOf(r), terminal: r.terminal, possession_team: r.possession_team, pass: r.throw, failure: r.failure, carrier_id: r.carrier_id };
}

function checkKickoffFormation(job, { roster, frame }) {
  const at = (id) => { const i = roster.findIndex((p) => p.id === id); return { x: frame[6 * i], y: frame[6 * i + 1] }; };
  const dir = job.m.dir, spot = dir > 0 ? job.m.x : 100 - job.m.x;
  assert.equal(roster.length, 22, 'kickoff: not 22 players');
  assert.ok(!roster.some((p) => /\.(QB|C|LT|RT|WR\d|RB)$/.test(p.id)), 'kickoff: scrimmage positions on the field');
  const k = at('O.K');
  assert.ok(Math.abs(k.x - spot) < 0.6, `kickoff: kicker not at the kick spot (${k.x.toFixed(1)} vs ${spot})`);
  const cover = roster.filter((p) => p.team === 'O' && p.id !== 'O.K').map((p) => at(p.id));
  const ys = cover.map((p) => p.y);
  assert.equal(cover.length, 10, 'kickoff: not ten in coverage');
  assert.ok(Math.max(...ys) - Math.min(...ys) > 35, 'kickoff: coverage not spread across the field');
  const ret = roster.filter((p) => p.team === 'D').map((p) => at(p.id));
  // Every receiving player is downfield of the ball, on the receiving side.
  for (const p of ret) assert.ok((p.x - spot) * dir > 5, `kickoff: receiving player at ${p.x.toFixed(1)} is not downfield of the ball at ${spot}`);
  assert.ok((at('D.R').x - spot) * dir > 45, 'kickoff: returner not deep');
}

function checkSet(job, { roster, frame }) {
  assert.equal(roster.length, 22, 'pre-snap: not 22 players');
  const los = frame[roster.length * 6];
  for (let i = 0; i < roster.length; i++) {
    const x = frame[6 * i], y = frame[6 * i + 1];
    assert.ok(Number.isFinite(x) && y > -1 && y < FIELD_W + 1, `pre-snap: ${roster[i].id} off the field`);
    if (job.kick) continue;
    // Offense behind the ball, defense across it (attacking direction m.dir).
    const ahead = (x - los) * job.m.dir;
    if (roster[i].team === 'O') assert.ok(ahead < 0.6, `pre-snap: ${roster[i].id} ahead of the ball`);
    else assert.ok(ahead > 0, `pre-snap: ${roster[i].id} behind the ball`);
  }
}

// Plays a game to the end. dt: seconds of dead-ball time between snaps.
function runGame(g, { dt = 8, limit = 400, onPlay } = {}) {
  const log = [];
  let quarter = g.m.q, clock = g.m.clock;
  for (let n = 0; n < limit && g.m.break !== 'Final'; n++) {
    if (g.m.break) g.resume();
    const toss = g.coin();
    if (toss) log.push({ toss, q: g.m.q });
    const event = g.tick(dt);
    if (event) { log.push({ event, q: g.m.q }); continue; }
    const job = g.prepare(g.choices().default);
    const r = ready(job);
    onPlay?.(job, r);
    if (job.kick === 'kickoff') checkKickoffFormation(job, r);
    checkSet(job, r);
    const before = { q: g.m.q, clock: g.m.clock, side: g.m.side };
    const d = play(job);
    const label = g.settle(d);
    assert.ok(g.m.q > before.q || g.m.clock <= before.clock + 1e-9, `clock went up within a quarter (${before.clock} -> ${g.m.clock})`);
    assert.ok(g.m.q >= quarter, 'quarter went backwards');
    if (g.m.q === quarter) assert.ok(g.m.clock <= clock + 1e-9 || g.m.q === 5);
    quarter = g.m.q; clock = g.m.clock;
    log.push({ kick: job.kick, side: before.side, q: before.q, after: g.m.side, label });
  }
  return log;
}

let otReached = false;
for (const seed of [7, 8, 9]) {
  const t0 = Date.now();
  const g = createFullGame({ teams: [0, 1], length: 60, seed });
  const log = runGame(g);
  const plays = log.filter((e) => 'label' in e);
  assert.equal(g.m.break, 'Final', `seed ${seed}: game never ended`);
  assert.equal(plays[0].kick, 'kickoff', `seed ${seed}: game does not open with a kickoff`);
  for (const q of [2, 3, 4]) assert.ok(plays.some((p) => p.q === q), `seed ${seed}: no play in quarter ${q}`);
  const q3 = plays.find((p) => p.q === 3);
  assert.equal(q3.kick, 'kickoff', `seed ${seed}: second half does not open with a kickoff`);
  assert.equal(q3.side, 1 - plays[0].side, `seed ${seed}: same team kicked off both halves`);
  const changes = plays.filter((p, i) => i && p.side !== plays[i - 1].side).length;
  assert.ok(changes >= 3, `seed ${seed}: possession changed only ${changes} times`);
  const logged = [0, 1].map((t) => g.m.scoring.filter((s) => s.team === t).reduce((a, s) => a + s.points, 0));
  assert.deepEqual(logged, g.m.score, `seed ${seed}: score does not match the scoring log`);
  if (g.m.q === 5) otReached = true;
  if (g.m.score[0] === g.m.score[1]) assert.equal(g.m.q, 5, `seed ${seed}: tie after regulation without overtime`);
  console.log(`seed ${seed}: final ${g.m.score.join('-')} in Q${g.m.q}, ${plays.length} plays, ${changes} possession changes, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

// Overtime from a tie at the end of regulation.
{
  const g = createFullGame({ teams: [0, 1], length: 60, seed: 11 });
  g.coin();
  Object.assign(g.m, { q: 4, clock: 1, score: [7, 7], pending: null, break: '', clockRunning: false, playClock: 25 });
  g.m.side = 0; g.m.x = 25; g.m.line = 35; g.m.down = 1; g.m.dir = 1;
  const kicks = [];
  runGame(g, { onPlay: (job) => job.kick === 'kickoff' && kicks.push(job.m.q) });
  assert.ok(kicks.includes(5), 'tied regulation: no overtime kickoff');
  assert.equal(g.m.q, 5, 'tied regulation did not go to overtime');
  assert.equal(g.m.break, 'Final');
  otReached = true;
  console.log(`overtime: final ${g.m.score.join('-')}`);
}
assert.ok(otReached);
// The pre-kick hint ("tap KICK") is replaced once the ball is kicked, so the
// screen never tells the player to tap a button that has gone.
{
  const page = await readFile(new URL('../web/playable/game-page.js', import.meta.url), 'utf8');
  const go = page.match(/function go\(\) \{[\s\S]*?\n  \}/)?.[0] ?? '';
  assert.ok(go, 'game-page.js: no go()');
  assert.match(go, /el\.status\.textContent\s*=/, 'game-page.js: go() leaves the pre-snap hint on screen during the play');
}
console.log('playable full game: ok');
