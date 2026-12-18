// Adapter from an executed play to the Stage One result contract.
//
// The adapter only reads what the simulation produced: the recorded frames,
// the event log and the terminal football situation. It never consults a
// historical record and never adjusts a spot toward an intended gain.
import { FIELD_W_YD, BALL_R } from '../constants.js';
import { RESULT_SCHEMA } from './schema.js';

const TURNOVER_EVENTS = new Set(['interception', 'fumble']);

/** Map an executed play onto gridiron.autonomous-result.v1. */
export function toResultRecord(call, run) {
  const completed = !!run.resolved && !!run.terminal;
  const reason = run.terminal?.reason ?? null;
  const spot = run.terminal?.spot ?? null;
  const possessionTeam = run.possession_team === 'D' ? call.defense.team : call.offense.team;
  const mapFumble = fact => fact ? {
    ...fact,
    recovery_side: fact.recovery_team,
    recovery_team: fact.recovery_team === 'D' ? call.defense.team :
      fact.recovery_team === 'O' ? call.offense.team : null,
  } : null;
  const fumble = mapFumble(run.fumble);
  const turnover = TURNOVER_EVENTS.has(reason) || (run.possession_team === 'D' && call.offense.family === 'pass')
    || fumble?.recovery_side === 'D' || (run.backward_pass?.recovery?.team==='D' && run.possession_team==='D') || reason==='touchback'&&!!run.backward_pass;
  const result = completed ? {
    event: reason,
    possession_team: possessionTeam,
    carrier_id: run.carrier_id ?? null,
    yards_gained: round(run.terminal.yards_gained),
    is_touchdown: reason === 'touchdown',
    turnover,
    fumble,
    ...(run.loose_ball_ruling ? {loose_ball_ruling:run.loose_ball_ruling} : {}),
    ...(run.backward_pass ? {backward_pass:{...run.backward_pass,
      statistical_fumble:mapFumble(run.backward_pass.statistical_fumble)}} : {}),
    ...(call.assignments?.offense.QB.rpo_read ? {actual_family:run.events.some(e=>e.type==='handoff'&&e.kind==='rpo_give')?'run':'pass'} : {}),
    final_ball_spot: { x_yards: spot.x, y_yards: spot.y },
    elapsed_seconds: round(run.terminal.time),
  } : null;

  const tacklers = [];
  if (reason === 'tackle' || reason === 'sack') {
    const id = run.tackle_id;
    if (id) tacklers.push(id);
  }
  for (const extra of run.events) {
    if ((reason==='tackle'||reason==='sack') && extra.type === 'assist' && extra.defender_id && !tacklers.includes(extra.defender_id)) tacklers.push(extra.defender_id);
  }

  return {
    schema_version: RESULT_SCHEMA,
    mode: 'autonomous_from_snap',
    play_id: call.play_id,
    seed: call.seed,
    status: completed ? 'complete' : 'failed',
    failure: completed ? null : (run.failure ?? { reason: 'unresolved' }),
    call: {
      offense: call.offense.team,
      defense: call.defense.team,
      family: call.offense.family,
      ...(call.offense.formation!=='singleback_11'?{formation:call.offense.formation}:{}),
      concept: call.offense.concept,
      direction: call.offense.direction,
      snap_type: call.offense.snap_type,
      front: call.defense.front,
      coverage: call.defense.coverage,
      ...(call.assignments ? { assignments: call.assignments } : {}),
    },
    situation: call.situation,
    result,
    participants: {
      tacklers,
      blockers: (run.blockers ?? []).map((b) => b.player_id),
      carrier_id: run.carrier_id ?? null,
      // A strip sack keeps its sacker when the fumble changes the final reason.
      sackers: run.sack_id ? [run.sack_id] : [],
      interceptor: run.interception_id ?? null,
    },
    events: run.events,
    trajectory: {
      roster: run.roster,
      frames: run.frames,
      stride: run.stride,
      t0: run.t0,
      hz: run.hz,
    },
    diagnostics: {
      ...((run.failure_state ?? run.diagnostics?.failure_state)
        ? { failure_state: run.failure_state ?? run.diagnostics.failure_state } : {}),
      ...(call.assignments ? { behavior_mode: call.behavior_mode } : {}),
      ...(call.player_evaluation_mode ? { player_evaluation_mode: call.player_evaluation_mode } : {}),
      ...(run.diagnostics?.cadence ? { cadence: run.diagnostics.cadence } : {}),
      ...(call.assignments ? {
        assignments_executed: new Set(run.events.filter((event) => event.type === 'assignment_executed')
          .map((event) => event.player_id)).size,
        expected_assignments: 22,
      } : {}),
      agent_decisions: run.events.filter((e) => e.type === 'decision').map((e) => ({
        t: e.t, player_id: e.player_id, role: e.role, assignment: e.assignment, decision: e.decision,
      })),
      physical_warnings: run.frames === null ? null : physicalWarnings(run),
      ball_spots: ballSpots(run),
      result_provenance: 'generated_from_agent_actions_and_physics',
      outcome_inputs: [],
      valid_full_game: false,
    },
  };
}

