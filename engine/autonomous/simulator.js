// Stage One entry point: one validated pre-snap call in, one inspectable
// result record out. Nothing in this path can read a realized outcome; the
// historical director (engine/play.js) is never imported here.
import { roleKeysForFront, simulateInsideZone } from '../autonomous-run.js';
import { simulatePassPlay, startLivePass } from './passing.js';
import { validatePlayInput } from './schema.js';
import {exampleRunAssignments,withRunCoverage} from './example-assignments.js';
import { toResultRecord, reconcileResult } from './results.js';
import {LAB_DEFENSIVE_FRONTS,defensivePhysicalSlot} from './formation-alignment.js';

// Contract defensive slots -> the shared roster's alignment slots.
const DEFENSE_SLOT_TO_ROSTER = { LEDGE: 'LDE', REDGE: 'RDE', MLB: 'MIKE', WLB: 'WILL' };
const OFFENSE_SLOTS = ['QB', 'RB', 'LT', 'LG', 'C', 'RG', 'RT', 'TE', 'WR1', 'WR2', 'WR3'];
const DEFENSE_SLOTS = ['LEDGE', 'LDT', 'RDT', 'REDGE', 'MLB', 'WLB', 'NB', 'LCB', 'RCB', 'SS', 'FS'];
// The shared roster aligns nickel personnel for both nickel over and under.
const RUSH_FRONT = { nickel_over: 'nickel', nickel_under: 'nickel', nickel: 'nickel', over: 'over', under: 'under', even: 'even', odd: 'odd', bear: 'bear',
  ...Object.fromEntries(Object.entries(LAB_DEFENSIVE_FRONTS).map(([k,v])=>[k,v.roster])) };

function defenseSlotToRoster(slot, front) {
  if(Object.hasOwn(LAB_DEFENSIVE_FRONTS,front))return defensivePhysicalSlot(front,slot);
  if (['even', 'over', 'under'].includes(front) && slot === 'NB') return 'SAM';
  return DEFENSE_SLOT_TO_ROSTER[slot] ?? slot;
}

function translateRunAssignments(assignments, front) {
  if (!assignments) return null;
  const defense = {};
  for (const [slot, task] of Object.entries(assignments.defense)) {
    const role = defenseSlotToRoster(slot, front);
    defense[`D.${role}`] = { ...task };
  }
  const offense = Object.fromEntries(Object.entries(assignments.offense).map(([slot, task]) => [
    `O.${slot}`,
    task.target_slot ? { ...task, target_slot: `D.${defenseSlotToRoster(task.target_slot, front)}` } : { ...task },
  ]));
  return { ...offense, ...defense };
}

function translation(map, toRoster, front) {
  if (!toRoster) return map;
  const out = {};
  for (const [key, value] of Object.entries(map)) {
    const [team, slot] = key.split('.');
    out[`${team}.${team === 'D' ? defenseSlotToRoster(slot, front) : slot}`] = value;
  }
  return out;
}

/**
 * Build the physics-facing scenario from a validated contract input.
 *
 * Per-player inputs are collected under the contract's slot names and then
 * translated to whatever the chosen front actually aligns, so a front without
 * a nickel back cannot receive a nickel-back profile.
 */
