// One bounded diagnostic counterfactual for the jet sweep NB pass-by
// (2026-12-11). Arm "fresher": from FROM_S, the NB's run-possession channels
// (the ones he reads in the approach) deliver views with no reaction delay;
// views are still sampled every 0.10 s.
// Everything else is unchanged. Diagnostic only; not a proposed engine change.
// Usage: node pursuit-counterfactual.mjs SIDE FROM_S [TICKS_FROM TICKS_TO]
// With a tick window, also prints the NB's per-tick command, motion, pose,
// stumble and contacts (the turn after the miss).
import { buildViewerCall } from '../../../web/autonomous-playbook.js';
import { simulateAutonomousPlay } from '../../../engine/autonomous/simulator.js';
import { RoleMemory } from '../../../engine/autonomous/perception.js';
import { tracePlay } from '../../liquid-state-native-trace.mjs';
import { gradeRoleDecisionTick } from '../../../test/role-decision-quality.mjs';

const YD = .9144, r3 = v => +v.toFixed(3);
const [side = 'right', from = '2.4', tickFrom, tickTo] = process.argv.slice(2);
const call = buildViewerCall({ concept: 'jet_sweep', side, direction: 1, shell: 'man', seed: '1800' });
const NB = call.defense.lineup.NB;
const original = RoleMemory.prototype.read;

function run(arm) {
  if (arm === 'fresher') RoleMemory.prototype.read = function (observer, target, channel, options = {}) {
    if (observer.id === NB && channel.startsWith('run-possession') && this.world.t >= +from - 1e-9) {
      const entry = this.entryFor(observer, channel, options);
      entry.memory.reactionDelaySeconds = 0;
      for (const o of entry.memory.pending) o.availableAt = o.observedAt;
    }
    return original.call(this, observer, target, channel, options);
  };
  const path = [], decisions = [], ticks = [];
  let traced;
  try {
    traced = tracePlay(structuredClone(call), simulateAutonomousPlay, { retainTicks: false, compactMemory: true, onTick(row) {
      const t = row.before.time_s, me = row.after_physics.players.find(p => p.id === NB);
      const carrier = row.after_physics.players.find(p => p.has_ball) ?? row.before.players.find(p => p.has_ball);
      if (carrier && carrier.id !== call.offense.lineup.QB && t >= +from - .5)
        path.push({ t: r3(row.after_physics.time_s), d: Math.hypot(me.position_m.x - carrier.position_m.x, me.position_m.y - carrier.position_m.y),
          nb_speed: Math.hypot(me.velocity_mps.x, me.velocity_mps.y), carrier_speed: Math.hypot(carrier.velocity_mps.x, carrier.velocity_mps.y),
          carrier_f: (carrier.position_m.x / YD - call.situation.yardline_100) * call.situation.offense_direction, down: me.down, engaged: !!me.engaged_with });
      const d = row.decisions.find(x => x.id === NB);
      if (tickFrom != null && t >= +tickFrom && t <= +tickTo) {
        const b = row.before.players.find(p => p.id === NB), c = d?.after ?? b;
        ticks.push({ t: r3(t), strategic: !!d?.strategic_evaluation, intent: c.ai?.assignment ?? null,
          command: [r3(c.desired_velocity_mps.x), r3(c.desired_velocity_mps.y)], velocity: [r3(me.velocity_mps.x), r3(me.velocity_mps.y)],
          speed: r3(Math.hypot(me.velocity_mps.x, me.velocity_mps.y)), heading: r3(me.heading_rad), pose: me.pose ?? null,
          stumble: me.stumble ?? null, down: me.down, contacts: row.contacts.filter(x => x.players.some(p => p.id === NB)).map(x => x.players.map(p => p.id).join('+')) });
      }
      if (!d?.strategic_evaluation || t < +from - .5) return;
      const grades = new Map(); gradeRoleDecisionTick(call, row, grades);
      const why = row.reasons.slice(d.reason_start, d.reason_end).filter(a => a.player_id === NB);
      const seen = why.findLast(a => a.type === 'run_support_observation')?.estimate;
      const geometry = why.findLast(a => a.type === 'run_pursuit_geometry');
      decisions.push({ t: r3(t), intent: d.after.ai.assignment, age_s: seen ? r3(t - seen.observedAt) : null,
        seen_speed: seen ? r3(Math.hypot(seen.velocity.x, seen.velocity.y)) : null,
        target: geometry ? [r3(geometry.target.x), r3(geometry.target.y)] : null, lead_s: geometry ? r3(geometry.lead_seconds) : null,
        grades: Object.fromEntries(Object.entries(grades.get(NB)?.checks ?? {}).map(([k, c]) => [k, c.reasonable ? 'reasonable' : c.questionable ? 'questionable' : 'not_assessable'])) });
    } });
  } finally { RoleMemory.prototype.read = original; }
  // Aim error: target against the true carrier position at the lead time.
  const closest = path.filter(p => p.t >= +from).reduce((a, b) => (a && a.d <= b.d ? a : b), null);
  const after = path.filter(p => p.t > closest.t);
  const events = traced.record.events.filter(e => [e.defender_id, e.player_id, e.carrier_id].includes(NB) || /tackle|whistle/.test(e.type))
    .map(e => ({ t: r3(e.t), type: e.type, defender: e.defender_id ?? null }));
  return { arm, result: { yards: traced.record.result.yards_gained, event: traced.record.result.event, tackle_id: traced.record.result.tackle_id ?? null },
    closest: { t: closest.t, distance_m: r3(closest.d), carrier_f_yd: r3(closest.carrier_f) },
    recovery: after.filter((p, i) => i === 0 || Math.floor(p.t * 4) !== Math.floor(after[i - 1].t * 4))
      .map(p => ({ t: p.t, d: r3(p.d), nb_speed: r3(p.nb_speed), carrier_speed: r3(p.carrier_speed) })),
    min_after_pass: after.length ? r3(Math.min(...after.filter(p => p.t > closest.t + .3).map(p => p.d))) : null,
    events, decisions, ticks };
}
for (const arm of ['baseline', 'fresher']) console.log(JSON.stringify(run(arm)));
