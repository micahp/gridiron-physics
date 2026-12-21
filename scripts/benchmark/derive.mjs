// Per-execution football features from a compact record and its frozen input.
// Three separate groups, never merged:
//   metrics     what happened (counts, times, yards) by mechanism
//   conditions  which situations the execution exercised (eligibility)
//   assertions  correctness rules that must hold on every execution
// A metric the record cannot support is null, never 0.

const first = (ev, type, f = () => true) => ev.find((e) => e.type === type && f(e)) ?? null;
const count = (ev, type, f = () => true) => ev.reduce((n, e) => n + (e.type === type && f(e) ? 1 : 0), 0);
const dt = (a, b) => (a && b && Number.isFinite(a.t) && Number.isFinite(b.t) ? Math.round((b.t - a.t) * 1000) / 1000 : null);

function roles(input) {
  const map = new Map();
  for (const [side, unit] of [['O', input?.offense], ['D', input?.defense]])
    for (const [slot, id] of Object.entries(unit?.lineup ?? {})) map.set(id, `${side}.${slot}`);
  return map;
}

// Concept execution as defined by the 2026-12-12 mobile release evaluation.
function conceptExecuted(concept, ev) {
  const has = (t) => ev.some((e) => e.type === t);
  if (!concept) return null;
  if (concept === 'jet_sweep') return has('jet_motion_snap') && ev.some((e) => e.type === 'handoff' && /WR3$/.test(e.to ?? ''));
  if (concept === 'pitch') return has('pitch_release');
  if (['inside_zone', 'power_o'].includes(concept)) return ev.some((e) => e.type === 'handoff' && /RB$/.test(e.to ?? ''));
  if (concept === 'rpo') return has('rpo_read') && (has('handoff') || has('throw') || has('sack'));
  if (concept === 'play_action') return has('play_action_fake');
  if (concept === 'rb_screen') return has('screen_release') && (has('throw') || has('sack'));
  return has('throw') || has('sack') || has('throw_away');
}

function scrimmage(rec, input, meta) {
  const ev = rec.events ?? [], r = rec.result ?? {}, role = roles(input);
  const offense = input?.offense?.team, O = new Set(Object.values(input?.offense?.lineup ?? {}));
  const snap = first(ev, 'snap'), recv = first(ev, 'snap_receive'), give = first(ev, 'handoff'), pitch = first(ev, 'pitch_release');
  const pitchGot = first(ev, 'pitch_acquisition'), throwE = first(ev, 'throw'), sack = first(ev, 'sack'), away = first(ev, 'throw_away');
  const open = first(ev, 'runner_state', (e) => e.state === 'open_field');
  const firstAttempt = first(ev, 'tackle_attempt'), firstContact = first(ev, 'tackle_contact') ?? firstAttempt;
  const catches = ev.filter((e) => e.type === 'catch' && O.has(e.player_id));
  const contests = ev.filter((e) => e.type === 'catch_contest' && O.has(e.player_id));
  const failedContests = contests.filter((c) => !catches.some((k) => k.player_id === c.player_id && k.t === c.t));
  const ints = ev.filter((e) => e.type === 'interception');
  const retained = offense ? r.possession_team === offense : null;
  const yards = Number.isFinite(r.yards_gained) ? r.yards_gained : null;
  const penalty = ev.some((e) => /penalty|interference|^flag$/.test(e.type));
  const passPlay = !!(throwE || sack || away);
  const carrier = give?.to ?? pitchGot?.player_id ?? null;
  const metrics = {
    orbit_episodes: rec.pursuit?.orbit_episodes ?? null, eligible_reach_ticks: rec.pursuit?.eligible_reach_ticks ?? null,
    yards, touchdown: r.is_touchdown === true, offense_td: r.is_touchdown === true && retained === true, defense_td: r.is_touchdown === true && retained === false,
    turnover: retained === false, result_event: r.event ?? null, end_t: first(ev, 'whistle')?.t ?? null,
    exchange_s: dt(snap, recv), handoff_s: dt(snap, give), pitch_release_s: dt(snap, pitch), pitch_acquired: pitch ? !!pitchGot : null,
    carrier_role: carrier ? role.get(carrier) ?? null : null, open_field_s: dt(snap, open), first_contact_s: dt(snap, firstContact),
    tackle_contacts: count(ev, 'tackle_contact'), first_contact_role: firstContact ? role.get(firstContact.defender_id) ?? null : null,
    tackle_attempts: count(ev, 'tackle_attempt'), broken_tackles: count(ev, 'broken_tackle'), tackles: count(ev, 'tackle'), assists: count(ev, 'assist'),
    fumbles: count(ev, 'fumble'), fumbles_lost: ev.some((e) => e.type === 'fumble' && O.has(e.fumbler_id)) && retained === false ? 1 : 0,
    blocks_engaged: count(ev, 'block_engage'), sheds: count(ev, 'shed'), combination_blocks: count(ev, 'combination_block'), climbs: count(ev, 'combination_climb'),
    qb_reads: count(ev, 'qb_read'), time_to_throw_s: dt(snap, throwE), throw_speed_mps: throwE?.release_speed_mps ?? throwE?.speed_mps ?? null,
    target_role: throwE ? role.get(throwE.target_id) ?? null : null, throw_away: !!away, sack: !!sack, time_to_sack_s: dt(snap, sack),
    scramble: ev.some((e) => e.type === 'scramble_crossed_los' || (e.type === 'quarterback_state' && e.state === 'carry' && e.reason === 'crossed_line')),
    catch_opportunities: contests.length, catches: catches.length, failed_contests: failedContests.length, receiver_role: catches[0] ? role.get(catches[0].player_id) ?? null : null,
    incomplete: count(ev, 'incomplete'), interceptions: ints.length, deflections: count(ev, 'pass_deflected') + count(ev, 'pass_body_tip'),
    interceptor_role: ints[0] ? role.get(ints[0].player_id) ?? null : null, pass_interference: count(ev, 'pass_interference'),
    penalty_flag: penalty, first_down_gain: retained && !metrics_td(r) && !penalty && yards !== null && yards >= (input?.situation?.yards_to_go ?? 10),
    explosive: yards !== null && retained !== false && (passPlay ? yards >= 20 : yards >= 10), stuff: !passPlay && yards !== null && yards <= 0,
    decisions: count(ev, 'decision'),
  };
  const conditions = {
    concept_executed: conceptExecuted(meta?.concept ?? input?.concept ?? input?.offense?.call?.concept, ev),
    handoff: !!give, pitch_released: !!pitch, pitch_recognized: !!pitchGot, open_field: !!open, contact: !!firstContact, broken_tackle: metrics.broken_tackles > 0,
    throw: !!throwE, catch_opportunity: contests.length > 0, catch: catches.length > 0, failed_contest: failedContests.length > 0, interception: ints.length > 0,
    sack: !!sack, throw_away: !!away, scramble: metrics.scramble, fumble: metrics.fumbles > 0, touchdown: metrics.touchdown, turnover: metrics.turnover,
    completion_then_turnover: catches.length > 0 && retained === false,
  };
  return { metrics, conditions };
}
const metrics_td = (r) => r.is_touchdown === true;

