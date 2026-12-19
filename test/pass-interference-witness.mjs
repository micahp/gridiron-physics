// Officiating-layer witnesses: the rules controllers must enforce the fouls
// the engine detects, and must not settle a malformed result halfway.
//
// Covers (audit findings, Dec 2026):
// - P0 pass interference: detected fouls produce an accepted enforcement in
//   Playable and Saturday. Acceptance is decided on the complete resulting
//   state (points, possession, down and line to gain), not field position.
// - End-zone spot: a foul beyond the goal line is enforced at the opponent's
//   one-yard line, progress x = 99, with the previous-spot half-distance
//   exception from the LP reducer. Checked in both driving directions.
// - Precedence: an accepted foul supersedes a defensive touchdown, a safety and
//   a touchback, and a nullified turnover or sack is not counted.
// - Try: a failed two-point try replays from the enforced spot; a try-type
//   change keeps that spot; a good try stands.
// - Parity: engine/officiating.js agrees with the Legendary Picks penalty
//   reducer (research/lp-bridge/scripts/nfl_sequence/penalty_enforcement.py) on
//   five tested placement cases. Not a claim of acceptance, clock, statistics or
//   full-game reducer parity.
// - Eligibility: a foul not more than one yard beyond the line, or in the
//   offense's own end zone, is recorded but never classified as DPI.
// - Rule 4-8-2 Article 2: an accepted defensive foul on an expiring down earns an
//   untimed down in any period; consecutive untimed downs are allowed (Playable
//   and Saturday). The offense's election is taken automatically by policy.
// - Rule 8-5-1: DPI is an act more than one yard beyond the line of scrimmage.
// - P1 play clock, try penalty survival, one-point safety, Saturday atomicity.
// - Natural detection: the Playable worker must produce both an accepted
//   and a declined DPI from timed quarterback inputs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { match, settle, tickBetween, chooseTry } from '../web/play/rules.js';
import { match as saturdayMatch, settle as saturdaySettle } from '../web/saturday/rules.js';
import { foulsOf, enforcementFor } from '../engine/officiating.js';

// Direction helpers. Progress x: 0 offense's goal, 100 opponent's goal. The
// engine frame is mirrored for dir -1 (q2 with the offense on the left side).
// The play controller derives dir from side and quarter: side 0, q1 -> dir 1,
// side 0, q2 -> dir -1.
const DIRS = [{ q: 1, dir: 1 }, { q: 2, dir: -1 }];
const engineX = (dir, progress) => (dir === 1 ? progress : 100 - progress);
const frame = (q, x, extra = {}) => ({ ...match(), q, clock: 300, x, line: Math.min(100, x + 10), down: 2, dir: q === 1 ? 1 : -1, ...extra });
const dpi = (dir, progress) => foulsOf([{ type: 'pass_interference', t: 4.5, defender_id: 'D.NB', receiver_id: 'O.WR3', spot: { x: engineX(dir, progress), y: 10 } }]);
const endEngine = dir => engineX(dir, 103); // a spot 3 yards past the goal line

