// Versioned input contract for Stage One autonomous execution.
//
// The validator is deliberately strict: an autonomous play is defined only by
// the pre-snap call, the 22 declared players and their physical profiles. Any
// field that carries a realized outcome (yards gained, intended end spot,
// credited tackler, completion flag) is rejected rather than ignored, so a
// caller cannot smuggle a predetermined result into the engine.
import { LEGAL_PLACEMENT_VERSION } from './placement-policy.js';
import { validateAssignments } from './assignments.js';
import {personnelPosition,OFFENSE_FORMATIONS,LAB_DEFENSIVE_FRONTS,defensivePersonnelPosition} from './formation-alignment.js';
export const PLAY_SCHEMA = 'gridiron.autonomous-play.v1';
export const RESULT_SCHEMA = 'gridiron.autonomous-result.v1';

// Field names that describe an outcome rather than a pre-snap fact.
export const PROHIBITED_FIELDS = [
  'gain', 'yards_gained', 'yards', 'endX', 'endY', 'end_x', 'end_y', 'endx', 'endy',
  'tackler', 'tacklers', 'sackers', 'sacker', 'complete', 'completion', 'touchdown',
  'interceptor', 'interception', 'outcome', 'outcome_anchor', 'expected_gain',
  'target_spot', 'final_spot', 'final_ball_spot', 'result', 'score', 'scoring',
  'tracking', 'tracking_frames', 'future_frames', 'future_tracking', 'post_snap_trajectory',
  'historical_record', 'history',
];

export const OFFENSE_ROLES = ['QB', 'RB', 'LT', 'LG', 'C', 'RG', 'RT', 'TE', 'WR1', 'WR2', 'WR3'];
export const DEFENSE_ROLES = ['LEDGE', 'LDT', 'RDT', 'REDGE', 'MLB', 'WLB', 'NB', 'LCB', 'RCB', 'SS', 'FS'];

// Contract front -> the front key the physics roster knows how to align.
export const FRONT_MAP = {
  nickel_over: 'nickel_over',
  nickel_under: 'nickel_under',
  nickel: 'nickel',
  over: 'over',
  under: 'under',
  even: 'even',
  odd: 'odd',
  bear: 'bear',
  ...Object.fromEntries(Object.keys(LAB_DEFENSIVE_FRONTS).map(k=>[k,k])),
};

export const RUN_CONCEPTS = new Set(['inside_zone', 'power_o', 'jet_sweep', 'pitch', 'outside_zone', 'duo', 'counter', 'trap', 'iso']);
// Every run concept except the original inside zone is an assigned research
// diagram: it needs explicit assignments and an under-center exchange.
const ASSIGNED_RUN_CONCEPTS = ['power_o', 'jet_sweep', 'pitch', 'outside_zone', 'duo', 'counter', 'trap', 'iso'];
export const PASS_CONCEPTS = new Set(['slant_flat', 'assigned']);
export const COVERAGES = new Set(['cover_1', 'cover_3']);
export const SNAP_TYPES = new Set(['under_center', 'shotgun']);

const RATING_NAMES = new Set([
  'SPD', 'ACC', 'AGI', 'STR', 'AWR', 'RBK', 'IBL', 'PBK', 'BSH', 'PMV', 'FMV',
  'TAK', 'BTK', 'ELU', 'BCV', 'TRK', 'PUR', 'CAR', 'PRC', 'CTH', 'CIT', 'THA', 'THP',
]);

/** Throw if any key anywhere in the payload names a realized outcome. */
export function assertNoOutcomeFields(value, path = '') {
  if (value == null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => assertNoOutcomeFields(item, `${path}[${i}]`));
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    const normalized = key.toLowerCase();
    if (PROHIBITED_FIELDS.includes(normalized) || PROHIBITED_FIELDS.includes(key)) {
      throw new TypeError(`prohibited outcome field at ${path ? `${path}.` : ''}${key}: autonomous plays accept pre-snap inputs only`);
    }
    assertNoOutcomeFields(child, path ? `${path}.${key}` : key);
  }
}

