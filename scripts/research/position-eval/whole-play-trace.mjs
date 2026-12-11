// Whole-play trace (WHOLE-PLAY-AUDIT-DESIGN-2026-12-11): one native run per
// executor of one panel call; all 22 players, engagements, touches,
// possession recognition, role dispatch and line decisions. Read-only.
// Usage: node whole-play-trace.mjs [CONCEPT SHELL DIR SIDE SEED] [OUT.json]
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { simulateAutonomousPlay, simulateSplitScrimmage } from '../../../engine/autonomous/simulator.js';
import { buildSampleCall } from '../../../test/autonomous-fixtures.mjs';
import { exampleAssignments, exampleRunAssignments, withRunCoverage } from '../../../engine/autonomous/example-assignments.js';
import { personnelPosition } from '../../../engine/autonomous/formation-alignment.js';
import { tracePlay } from '../../liquid-state-native-trace.mjs';

const YD = .9144, r3 = v => +v.toFixed(3), TOUCH_M = .02, SAMPLE_TICKS = 6;
const args = process.argv.slice(2);
const spec = args.length >= 5 ? [args[0], args[1], +args[2], args[3], args[4]] : ['slant_flat', 'zone_blitz', -1, 'left', '7'];

// Same fixture as obstruction-inventory.mjs panelCall.
export function panelCall([concept, shell, dir, side, seed]) {
  const run = concept === 'inside_zone';
  const call = buildSampleCall({ family: run ? 'run' : 'pass', concept: run ? 'inside_zone' : 'assigned', direction: side,
    snap_type: run ? 'under_center' : 'shotgun', coverage: shell.startsWith('man') ? 'cover_1' : 'cover_3' });
  call.seed = seed; call.play_id = [concept, shell, dir, seed].join(':');
  call.situation = { ...call.situation, offense_direction: dir, yardline_100: dir === 1 ? 45 : 55, legal_placement_version: 'exact-legal-placement-v1' };
  call.research_playbook_version = 'playbook-lab-v1'; call.player_evaluation_mode = 'shared_snapshot'; call.output_mode = 'result_only';
  call.assignments = run ? withRunCoverage(exampleRunAssignments(side), shell, side) : exampleAssignments(concept, shell, side);
  for (const [slot, id] of Object.entries(call.offense.lineup)) call.player_profiles[id].personnel_position = personnelPosition(call.offense.formation, slot);
  return call;
}

const AUDIT = new Set(['local_possession_recognition', 'local_role_dispatch', 'protection_target', 'local_contact_shed', 'pass_rush_read',
  'local_support_threat', 'local_pursuit_action', 'possession_pursuit', 'observed_carrier_pursuit', 'run_pursuit_geometry']);

