import { rng } from '../rng.js';

// Authored football gameplay cadence. NHL 95 research motivated per-player
// countdowns; these bounds are not copied from that game's coefficients.
export function retroDecisionInterval(rating) {
  if (!Number.isFinite(rating) || rating < 1 || rating > 99) throw new RangeError('awareness must be 1..99');
  return 0.22 - (rating - 1) * (0.14 / 98);
}

// A constant-rate hazard is sampled once for an engagement. The deadline is
// independent of how many physics steps or decision callbacks occur.
export function hazardDeadline(start, rate, uniform) {
  if (!Number.isFinite(start) || !Number.isFinite(rate) || rate <= 0
      || !Number.isFinite(uniform) || uniform < 0 || uniform >= 1) {
    throw new RangeError('invalid hazard clock inputs');
  }
  return start - Math.log1p(-uniform) / rate;
}
// Give each engagement its own deterministic hazard stream so changing the
// physics step cannot consume extra draws from the play's shared RNG stream.
export function engagementHazardUniform(seed, pairKey, ordinal = 0) {
  if (typeof pairKey !== 'string' || !pairKey || !Number.isInteger(ordinal) || ordinal < 0) {
    throw new RangeError('invalid engagement hazard identity');
  }
  return rng(`engagement-hazard:${String(seed)}:${pairKey}:${ordinal}`)();
}

// Authored neutral timing, not measured NFL cognitive coefficients.
export function footballAwareness(player, defensive = player.team === 'D') {
  const r = player.R ?? {};
  return Math.min(99, Math.max(1, defensive ? (r.PRC ?? r.AWR ?? 60) : (r.AWR ?? 60)));
}
export function ratedReactionDelay(rating, referenceSeconds = 0.158) {
  return Math.min(0.34, Math.max(0.08, referenceSeconds + (70 - rating) * 0.0026));
}
export function ratedDecisionInterval(player, defensive, referenceSeconds = null) {
  const interval = retroDecisionInterval(footballAwareness(player, defensive));
  return referenceSeconds == null ? interval : interval * referenceSeconds / retroDecisionInterval(70);
}
// The phase wake schedules an evaluation; it does not provide coordinates.
export function strategicDecisionDue(player, now, interval, phase) {
  const ai = player.ai;
  const interrupted = ai.lastPhase !== phase;
  if (!interrupted && now + 1e-9 < (ai.nextDecision ?? 0)) return false;
  ai.lastPhase = phase;
  ai.nextDecision = now + interval;
  ai.tickCount = (ai.tickCount ?? 0) + 1;
  ai.interruptCount = (ai.interruptCount ?? 0) + (interrupted ? 1 : 0);
  return true;
}
export function cadenceRecord(players, intervalFor) {
  return Object.fromEntries(players.map(p => [p.id, {
    ticks: p.ai.tickCount ?? 0, interrupts: p.ai.interruptCount ?? 0,
    interval_seconds: intervalFor(p),
  }]));
}