const finite = (x) => typeof x === 'number' && Number.isFinite(x);
const requireObject = (value, label) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object`);
  return value;
};
const requireRange = (value, lo, hi, label) => {
  if (!finite(value) || value < lo || value > hi) throw new RangeError(`${label} must be a finite number from ${lo} to ${hi}`);
  return value;
};

/**
 * Validate a gridiron.autonomous-play.v1 payload.
 * Returns a normalized call description; throws on anything unsupported.
 */
export function validatePlayInput(input) {
  requireObject(input, 'play input');
  assertNoOutcomeFields(input);
  if (input.schema_version !== PLAY_SCHEMA) {
    throw new TypeError(`schema_version must be ${PLAY_SCHEMA}`);
  }
  if (input.mode !== 'autonomous_from_snap') {
    throw new TypeError('mode must be autonomous_from_snap');
  }
  if (typeof input.play_id !== 'string' || !input.play_id.trim()) throw new TypeError('play_id must be a non-empty string');
  if (!(typeof input.seed === 'string' && input.seed.trim()) && !Number.isInteger(input.seed)) {
    throw new TypeError('seed must be a non-empty string or an integer');
  }

  const situation = requireObject(input.situation, 'situation');
  const quarter = requireRange(situation.quarter, 1, 5, 'situation.quarter');
  const periodType = situation.period_type ?? (quarter <= 4 ? 'regulation' : null);
  if (!['regulation', 'overtime'].includes(periodType)
      || (quarter <= 4 && periodType !== 'regulation')
      || (quarter === 5 && periodType !== 'overtime')) {
    throw new RangeError('situation.period_type must explicitly match regulation quarter 1-4 or overtime quarter 5');
  }
  const clock = requireRange(situation.clock_seconds, 0, 3600, 'situation.clock_seconds');
  const down = requireRange(situation.down, 1, 4, 'situation.down');
  // The optional version is descriptive metadata, never an execution switch.
  const placement = situation.legal_placement_version;
  if (placement !== undefined && placement !== LEGAL_PLACEMENT_VERSION) {
    throw new RangeError('unsupported legal placement version');
  }
  const toGo = requireRange(situation.yards_to_go, 0, 100, 'situation.yards_to_go');
  // Autonomous-play v1 uses absolute field x for this historical field name.
  const yardline = requireRange(situation.yardline_100, 0, 100, 'situation.yardline_100');
  {
    const relative = situation.offense_direction === 1 ? 100-yardline : yardline;
    if (!(yardline > 0 && yardline < 100 && toGo > 0 && toGo <= relative)) {
      throw new RangeError('exact legal snap/line-to-gain outside the playable field (yardline_100, yards_to_go)');
    }
  }
  if (situation.offense_direction !== 1 && situation.offense_direction !== -1) {
    throw new RangeError('situation.offense_direction must be 1 or -1');
  }
  const lateral = requireRange(situation.ball_lateral_yards, 1, 52.33, 'situation.ball_lateral_yards');

  const offense = requireObject(input.offense, 'offense');
  const defense = requireObject(input.defense, 'defense');
  if (typeof offense.team !== 'string' || !offense.team.trim()) throw new TypeError('offense.team must be a team abbreviation');
  if (typeof defense.team !== 'string' || !defense.team.trim()) throw new TypeError('defense.team must be a team abbreviation');
  if (offense.team === defense.team) throw new TypeError('offense and defense must be different teams');
  if (!OFFENSE_FORMATIONS.includes(offense.formation))
    throw new RangeError('unsupported offensive formation/personnel package: '+OFFENSE_FORMATIONS.join(', '));

  const call = requireObject(offense.call, 'offense.call');
  if(input.research_playbook_version!=null&&input.research_playbook_version!=='playbook-lab-v1')throw new RangeError('unknown research playbook version');
  if (offense.assignments != null || defense.assignments != null || call.assignments != null || defense.call?.assignments != null) {
    throw new RangeError('custom assignments must be provided at the top level');
  }
  if (call.family !== 'run' && call.family !== 'pass') throw new RangeError('offense.call.family must be run or pass');
  if (!RUN_CONCEPTS.has(call.concept) && !PASS_CONCEPTS.has(call.concept)) {
    throw new RangeError(`unsupported offensive concept: ${call.concept}`);
  }
  if (call.family === 'run' && !RUN_CONCEPTS.has(call.concept)) {
    throw new RangeError(`${call.concept} is a passing concept; set family to pass`);
  }
  if (call.family === 'pass' && !PASS_CONCEPTS.has(call.concept)) {
    throw new RangeError(`${call.concept} is a running concept; set family to run`);
  }
  if (call.direction !== 'left' && call.direction !== 'right') throw new RangeError('offense.call.direction must be left or right');
  if (call.cadence !== undefined && !['silent','verbal'].includes(call.cadence))
    throw new RangeError('unsupported snap cadence');
  if (!SNAP_TYPES.has(call.snap_type)) throw new RangeError(`unsupported snap type: ${call.snap_type}`);
  if (call.family === 'pass' && call.snap_type !== 'shotgun') throw new RangeError('quick passing is implemented from the shotgun only');
  if (offense.formation !== 'singleback_11' && (!input.assignments || call.concept==='jet_sweep' || input.assignments.offense?.QB?.rpo_read))
    throw new RangeError('this concept has no authored alternate-package execution');
  if (input.assignments?.offense?.QB?.rpo_read && input.player_evaluation_mode!=='shared_snapshot')
    throw new RangeError('RPO requires shared-snapshot execution');
  if (call.concept === 'assigned' && input.assignments == null) {
    throw new RangeError('assigned concept requires top-level assignments');
  }
  if (input.assignments && call.family === 'pass' && call.concept !== 'assigned') {
    throw new RangeError('custom passing assignments require the assigned concept');
  }
  if (ASSIGNED_RUN_CONCEPTS.includes(call.concept) && !input.assignments) throw new RangeError('research run concept requires explicit assignments');
  if (input.assignments) validateAssignments(input.assignments, { executable: true, family: call.family, concept: call.concept,front:defense.call?.front,direction:call.direction });
  const tasks=Object.values(input.assignments?.offense??{});
  const defenseTasks=Object.values(input.assignments?.defense??{});
  const requiresExpandedPlay=Object.hasOwn(LAB_DEFENSIVE_FRONTS,defense.call?.front)||offense.formation!=='singleback_11'||ASSIGNED_RUN_CONCEPTS.includes(call.concept)
    ||tasks.some(t=>t.rpo_read||t.play_action||t.screen_release||t.rpo_track!=null||t.combination_with!=null||['pull_block','mesh_runner'].includes(t.kind)||
      ['rb_screen','hitch','corner','drag_low','drag_high','stick'].includes(t.route))
    ||defenseTasks.some(t=>t.pre_snap)||defenseTasks.filter(t=>t.kind==='rush').length>4;
  // Infer expanded execution from the actual play and fully specified pre-snap
  // inputs. The old marker is a compatibility spelling, not an admission gate.
  // Keep incomplete legacy profiles on their original path.
  const expandedPlay = requiresExpandedPlay || input.research_playbook_version === 'playbook-lab-v1'
    || (input.assignments != null && input.player_evaluation_mode === 'shared_snapshot'
        && Object.entries(offense.lineup ?? {}).length === 11
        && Object.entries(offense.lineup ?? {}).every(([slot,id]) =>
          input.player_profiles?.[id]?.personnel_position === personnelPosition(offense.formation,slot)));

  if (ASSIGNED_RUN_CONCEPTS.includes(call.concept) && call.snap_type !== 'under_center') throw new RangeError('research run concept uses under-center snap');
  if (input.behavior_mode != null && (call.concept !== 'assigned' || !['retro', 'detailed'].includes(input.behavior_mode))) {
    throw new RangeError('behavior_mode is supported for assigned calls: retro or detailed');
  }
  if (input.player_evaluation_mode != null && (!input.assignments || (call.family === 'pass' && call.concept !== 'assigned')
      || !['legacy_sequential', 'shared_snapshot'].includes(input.player_evaluation_mode))) {
    throw new RangeError('player_evaluation_mode is supported for assigned plays: legacy_sequential or shared_snapshot');
  }
  if (input.output_mode != null && !['full', 'result_only'].includes(input.output_mode)) throw new RangeError('unsupported output_mode');

  const dcall = requireObject(defense.call, 'defense.call');
  if(call.family==='run'&&input.assignments&&Object.values(input.assignments.defense).some(t=>t.pre_snap)){
    const shell=Object.values(input.assignments.defense).map(t=>t.pre_snap).filter(Boolean);
    if(!shell.some(t=>t.kind=== (dcall.coverage==='cover_1'?'man':'zone'))||
      (dcall.coverage==='cover_3'&&shell.some(t=>t.kind==='man')))
      throw new RangeError('run shell contradicts declared coverage');
  }
  if (!Object.hasOwn(FRONT_MAP, dcall.front)) throw new RangeError(`unsupported defensive front: ${dcall.front}`);
  if (!COVERAGES.has(dcall.coverage)) throw new RangeError(`unsupported coverage: ${dcall.coverage}`);
  if (dcall.run_fit != null && !['spill_force', 'box', 'cutback'].includes(dcall.run_fit)) {
    throw new RangeError(`unsupported run fit: ${dcall.run_fit}`);
  }

  const lineups = validateLineups(offense.lineup, defense.lineup, dcall);
  if(expandedPlay){
    if(!['nickel_over','nickel',...Object.keys(LAB_DEFENSIVE_FRONTS)].includes(dcall.front))throw new RangeError('lab front must have actual physical alignment; unimplemented front cannot be relabeled');
    if(input.player_evaluation_mode!=='shared_snapshot')throw new RangeError('playbook lab requires shared-snapshot execution');
    if(call.family==='run'&&call.snap_type!=='under_center')throw new RangeError('lab run snap must be under_center');
    if(dcall.run_fit!=null&&dcall.run_fit!=='spill_force')throw new RangeError('lab run fit variation not implemented');
    for(const [slot,id] of Object.entries(lineups.offense))if(input.player_profiles?.[id]?.personnel_position!==personnelPosition(offense.formation,slot))
      throw new TypeError('declared player position incompatible with formation slot: '+slot);
    if(Object.hasOwn(LAB_DEFENSIVE_FRONTS,dcall.front)){
      for(const [slot,id] of Object.entries(lineups.defense))if(input.player_profiles?.[id]?.personnel_position!==defensivePersonnelPosition(dcall.front,slot))
        throw new TypeError('declared defensive position incompatible with front slot: '+slot);
    }
  }
  const profiles = validateProfiles(input.player_profiles, lineups);
  for (const [id, profile] of profiles) {
    if ('THA' in profile.ratings && (call.concept !== 'assigned' || id !== lineups.offense.QB)) {
      throw new TypeError('THA is supported only for the assigned quarterback');
    }
    if ('THP' in profile.ratings && (call.concept !== 'assigned' || id !== lineups.offense.QB)) {
      throw new TypeError('THP is supported only for the assigned quarterback');
    }
    if (call.concept === 'assigned') {
      for (const name of ['IBL', 'BCV', 'TRK', 'CIT']) {
        if (name in profile.ratings) throw new TypeError(`${name} is not used by assigned passing execution`);
      }
    }
  }

  return {
    play_id: input.play_id,
    seed: String(input.seed),
    // Internal compatibility with existing alignment and executor code.
    ...(expandedPlay?{research_playbook_version:'playbook-lab-v1'}:{}),
    situation: {
      quarter, period_type: periodType, clock_seconds: clock, down, yards_to_go: toGo,
      legal_placement_version: LEGAL_PLACEMENT_VERSION,
      yardline_100: yardline, offense_direction: situation.offense_direction,
      ball_lateral_yards: lateral,
    },
    offense: {
      team: offense.team, formation: offense.formation,
      ...(call.cadence ? {cadence:call.cadence} : {}),
      family: call.family, concept: call.concept, direction: call.direction, snap_type: call.snap_type,
      lineup: lineups.offense,
    },
    defense: {
      team: defense.team, front: dcall.front, frontKey: FRONT_MAP[dcall.front],
      coverage: dcall.coverage, run_fit: dcall.run_fit ?? 'spill_force',
      lineup: lineups.defense,
    },
    profiles,
    assignments: input.assignments ?? null,
    behavior_mode: input.behavior_mode ?? (input.assignments ? 'retro' : null),
    ...(input.player_evaluation_mode != null ? { player_evaluation_mode: input.player_evaluation_mode } : {}),
    output_mode: input.output_mode ?? 'full',
  };
}

function validateLineups(offenseLineup, defenseLineup, dcall) {
  const off = requireObject(offenseLineup, 'offense.lineup');
  const def = requireObject(defenseLineup, 'defense.lineup');
  const offKeys = Object.keys(off);
  const defKeys = Object.keys(def);
  if (offKeys.length !== 11) throw new RangeError(`offense lineup must contain exactly 11 players, received ${offKeys.length}`);
  if (defKeys.length !== 11) throw new RangeError(`defense lineup must contain exactly 11 players, received ${defKeys.length}`);
  const extraOff = offKeys.filter((k) => !OFFENSE_ROLES.includes(k));
  const extraDef = defKeys.filter((k) => !DEFENSE_ROLES.includes(k));
  if (extraOff.length) throw new RangeError(`unsupported offensive lineup slots: ${extraOff.join(', ')}`);
  if (extraDef.length) throw new RangeError(`unsupported defensive lineup slots: ${extraDef.join(', ')}`);
  for (const role of OFFENSE_ROLES) {
    if (typeof off[role] !== 'string' || !off[role].trim()) throw new TypeError(`offense.lineup.${role} must be a player id`);
  }
  for (const role of DEFENSE_ROLES) {
    if (typeof def[role] !== 'string' || !def[role].trim()) throw new TypeError(`defense.lineup.${role} must be a player id`);
  }
  if (dcall.front === 'nickel_over' || dcall.front === 'nickel_under' || dcall.front === 'nickel') {
    // nickel personnel carries a slot defender; the edge rushers replace SAM
  }
  const ids = [...Object.values(off), ...Object.values(def)];
  if (new Set(ids).size !== ids.length) throw new TypeError('each of the 22 player ids must be unique');
  return { offense: { ...off }, defense: { ...def } };
}

function validateProfiles(profiles, lineups) {
  const p = requireObject(profiles, 'player_profiles');
  const ids = [...Object.values(lineups.offense), ...Object.values(lineups.defense)];
  const normalized = new Map();
  for (const id of ids) {
    const profile = p[id];
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
      throw new TypeError(`player_profiles.${id} is required for every declared player`);
    }
    const ratings = profile.ratings ?? {};
    if (typeof ratings !== 'object' || Array.isArray(ratings)) throw new TypeError(`player_profiles.${id}.ratings must be an object`);
    for (const [name, value] of Object.entries(ratings)) {
      if (!RATING_NAMES.has(name)) throw new TypeError(`unsupported rating ${name} for ${id}`);
      if (!finite(value) || value < 1 || value > 99) throw new RangeError(`${id}.${name} must be from 1 to 99`);
    }
    const physics = profile.physics ?? {};
    if (typeof physics !== 'object' || Array.isArray(physics)) throw new TypeError(`player_profiles.${id}.physics must be an object`);
    for (const [name, value] of Object.entries(physics)) {
      if (name !== 'mass') {
        throw new TypeError(`unsupported physical parameter ${name} for ${id}`);
      }
      if (!finite(value) || value <= 0) throw new RangeError(`${id}.${name} must be a positive finite number`);
    }
    if (physics.mass != null && (physics.mass < 50 || physics.mass > 200)) throw new RangeError(`${id}.mass must be from 50 to 200 kg`);
    if (physics.vmax != null && (physics.vmax < 3 || physics.vmax > 13)) throw new RangeError(`${id}.vmax must be from 3 to 13 m/s`);
    normalized.set(id, { ratings: { ...ratings }, physics: { ...physics } });
  }
  return normalized;
}
