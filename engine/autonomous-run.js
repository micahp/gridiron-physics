// Prospective, snap-to-whistle inside-zone execution. This module deliberately
// does not import the historical play director or Week 7 outcome sampler.
// Controllers read only the current World state plus declared pre-snap setup.
import { DT, FIELD_W_YD, REC_HZ, YD } from './constants.js';
import { rng } from './rng.js';
import { AERO, solveLaunch } from './ball.js';
import { Player, POSE, World, syncHeldBall } from './world.js';
import { recordPitchStatFumble, recordPitchStatRecovery, pitchStatFumble } from './autonomous/backward-pass-reporting.js';
import { serializeReturnGeometry } from './autonomous/field-geometry.js';
import { heldBallBoundaryRuling, establishedOffenseDeadBallRuling, looseFumbleBoundaryRuling, backwardPassBoundaryRuling,
  advanceMomentum, establishPossession, adjudicateOwnEndZone } from './autonomous/carrier-rulings.js';
import { makeLiveProgressTracker } from './autonomous/live-progress.js';
import {legalLineOffsets,verifySnapAlignment,personnelPosition,alternatePackageOffset,OFFENSE_FORMATIONS} from './autonomous/formation-alignment.js';
import {canCombineBlock,combinationClimb,transferHeldBall,runPursuitTarget,frontFitPursues,carriedBallObservation,snapChestAnchor,snapStepBefore,resolvePhysicalSnap,createCenterExchange,beginCenterExchange,advanceCenterExchange,recordReturnBlock,recordReturnBlockRelease,tackleContactKinematics} from './autonomous/scrimmage-mechanics.js';
import { nextRecoveryAttempt, sweptBodyBallContact, ballCatchGeometry, receiverAcquisitionChance } from './autonomous/contact-attempts.js';
import { RoleMemory, leadEstimate, pursuitLead, beginPursuitApproach, refreshPursuitApproach, scanForObservation, turnHeadingToward } from './autonomous/perception.js';
import { createRunnerPolicy, RUN_GAP_LATERAL, auditGap } from './autonomous/runner-policy.js';
import { engagementHazardUniform, hazardDeadline, ratedDecisionInterval, strategicDecisionDue, cadenceRecord } from './autonomous/retro-cadence.js';

// A moving carrier remains live until a football terminal event. This ceiling
// is an emergency guard; the shorter no-progress watchdog below identifies a
// stalled play without cutting off a long but active run or return.
const HARD_MAX_SECONDS = 36;
const NO_PROGRESS_SECONDS = 3.5;
const ARM_TACKLE_REACH = 0.12;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (x, y) => {
  const n = Math.hypot(x, y);
  return n > 1e-9 ? { x: x / n, y: y / n } : { x: 0, y: 0 };
};
const ALLOWED = new Set([
  'seed', 'los', 'dir', 'ballY', 'runSide', 'front', 'ratingOverrides', 'runConcept', 'formation', 'legalAlignment',
  'playerIds', 'initialPositions', 'preSnapVelocity', 'massOverrides', 'resultOnly', 'assignments', 'playerEvaluationMode',
]);
// Run concepts the split executor runs, with the words used in decisions.
const RUN_CONCEPT_LABELS = { inside_zone: 'inside-zone', power_o: 'power', jet_sweep: 'jet sweep', pitch: 'pitch',
  outside_zone: 'outside-zone', duo: 'duo', counter: 'counter', trap: 'trap', iso: 'iso' };
const GAP_SCHEME = new Set(['counter', 'trap', 'iso']);
export { RUN_GAP_LATERAL };
const RATING_NAMES = new Set([
  'SPD', 'ACC', 'AGI', 'STR', 'AWR', 'RBK', 'IBL', 'PBK', 'BSH', 'PMV', 'THA', 'THP',
  'FMV', 'TAK', 'BTK', 'ELU', 'BCV', 'TRK', 'PUR', 'CAR', 'PRC', 'CTH', 'CIT',
]);

const OFFENSE = [
  ['QB', 'QB'], ['RB', 'RB'], ['LT', 'OL'], ['LG', 'OL'], ['C', 'OL'],
  ['RG', 'OL'], ['RT', 'OL'], ['TE', 'TE'], ['WR1', 'WR'], ['WR2', 'WR'],
  ['WR3', 'WR'],
];

const DEFENSE = {
  even: [
    ['LDE', 'DL'], ['LDT', 'DL'], ['RDT', 'DL'], ['RDE', 'DL'],
    ['WILL', 'LB'], ['MIKE', 'LB'], ['SAM', 'LB'],
    ['LCB', 'DB'], ['RCB', 'DB'], ['SS', 'DB'], ['FS', 'DB'],
  ],
  over: [
    ['LDE', 'DL'], ['LDT', 'DL'], ['RDT', 'DL'], ['RDE', 'DL'],
    ['WILL', 'LB'], ['MIKE', 'LB'], ['SAM', 'LB'],
    ['LCB', 'DB'], ['RCB', 'DB'], ['SS', 'DB'], ['FS', 'DB'],
  ],
  under: [
    ['LDE', 'DL'], ['LDT', 'DL'], ['RDT', 'DL'], ['RDE', 'DL'],
    ['WILL', 'LB'], ['MIKE', 'LB'], ['SAM', 'LB'],
    ['LCB', 'DB'], ['RCB', 'DB'], ['SS', 'DB'], ['FS', 'DB'],
  ],
  nickel: [
    ['LDE', 'DL'], ['LDT', 'DL'], ['RDT', 'DL'], ['RDE', 'DL'],
    ['WILL', 'LB'], ['MIKE', 'LB'],
    ['LCB', 'DB'], ['RCB', 'DB'], ['NB', 'DB'], ['SS', 'DB'], ['FS', 'DB'],
  ],
  dime: [
    ['LDE','DL'],['LDT','DL'],['RDT','DL'],['RDE','DL'],
    ['MIKE','LB'],['LCB','DB'],['RCB','DB'],['NB','DB'],['DIME','DB'],['SS','DB'],['FS','DB'],
  ],
  odd: [
    ['LDE', 'DL'], ['NT', 'DL'], ['RDE', 'DL'],
    ['LOLB', 'LB'], ['ROLB', 'LB'], ['WILL', 'LB'], ['MIKE', 'LB'],
    ['LCB', 'DB'], ['RCB', 'DB'], ['SS', 'DB'], ['FS', 'DB'],
  ],
  bear: [
    ['LDE', 'DL'], ['LDT', 'DL'], ['NT', 'DL'], ['RDT', 'DL'], ['RDE', 'DL'],
    ['WILL', 'LB'], ['MIKE', 'LB'],
    ['LCB', 'DB'], ['RCB', 'DB'], ['SS', 'DB'], ['FS', 'DB'],
  ],
};

const ARCH = {
  QB:  { mass: 101, height: 1.88, radius: 0.315, vmax: 8.55, f0: 1040, drive: 690, alat: 7.25, reach: 3.18 },
  RB:  { mass: 96, height: 1.80, radius: 0.306, vmax: 9.30, f0: 1080, drive: 670, alat: 8.65, reach: 3.14 },
  OL:  { mass: 137, height: 1.96, radius: 0.350, vmax: 7.55, f0: 1210, drive: 1010, alat: 5.95, reach: 3.27 },
  FB:  { mass: 112, height: 1.85, radius: .326, vmax: 8.25, f0: 1140, drive: 840, alat: 7.1, reach: 3.18 },
  TE:  { mass: 112, height: 1.93, radius: 0.326, vmax: 8.72, f0: 1190, drive: 850, alat: 7.15, reach: 3.22 },
  WR:  { mass: 91, height: 1.84, radius: 0.302, vmax: 9.48, f0: 1040, drive: 630, alat: 8.35, reach: 3.13 },
  DL:  { mass: 131, height: 1.91, radius: 0.346, vmax: 8.06, f0: 1250, drive: 1040, alat: 6.05, reach: 3.25 },
  LB:  { mass: 109, height: 1.87, radius: 0.322, vmax: 9.02, f0: 1160, drive: 790, alat: 7.45, reach: 3.20 },
  DB:  { mass: 91, height: 1.83, radius: 0.303, vmax: 9.55, f0: 1030, drive: 640, alat: 8.30, reach: 3.12 },
};

const BASE_RATINGS = {
  QB: { SPD: 68, ACC: 68, AGI: 70, STR: 58, AWR: 72, RBK: 42, TAK: 42, BTK: 58, ELU: 64 },
  RB: { SPD: 83, ACC: 82, AGI: 84, STR: 66, AWR: 68, BCV: 78, CAR: 78, RBK: 50, BTK: 72, ELU: 79, TRK: 66 },
  OL: { SPD: 55, ACC: 58, AGI: 58, STR: 79, AWR: 68, RBK: 76, IBL: 77, TAK: 42, BTK: 42, ELU: 42 },
  FB: { SPD: 72, ACC: 72, AGI: 70, STR: 76, AWR: 68, RBK: 76, IBL: 75, TAK: 52, BTK: 68, CAR: 75, ELU: 62 },
  TE: { SPD: 72, ACC: 72, AGI: 70, STR: 69, AWR: 66, RBK: 73, IBL: 72, TAK: 48, BTK: 61, ELU: 59 },
  WR: { SPD: 82, ACC: 82, AGI: 84, STR: 53, AWR: 63, RBK: 52, IBL: 50, TAK: 45, BTK: 50, ELU: 65 },
  DL: { SPD: 70, ACC: 68, AGI: 65, STR: 80, AWR: 68, BSH: 75, PMV: 72, FMV: 72, TAK: 74, RBK: 42, BTK: 42, ELU: 42 },
  LB: { SPD: 76, ACC: 76, AGI: 76, STR: 67, AWR: 72, BSH: 68, TAK: 73, PUR: 74, RBK: 42, BTK: 42, ELU: 42 },
  DB: { SPD: 84, ACC: 82, AGI: 84, STR: 55, AWR: 67, BSH: 58, TAK: 66, PUR: 73, RBK: 42, BTK: 42, ELU: 42 },
};

function roleKey(team, role) { return `${team}.${role}`; }
function blockSkill(rating) { return 0.75 + (0.5 * ((rating ?? 60) - 50)) / 50; }

function validateConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('scenario must be an object');
  for (const key of Object.keys(input)) {
    if (!ALLOWED.has(key)) throw new TypeError(`unsupported scenario input: ${key}; autonomous plays accept no realized outcome fields`);
  }
  const cfg = {
    seed: input.seed ?? 'inside-zone-demo-1',
    los: input.los ?? 35,
    dir: input.dir ?? 1,
    ballY: input.ballY ?? FIELD_W_YD / 2,
    runSide: input.runSide ?? 'left',
    runConcept: input.runConcept ?? 'inside_zone',
    formation: input.formation ?? 'singleback_11',
    legalAlignment: input.legalAlignment ?? false,
    front: input.front ?? 'even',
    ratingOverrides: input.ratingOverrides ?? {},
    playerIds: input.playerIds ?? {},
    initialPositions: input.initialPositions ?? {},
    preSnapVelocity: input.preSnapVelocity ?? {},
    massOverrides: input.massOverrides ?? {},
    resultOnly: input.resultOnly ?? false,
    assignments: input.assignments ?? null,
    playerEvaluationMode: input.playerEvaluationMode ?? 'legacy_sequential',
  };
  if (!['legacy_sequential', 'shared_snapshot'].includes(cfg.playerEvaluationMode)) throw new RangeError('unsupported player evaluation mode');
  if (typeof cfg.resultOnly !== 'boolean') throw new TypeError('resultOnly must be boolean');
  if (!Number.isFinite(cfg.los) || cfg.los <= 0 || cfg.los >= 100) throw new RangeError('los must be inside the playable field');
  if (cfg.dir !== 1 && cfg.dir !== -1) throw new RangeError('dir must be 1 or -1');
  if (!Number.isFinite(cfg.ballY) || cfg.ballY < 1 || cfg.ballY > FIELD_W_YD - 1) throw new RangeError('ballY must be inside the field');
  if (!OFFENSE_FORMATIONS.includes(cfg.formation)) throw new RangeError('unsupported run formation');
  if (cfg.formation!=='singleback_11'&&cfg.runConcept==='jet_sweep') throw new RangeError('jet requires third WR');
  if (!RUN_CONCEPT_LABELS[cfg.runConcept]) throw new RangeError('unsupported run concept');
  if (cfg.runConcept !== 'inside_zone' && !cfg.assignments) throw new RangeError('research run requires assignments');
  if (!['left', 'right'].includes(cfg.runSide)) throw new RangeError('runSide must be left or right');
  if (!Object.hasOwn(DEFENSE, cfg.front)) throw new RangeError(`unsupported defensive front: ${cfg.front}`);
  if (typeof cfg.seed !== 'string' && !Number.isInteger(cfg.seed)) throw new TypeError('seed must be a string or integer');
  for (const [label, value] of [['ratingOverrides', cfg.ratingOverrides], ['playerIds', cfg.playerIds], ['initialPositions', cfg.initialPositions], ['preSnapVelocity', cfg.preSnapVelocity], ['massOverrides', cfg.massOverrides]]) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object keyed by role ID`);
  }
  const roles = allRoleKeys(cfg.front);
  for (const label of ['ratingOverrides', 'playerIds', 'initialPositions', 'preSnapVelocity', 'massOverrides']) {
    for (const key of Object.keys(cfg[label])) if (!roles.has(key)) throw new TypeError(`${label} contains unknown role ID ${key}`);
  }
  if (cfg.assignments != null) {
    if (!cfg.assignments || typeof cfg.assignments !== 'object' || Array.isArray(cfg.assignments)) throw new TypeError('assignments must be an object keyed by role ID');
    const assignmentRoles = new Set(Object.keys(cfg.assignments));
    for (const role of roles) if (!assignmentRoles.has(role)) throw new TypeError(`missing run assignment: ${role}`);
    for (const role of assignmentRoles) if (!roles.has(role)) throw new TypeError(`run assignment contains unknown role ID ${role}`);
  }
  for (const [key, patch] of Object.entries(cfg.ratingOverrides)) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new TypeError(`ratings for ${key} must be an object`);
    for (const [name, value] of Object.entries(patch)) {
      if (!RATING_NAMES.has(name)) throw new TypeError(`unsupported rating ${name} for ${key}`);
      if (!Number.isFinite(value) || value < 1 || value > 99) throw new RangeError(`${key}.${name} must be from 1 to 99`);
    }
  }
  for (const [key, id] of Object.entries(cfg.playerIds)) if (typeof id !== 'string' || !id.trim()) throw new TypeError(`playerIds.${key} must be a non-empty string`);
  const ids = Object.values(cfg.playerIds);
  if (new Set(ids).size !== ids.length) throw new TypeError('playerIds must be unique');
  for (const [key, p] of Object.entries(cfg.initialPositions)) {
    if (!p || typeof p !== 'object' || Array.isArray(p) || Object.keys(p).some((v) => !['x', 'y'].includes(v))) throw new TypeError(`initialPositions.${key} must contain only x and y`);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < -10 || p.x > 110 || p.y < -2 || p.y > FIELD_W_YD + 2) throw new RangeError(`initialPositions.${key} is outside the field`);
  }
  for (const [key, v] of Object.entries(cfg.preSnapVelocity)) {
    if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).some((name) => !['x', 'y'].includes(name))) throw new TypeError(`preSnapVelocity.${key} must contain only x and y`);
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || Math.hypot(v.x, v.y) > 12) throw new RangeError(`preSnapVelocity.${key} must be finite and no faster than 12 yd/s`);
  }
  for (const [key, mass] of Object.entries(cfg.massOverrides)) {
    if (!Number.isFinite(mass) || mass < 50 || mass > 200) throw new RangeError(`${key} mass must be between 50 and 200 kg`);
  }
  return cfg;
}

function allRoleKeys(front) {
  return new Set([
    ...OFFENSE.map(([role]) => roleKey('O', role)),
    ...DEFENSE[front].map(([role]) => roleKey('D', role)),
  ]);
}

/** Role keys a given front actually aligns, for callers mapping into it. */
export function roleKeysForFront(front) {
  if (!Object.hasOwn(DEFENSE, front)) throw new RangeError(`unsupported defensive front: ${front}`);
  return allRoleKeys(front);
}

function makeSpecs(cfg) {
  const side = cfg.runSide === 'left' ? 1 : -1;
  const specs = [];
  const add = (team, role, archetype, f, l, group) => specs.push({
    id: cfg.playerIds[roleKey(team, role)] || roleKey(team, role), team, role,
    roleKey: roleKey(team, role), archetype, group, f, l,
  });
  // Positive local lateral is the offense's left, matching play.js.
  const ol = { LT: 2.25, LG: 1.12, C: 0, RG: -1.12, RT: -2.25 };
  for (const [role, archetype] of OFFENSE) {
    let f = -0.28, l = ol[role] ?? 0;
    // Under center: the QB's hands are under the center's hips. -1.1 yd is
    // the off-line minimum the legal-formation checker accepts.
    if (role === 'QB') f = -1.1;
    if (role === 'RB') { f = -4.25; l = -side * 1.35; }
    if (role === 'TE') { f = -0.35; l = side * 4.1; }
    if (role === 'WR1') { f = -0.65; l = 16; }
    if (role === 'WR2') { f = -0.65; l = -16; }
    if (role === 'WR3') { f = -0.65; l = side * 22; }
    // Jet motion crosses 0.87 yd behind the QB, as it did before the QB moved
    // up under the center (QB -1.1 yd, motion and mesh -1.97 yd).
    if (cfg.runConcept === 'jet_sweep' && role === 'WR3') { f = -1.97; l = -side * 8; }
    if (cfg.runConcept === 'pitch' && role === 'RB') { f = -5.2; l = side * 2.6; }
    // Outside zone: the back sits deeper so he can gain width before the mesh.
    if (cfg.runConcept === 'outside_zone' && role === 'RB') f = -4.9;
    // Contract role is an alignment slot, not the player's position. The
    // explicitly declared extra TE/FB occupies the third skill slot.
    const actual=personnelPosition(cfg.formation,role);
    if(role==='WR3'&&actual==='TE'){f=-.35;l=-side*4.1;}
    if(role==='WR3'&&actual==='FB'){f=-3.1;l=side*1.5;}
    const alternate=alternatePackageOffset(cfg.formation,role,side,false);
    if(alternate){f=alternate.f;l=alternate.l;}
    add('O', role, actual, f, l, actual);
  }
  if(cfg.legalAlignment){
    const offsets=Object.fromEntries(specs.map(p=>[p.role,{f:p.f,l:p.l}]));
    const legal=legalLineOffsets(cfg.formation,offsets);
    for(const p of specs)Object.assign(p,legal[p.role]);
  }
  for (const [role, group] of DEFENSE[cfg.front]) {
    const pos = defensePosition(role, group, cfg.front, side);
    add('D', role, group, pos.f, pos.l, group);
  }
  return specs;
}

export function defensePosition(role, group, front, side) {
  if (group === 'DL') {
    if (front === 'odd') {
      return { f: role === 'NT' ? 0.48 : 0.38, l: role === 'NT' ? 0 : role === 'LDE' ? 1.65 : -1.65 };
    }
    if (front === 'bear') {
      const l = { LDE: 4.45, LDT: 2.15, NT: 0, RDT: -2.15, RDE: -4.45 }[role];
      return { f: role.endsWith('DE') ? 0.75 : 0.42, l };
    }
    let left = 1.2, right = -1.2;
    if (front === 'over') { left = side > 0 ? 0.6 : 1.75; right = side > 0 ? -1.75 : -0.6; }
    if (front === 'under') { left = side > 0 ? 1.75 : 0.6; right = side > 0 ? -0.6 : -1.75; }
    const l = { LDE: 4.55, LDT: left, RDT: right, RDE: -4.55 }[role];
    return { f: role.endsWith('DE') ? 0.72 : 0.40, l };
  }
  if (group === 'LB') {
    const slots = front === 'odd'
      ? { LOLB: [-4.1, 3.0], ROLB: [4.1, 3.0], WILL: [-1.35, 3.1], MIKE: [1.15, 3.0] }
      : front === 'bear'
        ? { WILL: [-2.2, 3.0], MIKE: [2.2, 3.0] }
        : front === 'dime'
          ? { MIKE:[0,3.4] }
          : front === 'nickel'
          ? { WILL: [-2.25, 3.0], MIKE: [1.75, 3.0] }
          : { WILL: [-2.4, 3.05], MIKE: [0, 3.05], SAM: [2.4, 3.05] };
    const [l, f] = slots[role];
    return { f, l };
  }
  if (role === 'LCB') return { f: 6.2, l: 15.6 };
  if (role === 'RCB') return { f: 6.2, l: -15.6 };
  if (role === 'NB') return { f: 4.8, l: 5.5 * side };
  if(role==='DIME')return {f:5.0,l:-5.5*side};
  if (role === 'SS') return { f: 8.7, l: 5.5 * side };
  return { f: 11.2, l: -2.5 * side };
}

function ratingProfile(spec, cfg) {
  const r = { ...BASE_RATINGS[spec.archetype], ...(cfg.ratingOverrides[spec.roleKey] || {}) };
  // Ratings shape capacity as bounded archetype adjustments. These values are
  // authored sandbox inputs, not claimed as measured forces or calibrated NFL physics.
  const base = ARCH[spec.archetype];
  const physics = {
    ...base,
    mass: cfg.massOverrides[spec.roleKey] ?? base.mass,
    vmax: base.vmax * (0.84 + 0.0032 * (r.SPD ?? 60)),
    f0: base.f0 * (0.80 + 0.0040 * (r.ACC ?? 60)),
    drive: base.drive * (0.78 + 0.0044 * (r.STR ?? 60)),
    alat: base.alat * (0.82 + 0.0036 * (r.AGI ?? 60)),
  };
  return { r, physics };
}

// Alignment facts shared with the experimental scrimmage kernel. No execution.
export function insideZoneInitialOffsets(options = {}) {
  const cfg = validateConfig({...options,legalAlignment:false});
  return Object.fromEntries(makeSpecs(cfg).map(p=>[p.roleKey,{f:p.f,l:p.l}]));
}

export function createInsideZoneRoster(options = {}) {
  const cfg = validateConfig(options);
  return makeSpecs(cfg).map((spec, index) => {
    const { r, physics } = ratingProfile(spec, cfg);
    return {
      id: spec.id, roleKey: spec.roleKey, team: spec.team, slot: spec.role,
      role: spec.archetype, group: spec.group,
      name: `${spec.team === 'O' ? 'Offense' : 'Defense'} ${spec.role}`,
      jersey: String((index * 7 + (spec.team === 'O' ? 10 : 20)) % 99 + 1),
      ratings: r, physics,
    };
  });
}

export function simulateInsideZone(options = {}) {
  const play = startInsideZone(options);
  while (play.step());
  return play.result();
}

// The run executor as a steppable play. step() runs one tick of the same
// loop body simulateInsideZone runs to the whistle; result() builds the same
// record. control (Playable only): { input(t) } returns the human carrier's
// stick { forward, left } in -1..1, or null to leave the running back to his
// own brain. It applies only while the running back carries the ball after
// the handoff. With no input the play is identical to the batch run.
export function startInsideZone(options = {}, control = null) {
  const cfg = validateConfig(options);
  const rand = rng(cfg.seed);
  const rosterInfo = createInsideZoneRoster(cfg);
  const W = new World(rand);
  const assignedInterval = p => ratedDecisionInterval(p, p.team === 'D');
  const roleMemory=new RoleMemory(W,{maxDistance:55*YD});
  const sharedSnapshot = cfg.playerEvaluationMode === 'shared_snapshot';
  const originalEvent = W.event.bind(W);
  const callbackEvents = [];
  const pendingEngagements = [];
  const pendingComboReleases=new Map();
  const pendingSheds = new Map();
  const shedDeadlines = new WeakMap();
  const shedOrdinals = new Map();
  function shedUniform(engagement) {
    const pairKey = [engagement.a.id, engagement.b.id].sort().join('|');
    const ordinal = shedOrdinals.get(pairKey) ?? 0;
    shedOrdinals.set(pairKey, ordinal + 1);
    return engagementHazardUniform(cfg.seed, pairKey, ordinal);
  }
  let collectingBrains = false;
  let tickRunnerLane = null;
  W.event = (type, data = {}) => {
    if (sharedSnapshot && collectingBrains) callbackEvents.push({ type, data });
    else originalEvent(type, data);
  };
  const dir = cfg.dir;
  const side = cfg.runSide === 'left' ? 1 : -1;
  const at = (f, l) => ({ x: (cfg.los + dir * f) * YD, y: (cfg.ballY + dir * l) * YD });
  const fOf = (p) => (p.p.x / YD - cfg.los) * dir;
  const lOf = (p) => (p.p.y / YD - cfg.ballY) * dir;
  const d2 = (a, b) => dist(a.p, b.p);
  const byRole = new Map();
  const offense = [], defense = [];
  const roster = [];
  const specsByRole = new Map(makeSpecs(cfg).map((spec) => [spec.roleKey, spec]));
  for (const info of rosterInfo) {
    const p = W.add(new Player(info, info.team, info.slot));
    p.roleKey = info.roleKey;
    const spec = specsByRole.get(info.roleKey);
    const pos = cfg.initialPositions[info.roleKey] || { x: cfg.los + dir * spec.f, y: cfg.ballY + dir * spec.l };
    p.p = { x: pos.x * YD, y: pos.y * YD };
    const vel = cfg.preSnapVelocity[info.roleKey] || { x: 0, y: 0 };
    p.v = { x: vel.x * YD, y: vel.y * YD };
    p.h = info.team === 'O' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI : 0);
    const blockRating = info.team === 'O' ? (p.R.RBK ?? p.R.IBL) : (p.R.BSH ?? Math.max(p.R.PMV ?? 50, p.R.FMV ?? 50));
    p.engageMul = blockSkill(blockRating) * (0.8 + 0.2 * (p.R.STR ?? 60) / 80);
    p.pose = ['LT', 'LG', 'C', 'RG', 'RT', 'LDE', 'LDT', 'RDT', 'RDE', 'NT'].includes(info.slot) ? POSE.STANCE : POSE.RUN;
    p.ai.assignment = 'align';
    p.ai.decision = 'read snap';
    p.ai.playAssignment = cfg.assignments?.[info.roleKey] ?? null;
    if (p.ai.playAssignment) W.event('assignment_executed', {
      player_id: p.id, role: p.roleKey, task: p.ai.playAssignment,
    });
    byRole.set(info.roleKey, p);
    (info.team === 'O' ? offense : defense).push(p);
    roster.push({ id: p.id, team: p.team, slot: p.slot, roleKey: p.roleKey,
      ...(cfg.formation!=='singleback_11'||cfg.legalAlignment?{personnel_position:info.role,physical_slot:info.slot}: {}) });
  }
  const get = (key) => byRole.get(key);
  const jet = cfg.runConcept === 'jet_sweep', pitch = cfg.runConcept === 'pitch';
  const center = get('O.C'), qb = get('O.QB'), rb = get(jet ? 'O.WR3' : 'O.RB');
  const ballAtSnap = at(0, 0);
  Object.assign(W.ball, { x: ballAtSnap.x, y: ballAtSnap.y, z: 0.15, state: 'held', holder: center, hand: 'chest' });
  center.hasBall = true;

  const setIntent = (p, assignment, decision) => {
    if (p.ai.assignment === assignment && p.ai.decision === decision) return;
    p.ai.assignment = assignment;
    p.ai.decision = decision;
    W.event('decision', { player_id: p.id, role: p.roleKey, assignment, decision });
  };
  const pointAhead = (p, yards, lateral = 0) => ({ x: p.p.x + dir * yards * YD, y: p.p.y + dir * lateral * YD });
  const seek = (p, target, fraction = 1, decel = 7) => {
    const dx = target.x - p.p.x, dy = target.y - p.p.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.04) return { x: 0, y: 0 };
    const speed = Math.min(p.vmax * fraction, Math.sqrt(2 * decel * d));
    return { x: dx / d * speed, y: dy / d * speed };
  };
  const lead = (p, q, scale = 0.32) => ({ x: q.p.x + q.v.x * scale, y: q.p.y + q.v.y * scale });
  // Preserve frozen ordinary/unassigned behavior. The viewer's exact assigned
  // split-run path owns this candidate until cross-executor integration.
  // Contact/recovery is shared physical execution, not a research alignment
  // feature. LP ordinary assigned calls use the same World and runner.
  // Keep unassigned historical controls unchanged.
  const repairedContact=!!cfg.assignments;
  const blockRows = [];
  const activeBlock = new Map();
  const originalEngage = W.engage.bind(W);
  const originalDisengage = W.disengage.bind(W);
  W.engage = (a, b, options = {}) => {
    if(repairedContact&&W.wraps.some(w=>[w.tackler,w.carrier].includes(a)||[w.tackler,w.carrier].includes(b)))return;
    if (sharedSnapshot && collectingBrains) { pendingEngagements.push({ a, b, options }); return; }
    const existing=b.engaged;
    const added=originalEngage(a, b, options);
    if (added && a.engaged === b && a.team !== b.team) {
      if(cfg.legalAlignment&&(options.returnEscort||a.team==='D')){
        recordReturnBlock(W,a,b);
        return;
      }
      if(existing&&options.combination)W.event('combination_block',{blocker_ids:[existing.id,a.id].sort(),defender_id:b.id});
      const blocker = a.team === 'O' ? a : b;
      const target = blocker === a ? b : a;
      W.event('contact', { player_id: blocker.id, opponent_id: target.id });
      if (['OL', 'TE', 'WR','FB'].includes(blocker.info.group)) {
        const row = { blocker, defender: target, start: W.t, end: null, minDefF: fOf(target), maxDefF: fOf(target) };
        blockRows.push(row);
        activeBlock.set(blocker.id, row);
        W.event('block_engage', { blocker_id: blocker.id, defender_id: target.id });
      }
    }
  };
  W.disengage = (e, shedder) => {
    if (!e) return;
    if(cfg.legalAlignment&&recordReturnBlockRelease(W,e,shedder)){
      originalDisengage(e,shedder);
      return;
    }
    const blocker = e.a.team === 'O' ? e.a : e.b.team === 'O' ? e.b : null;
    const row = blocker ? activeBlock.get(blocker.id) : null;
    if (row && row.end == null) {
      row.end = W.t;
      activeBlock.delete(blocker.id);
      W.event('block_release', { blocker_id: blocker.id, defender_id: row.defender.id, by: shedder?.id ?? null });
    }
    originalDisengage(e, shedder);
  };

  for (const p of offense) {
    const task = p.ai.playAssignment;
    if (task?.kind === 'zone_block') {
      p.ai.zoneL = RUN_GAP_LATERAL[task.track_gap] * side;
      setIntent(p, `zone track ${task.track_gap}`, 'step to the assigned track and identify the first-level threat');
    } else if (task?.kind === 'runner') {
      p.ai.aimingLane = RUN_GAP_LATERAL[task.aiming_gap] * side;
      setIntent(p, `press ${task.aiming_gap} aiming gap`, 'read current daylight after securing the handoff');
    } else if (task?.kind === 'pull_block') {
      p.ai.blockTargetRole = task.target_slot;
      p.ai.zoneL = task.waypoints.at(-1)[1];
      p.ai.pullIndex = 0;
      setIntent(p,p.slot.endsWith('T')?'pull backside tackle':'pull backside guard','cross behind line before engaging assigned edge');
    } else if (task?.kind === 'block') {
      p.ai.blockTargetRole = task.target_slot;
      p.ai.zoneL = lOf(p); // hold the assigned local area if named target is unavailable
      setIntent(p, `block assigned ${task.target_slot}`, 'close space and engage the live assigned defender');
    } else if (['LT', 'LG', 'C', 'RG', 'RT'].includes(p.slot)) {
      p.ai.zoneL = ({ LT: 2.25, LG: 1.12, C: 0, RG: -1.12, RT: -2.25 })[p.slot];
      setIntent(p, `inside-zone ${p.slot} track`, 'step laterally and identify first-level threat');
    } else if (p === rb) setIntent(p, 'press inside-zone aiming point', 'meet the quarterback at the mesh');
    else if (p === qb) setIntent(p, 'secure snap and handoff', 'receive snap, then sell backside keep');
    else if (p.slot === 'TE') setIntent(p, 'seal the play-side edge', 'read edge defender leverage');
    else setIntent(p, 'stalk assigned perimeter defender', 'close space without looking past the live defender');
  }
  for (const p of defense) {
    const task = p.ai.playAssignment;
    if (task?.kind === 'run_support') {
      p.ai.runSupport = task.responsibility;
      setIntent(p, 'read run from support alignment', 'execute declared support responsibility');
    } else if (p.info.group === 'DL') {
      p.ai.gapL = task?.kind === 'gap_fit' ? RUN_GAP_LATERAL[task.gap] * side : lOf(p);
      setIntent(p, `attack ${gapName(p.ai.gapL, side)} gap`, 'read the backfield and control assigned gap');
    } else if (p.info.group === 'LB') {
      p.ai.gapL = task?.kind === 'gap_fit' ? RUN_GAP_LATERAL[task.gap] * side
        : ({ WILL: -2.1, MIKE: 0, SAM: 2.1, LOLB: -3.5, ROLB: 3.5 })[p.slot] ?? 0;
      setIntent(p, `fit ${gapName(p.ai.gapL, side)} gap`, 'key the guard and stay square');
    } else {
      if (task?.kind === 'run_support') p.ai.runSupport = task.responsibility;
      setIntent(p, p.slot === 'FS' ? 'deep run support' : p.slot === 'SS' ? 'alley run support' : 'outside contain', 'read receiver, then fit the run');
    }
  }

  // Exchange landmarks per concept. Outside zone meshes wide to the play side;
  // counter, trap, duo and iso hand off on a downhill track. Where the back
  // runs after the exchange is his own daylight read (runner policy).
  const qbMesh = jet ? at(-1.97, 0) : pitch ? at(-2.4, side * .5)
    : cfg.runConcept === 'outside_zone' ? at(-3.0, side * 0.9)
    : cfg.runConcept === 'counter' ? at(-3.0, side * 0.1)
    : ['trap', 'duo', 'iso'].includes(cfg.runConcept) ? at(-3.0, side * 0.25) : at(-3.05, side * 0.18);
  const rbMesh = jet ? at(-1.97, side * 10) : pitch ? at(-4.5, side * 8)
    : cfg.runConcept === 'outside_zone' ? at(-3.3, side * 1.5)
    : cfg.runConcept === 'counter' ? at(-3.3, side * 0.3)
    : ['trap', 'duo', 'iso'].includes(cfg.runConcept) ? at(-2.8, side * 0.1) : at(-2.72, -side * 0.12);
  // Counter: the back first jabs away from the play, which holds the
  // linebackers and gives the pullers time to cross.
  const counterJab = cfg.runConcept === 'counter' ? at(-4.45, -side * 1.8) : null;
  let snapTime = 0, pitchFlight = null, pitchLoose = false, pitchRecovery = null, pitchBoundary = null;
  const pitchContacts = new Set(),pitchCatchAttempts=new Set();
  // A short toss or ground pickup is caught at its physical contact point.
  // Bring the ball into the carry pose over a bounded gather instead of
  // snapping to the torso on the following tick. The legal spot is separate.
  let pitchGather = null;
  function beginPitchGather(p) {
    if(!pitch)return;
    pitchGather={holder:p,at:W.t,x:W.ball.x-p.p.x,y:W.ball.y-p.p.y,z:W.ball.z};
    W.ball.vx=p.v.x;W.ball.vy=p.v.y;W.ball.vz=0;
  }
  if(pitch) W.deferHeldBallPose = b => {
    if(!pitchGather||pitchGather.holder!==b.holder){pitchGather=null;return false;}
    const g=pitchGather,p=b.holder;
    const u=clamp((W.t+DT-g.at)/.16,0,1);
    if(u>=1){pitchGather=null;return false;}
    const target={...b};syncHeldBall(target);
    const x=p.p.x+(1-u)*g.x+u*(target.x-p.p.x);
    const y=p.p.y+(1-u)*g.y+u*(target.y-p.p.y);
    const z=(1-u)*g.z+u*target.z;
    Object.assign(b,{vx:(x-b.x)/DT,vy:(y-b.y)/DT,vz:(z-b.z)/DT,x,y,z,rot:target.rot});
    return true;
  };
  let snapped = false, snapArrive = null, handed = false, carrier = null, carrierSince = null;
  let possession = 'O';
  let tackle = null, terminal = null, fumble = null, fumbleRecovery = null, fumbleRecoverySpot = null;
  // Where and how a recoverer gained possession (own-end-zone rulings).
  let acquisition = null;
  const fumbleRecoveryAttempts = new Set();
  let looseBallRuling = null;
  let lastInBounds = { x: ballAtSnap.x, y: ballAtSnap.y };
  let maxForward = null;
  const samples = new Map(roster.map((r) => [r.id, []]));
  const frames = [];
  let nextRecord = 0;

  function record() {
    const f = new Float32Array(roster.length * 6 + 6);
    let o = 0;
    for (const p of W.players) {
      f[o++] = p.p.x / YD; f[o++] = p.p.y / YD; f[o++] = p.h;
      f[o++] = p.speed; f[o++] = p.down ? POSE.DOWN : repairedContact&&p.stumble>0&&p.pose!==POSE.WRAP?POSE.STUMBLE:p.pose; f[o++] = p.hasBall ? 1 : 0;
      samples.get(p.id).push({
        t: W.t, x: p.p.x / YD, y: p.p.y / YD, vx: p.v.x / YD, vy: p.v.y / YD,
        heading: p.h, speed: p.speed / YD, hasBall: p.hasBall,
        assignment: p.ai.assignment, decision: p.ai.decision,
        assignment_target: p.ai.blockOn?.roleKey ?? null,
        engaged_with: p.engaged?.roleKey ?? null,
        lane_local_yards: p === rb ? p.ai.lane ?? null : null,
        lane_locked: p === rb ? !!p.ai.laneLocked : false,
      });
    }
    f[o++] = W.ball.x / YD; f[o++] = W.ball.y / YD; f[o++] = W.ball.z;
    f[o++] = W.ball.spin;
    f[o++] = W.ball.state === 'air' || W.ball.state === 'snap' ? Math.atan2(W.ball.vy, W.ball.vx) : W.ball.rot || 0;
    f[o++] = W.ball.state === 'air' || W.ball.state === 'snap' ? Math.atan2(W.ball.vz, Math.hypot(W.ball.vx, W.ball.vy)) : 0;
    frames.push(f);
  }

  function closest(list, from, filter = () => true) {
    let best = null, bestD = Infinity;
    for (const q of list) {
      if (!filter(q)) continue;
      const d = d2(from, q);
      if (d < bestD || (d === bestD && q.id < best?.id)) { best = q; bestD = d; }
    }
    return best;
  }

  function chooseBlockTarget(p) {
    const lane = p.slot === 'TE' ? side * 4.3 : p.slot.startsWith('WR') ? lOf(p) : p.ai.zoneL + side * 0.18;
    const current = p.ai.blockOn;
    const assigned = p.ai.blockTargetRole ? get(p.ai.blockTargetRole) : null;
    const assignedSeen=assigned&&p.ai.playAssignment?roleMemory.read(p,assigned,'run-block',{maxDistance:16*YD}):null;
    if (assigned && (p.ai.playAssignment ? assignedSeen && !assignedSeen.down : !assigned.down && (!assigned.engaged || assigned.engaged === p))) {
      W.auditDecision?.('block_target', {player_id:p.id,responsibility:'block',
        declared_target:p.ai.playAssignment?.target_slot,selected_id:assigned.id,reason:'named_target'});
      return assigned;
    }
    // Assigned run blockers must not fall back to the whole free-defender list.
    // One lineman spacing plus half-spacing is a deliberately simple local
    // responsibility envelope, not a fitted NFL blocking model.
    const task = p.ai.playAssignment;
    if (task?.kind === 'block' || task?.kind === 'pull_block') {
      W.auditDecision?.('block_target', {player_id:p.id, responsibility:task.kind,
        declared_target:task.target_slot, selected_id:null, reason:'assigned_target_unavailable'});
      return null;
    }
    if (task?.kind === 'zone_block') {
      const track = p.ai.zoneL;
      if(cfg.legalAlignment&&p.ai.comboClimb){
        const seen=roleMemory.read(p,p.ai.comboClimb,'run-block',{maxDistance:16*YD});
        if(seen&&!seen.down)return p.ai.comboClimb;
        p.ai.comboClimb=null;
      }
      // A defender takes one blocker unless a declared combination partner
      // joins him (canCombine), so one another teammate already holds is out
      // of reach: skip him and take the next level. The hold is a visible
      // fact, seen only after this blocker's own reaction delay.
      const partner=task.combination_with?get('O.'+task.combination_with):null;
      const delay=roleMemory.entryFor(p,'run-block').memory.reactionDelaySeconds;
      const held=q=>W.engagements.some(e=>e.b===q.player&&e.a!==p&&e.a!==partner&&e.a.team==='O'&&W.t-e.t0>=delay);
      const eligible=roleMemory.players(p,defense,'run-block',{maxDistance:16*YD})
        .map(({player,estimate})=>({player,position:estimate.position,f:(estimate.position.x/YD-cfg.los)*dir,l:(estimate.position.y/YD-cfg.ballY)*dir}))
        .filter(q=>['DL','LB'].includes(q.player.info.group)&&Math.abs(q.l-track)<=1.68&&q.f>=-2.5
          &&q.f<=(q.player.info.group==='DL'?3.7:5)&&!held(q));
      const first=eligible.filter(q=>q.player.info.group==='DL');
      const pool=first.length?first:eligible;
      const selected=pool.find(q=>q.player===current)??pool.slice().sort((a,b)=>
        Math.abs(a.l-track)+Math.abs(a.f-.45)*.28-Math.abs(b.l-track)-Math.abs(b.f-.45)*.28
          ||a.player.id.localeCompare(b.player.id))[0];
      const target=selected?.player??null;
      W.auditDecision?.('block_target',{player_id:p.id,responsibility:task.kind,source:'memory',
        track_gap:task.track_gap,track_lateral_yards:track,envelope_yards:1.68,
        candidates:pool.map(q=>({id:q.player.id,role:q.player.roleKey,lateral_yards:q.l,forward_yards:q.f})),
        selected_id:target?.id??null,reason:target===current&&target?'retain_local_target':target?'local_threat':'hold_track'});
      return target;
    }
    const perimeterBlocker = p.info.group === 'WR';
    const targetScore = (q) => {
      const lateral = Math.abs(lOf(q) - lane);
      const forward = Math.abs(fOf(q) - 0.45);
      if (perimeterBlocker) {
        // Receivers stalk the leverage defender outside the box. Sending them
        // after the nearest free lineman creates a long, unrealistic inward
        // sprint and leaves the perimeter support defender untouched.
        const groupPenalty = q.info.group === 'DB' ? 0 : 1.15;
        const depthPenalty = ['FS', 'SS'].includes(q.slot) ? 0.45 : 0;
        return Math.hypot(lateral, forward * 0.62) + groupPenalty + depthPenalty;
      }
      return lateral + forward * 0.24;
    };
    if (current && !current.down && (!current.engaged || current.engaged === p)) {
      const currentScore = targetScore(current);
      if (currentScore < 3.2) return current;
    }
    if (perimeterBlocker) {
      const perimeter = defense.filter((q) => ['DB', 'LB'].includes(q.info.group)
        && !q.down && (!q.engaged || q.engaged === p)
        && fOf(q) > -2.5 && fOf(q) < 12
        && Math.abs(lOf(q) - lane) < 10);
      if (perimeter.length) {
        return perimeter.map((q) => [targetScore(q), q])
          .sort((a, b) => a[0] - b[0] || a[1].id.localeCompare(b[1].id))[0][1];
      }
      return null;
    }
    const freeDL = defense.filter((q) => q.info.group === 'DL' && !q.down && !q.engaged && fOf(q) > -2.5 && fOf(q) < 3.7);
    const freeLB = defense.filter((q) => q.info.group === 'LB' && !q.down && !q.engaged && fOf(q) > -1.5 && fOf(q) < 5.0);
    const pool = freeDL.length ? freeDL : freeLB.length ? freeLB : defense.filter((q) => !q.down && !q.engaged);
    if (!pool.length) return null;
    const scored = pool.map((q) => {
      let score = Math.abs(lOf(q) - lane) + Math.abs(fOf(q) - 0.45) * 0.28;
      if (q.info.group === 'LB') score += freeDL.length ? 2.2 : 0.1;
      if (q.slot === 'FS') score += 0.7;
      return [score, q];
    }).sort((a, b) => a[0] - b[0] || a[1].id.localeCompare(b[1].id));
    return scored[0][1];
  }

  const canCombine=(p,d)=>!!cfg.legalAlignment&&canCombineBlock(W,p,d,
    {task:(q)=>q.ai.playAssignment,track:(q)=>q.ai.zoneL});
  function engageBlocker(p, d) {
    if (!d || p.engaged || p.down || d.down) return;
    // Allow the second adjacent zone blocker to join only a local first-level
    // threat. World enforces the actual contact and two-blocker maximum.
    if (d.engaged&&!canCombine(p,d))return;
    if (d2(p, d) <= p.r + d.r + 0.15) W.engage(p, d,{combination:!!d.engaged});
  }

  function tryShed(d) {
    const e = W.engagements.find((x) => x.a === d || x.b === d);
    if (!e) return;
    const blocker = e.a === d ? e.b : e.a;
    const attack = d.info.group === 'DL' ? Math.max(d.R.PMV ?? 50, d.R.FMV ?? 50, d.R.BSH ?? 50) : d.R.BSH ?? 50;
    const block = blocker.R.RBK ?? blocker.R.IBL ?? 50;
    const rate = clamp(0.12 * Math.exp((attack - block) / 24), 0.025, 1.6);
    if (sharedSnapshot || cfg.assignments) {
      if (!shedDeadlines.has(e)) shedDeadlines.set(e, hazardDeadline(e.t0, rate, shedUniform(e)));
      if (sharedSnapshot) { pendingSheds.set(d.id, { defender: d, engagement: e, rate }); return; }
      if (W.t >= shedDeadlines.get(e)) W.disengage(e, d);
      return;
    }
    if (rand() < rate * DT) W.disengage(e, d);
  }

  const runCarrier = createRunnerPolicy({ cfg, W, rb, qb, offense, defense, roleMemory, get,
    fOf, lOf, d2, seek, setIntent, side, dir });

  for (const p of defense.filter(player => player.ai.playAssignment?.kind === 'gap_fit')) {
    p.ai.runReadDelay=clamp(0.40-(p.R.PRC??p.R.AWR??60)*0.003,0.16,0.35);
  }
  // A recognized runner has cleared the initial fit. If his estimate
  // expires or falls behind our own body, search along the last delivered
  // movement direction, rather than returning to the original gap.
  // This is directional search, not an unobserved current-position estimate.
  function openFieldSearch(p,estimate) {
    if(!p.ai.runRecognized||!estimate)return null;
    const f=(estimate.position.x/YD-cfg.los)*dir;
    const v=estimate.velocity;
    if(f<3||v.x*dir<=1)return null;
    const age=W.t-estimate.observedAt;
    if(age<=Math.max(.35,(p.ai.runReadDelay??.2)+.2))return null;
    const heading=unit(v.x,v.y);
    const dx=estimate.position.x-p.p.x,dy=estimate.position.y-p.p.y;
    const ahead=dx*heading.x+dy*heading.y;
    // Approach the known landmark if it is still ahead; once past it,
    // continue along the observed travel direction and look for a new sample.
    const u=ahead>0.6?unit(dx,dy):heading;
    return {heading:Math.atan2(u.y,u.x),direction:u,age,observedAt:estimate.observedAt};
  }
  function observedFrontRunner(p) {
    let seen;
    if(cfg.legalAlignment){
      // Read the backfield, not a secretly selected runner. Once recognized,
      // maintain the observed carrier identity and scan if the cue is lost.
      const prior=p.ai.observedRunCarrier;
      const known=prior?.estimate?.position??at(-2.5,0);
      const search=openFieldSearch(p,prior?.estimate);
      const heading=search?.heading??Math.atan2(known.y-p.p.y,known.x-p.p.x);
      p.ai.runGaze=turnHeadingToward(p.ai.runGaze??p.h,heading,.55);
      const opts={maxDistance:24*YD,delay:p.ai.runReadDelay,heading:p.ai.runGaze};
      const ball=roleMemory.ball(p,'run-possession-ball',opts);
      const candidates=roleMemory.players(p,offense.filter(q=>q.info.group!=='OL'&&q!==qb),
        'run-possession-players',opts);
      const matched=candidates.filter(c=>carriedBallObservation(c.estimate,ball))
        .sort((a,b)=>dist(a.estimate.position,ball.position)-dist(b.estimate.position,ball.position)||a.player.id.localeCompare(b.player.id))[0];
      if(matched){p.ai.observedRunCarrier=matched;seen=matched.estimate;}
      else if(prior&&p.ai.runRecognized){
        seen=roleMemory.read(p,prior.player,'run-possession-players',opts);
        if(seen)p.ai.observedRunCarrier={player:prior.player,estimate:seen};
      }
    }else{
      if(carrier!==rb||W.ball.holder!==rb||!rb.hasBall)return null;
      // Research repair: independent gaze toward the known mesh, then the
      // last delivered observation. Never use the live runner position to aim.
      const look=p.ai.lastRunObservation?.position??at(-2.5,0);
      const heading=Math.atan2(look.y-p.p.y,look.x-p.p.x);
      p.ai.runGaze=turnHeadingToward(p.ai.runGaze??p.h,heading,.55);
      // Deep/perimeter support needs the existing backfield observation range
      // used by the exact-placement run controller. Front fits keep 15 yards.
      const supportRange=p.info.group==='DB'||p.ai.runSupport?24:15;
      seen=roleMemory.read(p,rb,'run-carrier',{maxDistance:supportRange*YD,delay:p.ai.runReadDelay,heading:p.ai.runGaze});
      if(seen)p.ai.lastRunObservation=seen;
    }
    if(seen&&!p.ai.runRecognized){
      p.ai.runRecognized=true;
      p.ai.runCueAt=seen.observedAt;
      W.event('defensive_run_read',{player_id:p.id,role:p.roleKey,observed_at:seen.observedAt,
        reaction_delay_seconds:p.ai.runReadDelay});
    }
    return seen;
  }
  for (const p of defense.filter((player) => player.info.group === 'DB' || player.ai.runSupport)) {
    p.ai.snapL = lOf(p);
    p.ai.outsideSign = Math.sign(p.ai.snapL) || (p.slot === 'LCB' || p.slot === 'NB' ? 1 : -1);
    if (p.slot === 'LCB' || p.slot === 'RCB') {
      p.ai.coveredWR = closest(offense, p, (q) => q.info.group === 'WR');
    }
    const baseDelay = p.slot === 'NB' ? 0.18 : p.slot === 'SS' ? 0.28
      : p.slot === 'FS' ? 0.48 : 0.34;
    const recognition = p.R.PRC ?? p.R.AWR ?? 60;
    p.ai.runReadDelay = clamp(baseDelay + (68 - recognition) * 0.003, baseDelay - 0.08, baseDelay + 0.14);
  }

  function attemptForcedFumble(d, victim, closing) {
    if (fumble || !victim || W.ball.holder !== victim) return false;
    const force = 0.55 * (d.R.TAK ?? 60) + 0.45 * (d.R.STR ?? 60) + closing * 1.4;
    const security = victim.R.CAR ?? 65;
    const chance = clamp(0.012 + (force - security) * 0.0014, 0.003, 0.14);
    const draw = rand();
    W.auditDecision?.('run_fumble_draw', { player_id:d.id, carrier_id:victim.id, force, security, chance, draw, success:draw<chance });
    if (draw >= chance) return false;
    const spot = { x: W.ball.x, y: W.ball.y };
    fumble = { fumbler: victim, forcedBy: d, spot };
    victim.hasBall = false;
    victim.mode = 'loose_ball';
    W.ball.state = 'loose'; W.ball.holder = null; W.ball.hand = 'carry';
    const away = unit(victim.p.x - d.p.x, victim.p.y - d.p.y);
    W.ball.x = spot.x; W.ball.y = spot.y; W.ball.z = 0.72;
    W.ball.vx = victim.v.x * 0.34 + away.x * 2.2;
    W.ball.vy = victim.v.y * 0.34 + away.y * 1.6;
    W.ball.vz = 1.4; W.ball.k = 0.28; W.ball.tumble = true;
    carrier = null; tackle = null; maxForward = null; acquisition = null;
    W.event('fumble', { fumbler_id: victim.id, forced_by_id: d.id,
      ball_spot: { x: spot.x / YD, y: spot.y / YD }, chance: Number(chance.toFixed(4)) });
    return true;
  }

  function looseBallBrain(p) {
    if (p.down) { p.dv = { x: 0, y: 0 }; return; }
    const awareness = p.team === 'D' ? (p.R.PRC ?? p.R.AWR ?? 60) : (p.R.AWR ?? 60);
    const fraction = clamp(0.76 + (awareness - 60) * 0.003, 0.58, 0.94);
    const seen=cfg.assignments?roleMemory.ball(p,'loose-ball'):null;
    if(cfg.assignments&&!seen){scanForObservation(p);setIntent(p,'locate loose football','scan for a visible loose ball');return;}
    const target=seen?.position??{x:W.ball.x,y:W.ball.y};
    p.dv=seek(p,target,fraction,22);
    p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
    setIntent(p, 'pursue the loose football', 'read its current bounce and close to recover');
  }

  function fumbleReturnBrain(p) {
    if (p.down) { p.dv = { x: 0, y: 0 }; return; }
    if (p === carrier) {
      const attack = p.team === 'O' ? dir : -dir;
      p.dv = seek(p, { x: p.p.x + attack * 4.5 * YD,
        y: clamp(p.p.y + (FIELD_W_YD / 2 * YD - p.p.y) * 0.12, 1.2 * YD,
                 (FIELD_W_YD - 1.2) * YD) }, 0.94, 8.5);
      setIntent(p, 'advance the recovered fumble', 'protect the ball and attack open field ahead');
      return;
    }
    const seenCarrier=cfg.assignments?roleMemory.read(p,carrier,'recovered-carrier:'+carrierSince):null;
    if(cfg.assignments&&!seenCarrier){scanForObservation(p);setIntent(p,'locate recovered carrier','acquire visible possession cue');return;}
    if (p.team !== carrier.team) {
      if(cfg.assignments&&p.engaged){tryShed(p);if(p.engaged){const local=unit(p.engaged.p.x-p.p.x,p.engaged.p.y-p.p.y);
        p.dv={x:local.x*1.65,y:local.y*1.65};setIntent(p,'shed return block','resolve local contact');return;}}
      p.dv = seek(p, seenCarrier?leadEstimate(seenCarrier,.18):lead(p, carrier, 0.18), 0.96, 18);
      setIntent(p, 'pursue the fumble returner', 'close on the current carrier and attempt a tackle');
      return;
    }
    const threat=cfg.assignments?roleMemory.players(p,W.players.filter(q=>q.team!==p.team),'escort-threats',{maxDistance:12*YD})
      .sort((a,b)=>dist(a.estimate.position,p.p)-dist(b.estimate.position,p.p)||a.player.id.localeCompare(b.player.id))[0]?.player:
      closest(W.players,p,q=>q.team!==carrier.team&&!q.down);
    if (threat && d2(threat, p) < 1.0 && !p.engaged && !threat.engaged) W.engage(p, threat,{returnEscort:true});
    const position=seenCarrier?.position??carrier.p;
    p.dv = seek(p, { x: position.x - (p.team === 'O' ? dir : -dir) * 2.0 * YD,
      y: position.y + (((p.ai.index ?? 0) % 3) - 1) * 1.0 * YD }, 0.82, 12);
    setIntent(p, 'escort the fumble return', 'screen the nearest pursuit player');
  }

  function recoverFumble() {
    const backward = pitchLoose && !pitchRecovery && !fumble;
    if ((!backward && (!fumble || fumbleRecovery)) || W.ball.state !== 'loose') return;
    if (W.ball.z > 0.24) { fumbleRecoveryAttempts.clear(); return; }
    const candidates = W.players.filter((p) => !p.down
      && d2(p, { p: { x: W.ball.x, y: W.ball.y } }) <= 0.86 * YD)
      .sort((a, b) => d2(a, { p: { x: W.ball.x, y: W.ball.y } })
        - d2(b, { p: { x: W.ball.x, y: W.ball.y } }) || a.id.localeCompare(b.id));
    const p = nextRecoveryAttempt(fumbleRecoveryAttempts, candidates);
    if (!p) return;
    const awareness = p.team === 'D' ? (p.R.PRC ?? p.R.AWR ?? 60) : (p.R.AWR ?? 60);
    const chance = clamp(0.58 + (awareness - 60) * 0.005, 0.28, 0.94);
    W.event('loose_ball_recovery_attempt', { player_id: p.id, chance });
    if (rand() >= chance) return;
    if (backward) {
      pitchRecovery = {player_id:p.id,team:p.team,spot:{x:W.ball.x/YD,y:W.ball.y/YD},kind:'ground_recovery'};
      handed=true; pitchLoose=false;
    } else { fumbleRecovery = p; fumbleRecoverySpot = { x: W.ball.x, y: W.ball.y }; }
    carrier = p; carrierSince = W.t;
    acquisition = establishPossession({ player: p, ball: W.ball, direction: p.team === 'O' ? dir : -dir,
      fromOpponent: p.team !== (backward ? qb.team : fumble.fumbler.team) });
    p.hasBall = true; p.mode = 'carry';
    W.ball.state = 'held'; W.ball.holder = p; W.ball.hand = 'carry';
    beginPitchGather(p);
    possession = p.team;
    maxForward = { f: (W.ball.x / YD - cfg.los) * (p.team === 'O' ? dir : -dir),
      x: W.ball.x, y: W.ball.y, direction: p.team === 'O' ? dir : -dir };
    lastInBounds = { x: W.ball.x, y: W.ball.y };
    if(backward) {
      if(p.team==='D') recordPitchStatFumble(W,qb.id,{x:pitchFlight.from.x/YD,y:pitchFlight.from.y/YD},pitchRecovery.spot,'opponent_acquisition');
      W.event('backward_pass_recovery',{passer_id:qb.id,recoverer_id:p.id,team:p.team,recovery_spot:pitchRecovery.spot});
      recordPitchStatRecovery(W,qb.id,pitchRecovery);
    }
    else W.event('fumble_recovery', { fumbler_id: fumble.fumbler.id, recoverer_id: p.id,
      team: p.team, recovery_spot: { x: W.ball.x / YD, y: W.ball.y / YD } });
  }

  function startTackle(d, contactSource = 'body', contactFact = null) {
    if (terminal || !carrier || d.team === carrier.team || d.engaged || d.down || (repairedContact&&d.stumble>1e-9) || (d.ai.missUntil??0)>W.t) return;
    if(tackle){
      if(!repairedContact||tackle.carrier!==carrier||tackle.tackler===d||tackle.assists.includes(d)||tackle.assists.length>=1)return;
      tackle.assists.push(d);
      W.wrap(d,carrier,{fall:0.48,keepCarrier:0.22,assist:{primary_id:tackle.tackler.id,source:contactSource,distance_meters:d2(d,carrier)}});
      d.mode='tackling';d.pose=POSE.WRAP;
      setIntent(d,'assist tackle','join existing wrap through physical contact');
      return;
    }
    W.event('tackle_contact', {
      defender_id: d.id, carrier_id: carrier.id, source: contactSource,
      distance_meters: d2(d, carrier),
      carrier_spot: { x: carrier.p.x / YD, y: carrier.p.y / YD },
    });
    const kinematics=tackleContactKinematics(d,carrier,repairedContact?contactFact:null);
    const closing = kinematics.relative_mps / YD;
    const tak = d.R.TAK ?? 60;
    const btk = Math.max(carrier.R.BTK ?? 55, carrier.R.ELU ?? 55);
    const strength = (d.R.STR ?? 55) - (carrier.R.STR ?? 55);
    if (attemptForcedFumble(d, carrier, closing)) return;
    const finish = clamp(0.43 + (tak - btk) * 0.006 + strength * 0.0015 + closing * 0.027, 0.08, 0.92);
    d.ai.lastTackleAttempt = W.t;
    const draw=rand();
    W.auditDecision?.('run_tackle_draw',{player_id:d.id,carrier_id:carrier.id,source:contactSource,...kinematics,chance:finish,draw,success:draw<finish});
    if (draw < finish) {
      tackle = { tackler: d, carrier, t0: W.t, assists:[], wrapSpot: { x: W.ball.x, y: W.ball.y } };
      d.mode = 'tackling'; carrier.mode = 'tackled';
      d.pose = POSE.WRAP; carrier.pose = POSE.WRAP;
      W.wrap(d, carrier, { fall: 0.48, keepCarrier: 0.22 });
      setIntent(d, 'finish tackle', 'wrap the carrier and drive through contact');
      setIntent(carrier, 'protect football', 'fight through contact and keep forward progress');
    } else {
      d.stumble = 0.24;
      d.ai.missUntil = W.t + (repairedContact?d.stumble:1.0);
      carrier.stumble = 0.10;
      W.event('broken_tackle', { defender_id: d.id, carrier_id: carrier.id, carrier_spot: { x: carrier.p.x / YD, y: carrier.p.y / YD }, closing_speed: closing });
      setIntent(d, 'recover pursuit angle', 'regain balance after the carrier escaped contact');
    }
  }

  W.onTouch = (a, b, contactFact) => {
    if(!handed&&W.ball.holder===qb&&(a===qb||b===qb)&&
       (cfg.runConcept!=='inside_zone'||Object.values(cfg.assignments??{}).some(t=>t.pre_snap))){
      const d=a===qb?b:a;
      if(d.team==='D'&&!d.down&&!d.engaged&&!tackle&&(d.ai.missUntil??0)<=W.t){
        W.event('pre_exchange_pressure_contact',{defender_id:d.id,quarterback_id:qb.id,spot:{x:W.ball.x/YD,y:W.ball.y/YD}});
        carrier=qb;carrierSince=W.t;lastInBounds={x:W.ball.x,y:W.ball.y};
        startTackle(d,'body',contactFact);
        // A broken tackle does not itself cancel a still-possible exchange.
        if(!tackle&&!fumble){carrier=null;maxForward=null;}
        return;
      }
    }
    if (!carrier || terminal || (a !== carrier && b !== carrier)) return;
    const d = a === carrier ? b : a;
    if (d.team !== carrier.team && !d.down && !d.engaged && (d.ai.missUntil ?? 0) <= W.t) startTackle(d,'body',contactFact);
  };

  function rbBrain(p) {
    if (!handed) {
      if(pitch){
        // The receiver knows his called exchange relationship, not the launch
        // solution. Look back toward the QB's mesh landmark, independently of locomotion.
        const heading=Math.atan2(qbMesh.y-p.p.y,qbMesh.x-p.p.x);
        if(pitchFlight && W.ball.state==='air'){
          const read=roleMemory.ballCatchPoint(p,'pitch-flight',{heading},1.1);
          if(read){
            const {estimate:observed,point}=read;
            p.dv=seek(p,point,.92,10);
            p.face=Math.atan2(p.dv.y,p.dv.x);
            setIntent(p,'receive observed backward pass','adjust to observed ball flight');
            W.auditDecision?.('pitch_receiver_read',{player_id:p.id,source:'delivered_ball_estimate',estimate:observed,target_m:point});
            return;
          }
        }
      }
      if (counterJab && !p.ai.counterStepped) {
        if (d2(p, { p: counterJab }) <= 0.3 * YD || W.t - snapTime >= 0.3) {
          p.ai.counterStepped = true;
          W.event('counter_step', { player_id: p.id, position: { x: p.p.x / YD, y: p.p.y / YD } });
        } else {
          p.dv = seek(p, counterJab, 0.7, 9);
          p.face = Math.atan2(counterJab.y - p.p.y, counterJab.x - p.p.x);
          setIntent(p, 'counter jab step', 'step away from the play before crossing to the mesh');
          return;
        }
      }
      p.dv = seek(p, rbMesh, 0.82, 8);
      p.face = Math.atan2(rbMesh.y - p.p.y, rbMesh.x - p.p.x);
      setIntent(p, jet?'continue jet motion':pitch?'run pitch relationship':`press ${GAP_SCHEME.has(cfg.runConcept)||cfg.runConcept.endsWith('zone')||cfg.runConcept==='duo'?RUN_CONCEPT_LABELS[cfg.runConcept]:'inside-zone'} aiming point`,
        jet?'cross the mesh without stopping':pitch?'maintain backward toss relationship':'cross to the mesh point and secure the handoff');
      return;
    }
    if (tackle) {
      p.dv = { x: p.v.x, y: p.v.y };
      return;
    }
    const forward = fOf(p);
    if ((jet || pitch) && p.ai.runnerState !== 'open_field') {
      if (!p.ai.sweepTurn && side*lOf(p) < 7 && forward < 1) {
        const target=at(Math.max(-2.5,forward+.75),side*8.5);
        p.dv=seek(p,target,.96,9);
        p.face=Math.atan2(p.dv.y,p.dv.x);
        setIntent(p,'press sweep perimeter','gain width before turning upfield');
        return;
      }
      if (!p.ai.sweepTurn) {
        p.ai.sweepTurn=true;
        W.event('sweep_turn_upfield',{player_id:p.id,forward_yards:forward,lateral_yards:lOf(p)});
      }
      p.ai.runnerState='open_field';
    }
    runCarrier(p, carrierSince);
  }

  function offenseBrain(p) {
    if (!snapped) { p.dv = { x: 0, y: 0 }; p.face = dir > 0 ? 0 : Math.PI; return; }
    if (fumble) { fumbleRecovery ? fumbleReturnBrain(p) : looseBallBrain(p); return; }
    if (pitchLoose) { looseBallBrain(p); return; }
    if (pitchRecovery && (pitchRecovery.kind==='ground_recovery'||carrier!==rb)) { fumbleReturnBrain(p); return; }
    if(tackle&&carrier===qb&&p===qb){p.dv={...p.v};return;}
    if (p === rb) { rbBrain(p); return; }
    if (p === qb) {
      if (!handed) {
        if (W.ball.holder !== qb) { p.dv = { x: 0, y: 0 }; return; }
        p.dv = seek(p, qbMesh, 0.75, 7);
        const meshTarget=cfg.assignments?rbMesh:rb.p;
        p.face = Math.atan2(meshTarget.y - p.p.y, meshTarget.x - p.p.x);
        setIntent(p, 'secure snap and handoff', 'move to the mesh while tracking the running back');
      } else {
        const fake = at(-4.2, -side * 3.1);
        p.dv = seek(p, fake, 0.55, 5);
        p.face = dir > 0 ? 0 : Math.PI;
        setIntent(p, 'sell backside keep', 'carry out the fake while watching backside pursuit');
      }
      return;
    }
    if (['LT', 'LG', 'C', 'RG', 'RT', 'TE', 'WR1', 'WR2', 'WR3'].includes(p.slot) || (jet && p.slot==='RB')) {
      const task = p.ai.playAssignment;
      if (task?.kind === 'pull_block' && p.ai.pullIndex < task.waypoints.length) {
        const index = p.ai.pullIndex;
        const target = at(...task.waypoints[index]);
        if (d2(p,{p:target}) <= 0.45*YD) {
          p.ai.pullIndex++;
          W.event('pull_waypoint',{player_id:p.id,waypoint:index,position:{x:p.p.x/YD,y:p.p.y/YD}});
        }
        if (p.ai.pullIndex < task.waypoints.length) {
          const next=at(...task.waypoints[p.ai.pullIndex]);
          p.dv=seek(p,next,0.9,10);
          p.face=Math.atan2(next.y-p.p.y,next.x-p.p.x);
          setIntent(p,p.slot.endsWith('T')?'pull backside tackle':'pull backside guard','cross behind line before engaging assigned edge');
          return;
        }
        W.event('pull_complete',{player_id:p.id,target_slot:task.target_slot});
      }
      if (p.engaged) {
        const d = p.engaged;
        if(cfg.legalAlignment&&task?.kind==='zone_block'){
          const climb=combinationClimb(W,p,{side,track:(q)=>q.ai.zoneL,
            observed:()=>roleMemory.players(p,defense.filter(q=>q.info.group==='LB'),'combo-second-level',{maxDistance:8*YD}),
            local:(at)=>({f:(at.x/YD-cfg.los)*dir,l:(at.y/YD-cfg.ballY)*dir}),distance:(at)=>dist(at,p.p)});
          if(climb){
            p.ai.comboClimb=climb.target;
            p.ai.blockOn=climb.target;
            pendingComboReleases.set(p.id,{engagement:climb.engagement,blocker:p,partner:climb.partner,target:climb.target});
            p.dv=seek(p,leadEstimate(climb.estimate,.18),.85,10);
            setIntent(p,'combination climb','release to the observed second-level threat');
            return;
          }
        }
        // Assigned blockers execute their own track, not the RB's private lane choice.
        const lane = p.ai.playAssignment?.kind === 'zone_block' ? p.ai.zoneL :
          p.ai.playAssignment?.kind === 'block' ? p.ai.zoneL :
          (sharedSnapshot ? tickRunnerLane : rb.ai.lane) ?? side * 0.58;
        const awayFromLane = lOf(p) < lane ? -1 : 1;
        const push = unit(dir * 0.86, dir * awayFromLane * 0.55);
        p.dv = { x: push.x * 2.0, y: push.y * 2.0 };
        p.face = Math.atan2(d.p.y - p.p.y, d.p.x - p.p.x);
        p.pose = POSE.BLOCK;
        setIntent(p, p.ai.assignment, `drive ${d.slot} away from the declared track`);
        return;
      }
      if (p.ai.nextTargetAt == null || W.t >= p.ai.nextTargetAt || !p.ai.blockOn || (!cfg.assignments&&(p.ai.blockOn.down||p.ai.blockOn.engaged))) {
        p.ai.blockOn = chooseBlockTarget(p);
        p.ai.nextTargetAt = W.t + 0.12;
      }
      const d = p.ai.blockOn;
      const seen=d&&cfg.assignments?roleMemory.read(p,d,'run-block',{maxDistance:16*YD}):null;
      if (!d || (cfg.assignments&&!seen)) {
        const tgt = p.ai.playAssignment ? at(0.85,p.ai.zoneL??lOf(p)) :
          pointAhead(p, 1.4, p.slot === 'TE' ? side * 3 : (p.ai.zoneL ?? 0) * 0.5);
        p.dv = seek(p, tgt, 0.68, 7);
        setIntent(p, p.ai.assignment, p.ai.playAssignment ? 'hold assigned track until a local threat appears' : 'climb to the nearest unblocked level defender');
        return;
      }
      p.ai.assignment = task?.kind === 'pull_block' ? (GAP_SCHEME.has(cfg.runConcept) && !/EDGE$|DE$/.test(task.target_slot) ? `pull to ${task.target_slot}` : 'kick out assigned edge') : cfg.runConcept === 'power_o' && task?.kind === 'block' ? 'power down block' : GAP_SCHEME.has(cfg.runConcept) && task?.kind === 'block' ? `${cfg.runConcept} assigned block` : p.slot === 'TE' ? 'seal the play-side edge' : p.info.group === 'WR' ? 'stalk perimeter support' : `zone step ${p.slot}`;
      p.ai.blockOn = d;
      const target=seen?leadEstimate(seen,.32):lead(p,d);
      p.dv = seek(p, target, p.info.group === 'WR' ? 0.92 : 0.82, 10);
      const faceTarget=cfg.assignments?target:d.p;
      p.face = Math.atan2(faceTarget.y - p.p.y, faceTarget.x - p.p.x);
      setIntent(p, p.ai.assignment, `target live ${d.slot} at current leverage`);
      engageBlocker(p, d);
    }
  }

  function defenseBrain(p) {
    if (!snapped) { p.dv = { x: 0, y: 0 }; p.face = dir > 0 ? Math.PI : 0; return; }
    if (fumble) { fumbleRecovery ? fumbleReturnBrain(p) : looseBallBrain(p); return; }
    if (pitchLoose) { looseBallBrain(p); return; }
    if (pitchRecovery && (pitchRecovery.kind==='ground_recovery'||carrier!==rb)) { fumbleReturnBrain(p); return; }
    if(tackle&&carrier===qb&&p===qb){p.dv={...p.v};return;}
    const assignedFit = p.ai.playAssignment?.kind === 'gap_fit';
    const shell=p.ai.playAssignment?.pre_snap;
    const seen = assignedFit || shell ? observedFrontRunner(p) : null;
    if (p.engaged) {
      const blocker = p.engaged;
      tryShed(p);
      if (p.engaged) {
        const target = carrier || qb;
        const toward = cfg.assignments ? unit(-dir,dir*clamp((p.ai.gapL??lOf(p))-lOf(p),-1,1))
          : unit(target.p.x - p.p.x, target.p.y - p.p.y);
        p.dv = { x: toward.x * 1.65, y: toward.y * 1.65 };
        p.face = Math.atan2(toward.y, toward.x);
        p.pose = POSE.BLOCK;
        setIntent(p, `shed block from ${blocker.slot}`, 'work hands free and locate the live ball carrier');
        return;
      }
    }
    // Only after a locally recognized open-field run. A new delivered
    // observation immediately restores normal intercept / tackle behavior.
    // Do not bypass blocks, cooldowns, contact geometry or tackle draws.
    if(cfg.legalAlignment&&cfg.assignments){
      const search=openFieldSearch(p,p.ai.observedRunCarrier?.estimate);
      if(search){
        p.dv={x:search.direction.x*p.vmax*.98,y:search.direction.y*p.vmax*.98};
        p.face=search.heading;
        W.auditDecision?.('run_reacquire_direction',{player_id:p.id,source:'last_delivered_runner_velocity',observed_at_s:search.observedAt,observation_age_s:search.age,direction:search.direction});
        setIntent(p,'reacquire open-field runner','continue along last observed travel direction and scan for a fresh read');
        return;
      }
    }
    if(shell&&!p.ai.runRecognized){
      if(shell.kind==='man'){
        const target=get('O.'+shell.target_slot);
        const estimate=roleMemory.read(p,target,'initial-man',{maxDistance:24*YD});
        if(estimate){
          const next=leadEstimate(estimate,.12);
          p.dv=seek(p,next,.75,10);
          p.face=Math.atan2(next.y-p.p.y,next.x-p.p.x);
        }else{
          p.dv=seek(p,at(p.info.group==='LB'?3:6,p.ai.snapL??lOf(p)),.4,8);
          p.face=dir>0?Math.PI:0;
        }
        setIntent(p,'initial man coverage','track assigned receiver until a local run cue');
      }else if(shell.kind==='zone'){
        const [f0,f1,l0,l1]=shell.bounds;
        p.dv=seek(p,at((f0+f1)/2,(l0+l1)/2),.68,9);
        p.face=dir>0?Math.PI:0;
        setIntent(p,'initial zone coverage','hold zone until a local run cue');
      }else{
        const estimate=roleMemory.read(p,qb,'initial-blitz',{maxDistance:20*YD});
        const target=estimate?leadEstimate(estimate,.12):at(-2.5,p.ai.gapL??0);
        p.dv=seek(p,target,.98,18);
        p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
        setIntent(p,'initial blitz','attack the observed quarterback or assigned rush landmark');
      }
      W.auditDecision?.('initial_run_shell',{player_id:p.id,assignment:shell,recognized:false});
      return;
    }
    if (assignedFit) {
      const gap=p.ai.gapL, isDL=p.info.group==='DL';
      const gapTarget=at(isDL?0.45:0.85,gap);
      const projected=seen?{x:seen.position.x+seen.velocity.x*0.32,y:seen.position.y+seen.velocity.y*0.32}:null;
      const projectedF=projected?(projected.x/YD-cfg.los)*dir:null;
      const projectedL=projected?(projected.y/YD-cfg.ballY)*dir:null;
      const pursue=!!projected&&frontFitPursues({forward:projectedF,lateral:projectedL,gap,forwardSpeedYds:seen.velocity.x*dir/YD});
      let target=pursue?projected:gapTarget;
      let fraction=pursue?.98:isDL?.82:.60;
      if(cfg.assignments&&seen&&pursue){
        const read=runPursuitTarget({position:p.p,speed:p.vmax,estimate:seen,los:cfg.los,direction:dir,leverageTarget:target,initialFraction:fraction,lead:pursuitLead(p.R.PUR)});
        target=read.target;fraction=read.fraction;
        W.auditDecision?.('run_pursuit_geometry',{player_id:p.id,source:'delivered_memory',...read});
      }
      p.dv=seek(p,target,fraction,pursue?19:8);
      if(cfg.assignments&&seen&&pursue)p.face=Math.atan2(seen.position.y-p.p.y,seen.position.x-p.p.x);
      W.auditDecision?.('front_fit',{player_id:p.id,assigned_gap:p.ai.playAssignment.gap,
        recognized:!!p.ai.runRecognized,observation_age_s:seen?.ageSeconds??null,
        observed_at_s:seen?.observedAt??null,projected_local_yards:projected?{forward:projectedF,lateral:projectedL}:null,
        pursuit:pursue,target_m:target});
      setIntent(p,`${pursue?'pursue from':'fit'} ${auditGap(gap,side).replaceAll('_',' ')} gap`,
        pursue?'pursue delayed observed runner path':'control assigned gap until a runner threatens it');
      return;
    }
    if (p.info.group === 'DL' && !p.ai.runSupport) {
      if (carrier) {
        p.dv = seek(p, lead(p, carrier, 0.34), 0.98, 20);
        setIntent(p, `close ${gapName(p.ai.gapL, side)} gap`, `redirect from the mesh to carrier ${carrier.slot}`);
      } else {
        const gap = p.ai.gapL;
        const target = at(0.45, gap);
        p.dv = seek(p, target, 0.82, 12);
        setIntent(p, `attack ${gapName(gap, side)} gap`, 'read the backfield and keep shoulders square');
      }
    } else if (p.info.group === 'LB' && !p.ai.runSupport) {
      const readTime = clamp(0.40 - (p.R.PRC ?? p.R.AWR ?? 60) * 0.003, 0.16, 0.35);
      if (!carrier && W.t < readTime) {
        p.dv = seek(p, at(0.85, p.ai.gapL), 0.42, 6);
        setIntent(p, `fit ${gapName(p.ai.gapL, side)} gap`, 'read the mesh before committing downhill');
      } else {
        const target = carrier ? lead(p, carrier, 0.32) : at(0.55, p.ai.gapL);
        p.dv = seek(p, target, 0.98, 19);
        setIntent(p, `fit ${gapName(p.ai.gapL, side)} gap`, carrier ? 'flow downhill to the observed carrier path' : 'close the line of scrimmage and read the mesh');
      }
    } else {
      const support = p.ai.runSupport;
      const isDeep = support ? support === 'deep' : p.slot === 'FS';
      const isOutside = support ? support === 'corner' : p.slot === 'LCB' || p.slot === 'RCB';
      const assignedWR = p.ai.coveredWR;
      // A shell already sampled this actor in this callback. Do not advance its
      // gaze twice or overwrite the first delivered result.
      const supportSeen=cfg.assignments?(assignedFit||shell?seen:observedFrontRunner(p)):null;
      if(!cfg.assignments){
      const visibleRunCue = W.ball.state === 'held' && W.ball.holder === rb && rb.hasBall
        && (rb.speed / YD > 0.35 || offense.some((q) => q.info.group === 'OL' && fOf(q) > 0.05 && q.speed / YD > 0.45));
      if (W.auditDecision) W.auditDecision('run_support_cue', { player_id:p.id,
        runner_id:rb.id, global_cue:visibleRunCue, recognized:!!p.ai.runRecognized,
        carrier_position_m:{...rb.p}, carrier_velocity_mps:{...rb.v} });
      if (visibleRunCue) p.ai.runCueAt ??= W.t;
      if (!p.ai.runRecognized && p.ai.runCueAt != null && W.t - p.ai.runCueAt >= p.ai.runReadDelay) {
        p.ai.runRecognized = true;
        W.event('defensive_run_read', {
          player_id: p.id, role: p.roleKey, observed_at: p.ai.runCueAt,
          reaction_delay_seconds: p.ai.runReadDelay,
        });
      }


      }
      W.auditDecision?.('run_support_observation',{player_id:p.id,estimate:supportSeen,source:cfg.assignments?'memory':'legacy'});
      if(cfg.assignments&&p.ai.runRecognized&&!supportSeen){
        scanForObservation(p);
        // Search from own heading instead of reverting to a receiver that
        // is no longer the responsibility after a recognized run.
        // observedFrontRunner owns gaze toward the last delivered landmark;
        // do not overwrite that independent gaze with body heading here.
        setIntent(p,'reacquire runner','search for the last observed carrier');
        return;
      }
      if (!p.ai.runRecognized || (cfg.assignments&&!supportSeen)) {
        const wrSeen=cfg.assignments&&assignedWR?roleMemory.read(p,assignedWR,'run-wr'):null;
        if (isOutside && assignedWR && (cfg.assignments?wrSeen&&!wrSeen.down:!assignedWR.down)) {
          const position=wrSeen?.position??assignedWR.p;
          const f = (position.x/YD-cfg.los)*dir - 0.45;
          const l = (position.y/YD-cfg.ballY)*dir + p.ai.outsideSign * 0.7;
          p.dv = seek(p, at(f, l), 0.52, 7);
          p.face = Math.atan2(position.y - p.p.y, position.x - p.p.x);
          setIntent(p, 'preserve corner leverage', `key ${assignedWR.slot}; stay outside and read the backfield`);
        } else if (isDeep) {
          p.dv = seek(p, at(8.2, p.ai.snapL * 0.8), 0.30, 5);
          setIntent(p, 'hold safety depth', 'stay high while reading the mesh and offensive line flow');
        } else {
          const supportL = p.slot === 'NB' ? p.ai.snapL * 0.72 : p.ai.snapL * 0.8;
          p.dv = seek(p, at(2.0, supportL), p.slot === 'NB' ? 0.48 : 0.34, 6);
          setIntent(p, 'read run from support alignment', 'key the backfield before triggering downhill');
        }
        return;
      }

      const runnerPosition=supportSeen?.position??rb.p;
      const carrierF=(runnerPosition.x/YD-cfg.los)*dir,carrierL=(runnerPosition.y/YD-cfg.ballY)*dir;
      const separationYards=dist(p.p,runnerPosition)/YD;
      const leverage = clamp((separationYards - 0.55) / 3.4, 0, 1);
      const leadScale = (isDeep ? 0.42 : p.slot === 'NB' ? 0.25 : 0.34) * leverage;
      const pursuit = supportSeen?leadEstimate(supportSeen,leadScale):lead(p,rb,leadScale);
      const leadF = (pursuit.x / YD - cfg.los) * dir;
      const leadL = (pursuit.y / YD - cfg.ballY) * dir;
      let targetF, targetL, fraction, assignment, decision;
      if (isOutside) {
        const onRunSide = p.ai.outsideSign * carrierL > 0;
        const ahead = onRunSide ? 0.9 : 2.4;
        const leverageL = onRunSide ? p.ai.outsideSign * 3.4
          : carrierL * 0.55 + p.ai.outsideSign * 0.8 - carrierL;
        targetF = Math.max(carrierF + ahead * leverage, leadF);
        targetL = carrierL + leverageL * leverage;
        fraction = (onRunSide ? 0.78 : 0.62) + 0.25 * (1 - leverage);
        assignment = onRunSide ? 'outside force and contain' : 'backside cutback contain';
        decision = onRunSide
          ? 'close from outside-in and keep the runner inside'
          : 'stay high and preserve backside leverage on the observed path';
      } else if (isDeep) {
        targetF = Math.max(carrierF + 3.0 * leverage, leadF);
        targetL = carrierL + (carrierL * 0.42 + p.ai.snapL * 0.18 - carrierL) * leverage;
        fraction = 0.72 + 0.25 * (1 - leverage);
        assignment = 'top-down safety pursuit';
        decision = 'maintain depth and close the alley from above the runner';
      } else if (support === 'alley' || (!support && p.slot === 'SS')) {
        const onRunSide = p.ai.outsideSign * carrierL > 0;
        const ahead = onRunSide ? 0.65 : 1.8;
        const leverageL = onRunSide ? p.ai.outsideSign * 1.9 : carrierL * 0.72 - carrierL;
        targetF = Math.max(carrierF + ahead * leverage, leadF);
        targetL = carrierL + leverageL * leverage;
        fraction = 0.82 + 0.17 * (1 - leverage);
        assignment = onRunSide ? 'strong safety alley fill' : 'strong safety cutback fit';
        decision = onRunSide
          ? 'fit inside the corner force and square to the runner'
          : 'scrape across while preserving the cutback angle';
      } else if (support === 'force') {
        const onRunSide = p.ai.outsideSign * carrierL > 0;
        targetF = Math.max(carrierF + (onRunSide ? 0.9 : 2.1) * leverage, leadF);
        targetL = carrierL + p.ai.outsideSign * (onRunSide ? 3.1 : 0.8) * leverage;
        fraction = 0.82 + 0.16 * (1 - leverage);
        assignment = onRunSide ? 'outside force and contain' : 'backside force and cutback fit';
        decision = onRunSide ? 'keep outside leverage and spill the runner inward' : 'close the cutback while protecting the edge';
      } else {
        targetF = Math.max(carrierF + 0.45 * leverage, leadF);
        targetL = carrierL + p.ai.outsideSign * leverage;
        fraction = 0.90 + 0.09 * (1 - leverage);
        assignment = 'nickel force and alley support';
        decision = 'trigger from slot leverage and close the near-side run lane';
      }
      if (leverage < 0.18) {
        assignment = 'close and attempt tackle';
        decision = 'collapse the leverage angle and make contact with the live carrier';
        const toward = unit(runnerPosition.x - p.p.x, runnerPosition.y - p.p.y);
        p.dv = { x: toward.x * p.vmax * 0.99, y: toward.y * p.vmax * 0.99 };
        if(supportSeen)p.dv=beginPursuitApproach(p,supportSeen,p.dv,.99,W.t);
        p.face = Math.atan2(runnerPosition.y - p.p.y, runnerPosition.x - p.p.x);
        setIntent(p, assignment, decision);
        return;
      }
      let target=at(targetF,targetL);
      if(cfg.assignments&&supportSeen){
        const read=runPursuitTarget({position:p.p,speed:p.vmax,estimate:supportSeen,los:cfg.los,direction:dir,leverageTarget:target,initialFraction:fraction,allowEarly:cfg.legalAlignment,lead:pursuitLead(p.R.PUR)});
        target=read.target;fraction=read.fraction;
        W.auditDecision?.('run_pursuit_geometry',{player_id:p.id,source:'delivered_memory',...read});
      }
      p.dv = seek(p, target, fraction, isDeep ? 11 : 16);
      p.face = Math.atan2(runnerPosition.y - p.p.y, runnerPosition.x - p.p.x);
      setIntent(p, assignment, decision);
    }
  }

  function finish(reason, spot) {
    if (terminal) return;
    const physicalReason = reason;
    if (carrier?.team === 'O' && !fumble) ({reason,spot}=establishedOffenseDeadBallRuling(reason,spot,dir));
    else if (carrier) {
      const ruling = adjudicateOwnEndZone({ carrier, reason, spot, wrapSpot: tackle?.wrapSpot,
        direction: carrier.team === 'O' ? dir : -dir, acquisition });
      if (ruling) {
        W.event('own_end_zone_ruling', ruling.event);
        if (ruling.reason === 'touchback') W.event('touchback', { player_id: carrier.id, team: carrier.team,
          spot: ruling.event.spot, basis: ruling.event.basis });
        ({ reason, spot } = ruling);
      }
    }
    terminal = { reason, spot: { x: spot.x / YD, y: clamp(spot.y / YD, 0, FIELD_W_YD) }, time: W.t };
    if (reason === 'safety') {
      W.event('safety', { carrier_id: carrier?.id ?? null, team: (carrier?.team??possession) === 'O' ? 'D' : 'O',
        spot: terminal.spot });
    }
    if (physicalReason === 'tackle' && tackle) {
      carrier.down = true; carrier.pose = POSE.DOWN; carrier.downT = W.t;
      for(const defender of [tackle.tackler,...tackle.assists]){defender.down=true;defender.pose=POSE.DOWN;defender.downT=W.t;}
    }
    for (const engagement of [...W.engagements]) W.disengage(engagement);
    if (W.ball.holder) W.ball.holder = null;
    if(pitch){
      // Do not relocate the physical ball to the official next-snap spot in
      // the final live-play frame. The whistle/terminal already own that spot.
      W.ball.state='dead';
    }else{
      W.ball.state = 'held'; W.ball.x = spot.x; W.ball.y = spot.y; W.ball.z = 0.15;
    }
    W.event('whistle', { reason, ball_spot: terminal.spot });
    if (cfg.assignments) W.livePlayEnded = true;
  }

  function trackForwardProgress() {
    if (!carrier || W.ball.holder !== carrier) return;
    const x = W.ball.x / YD;
    const carrierDir = carrier.team === 'O' ? dir : -dir;
    const f = (x - cfg.los) * carrierDir;
    if (!maxForward || maxForward.direction !== carrierDir || f > maxForward.f) {
      maxForward = { f, x: W.ball.x, y: W.ball.y, direction: carrierDir };
    }
    const boundary = heldBallBoundaryRuling(lastInBounds, W.ball, carrierDir);
    if (boundary) {
      if (boundary.reason === 'touchdown') W.event('touchdown', { carrier_id: carrier.id,
        spot: { x: boundary.spot.x / YD, y: boundary.spot.y / YD } });
      finish(boundary.reason, boundary.spot);
      return;
    }
    lastInBounds = { x: W.ball.x, y: W.ball.y };
    if (acquisition) acquisition = advanceMomentum(acquisition, { x: W.ball.x, vx: carrier.v.x, direction: carrierDir });
    // Crossing the own goal line is not a dead ball; the end line is.
    if ((carrierDir > 0 && x <= -10) || (carrierDir < 0 && x >= 110)) {
      finish('out_of_bounds', W.ball);
      return;
    }
    // Direction belongs to the current possessing player, not the snap offense.
    // Do not apply the snap team's own-goal test again after a turnover.
  }

  // The center holds the ball at the spot until the snap (also through jet
  // motion) and hands it back to the QB under center.
  const centerExchange=createCenterExchange(W,center,qb,{type:'under_center',flightSeconds:.12,dt:DT});
  if (!cfg.resultOnly) record();
  nextRecord = 1 / REC_HZ;
  if (jet) {
    // Same World and clock as the ensuing snap; only the motion receiver moves.
    // No prescribed position or velocity reset at snap. The assigned
    // man defender tracks motion from delayed local observations.
    W.event('jet_motion_start',{player_id:rb.id,position:{x:rb.p.x/YD,y:rb.p.y/YD}});
    while (side*lOf(rb)<-2.5 && W.t<2.5) {
      W.step(DT,p=>{
        if(p===rb){p.dv=seek(p,rbMesh,.9,10);p.face=Math.atan2(p.dv.y,p.dv.x);}
        else if(cfg.legalAlignment&&p.team==='D'&&p.ai.playAssignment?.pre_snap?.kind==='man'){
          const task=p.ai.playAssignment.pre_snap;
          const target=get('O.'+task.target_slot);
          const seen=roleMemory.read(p,target,'pre-snap-man',{maxDistance:24*YD,heading:dir>0?Math.PI:0});
          if(seen){
            const initial=p.ai.snapL??lOf(p);
            p.ai.motionBaseL??=initial;
            const local=(seen.position.y/YD-cfg.ballY)*dir;
            const depth=Math.max(1.5,p.ai.motionDepth??fOf(p));
            p.ai.motionDepth=depth;
            const landmark=at(depth,local);
            p.dv=seek(p,landmark,.65,9);
            p.face=dir>0?Math.PI:0;
            W.auditDecision?.('pre_snap_man_adjustment',{player_id:p.id,target_id:target.id,source:'delivered_memory',target_m:landmark});
          }else p.dv={x:0,y:0};
        }else p.dv={x:0,y:0};
      });
      if(!cfg.resultOnly&&W.t>=nextRecord-1e-9){record();nextRecord+=1/REC_HZ;}
    }
    if(side*lOf(rb)<-2.5 || side*dir*rb.v.y<=0) throw new Error('jet_motion_snap_window_not_reached');
    snapTime=W.t;
    W.event('jet_motion_snap',{player_id:rb.id,position:{x:rb.p.x/YD,y:rb.p.y/YD},
      velocity_mps:{...rb.v},pre_snap_seconds:snapTime});
  }
  const progress = makeLiveProgressTracker({ time: W.t, x: W.ball.x, y: W.ball.y,
    phase: W.ball.state, distance: 0.25 * YD });
  let failureReason = null;
  let stopped = false;
  const live = () => !stopped && !terminal && (W.t < snapTime + HARD_MAX_SECONDS || (tackle && W.t < snapTime + HARD_MAX_SECONDS + 0.5));
  let humanSince = null;
  // The human replaces only the carrier's desired velocity. World applies his
  // own speed, acceleration and cutting limits; the engine resolves contact,
  // tackles, the whistle and the result as for every other player.
  function humanDrive(p) {
    if (!control || p !== rb || carrier !== rb || !handed || !snapped || tackle || fumble || pitchLoose || p.down) return false;
    const stick = control.input?.(W.t);
    if (!stick) return false;
    const m = Math.min(1, Math.hypot(stick.forward, stick.left));
    const k = m > 0 ? m / Math.hypot(stick.forward, stick.left) : 0;
    p.dv = { x: dir * stick.forward * k * p.vmax, y: dir * stick.left * k * p.vmax };
    if (m > 0.05) p.face = Math.atan2(p.dv.y, p.dv.x);
    if (humanSince == null) {
      humanSince = W.t;
      W.event('human_control', { player_id: p.id, role: p.roleKey });
    }
    return true;
  }
  function tick() {
    if (!live()) return false;
    if (!snapped) {
      if(cfg.legalAlignment){
        const alignment=verifySnapAlignment(W.players,{los:cfg.los,ballY:cfg.ballY,dir,formation:cfg.formation});
        W.event('snap_alignment',alignment);
        if(!alignment.legal){failureReason='illegal_offensive_snap_alignment';stopped=true;return false;}
      }
      snapped = true;
      for (const p of W.players) if (p.pose === POSE.STANCE) p.pose = POSE.RUN;
      beginCenterExchange(centerExchange,W);
      W.event('snap', { play_call: cfg.runConcept, front: cfg.front, run_side: cfg.runSide, to: qb.id,
        snap_type: 'under_center', exchange_model: 'center_hands_v1',
        ...(cfg.legalAlignment?{reception_model:'hand_to_hand_v1'}:{}) });
    }
    if (!cfg.legalAlignment && W.ball.state === 'snap' && W.t >= snapArrive) {
      W.ball.state = 'held';
      W.ball.holder = qb;
      W.ball.hand = 'chest';
      center.hasBall = false;
      qb.hasBall = true;
      W.event('snap_receive', { quarterback_id: qb.id });
    }
    if (!pitch && !handed && !tackle && !fumble && W.ball.holder === qb && W.t > snapTime + 0.12 && transferHeldBall(W,qb,rb)) {
      handed = true; carrier = rb; carrierSince = W.t;
      lastInBounds = { x: W.ball.x, y: W.ball.y };
      W.event('handoff', { from: qb.id, to: rb.id });
      setIntent(rb, jet?'press jet sweep perimeter':cfg.runConcept==='power_o'?'press power aiming gap':`press ${RUN_CONCEPT_LABELS[cfg.runConcept]} aiming point`, 'secure handoff and read the first-level front');
    }
    if (pitch && !pitchFlight && !handed && W.ball.holder===qb && W.t-snapTime>=.3) {
      // The QB may only use a delivered estimate and his own release point.
      const seen=roleMemory.read(qb,rb,'pitch-target',{maxDistance:12*YD});
      if (seen && !tackle && !fumble) {
        const from={x:W.ball.x,y:W.ball.y,z:W.ball.z};
        const seconds=.36;
        const aim=leadEstimate(seen,seconds);
        const to={x:aim.x,y:aim.y,z:1.1};
        if((to.x-from.x)*dir < -.1*YD) {
          const flight=solveLaunch(from,to,seconds,AERO.spiral);
          pitchFlight={from,to,at:W.t};
          qb.hasBall=false;
          Object.assign(W.ball,{state:'air',holder:null,hand:'carry',...from,
            vx:flight.vx,vy:flight.vy,vz:flight.vz,k:flight.k});
          W.event('pitch_release',{from:qb.id,to:rb.id,release:{x:from.x/YD,y:from.y/YD,z:from.z},
            aim:{x:to.x/YD,y:to.y/YD,z:to.z},flight_seconds:seconds,source:'memory'});
        }
      }
    }
    const previousPitch=pitchFlight&&!handed&&W.ball.state==='air'?{x:W.ball.x,y:W.ball.y,z:W.ball.z}:null;
    const previousPitchPlayers=previousPitch?new Map(W.players.map(p=>[p.id,{...p.p}])):null;
    tickRunnerLane = rb.ai.lane ?? null;
    const previousLoose=W.ball.state==='loose'?{x:W.ball.x,y:W.ball.y,z:W.ball.z}:null;
    const beforeSnap=cfg.legalAlignment?snapStepBefore(W,qb):null;
    control?.before?.(W, carrier, tackle);
    W.step(DT, (p) => {
      collectingBrains = true;
      try {
        if(repairedContact&&tackle&&(p===tackle.tackler||tackle.assists.includes(p)||p===tackle.carrier)){
          p.dv={...p.v};p.pose=POSE.WRAP;return;
        }
        if (control?.drive && !tackle && snapped && (handed || p.team === 'D') &&
            control.drive(p, W, carrier)) { delete p.ai.pursuitApproach; return; }
        if (humanDrive(p)) return;
        if (cfg.assignments) {
          if (p.down) { p.dv = { x: 0, y: 0 }; return; }
          const phase = `${snapped}:${handed}:${W.ball.state}:${carrier?.id ?? ''}:${!!fumble}:${!!fumbleRecovery}:${!!tackle}`;
          if (!strategicDecisionDue(p, W.t, assignedInterval(p), phase)){refreshPursuitApproach(p,W.t);return;}
          delete p.ai.pursuitApproach;
        }
        p.team === 'O' ? offenseBrain(p) : defenseBrain(p);
      }
      finally { collectingBrains = false; }
    }, sharedSnapshot ? () => {
      callbackEvents.sort((a, b) => JSON.stringify([a.type, a.data]).localeCompare(JSON.stringify([b.type, b.data])));
      for (const event of callbackEvents.splice(0)) originalEvent(event.type, event.data);
      for (const { defender, engagement, rate } of [...pendingSheds.values()].sort((a, b) => a.defender.id.localeCompare(b.defender.id))) {
        if (!W.engagements.includes(engagement)) continue;
        if (!shedDeadlines.has(engagement)) shedDeadlines.set(engagement, hazardDeadline(engagement.t0, rate, shedUniform(engagement)));
        if (W.t >= shedDeadlines.get(engagement)) W.disengage(engagement, defender);
      }
      pendingSheds.clear();
      for(const {engagement,blocker,partner,target} of [...pendingComboReleases.values()].sort((a,b)=>a.blocker.id.localeCompare(b.blocker.id))){
        if(W.engagements.includes(engagement)){
          W.disengage(engagement);
          W.event('combination_climb',{blocker_id:blocker.id,partner_id:partner.id,defender_id:engagement.b.id,second_level_id:target.id});
        }
      }
      pendingComboReleases.clear();
      pendingEngagements.sort((a, b) => a.a.id.localeCompare(b.a.id) || a.b.id.localeCompare(b.b.id));
      for (const { a, b, options } of pendingEngagements.splice(0)) {
        if(b.engaged&&!canCombine(a,b))continue;
        W.engage(a,b,{...options,combination:!!b.engaged});
      }
    } : null);
    if(!terminal&&advanceCenterExchange(centerExchange,W)==='loose'){
      failureReason='unadjudicated_live_loose_snap';stopped=true;return false;
    }
    if(!terminal&&resolvePhysicalSnap(W,qb,beforeSnap)==='loose'){
      failureReason='unadjudicated_live_loose_snap';stopped=true;return false;
    }
    if(pitchFlight&&!handed&&!terminal&&W.ball.state==='loose'&&W.ball.z<=.1+1e-9) {
      recordPitchStatFumble(W,qb.id,{x:pitchFlight.from.x/YD,y:pitchFlight.from.y/YD},
        {x:W.ball.x/YD,y:W.ball.y/YD},'ground_contact');
    }
    if(previousPitch && !handed && !terminal){
      // Sensor measures contact with EVERY player, not just the intended receiver.
      const hits=W.players.filter(p=>p!==qb&&!p.down).map(p=>({p,
        hit:sweptBodyBallContact(previousPitch,W.ball,p,previousPitchPlayers.get(p.id))}))
        .filter(x=>x.hit).sort((a,b)=>a.hit.fraction-b.hit.fraction||a.p.id.localeCompare(b.p.id));
      for(const id of pitchContacts)if(!hits.some(h=>h.p.id===id))pitchContacts.delete(id);
      const first=hits.find(h=>!pitchContacts.has(h.p.id));
      if(W.ball.state==='air'){
        const geometry=W.players.filter(p=>p!==qb&&!p.down&&!p.engaged)
          .map(p=>({p,g:ballCatchGeometry(p,W.ball)})).filter(x=>x.g&&x.g.planar*YD<=.9)
          .sort((a,b)=>a.g.planar-b.g.planar||a.p.id.localeCompare(b.p.id));
        for(const id of pitchCatchAttempts)if(!geometry.some(c=>c.p.id===id))pitchCatchAttempts.delete(id);
        // A real body obstruction can preempt an arm-reach opportunity.
        // Do not let a player catch through a closer physical obstruction.
        const candidates=geometry.filter(c=>!first||first.p===c.p||c.g.planar<first.hit.planar_m/YD)
          .map(c=>{
            const heading=c.p===rb?Math.atan2(qbMesh.y-c.p.p.y,qbMesh.x-c.p.p.x):c.p.h;
            return {...c,seen:roleMemory.ball(c.p,'pitch-flight',{heading})};
          }).filter(c=>c.seen&&!pitchCatchAttempts.has(c.p.id));
        const chosen=candidates[0];
        if(chosen){
          const {p,g,seen}=chosen;
          pitchCatchAttempts.add(p.id);
          const traffic=geometry.filter(c=>c.p.team!==p.team).reduce((best,c)=>Math.max(best,
            clamp(1.8-d2(c.p,p)/YD,0,1.8)),0);
          const chance=receiverAcquisitionChance(p,g.ball_z,traffic),draw=rand();
          W.event('backward_pass_catch_attempt',{player_id:p.id,team:p.team,planar_yards:g.planar,
            reach_yards:g.reach,height_m:g.ball_z,chance,draw,observation_age_s:seen.ageSeconds});
          if(draw<chance){
            handed=true;carrier=p;carrierSince=W.t;possession=p.team;
            if(p.team==='D')
              acquisition=establishPossession({player:p,ball:W.ball,direction:-dir,fromOpponent:true});
            Object.assign(W.ball,{state:'held',holder:p,hand:'carry'});
            lastInBounds={x:W.ball.x,y:W.ball.y};
            p.hasBall=true;p.mode='carry';
            beginPitchGather(p);
            pitchRecovery={player_id:p.id,team:p.team,spot:{x:W.ball.x/YD,y:W.ball.y/YD},kind:'air_acquisition'};
            W.event('pitch_acquisition',{player_id:p.id,from:qb.id,team:p.team,height_m:g.ball_z,
              contact_distance_m:g.planar*YD,reach_m:g.reach*YD,spot:pitchRecovery.spot,source:'memory'});
            if(p.team==='D'){
              recordPitchStatFumble(W,qb.id,{x:pitchFlight.from.x/YD,y:pitchFlight.from.y/YD},pitchRecovery.spot,'opponent_acquisition');
              recordPitchStatRecovery(W,qb.id,pitchRecovery);
            }
          }
        }
        if(!handed&&first){
          const {p,hit}=first;
          pitchContacts.add(p.id);
          const n=unit(hit.x-p.p.x,hit.y-p.p.y);
          const normal=W.ball.vx*n.x+W.ball.vy*n.y;
          Object.assign(W.ball,{x:hit.x,y:hit.y,z:hit.z,state:'loose',holder:null,
            vx:(W.ball.vx-1.4*Math.min(0,normal)*n.x)*.65,
            vy:(W.ball.vy-1.4*Math.min(0,normal)*n.y)*.65,tumble:true});
          pitchLoose=true;
          W.event('pitch_deflection',{player_id:p.id,height_m:hit.z,spot:{x:hit.x/YD,y:hit.y/YD}});
        }
      }
      if(!handed&&W.ball.state==='loose'&&!pitchLoose){
        pitchLoose=true;
        W.event('pitch_loose_ball',{release_player_id:qb.id,spot:{x:W.ball.x/YD,y:W.ball.y/YD}});
      }
    }
    // A backward pass remains live after ground contact or accidental deflection.
    // Separate boundary/possession record; do not reuse the fumble spot restriction.
    if(pitchLoose&&!pitchRecovery&&!terminal){
      const ruling=backwardPassBoundaryRuling(previousLoose??previousPitch??pitchFlight.from,W.ball,dir);
      if(ruling){
        pitchBoundary=ruling;
        if(ruling.reason==='touchback')possession='D';
        W.event('backward_pass_boundary_ruling',ruling);
        finish(ruling.reason,{x:ruling.spot.x*YD,y:ruling.spot.y*YD});
        W.ball.state='dead';
      }
    }
    const liveActor = carrier ?? (W.ball.state === 'loose' ? null : W.ball.holder);
    const currentLivePosition = liveActor
      ? liveActor.p
      : { x: W.ball.x, y: W.ball.y };
    const secondsWithoutProgress = progress.observe({ time: W.t, ...currentLivePosition,
      phase: W.ball.state + ':' + (liveActor?.id ?? '') });
    for (const row of activeBlock.values()) {
      row.minDefF = Math.min(row.minDefF, fOf(row.defender));
      row.maxDefF = Math.max(row.maxDefF, fOf(row.defender));
    }
    // Detect a loose-ball exit before any recovery attempt at the endpoint.
    if(!terminal && fumble && !fumbleRecovery &&
        fumble.fumbler.team==='O' && W.ball.state==='loose') {
      const ruling=looseFumbleBoundaryRuling(previousLoose??fumble.spot,W.ball,fumble.spot,dir);
      if(ruling){
        looseBallRuling={...ruling,fumbler_id:fumble.fumbler.id,forced_by_id:fumble.forcedBy.id};
        W.event('loose_ball_boundary_ruling',looseBallRuling);
        finish('fumble_out_of_bounds',{x:ruling.boundary.x*YD,y:ruling.boundary.y*YD});
        W.ball.state='dead';
      }
    }
    if(!terminal)recoverFumble();
    trackForwardProgress();
    if (!terminal && (!tackle||repairedContact) && carrier) {
      for (const tackler of W.players) {
        if (!carrier) break;
        if (tackler.team === carrier.team || tackler.down || tackler.engaged
            || (tackler.ai.missUntil ?? 0) > W.t) continue;
        if (d2(tackler, carrier) <= tackler.r + carrier.r + ARM_TACKLE_REACH) {
          startTackle(tackler, 'arm_reach');
          if (tackle&&(!repairedContact||tackle.assists.length)) break;
        }
      }
    }
    if (!terminal && tackle && W.t - tackle.t0 >= 0.48) {
      const spot = maxForward || { x: W.ball.x, y: W.ball.y };
      finish('tackle', spot);
    }
    if (!terminal && !tackle && secondsWithoutProgress >= NO_PROGRESS_SECONDS) {
      failureReason = 'live_play_no_progress';
      stopped = true;
      return false;
    }
    if (!cfg.resultOnly && !terminal && W.t >= nextRecord - 1e-9) {
      record();
      nextRecord += 1 / REC_HZ;
    }
    return live();
  }

  let result = null;
  function complete() {
  if (result) return result;
  const failureState = !terminal ? {
    elapsed_seconds: W.t,
    ball: { state: W.ball.state, x_yards: W.ball.x / YD, y_yards: W.ball.y / YD,
      height: W.ball.z, holder_id: W.ball.holder?.id ?? null },
    carrier_id: carrier?.id ?? null,
    last_transition: W.events.at(-1) ?? null,
    active_assignments: W.players.map((p) => ({ player_id: p.id, team: p.team,
      role: p.roleKey, assignment: p.ai.assignment ?? null, decision: p.ai.decision ?? null,
      position: { x_yards: p.p.x / YD, y_yards: p.p.y / YD },
      velocity: { x_yards_per_second: p.v.x / YD, y_yards_per_second: p.v.y / YD },
      pose: p.pose, has_ball: p.hasBall, engaged_with: p.engaged?.id ?? null })),
    active_engagements: W.engagements.map((e) => ({ a: e.a.id, b: e.b.id, since: e.t0 })),
    last_contact_attempt: [...W.events].reverse().find((e) =>
      ['tackle_attempt', 'tackle', 'fumble', 'fumble_recovery'].includes(e.type)) ?? null,
  } : null;
  if (!terminal) {
    for (const engagement of [...W.engagements]) W.disengage(engagement);
    failureReason ??= 'simulation_hard_time_cap';
    W.event('simulation_failure', { reason: failureReason,
      hard_time_limit_seconds: HARD_MAX_SECONDS,
      no_progress_limit_seconds: NO_PROGRESS_SECONDS });
  }
  if (!cfg.resultOnly && (frames.length === 0 || W.t - ((frames.length - 1) / REC_HZ) > 1e-6)) record();
  for (const row of activeBlock.values()) row.end = W.t;
  if (jet) {
    // Native simulation time begins at motion start; public live-play clock at snap.
    for (const event of W.events) {
      event.t -= snapTime;
      if(event.type==='snap_receive'&&event.reception_model==='swept_chest_v1'){
        event.time-=snapTime;
        event.contact_time-=snapTime;
      }
    }
    if (terminal) terminal.time -= snapTime;
  }
  const spot = terminal?.spot ?? null;
  const yardsGained = spot ? (spot.x - cfg.los) * dir : null;
  const blockers = offense.filter((p) => ['OL', 'TE', 'WR','FB'].includes(p.info.group)).map((p) => {
    const rows = blockRows.filter((row) => row.blocker === p);
    const best = rows.map((row) => ({
      defender_id: row.defender.id,
      engaged_seconds: Math.max(0, (row.end ?? W.t) - row.start),
      defender_min_yards_from_los: row.minDefF,
      won: (row.end ?? W.t) - row.start >= 0.24 && row.minDefF >= -0.8,
    })).sort((a, b) => Number(b.won) - Number(a.won) || b.engaged_seconds - a.engaged_seconds)[0] ?? null;
    return { player_id: p.id, role: p.roleKey, won: !!best?.won, engagement: best };
  });
  const trajectories = Object.fromEntries([...samples].map(([id, path]) => [id, path]));
  const topSpeed = W.players.reduce((best, p) => p.topSpeed > best.speed ? { player_id: p.id, speed_mps: p.topSpeed } : best, { player_id: null, speed_mps: 0 });
  const pitchStats=pitchStatFumble(W.events,pitchRecovery,terminal,carrier?.id,dir,possession);
  result = {
    schema_version: 'gridiron.autonomous-inside-zone.v1', mode: 'autonomous', play_call: cfg.runConcept,
    seed: String(cfg.seed), front: cfg.front, run_side: cfg.runSide, direction: dir,
    line_of_scrimmage: cfg.los, ball_y: cfg.ballY, roster, hz: REC_HZ, t0: jet ? -snapTime : 0,
    stride: roster.length * 6 + 6, frames: cfg.resultOnly ? null : frames, trajectories,
    events: W.events,
    terminal: terminal ? { ...terminal, yards_gained: yardsGained, touchdown: terminal.reason === 'touchdown' } : null,
    resolved: !!terminal, carrier_id: carrier?.id ?? null, possession_team: possession,
    ...(looseBallRuling ? {loose_ball_ruling:looseBallRuling} : {}),
    ...(pitchFlight ? {backward_pass:{passer_id:qb.id,recovery:pitchRecovery,boundary:pitchBoundary,statistical_fumble:pitchStats}} : {}),
    fumble: fumble && fumbleRecovery ? {
      fumbler_id: fumble.fumbler.id, forced_by_id: fumble.forcedBy.id,
      fumble_spot: { x: fumble.spot.x / YD, y: fumble.spot.y / YD },
      recovery_team: fumbleRecovery.team, recoverer_id: fumbleRecovery.id,
      returner_id: carrier?.id ?? null,
      recovery_spot: { x: fumbleRecoverySpot.x / YD, y: fumbleRecoverySpot.y / YD },
      dead_ball_spot: terminal?.spot ?? null,
      ...(terminal && carrier ? serializeReturnGeometry({ recoveryX: fumbleRecoverySpot.x / YD,
        deadBallX: terminal.spot.x, direction: dir, carrierTeam: carrier.team })
        : { return_yards: null, return_displacement_yards: null }),
    } : pitchStats,
    failure: terminal ? null : { reason: failureReason ?? 'simulation_hard_time_cap',
      hard_time_limit_seconds: HARD_MAX_SECONDS,
      no_progress_limit_seconds: NO_PROGRESS_SECONDS },
    failure_state: failureState,
    ...(humanSince != null ? { human_control: { player_id: rb.id, role: rb.roleKey, since: humanSince } } : {}),
    tackle_id: terminal?.reason === 'tackle' ? tackle?.tackler.id ?? null : null,
    blockers, topSpeed,
    ...(cfg.assignments ? { diagnostics: { cadence: cadenceRecord(W.players, assignedInterval) } } : {}),
    provenance: {
      execution: 'snap-to-whistle player decisions and ball spot generated by the simulation',
      initial_profiles: 'authored physical archetypes adjusted by declared ratings',
      allowed_decision_inputs: ['declared formation and play call', 'declared front and direction', 'player roles, physical profiles, ratings and snap positions', 'current simulated player and ball state', 'past-only pre-snap velocity'],
      outcome_inputs: [],
    },
  };
  return result;
  }

  return {
    world: W, roster, frames, step: tick, live, result: complete,
    get time() { return W.t; },
    get carrierId() { return carrier?.id ?? null; },
    get handed() { return handed; },
  };
}

function gapName(lateral, side = 1) {
  const relative = lateral * side;
  if (relative < -1.45) return 'backside C';
  if (relative < -0.45) return 'backside A';
  if (relative <= 0.45) return 'play-side A';
  if (relative <= 1.45) return 'play-side B';
  return 'play-side C';
}
