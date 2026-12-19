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

// Acceptance for the recorded fouls against one settled play result (NFL
// Rule 8-5 spot enforcement, deterministic baseline). Defensive pass
// interference is a spot foul: accepting it negates the play and gives the
// offense a first down at the foul spot. The offense declines only when the
// play already earned more:
//  - a touchdown stands, whoever scored it — no field position beats points;
//  - a completed pass kept the ball beyond the foul spot — the dead-ball
//    spot (with the yards earned) is the better result.
// Everything else accepts: an incompletion keeps the ball and erases the
// down, a turnover gives the offense possession it did not have, and a
// safety or touchback is superseded by a first down at the foul spot.
// A foul in the end zone is enforced at the one-yard line; a spot foul
// never places the ball inside the end zone.
// dir is the offense's driving direction, matching the engine's spot frame.
export function enforcementFor(r) {
  const fouls = r.fouls ?? foulsOf(r.events);
  const pi = fouls.find(f => f.kind === 'pass_interference');
  if (!pi) return null;
  const t = r.terminal;
  if (!t || !pi.spot) return null;
  if (t.reason === 'touchdown') return null;
  const foulX = r.dir === 1 ? pi.spot.x : 100 - pi.spot.x;
  if (!Number.isFinite(foulX)) return null;
  const spot = foulX >= 100 ? 1 : Math.max(.01, Math.min(99.99, foulX));
  const retained = r.possession_team !== 'D';
  if (retained && t.reason !== 'incomplete') {
    // Completed pass: the offense declines a penalty that would move the
    // ball backward from what the play already earned.
    const playX = t.spot ? (r.dir === 1 ? t.spot.x : 100 - t.spot.x) : null;
    if (!Number.isFinite(playX) || spot <= playX) return null;
  }
  return { kind: 'pass_interference', team: 'D', spot, label: 'Pass interference' };
}