// --- shared officiating primitives -----------------------------------------
{
  const fouls = foulsOf([
    { type: 'whistle', t: 5 },
    { type: 'pass_interference', t: 4.583, defender_id: 'D.NB', receiver_id: 'O.WR3', spot: { x: 46.22, y: 10 } },
  ]);
  assert.equal(fouls.length, 1);
  assert.equal(fouls[0].kind, 'pass_interference');
  assert.equal(fouls[0].team, 'D');
  const base = { fouls, dir: 1, previous: 25, down: 4, line: 35 };
  // Accepted: incomplete pass, the offense keeps the ball -> first down at the spot.
  const accepted = enforcementFor({ ...base, terminal: { reason: 'incomplete', spot: { x: 30, y: 10 }, time: 5 }, possession_team: 'O' });
  assert.ok(accepted && Math.abs(accepted.spot - 46.22) < 1e-9, 'foul spot carried');
  // Declined: an offensive touchdown stands, whoever the play was.
  assert.equal(enforcementFor({ ...base, terminal: { reason: 'touchdown', spot: { x: 100, y: 10 }, time: 5 }, possession_team: 'O' }), null, 'offensive touchdown');
  // Accepted: a defensive touchdown is negated by the penalty (no auto-decline).
  const defTd = enforcementFor({ ...base, terminal: { reason: 'touchdown', spot: { x: 30, y: 10 }, time: 5 }, possession_team: 'D' });
  assert.ok(defTd && Math.abs(defTd.spot - 46.22) < 1e-9, 'defensive touchdown negated by the foul');
  // Accepted on a turnover: the offense regains possession at the foul spot.
  const onTurnover = enforcementFor({ ...base, terminal: { reason: 'interception', spot: { x: 60, y: 10 }, time: 5 }, possession_team: 'D' });
  assert.ok(onTurnover && Math.abs(onTurnover.spot - 46.22) < 1e-9, 'interception with DPI accepted');
  // Declined: a completed pass kept at or beyond the foul spot is a first down
  // that is at least as good as the penalty's first down.
  const beyond = enforcementFor({ ...base, fouls: dpi(1, 45), terminal: { reason: 'tackle', spot: { x: 75, y: 10 }, time: 5 }, possession_team: 'O' });
  assert.equal(beyond, null, 'first-down catch beyond the foul spot declines');
  // Accepted on a completed pass short of the foul spot.
  const short = enforcementFor({ ...base, fouls: dpi(1, 70), terminal: { reason: 'tackle', spot: { x: 45, y: 10 }, time: 5 }, possession_team: 'O' });
  assert.ok(short && Math.abs(short.spot - 70) < 1e-9, 'catch short of the foul spot accepts');
  // Accepted when the completed play is past the foul spot but not a first down:
  // the automatic first down at the foul spot is the better down and distance.
  const beyondNoFirst = enforcementFor({ ...base, fouls: dpi(1, 45), terminal: { reason: 'tackle', spot: { x: 55, y: 10 }, time: 5 }, possession_team: 'O', line: 70 });
  assert.ok(beyondNoFirst && Math.abs(beyondNoFirst.spot - 45) < 1e-9, 'short-of-line play beyond the spot accepts');
  // Missing controller state is an error, not a silent default.
  assert.throws(() => enforcementFor({ fouls, dir: 1, terminal: { reason: 'incomplete', spot: { x: 30, y: 10 } }, possession_team: 'O' }), /requires previous/);
  assert.equal(enforcementFor({ fouls: [], dir: 1, previous: 25, down: 1, line: 35, terminal: { reason: 'incomplete', spot: { x: 30, y: 10 }, time: 5 }, possession_team: 'O' }), null, 'no foul, no enforcement');
  console.log('foul extraction and acceptance decisions pass');
}

// --- End-zone spot and previous-spot half-distance, both directions ---------
{
  for (const { q, dir } of DIRS) {
    // Previous spot 10 yards out: the foul beyond the goal line is enforced at the one.
    const m = frame(q, 90, { down: 2 });
    const label = settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 103),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 90), y: 10 }, time: 5 }, possession_team: 'O' });
    assert.match(label, /Pass interference/);
    assert.equal(m.x, 99, `dir ${dir}: next snap at the opponent's one-yard line (progress)`);
    assert.equal(m.dir, dir, `dir ${dir}: driving direction after enforcement`);
    assert.equal(engineX(m.dir, m.x), engineX(dir, 99), `dir ${dir}: next snap in engine coordinates`);
    assert.equal(m.down, 1); assert.equal(m.line, 100);
    assert.equal(m.side, 0); assert.equal(m.score[0] + m.score[1], 0);
    assert.deepEqual(m.stats[0], { snaps: 1, yards: 0, takeaways: 0, firsts: 1, sacks: 0 }, `dir ${dir}: offense stats`);
    assert.deepEqual(m.stats[1], { snaps: 0, yards: 0, takeaways: 0, firsts: 0, sacks: 0 }, `dir ${dir}: defense stats`);
    assert.equal(m.clockRunning, false); assert.equal(m.playClock, 25);
  }
  // Previous spot inside the two: the ball goes half the distance to the goal.
  for (const { q, dir } of DIRS) {
    const m = frame(q, 99.5, { down: 3 });
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 101),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 99.5), y: 10 }, time: 5 }, possession_team: 'O' });
    assert.ok(Math.abs(m.x - 99.75) < 1e-9, `dir ${dir}: half the distance from 99.5 is 99.75, got ${m.x}`);
    assert.equal(m.down, 1);
  }
  console.log('end-zone DPI enforced at the one-yard line in both directions (half-distance inside the two)');
}

