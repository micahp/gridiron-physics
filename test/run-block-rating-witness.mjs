// Run blocks must hold by RBK and pass protection by PBK. Matched plays: same
// call, same seed, one rating differs. The plays are the same play until the
// first changed shed rate, so that rate shows the rating and nothing else.
// Also: on a called run a climbing blocker keeps going to the linebacker, but
// on an RPO the linemen stay at the line. No check looks at yards.
import assert from 'node:assert/strict';
import { startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const YD = .9144;
function play(options, rating, value) {
  const call = buildViewerCall({ front: 'nickel_over', ...options }), log = [], climbs = [], lineAims = [];
  if (rating) for (const id of Object.values(call.offense.lineup)) call.player_profiles[id].ratings[rating] = value;
  let world = null, los = null, dir = options.direction;
  const snap = startUnifiedSnap(call, { drive() {}, before(W) {
    if (!world) {
      world = W; los = W.ball.x;
      const prior = W.auditDecision;
      W.auditDecision = (type, d) => {
        if (type === 'shed_rate') log.push({ t: W.t, ...d });
        if (type === 'shared_run_block' && d.target_id && d.source === 'delivered_memory') climbs.push({ t: W.t, ...d });
        if (type === 'shared_run_block' && d.track != null && !W.events.some((e) => e.type === 'rpo_read')) lineAims.push((d.target_m.x - los) * dir / YD);
        prior?.call(W, type, d);
      };
    }
    // The blocker's own order one tick after his decision, against the truth.
    for (const c of climbs) if (!c.ahead) {
      const p = W.players.find((q) => q.id === c.player_id), d = W.players.find((q) => q.id === c.target_id);
      c.ahead = (d.p.x - p.p.x) * dir / YD; c.order = p.dv.x * dir; c.free = !p.engaged;
    }
  } });
  while (snap.step());
  const record = snap.record();
  assert.equal(record.status, 'complete');
  return { log, climbs, events: record.events, lineAims };
}
const trail = (p) => JSON.stringify(p.events);

const seen = {};
for (const [concept, kind, side, direction, seed, doubleTeam = false] of [
  ['inside_zone', 'run', 'right', 1, 1], ['inside_zone', 'run', 'left', -1, 1, true], ['power_o', 'run', 'right', -1, 2],
  ['jet_sweep', 'run', 'left', 1, 2], ['pitch', 'run', 'right', 1, 3], ['slant_flat', 'pass', 'left', 1, 1],
  ['four_verticals', 'pass', 'right', -1, 2], ['play_action', 'pass', 'right', 1, 3],
]) {
  const options = { concept, side, direction, seed: String(seed), shell: 'man', doubleTeam }, label = Object.values(options).join(' ');
  const base = play(options);
  assert.ok(base.log.length, `${label}: no block was ever tested for a shed`);
  for (const row of base.log) assert.equal(row.kind, kind, `${label}: ${row.blocker_id} is a ${row.kind} block`);
  const own = kind === 'run' ? 'RBK' : 'PBK', other = kind === 'run' ? 'PBK' : 'RBK', scale = kind === 'run' ? 24 : 22;
  assert.equal(trail(play(options, other, 30)), trail(play(options, other, 90)), `${label}: ${other} changed the play`);
  const low = play(options, own, 70), high = play(options, own, 80);
  assert.deepEqual([low.log[0].blocker_id, low.log[0].defender_id, low.log[0].attack], [high.log[0].blocker_id, high.log[0].defender_id, high.log[0].attack], label);
  assert.ok(Math.abs(low.log[0].rate / high.log[0].rate - Math.exp(10 / scale)) < 1e-6, `${label}: ${own} did not set the shed rate`);
  seen[concept + (doubleTeam ? ' double' : '')] = kind;
}

// RPO: the line blocks its run tracks whatever the quarterback does with the ball.
const branches = {};
for (const shell of ['zone', 'zone_blitz']) for (const side of ['right', 'left']) for (let seed = 1; seed <= 2; seed++) {
  const p = play({ concept: 'rpo', side, direction: 1, seed: String(seed), shell });
  const branch = p.events.find((e) => e.type === 'rpo_read').choice;
  for (const row of p.log) if (/^O\.(L[TG]|C|R[TG])$/.test(row.blocker_id)) assert.equal(row.kind, 'run', `rpo ${side} ${seed} ${row.blocker_id}`);
  assert.ok(p.lineAims.length && Math.max(...p.lineAims) < .46, `rpo ${side} ${seed}: a lineman aimed downfield before the read`);
  branches[branch] = (branches[branch] ?? 0) + 1;
}
assert.ok(branches.give && branches.pass, 'both RPO branches must be seen');

// A blocker who left a double team must keep going at his linebacker.
let orders = 0;
for (const side of ['right', 'left']) for (const seed of ['1', '3', '5']) {
  const p = play({ concept: 'inside_zone', side, direction: 1, seed, shell: 'man', doubleTeam: true });
  const climb = p.events.find((e) => e.type === 'combination_climb');
  if (!climb) continue;
  for (const c of p.climbs) if (c.t > climb.t && c.player_id === climb.blocker_id && c.target_id === climb.second_level_id && c.free && c.ahead > 1.5) {
    assert.ok(c.order > 0, `${side} ${seed} at ${c.t.toFixed(2)}: the climber turned back with the linebacker ${c.ahead.toFixed(1)} yards ahead`);
    orders++;
  }
}
assert.ok(orders > 5, 'no climb was seen');
console.log('RUN_BLOCK_RATING_WITNESS ' + JSON.stringify({ seen, branches, orders }));
