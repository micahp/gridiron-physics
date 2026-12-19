// Momentum exception through actual execution: real snap, real fumble, pitch
// or throw, real recovery draw, locomotion, tackle and whistle, in both
// executors and both field directions. Only the loose or airborne ball and the
// bodies around it are staged near the goal line, because natural plays almost
// never reach the case. No outcome, draw or ruling is forced.
import assert from 'node:assert/strict';
import { G, YD } from '../engine/constants.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { scenarioFromCall, startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { validatePlayInput } from '../engine/autonomous/schema.js';
import { toResultRecord } from '../engine/autonomous/results.js';
import { startInsideZone } from '../engine/autonomous-run.js';
import { match, settle } from '../web/saturday/rules.js';

const KIND = { fumble: 'fumble_recovery', pitch: ['backward_pass_recovery', 'pitch_acquisition'], interception: 'interception' };

function play({ kind, executor, direction, depth, speed, seed, flight = 0 }) {
  const call = buildViewerCall({ concept: kind === 'interception' ? 'slant_flat' : kind === 'pitch' ? 'pitch' : 'inside_zone',
    shell: 'man', side: 'right', direction, seed: String(seed), front: executor === 'split' ? 'base_43_over' : 'nickel_over' });
  call.situation.yardline_100 = direction === 1 ? 90 : 10;
  for (const [id, p] of Object.entries(call.player_profiles)) {
    if (id === 'O.RB') p.ratings.CAR = 1;
    if (id.startsWith('D.')) Object.assign(p.ratings, { TAK: 99, STR: 99, PRC: 99, AWR: 99 });
  }
  // The defense defends x=100 when the offense goes right, x=0 otherwise.
  const own = direction === 1 ? 100 : 0, inward = direction === 1 ? -1 : 1;
  const x = (d) => (own + inward * d) * YD;
  // The field turns half way round with the direction, sidelines included.
  const across = (yd) => (direction === 1 ? yd : 160 / 3 - yd) * YD;
  let staged = null, placed = false;
  const control = { drive() {}, before(W) {
    if (staged) return;
    const b = W.ball, live = kind === 'fumble'
      ? b.state === 'loose' && W.events.some((e) => e.type === 'fumble')
      : kind === 'pitch' ? b.state === 'air' && W.events.some((e) => e.type === 'pitch_release')
        : b.state === 'air' && W.events.some((e) => e.type === 'throw') && b.vz < 0;
    if (!live) return;
    const d = W.players.find((p) => p.id === 'D.FS');
    const free = W.players.filter((p) => p !== d);
    for (const e of [...W.engagements]) W.disengage(e);
    // One defender at the ball moving toward his own goal line, one opponent
    // behind him in the end zone, everyone else out of reach of the ball.
    d.p.x = x(depth); d.p.y = across(26); d.v.x = -inward * speed * YD; d.v.y = 0;
    // Backpedalling: he faces the offense and the ball while his body drifts in.
    d.h = inward > 0 ? 0 : Math.PI;
    d.down = false; d.stumble = 0;
    // Both executors sweep the ball's whole path against every body, so the
    // bodies move one tick before a pitch does. The ball then arrives beside
    // him, inside arm reach and clear of his body, as a catchable pitch would.
    if (kind === 'pitch' && placed && flight) {
      // A pitch he can see coming: released level with him, PITCH_SIDE yards
      // to his side, flying across to his hands as he drifts in, arriving
      // FLIGHT seconds later beside him at chest height. Its speed across
      // (about 10 yd/s) is an ordinary pitch; nothing about the catch is set.
      const side = direction === 1 ? 1 : -1, hands = across(26) + side * .8, from = hands + side * PITCH_SIDE * YD;
      const z0 = 1.2, z1 = 1.3;
      Object.assign(b, { x: d.p.x, y: from, vx: d.v.x, vy: (hands - from) / flight, z: z0, vz: (z1 - z0 + G * flight * flight / 2) / flight });
    } else if (kind !== 'pitch' || placed)
      Object.assign(b, { x: x(depth), y: kind === 'pitch' ? across(26) + (direction === 1 ? .8 : -.8) : across(26), vx: 0, vy: 0,
        ...(kind === 'fumble' ? { z: .1, vz: 0 } : kind === 'pitch' ? { z: 1.5, vz: 1, vx: d.v.x } : { z: 2.3, vz: 0 }) });
    let n = 0;
    for (const p of free) {
      p.down = false;
      if (p.id === 'O.TE' || p.id === 'O.LG') { const wide = p.id === 'O.TE'; p.p.x = x(depth > 0 ? (flight ? -PITCH_CHASER_YD : -1.5) : depth + 1.7); p.p.y = across(26 + (kind === 'pitch' && depth < 0 ? (wide ? -.4 : -1.3) : wide ? .9 : -.9)); }
      else { p.p.x = x(16 + 1.5 * (n % 6)); p.p.y = across(6 + 3 * (n % 15)); n++; }
      p.v.x = p.v.y = 0;
    }
    if (kind !== 'pitch' || placed) staged = { t: W.t };
    placed = true;
  } };
  let record, run;
  if (executor === 'unified') {
    const snap = startUnifiedSnap(call, control);
    while (snap.step());
    record = snap.record(); run = snap.result();
  } else {
    const input = validatePlayInput(call);
    const snap = startInsideZone(scenarioFromCall(input).config, control);
    while (snap.live()) snap.step();
    run = snap.result(); record = toResultRecord(input, run);
  }
  return { staged, record, run, own, inward };
}