// --- Playable: enforcement through settle, both directions ------------------
{
  for (const { q, dir } of DIRS) {
    const m = frame(q, 25, { down: 4, line: 35 });
    const label = settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 46.22),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 30), y: 10 }, time: 5 }, possession_team: 'O' });
    assert.match(label, /Pass interference/);
    assert.equal(m.side, 0, 'offense keeps possession');
    assert.equal(m.down, 1, 'first down enforced');
    assert.ok(Math.abs(m.x - 46.22) < 1e-9, `ball at foul spot, dir ${dir}: ${m.x}`);
    assert.equal(engineX(m.dir, m.x), engineX(dir, 46.22), 'next snap in engine coordinates');
    assert.equal(m.clockRunning, false, 'clock stopped');
    assert.equal(m.playClock, 25, 'accepted penalty is administrative');
    assert.deepEqual(m.stats[0], { snaps: 1, yards: 0, takeaways: 0, firsts: 1, sacks: 0 });
  }
  // No foul: the ordinary settlement is untouched.
  const m = { ...match(), x: 25, line: 35, down: 4 };
  settle(m, { executorId: 'gridiron.autonomous-pass.v1',
    terminal: { reason: 'incomplete', spot: { x: 30, y: 10 }, time: 5 }, possession_team: 'O' });
  assert.equal(m.side, 1, 'no enforcement without a foul: turnover on downs');
  assert.equal(m.x, 75, 'defense takes over where the pass fell');
  // Same result on an early down: just the next down, no enforcement.
  const early = { ...match(), x: 25, line: 35, down: 1 };
  settle(early, { executorId: 'gridiron.autonomous-pass.v1',
    terminal: { reason: 'incomplete', spot: { x: 25, y: 10 }, time: 5 }, possession_team: 'O' });
  assert.equal(early.down, 2, 'ordinary incompletion');
  console.log('playable: accepted pass interference enforces first down at the foul spot, both directions');
}

// --- Acceptance and precedence through settle, both directions --------------
{
  for (const { q, dir } of DIRS) {
    // Defensive touchdown with DPI: the touchdown is negated, no points.
    const m = frame(q, 25, { down: 2 });
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 40),
      terminal: { reason: 'touchdown', spot: { x: engineX(dir, 0), y: 10 }, time: 6 }, possession_team: 'D' });
    assert.deepEqual(m.score, [0, 0], `dir ${dir}: defensive touchdown negated`);
    assert.equal(m.pending, null, 'no kick pending');
    assert.equal(m.side, 0, 'offense regains possession');
    assert.ok(Math.abs(m.x - 40) < 1e-9, `dir ${dir}: first down at the foul spot`);
    assert.deepEqual(m.scoring, [], 'no scoring entry');
    assert.deepEqual(m.stats[1], { snaps: 0, yards: 0, takeaways: 0, firsts: 0, sacks: 0 }, 'nullified turnover is not a takeaway');
  }
  for (const { q, dir } of DIRS) {
    // Interception with DPI: possession returns to the offense; no takeaway.
    const m = frame(q, 25, { down: 2 });
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 40),
      terminal: { reason: 'interception', spot: { x: engineX(dir, 60), y: 10 }, time: 5 }, possession_team: 'D' });
    assert.equal(m.side, 0, 'offense keeps/regains the ball');
    assert.ok(Math.abs(m.x - 40) < 1e-9, `dir ${dir}: first down at the foul spot`);
    assert.equal(m.stats[1].takeaways, 0, 'nullified interception is not a takeaway');
    assert.equal(m.stats[0].firsts, 1);
  }
  for (const { q, dir } of DIRS) {
    // Offensive touchdown stands over the penalty.
    const m = frame(q, 90, { down: 1 });
    m.x = 90;
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 95),
      terminal: { reason: 'touchdown', spot: { x: engineX(dir, 100), y: 10 }, time: 6 }, possession_team: 'O' });
    assert.equal(m.pending, 'xp', `dir ${dir}: offensive touchdown stands`);
    assert.equal(m.score[0], 6);
  }
  for (const { q, dir } of DIRS) {
    // Safety and touchback by the offense are superseded by the accepted foul.
    const safety = frame(q, 25, { down: 2 });
    settle(safety, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 40),
      terminal: { reason: 'safety', spot: { x: engineX(dir, 5), y: 10 }, time: 5 }, possession_team: 'O' });
    assert.deepEqual(safety.score, [0, 0], `dir ${dir}: safety superseded`);
    assert.ok(Math.abs(safety.x - 40) < 1e-9, 'first down at the foul spot');
    const touchback = frame(q, 25, { down: 2 });
    settle(touchback, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 40),
      terminal: { reason: 'touchback', spot: { x: engineX(dir, 0), y: 10 }, time: 5 }, possession_team: 'D' });
    assert.equal(touchback.side, 0, 'touchback superseded: offense keeps the ball');
    assert.ok(Math.abs(touchback.x - 40) < 1e-9);
  }
  // Completed pass beyond the foul spot as a first down: declined, play stands.
  for (const { q, dir } of DIRS) {
    const m = frame(q, 25, { down: 3, line: 35 });
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 30),
      terminal: { reason: 'tackle', spot: { x: engineX(dir, 45), y: 10 }, time: 5 }, possession_team: 'O' });
    assert.ok(Math.abs(m.x - 45) < 1e-9, `dir ${dir}: play stands at its end spot`);
    assert.equal(m.side, 0); assert.equal(m.down, 1, 'first down by the catch');
    assert.equal(m.stats[0].yards, 20, 'yardage of the completed play');
    assert.equal(m.stats[0].firsts, 1);
  }
  console.log('playable: acceptance decided on the resulting state; precedence over touchdown, safety, touchback, turnover');
}

