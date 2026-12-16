// Shared post-exchange rushing policy. Extracted from autonomous-run.js;
// both executors supply their own World and existing perception/steering.
// This module does not own possession, scheduling, physics or officiating.
import { FIELD_W_YD, YD } from '../constants.js';

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const RUN_GAP_LATERAL = Object.freeze({
  backside_c: -2.65, backside_b: -1.68, backside_a: -0.58,
  play_side_a: 0.58, play_side_b: 1.68, play_side_c: 2.65,
});

function laneLabel(lateral, side = 1) {
  const relative = lateral * side;
  if (relative < -1.6) return 'backside C';
  if (relative < -0.5) return 'backside A';
  if (relative <= 0.5) return 'play-side A';
  if (relative <= 1.6) return 'play-side B';
  return 'play-side C';
}

// Audit labels derive from the same declared six tracks, never the legacy display thresholds.
export function auditGap(lane, side) {
  if (lane == null) return null;
  return Object.entries(RUN_GAP_LATERAL).sort((a,b)=>Math.abs(a[1]-lane*side)-Math.abs(b[1]-lane*side))[0][0];
}


/** Outside runs (jet sweep, pitch): gain width first, then turn upfield. The
 * landmark is where he aims, not where he must cross the line. He turns when
 * he has the width, when he is already past the line, or when a defender he
 * has seen closes his path outside. Lateral yards are toward the play side.
 * Returns null while he presses, or the reason he turns. */
export const PERIMETER = Object.freeze({ aim: 8.5, width: 7, forward: 1 });
export function perimeterTurn({ lateral, forward, threats = [] }) {
  if (lateral >= PERIMETER.width) return 'width';
  if (forward >= PERIMETER.forward) return 'past_line';
  // Same window as the open-field read below: within 6 yards, from 1 behind
  // to 6 ahead. Here the defender must also be outside him and unblocked.
  const closed = threats.some((q) => !q.blocked && q.lateral > lateral && q.forward >= forward - 1 && q.forward <= forward + 6
    && Math.hypot(q.lateral - lateral, q.forward - forward) < 6);
  return closed ? 'path_closed' : null;
}