function special(rec, input) {
  const ev = rec.events ?? [], r = rec.result ?? {};
  const kick = first(ev, 'kick') ?? first(ev, 'field_goal_kick'), fg = first(ev, 'field_goal_kick');
  const out = r.result ?? null;
  const metrics = {
    kind: input?.kind ?? null, result: out, return_yards: Number.isFinite(r.return_yards) ? r.return_yards : null, scoring: r.scoring ?? null,
    fg_distance: fg?.distance_yards ?? null, fg_made: input?.kind === 'field_goal' ? (out === 'good' || out === 'made' || r.scoring === 'field_goal') : null,
    fg_missed: count(ev, 'field_goal_missed') > 0, blocked: count(ev, 'kick_blocked') > 0 || out === 'blocked', muffs: count(ev, 'muff'), fair_catch: count(ev, 'fair_catch') > 0,
    touchback: count(ev, 'touchback') > 0 || out === 'touchback', kick_out_of_bounds: count(ev, 'kick_out_of_bounds') > 0, tackles: count(ev, 'return_tackle') + count(ev, 'tackle'),
    sheds: count(ev, 'shed'), return_blocks: count(ev, 'return_block_engage'), recoveries: count(ev, 'kick_recovery'), touchdown: count(ev, 'touchdown') > 0, safety: count(ev, 'safety') > 0,
    end_t: first(ev, 'whistle')?.t ?? null, launch_speed_mps: kick?.speed_mps ?? kick?.launch_speed_mps ?? null,
  };
  const conditions = { return: out === 'return', touchback: metrics.touchback, fair_catch: metrics.fair_catch, muff: metrics.muffs > 0, blocked: metrics.blocked,
    fg_made: metrics.fg_made === true, fg_missed: metrics.fg_missed, kick_recovery: metrics.recoveries > 0, touchdown: metrics.touchdown };
  return { metrics, conditions };
}

export function derive(rec, input, meta = rec.meta) {
  const ev = rec.events ?? [];
  const assertions = {};
  if (rec.status === 'unsupported') return { metrics: {}, conditions: {}, assertions };
  assertions.completed = rec.status === 'complete';
  assertions.no_simulation_failure = !ev.some((e) => e.type === 'simulation_failure');
  if (rec.reconciliation) assertions.reconciled = rec.reconciliation.ok === true;
  if (rec.outcome_inputs !== null && rec.outcome_inputs !== undefined) assertions.outcome_inputs_empty = rec.outcome_inputs === 0;
  if (rec.adapter === 'autonomous' || rec.adapter === 'special' || rec.adapter === 'saturday') {
    const types = ev.map((e) => e.type);
    assertions.single_final_whistle = types.filter((t) => t === 'whistle').length === 1 && types.at(-1) === 'whistle';
  }
  if (rec.adapter === 'autonomous') {
    const types = ev.map((e) => e.type);
    assertions.snap_before_receive = types.includes('snap') && types.includes('snap_receive') && types.indexOf('snap_receive') > types.indexOf('snap');
    assertions.finite_gain = Number.isFinite(rec.result?.yards_gained);
  }
  if (rec.adapter === 'film') assertions.film_room_unchanged_is_expected = true;
  let body = { metrics: {}, conditions: {} };
  if (rec.adapter === 'autonomous' || rec.adapter === 'saturday') body = scrimmage(rec, input, meta);
  else if (rec.adapter === 'special') body = special(rec, input);
  else if (rec.adapter === 'playable_game') {
    const plays = ev.filter((e) => e.type === 'game_play');
    body = { metrics: { plays: plays.length, score: rec.result?.score ?? null, final: rec.result?.final ?? null, failures: plays.filter((p) => p.failure).length,
      executors: [...new Set(plays.map((p) => p.executor))].join('+') }, conditions: { final_reached: rec.result?.final === true } };
    assertions.final_reached = rec.result?.final === true; assertions.no_play_failure = !plays.some((p) => p.failure);
  }
  return { ...body, assertions };
}
