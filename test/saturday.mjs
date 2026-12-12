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
for (const dir of [1, -1]) {
  const m = {
    ...match(),
    x: 70,
    line: 80,
    dir
  };
  settle(m, kick(m, 'fg', 1));
  assert.deepEqual(m.score, [3, 0]);
  assert.equal(m.side, 1);
  assert.equal(kick({
    ...m,
    x: 15
  }, 'fg', 1).terminal.reason, 'miss');
}
const counts = {};
for (let game = 0; game < 6; game++) {
  const m = match(45);
  let idx = 0;
  while (m.break !== 'Final') {
    assert.ok(++idx < 80);
    const c = concepts[(idx + game) % 6];
    const r = m.down === 4 ? kick(m, m.x >= 56 ? 'fg' : 'punt', .98) : run(m, c, game * 100 + idx, true, {
      target: 'O.WR2',
      y: m.side ? -1 : 1
    }, ['zone', 'man', 'zone_blitz', 'man_blitz'][idx % 4]);
    const reason = r.terminal?.reason ?? r.failure.reason;
    counts[reason] = (counts[reason] || 0) + 1;
    settle(m, r);
    assert.ok(m.x > 0 && m.x < m.line && m.line <= 100);
  }
  console.log('final', m.score, m.stats.map(s => s.snaps));
}
console.log(counts);
// Isolated officiating fixtures supplement the live matches.
for (const dir of [1, -1]) {
  const play = (reason, x, possession_team = 'O') => ({
    terminal: {
      reason,
      spot: {
        x: dir > 0 ? x : 100 - x
      },
      time: 2
    },
    possession_team
  });
  for (const [reason, x, team, points, newSide, line] of [
      ['touchdown', 100, 'O', [7, 0], 1, 25],
      ['touchdown', 0, 'D', [0, 7], 0, 25],
      ['safety', 0, 'O', [0, 2], 1, 40],
      ['safety', 100, 'D', [2, 0], 0, 40],
      ['touchback', 100, 'D', [0, 0], 1, 20],
      ['tackle', 56, 'D', [0, 0], 1, 44],
      ['out_of_bounds', 35, 'O', [0, 0], 0, 35],
      ['punt', 102, 'O', [0, 0], 1, 20]
    ]) {
    const m = {
      ...match(),
      dir
    };
    settle(m, play(reason, x, team));
    assert.deepEqual([m.score, m.side, m.x, m.down], [points, newSide, line, 1]);
  }
  const m = {
    ...match(),
    dir,
    down: 4
  };
  settle(m, play('incomplete', 25));
  assert.deepEqual([m.x, m.side, m.down], [75, 1, 1]);
}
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