function trace(call, runner) {
  const slot = new Map(['offense', 'defense'].flatMap(team => Object.entries(call[team].lineup).map(([s, id]) => [id, { team, slot: s, task: call.assignments?.[team]?.[s] ?? null }])));
  const hash = createHash('sha256'), samples = [], decisions = [], engagementLog = [], touches = new Map(), visit = { ticks: 0, bad: 0 };
  const positions = []; let tick = 0;
  const traced = tracePlay(structuredClone(call), runner, { retainTicks: false, compactMemory: true, onTick(row) {
    const t = row.after_physics.time_s, ps = row.after_physics.players;
    positions.push([r3(t), ps.map(p => [p.id, p.position_m.x, p.position_m.y])]);
    visit.ticks++; if (row.decisions.length !== 22 || new Set(row.decisions.map(d => d.id)).size !== 22) visit.bad++;
    hash.update(JSON.stringify(ps.map(p => [p.position_m, p.velocity_mps, p.engaged_with ?? null])));
    for (const c of row.contacts.filter(c => c.kind === 'engage' || c.kind === 'disengage'))
      for (const p of c.players) {
        const was = p.before.engaged_with?.player_ref ?? p.before.engaged_with ?? null, now = p.after.engaged_with?.player_ref ?? p.after.engaged_with ?? null;
        if (was !== now) engagementLog.push({ t: r3(row.before.time_s), kind: c.kind, actor: c.actor, id: p.id, from: was, to: now });
      }
    for (const d of row.decisions) {
      const why = row.reasons.slice(d.reason_start, d.reason_end).filter(r => r.player_id === d.id && AUDIT.has(r.type));
      if (!d.strategic_evaluation && !why.length) continue;
      decisions.push({ t: r3(row.before.time_s), id: d.id, intent: d.after.ai.assignment ?? null, cmd: [r3(d.after.desired_velocity_mps.x), r3(d.after.desired_velocity_mps.y)],
        engaged: d.after.engaged_with?.player_ref ?? d.after.engaged_with ?? null,
        why: why.map(r => ({ type: r.type, ...Object.fromEntries(Object.entries(r).filter(([k]) => ['kind', 'carrier_id', 'candidate_id', 'role', 'known_kind', 'target_id', 'opponent_id', 'threat_id', 'threat_engaged_with', 'distance_m', 'queued', 'retained'].includes(k))) })) });
    }
    if (tick % SAMPLE_TICKS === 0) samples.push({ t: r3(t), p: Object.fromEntries(ps.map(p => [p.id, [r3(p.position_m.x), r3(p.position_m.y), r3(Math.hypot(p.velocity_mps.x, p.velocity_mps.y)),
      p.engaged_with?.player_ref ?? p.engaged_with ?? null, p.down ? 1 : 0, p.has_ball ? 1 : 0]])) });
    tick++;
  } });
  const radius = new Map(traced.initial.profiles.map(p => [p.id, p.physics.radius]));
  // Touch = bodies within summed radii + 2 cm after physics (screen, not the collision callback).
  positions.forEach(([t, ps], k) => { for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const [ia, ax, ay] = ps[i], [ib, bx, by] = ps[j], key = ia + '|' + ib;
    if (Math.hypot(ax - bx, ay - by) > radius.get(ia) + radius.get(ib) + TOUCH_M) continue;
    const list = touches.get(key) ?? [], last = list.at(-1);
    if (last && k - last.last <= 2) { last.last = k; last.t1 = t; } else list.push({ t0: t, t1: t, last: k });
    touches.set(key, list);
  } });
  const plain = runner(structuredClone(call));
  const unchanged = JSON.stringify([traced.record.result, traced.record.events]) === JSON.stringify([plain.result, plain.events]);
  // Behavior hash without intent-label events (labels are output only).
  const behaviorEvents = createHash('sha256').update(JSON.stringify([traced.record.result, traced.record.events.filter(e => e.type !== 'decision')])).digest('hex');
  return { executor: traced.record.diagnostics.scrimmage_kernel ?? 'split', ticks: tick, visit, unchanged, trajectory_sha256: hash.digest('hex'), behavior_events_sha256: behaviorEvents,
    radius: Object.fromEntries(traced.initial.profiles.map(p => [p.id, p.physics.radius])), slots: Object.fromEntries(slot),
    result: traced.record.result, events: traced.record.events.map(e => ({ ...e, t: r3(e.t) })), engagements: engagementLog,
    touches: Object.fromEntries([...touches].map(([k, v]) => [k, v.map(({ t0, t1 }) => ({ t0, t1 }))])), decisions, samples };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const call = panelCall(spec);
  const result = { schema: 'whole-play-trace.v1', play_id: call.play_id, call_sha256: createHash('sha256').update(JSON.stringify(call)).digest('hex'),
    executions: [trace(call, simulateSplitScrimmage), trace(call, simulateAutonomousPlay)] };
  const file = args[5] ?? (args.length === 1 ? args[0] : null);
  if (file) writeFileSync(file, JSON.stringify(result));
  for (const x of result.executions) console.log(JSON.stringify({ executor: x.executor, ticks: x.ticks, visit: x.visit, unchanged: x.unchanged, sha: x.trajectory_sha256.slice(0, 16), events_sha: x.behavior_events_sha256.slice(0, 16),
    result: { event: x.result.event, yards: x.result.yards_gained }, events: x.events.filter(e => !/decision|audit/.test(e.type)).map(e => `${e.t} ${e.type}`).slice(0, 30) }));
}
