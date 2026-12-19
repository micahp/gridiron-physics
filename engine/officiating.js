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
//
// Spot frame: every spot here is offensive progress (0 = offense's own goal
// line, 100 = opponent's goal line, 99 = opponent's one-yard line). The engine
// frame is mirrored by dir: progress = dir === 1 ? x : 100 - x.
//
// Parity: the goal-line spot follows the Legendary Picks reducer,
// research/lp-bridge/scripts/nfl_sequence/penalty_enforcement.py (enforce, DPI
// branch). test/pass-interference-witness.mjs checks this module against that
// reducer on five tested placement cases only. That parity claim does not cover
// acceptance, clock, statistics, or full-game reducer behaviour; do not add a
// second table of penalty yardage here.
//
// Eligibility: defensive pass interference is a foul beyond the line of
// scrimmage. A foul at or behind the previous spot, or in the offense's own end
// zone, is not classified as DPI and is never enforced (enforcementFor returns
// null), whatever the play produced.

// Ordered foul candidates from an engine event log.
export function foulsOf(events) {
  const fouls = [];
  for (const e of events ?? [])
    if (e.type === 'pass_interference')
      fouls.push({ kind: 'pass_interference', team: 'D', spot: e.spot,
        defender_id: e.defender_id, receiver_id: e.receiver_id, t: e.t });
  return fouls;
}

// Spot of a defensive pass interference foul, in progress frame.
//  - A foul short of the goal line is enforced where it occurred.
//  - A foul beyond the goal line (end zone) is enforced at the one-yard line;
//    when the previous spot is itself inside the two (less than two yards from
//    goal), the ball goes half the distance to the goal instead (previous-spot
//    half-distance exception, as in the LP reducer).
function dpiSpot(foulX, previous) {
  if (foulX >= 100) {
    const toGoal = 100 - previous;
    return toGoal >= 2 ? 99 : (100 + previous) / 2;
  }
  return Math.max(.01, Math.min(99.99, foulX));
}

// Acceptance and spot for the recorded fouls against one settled play result.
// Defensive pass interference is a spot foul: accepting it negates the play
// and gives the offense a first down at the enforced spot.
//
// The offense compares the complete resulting state, not field position alone:
//  - Points decide first. An offensive touchdown (rush, pass, or a good try)
//    stands, so the penalty is declined. A defensive touchdown does not: the
//    penalty negates it and the offense takes the first down.
//  - Possession. A turnover gives the offense back the ball, so the penalty is
//    accepted (the play's turnover is erased).
//  - Down and line to gain. An incompletion erases the down, so the penalty is
//    accepted. A completed or kept play declines only when it is itself a first
//    down at or beyond the enforced spot, which is at least as good as the
//    automatic first down at that spot. A play short of the line to gain is
//    accepted: the automatic first down is the better down-and-distance.
//    This is a deterministic team decision policy, not a mandatory rule of the
//    NFL rulebook. Mixed cases are not resolved by any source in the repo.
// dir is the offense's driving direction. previous, down and line are the
// controller's state before the snap, in the same progress frame: previous is the
// line of scrimmage, line is the line to gain.
// Returns { kind, team, spot, label } or null when the offense declines.
export function enforcementFor(r) {
  const fouls = r.fouls ?? foulsOf(r.events);
  const pi = fouls.find(f => f.kind === 'pass_interference');
  if (!pi) return null;
  const t = r.terminal;
  if (!t) return null;
  if (!pi.spot) throw Error('Pass interference without a foul spot');
  for (const k of ['previous', 'down', 'line'])
    if (!Number.isFinite(r[k])) throw Error(`enforcementFor requires ${k}`);
  const progress = x => (r.dir === 1 ? x : 100 - x);
  const foulX = progress(pi.spot.x);
  if (!Number.isFinite(foulX)) throw Error('Invalid pass interference spot');
  // Eligibility (Rule 8-5-1): pass interference is an act "more than one yard
  // beyond the line of scrimmage". A foul at exactly one yard beyond is not DPI.
  // A foul at or behind the line, or in the offense's own end zone, is not
  // enforced (enforcementFor returns null).
  if (foulX <= r.previous + 1 || foulX <= 0) return null;
  const spot = dpiSpot(foulX, r.previous);
  const offenseKept = r.possession_team !== 'D';
  if (offenseKept && t.reason === 'touchdown') return null;
  if (offenseKept && t.reason !== 'incomplete') {
    if (!t.spot) throw Error('Completed play without an end spot');
    const playX = progress(t.spot.x);
    if (!Number.isFinite(playX)) throw Error('Invalid play end spot');
    const playFirst = playX >= r.line;
    if (playFirst && playX >= spot) return null;
  }
  return { kind: 'pass_interference', team: 'D', spot, label: 'Pass interference' };
}
