// Shared setup for the QB aim experiments (2026-12-10): the playbook-lab-v1
// pass plays plus play_action, 11 personnel, man coverage, right side, ball
// at the 45, seeds from 6000. The same call is built for every engine.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const YD = 0.9144;
const load = (root, file) => import(pathToFileURL(resolve(root, file)).href);

export async function loadLab(root) {
  const {exampleAssignments} = await load(root, 'engine/autonomous/example-assignments.js');
  const {buildSampleCall} = await load(root, 'test/autonomous-fixtures.mjs');
  const {personnelPosition} = await load(root, 'engine/autonomous/formation-alignment.js');
  const {simulateAutonomousPlay} = await load(root, 'engine/autonomous/simulator.js');
  const {World} = await load(root, 'engine/world.js');
  const fixture = JSON.parse(fs.readFileSync(resolve(root, 'test/fixtures/playbook-lab-v1.json')));
  const plays = [...fixture.plays, {id: 'play_action', family: 'pass'}].filter((p) => p.family === 'pass');
  function call(play, seed) {
    const c = buildSampleCall({family: 'pass', concept: 'assigned', direction: 'right', snap_type: 'shotgun', coverage: 'cover_1'});
    c.seed = String(seed); c.play_id = `${play.id}:${seed}`;
    Object.assign(c.situation, {legal_placement_version: 'exact-legal-placement-v1', offense_direction: 1, yardline_100: 45, ball_lateral_yards: 160 / 6});
    c.offense.formation = 'singleback_11'; c.output_mode = 'full';
    for (const [slot, id] of Object.entries(c.offense.lineup)) c.player_profiles[id].personnel_position = personnelPosition(c.offense.formation, slot);
    c.assignments = exampleAssignments(play.id === 'flat_first' ? 'slant_flat' : play.id, 'man', 'right');
    if (play.id === 'flat_first') c.assignments.offense.QB.read_order = ['WR3', 'WR2', 'WR1', 'RB'];
    c.research_playbook_version = 'playbook-lab-v1'; c.player_evaluation_mode = 'shared_snapshot'; c.behavior_mode = 'retro';
    return c;
  }
  return {plays, call, simulate: simulateAutonomousPlay, World};
}

// Split the plays across parallel workers.
export const partOf = (plays, part, parts) => plays.filter((_, i) => i % Number(parts) === Number(part));
export const seedsOf = (n) => Array.from({length: Number(n)}, (_, i) => 6000 + i);
export const kernelOf = (r) => r.diagnostics.scrimmage_kernel === 'unified-local-possession-v1' ? 'new' : 'old';

// A player's recorded position (yards) at a time, or null after the play ended.
export function posAt(trajectory, id, time) {
  const i = trajectory.roster.findIndex((p) => p.id === id);
  const k = Math.round((time - trajectory.t0) * trajectory.hz);
  if (i < 0 || k >= trajectory.frames.length) return null;
  const f = trajectory.frames[Math.max(0, k)];
  return {x: f[i * 6], y: f[i * 6 + 1]};
}

// Record selected engine audit calls for one simulation.
export function withAudit(World, types, run) {
  const log = [];
  World.prototype.auditDecision = function (type, data) {
    if (types.includes(type)) log.push({type, t: this.t, data: structuredClone(data)});
  };
  try { return {result: run(), log}; } finally { delete World.prototype.auditDecision; }
}

export const writeRows = (file, rows) => fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