// --- Playable: try replay, try-type change and the enforced restart spot ----
{
  for (const { q, dir } of DIRS) {
    // Failed two-point try, defensive foul at progress 99.5 on a snap at 98:
    // 1.5 yards beyond the line (more than one yard, Rule 8-5-1). Replay from 99.5.
    const m = frame(q, 98, { line: 100, pending: 'two', down: 1 });
    m.score = [6, 0];
    const label = settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 99.5),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 98), y: 10 }, time: 4 }, possession_team: 'O' });
    assert.match(label, /Pass interference/);
    assert.equal(m.pending, 'two', 'the try is replayed');
    assert.equal(m.x, 99.5, `dir ${dir}: from the enforcement spot`);
    assert.equal(m.down, 1);
    assert.equal(m.playClock, 25);
    assert.deepEqual(m.score, [6, 0], 'no points from the failed attempt');
    // Two-point replay keeps the enforced spot. A kick after an enforced DPI is
    // half the distance from the alternate try spot (opponent's 15): opponent's
    // 7.5 (Rule 11-3-3, ruling 11.13), progress 92.5.
    chooseTry(m, 'two');
    assert.equal(m.x, 99.5, 'two-point replay keeps the enforced spot');
    chooseTry(m, 'kick');
    assert.equal(m.pending, 'xp');
    assert.equal(m.x, 92.5, 'kick after DPI is spotted at the opponent 7.5');
    chooseTry(m, 'two');
    assert.equal(m.x, 99.5, 'switching back restores the enforced spot');
    assert.equal(m.pending, 'two');
    // The switch does not stack: a second kick is again at 7.5.
    chooseTry(m, 'kick');
    assert.equal(m.x, 92.5);
  }
  for (const { q, dir } of DIRS) {
    // End-zone foul on a failed try: replay from the one-yard line; a kick is
    // at the opponent's 7.5 (half the distance from the 15).
    const m = frame(q, 98, { line: 100, pending: 'two', down: 1 });
    m.score = [6, 0];
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 101),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 99), y: 10 }, time: 4 }, possession_team: 'O' });
    assert.equal(m.pending, 'two');
    assert.equal(m.x, 99, `dir ${dir}: end-zone foul replays from the one`);
    assert.equal(engineX(m.dir, m.x), engineX(dir, 99), 'engine coordinates of the replay');
    chooseTry(m, 'two');
    assert.equal(m.x, 99, 'two-point replay stays at the one');
    chooseTry(m, 'kick');
    assert.equal(m.x, 92.5, 'kick after end-zone DPI: opponent 7.5');
  }
  for (const { q, dir } of DIRS) {
    // A good try stands with a foul more than one yard beyond the line (99.5 on 98).
    const m = frame(q, 98, { line: 100, pending: 'two', down: 1 });
    m.score = [6, 0];
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 99.5),
      terminal: { reason: 'touchdown', spot: { x: engineX(dir, 100), y: 10 }, time: 4 }, possession_team: 'O' });
    assert.deepEqual(m.score, [8, 0], 'scored try stands');
    assert.equal(m.pending, 'kickoff', 'play resumes with a kickoff');
  }
  for (const { q, dir } of DIRS) {
    // Defensive two-point return with DPI: the return is negated, the try replays.
    const m = frame(q, 98, { line: 100, pending: 'two', down: 1 });
    m.score = [6, 0];
    settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 99.5),
      terminal: { reason: 'touchdown', spot: { x: engineX(dir, 0), y: 10 }, time: 4 }, possession_team: 'D' });
    assert.deepEqual(m.score, [6, 0], 'defensive two-point return negated');
    assert.equal(m.pending, 'two');
    assert.equal(m.x, 99.5);
  }
  // Tries after a delay penalty and a DPI replay keep both penalties.
  const delayed = frame(1, 98, { line: 100, pending: 'two', down: 1 });
  delayed.score = [6, 0];
  settle(delayed, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(1, 99.5),
    terminal: { reason: 'incomplete', spot: { x: 98, y: 10 }, time: 4 }, possession_team: 'O' });
  assert.equal(tickBetween(delayed, 30), 'delay');
  assert.equal(delayed.x, 94.5, 'delay from the enforced spot');
  chooseTry(delayed, 'two');
  assert.equal(delayed.x, 94.5, 'two keeps the enforced spot less the delay');
  console.log('playable: try replay from the enforced spot survives try-type changes, both directions');
}