export function scenarioFromCall(call) {
  const ratingOverrides = {};
  const massOverrides = {};
  const playerIds = {};
  for (const [team, slots, lineup] of [
    ['O', OFFENSE_SLOTS, call.offense.lineup],
    ['D', DEFENSE_SLOTS, call.defense.lineup],
  ]) {
    for (const slot of slots) {
      const id = lineup[slot];
      const key = `${team}.${slot}`;
      playerIds[key] = id;
      const profile = call.profiles.get(id);
      if (profile && Object.keys(profile.ratings).length) ratingOverrides[key] = profile.ratings;
      if (profile?.physics?.mass != null) massOverrides[key] = profile.physics.mass;
    }
  }
  const rosterFront = RUSH_FRONT[call.defense.front];
  if (call.offense.family === 'run' && ['odd', 'bear'].includes(rosterFront)&&!Object.hasOwn(LAB_DEFENSIVE_FRONTS,call.defense.front)) {
    throw new RangeError(`run assignment role map is unsupported for ${rosterFront} front`);
  }
  const allowed = roleKeysForFront(rosterFront);
  const keep = (map) => {
    if(call.research_playbook_version&&Object.keys(map).some(key=>!allowed.has(key)))
      throw new Error('lab physical role mapping would discard a player or profile');
    return Object.fromEntries(Object.entries(map).filter(([key]) => allowed.has(key)));
  };
  if(call.research_playbook_version&&new Set(Object.keys(translation(playerIds,true,call.defense.front))).size!==22)
    throw new Error('lab role mapping is not bijective');
  const common = {
    seed: call.seed,
    ...(call.research_playbook_version==='playbook-lab-v1'?{legalAlignment:true}:{}),
    ...(call.offense.formation!=='singleback_11'?{formation:call.offense.formation}:{}),
    // The autonomous wire carries absolute field x, not yards to the goal.
    // The LP bridge already converts its offense-relative game state.
    los: call.situation.yardline_100,
    ...(call.situation.legal_placement_version === 'exact-legal-placement-v1' ? { exactLegalPlacement: true } : {}),
    dir: call.situation.offense_direction,
    ballY: call.situation.ball_lateral_yards,
    ratingOverrides,
    massOverrides,
    playerIds,
    ...(call.output_mode === 'result_only' ? { resultOnly: true } : {}),
  };
  if (call.offense.family === 'run') {
    return {
      kind: 'run',
      config: {
        ...common,
        runSide: call.offense.direction,
        ...(call.offense.concept !== 'inside_zone' ? { runConcept: call.offense.concept } : {}),
        front: rosterFront,
        ratingOverrides: keep(translation(ratingOverrides, true, call.defense.front)),
        massOverrides: keep(translation(massOverrides, true, call.defense.front)),
        playerIds: keep(translation(playerIds, true, call.defense.front)),
        ...(call.assignments ? { assignments: translateRunAssignments(call.assignments, call.defense.front) } : {}),
        ...(call.player_evaluation_mode ? { playerEvaluationMode: call.player_evaluation_mode } : {}),
      },
    };
  }
  // The passing executor accepts contract slot names and translates them.
  return {
    kind: 'pass',
    config: {
      ...common,
      direction: call.offense.direction,
      concept: call.offense.concept,
      front: call.defense.front,
      coverage: call.defense.coverage,
      ...(call.assignments ? { assignments: call.assignments } : {}),
      ...(call.behavior_mode ? { behaviorMode: call.behavior_mode } : {}),
      ...(call.player_evaluation_mode ? { playerEvaluationMode: call.player_evaluation_mode } : {}),
      offenseTeam: call.offense.team,
      defenseTeam: call.defense.team,
    },
  };
}

/**
 * Run one autonomous snap.
 * @param {object} input gridiron.autonomous-play.v1 payload
 * @returns gridiron.autonomous-result.v1 record
 */
export function simulateSplitScrimmage(input) {
  return executeSplit(validatePlayInput(input));
}

function executeSplit(call, inspect = null) {
  const scenario = scenarioFromCall(call);
  const run = scenario.kind === 'run' ? simulateInsideZone(scenario.config) : simulatePassPlay(scenario.config);
  const record = toResultRecord(call, run);
  reconcileAndFailClosed(record, call);
  if (inspect) inspect(run, scenario);
  return record;
}


/** Research-only alternate executor. Same validated pre-snap call, one World,
 * one controller scheduler and one adjudication loop for all three concepts.
 * The default research entry point selects this kernel for admitted calls.
 */
export function simulateUnifiedScrimmage(input) {
  return executeUnified(validatePlayInput(input),true);
}

// Historical v0 comparison only. Never selected by ordinary routing.
export function simulateFrozenUnifiedScrimmage(input){
  return executeUnified(validatePlayInput(input),false);
}

// Explicit research arm; never selected by ordinary play routing.
export function simulatePhysicalActionScrimmage(input){
  const call=validatePlayInput(input),reason=unifiedResearchAdmission(call);
  if(reason!==null)throw new RangeError('physical action research admission: '+reason);
  return executeUnified(call,true,true);
}

function executeUnified(call,localPossessionDispatch=true,qbPhysicalAction=false,inspect=null) {
  const config=unifiedConfig(call,localPossessionDispatch,qbPhysicalAction);
  const execution=simulatePassPlay(config);
  const record=unifiedRecord(call,execution,localPossessionDispatch,qbPhysicalAction);
  if(inspect)inspect(execution,{kind:'pass',config});
  return record;
}

function unifiedConfig(call,localPossessionDispatch=true,qbPhysicalAction=false) {
  if(call.research_playbook_version!=='playbook-lab-v1'||!call.assignments||
      (call.offense.family==='run'&&call.offense.concept!=='inside_zone')||
      (call.offense.family==='pass'&&call.offense.concept!=='assigned'))
    throw new RangeError('unified experiment accepts assigned inside zone or assigned quick pass/RPO only');
  // Reuse the contract-slot scenario conversion, never dispatch to run loop.
  const scenario=scenarioFromCall({...call,offense:{...call.offense,family:'pass',concept:'assigned'}});
  return {...scenario.config,unifiedScrimmage:true,snapType:call.offense.snap_type,localPossessionDispatch,qbPhysicalAction};
}