/** Anything that would make the recorded play physically implausible. */
function physicalWarnings(run) {
  const warnings = [];
  for (const player of run.roster) {
    const path = run.trajectories?.[player.id];
    if (!path?.length) { warnings.push({ player_id: player.id, kind: 'missing_trajectory' }); continue; }
    for (let i = 0; i < path.length; i++) {
      const row = path[i];
      for (const key of ['x', 'y', 'speed']) {
        if (!Number.isFinite(row[key])) warnings.push({ player_id: player.id, kind: 'non_finite', field: key, index: i });
      }
      if (i > 0) {
        const jump = Math.hypot(row.x - path[i - 1].x, row.y - path[i - 1].y);
        if (jump > 1.2) warnings.push({ player_id: player.id, kind: 'discontinuity', yards: round(jump), t: round(row.t) });
      }
    }
  }
  for (const frame of run.frames) {
    for (let i = 0; i < frame.length; i++) {
      if (!Number.isFinite(frame[i])) { warnings.push({ kind: 'non_finite_frame', index: i }); break; }
    }
  }
  return warnings;
}

function ballSpots(run) {
  return run.events
    .filter((e) => e.type === 'whistle' || e.type === 'touchdown' || e.type === 'catch' || e.type === 'interception')
    .map((e) => ({ t: round(e.t), type: e.type, spot: e.ball_spot ?? e.spot ?? e.at ?? null }));
}

