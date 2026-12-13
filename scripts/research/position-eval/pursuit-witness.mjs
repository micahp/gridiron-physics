// Defensive pursuit witness of ROLE-TRAJECTORY-AUDIT (2026-12-11): one
// defender's decisions, delivered carrier estimate, truth (evaluation only)
// and the existing rubric grades over a time window. Read-only.
// Usage: node pursuit-witness.mjs CONCEPT SIDE SHELL SLOT FROM_S TO_S
import { buildViewerCall } from '../../../web/autonomous-playbook.js';
import { simulateAutonomousPlay } from '../../../engine/autonomous/simulator.js';
import { tracePlay } from '../../liquid-state-native-trace.mjs';
import { gradeRoleDecisionTick } from '../../../test/role-decision-quality.mjs';

const YD = .9144;
const [concept, side, shell, slot, from, to] = process.argv.slice(2);
const call = buildViewerCall({ concept, side, direction: 1, shell, seed: '1800' });
const id = call.defense.lineup[slot];
const r3 = v => +v.toFixed(3);
const rows = [];
const traced = tracePlay(structuredClone(call), simulateAutonomousPlay, { retainTicks: false, compactMemory: true, onTick(row) {
  const t = row.before.time_s;
  if (t < +from || t > +to) return;
  const grades = new Map();
  gradeRoleDecisionTick(call, row, grades);
  const d = row.decisions.find(x => x.id === id);
  if (!d?.strategic_evaluation) return;
  const me = row.before.players.find(p => p.id === id), carrier = row.before.players.find(p => p.has_ball);
  const why = row.reasons.slice(d.reason_start, d.reason_end).filter(a => a.player_id === id);
  const seen = why.findLast(a => a.type === 'run_support_observation')?.estimate ?? d.after.ai.observedRunCarrier?.estimate;
  const geometry = why.findLast(a => a.type === 'run_pursuit_geometry');
  rows.push({
    t: r3(t), intent: d.after.ai.assignment,
    distance_m: carrier ? r3(Math.hypot(me.position_m.x - carrier.position_m.x, me.position_m.y - carrier.position_m.y)) : null,
    carrier_f_yd: carrier ? r3((carrier.position_m.x / YD - call.situation.yardline_100) * call.situation.offense_direction) : null,
    command: [r3(d.after.desired_velocity_mps.x), r3(d.after.desired_velocity_mps.y)],
    seen: seen && { position: [r3(seen.position.x), r3(seen.position.y)], velocity: [r3(seen.velocity.x), r3(seen.velocity.y)], age_s: r3(t - seen.observedAt) },
    truth: carrier && { position: [r3(carrier.position_m.x), r3(carrier.position_m.y)], velocity: [r3(carrier.velocity_mps.x), r3(carrier.velocity_mps.y)] },
    geometry: geometry && { phase: geometry.phase, target: [r3(geometry.target.x), r3(geometry.target.y)], lead_s: r3(geometry.lead_seconds) },
    grades: Object.fromEntries(Object.entries(grades.get(id)?.checks ?? {}).map(([k, c]) =>
      [k, c.reasonable ? 'reasonable' : c.questionable ? 'questionable' : 'not_assessable']))
  });
} });
const radius = traced.initial.profiles.find(p => p.id === id).physics.radius;
console.log(JSON.stringify({ concept, side, shell, slot, id, kernel: traced.record.diagnostics.scrimmage_kernel, yards: traced.record.result.yards_gained, radius_m: radius }));
for (const row of rows) console.log(JSON.stringify(row));