// --- Invalid foul facts are not DPI (eligibility, not enforcement) ----------
{
  // Foul at progress 96 is behind the line of scrimmage (98) on a two-point try.
  // The raw event is recorded, but it is not classified as DPI and not enforced.
  const raw = dpi(1, 96);
  assert.equal(raw.length, 1, 'the raw event is recorded');
  const m = frame(1, 98, { line: 100, pending: 'two', down: 1 });
  m.score = [6, 0];
  const label = settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: raw,
    terminal: { reason: 'incomplete', spot: { x: 98, y: 10 }, time: 4 }, possession_team: 'O' });
  assert.doesNotMatch(label, /Pass interference/, 'behind the line is not DPI');
  assert.equal(enforcementFor({ fouls: raw, dir: 1, previous: 98, down: 1, line: 100,
    terminal: { reason: 'incomplete', spot: { x: 98, y: 10 }, time: 4 }, possession_team: 'O' }), null);
  // A foul in the offense's own end zone (progress -2) is not DPI either.
  assert.equal(enforcementFor({ fouls: dpi(1, -2), dir: 1, previous: 5, down: 2, line: 15,
    terminal: { reason: 'incomplete', spot: { x: 5, y: 10 }, time: 4 }, possession_team: 'O' }), null, 'own end zone');
  console.log('invalid foul facts (behind the line, own end zone) are recorded but not enforced');
}

// --- Rule 8-5-1: DPI must be more than one yard beyond the line, both directions
{
  for (const { q, dir } of DIRS) {
    // Exactly one yard beyond the line (progress 99 on a snap at 98): not DPI.
    const at = frame(q, 98, { line: 100, pending: 'two', down: 1 });
    at.score = [6, 0];
    const labelAt = settle(at, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(dir, 99),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 98), y: 10 }, time: 4 }, possession_team: 'O' });
    assert.doesNotMatch(labelAt, /Pass interference/, `dir ${dir}: exactly one yard is not DPI`);
    assert.equal(enforcementFor({ fouls: dpi(dir, 99), dir, previous: 98, down: 1, line: 100,
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 98), y: 10 }, time: 4 }, possession_team: 'O' }), null,
      `dir ${dir}: boundary at one yard is not enforced`);
    // Just beyond one yard (99.01 on a snap at 98): DPI, enforced at the foul spot.
    const beyond = enforcementFor({ fouls: dpi(dir, 99.01), dir, previous: 98, down: 1, line: 100,
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 98), y: 10 }, time: 4 }, possession_team: 'O' });
    assert.ok(beyond && Math.abs(beyond.spot - 99.01) < 1e-9, `dir ${dir}: just beyond one yard is DPI, got ${beyond?.spot}`);
    // Midfield snap: a foul at exactly 26 (one yard past 25) is not DPI; 26.01 is.
    const mid = (p) => enforcementFor({ fouls: dpi(dir, p), dir, previous: 25, down: 1, line: 35,
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 25), y: 10 }, time: 4 }, possession_team: 'O' });
    assert.equal(mid(26), null, `dir ${dir}: 26 on a snap at 25 is exactly one yard`);
    assert.ok(mid(26.01), `dir ${dir}: 26.01 on a snap at 25 is DPI`);
  }
  console.log('DPI spatial eligibility: a foul at exactly one yard beyond the line is not DPI, both directions');
}

// --- Rule 4-8-2 Article 2: untimed downs in any period, consecutive ----------
{
  // Final period, offense losing 10-14, one second left, accepted DPI: an untimed down.
  const m = { ...frame(4, 25, { down: 4, line: 35, dir: 1 }), clock: 1, score: [10, 14] };
  const label = settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(1, 46.22),
    terminal: { reason: 'incomplete', spot: { x: 30, y: 10 }, time: 1 }, possession_team: 'O' });
  assert.match(label, /Pass interference/);
  assert.equal(m.clock, 0);
  assert.notEqual(m.break, 'Final', 'the accepted foul earns an untimed down; no final');
  assert.equal(m.untimedDown, true);
  assert.equal(m.side, 0); assert.equal(m.down, 1); assert.ok(Math.abs(m.x - 46.22) < 1e-9);
  // The untimed down draws another qualifying defensive foul: another untimed down.
  settle(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(1, 60),
    terminal: { reason: 'incomplete', spot: { x: m.x, y: 10 }, time: 0 }, possession_team: 'O' });
  assert.equal(m.untimedDown, true, 'a consecutive untimed down is earned');
  assert.notEqual(m.break, 'Final', 'no final while the extension is available');
  assert.ok(Math.abs(m.x - 60) < 1e-9, 'second enforcement spot');
  // An untimed down without a qualifying foul ends the period.
  settle(m, { executorId: 'gridiron.autonomous-pass.v1', terminal: { reason: 'incomplete', spot: { x: m.x, y: 10 }, time: 0 }, possession_team: 'O' });
  assert.equal(m.untimedDown, false);
  assert.equal(m.break, 'Final', 'the game ends after the last untimed down');
  // Any period: an accepted DPI at the end of the first quarter extends it.
  const q1 = { ...frame(1, 25, { down: 4, line: 35, dir: 1 }), clock: 1, score: [0, 0] };
  settle(q1, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(1, 46.22),
    terminal: { reason: 'incomplete', spot: { x: 30, y: 10 }, time: 1 }, possession_team: 'O' });
  assert.equal(q1.untimedDown, true, 'first quarter is extended');
  assert.equal(q1.q, 1, 'still the first quarter during the untimed down');
  // Any period: the end of the second quarter (halftime) is extended too.
  const q2 = { ...frame(2, 25, { down: 4, line: 35, dir: -1 }), clock: 1, score: [10, 14] };
  settle(q2, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(-1, 46.22),
    terminal: { reason: 'incomplete', spot: { x: 30, y: 10 }, time: 1 }, possession_team: 'O' });
  assert.equal(q2.untimedDown, true, 'second quarter is extended');
  assert.equal(q2.q, 2, 'no halftime until the untimed down is played');
  console.log('playable: accepted DPI on an expiring down earns untimed downs in any period, consecutively (Rule 4-8-2 Article 2)');
}