/** Reconcile a result record against its own frames and events. */
export function reconcileResult(record, call = null) {
  const problems = [];
  const { result, events, trajectory } = record;
  if (record.status !== 'complete') return { ok: false, problems: ['play did not complete'],
    failure_record_consistent: events.at(-1)?.type === 'simulation_failure', scope: 'failed_record_only' };
  if (!result) problems.push('complete record without a result');
  const physicalSnap=events.find(e=>e.type==='snap'&&e.reception_model==='swept_chest_v1');
  if(physicalSnap){
    const receives=events.filter(e=>e.type==='snap_receive');
    const receipt=receives[0];
    if(receives.length!==1||receipt?.quarterback_id!==physicalSnap.to||
      receipt?.reception_model!=='swept_chest_v1'||!Number.isFinite(receipt.contact_distance_m)||
      receipt.contact_distance_m<0||receipt.contact_distance_m>BALL_R+1e-8||
      receipt.contact_radius_m!==BALL_R||!Number.isFinite(receipt.contact_fraction)||
      receipt.contact_fraction<0||receipt.contact_fraction>1||
      !Number.isFinite(receipt.contact_time)||receipt.contact_time<physicalSnap.t-1e-8||
      receipt.contact_time>receipt.t+1e-8||events.indexOf(receipt)<=events.indexOf(physicalSnap))
      problems.push('physical snap missing valid swept reception evidence');
  }
  const whistles = events.filter((e) => e.type === 'whistle');
  if (whistles.length !== 1) problems.push(`expected one whistle, found ${whistles.length}`);
  if (events.at(-1)?.type !== 'whistle') problems.push('event log does not end at the whistle');
  if (result && whistles[0] && whistles[0].reason !== result.event) problems.push('whistle reason disagrees with the result event');
  if (result && (result.final_ball_spot.y_yards < 0 || result.final_ball_spot.y_yards > FIELD_W_YD)) {
    problems.push('final spot is outside the field of play');
  }
  if(result&&(!Number.isFinite(result.final_ball_spot?.x_yards)||result.final_ball_spot.x_yards < -10||result.final_ball_spot.x_yards > 110))problems.push('final spot is outside the modeled field/end zones');
  if(result&&(!Number.isFinite(result.final_ball_spot?.y_yards)||!Number.isFinite(result.elapsed_seconds)||result.elapsed_seconds<0))problems.push('invalid final spot or elapsed time');
  if(result&&![record.call.offense,record.call.defense].includes(result.possession_team))problems.push('unknown possession team');
  const frames = trajectory.frames?.length ?? null;
  if (frames === 0) problems.push('no recorded frames');
  const last = trajectory.roster.map((p) => ({ id: p.id }));
  if (last.length !== 22) problems.push(`expected 22 recorded players, found ${last.length}`);
  if(new Set(last.map(p=>p.id)).size!==last.length)problems.push('duplicate roster identities');
  if(call){
    const expected = new Map([...Object.values(call.offense.lineup).map(id=>[id,'O']),
      ...Object.values(call.defense.lineup).map(id=>[id,'D'])]);
    if(trajectory.roster.some(p=>expected.get(p.id)!==p.team) || trajectory.roster.length!==expected.size)
      problems.push('recorded roster disagrees with declared player identities or teams');
  }
  if(result?.carrier_id&&!last.some(p=>p.id===result.carrier_id))problems.push('unknown carrier identity');
  for (const frame of trajectory.frames ?? []) {
    if (frame.length !== trajectory.stride) { problems.push(`frame stride ${frame.length} != ${trajectory.stride}`); break; }
  }
  if (result && frames !== null) {
    const lastT = (frames - 1) / trajectory.hz + trajectory.t0;
    if (Math.abs(lastT - result.elapsed_seconds) > 0.5) problems.push('play duration disagrees with the recorded frames');
  }
  if(events.some((e,i)=>!Number.isFinite(e.t)||(i>0&&e.t+1e-8<events[i-1].t)))
    problems.push('event clock is not monotonic');
  if(result&&whistles[0]&&result.event!=='incomplete'){
    const point=whistles[0].ball_spot;
    if(!point||Math.abs(point.x-result.final_ball_spot.x_yards)>.002||Math.abs(point.y-result.final_ball_spot.y_yards)>.002)
      problems.push('whistle spot disagrees with result spot');
  }
  if(result&&result.is_touchdown!==(result.event==='touchdown'))problems.push('touchdown flag disagrees with terminal');
  if(result?.is_touchdown&&!events.some(e=>e.type==='touchdown'))problems.push('touchdown result without scoring event');
  const acquired=events.filter(e=>['catch','interception','fumble_recovery','pitch_acquisition','backward_pass_recovery'].includes(e.type)).at(-1);
  if(result&&acquired&&!result.loose_ball_ruling&&result.carrier_id!==(acquired.recoverer_id??acquired.player_id))
    problems.push('last possession acquisition disagrees with result carrier');
  if(result?.carrier_id){
    const actor=trajectory.roster.find(p=>p.id===result.carrier_id);
    const expected=actor?.team==='D'?record.call.defense:actor?.team==='O'?record.call.offense:null;
    if(expected&&expected!==result.possession_team)problems.push('carrier team disagrees with possession');
  }
  const tackles = events.filter((e) => e.type === 'tackle');
  if (result?.event === 'tackle' && tackles.length === 0) problems.push('tackle result without a tackle event');
  if (result?.event === 'tackle' && tackles.length && !(result.carrier_id && tackles[0].on === result.carrier_id)) {
    problems.push('tackle event carrier disagrees with the result carrier');
  }
  if(result?.backward_pass){
    const b=result.backward_pass,release=events.filter(e=>e.type==='pitch_release');
    if(release.length!==1 || (release[0].aim.x-release[0].release.x)*record.situation.offense_direction>=0)
      problems.push('backward pass release is missing or not backward');
    if(b.recovery && b.boundary)problems.push('backward pass recovery and boundary both resolved');
    if(!b.recovery&&!b.boundary)problems.push('backward pass unresolved');
    if(b.recovery&&!events.some(e=>['pitch_acquisition','backward_pass_recovery'].includes(e.type)&&
       (e.player_id??e.recoverer_id)===b.recovery.player_id))problems.push('backward pass recovery lacks acquisition evidence');
    const stats=b.statistical_fumble;
    const reports=events.filter(e=>e.type==='fumble'&&e.ball_status==='backward_pass');
    const recoveries=events.filter(e=>e.type==='fumble_recovery'&&e.ball_status==='backward_pass');
    const ground=events.find(e=>e.type==='pitch_ground_contact');
    const shouldReport=!!ground||events.some(e=>e.type==='pitch_loose_ball')||b.recovery?.team==='D';
    if(!ground&&events.some(e=>e.type==='pitch_loose_ball'))
      problems.push('backward pass ground contact evidence missing');
    if(record.participants?.interceptor!=null)problems.push('backward pass incorrectly credited as an interception');
    if(shouldReport!==!!stats||reports.length!==Number(shouldReport))
      problems.push('backward pass statistical fumble missing or duplicated');
    if(stats){
      const report=reports[0], recovery=recoveries[0];
      if(stats.fumbler_id!==b.passer_id||stats.forced_by_id!==null||
        stats.ball_status!=='backward_pass'||stats.statistical_only!==true||
        report?.fumbler_id!==stats.fumbler_id||report?.forced_by_id!==null||
        report?.statistical_only!==true||report?.t!==stats.time||
        stats.trigger!==(ground?'ground_contact':'opponent_acquisition')||
        report?.trigger!==stats.trigger||(ground&&report?.t!==ground.t))
        problems.push('backward pass statistical fumble attribution inconsistent');
      const recovered=!!b.recovery;
      if(recoveries.length!==Number(recovered)||stats.recoverer_id!==(b.recovery?.player_id??null)||
        stats.recovery_side!==(b.recovery?.team??null)||
        stats.recovery_team!==(b.recovery?.team==='D'?record.call.defense:b.recovery?.team==='O'?record.call.offense:null)||
        stats.lost!==(recovered?b.recovery.team==='D':b.boundary?.reason==='touchback')||
        (recovered&&(recovery?.recoverer_id!==stats.recoverer_id||recovery?.team!==stats.recovery_side||
          recovery?.fumbler_id!==stats.fumbler_id||recovery?.t<stats.time)))
        problems.push('backward pass statistical recovery inconsistent');
      if(!result.fumble||(!events.some(e=>e.type==='fumble'&&!e.statistical_only)&&
        JSON.stringify(result.fumble)!==JSON.stringify(stats)))
        problems.push('backward pass fumble missing from result');
    }else if(recoveries.length||result.fumble?.statistical_only)problems.push('successful backward pass incorrectly scored as a fumble');
    if(b.boundary&&(!events.some(e=>e.type==='backward_pass_boundary_ruling')||result.event!==b.boundary.reason))
      problems.push('backward pass boundary ruling inconsistent');
  }
  if(result?.loose_ball_ruling){
    const fact=result.loose_ball_ruling;
    const releases=events.filter(e=>e.type==='fumble'&&!e.statistical_only);
    const rulings=events.filter(e=>e.type==='loose_ball_boundary_ruling');
    if(result.event!=='fumble_out_of_bounds'||result.carrier_id!==null||(result.fumble&&!result.fumble.statistical_only)||
       releases.length!==1||rulings.length!==1||events.some(e=>e.type==='fumble_recovery'&&!e.statistical_only)||
       releases[0].fumbler_id!==fact.fumbler_id||rulings[0].kind!==fact.kind)
      problems.push('loose fumble boundary evidence inconsistent');
  }
  if (result?.fumble && !result.fumble.statistical_only) {
    const forced = events.find((e) => e.type === 'fumble' && !e.statistical_only);
    const recovered = events.find((e) => e.type === 'fumble_recovery' && !e.statistical_only);
    if (!forced || !recovered) problems.push('fumble result lacks live fumble and recovery events');
    if (forced && recovered && recovered.t < forced.t) problems.push('fumble recovery precedes the fumble');
    if (result.fumble.recovery_team !== result.possession_team) problems.push('fumble recovery team disagrees with possession');
    if (result.turnover !== (result.fumble.recovery_side !== 'O')) problems.push('fumble turnover flag disagrees with recovery team');
  }
  // Never more than one holder in any frame.
  for (const frame of trajectory.frames ?? []) {
    let holders = 0;
    for (let i = 0; i < trajectory.roster.length; i++) if (frame[i * 6 + 5] === 1) holders++;
    if (holders > 1) { problems.push('more than one player holds the ball in a frame'); break; }
  }
  return { ok: problems.length === 0, problems, scope: frames===null?'events_only_no_frame_checks':'events_and_frames',
    complete: true, valid_full_game: false };
}

function round(x) {
  return x == null ? null : Math.round(x * 1000) / 1000;
}