const PITCH_SIDE = 4, PITCH_CHASER_YD = 4;
const depthOf = (p, { own, inward }) => (p.x - own) * inward;
// First seed to try for the slow cases; the search still proves the event live.
// The unified fumble start moved from 143 to 229 when the snap started
// coming from the center's hands (143-202 no longer has the touchback).
const START = { 'fumble:unified:possession_gained_in_end_zone': 229, 'fumble:split:momentum_exception': 16,
  'fumble:split:possession_gained_in_end_zone': 15 };
const stats = {};
function witness(spec, basis) {
  const first = START[[spec.kind, spec.executor, basis].join(':')] ?? 1;
  for (let seed = first; seed < first + 60; seed++) {
    const r = play({ ...spec, seed });
    if (!r.staged || r.record.status !== 'complete') continue;
    const ruling = r.run.events.find((e) => e.type === 'own_end_zone_ruling');
    if (!ruling || ruling.basis !== basis) continue;
    const label = JSON.stringify({ ...spec, seed });
    const gained = r.run.events.filter((e) => [KIND[spec.kind]].flat().includes(e.type)).at(-1);
    assert.ok(gained, label + ' live possession change');
    const at = gained.recovery_spot ?? gained.at ?? gained.spot, terminal = r.run.terminal;
    // He really carried it in and died there; crossing did not end the play.
    const crossed = r.run.trajectories['D.FS'].filter((s) => s.t > r.staged.t && depthOf(s, r) < 0);
    assert.ok(crossed.length > 1, label + ' play continued past the goal line');
    assert.ok(depthOf(ruling.physical_spot, r) <= 1e-9, label + ' died in the end zone');
    assert.equal(r.record.result.possession_team, 'D');
    if(spec.kind==='pitch'){
      const stats=r.record.result.backward_pass.statistical_fumble;
      assert.equal(stats.fumbler_id,'O.QB');
      assert.equal(stats.recoverer_id,'D.FS');
      assert.equal(stats.lost,true);
      assert.equal(stats.forced_by_id,null);
      assert.equal(r.record.participants.interceptor,null);
    }
    const m = match(1); m.side = 0; m.dir = spec.direction; m.x = 90;
    const before = [...m.score];
    settle(m, r.run);
    if (basis === 'momentum_exception') {
      const placed = Math.max(1, depthOf(at, r));
      assert.ok(Math.abs(depthOf(terminal.spot, r) - placed) < 1e-6, label + ' placed at the spot of possession');
      assert.ok(['tackle', 'out_of_bounds'].includes(terminal.reason));
      assert.ok(!r.run.events.some((e) => e.type === 'safety'));
      assert.deepEqual(m.score, before); assert.equal(m.side, 1);
      assert.ok(Math.abs(m.x - placed) < 1e-6, label + ' next possession starts there');
    } else if (basis === 'possession_gained_in_end_zone') {
      assert.equal(terminal.reason, 'touchback');
      assert.deepEqual(m.score, before); assert.equal(m.side, 1); assert.equal(m.x, 20, label + ' next possession at the 20');
    }
    stats[[spec.kind, spec.executor, spec.direction, basis].join(':')] = seed;
    if (process.env.FIND_SEEDS) console.error(Object.entries(stats).at(-1).join(' '));
    return;
  }
  if (process.env.FIND_SEEDS) { console.error('NONE ' + JSON.stringify({ spec, basis })); return; }
  assert.fail('no live witness for ' + JSON.stringify({ spec, basis }));
}
const cases = [['fumble', 'unified'], ['fumble', 'split'], ['pitch', 'unified'], ['pitch', 'split'], ['interception', 'unified']];
// Original pitch fixture, kept for reference: the ball appeared beside the
// safety at 1.6 yd moving with him, low and slow. With the snap from the
// center's hands no seed in 1-600 catches it: to him it never looks like a
// ball in flight. Main caught it only because the old snap toss had counted
// as an airborne ball since the first instant.
export const ORIGINAL_UNIFIED_PITCH_MOMENTUM = { kind: 'pitch', executor: 'unified', depth: 1.6, speed: 8 };
// The unified pitch case instead throws a pitch he can see: released 4 yd to
// his side 0.4 s before it reaches him, from 4.1 yd out, so he takes it at the
// 1.6 yd line; the end-zone chasers stand 4 yd deep. Same assertions.
const PITCH_MOMENTUM = { depth: 4.1, speed: 8, flight: 0.4 };
for (const [kind, executor] of cases) for (const direction of [1, -1]) {
  witness(kind === 'pitch' && executor === 'unified' ? { kind, executor, direction, ...PITCH_MOMENTUM } : { kind, executor, direction, depth: 1.6, speed: 8 }, 'momentum_exception');
  witness({ kind, executor, direction, depth: kind === 'fumble' ? -2 : -5, speed: 1 }, 'possession_gained_in_end_zone');
}
console.log('GOAL_LINE_EXECUTION ' + JSON.stringify(stats));
