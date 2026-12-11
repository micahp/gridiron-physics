// Shared setup for the QB aim experiments (2026-12-10): the playbook-lab-v1
// pass plays plus play_action, 11 personnel, man coverage, right side, ball
// at the 45, seeds from 6000. The same call is built for every engine.
import crypto from 'node:crypto';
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
  // Options (defaults give the original calls): coverage man, zone, man_blitz
  // or zone_blitz; side right or left; receiverSpd sets SPD only, on every
  // route runner; qbAwr sets AWR only, on the QB.
  function call(play, seed, {coverage = 'man', side = 'right', receiverSpd = null, qbAwr = null} = {}) {
    const c = buildSampleCall({family: 'pass', concept: 'assigned', direction: side, snap_type: 'shotgun',
      coverage: coverage.startsWith('man') ? 'cover_1' : 'cover_3'});
    c.seed = String(seed); c.play_id = `${play.id}:${seed}`;
    Object.assign(c.situation, {legal_placement_version: 'exact-legal-placement-v1', offense_direction: 1, yardline_100: 45, ball_lateral_yards: 160 / 6});
    c.offense.formation = 'singleback_11'; c.output_mode = 'full';
    for (const [slot, id] of Object.entries(c.offense.lineup)) c.player_profiles[id].personnel_position = personnelPosition(c.offense.formation, slot);
    c.assignments = exampleAssignments(play.id === 'flat_first' ? 'slant_flat' : play.id, coverage, side);
    if (play.id === 'flat_first') c.assignments.offense.QB.read_order = ['WR3', 'WR2', 'WR1', 'RB'];
    for (const [slot, task] of Object.entries(c.assignments.offense)) {
      if (receiverSpd != null && task.kind === 'route') c.player_profiles[c.offense.lineup[slot]].ratings.SPD = receiverSpd;
    }
    if (qbAwr != null) c.player_profiles[c.offense.lineup.QB].ratings.AWR = qbAwr;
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

// Stable text form of engine state: players become their ids, Maps and Sets
// become arrays, functions are dropped.
export function stateText(value, depth = 0) {
  if (value == null || typeof value !== 'object') return typeof value === 'function' ? '' : JSON.stringify(value) ?? '';
  if (depth > 8) return '…';
  if (value.ai && value.p && value.team) return `P:${value.id}`;
  if (value instanceof Map || value instanceof Set) return `[${[...value].map((v) => stateText(v, depth + 1)).join(',')}]`;
  if (Array.isArray(value)) return `[${value.map((v) => stateText(v, depth + 1)).join(',')}]`;
  return `{${Object.keys(value).sort().map((k) => `${k}:${stateText(value[k], depth + 1)}`).join(',')}}`;
}

// Hash the complete world state after every engine tick: each player's own
// fields (including ai memory), the ball, engagements and the clock. Also keep
// exact player positions per tick for grading.
export function withTap(World, run, extra = null) {
  const ticks = [];
  const step = World.prototype.step;
  World.prototype.step = function (...args) {
    const out = step.apply(this, args);
    const players = this.players.map((p) => `${p.id}={${Object.keys(p).sort().map((k) => `${k}:${stateText(p[k], 1)}`).join(',')}}`).join('|');
    const text = `${this.t}|${players}|${stateText(this.ball)}|${stateText(this.engagements)}`;
    ticks.push({t: this.t, hash: crypto.createHash('sha256').update(text).digest('hex'),
      pos: Object.fromEntries(this.players.map((p) => [p.id, {x: p.p.x / YD, y: p.p.y / YD}])), extra: extra?.(this)});
    return out;
  };
  try { return {result: run(), ticks}; } finally { World.prototype.step = step; }
}

// Exact position of a player at a time, from the tick list.
export function tickPos(ticks, id, time) {
  let best = null;
  for (const k of ticks) if (!best || Math.abs(k.t - time) < Math.abs(best.t - time)) best = k;
  return best && Math.abs(best.t - time) < 1 / 100 ? best.pos[id] : null;
}

export const writeRows =(file, rows) => fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
