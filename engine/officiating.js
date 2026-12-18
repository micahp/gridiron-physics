// Shared within-play officiating. The physics engine records foul facts in
// its event log while the ball is live; this module turns those facts into
// the single authoritative foul list and the acceptance decision that every
// consumer (Playable, Gridiron Saturday, future adapters) must use. Rules
// controllers may not re-derive or drop fouls: they call enforcementFor().
//
// V1 covers the one foul the engine detects today (defensive pass
// interference). The deterministic baseline sees every recorded foul; referee
// positioning, sightlines and missed calls are intentionally out of scope
// until this layer is rule-correct.

// Ordered foul candidates from an engine event log.
export function foulsOf(events) {
  const fouls = [];
  for (const e of events ?? [])
    if (e.type === 'pass_interference')
      fouls.push({ kind: 'pass_interference', team: 'D', spot: e.spot,
        defender_id: e.defender_id, receiver_id: e.receiver_id, t: e.t });
  return fouls;
}

// Acceptance for the recorded fouls against one settled play result.
// V1 (NFL Rule 8-5 spot enforcement, deterministic baseline): defensive pass
// interference is accepted when the pass failed and the offense kept the
// ball — first down at the foul spot, negating the play result. It is
// declined when the play already produced a score, a touchback, or gave the
// defense possession (a full accept/decline/offset engine is the next step;
// declining there is the conservative baseline, not the final rule model).
// dir is the offense's driving direction, matching the engine's spot frame.
export function enforcementFor(r) {
  const fouls = r.fouls ?? foulsOf(r.events);
  const pi = fouls.find(f => f.kind === 'pass_interference');
  if (!pi) return null;
  const t = r.terminal;
  if (!t || ['touchdown', 'safety', 'touchback'].includes(t.reason)) return null;
  if (r.possession_team === 'D') return null;
  const x = r.dir === 1 ? pi.spot.x : 100 - pi.spot.x;
  return { kind: 'pass_interference', team: 'D',
    firstDownAt: Math.max(.01, Math.min(99.99, x)), label: 'Pass interference' };
}