export function createRunnerPolicy({ cfg, W, rb, qb, offense, defense, roleMemory, get,
  fOf, lOf, d2, seek, setIntent, side, dir }) {
  function closest(list, from, filter = () => true) {
    let best = null, bestD = Infinity;
    for (const q of list) {
      if (!filter(q)) continue;
      const d = d2(from, q);
      if (d < bestD || (d === bestD && q.id < best?.id)) { best = q; bestD = d; }
    }
    return best;
  }

  // Keep the named responsibility; move its center with observed adjacent
  // blockers. Missing or inconsistent sightlines retain the authored gap.
  function observedGapCenter(lane) {
    if(!cfg.assignments)return lane;
    const pairs=lane>0?(lane<1?['C','LG']:lane<2?['LG','LT']:['LT','TE'])
      :(lane>-1?['C','RG']:lane>-2?['RG','RT']:['RT','TE']);
    const inner=roleMemory.read(rb,get('O.'+pairs[0]),'rb-front',{maxDistance:12*YD});
    const outer=pairs[1]==='TE'&&Math.sign(lane)!==side?null:
      roleMemory.read(rb,get('O.'+pairs[1]),'rb-front',{maxDistance:12*YD});
    if(!inner||!outer)return lane;
    const l=(inner.position.y/YD-cfg.ballY)*dir,other=(outer.position.y/YD-cfg.ballY)*dir;
    if((other-l)*Math.sign(lane)<=0)return lane;
    return clamp((l+other)/2,lane-.55,lane+.55);
  }

  function laneScores() {
    const currentL = lOf(rb);
    // Read the spaces between linemen (A/B/C tracks), not the blocker centers.
    const lanes = [-2.65, -1.68, -0.58, 0.58, 1.68, 2.65];
    const seenDefense=cfg.assignments?roleMemory.players(rb,defense,'rb-front',{maxDistance:12*YD}).map(x=>({p:x.estimate.position,down:x.estimate.down,engaged:null})):defense;
    const seenOffense=cfg.assignments?roleMemory.players(rb,offense.filter(q=>q!==rb&&q!==qb),'rb-front',{maxDistance:12*YD}).map(x=>({p:x.estimate.position,down:x.estimate.down})):offense;
    const auditScores = W.auditDecision ? [] : null;
    const scored = lanes.map((lane) => {
      const center=observedGapCenter(lane);
      let threat = 0, support = 0;
      for (const q of seenDefense) {
        if (q.down) continue;
        const forward = fOf(q) - fOf(rb);
        if (forward < -0.65 || forward > 4.4) continue;
        const lateral = Math.abs(lOf(q) - center);
        if (lateral > 2.2) continue;
        const blockFactor = q.engaged?.team === 'O' ? 0.24 : 1;
        threat += Math.max(0, 1 - lateral / 2.2) * Math.max(0.18, 1 - Math.max(0, forward - 2.2) / 3.8) * blockFactor;
      }
      for (const q of seenOffense) {
        if (q===rb||q===qb) continue;
        // Infer possible blocking support from visible body proximity rather
        // than querying another player's private engagement state.
        const supported=cfg.assignments?seenDefense.some(d=>d2(q,d)<1.0):q.engaged?.team==='D';
        if(!supported)continue;
        const forward = fOf(q) - fOf(rb);
        if (forward >= -0.5 && forward <= 3.5 && Math.abs(lOf(q) - center) < 2.0) support += 1;
      }
      const cutCost = Math.abs(center - currentL) * (0.60 - (rb.R.AGI ?? 60) * 0.0021);
      const readSkill = 0.78 + (rb.R.BCV ?? 60) * 0.003;
      const playsideBias = -side * lane * 0.16;
      const aimingCost = rb.ai.aimingLane == null ? 0 : Math.abs(lane - rb.ai.aimingLane) * 0.55;
      const score = threat * 1.9 * readSkill - support * 0.58 + cutCost + playsideBias + aimingCost;
      if (auditScores) auditScores.push({ lane, observed_center_yards:center, gap: auditGap(lane, side), threat, support,
        cutCost, readSkill, playsideBias, aimingCost, score });
      return { lane, score };
    }).sort((a, b) => a.score - b.score || Math.abs(a.lane - side * 1.15) - Math.abs(b.lane - side * 1.15));
    if (auditScores) W.auditDecision('rb_lane_scores', { player_id: rb.id, current_lateral_yards: currentL,
      assigned_lane: rb.ai.aimingLane ?? null, current_lane: rb.ai.lane ?? null,
      candidates: scored.map(s => auditScores.find(row => row.lane === s.lane)) });
    return scored;
  }

  function pickLane() {
    return laneScores()[0]?.lane ?? side * 1.15;
  }

  function laneSwitchHasAdvantage(nextLane, threshold = 0.55) {
    if (rb.ai.lane == null || nextLane === rb.ai.lane) return true;
    const scores = laneScores();
    const current = scores.find((row) => row.lane === rb.ai.lane);
    const next = scores.find((row) => row.lane === nextLane);
    const accepted = !!current && !!next && current.score - next.score >= threshold;
    W.auditDecision?.('rb_switch_guard', { player_id: rb.id, current_lane: rb.ai.lane,
      proposed_lane: nextLane, current_score: current?.score ?? null, proposed_score: next?.score ?? null,
      threshold, accepted });
    return accepted;
  }

  return function runCarrier(p, carrierSince) {
    // The mesh/receive action explicitly faces a partner. Once running,
    // relinquish that command to World locomotion (finite heading turn).
    // Perception may use separate gaze; don't carry a stale mesh facing.
    p.face = null;
    const forward = fOf(p);
    if (p.ai.aimingLane != null && (p.ai.runnerState === 'open_field' || forward >= 3)) {
      if (p.ai.runnerState !== 'open_field') {
        p.ai.runnerState = 'open_field';
        p.ai.laneLocked = false;
        W.event('runner_state', { carrier_id: p.id, state: 'open_field' });
      }
      const candidates=cfg.assignments?roleMemory.players(p,defense,'rb-front',{maxDistance:12*YD})
        .map(x=>({id:x.player.id,p:x.estimate.position,down:x.estimate.down})):defense;
      const threat = closest(candidates, p, (q) => !q.down && fOf(q) >= forward - 1
        && fOf(q) <= forward + 6 && d2(q, p) < 6 * YD);
      const avoidance = threat ? clamp((p.p.y - threat.p.y) / YD, -2, 2) : 0;
      const target = { x: p.p.x + dir * 4 * YD,
        y: clamp(p.p.y + avoidance * YD, 1.2 * YD, (FIELD_W_YD - 1.2) * YD) };
      p.dv = seek(p, target, 1, 6.6);
      setIntent(p, 'run in open field', 'avoid nearby defenders and advance');
      return;
    }
    if (p.ai.nextRead == null || W.t >= p.ai.nextRead) {
      const firstAssignedRead = p.ai.lane == null && p.ai.aimingLane != null;
      const next = firstAssignedRead ? p.ai.aimingLane : pickLane();
      if (p.ai.lane == null || (!p.ai.laneLocked && W.t >= (p.ai.laneHoldUntil ?? 0)
          && Math.abs(next - p.ai.lane) > 0.8 && laneSwitchHasAdvantage(next))) {
        p.ai.lane = next;
        p.ai.laneHoldUntil = W.t + (firstAssignedRead ? 0.34 : 0.18);
        W.event('lane_read', { carrier_id: p.id, lane_local_yards: next, time: W.t });
      }
      if (forward >= 0.8) p.ai.laneLocked = true;
      const readInterval = clamp(0.19 - (p.R.AWR ?? 60) * 0.0011, 0.075, 0.16);
      p.ai.nextRead = W.t + (forward < 0.7 ? readInterval : readInterval * 1.25);
      W.auditDecision?.('rb_read', { player_id: p.id, first_assigned_read: firstAssignedRead,
        proposed_lane: next, selected_lane: p.ai.lane, selected_gap: auditGap(p.ai.lane, side),
        locked: !!p.ai.laneLocked, hold_until_s: p.ai.laneHoldUntil, next_read_s: p.ai.nextRead,
        forward_yards: forward });
    }
    const press = forward < 0.65 && W.t - carrierSince < 0.55;
    const legacyLane = !cfg.assignments ? (press ? (p.ai.aimingLane ?? side * 0.58) : (p.ai.lane ?? side * 0.58)) : null;
    // Compute assigned intent after all lane decisions, including the emergency cut.
    // React to defenders already in the near collision envelope. The lane read
    // is re-scored from live positions rather than following a pre-written path.
    const nearby=cfg.assignments?roleMemory.players(p,defense,'rb-front',{maxDistance:12*YD}).map(x=>({id:x.player.id,p:x.estimate.position,down:x.estimate.down})):defense;
    const threat = closest(nearby, p, (q) => !q.down && fOf(q) >= forward - 0.6 && fOf(q) <= forward + 1.8 && Math.abs(lOf(q) - lOf(p)) < 2.0);
    if (threat && d2(threat, p) < 1.1 && forward > 0.2 && !p.ai.laneLocked && W.t >= (p.ai.laneHoldUntil ?? 0)) {
      const alternate = pickLane();
      if (alternate !== p.ai.lane && Math.abs(alternate - lOf(p)) < 2.8 && laneSwitchHasAdvantage(alternate, 0.3)) {
        p.ai.lane = alternate;
        p.ai.laneHoldUntil = W.t + 0.18;
        W.event('lane_read', { carrier_id: p.id, lane_local_yards: alternate, time: W.t, trigger: 'near defender' });
      }
    }
    const lane = cfg.assignments ? (p.ai.lane ?? p.ai.aimingLane ?? side * 0.58)
      : legacyLane;
    const gapCenter=observedGapCenter(lane);
    const target = {x:p.p.x+dir*(press?1.25:2.1)*YD,y:(cfg.ballY+dir*gapCenter)*YD};
    const dv = seek(p,target,1,6.6);
    p.dv = dv;
    W.auditDecision?.('rb_steering', { player_id: p.id, phase: press ? 'press' : 'cut_read',
      assigned_gap: p.ai.playAssignment?.aiming_gap ?? null,
      selected_lane: p.ai.lane ?? null, selected_gap: auditGap(p.ai.lane ?? lane, side),
      applied_lane: lane, observed_center_yards:gapCenter, applied_gap: auditGap(lane, side), target_m: { ...target },
      desired_velocity_mps: { ...dv }, forward_yards: forward, near_defender_id: threat?.id ?? null });
    setIntent(p, cfg.runConcept === 'power_o' ? 'run through power gap' : ({ outside_zone: 'run through selected outside-zone lane', duo: 'run through duo double teams', counter: 'run through counter gap', trap: 'run through trap gap', iso: 'run behind iso lead' })[cfg.runConcept] ?? 'run through selected inside-zone lane', `press ${cfg.assignments ? auditGap(lane,side).replaceAll('_',' ') : laneLabel(p.ai.lane ?? lane,side)} and react to the nearest fit`);
  };
}