// --- Playable: play clock after an incomplete pass (Rule 4-6) --------------
{
  const m = { ...match(), x: 25, line: 35 };
  settle(m, { executorId: 'gridiron.autonomous-pass.v1',
    terminal: { reason: 'incomplete', spot: { x: 25, y: 10 }, time: 5 }, possession_team: 'O' });
  assert.equal(m.clockRunning, false, 'game clock stopped');
  assert.equal(m.playClock, 40, 'play clock is 40 after an incompletion');
  // An administrative stop (two-minute warning stoppage via the late window
  // out of bounds) stays at 25.
  const late = { ...match(), x: 25, line: 35, q: 2, clock: 100 };
  settle(late, { executorId: 'gridiron.autonomous-inside-zone.v1',
    terminal: { reason: 'out_of_bounds', spot: { x: 30, y: 10 }, time: 5 }, possession_team: 'O' });
  assert.equal(late.clockRunning, false);
  assert.equal(late.playClock, 25, 'late out of bounds stays administrative');
  console.log('playable: play clock after incomplete pass is 40 while stopped');
}

// --- Playable: a try penalty survives a try-type switch (Rule 11) ----------
{
  const m = { ...match(), x: 75, line: 85, pending: 'xp' };
  m.score = [6, 0];
  chooseTry(m, 'kick');
  assert.equal(m.x, 85);
  let ruling = tickBetween(m, 30);
  assert.equal(ruling, 'delay');
  assert.equal(m.x, 80, 'delay enforced from the try spot');
  chooseTry(m, 'two');
  assert.equal(m.x, 93, 'two-point try keeps the five-yard adjustment (from the 7)');
  ruling = tickBetween(m, 30);
  assert.equal(ruling, 'delay');
  chooseTry(m, 'kick');
  assert.equal(m.x, 75, 'kick try keeps both try penalties (5 from 85, 5 from 93)');
  console.log('playable: try penalties survive switching the try type');
}

// --- Playable: one-point safety on a two-point try (Rule 11-3-3) -----------
{
  const m = { ...match(), x: 98, line: 100, pending: 'two' };
  m.score = [6, 0];
  const label = settle(m, { executorId: 'gridiron.autonomous-pass.v1',
    terminal: { reason: 'safety', spot: { x: 99, y: 10 }, time: 4 }, possession_team: 'D' });
  assert.match(label, /One-point safety/);
  assert.deepEqual(m.score, [7, 0], 'the scoring team gets one point');
  assert.equal(m.pending, 'kickoff', 'play resumes with a kickoff');
  console.log('playable: one-point safety scores for the team that scored the touchdown');
}

// --- Saturday: same enforcement, both directions ----------------------------
{
  for (const { q, dir } of DIRS) {
    const m = { ...saturdayMatch(), q, clock: 300, x: 25, line: 35, down: 4, dir: q === 1 ? 1 : -1 };
    const label = saturdaySettle(m, { fouls: dpi(dir, 46.22),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 30), y: 10 }, time: 5 }, possession_team: 'O' });
    assert.match(label, /Pass interference/);
    assert.equal(m.down, 1);
    assert.ok(Math.abs(m.x - 46.22) < 1e-9, `dir ${dir}: foul spot`);
    assert.equal(m.playClock, 25);
    assert.equal(m.stats[0].firsts, 1);
    const end = { ...saturdayMatch(), q, clock: 300, x: 90, line: 100, down: 2, dir: q === 1 ? 1 : -1 };
    saturdaySettle(end, { fouls: dpi(dir, 103),
      terminal: { reason: 'incomplete', spot: { x: engineX(dir, 90), y: 10 }, time: 5 }, possession_team: 'O' });
    assert.equal(end.x, 99, `dir ${dir}: Saturday end-zone DPI at the one`);
    assert.equal(end.dir, dir, 'Saturday driving direction');
    assert.equal(engineX(end.dir, end.x), engineX(dir, 99));
    const inc = { ...saturdayMatch(), q, clock: 300, x: 25, line: 35, dir: q === 1 ? 1 : -1 };
    saturdaySettle(inc, { terminal: { reason: 'incomplete', spot: { x: 25, y: 10 }, time: 5 }, possession_team: 'O' });
    assert.equal(inc.playClock, 40, 'saturday: 40 after incompletion');
  }
  console.log('saturday: pass interference enforcement, end-zone spot and play clock match Playable in both directions');
}

