import assert from 'node:assert/strict';
import {
  scrimmage,
  match,
  settle,
  kick
} from '../web/saturday/football.js';
const {
  simulateAutonomousPlay
} = await import((process.env.FROZEN || '..') + '/engine/autonomous/simulator.js');
import {tickBetween} from '../web/saturday/rules.js';
const concepts = ['inside_zone', 'power_o', 'slant_flat', 'mesh', 'four_verticals', 'curls'];

function run(m, concept, seed, human, stick = {}, shell = 'man') {
  const {
    play,
    control,
    call
  } = scrimmage(m, [0, 1], concept, shell, 'right', seed, human);
  Object.assign(control, stick);
  while (play.step());
  const r = play.result();
  if (!human) {
    let frozen;
    simulateAutonomousPlay(call, {
      inspect: v => frozen = v
    });
    assert.deepEqual(r.frames, frozen.frames);
    assert.deepEqual(r.terminal, frozen.terminal);
    assert.deepEqual(r.events, frozen.events);
  }
  return r;
}
for (const dir of [1, -1])
  for (const c of concepts) run({
    ...match(),
    dir
  }, c, 12345, false);
console.log('12 parity comparisons passed');
for (const side of [0, 1]) {
  const m = {
    ...match(),
    side
  };
  const a = run(m, 'inside_zone', 12, true, {
      x: 1
    }),
    b = run(m, 'inside_zone', 12, true, {
      x: -1
    });
  const i = a.roster.findIndex(p => p.id === (side ? 'D.MLB' : 'O.RB'));
  assert.notEqual(a.frames[40][6 * i + 1], b.frames[40][6 * i + 1]);
}
for (const target of ['O.WR1', 'O.WR2']) {
  const r = run(match(), 'slant_flat', 21, true, {
    target
  });
  assert.equal(r.throw.target_id, target);
}
for (const dir of [1,-1]) {
  for (const kind of ['fg','punt','kickoff','xp','safety_kick']) {
    const m={...match(),dir,x:kind==='fg'?70:kind==='xp'?85:kind==='safety_kick'?20:kind==='kickoff'?35:40,
      pending:['xp','kickoff','safety_kick'].includes(kind)?kind:null};
    m.line=Math.min(100,m.x+10);
    const r=kick(m,kind,1,[0,1],42);
    assert.equal(r.special.status,'complete',kind+' '+JSON.stringify(r.failure));
    assert.equal(r.roster.length,22);
    assert.ok(r.frames.length>1);
    assert.ok(r.diagnostics.assignments_executed===22);
    assert.ok(r.frames.every(f=>f.length===138&&f.every(Number.isFinite)));
    settle(m,r);
    assert.ok(m.x>0&&m.x<m.line);
  }
}
const counts = {};
for (let game = 0; game < 6; game++) {
  const m = match(45,true);
  let idx = 0;
  while (m.break !== 'Final') {
    assert.ok(++idx < 350);
    if(m.break)m.break='';
    if(tickBetween(m,5)==='period')continue;
    const c = concepts[(idx + game) % 6];
    const r = m.pending || m.down === 4 ? kick(m,m.pending || (m.x >= 56 ? 'fg' : 'punt'),.98,[0,1],game*100+idx) : run(m, c, game * 100 + idx, true, {
      target: 'O.WR2',
      y: m.side ? -1 : 1
    }, ['zone', 'man', 'zone_blitz', 'man_blitz'][idx % 4]);
    const reason = r.failure ? 'failure:'+r.failure.reason : r.terminal?.reason ?? 'missing_terminal';
    counts[reason] = (counts[reason] || 0) + 1;
    settle(m, r);
    assert.ok(m.x > 0 && m.x < m.line && m.line <= 100);
  }
  console.log('final', m.score, m.stats.map(s => s.snaps));
}
console.log(counts);
// Isolated rule fixtures live in saturday-rules.mjs.
assert.ok(counts.touchdown || counts.field_goal,'the exhibitions must exercise scoring');
const {
  sampleReplayPose
} = await import('../web/replay-pose.js');
const live = {
  roster: [{}],
  frames: [
    [0, 0, 0, 2, 1, 0]
  ],
  t0: 0,
  hz: 30
};
sampleReplayPose(live, 0, 0);
live.frames.push([0, 0, 0, 3, 1, 0]);
assert.deepEqual(sampleReplayPose(live, 0, 1 / 30), sampleReplayPose({
  ...live
}, 0, 1 / 30));
console.log('Rules and growing replay passed');
