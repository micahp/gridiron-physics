import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { personnelPosition } from '../engine/autonomous/formation-alignment.js';
import { exampleAssignments, exampleRunAssignments } from '../engine/autonomous/example-assignments.js';
const child = spawn(process.execPath, ['engine/autonomous/slc-server.js'], { stdio: ['pipe', 'pipe', 'inherit'] });
const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
async function request(v) {
  child.stdin.write(JSON.stringify(v) + '\n');
  const r = await lines.next();
  assert.equal(r.done, false);
  return JSON.parse(r.value);
}
try {
  const bad = await request({id: 1, op: 'unknown'});
  assert.equal(bad.ok, false);
  const call = buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun'});
  call.assignments = exampleAssignments('curls', 'zone');
  const first = await request({id: 2, op: 'play', call});
  const second = await request({id: 3, op: 'play', call});
  assert.equal(first.ok, true); assert.equal(second.ok, true);
  assert.deepEqual(first.value, second.value);
  assert.equal(first.id, 2); assert.equal(second.id, 3);
  const sharedCall = { ...call, player_evaluation_mode: 'shared_snapshot' };
  const shared = await request({id: 6, op: 'play', call: sharedCall});
  const sharedReplay = await request({id: 7, op: 'play', call: sharedCall});
  assert.equal(shared.ok, true);
  assert.equal(shared.value.diagnostics.player_evaluation_mode, 'shared_snapshot');
  assert.equal(shared.value.diagnostics.reconciliation.ok, true);
  assert.deepEqual(shared.value, sharedReplay.value);
  const sharedRun = buildSampleCall({ family: 'run', concept: 'inside_zone', direction: 'right' });
  sharedRun.assignments = exampleRunAssignments('right');
  sharedRun.player_evaluation_mode = 'shared_snapshot';
  const runResponse = await request({ id: 8, op: 'play', call: sharedRun });
  assert.equal(runResponse.ok, true);
  assert.equal(runResponse.value.diagnostics.player_evaluation_mode, 'shared_snapshot');
  assert.equal(runResponse.value.diagnostics.reconciliation.ok, true);
  const examples = await request({id: 4, op: 'example_assignments', concept:'four_verticals', coverage:'man'});
  assert.deepEqual(examples.value, exampleAssignments('four_verticals', 'man'));
  const leftExample = await request({id: 11, op: 'example_assignments', concept:'curls', coverage:'zone', direction:'left'});
  assert.deepEqual(leftExample.value, exampleAssignments('curls', 'zone', 'left'));
  // Regression: the regular server operation must execute the same expanded
  // call as the old lab alias, without falling back to the split kernel.
  const expanded = buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_3'});
  expanded.situation = {...expanded.situation,legal_placement_version:'exact-legal-placement-v1',yardline_100:45};
  expanded.seed = '10000';
  expanded.research_playbook_version = 'playbook-lab-v1';
  expanded.player_evaluation_mode = 'shared_snapshot';
  expanded.assignments = exampleAssignments('slant_flat','zone','right');
  expanded.offense.call.direction = 'right';
  for (const [slot, id] of Object.entries(expanded.offense.lineup)) expanded.player_profiles[id].personnel_position = personnelPosition(expanded.offense.formation, slot);
  const game = await request({id:12,op:'play',call:expanded});
  const lab = await request({id:13,op:'lab_play',call:expanded});
  assert.equal(game.ok,true,JSON.stringify(game.error));
  assert.equal(game.value.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
  assert.equal(game.value.status,'complete');
  assert.equal(game.value.diagnostics.reconciliation.ok,true);
  assert.deepEqual(game.value,lab.value);
  const strict = await request({id:21,op:'play',executor:'unified',call:expanded});
  assert.equal(strict.ok,true,JSON.stringify(strict.error));
  assert.deepEqual(strict.value,game.value);
  const unsupported = structuredClone(expanded);
  unsupported.assignments = exampleAssignments('curls','zone','right');
  const broadened = await request({id:22,op:'play',executor:'unified',call:unsupported});
  assert.equal(broadened.ok,true,JSON.stringify(broadened.error));
  assert.equal(broadened.value.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
  const badExecutor = await request({id:23,op:'play',executor:'split',call:expanded});
  assert.equal(badExecutor.ok,false);
  const canonical = {...expanded}; delete canonical.research_playbook_version;
  const withoutMarker = await request({id:18,op:'play',call:canonical});
  assert.equal(withoutMarker.ok,true,JSON.stringify(withoutMarker.error));
  assert.deepEqual(withoutMarker.value,game.value);
  const invalid = await request({id:14,op:'play',call:{...expanded,outcome:'touchdown'}});
  assert.equal(invalid.ok,false);
  const screen = await request({id:15,op:'example_assignments',concept:'rb_screen',coverage:'man'});
  assert.equal(screen.ok,true);
  assert.deepEqual(screen.value,exampleAssignments('rb_screen','man'));
  const shell = await request({id:16,op:'example_run_assignments',coverage:'zone',direction:'right'});
  const labShell = await request({id:17,op:'lab_example_run_assignments',coverage:'zone',direction:'right'});
  assert.equal(shell.ok,true);
  assert.deepEqual(shell.value,labShell.value);
  // Same physical coordinate contract for split and unified, in both directions.
  // Asymmetric fractional spots expose an accidental second conversion.
  for (const direction of [1,-1]) {
    const snapX = direction === 1 ? 55.25 : 44.75;
    const input = structuredClone(expanded);
    input.situation = {...input.situation,offense_direction:direction,yardline_100:snapX};
    for (const [op,kernel] of [['play','unified-local-possession-v1'],['lab_play_split',null]]) {
      const response = await request({id:20,op,call:input});
      assert.equal(response.ok,true,JSON.stringify(response.error));
      const record = response.value;
      assert.equal(record.status,'complete',JSON.stringify(record.failure));
      assert.equal(record.diagnostics.reconciliation.ok,true);
      if(kernel) assert.equal(record.diagnostics.scrimmage_kernel,kernel);
      assert.equal(record.situation.yardline_100,snapX);
      assert.ok(Math.abs(record.result.final_ball_spot.x_yards - (snapX + direction * record.result.yards_gained)) < .01,
        'final spot must be measured from the absolute wire coordinate: '+direction+' '+op);
    }
  }
  const ids = ['K', ...Array.from({length: 10}, (_, i) => `C${i}`), 'R',
    ...Array.from({length: 10}, (_, i) => `B${i}`)];
  const specialTeams = {
    schema_version: 'gridiron.autonomous-special-teams.v1', kind: 'punt', seed: 42,
    kicking_team: 'A', receiving_team: 'B', yardline_100: 45,
    lineups: { kicking: { punter: 'K', coverage: ids.slice(1, 11) },
      receiving: { returner: 'R', blockers: ids.slice(12) } },
    player_profiles: Object.fromEntries(ids.map((id) => [id, {ratings: {SPD: 76, ACC: 75,
      AGI: 75, STR: 68, AWR: 70, PUR: 75, TAK: 70, BSH: 70, RBK: 70, IBL: 70,
      CTH: 78, CAR: 78, BCV: 75, ELU: 75, TRK: 65, PRC: 70, KPW: 70, KAC: 70}}])),
  };
  const special = await request({id: 5, op: 'special_teams', call: specialTeams});
  assert.equal(special.ok, true);
  assert.equal(special.value.status, 'complete');
  assert.equal(special.value.diagnostics.assignments_executed, 22);
  assert.equal(special.value.trajectory.roster.length, 22);
  const sharedSpecial = await request({ id: 9, op: 'special_teams',
    call: { ...specialTeams, player_evaluation_mode: 'shared_snapshot' } });
  assert.equal(sharedSpecial.ok, true);
  assert.equal(sharedSpecial.value.status, 'complete');
  assert.equal(sharedSpecial.value.diagnostics.player_evaluation_mode, 'shared_snapshot');
  const fieldGoal = { ...specialTeams, kind: 'field_goal', yardline_100: 35,
    player_evaluation_mode: 'shared_snapshot',
    lineups: { ...specialTeams.lineups, kicking: { kicker: 'K', coverage: ids.slice(1, 11) } } };
  const sharedFieldGoal = await request({ id: 10, op: 'special_teams', call: fieldGoal });
  assert.equal(sharedFieldGoal.ok, true);
  assert.equal(sharedFieldGoal.value.status, 'complete');
  assert.equal(sharedFieldGoal.value.diagnostics.player_evaluation_mode, 'shared_snapshot');
  console.log('persistent server: error isolation, scrimmage replay and autonomous special teams passed');
} finally { child.stdin.end(); }