// --- Saturday: a malformed result settles whole or not at all --------------
{
  // Rule 4-8-2 Article 2 in Saturday: consecutive untimed downs in the final period.
  const m = { ...saturdayMatch(), q: 4, clock: 1, x: 25, line: 35, down: 4, dir: 1, score: [10, 14] };
  saturdaySettle(m, { fouls: dpi(1, 46.22),
    terminal: { reason: 'incomplete', spot: { x: 30, y: 10 }, time: 1 }, possession_team: 'O' });
  assert.equal(m.untimedDown, true, 'saturday: untimed down earned');
  assert.notEqual(m.break, 'Final', 'saturday: no final on the accepted foul');
  saturdaySettle(m, { fouls: dpi(1, 60),
    terminal: { reason: 'incomplete', spot: { x: m.x, y: 10 }, time: 0 }, possession_team: 'O' });
  assert.equal(m.untimedDown, true, 'saturday: consecutive untimed down earned');
  assert.notEqual(m.break, 'Final', 'saturday: no final while extended');
  saturdaySettle(m, { terminal: { reason: 'incomplete', spot: { x: m.x, y: 10 }, time: 0 }, possession_team: 'O' });
  assert.equal(m.break, 'Final', 'saturday: game ends after the last untimed down');
  console.log('saturday: accepted DPI earns consecutive untimed downs in the final period (Rule 4-8-2 Article 2)');
}

{
  const m = { ...saturdayMatch(), x: 75, line: 85 };
  const before = JSON.stringify(m);
  assert.throws(() => saturdaySettle(m, {
    terminal: { reason: 'touchdown', spot: { x: 100, y: 10 }, time: Number.NaN }, possession_team: 'O' }),
    /Missing live play duration/, 'invalid duration must throw');
  assert.equal(JSON.stringify(m), before, 'no six points, no pending try, no snap recorded');
  console.log('saturday: invalid result rejected without mutating state');
}

// --- Parity with the Legendary Picks penalty reducer -------------------------
// The reducer is the only source of penalty yardage in this repo. The shared
// module must agree with it on every accepted DPI spot it covers.
{
  const reducerDir = fileURLToPath(new URL('../research/lp-bridge/scripts/nfl_sequence/', import.meta.url));
  const py = `
import json, sys
sys.path.insert(0, sys.argv[1])
from penalty_enforcement import DownState, enforce
out = []
for c in json.loads(sys.argv[2]):
    b = DownState(1, c['to_go'], c['yardline_100'], 'offense')
    e = enforce(before=b, after_play=b, phase='live_ball', offender='defense',
                foul='defensive_pass_interference', accepted=True,
                foul_yardline_100=c['foul_yardline_100'], play_class='dropback')
    out.append(e.state.yardline_100)
print(json.dumps(out))`;
  const cases = [
    { previous: 25, foulProgress: 46.22 },   // field foul, previous spot 75 from goal
    { previous: 90, foulProgress: 103 },     // end zone, previous 10 from goal -> one-yard line
    { previous: 98, foulProgress: 101 },     // end zone, previous 2 from goal -> one-yard line
    { previous: 99, foulProgress: 101 },     // end zone, previous 1 from goal -> half the distance
    { previous: 99.5, foulProgress: 101 },   // end zone, half of a half
  ].map(c => ({ ...c, yardline_100: 100 - c.previous, to_go: 10,
    foul_yardline_100: c.foulProgress >= 100 ? 0 : 100 - c.foulProgress }));
  let reducer;
  try {
    reducer = JSON.parse(execFileSync('python3', ['-c', py, reducerDir, JSON.stringify(cases)], { encoding: 'utf8' }));
  } catch (e) {
    throw Error('LP reducer parity check could not run: ' + (e.stderr?.toString() || e.message));
  }
  cases.forEach((c, i) => {
    const ours = enforcementFor({ fouls: dpi(1, c.foulProgress), dir: 1, previous: c.previous, down: 1, line: c.previous + 10,
      terminal: { reason: 'incomplete', spot: { x: c.previous, y: 10 }, time: 5 }, possession_team: 'O' });
    const theirsProgress = 100 - reducer[i];
    assert.ok(ours, `case ${i} accepted`);
    assert.ok(Math.abs(ours.spot - theirsProgress) < 1e-9, `case ${i} (previous ${c.previous}): ours ${ours.spot}, LP reducer ${theirsProgress}`);
  });
  console.log(`parity (five tested placement cases only; not acceptance, clock, statistics or full-game): shared DPI spot agrees with the LP penalty reducer on ${cases.length} cases`);
}