function unifiedRecord(call,execution,localPossessionDispatch=true,qbPhysicalAction=false) {
  const record=toResultRecord(call,execution);
  record.diagnostics.scrimmage_kernel=localPossessionDispatch?'unified-local-possession-v1':'unified-scrimmage-v0';
  if(localPossessionDispatch)record.diagnostics.qb_release_mode=qbPhysicalAction?'physical_action_experimental':'timed_control';
  reconcileAndFailClosed(record, call);
  return record;
}

export function startUnifiedSnap(input, control = null) {
  const call=validatePlayInput(input), reason=unifiedResearchAdmission(call);
  if(reason!==null)throw new RangeError('unified live admission: '+reason);
  const config=unifiedConfig(call);
  const play=startLivePass(config,control);
  let record;
  return {...play, config, get time() { return play.time; },
    record() { const execution=play.result(); if (!execution) return; return record ??= unifiedRecord(call,execution); }};
}

export function reconcileAndFailClosed(record, call = null) {
  record.diagnostics.reconciliation = reconcileResult(record, call);
  if (record.status === 'complete' && !record.diagnostics.reconciliation.ok) {
    record.status = 'failed';
    record.result = null;
    record.failure = { reason: 'reconciliation', problems: record.diagnostics.reconciliation.problems };
  }
  return record;
}

// Pass route/block combinations are capabilities of the validated executor,
// not named play diagrams. Keep admission closed for mechanisms the unified
// kernel still rejects (screens and combination blocks).
function unifiedPassAssignmentsSupported(assignments) {
  return Object.values(assignments.offense).every(task =>
    ['route','block','quarterback'].includes(task.kind) &&
    task.screen_release == null && task.combination_with == null);
}

const stableAssignment=value=>Array.isArray(value)?value.map(stableAssignment):
  value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stableAssignment(value[k])])):value;
const equalAssignment=(a,b)=>JSON.stringify(stableAssignment(a))===JSON.stringify(stableAssignment(b));

export function unifiedResearchAdmission(call) {
  if(call.research_playbook_version!=='playbook-lab-v1')return 'legacy_nonresearch_contract';
  if(!call.assignments||call.offense.formation!=='singleback_11'||
      !['nickel_over','nickel'].includes(call.defense.front)||
      call.player_evaluation_mode!=='shared_snapshot'||
      call.situation.legal_placement_version!=='exact-legal-placement-v1'||
      call.behavior_mode!=='retro')return 'outside_tested_formation_front_or_execution_mode';
  const {family,concept,direction,snap_type}=call.offense;
  if(family==='run'&&concept==='inside_zone'&&snap_type==='under_center'){
    for(const shell of ['man','zone','man_blitz','zone_blitz']){
      if(call.defense.coverage!==(shell.startsWith('man')?'cover_1':'cover_3'))continue;
      if(equalAssignment(call.assignments,withRunCoverage(exampleRunAssignments(direction),shell,direction)))return null;
    }
  }
  if(family==='pass'&&concept==='assigned'&&snap_type==='shotgun'&&
      ['cover_1','cover_3'].includes(call.defense.coverage)&&
      unifiedPassAssignmentsSupported(call.assignments))return null;
  return 'outside_tested_mechanics_or_play_context';
}

/** Unified is the research default for its validated scope. Explicitly label
 * out-of-scope research compatibility, and NEVER retry a failed unified play
 * on the split executor. Ordinary production-v1 calls are unchanged.
 */
export function simulateAutonomousPlay(input, {inspect=null}={}) {
  const call=validatePlayInput(input);
  const reason=unifiedResearchAdmission(call);
  if(reason===null)return executeUnified(call,true,false,inspect);
  if(call.assignments?.offense.QB.play_action)throw new RangeError('play-action requires admitted unified research');
  const result=executeSplit(call,inspect);
  if(call.research_playbook_version){
    result.diagnostics.scrimmage_kernel='split-compatibility';
    result.diagnostics.scrimmage_admission_reason=reason;
  }
  return result;
}

// Explicit alias for the default admitted unified implementation.
export function simulateLocalPossessionScrimmage(input){
 const call=validatePlayInput(input),reason=unifiedResearchAdmission(call);
 if(reason!==null)throw new RangeError('local possession research admission: '+reason);
 return executeUnified(call,true);
}