// --- End to end through the real Playable worker ---------------------------
const host = new URL('./support/live-worker-host.mjs', import.meta.url);
function throughWorker(job, input, delayMs, saturday) {
  return new Promise((resolve, reject) => {
    let sent = false;
    const w = new Worker(host, { workerData: { manualClock: true, saturday } });
    const timer = setTimeout(() => { w.terminate(); reject(Error('worker timed out')); }, 10000);
    w.on('message', d => {
      if (d.type === 'host-ready') return w.postMessage(job);
      if (d.type === 'ready') {
        w.postMessage({ type: 'go', clock: Math.ceil(job.m.clock), power: .95 });
        w.postMessage({ type: 'advance-clock', ms: delayMs });
      }
      if (d.type === 'motion' && d.time >= delayMs / 1000 && !sent) {
        sent = true;
        w.postMessage({ type: 'input', input, stamp: 1 });
        w.postMessage({ type: 'advance-clock', ms: 60000 });
      }
      if (d.type === 'end' || d.type === 'error')
        setTimeout(() => { clearTimeout(timer); w.terminate(); resolve(d); }, 250);
    });
    w.on('error', e => { clearTimeout(timer); reject(e); });
  });
}
// Freeze only the worker clock. Physics, contact, events and settlement run normally.
for (const saturday of [false, true]) {
  const init = saturday ? saturdayMatch : match;
  const apply = saturday ? saturdaySettle : settle;
  const mode = saturday ? 'Saturday' : 'Playable';
  const job = { type: 'prepare', teams: [0, 1], side: 'right',
    concept: saturday ? 'mesh' : 'trips_mesh', shell: saturday ? 'man' : 'base_c1' };
  for (const [seed, accept] of [[8, true], [4, false], [8, null]]) {
    const state = { ...init(), x: 25, line: 35, down: 4 };
    const end = await throughWorker({ ...job, m: state, seed }, { target: 'O.WR3' }, accept === null ? 800 : 2000, saturday);
    assert.equal(end.type, 'end', end.message);
    assert.ok(end.terminal && !end.failure);
    if (!saturday) assert.equal(end.executorId, 'gridiron.autonomous-pass.v1');
    if (accept === null) {
      assert.deepEqual(end.fouls, [], 'early throw control');
      assert.doesNotMatch(apply(state, end), /Pass interference/);
      continue;
    }
    assert.equal(end.fouls.length, 1, 'natural DPI required');
    const [foul] = end.fouls;
    assert.equal(foul.receiver_id, 'O.WR3');
    assert.equal(foul.kind, 'pass_interference');
    assert.ok(foul.t > 2 && foul.t < end.terminal.time);
    assert.ok(foul.spot.x > 35 && foul.spot.x < 36);
    assert.equal(end.terminal.reason, 'tackle');
    assert.equal(end.terminal.spot.x < 35, accept);
    const label = apply(state, end);
    assert.equal(/Pass interference/.test(label), accept);
    assert.equal(state.down, 1);
    assert.equal(state.side, 0);
    assert.equal(state.x, accept ? foul.spot.x : end.terminal.spot.x);
    console.log(mode, 'natural DPI', seed, foul.spot.x, end.terminal.spot.x, accept ? 'accepted' : 'declined');
  }
}

for (const [init, apply] of [[match, settle], [saturdayMatch, saturdaySettle]]) {
  for (const [kind, result] of [['field_goal', 'made'], ['field_goal', 'missed'], ['punt', 'touchback']]) {
    const m = { ...init(), q: 4, clock: 1, down: 4, score: [10, 12], dir: 1 };
    apply(m, { executorId: 'gridiron.autonomous-pass.v1', fouls: dpi(1, 75),
      terminal: { reason: 'incomplete', spot: { x: 25 }, time: 1 }, possession_team: 'O' });
    assert.equal(m.untimedDown, true);
    const kick = { executorId: 'gridiron.autonomous-special-teams.v1', special: { kind, status: 'stopped' } };
    apply(m, kick);
    assert.equal(m.untimedDown, true, 'retry preserves the untimed down');
    apply(m, { ...kick, special: { kind, status: 'complete', result: { result, clock_runoff_seconds: 0 } } });
    assert.equal(m.untimedDown, false, kind + ' consumes the untimed down');
    assert.equal(m.break, 'Final');
    assert.deepEqual(m.score, [result === 'made' ? 13 : 10, 12]);
  }
}
console.log('untimed field goals and punts end regulation in both modes');
