// Autonomous quick passing: slant-flat against Cover 1 and Cover 3.
//
// Same rules as the rushing executor: the play call names routes, protection
// and coverage, but nothing about the result. The quarterback reads live
// separation, throwing lanes and pressure; the ball is launched with the real
// flight model; receivers and defenders contest it from their simulated
// positions. Nothing here imports the historical play director.
import { BALL_R, FIELD_W_YD, G, MU, REC_HZ, YD } from '../constants.js';
import { rng } from '../rng.js';
import { AERO, solveLaunch } from '../ball.js';
import { Player, POSE, World, beginCatchAcquisition, syncHeldBall } from '../world.js';
import { planRatedPass, ratedRelease } from './qb-throw-power.js';
import { createInsideZoneRoster,defensePosition,insideZoneInitialOffsets,RUN_GAP_LATERAL } from '../autonomous-run.js';
import { estimateBallCatchPoint, estimateBallLanding, ObservationMemory, RoleMemory, leadEstimate, pursuitIntercept, pursuitLead, scanForObservation, turnHeadingToward } from './perception.js';
import { routeOffsets } from '../routes.js';
import {legalLineOffsets,verifySnapAlignment,alternatePackageOffset,OFFENSE_FORMATIONS,LAB_DEFENSIVE_FRONTS,defensivePhysicalSlot} from './formation-alignment.js';
import {canCombineBlock,combinationClimb,transferHeldBall,runPursuitTarget,tackleContactKinematics,receiverRestrictionFact,frontFitPursues,snapChestAnchor,snapStepBefore,resolvePhysicalSnap,createCenterExchange,beginCenterExchange,advanceCenterExchange,recordReturnBlock,recordReturnBlockRelease} from './scrimmage-mechanics.js';
import {PERIMETER,perimeterTurn, createRunnerPolicy } from './runner-policy.js';
import {createPossessionRecognizer,possessionRole} from './possession-recognition.js';
import {periodicDue,localDecisionDue,elapsedSince} from './cognition-clock.js';
import {perceivedPressure,pocketLandmark,escapeLandmark} from './qb-pocket.js';
import {createQbThrowAction,advanceQbThrowAction,QB_ACTION_PROXY} from './qb-action.js';
import { validateAssignments } from './assignments.js';
import { engagementHazardUniform, hazardDeadline, footballAwareness, ratedReactionDelay, ratedDecisionInterval, strategicDecisionDue, cadenceRecord } from './retro-cadence.js';
import { recordPitchStatFumble, recordPitchStatRecovery, pitchStatFumble } from './backward-pass-reporting.js';
import { serializeReturnGeometry } from './field-geometry.js';
import { heldBallBoundaryRuling, establishedOffenseDeadBallRuling, looseFumbleBoundaryRuling, backwardPassBoundaryRuling,
  advanceMomentum, establishPossession, adjudicateOwnEndZone } from './carrier-rulings.js';
import { makeLiveProgressTracker } from './live-progress.js';
import { nextRecoveryAttempt, sweptBodyBallContact, ballCatchGeometry, receiverAcquisitionChance } from './contact-attempts.js';

export function pruneExitedContactAttempts(attempted, activePlayerIds) {
  const active = new Set(activePlayerIds);
  for (const playerId of attempted) if (!active.has(playerId)) attempted.delete(playerId);
  return attempted;
}

export function firstUnattemptedContact(candidates, attempted, playerId = (candidate) => candidate.player.id) {
  return candidates.find((candidate) => !attempted.has(playerId(candidate))) ?? candidates[0] ?? null;
}

// Proactive catch attempts require an active receiving assignment. Accidental
// tips off protection players are not a modeled receiving action.
export function receivingAssignmentActive(task, released, engaged = false) {
  return task?.kind === 'route' && !engaged && (!task.check_release || released === true);
}

// Any assigned defender needs a delivered flight cue to intentionally
// contest. Accidental body impacts are handled separately by physics.
export function coverageContestActive(task, recognized) {
  return !task || recognized === true;
}

export function compareBallContact(a, b) {
  return a.planar - b.planar || a.player.id.localeCompare(b.player.id);
}

const MAX_SECONDS = 12; // pre-possession/pass-decision budget
const HARD_MAX_SECONDS = 36; // live returns and loose-ball recovery, matching run executor
const NO_PROGRESS_SECONDS = 3.5;
const DECISION_HZ = 10;
const QB_FIELD_OF_VIEW = 220 * Math.PI / 180;
const DEFENDER_FIELD_OF_VIEW = 190 * Math.PI / 180;
const RECEIVER_FIELD_OF_VIEW = DEFENDER_FIELD_OF_VIEW;
const PLAYER_GAZE_TURN_RATE = 5.5;
const QB_REACTION_DELAY_SECONDS = 0.18;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (x, y) => {
  const n = Math.hypot(x, y);
  return n > 1e-9 ? { x: x / n, y: y / n } : { x: 0, y: 0 };
};

export function passInterferenceContactEligible({ downfieldYards, ballDistanceYards,
  landingDistanceYards, receiverReachYards, closingSpeedMps = null }) {
  return downfieldYards >= 5 && ballDistanceYards >= 2.5
    && landingDistanceYards <= receiverReachYards
    && !(closingSpeedMps != null && closingSpeedMps <= 2.5);
}

export function tackleFinishChance({ tak, btk, strength, closing }) {
  return clamp(0.43 + (tak - btk) * 0.006 + strength * 0.0015 + closing * 0.027, 0.08, 0.92);
}

// A coverage defender can break only on an observed, reachable ball that
// threatens the assigned zone. Man defenders retain their receiver unless
// the estimated catch point is physically reachable before the ball arrives.
export function coverageBallOpportunity({ task, estimate, position, los, ballY, direction, speed }) {
  if (!estimate || !Number.isFinite(estimate.flightSeconds) || estimate.flightSeconds < 0) return false;
  const distance = Math.hypot(estimate.x - position.x, estimate.y - position.y);
  const reach = Math.max(0, speed) * estimate.flightSeconds + 1.5 * YD;
  if (distance > reach) return false;
  if (task.kind !== 'zone') return task.kind === 'man' || task.kind === 'read';
  const f = (estimate.x / YD - los) * direction;
  const l = (estimate.y / YD - ballY) * direction;
  const [f0, f1, l0, l1] = task.bounds;
  return f >= f0 - 3 && f <= f1 + 3 && l >= l0 - 3 && l <= l1 + 3;
}

// Contract defensive slots -> the roster slots the physics front knows.
const DEFENSE_SLOT_MAP = { LEDGE: 'LDE', REDGE: 'RDE', MLB: 'MIKE', WLB: 'WILL' };
const FRONT_TO_ROSTER = { nickel_over: 'nickel', nickel_under: 'nickel', nickel: 'nickel',
  ...Object.fromEntries(Object.entries(LAB_DEFENSIVE_FRONTS).map(([k,v])=>[k,v.roster])) };

const ALLOWED = new Set([
  'seed', 'los', 'dir', 'ballY', 'concept', 'direction', 'front', 'coverage', 'formation', 'legalAlignment',
  'ratingOverrides', 'playerIds', 'massOverrides', 'offenseTeam', 'defenseTeam',
  'assignments', 'behaviorMode', 'playerEvaluationMode', 'resultOnly', 'contestDiagnostics', 'physicsHz', 'unifiedScrimmage', 'snapCadence', 'snapType', 'localPossessionDispatch', 'qbPhysicalAction','runConcept',
]);

function validateConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('scenario must be an object');
  for (const key of Object.keys(input)) {
    if (!ALLOWED.has(key)) throw new TypeError(`unsupported scenario input: ${key}; autonomous plays accept no realized outcome fields`);
  }
  if(input.snapCadence!==undefined&&!['silent','verbal'].includes(input.snapCadence))
    throw new RangeError('invalid snap cadence');
  const cfg = {
    ...(input.snapCadence ? {snapCadence:input.snapCadence} : {}),
    seed: input.seed ?? 'slant-flat-demo-1',
    los: input.los ?? 35,
    dir: input.dir ?? 1,
    ballY: input.ballY ?? FIELD_W_YD / 2,
    concept: input.concept ?? 'slant_flat',
    formation: input.formation ?? 'singleback_11',
    legalAlignment:input.legalAlignment??false,
    direction: input.direction ?? 'right',
    front: input.front ?? 'nickel_over',
    coverage: input.coverage ?? 'cover_1',
    ratingOverrides: input.ratingOverrides ?? {},
    playerIds: input.playerIds ?? {},
    massOverrides: input.massOverrides ?? {},
    offenseTeam: input.offenseTeam ?? 'OFF',
    defenseTeam: input.defenseTeam ?? 'DEF',
    assignments: input.assignments ?? null,
    behaviorMode: input.behaviorMode ?? (input.assignments ? 'retro' : 'detailed'),
    playerEvaluationMode: input.playerEvaluationMode ?? 'legacy_sequential',
    resultOnly: input.resultOnly ?? false,
    contestDiagnostics: input.contestDiagnostics ?? false,
    physicsHz: input.physicsHz ?? 120,
    unifiedScrimmage: input.unifiedScrimmage ?? false,
    localPossessionDispatch: input.localPossessionDispatch ?? (input.unifiedScrimmage===true),
    qbPhysicalAction: input.qbPhysicalAction ?? false,
    snapType: input.snapType ?? 'shotgun',
    runConcept: input.runConcept ?? null,
  };
  if (typeof cfg.resultOnly !== 'boolean') throw new TypeError('resultOnly must be boolean');
  if (typeof cfg.contestDiagnostics !== 'boolean') throw new TypeError('contestDiagnostics must be boolean');
  if (![60, 120, 240].includes(cfg.physicsHz)) throw new RangeError('physicsHz must be 60, 120, or 240');
  if (!['slant_flat', 'assigned'].includes(cfg.concept)) throw new RangeError(`unsupported passing concept: ${cfg.concept}`);
  if(cfg.runConcept!=null&&!['inside_zone','power_o','jet_sweep','pitch'].includes(cfg.runConcept))throw new RangeError('unsupported unified run concept');
  if ((cfg.concept === 'assigned') !== (cfg.assignments != null)) throw new RangeError('assigned concept requires assignments');
  if(typeof cfg.localPossessionDispatch!=='boolean'||cfg.localPossessionDispatch&&!cfg.unifiedScrimmage)throw new RangeError('local possession dispatch requires unified research');
  if(typeof cfg.qbPhysicalAction!=='boolean'||cfg.qbPhysicalAction&&!cfg.localPossessionDispatch)throw new RangeError('physical QB action requires explicit local unified research');
  const designedGive=cfg.unifiedScrimmage&&['handoff','pitch'].includes(cfg.assignments?.offense.QB.action);
  if(cfg.unifiedScrimmage&&(!cfg.assignments||!cfg.legalAlignment||
      cfg.playerEvaluationMode!=='shared_snapshot'||cfg.formation!=='singleback_11'||
      !['nickel_over','nickel'].includes(cfg.front)||
      cfg.snapType!==(designedGive?'under_center':'shotgun')))
    throw new RangeError('unified kernel requires scoped assigned exact-placement 11-personnel nickel shared snapshot');
  if (cfg.assignments) validateAssignments(cfg.assignments, { executable: true,
    ...(designedGive?{family:'run',concept:cfg.runConcept??'inside_zone'}:{}) });
  if(cfg.unifiedScrimmage&&Object.values(cfg.assignments.offense).some(t=>t.screen_release))
    throw new RangeError('unified screen release not yet supported');
  if (!OFFENSE_FORMATIONS.includes(cfg.formation)) throw new RangeError('unsupported pass formation');
  // Split defenders read possession with unified's recognizer, so split runs
  // play-action; the frozen v0 unified comparison stays as it was.
  if(cfg.assignments?.offense.QB.play_action&&cfg.unifiedScrimmage&&!cfg.localPossessionDispatch)throw new RangeError('play-action requires unified local cognition');
  if (cfg.assignments?.offense.QB.rpo_read && (cfg.formation!=='singleback_11'||cfg.playerEvaluationMode!=='shared_snapshot'))
    throw new RangeError('RPO requires assigned 11 shared snapshot');
  if (!['retro', 'detailed'].includes(cfg.behaviorMode)) throw new RangeError('unsupported behavior mode');
  if (!['legacy_sequential', 'shared_snapshot'].includes(cfg.playerEvaluationMode)) {
    throw new RangeError('unsupported player evaluation mode');
  }
  if (cfg.direction !== 'left' && cfg.direction !== 'right') throw new RangeError('direction must be left or right');
  if (!FRONT_TO_ROSTER[cfg.front]) throw new RangeError(`unsupported passing front: ${cfg.front}`);
  if (cfg.coverage !== 'cover_1' && cfg.coverage !== 'cover_3') throw new RangeError(`unsupported coverage: ${cfg.coverage}`);
  if (!Number.isFinite(cfg.los) || cfg.los <= 0 || cfg.los >= 100) throw new RangeError('los must be inside the playable field');
  if (cfg.dir !== 1 && cfg.dir !== -1) throw new RangeError('dir must be 1 or -1');
  if (!Number.isFinite(cfg.ballY) || cfg.ballY < 1 || cfg.ballY > FIELD_W_YD - 1) throw new RangeError('ballY must be inside the field');
  return cfg;
}

// The passing contract names defensive slots LEDGE/REDGE/MLB/WLB; the shared
// physics roster aligns LDE/RDE/MIKE/WILL. Translate any per-slot input so the
// caller keeps using one vocabulary.
function toRosterKeys(map,front) {
  const out = {};
  for (const [key, value] of Object.entries(map)) {
    const [team, slot] = key.split('.');
    if (team === 'D') {
      out[`D.${LAB_DEFENSIVE_FRONTS[front]?defensivePhysicalSlot(front,slot):DEFENSE_SLOT_MAP[slot] ?? slot}`] = value;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function createPassRoster(options = {}) {
  const cfg = validateConfig(options);
  const rosterFront = FRONT_TO_ROSTER[cfg.front];
  const roster = createInsideZoneRoster({
    seed: cfg.seed, front: rosterFront, runSide: cfg.direction, formation:cfg.formation,
    ratingOverrides: toRosterKeys(cfg.ratingOverrides,cfg.front), massOverrides: toRosterKeys(cfg.massOverrides,cfg.front),
    playerIds: toRosterKeys(cfg.playerIds,cfg.front),
  });
  // Re-key defensive identities onto the contract slots (LEDGE, MLB, ...).
  const inverse = Object.fromEntries(Object.entries(LAB_DEFENSIVE_FRONTS[cfg.front]?.slots??DEFENSE_SLOT_MAP).map(([contract, rosterSlot]) => [rosterSlot, contract]));
  return roster.map((info) => {
    const slot = info.team === 'D' ? (inverse[info.slot] ?? info.slot) : info.slot;
    const roleKey = `${info.team}.${slot}`;
    return { ...info, physical_slot:info.slot,slot, roleKey, name: `${info.team === 'O' ? cfg.offenseTeam : cfg.defenseTeam} ${slot}` };
  });
}

export function isIneligibleOffensivePassCatcher(player) {
  return player.team === 'O' && player.info.group === 'OL';
}

/**
 * Simulate one quick-pass snap. Returns the same prospective record shape as
 * the rushing executor so the Stage One result adapter treats both identically.
 */
export function simulatePassPlay(options = {}) {
  return passTicks(options, null).next().value;
}

// Batch and human-controlled play execute the same physics and rulings.
export function startLivePass(options, control) {
  const ticks = passTicks(options, control ?? { before() {}, drive() {} });
  let cursor = ticks.next();
  if(cursor.done)throw new Error('Live pass ended before its first physics step');
  const { world, roster, frames } = cursor.value;
  return { world, roster, frames, get time() { return world.t; },
    live() { return !cursor.done; },
    step() { if (!cursor.done) cursor = ticks.next(); return !cursor.done; },
    result() { if (cursor.done) return cursor.value; }
  };
}
function* passTicks(options, control) {
  const cfg = validateConfig(options);
  const rand = rng(cfg.seed);
  const sharedSnapshot = cfg.playerEvaluationMode === 'shared_snapshot';
  const rosterInfo = createPassRoster(cfg);
  const W = new World(rand);
  const originalEvent = W.event.bind(W);
  const pendingCallbackEvents = [];
  let collectingCallbackEvents = false;
  const stableEventValue = (value) => {
    if (Array.isArray(value)) return `[${value.map(stableEventValue).join(',')}]`;
    if (value && typeof value === 'object') return `{${Object.keys(value).sort()
      .map((key) => `${JSON.stringify(key)}:${stableEventValue(value[key])}`).join(',')}}`;
    return JSON.stringify(value);
  };
  W.event = (type, data = {}) => {
    if (sharedSnapshot && collectingCallbackEvents) pendingCallbackEvents.push({ type, data });
    else originalEvent(type, data);
  };
  const physicsDt = 1 / cfg.physicsHz;
  const dir = cfg.dir;
  const side = cfg.direction === 'left' ? 1 : -1; // concept side in local lateral yards
  const at = (f, l) => ({ x: (cfg.los + dir * f) * YD, y: (cfg.ballY + dir * l) * YD });
  const fOf = (p) => (p.p.x / YD - cfg.los) * dir;
  const lOf = (p) => (p.p.y / YD - cfg.ballY) * dir;
  // A route point past the end line is out of bounds. Every
  // called route point stops one yard inside it; historical engines are pinned separately.
  const routeEndF = (dir > 0 ? 109 : -9) * dir - cfg.los * dir;
  const routeAt = (f, l) => at(Math.min(f, routeEndF), l);
  // The same limit for a defender's coverage point: a zone landmark or a man pursuit point.
  const inEndLine = (pt) => (pt.x / YD - cfg.los) * dir > routeEndF
    ? { ...pt, x: (cfg.los + dir * routeEndF) * YD } : pt;
  const d2 = (a, b) => dist(a.p, b.p);

  // A call supplies responsibilities, not a second executor. The only
  // formation-specific difference here is the pre-snap alignment.
  const designedGive=cfg.unifiedScrimmage&&['handoff','pitch'].includes(cfg.assignments?.offense.QB.action);
  const runOffsets=cfg.unifiedScrimmage&&cfg.snapType==='under_center'
    ?insideZoneInitialOffsets({front:FRONT_TO_ROSTER[cfg.front],runSide:cfg.direction,formation:cfg.formation}):null;
  const formation = (info) => {
    if(runOffsets&&!(cfg.runConcept==='jet_sweep'&&info.slot==='WR3')&&!(cfg.runConcept==='pitch'&&info.slot==='RB'))
      return runOffsets[info.team+'.'+info.physical_slot];
    const slot = info.slot;
    if (info.team === 'O') {
      // Jet motion crosses 0.87 yd behind the QB, who is now under the center at -1.1 yd.
      if(cfg.unifiedScrimmage&&cfg.runConcept==='jet_sweep'&&slot==='WR3')return {f:-1.97,l:-side*8};
      if(cfg.unifiedScrimmage&&cfg.runConcept==='pitch'&&slot==='RB')return {f:-5.2,l:side*2.6};
      const alternate=alternatePackageOffset(cfg.formation,slot,side,true);
      if(alternate)return alternate;
      if (slot === 'QB') return { f: -5.2, l: 0 };
      if (slot === 'RB') return { f: -5.6, l: -side * 1.5 };
      if (slot === 'LT') return { f: -0.28, l: 2.25 };
      if (slot === 'LG') return { f: -0.28, l: 1.12 };
      if (slot === 'C') return { f: -0.28, l: 0 };
      if (slot === 'RG') return { f: -0.28, l: -1.12 };
      if (slot === 'RT') return { f: -0.28, l: -2.25 };
      if (slot === 'TE') return { f: -0.35, l: side * 3.6 };
      if (slot === 'WR1') return { f: -0.65, l: -side * 17 };
      if (slot === 'WR2') return { f: -0.65, l: side * 17 };
      if (cfg.formation==='singleback_12') return {f:-.35,l:-side*3.6};
      if (cfg.formation==='two_back_21') return {f:-5.6,l:side*1.5};
      return { f: -0.65, l: side * 6.6 }; // WR3 alignment slot
    }
    const rosterSlot = info.slot;
    if(LAB_DEFENSIVE_FRONTS[cfg.front]&&!['LCB','RCB'].includes(rosterSlot)){
      return defensePosition(info.physical_slot,info.group,FRONT_TO_ROSTER[cfg.front],side);
    }
    if (['LDE', 'REDGE', 'LEDGE'].includes(rosterSlot)) return { f: 0.72, l: rosterSlot === 'LEDGE' || rosterSlot === 'LDE' ? -side * 3.6 : side * 3.6 };
    if (rosterSlot === 'LDT') return { f: 0.4, l: 1.15 };
    if (rosterSlot === 'RDT') return { f: 0.4, l: -1.15 };
    if (rosterSlot === 'MIKE' || rosterSlot === 'MLB') return { f: 4.4, l: 0 };
    if (rosterSlot === 'WILL' || rosterSlot === 'WLB') return { f: 4.2, l: -side * 3.2 };
    if (rosterSlot === 'NB') return { f: 5.4, l: side * 6.6 };
    if (rosterSlot === 'LCB') return { f: 6.6, l: -side * 17 };
    if (rosterSlot === 'RCB') return { f: 6.6, l: side * 17 };
    if (rosterSlot === 'SS') return { f: 8.4, l: -side * 2.5 };
    if (rosterSlot === 'FS') return { f: 13.2, l: side * 1.5 };
    throw new Error(`unsupported defensive slot in the pass formation: ${rosterSlot}`);
  };

  const legalOffsets=cfg.legalAlignment?legalLineOffsets(cfg.formation,Object.fromEntries(rosterInfo.filter(p=>p.team==='O').map(p=>[p.slot,formation(p)]))):null;
  const offense = [];
  const defense = [];
  const roster = [];
  const byRole = new Map();
  for (const info of rosterInfo) {
    const p = W.add(new Player(info, info.team, info.slot));
    p.roleKey = info.roleKey;
    const authoredSpot = info.team==='O'&&legalOffsets?legalOffsets[info.slot]:formation(info);
    const spot = info.team === 'D'
      ? { ...authoredSpot, f: Math.min(authoredSpot.f, routeEndF) } : authoredSpot;
    p.ai.routeStart = spot;
    p.p = { x: at(spot.f, spot.l).x, y: at(spot.f, spot.l).y };
    p.h = info.team === 'O' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI : 0);
    const blockRating = info.team === 'O' ? (runBlocks(p)?(p.R.RBK??60):(p.R.PBK ?? p.R.RBK ?? 60)) : (p.R.BSH ?? Math.max(p.R.PMV ?? 50, p.R.FMV ?? 50));
    p.engageMul = (0.75 + (0.5 * ((blockRating ?? 60) - 50)) / 50) * (0.8 + 0.2 * (p.R.STR ?? 60) / 80);
    p.ai.assignment = 'align';
    p.ai.decision = 'read snap';
    if (cfg.assignments) {
      const task = cfg.assignments[info.team === 'O' ? 'offense' : 'defense'][p.slot];
      if (!task) throw new RangeError(`missing pass assignment for ${info.team}.${p.slot}`);
      p.ai.playAssignment = task;
      W.event('assignment_executed', { player_id: p.id, role: p.roleKey, task });
    }
    p.ai.nextDecision = 0;
    byRole.set(info.roleKey, p);
    (info.team === 'O' ? offense : defense).push(p);
    roster.push({ id: p.id, team: p.team, slot: p.slot, roleKey: p.roleKey,
      ...(cfg.formation!=='singleback_11'||cfg.legalAlignment?{personnel_position:info.role,physical_slot:info.physical_slot}: {}) });
  }
  const get = (key) => byRole.get(key);
  const qb = get('O.QB'), rb = get('O.RB'), te = get('O.TE');
  const z = get('O.WR2') ?? get('O.WR3');
  const slotRec = get('O.WR3') ?? get('O.WR2');
  const xRec = get('O.WR1');
  const center = get('O.C');
  // A man defender knows the public alignment of his assigned receiver at
  // the snap. Freeze that landmark once; it is not a live opponent read.
  // Keep defensive depth while shifting laterally to reacquire an occluded
  // receiver. Do not expose the receiver's private route or future position.
  if (cfg.assignments) for (const defender of defense) {
    const declared=cfg.assignments.defense[defender.slot];
    const task=cfg.unifiedScrimmage?(declared?.pre_snap??declared):declared;
    if(task?.kind!=='man')continue;
    const receiver=get(`O.${task.target_slot}`);
    if(!receiver)throw new Error('man assignment receiver missing');
    defender.ai.manInitialLandmark={...receiver.ai.routeStart};
  }
  const lastSeenMemory = new ObservationMemory({ reactionDelaySeconds: cfg.assignments ? ratedReactionDelay(footballAwareness(qb), QB_REACTION_DELAY_SECONDS) : QB_REACTION_DELAY_SECONDS });
  const routeReceivers = cfg.assignments ? offense.filter((p) => cfg.assignments.offense[p.slot].kind === 'route') : [z, slotRec, rb];
  const qbObservationTargets = [...new Set([...routeReceivers, ...defense].filter(Boolean))];
  // The QB's own copy of the called routes, built once before the snap from
  // the call and each route runner's alignment. He never reads a receiver's
  // route progress or current target.
  const calledRoutes = new Map(cfg.assignments ? routeReceivers.map((p) => {
    const start = p.ai.routeStart;
    return [p.id, [at(start.f, start.l), ...routeOffsets(cfg.assignments.offense[p.slot].route, start.l || side)
      .map(([f, l]) => routeAt(start.f + f, start.l + l))]];
  }) : []);
  const defenderBallObservations = new Map();
  const receiverBallObservations = new Map();
  const roleMemory = new RoleMemory(W, { maxDistance: 55 * YD, independentClock:cfg.localPossessionDispatch });
  const qbSensorClock={},qbGazeClock={},receiverGazeClocks=new Map();
  qb.ai.gazeHeading = dir > 0 ? 0 : Math.PI;
  let observedDefenderBallPredictions = 0;
  let observedReceiverBallPredictions = 0;
  const ballAtSnap = at(0, 0);
  Object.assign(W.ball, { x: ballAtSnap.x, y: ballAtSnap.y, z: 0.15, state: 'held', holder: center, hand: 'chest' });
  center.hasBall = true;

  // Run blocking is the player's own called job: a zone track, a pull, an RPO
  // track or a named run target. Grip strength and the shed rule both use it.
  function runBlocks(p) {
    const task = p.team === 'O' && cfg.unifiedScrimmage ? cfg.assignments?.offense[p.slot] : null;
    return !!task && (['zone_block', 'pull_block'].includes(task.kind) || task.rpo_track != null || !!task.target_slot);
  }

  const setIntent = (p, assignment, decision) => {
    if (p.ai.assignment === assignment && p.ai.decision === decision) return;
    p.ai.assignment = assignment;
    p.ai.decision = decision;
    W.event('decision', { player_id: p.id, role: p.roleKey, assignment, decision });
  };
  const seek = (p, target, fraction = 1, decel = 8) => {
    const dx = target.x - p.p.x, dy = target.y - p.p.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.04) return { x: 0, y: 0 };
    const speed = Math.min(p.vmax * fraction, Math.sqrt(2 * decel * d));
    return { x: dx / d * speed, y: dy / d * speed };
  };
  // Route/coverage goals are not a physical wall. Limit outward desired speed
  // before the boundary using the existing traction and athlete braking limits,
  // including locomotion response and one physics tick. Refresh this limit
  // between tactical decisions without changing the chosen target.
  // Do not change positions, actual velocities, or contact forces.
  const fieldSteering = new Map();
  const seekInField = (p, target, fraction, decel) => {
    const desired = seek(p, target, fraction, decel);
    if (cfg.assignments) fieldSteering.set(p, desired);
    return desired;
  };
  const constrainFieldSteering = (p) => {
    const command = fieldSteering.get(p);
    if (!command || p.down || p.engaged || p.hasBall ||
        (tackle && (p===tackle.tackler || p===tackle.carrier || tackle.assists?.includes(p)))) return;
    const brake = Math.min(MU * G, p.alat * 0.8);
    const delay = 0.12 + physicsDt;
    const end = (cfg.los + dir * routeEndF) * YD;
    const remaining = (end - p.p.x) * dir;
    const forwardLimit = brake * (Math.sqrt(delay * delay + 2 * Math.max(0, remaining) / brake) - delay);
    const outward = dir * p.v.x;
    if (outward > 0 && outward * (delay + Math.hypot(p.v.x, p.v.y) / (2 * brake)) >= remaining) {
      p.dv = { x: 0, y: 0 };
    } else p.dv = { ...command, x: dir * Math.min(dir * command.x, forwardLimit) };
  };
  const lead = (p, q, scale = 0.32) => ({ x: q.p.x + q.v.x * scale, y: q.p.y + q.v.y * scale });

  // ------------------------------------------------------- block bookkeeping
  const blockRows = [];
  const activeBlock = new Map();
  const originalEngage = W.engage.bind(W);
  const originalDisengage = W.disengage.bind(W);
  // Shared physical contact and recovery, as in the split run executor: a
  // failed tackler is eligible again when his stumble ends, one defender can
  // join a wrap, and wrapped players take no new block or locomotion intent.
  // The frozen unified v0 and ordinary pass controls keep their behavior.
  const repairedContact=!!cfg.localPossessionDispatch;
  W.engage = (a, b, options = {}) => {
    if(repairedContact&&W.wraps.some(w=>[w.tackler,w.carrier].includes(a)||[w.tackler,w.carrier].includes(b)))return;
    const before = a.engaged || b.engaged;
    const added = originalEngage(a, b, options);
    if ((options.combination ? added : !before) && a.engaged === b && a.team !== b.team) {
      if(cfg.legalAlignment&&(options.returnEscort||a.team==='D')){
        recordReturnBlock(W,a,b);
        return;
      }
      const blocker = a.team === 'O' ? a : b;
      const target = blocker === a ? b : a;
      if (options.combination) W.event('combination_block', { blocker_ids: [before.id, a.id].sort(), defender_id: b.id });
      W.event('contact', { player_id: blocker.id, opponent_id: target.id });
      if (blocker.team === 'O') {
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

  // ------------------------------------------------------------- assignments
  const linemen = offense.filter((p) => ['LT', 'LG', 'C', 'RG', 'RT'].includes(p.slot));
  for (const p of offense) {
    const task = cfg.assignments?.offense[p.slot];
    if (task?.kind === 'route') setIntent(p, `run ${task.route} route`, task.check_release ? 'check protection before releasing' : 'follow route landmarks');
    else if (task?.kind === 'block') setIntent(p, `pass set ${p.slot}`, 'protect the pocket');
    else if (linemen.includes(p)) setIntent(p, `pass set ${p.slot}`, 'protect the inside lane and pick up the nearest rusher');
    else if (p === te) setIntent(p, 'protect the edge', 'set on the edge rusher before releasing');
    else if (p === rb) setIntent(p, 'check protection then checkdown', 'scan the rush before releasing to the checkdown');
    else if (p === qb) setIntent(p, 'take the snap and drop', 'read separation and pressure after the drop');
    else if (p === z) setIntent(p, 'run the slant', 'stem vertically then break inside on the first read');
    else if (p === slotRec) setIntent(p, 'run the flat', 'release outside and work to the flat as the second read');
    else setIntent(p, 'clear out the backside', 'hold the backside safety with a vertical stem');
  }

  const manAssign = new Map();
  const zoneAssign = new Map();
  const coverageRole = (slot) => ({ LCB: 'left corner', RCB: 'right corner', NB: 'nickel', SS: 'strong safety', FS: 'free safety' })[slot] ?? slot;
  if (cfg.coverage === 'cover_1') {
    manAssign.set('LCB', xRec);
    manAssign.set('RCB', z);
    manAssign.set('NB', slotRec);
    manAssign.set('MIKE', rb);
    manAssign.set('WILL', te);
    for (const p of defense) {
      const target = manAssign.get(p.slot);
      if (target) setIntent(p, `cover ${target.slot} man`, 'mirror the receiver and stay over the top of the route');
      else if (p.slot === 'SS') setIntent(p, 'rob the intermediate middle', 'read the quarterback and drive on the throw');
      else if (p.slot === 'FS') setIntent(p, 'play the deep middle', 'stay behind every route until the ball is thrown');
      else setIntent(p, 'rush the passer', 'win your gap and get to the quarterback');
    }
  } else {
    zoneAssign.set('LCB', { depth: 12.5, l: -side * 17 });
    zoneAssign.set('RCB', { depth: 12.5, l: side * 17 });
    zoneAssign.set('FS', { depth: 15, l: -side * 3 });
    zoneAssign.set('NB', { depth: 6.5, l: side * 9 });
    zoneAssign.set('SS', { depth: 7.0, l: -side * 7 });
    zoneAssign.set('MIKE', { depth: 6.0, l: 0 });
    zoneAssign.set('WILL', { depth: 5.0, l: -side * 12 });
    for (const p of defense) {
      const zone = zoneAssign.get(p.slot);
      if (zone) setIntent(p, `cover the ${coverageRole(p.slot)} zone`, 'carry the zone landmark and break on the throw');
      else setIntent(p, 'rush the passer', 'win your gap and get to the quarterback');
    }
  }
  if (cfg.assignments) {
    for (const p of defense) {
      const task = cfg.assignments.defense[p.slot];
      const description = task.kind === 'man' ? `cover ${task.target_slot} man` :
        task.kind === 'zone' ? 'cover assigned zone' : task.kind === 'rush' ? 'rush the passer' : 'read the play';
      setIntent(p, description, 'execute assigned responsibility');
    }
  }

  // ---------------------------------------------------------------- runtime
  const samples = new Map(roster.map((r) => [r.id, []]));
  const frames = [];
  let nextRecord = 0;
  let snapped = false, received = false, handedOff = false;
  let carrier = null, carrierSince = null;
  let possession = 'O';
  let throwInfo = null;
  let resolveAttempt = null;
  let throwSequence = 0;
  let currentThrowDiagnostics = null;
  let activeContactOpportunities = new Map();
  let activePhysicalOpportunities = new Map();
  let attemptedReceiverContacts = new Set();
  let attemptedDefenderContacts = new Set();
  const attemptedBodyTips=new Set();
  let currentPhysicalOpportunityId = null;
  let physicalOpportunitySequence = 0;
  const contestDiagnostics = cfg.contestDiagnostics ? { throws: [], by_player: {} } : null;
  let sack = null, tackle = null, terminal = null, fumble = null, fumbleRecovery = null;
  let pitchFlight=null,pitchRecovery=null,pitchBoundary=null;
  // Where and how a defender or a recoverer gained possession (own-end-zone rulings).
  let acquisition = null;
  const fumbleRecoveryAttempts = new Set();
  let looseBallRuling = null;
  let pendingPass = null, pendingThrowaway = false;
  // Candidate only: admitted local unified scrimmage. The ordinary and
  // frozen v0 executors retain their original release path.
  let qbAction=null, qbActionIntent=null, qbActionContact=false;
  // Play-action ball ride, set at the fake (see paRidePose below).
  let paRide=null;
  if(cfg.qbPhysicalAction||cfg.assignments?.offense.QB.play_action)W.deferHeldBallPose=b=>
    cfg.qbPhysicalAction&&!!qbAction&&b.holder===qb&&!qb.down&&!terminal&&!carrier||paRidePose(b);
  const pendingSackCandidates = new Set();
  const pendingBlockRequests = new Map();
  const pendingShedRequests = new Map();
  const pendingFumbleEngagements = new Map();
  const pendingScreenReleases = new Map();
  const pendingComboReleases=new Map();
  let tickEngagementSnapshot = null;
  let fumbleRecoverySpot = null;
  let passInterference = null;
  let maxForward = null;
  let lastInBounds = { x: ballAtSnap.x, y: ballAtSnap.y };
  let interceptionPossession = null;
  let dropDepth = -7.6;
  const rpo = cfg.assignments?.offense.QB.rpo_read;
  const runConcept=cfg.unifiedScrimmage&&designedGive?(cfg.runConcept??'inside_zone'):null;
  const runRunner=runConcept?get(`O.${cfg.assignments.offense.QB.target_slot}`):rb;
  const pitch=runConcept==='pitch',jet=runConcept==='jet_sweep';
  const playAction=cfg.assignments?.offense.QB.play_action;
  const mesh = rpo || designedGive || playAction;
  let rpoChoice=null,rpoKeyEstimate=null,rpoGaze=null;
  const rpoQbMesh=cfg.snapType==='under_center'?jet?at(-1.97,0):at(pitch?-2.4:-3.05,side*.18):at(-5.1,side*.15);
  const rpoRbMesh=cfg.snapType==='under_center'?(pitch?at(-4.5,side*8):jet?at(-1.97,side*10):at(-2.72,-side*.12)):at(-5.1,-side*.25);
  const meshPending=()=>!!mesh&&rpoChoice===null;
  // Play-action ball ride, play-action snaps only. At the fake the
  // quarterback reaches the ball toward the back's chest point, but never
  // past his own arm reach: the horizontal length of
  // QB_ACTION_PROXY.extension, the repo's hand-extension point (about
  // .45 m). The ball stays in his hands the whole time. It rides in the
  // back's belly while the reached point is inside the back's body and the
  // existing earliest-throw time (fake + .35 s) has not come, then he pulls
  // it back to his chest from within that reach. No transfer and no
  // possession event, so defenders get only what they see. The one new
  // event marks the ride end. The hand point is kept relative to the
  // quarterback's position and moves at the existing QB action proxy
  // speeds (extension 6 m/s, recovery 3.5 m/s). Posed after locomotion,
  // from World.ballStep. Any loss of control (sack, contact, release) ends
  // the ride at the ordinary pose.
  const paReach=Math.hypot(QB_ACTION_PROXY.extension.x,QB_ACTION_PROXY.extension.y);
  function paRidePose(b){
    if(!paRide||paRide.phase==='done')return false;
    if(b.holder!==qb||!qb.hasBall||qb.down||terminal||carrier){paRide.phase='done';return false;}
    // The back's chest point, relative to the quarterback, cut to his reach.
    let rx=rb.p.x+Math.cos(rb.h)*rb.r*.6-qb.p.x,ry=rb.p.y+Math.sin(rb.h)*rb.r*.6-qb.p.y;
    const rn=Math.hypot(rx,ry);if(rn>paReach){rx*=paReach/rn;ry*=paReach/rn;}
    const inBelly=Math.hypot(qb.p.x+rx-rb.p.x,qb.p.y+ry-rb.p.y)<=rb.r;
    const ride=W.t<paRide.until&&!rb.down&&inBelly;
    if(paRide.phase!=='recover'&&!ride){paRide.phase='recover';W.event('play_action_ride_end',{player_id:qb.id,runner_id:rb.id,mesh_distance_m:d2(qb,rb)});}
    const target=paRide.phase==='recover'
      ?{x:Math.cos(qb.h)*qb.r*.6,y:Math.sin(qb.h)*qb.r*.6,z:1.05}
      :{x:rx,y:ry,z:1.05};
    const h=paRide.hand,speed=paRide.phase==='recover'?QB_ACTION_PROXY.recovery_mps:QB_ACTION_PROXY.extension_mps;
    const dx=target.x-h.x,dy=target.y-h.y,dz=target.z-h.z,n=Math.hypot(dx,dy,dz),step=Math.min(n,speed*physicsDt);
    if(n>1e-9){h.x+=dx*step/n;h.y+=dy*step/n;h.z+=dz*step/n;}
    if(paRide.phase==='recover'&&n<=speed*physicsDt+1e-9){paRide.phase='done';syncHeldBall(b);return true;}
    if(paRide.phase==='extend'&&n<=speed*physicsDt+1e-9)paRide.phase='ride';
    const px=b.x,py=b.y,pz=b.z;
    b.x=qb.p.x+h.x;b.y=qb.p.y+h.y;b.z=h.z;
    b.vx=(b.x-px)/physicsDt;b.vy=(b.y-py)/physicsDt;b.vz=(b.z-pz)/physicsDt;b.rot=qb.h;
    return true;
  }
  const zoneTrack=p=>{
    const task=cfg.assignments?.offense[p.slot];
    if(task?.kind==='zone_block')return RUN_GAP_LATERAL[task.track_gap]*side;
    return task?.rpo_track??null;
  };
  const blockingTask=p=>{
    const task=cfg.assignments?.offense[p.slot];
    return cfg.unifiedScrimmage&&(zoneTrack(p)!=null||['block','pull_block'].includes(task?.kind)&&task.target_slot);
  };
  const catches = [];

  function record(at = W.t) {
    const f = new Float32Array(roster.length * 6 + 6);
    let o = 0;
    for (const p of W.players) {
      f[o++] = p.p.x / YD; f[o++] = p.p.y / YD; f[o++] = p.h;
      f[o++] = p.speed; f[o++] = p.down ? POSE.DOWN : repairedContact&&p.stumble>0&&p.pose!==POSE.WRAP?POSE.STUMBLE:p.pose; f[o++] = p.hasBall ? 1 : 0;
      samples.get(p.id).push({
        t: at, x: p.p.x / YD, y: p.p.y / YD, vx: p.v.x / YD, vy: p.v.y / YD,
        heading: p.h, speed: p.speed / YD, hasBall: p.hasBall,
        assignment: p.ai.assignment, decision: p.ai.decision,
        target_id: p.ai.targetId ?? null,
        engaged_with: p.engaged?.roleKey ?? null,
      });
    }
    const b = W.ball;
    f[o++] = b.x / YD; f[o++] = b.y / YD; f[o++] = b.z;
    f[o++] = b.spin;
    f[o++] = b.state === 'air' ? Math.atan2(b.vy, b.vx) : b.rot || 0;
    f[o++] = b.state === 'air' ? Math.atan2(b.vz, Math.hypot(b.vx, b.vy)) : 0;
    frames.push(f);
  }

  const visible = (p) => p.team === possession ? offense : defense;

  function protectionThreat(q) {
    if (q.down) return false;
    if (q.info.group === 'DL') return true;
    // Recognize a rusher from movement and position, not the defensive call.
    return fOf(q) <= 1.5 && (q.v.x * dir < -0.25 || d2(q, qb) < 3.2 * YD);
  }

  function rankBlockTargets(p,localRunPhase=null) {
    const engagedAtTick = (q) => tickEngagementSnapshot?.has(q.id)
      ? tickEngagementSnapshot.get(q.id) : q.engaged;
    const area = cfg.assignments?.offense[p.slot]?.protection_area;
    if (cfg.assignments) {
      const track=cfg.unifiedScrimmage?((localRunPhase!==null||meshPending()||rpoChoice==='give')?zoneTrack(p):null):(rpo&&rpoChoice===null?cfg.assignments.offense[p.slot]?.rpo_track:null);
      const named=cfg.unifiedScrimmage?cfg.assignments.offense[p.slot]?.target_slot:null;
      if(named){
        // With a partner, the double team on his lineman comes first; the
        // blocker's own linebacker comes after it.
        const task=cfg.assignments.offense[p.slot],mate=task.combination_with&&cfg.assignments.offense[task.combination_with];
        const shared=mate&&!p.ai.comboClimb&&get('D.'+mate.target_slot);
        if(shared&&shared.info.group==='DL'&&!shared.down&&(!shared.engaged||shared.engaged===p||canCombine(p,shared))
          &&roleMemory.read(p,shared,'named-block',{maxDistance:18*YD}))return [shared];
        const target=get('D.'+named);
        return roleMemory.read(p,target,'named-block',{maxDistance:18*YD})?[target]:[];
      }
      if(cfg.legalAlignment&&track!=null){
        return roleMemory.players(p,defense,'rpo-zone-track',{maxDistance:10*YD})
          .filter(({player,estimate})=>{
            const f=(estimate.position.x/YD-cfg.los)*dir,l=(estimate.position.y/YD-cfg.ballY)*dir;
            return (!(rpo&&(localRunPhase==='mesh'||localRunPhase===null&&rpoChoice===null))||player.slot!==rpo.defender_slot)&&['DL','LB'].includes(player.info.group)&&f>=-2.5&&f<=3.7&&Math.abs(l-track)<=1.68;
          }).sort((a,b)=>dist(a.estimate.position,p.p)-dist(b.estimate.position,p.p)||a.player.id.localeCompare(b.player.id)).map(x=>x.player);
      }
      const threats = roleMemory.players(p, defense, 'protection', {maxDistance: 14*YD});
      const eligible = threats.filter(({player,estimate}) => {
        const f=(estimate.position.x/YD-cfg.los)*dir, l=(estimate.position.y/YD-cfg.ballY)*dir;
        return (!area || (l>=area[0] && l<=area[1])) &&
          (player.info.group==='DL' || (f<=1.5 && estimate.velocity.x*dir < -0.25));
      });
      const pocket=at(-5.2,0);
      return eligible.sort((a,b)=> (dist(a.estimate.position,pocket)*.55+dist(a.estimate.position,p.p)*.45)
        -(dist(b.estimate.position,pocket)*.55+dist(b.estimate.position,p.p)*.45)
        ||a.player.id.localeCompare(b.player.id)).map(x=>x.player);
    }
    const pool = defense.filter((q) => (cfg.assignments ? protectionThreat(q) : !q.down && q.info.group === 'DL')
      && (!area || (lOf(q) >= area[0] && lOf(q) <= area[1]))
      && (!engagedAtTick(q) || engagedAtTick(q) === p));
    const free = pool.filter((q) => !engagedAtTick(q));
    const options = free.length ? free : pool;
    if (!options.length) return [];
    // Protect the inside first: nearest rusher to the quarterback, then nearest to the blocker.
    return options.map((q) => [d2(q, qb) * 0.55 + d2(q, p) * 0.45, q])
      .sort((a, b) => a[0] - b[0] || a[1].id.localeCompare(b[1].id))
      .map(([, target]) => target);
  }

  function chooseBlockTarget(p) {
    if (!sharedSnapshot && !cfg.assignments) {
      const pool = defense.filter((q) => (cfg.assignments ? protectionThreat(q) : !q.down && q.info.group === 'DL') && (!q.engaged || q.engaged === p));
      const free = pool.filter((q) => !q.engaged);
      const options = free.length ? free : pool;
      if (!options.length) return null;
      const scored = options.map((q) => [d2(q, qb) * 0.55 + d2(q, p) * 0.45, q])
        .sort((a, b) => a[0] - b[0] || a[1].id.localeCompare(b[1].id));
      return scored[0][1];
    }
    return rankBlockTargets(p)[0] ?? null;
  }

  const canCombine=(p,d)=>!!cfg.assignments?.offense[p.slot]?.combination_with&&canCombineBlock(W,p,d,
    {task:(q)=>cfg.assignments.offense[q.slot],track:zoneTrack});

  function engageBlocker(p, d, mode = 'pass_set',localRunPhase=null) {
    if (!d || p.engaged || d.engaged&&!canCombine(p,d) || p.down || d.down) return;
    if (d2(p, d) > p.r + d.r + 0.15) return;
    if (!sharedSnapshot) {
      W.engage(p, d);
      return;
    }
    const candidates = (mode === 'check_release' ? [d] : rankBlockTargets(p,localRunPhase))
      .filter((candidate) => !candidate.down
        && d2(p, candidate) <= p.r + candidate.r + 0.15
        && (candidate.shedCD ?? 0) <= 0);
    pendingBlockRequests.set(p.id, { blocker: p, preferred: d, candidates, mode });
  }

  function resolveBlockRequests() {
    const requests = [...pendingBlockRequests.values()]
      .sort((a, b) => W.players.indexOf(a.blocker) - W.players.indexOf(b.blocker));
    pendingBlockRequests.clear();
    for (const request of requests) {
      const { blocker, mode } = request;
      if (blocker.down || blocker.engaged) continue;
      const target = request.candidates.find((candidate) => !candidate.down && (!candidate.engaged || canCombine(blocker, candidate))
        && (candidate.shedCD ?? 0) <= 0
        && d2(blocker, candidate) <= blocker.r + candidate.r + 0.15);
      if (!target) continue;
      blocker.ai.blockOn = target;
      if (cfg.unifiedScrimmage) {
        // Arbitration resolves actual contact only; it must not replace the
        // controller's delayed-memory steering with target ground truth.
      } else if (mode === 'check_release') {
        blocker.dv = seek(blocker, lead(blocker, target, 0.1), 0.75, 12);
      } else {
        blocker.dv = seek(blocker, lead(blocker, target, 0.12), 0.9, 14);
        blocker.face = Math.atan2(target.p.y - blocker.p.y, target.p.x - blocker.p.x);
      }
      W.engage(blocker, target, { combination: !!target.engaged });
    }
  }

  function resolveFumbleEngagements() {
    const requests = [...pendingFumbleEngagements.values()]
      .sort((a, b) => W.players.indexOf(a.blocker) - W.players.indexOf(b.blocker));
    pendingFumbleEngagements.clear();
    for (const { blocker, defender, returnEscort } of requests) {
      if(cfg.localPossessionDispatch&&(!carrier||W.ball.holder!==carrier||blocker.team!==carrier.team||defender.team===carrier.team))continue;
      if (blocker.down || defender.down || blocker.engaged || defender.engaged
          || d2(blocker, defender) >= 1.0) continue;
      W.engage(blocker, defender,{returnEscort});
    }
  }

  const shedDeadlines = new WeakMap();
  const shedOrdinals = new Map();
  function shedUniform(engagement) {
    const pairKey = [engagement.a.id, engagement.b.id].sort().join('|');
    const ordinal = shedOrdinals.get(pairKey) ?? 0;
    shedOrdinals.set(pairKey, ordinal + 1);
    return engagementHazardUniform(cfg.seed, pairKey, ordinal);
  }
  function shedDue(defender, engagement, blocker) {
    const attack = defender.info.group === 'DL'
      ? Math.max(defender.R.PMV ?? 50, defender.R.FMV ?? 50, defender.R.BSH ?? 50)
      : defender.R.BSH ?? 50;
    // A run block holds by RBK at the run engine's rate (autonomous-run.js,
    // tryShed). Pass protection keeps PBK and its own rate.
    const rate = runBlocks(blocker) ? clamp(0.12 * Math.exp((attack - (blocker.R.RBK ?? 50)) / 24), 0.025, 1.6)
      : clamp(0.34 * Math.exp((attack - (blocker.R.PBK ?? blocker.R.RBK ?? 50)) / 22), 0.05, 3);
    if (!shedDeadlines.has(engagement)) {
      shedDeadlines.set(engagement, hazardDeadline(engagement.t0, rate, shedUniform(engagement)));
      W.auditDecision?.('shed_rate', { defender_id: defender.id, blocker_id: blocker.id, kind: runBlocks(blocker) ? 'run' : 'pass', attack, rate });
    }
    return W.t >= shedDeadlines.get(engagement);
  }

  function tryShed(d) {
    const e = W.engagements.find((x) => x.a === d || x.b === d);
    if (!e) return;
    const blocker = e.a === d ? e.b : e.a;
    if (cfg.assignments ? blocker.team===d.team : blocker.team!=='O') return;
    if (!sharedSnapshot) {
      if (cfg.assignments) {
        if (shedDue(d, e, blocker)) W.disengage(e, d);
        return;
      }
      const attack = d.info.group === 'DL' ? Math.max(d.R.PMV ?? 50, d.R.FMV ?? 50, d.R.BSH ?? 50) : d.R.BSH ?? 50;
      const block = blocker.R.PBK ?? blocker.R.RBK ?? 50;
      const rate = clamp(0.34 * Math.exp((attack - block) / 22), 0.05, 3);
      if (rand() < rate * physicsDt) W.disengage(e, d);
      return;
    }
    pendingShedRequests.set(d.id, { defender: d, engagement: e });
  }

  function resolveShedRequests() {
    const requests = [...pendingShedRequests.values()]
      .sort((a, b) => W.players.indexOf(a.defender) - W.players.indexOf(b.defender));
    pendingShedRequests.clear();
    for (const { defender, engagement } of requests) {
      if (!W.engagements.includes(engagement)
          || (engagement.a !== defender && engagement.b !== defender)) continue;
      const blocker = engagement.a === defender ? engagement.b : engagement.a;
      if (cfg.assignments) {
        if (shedDue(defender, engagement, blocker)) W.disengage(engagement, defender);
        continue;
      }
      if (shedDue(defender, engagement, blocker)) W.disengage(engagement, defender);
    }
  }

  function routeTarget(p) {
    const t = W.t - (throwInfo?.snapT ?? 0);
    if (cfg.assignments) {
      const task = cfg.assignments.offense[p.slot];
      if (task.kind !== 'route') return null;
      if (task.check_release && !p.ai.protectionReleased) return null;
      const start = p.ai.routeStart;
      const offsets = routeOffsets(task.route, start.l || side);
      const points = offsets.map(([f, l]) => routeAt(start.f + f, start.l + l));
      let index = p.ai.routeIndex ?? 0;
      if (index < points.length - 1 && dist(p.p, points[index]) < 0.8 * YD) {
        index++;
        W.event('route_break', { player_id: p.id, role: p.roleKey, route: task.route, waypoint: index });
      }
      p.ai.routeIndex = index;
      return points[index];
    }
    if (p === z) {
      // Slant: vertical stem, then a 45-degree break inside.
      const stem = at(2.6, side * 17);
      if (fOf(p) < 2.4) return stem;
      return { x: p.p.x + dir * 1.6 * YD, y: p.p.y - dir * side * 1.6 * YD };
    }
    if (p === slotRec) {
      // Flat: burst outside to the boundary, staying shallow.
      const settle = at(2.4, side * 15);
      if (Math.abs(lOf(p)) < 14) return settle;
      return { x: p.p.x + dir * 0.2 * YD, y: (cfg.ballY + dir * side * 18) * YD };
    }
    if (p === xRec) {
      // Backside clear-out: stem vertical and hold the safety.
      return { x: p.p.x + dir * 1.4 * YD, y: (cfg.ballY + dir * (-side * 15)) * YD };
    }
    if (p === rb && t >= 0.9) {
      return at(1.6, side * 3.2);
    }
    return null;
  }

  // ------------------------------------------------------------ quarterback
  function updateQbPerception(elapsed, gazeSeconds=null, capture=true) {
    if (cfg.behaviorMode === 'retro' && !cfg.assignments) return;
    // Route knowledge sets gaze; field of view and player-body occlusion still gate sensed locations.
    const readOrder = cfg.assignments?.offense.QB.read_order;
    const readStart = 0.75 + (cfg.assignments?.offense.QB.decision_delay_seconds ?? 0);
    const readSlot = readOrder?.[Math.min(readOrder.length - 1, Math.max(0, Math.floor((elapsed - readStart) / 0.35)))];
    const activeRead=cfg.localPossessionDispatch?(qb.ai.progressionLookSlot??readOrder?.[0]):null;
    const read = readOrder ? get(`O.${activeRead??readSlot}`)
      : cfg.assignments && routeReceivers[Math.floor(elapsed / 0.5) % routeReceivers.length];
    // Look toward the called route landmark or a previously delivered estimate,
    // not a hidden receiver's current coordinates.
    const remembered = read && lastSeenMemory.estimate(read.id, W.t);
    const route = read && cfg.assignments?.offense[read.slot];
    const planned = route?.kind === 'route' && routeOffsets(route.route, read.ai.routeStart.l || side);
    const waypoint = planned && planned[cfg.localPossessionDispatch?0:Math.min(planned.length - 1, Math.max(0, Math.floor(elapsed / 0.7)))];
    const lookPoint = read ? (cfg.assignments
      ? remembered?.position ?? (waypoint ? routeAt(read.ai.routeStart.f+waypoint[0],read.ai.routeStart.l+waypoint[1]) : at(0,read.ai.routeStart.l))
      : read.p) : elapsed < 1.2 ? at(2.6, side * 17)
      : elapsed < 1.65 ? at(2.4, side * 15) : at(1.6, side * 3.2);
    const gazePoint=playAction&&meshPending()?rpoRbMesh:lookPoint;
    const desiredGaze = Math.atan2(gazePoint.y - qb.p.y, gazePoint.x - qb.p.x);
    qb.ai.gazeHeading = turnHeadingToward(qb.ai.gazeHeading ?? qb.h, desiredGaze,
      gazeSeconds==null?PLAYER_GAZE_TURN_RATE / DECISION_HZ:PLAYER_GAZE_TURN_RATE*gazeSeconds);
    if(!capture)return;
    for (const target of qbObservationTargets) {
      lastSeenMemory.capture(qb, target, W.players, W.t, {
        heading: qb.ai.gazeHeading, fieldOfView: QB_FIELD_OF_VIEW, maxDistance: 38 * YD,
        observerEyeHeight: 1.72, targetEyeHeight: 1.65,
      });
    }
    lastSeenMemory.advance(W.t);
  }

  // Retro mode uses present relevant positions, with no gaze cone or delayed-memory model.
  const observe = (p) => cfg.behaviorMode === 'retro' && !cfg.assignments
    ? { position: { ...p.p }, velocity: { ...p.v }, down: p.down,
        confidence: 1, uncertaintyMeters: 0, ageSeconds: 0 }
    : lastSeenMemory.estimate(p.id, W.t);

  function nearestObservedRusher() {
    return defense.filter((player) => cfg.localPossessionDispatch || cfg.assignments?.defense[player.slot]?.kind==='rush' || player.info.group === 'DL')
      .map((player) => ({ player, estimate: observe(player) }))
      .filter((item) => item.estimate && !item.estimate.down && item.estimate.confidence > 0.08)
      .map((item) => ({ ...item, distance: Math.hypot(item.estimate.position.x - qb.p.x,
        item.estimate.position.y - qb.p.y) }))
      .sort((a, b) => a.distance - b.distance || a.player.id.localeCompare(b.player.id))[0] ?? null;
  }

  // Pressure is a coarse contact cue. Exact unseen rusher coordinates stay inside physics.
  function sensedPressure() {
    if(cfg.localPossessionDispatch){
      return perceivedPressure(qb.p,defense.map(p=>observe(p)).filter(Boolean),!!qb.engaged||!!qb.ai.contactSinceDecision);
    }
    if (qb.engaged || defense.some((player) => !player.down && d2(player, qb) <= qb.r + player.r + 0.35 * YD)) {
      return { level: 'contact', distance: 0.65 };
    }
    if (defense.some((player) => !player.down && d2(player, qb) <= 2.4 * YD)) {
      return { level: 'nearby', distance: 1.65 };
    }
    return { level: 'none', distance: 4.5 };
  }

  // Body-anchor approximation only: no articulated throwing animation yet.
  // No minimum snap age or requirement that a passer be stationary.
  function releaseGeometry(aim){
    const dx=aim.x-qb.p.x,dy=aim.y-qb.p.y;
    const headingError=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-qb.h),Math.cos(Math.atan2(dy,dx)-qb.h)));
    const forward=(aim.x-W.ball.x)*dir>0;
    const behindLine=fOf(qb)<0;
    const facing=headingError<=Math.PI/2;
    const controlled=qb.hasBall&&W.ball.holder===qb&&!qb.down&&!tackle;
    return {ready:controlled&&behindLine&&forward&&facing,controlled,behind_line:behindLine,forward,facing,heading_error_rad:headingError,speed_mps:Math.hypot(qb.v.x,qb.v.y),position_m:{...qb.p},heading:qb.h};
  }

  // Route-aware lead from the QB's delivered estimate: start on the called
  // route leg nearest the seen position, follow the route at the seen speed
  // for the flight time and stop at the last route point. A leg that runs
  // against the seen motion is skipped (a curl or hitch coming back down its
  // stem). Null when there is no called route or no usable leg.
  function routeLead(rec, estimate, seconds) {
    const pts = calledRoutes.get(rec.id);
    if (!pts) return null;
    const pos = estimate.position, vel = estimate.velocity, speed = Math.hypot(vel.x, vel.y);
    let seg = -1, near = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1;
      if (speed > 1 && (vel.x * dx + vel.y * dy) < 0) continue;
      const u = clamp(((pos.x - a.x) * dx + (pos.y - a.y) * dy) / len2, 0, 1);
      const d = Math.hypot(a.x + dx * u - pos.x, a.y + dy * u - pos.y);
      if (d <= near + 1e-9) { near = d; seg = i; }
    }
    if (seg < 0) return null;
    let left = speed * seconds, from = pos;
    for (let i = seg + 1; i < pts.length; i++) {
      const to = pts[i], d = Math.hypot(to.x - from.x, to.y - from.y);
      if (d >= left) return d ? { x: from.x + (to.x - from.x) * left / d, y: from.y + (to.y - from.y) * left / d } : { ...to };
      left -= d; from = to;
    }
    return { ...from };
  }

  // Arm capacity limits the real release speed. Only a quarterback with a
  // declared THP rating has one; without it the fixed-speed flight stays.
  const armRating=cfg.assignments?cfg.ratingOverrides['O.QB']?.THP??null:null;
  const restingAt=(target)=>()=>({x:target.x,y:target.y});

  function readOptions() {
    const throwers = routeReceivers.filter(Boolean);
    const gaze = qb.ai.gazeHeading;
    // Read only delayed observations and their confidence/uncertainty, never a target's live position.
    return throwers.flatMap((rec) => {
      const receiver = control?.quarterback
        ? { position: rec.p, velocity: rec.v, confidence: 1, down: rec.down, uncertaintyMeters: 0, ageSeconds: 0 }
        : observe(rec);
      W.auditDecision?.('qb_receiver_input', { player_id:qb.id, receiver_id:rec.id,
        source:cfg.behaviorMode==='retro'&&!cfg.assignments?'live_truth':'memory', estimate:receiver??null });
      if (!receiver || receiver.down || receiver.confidence < 0.12) return [];
      const observedForward = (receiver.position.x/YD-cfg.los)*dir;
      // Check-release availability is inferred from observed movement out of the
      // protection pocket; actual eligibility remains the contest referee's job.
      if (cfg.assignments?.offense[rec.slot]?.check_release && observedForward < -1.5) return [];
      // Lead the receiver by the full flight time on both pass paths. The
      // older 3/4 lead trails a receiver still moving across the field. Calls
      // without assignments keep the 3/4 lead. A route break or a stale
      // observation can still make this prediction wrong. With a called route
      // the QB follows the route instead of a straight line; a stale
      // observation can still make that prediction wrong.
      const fullLead = cfg.assignments?.offense.QB.read_order || cfg.localPossessionDispatch;
      const predict = (seconds) => {
        const leadTime = fullLead ? seconds : seconds * .75;
        const routed = fullLead ? routeLead(rec, receiver, seconds) : null;
        return { routed, aim: routed ?? { x: receiver.position.x + receiver.velocity.x * leadTime,
          y: receiver.position.y + receiver.velocity.y * leadTime } };
      };
      const plan = armRating == null ? null : planRatedPass({ from: { x: W.ball.x, y: W.ball.y, z: 1.45 },
        predict: (seconds) => { const { aim } = predict(seconds); return { x: aim.x, y: aim.y }; }, rating: armRating });
      if (armRating != null && !plan) {
        W.auditDecision?.('qb_arm_window_unreachable', { player_id: qb.id, receiver_id: rec.id, throw_power_rating: armRating });
        return [];
      }
      const flight = plan?.flight ?? clamp(Math.hypot(receiver.position.x - qb.p.x, receiver.position.y - qb.p.y) / (16 * YD), 0.32, 1.25);
      const { routed, aim } = predict(flight);
      const anticipation = routed ? 'called_route' : 'straight_line';
      if(cfg.assignments?.offense.RB?.route==='rb_screen'&&(aim.x-qb.p.x)*dir<=0)return [];
      const defendersSeen = defense
        .map((player) => ({ player, estimate: observe(player) }))
        .filter((item) => item.estimate && !item.estimate.down && item.estimate.confidence > 0.08)
        .map((item) => ({ ...item, distance: Math.hypot(item.estimate.position.x - receiver.position.x,
          item.estimate.position.y - receiver.position.y) }))
        .sort((a, b) => a.distance - b.distance || a.player.id.localeCompare(b.player.id));
      const nearest = defendersSeen[0] ?? null;
      // Unknown coverage is conservative; uncertainty widens each perceived defender's radius.
      const separation = nearest
        ? Math.max(0, nearest.distance - receiver.uncertaintyMeters - nearest.estimate.uncertaintyMeters) / YD
        : 1.2;
      // Defenders sitting on the throwing line are the interception risk. The
      // nearest defender counts too: separation and lane obstruction differ.
      let lane = nearest ? 0 : 0.45;
      const ux = aim.x - qb.p.x, uy = aim.y - qb.p.y;
      const len = Math.hypot(ux, uy) || 1;
      for (const item of defendersSeen) {
        const rx = item.estimate.position.x - qb.p.x, ry = item.estimate.position.y - qb.p.y;
        const along = (rx * ux + ry * uy) / len;
        if (along <= 0.4 || along >= len) continue;
        const perp = Math.abs(rx * uy - ry * ux) / len;
        const laneRadius = YD + item.estimate.uncertaintyMeters + receiver.uncertaintyMeters;
        if (perp < laneRadius) lane += (1 - perp / laneRadius) * item.estimate.confidence;
      }
      const pressure = sensedPressure().distance;
      const open = clamp((separation - 0.7) / 2.2, 0, 1) * receiver.confidence;
      const utility = open * 1.6 + (1 - clamp(lane / 2.4, 0, 1)) * 0.75
        - clamp(lane * 0.55, 0, 1.35) - clamp((1.6 - pressure) * 0.45, 0, 0.9)
        - clamp(Math.hypot(receiver.position.x - qb.p.x, receiver.position.y - qb.p.y) / (28 * YD), 0, 0.5)
        - receiver.uncertaintyMeters / YD * 0.08;
      const order = cfg.assignments?.offense.QB.read_order;
      // The order describes priority, not an embargo on already-visible
      // routes. The shared drop/fake gate still applies to every throw.
      const observationBasedRead = cfg.localPossessionDispatch || !!order;
      // A deep route needs an observed stem before it is a usable read.
      // Use the actual called landmark (clipped at the end line), rather
      // than another elapsed-time or fixed read-order embargo.
      const stem=calledRoutes.get(rec.id)?.[1];
      const stemForward=stem?(stem.x/YD-cfg.los)*dir:null;
      const deepStem=stemForward!==null&&stemForward-rec.ai.routeStart.f>=10;
      const developedForward=cfg.localPossessionDispatch&&deepStem
        ?stemForward-.5:rec.ai.routeStart.f+.5;
      const readiness = observationBasedRead ? 0
        : cfg.assignments ? 0.5 + routeReceivers.indexOf(rec) * 0.15 : rec === z ? 0.35 : rec === slotRec ? 0.55 : 1.05;
      return [{ receiver: rec, aim, anticipation, flight, separation, lane, pressure, utility, readyAt: readiness,
        observationAge: receiver.ageSeconds, observationConfidence: receiver.confidence,
        observationUncertainty: receiver.uncertaintyMeters, observedForward, gazeHeading: gaze,
        ...(observationBasedRead?{observedAt:receiver.observedAt,routeDeveloped:observedForward>=developedForward,route_window_forward_yards:developedForward,releaseGeometry:releaseGeometry(aim)}: {}) }];
    }).sort((a, b) => b.utility - a.utility || a.receiver.id.localeCompare(b.receiver.id));
  }

  function beginAirborneThrow({ type, targetId = null, targetSeparation = null, laneRisk = null,
    pressure = null, accuracy = null, sigma = null, flightSeconds, landing }) {
    resolveAttempt = null;
    attemptedReceiverContacts = new Set();
    attemptedDefenderContacts = new Set();
    attemptedBodyTips.clear();
    activeContactOpportunities = new Map();
    activePhysicalOpportunities = new Map();
    currentPhysicalOpportunityId = null;
    physicalOpportunitySequence = 0;
    if (!contestDiagnostics) return;
    currentThrowDiagnostics = {
      throw_id: ++throwSequence,
      type,
      quarterback_id: qb.id,
      target_id: targetId,
      target_separation_yards: targetSeparation,
      lane_risk: laneRisk,
      pressure_yards: pressure,
      accuracy_rating: accuracy,
      accuracy_sigma_yards: sigma,
      flight_seconds: flightSeconds,
      landing,
      resolve_attempts: 0,
      no_candidate_attempts: 0,
      receiver_candidate_ticks: 0,
      defender_candidate_ticks: 0,
      target_min_planar_yards: null,
      receiver_min_planar_yards: null,
      defender_min_planar_yards: null,
      target_reachable_ticks: 0,
      receiver_reachable_ticks: 0,
      defender_reachable_ticks: 0,
      probability_draws: 0,
      draws_by_player: {},
      probability_draw_trace: [],
      contact_opportunities: [],
      physical_opportunities: [],
    };
    contestDiagnostics.throws.push(currentThrowDiagnostics);
  }

  function preparePassLaunch(best, releasePoint=null) {
    const from = releasePoint??{ x: W.ball.x, y: W.ball.y, z: 1.45 };
    // Location error is the quarterback's, not the receiver's: it grows with
    // throw distance and pressure and shrinks with accuracy.
    const accuracy = cfg.assignments ? (qb.R.THA ?? 70) : (qb.R.ACC ?? qb.R.THN ?? qb.R.AWR ?? 70);
    const distanceYd = Math.hypot(best.aim.x - qb.p.x, best.aim.y - qb.p.y) / YD;
    const sigma = clamp(0.28 + distanceYd * 0.026 + clamp(2.0 - best.pressure, 0, 1.6) * 0.30
      + clamp((72 - accuracy) * 0.012, -0.12, 0.35), 0.12, 1.5);
    const to = {
      x: best.aim.x + rand.normal() * sigma * YD,
      y: best.aim.y + rand.normal() * sigma * YD,
      z: 1.5,
    };
    // The current pass engine has no backward-pass loose-ball semantics.
    // A screen must not turn a backward throw into a fictional incompletion.
    if ((cfg.localPossessionDispatch||cfg.assignments?.offense.RB?.route === 'rb_screen') && (to.x-from.x)*dir <= 0)
      return null;
    const rated = armRating == null ? null : ratedRelease(from, to, Math.max(0.32, best.flight), armRating);
    if (armRating != null && !rated) return null;
    const flight = rated?.launch ?? solveLaunch(from, to, Math.max(0.32, best.flight), AERO.spiral);
    W.auditDecision?.('qb_launch',{player_id:qb.id,target_id:best.receiver.id,from,to,
      aim:best.aim,flight_s:best.flight,target_position_m:{...best.receiver.p},
      target_velocity_mps:{...best.receiver.v},accuracy,sigma,utility:best.utility});
    return { best, from, to, flight, accuracy, sigma, rated };
  }

  function launchPass(prepared) {
    const { best, from, to, flight, accuracy, sigma, rated } = prepared;
    const arrival = rated?.arrival ?? to;
    Object.assign(W.ball, {
      state: 'air', holder: null, x: from.x, y: from.y, z: from.z,
      vx: flight.vx, vy: flight.vy, vz: flight.vz, k: flight.k,
    });
    beginAirborneThrow({ type: 'pass', targetId: best.receiver.id,
      targetSeparation: best.separation, laneRisk: best.lane, pressure: best.pressure,
      accuracy, sigma, flightSeconds: best.flight, landing: { x: arrival.x / YD, y: arrival.y / YD } });
    if (currentThrowDiagnostics) {
      currentThrowDiagnostics.accuracy_offset_yards = Math.hypot(to.x - best.aim.x, to.y - best.aim.y) / YD;
    }
    qb.hasBall = false;
    if(cfg.legalAlignment&&rpo){
      const downfield=offense.filter(p=>p.info.group==='OL'&&fOf(p)>1)
        .map(p=>({player_id:p.id,forward_yards:fOf(p),engaged_with:p.engaged?.id??null}));
      W.event('rpo_release_eligibility_facts',{linemen_beyond_one_yard:downfield});
    }
    W.ball.thrower = qb;
    W.ball.target = best.receiver;
    W.ball.landing = { x: arrival.x, y: arrival.y };
    W.ball.thrownAt = W.t;
    W.event('throw', {
      quarterback_id: qb.id, target_id: best.receiver.id,
      ...(cfg.assignments ? { accuracy_rating: accuracy, accuracy_sigma_yards: sigma } : {}),
      separation_yards: best.separation, lane_risk: best.lane,
      pressure_yards: best.pressure, flight_seconds: best.flight,
      ...(rated ? { throw_power_rating: armRating, release_speed_mps: rated.speed, release_speed_limit_mps: rated.limit,
        requested_speed_mps: rated.requestedSpeed, arm_limited: rated.limited } : {}),
      target_observation_age_seconds: best.observationAge,
      target_observation_confidence: best.observationConfidence,
      target_observation_uncertainty_meters: best.observationUncertainty,
      gaze_heading: best.gazeHeading,
    });
    setIntent(qb, 'throw to the open read', `release to ${best.receiver.slot} with ${best.separation.toFixed(1)} yd separation`);
  }

  function qbDecision() {
    if (!received || W.ball.holder !== qb || (mesh && rpoChoice!=='pass')) return;
    const elapsed = W.t - (W.ball.receivedAt ?? 0);
    if(qbAction)return;
    if(!cfg.qbPhysicalAction&&playAction&&elapsed<((qb.ai.playActionFakeAt??W.t)-(W.ball.receivedAt??0)+.35))return;
    if(paRide&&paRide.phase!=='done')return;
    if(!cfg.localPossessionDispatch)updateQbPerception(elapsed);
    if (control?.quarterback) {
      if (!control.target || elapsed < .22 || carrier || fOf(qb) >= 0) return;
      const best = readOptions().find(o => o.receiver.id === control.target);
      if (best && (best.aim.x-qb.p.x)*dir > 0) {
        pendingPass = preparePassLaunch(best);
        if (pendingPass) control.target = null;
      }
      return;
    }
    // Restore the measured timed control for the baseline. This is an authored
    // game-action window, not an NFL timing target. The explicit physical arm
    // retains its earlier readiness semantics for comparison.
    if (!cfg.qbPhysicalAction && elapsed < 0.75 + (cfg.assignments?.offense.QB.decision_delay_seconds ?? 0)) { setIntent(qb, 'complete the drop', 'get to the top of the drop before reading'); return; }
    const allOptions = readOptions();
    const progression = cfg.assignments?.offense.QB.read_order;
    const observationBasedRead = cfg.localPossessionDispatch || !!progression;
    const ready = o=>elapsed>=o.readyAt&&(!observationBasedRead||o.routeDeveloped&&o.releaseGeometry.ready);
    const availableOptions = allOptions.filter(ready);
    W.auditDecision?.('qb_options',{player_id:qb.id,elapsed_s:elapsed,
      candidates:allOptions.map(({receiver,...rest})=>({id:receiver.id,role:receiver.roleKey,ready:ready(rest),...rest}))});
    const pressureCue = sensedPressure();
    const pressure = pressureCue.distance;
    if(cfg.localPossessionDispatch)W.auditDecision?.('qb_pressure_cue',{player_id:qb.id,level:pressureCue.level,distance_yards:pressure,source:pressureCue.source,nearest:pressureCue.nearest,threats:pressureCue.threats});
    if (cfg.assignments && qb.ai.escape && qb.ai.escapeReason !== 'illegal_throwaway'
        && pressureCue.level === 'none') {
      qb.ai.escape = null;
      qb.ai.escapeReason = null;
      qb.ai.quarterbackState = 'read';
      W.event('quarterback_state', { player_id: qb.id, state: 'read', reason: 'pressure_cleared' });
    }
    const developedOptions = cfg.assignments && !progression
      ? availableOptions.filter((option) => option.observedForward >= 5)
      : availableOptions;
    const options = developedOptions.length ? developedOptions : availableOptions;
    if (progression&&!cfg.localPossessionDispatch) options.sort((a,b)=>b.utility-a.utility||progression.indexOf(a.receiver.slot)-progression.indexOf(b.receiver.slot));
    const pressureThreshold=pressure<1.5?.34:.62;
    if(cfg.localPossessionDispatch&&progression){
      // Choose the best delivered, developed passing window. Called order
      // breaks a utility tie; it must not hide an already visible second read.
      options.sort((a,b)=>b.utility-a.utility||progression.indexOf(a.receiver.slot)-progression.indexOf(b.receiver.slot));
      const usable=options.filter(o=>o.utility>pressureThreshold);
      const next=usable[0]?.receiver.slot;
      if(next)qb.ai.progressionLookSlot=next;
      else{
        // A closed/unseen read advances the scan once per existing strategic
        // decision, not a fixed ordinal release embargo. Gaze remains bounded
        // by the independent physical head-turn integration.
        const current=qb.ai.progressionLookSlot??progression[0];
        const dwell=qb.ai.progressionLookSince??(W.ball.receivedAt??W.t);
        if(W.t-dwell>=Math.max(.10,lastSeenMemory.reactionDelaySeconds)){
          qb.ai.progressionLookSlot=progression[(progression.indexOf(current)+1)%progression.length];
          qb.ai.progressionLookSince=W.t;
        }
      }
      W.auditDecision?.('qb_progression',{player_id:qb.id,look_slot:qb.ai.progressionLookSlot??progression[0],threshold:pressureThreshold,
        eligible:options.map(o=>({slot:o.receiver.slot,id:o.receiver.id,utility:o.utility,observed_at_s:o.observedAt,observed_forward_yards:o.observedForward,release_geometry:o.releaseGeometry})),
        selected_id:usable[0]?.receiver.id??null,source:'delivered_memory'});
    }
    if (!cfg.localPossessionDispatch && cfg.assignments && !progression && !developedOptions.length && elapsed < 1.35 && pressure >= 1.1) {
      setIntent(qb, 'let routes develop', 'hold the pocket until a route clears the five-yard contact zone');
      return;
    }
    if (options.length) {
      const best = options[0];
      if (best.utility > 0.62 || (pressure < 1.5 && best.utility > 0.34)) {
        // Draw the throw's error at the QB's decision point, but hold the ball
        // transition until every player has observed the same held-ball snapshot.
        // Freeze the selected observed target; do not draw throwing error
        // or mutate ball ownership until the physical action releases.
        const prepared = cfg.qbPhysicalAction?{best}:preparePassLaunch(best);
        if(!prepared){setIntent(qb,'hold ball','no legal forward release direction in this attempt');return;}
        if(cfg.localPossessionDispatch)W.auditDecision?.('qb_release_ready',{player_id:qb.id,target_id:best.receiver.id,elapsed_s:elapsed,observed_at_s:best.observedAt,geometry:best.releaseGeometry,fake_at_s:qb.ai.playActionFakeAt??null});
        if (sharedSnapshot) pendingPass = prepared;
        else if(cfg.qbPhysicalAction)startQbAction({best});
        else launchPass(prepared);
        return;
      }
      W.event('qb_read', {
        quarterback_id: qb.id,
        target_id: best.receiver.id,
        utility: Number(best.utility.toFixed(3)),
        separation_yards: Number(best.separation.toFixed(2)),
        pressure_yards: Number(pressure.toFixed(2)),
        target_observation_age_seconds: best.observationAge,
        target_observation_confidence: best.observationConfidence,
      });
    }
    if(cfg.localPossessionDispatch){
      // A live escape/throwaway decision is driven by perceived pressure,
      // not an elapsed three-second deadline. No threat means keep reading.
      if(pressureCue.level==='contact'||pressure<1.1){
        const target=legalThrowawayTarget();
        if(target){pendingThrowaway=true;return;}
        // Finish the lateral escape before resetting. Recomputing the side
        // on every contact can reverse course as the same rusher crosses.
        if(!qb.ai.escape)
          qb.ai.escapeTarget=escapeLandmark({position:qb.p,at,direction:dir,side,pressure:pressureCue});
        qb.ai.escape=unit(qb.ai.escapeTarget.x-qb.p.x,qb.ai.escapeTarget.y-qb.p.y);
        qb.ai.escapeReason='local_pressure';
        if(qb.ai.quarterbackState!=='escape'){
          qb.ai.quarterbackState='escape';W.event('quarterback_state',{player_id:qb.id,state:'escape',reason:'observed_pressure'});
        }
        setIntent(qb,'escape observed pressure','move toward available space while retaining legal pass options');
      }
      return;
    }
    if (pressure < 1.1 && elapsed < 3.0) {
      // Escape from remembered pressure direction; a tactile cue alone does not reveal exact coordinates.
      const rusher = nearestObservedRusher();
      const away = rusher ? unit(qb.p.x - rusher.estimate.position.x, qb.p.y - rusher.estimate.position.y)
        : unit(-dir * 0.25, -side);
      qb.ai.escape = { x: away.x, y: away.y };
      if (cfg.assignments && qb.ai.quarterbackState !== 'escape') {
        qb.ai.quarterbackState = 'escape';
        W.event('quarterback_state', { player_id: qb.id, state: 'escape', reason: 'pressure' });
      }
      setIntent(qb, 'scramble away from pressure', rusher
        ? `move away from remembered pressure by ${rusher.player.slot}` : 'use a pressure cue and remembered pocket space');
    } else if (elapsed > 3.0) {
      const target = legalThrowawayTarget();
      if (target) {
        if (sharedSnapshot) pendingThrowaway = true;
        else launchThrowaway(target);
      } else {
        const lateralSide = Math.sign(lOf(qb)) || side;
        const escape = unit(dir * 0.2, dir * lateralSide);
        qb.ai.escape = escape;
        qb.ai.escapeReason = 'illegal_throwaway';
        if (qb.ai.quarterbackState !== 'escape') {
          qb.ai.quarterbackState = 'escape';
          W.event('quarterback_state', { player_id: qb.id, state: 'escape', reason: 'throwaway_not_legal_from_pocket' });
        }
        setIntent(qb, 'scramble away from pressure', 'keep the ball and move outside the pocket before throwing it away');
      }
    }
  }

  function legalThrowawayTarget() {
    // The pocket extends five yards laterally from the center. An outside
    // throwaway must also carry the ball beyond the line of scrimmage.
    if (Math.abs(lOf(qb)) <= 5) return null;
    const target = at(1.0, (Math.sign(lOf(qb)) || side) * 22);
    const forwardYards = (target.x / YD - cfg.los) * dir;
    if (forwardYards < 0 || target.y < YD || target.y > (FIELD_W_YD - 1) * YD) return null;
    if (armRating != null && !planRatedPass({ from: { x: W.ball.x, y: W.ball.y, z: 1.4 }, predict: restingAt(target),
      rating: armRating, height: .2 })) return null;
    return target;
  }

  function launchThrowaway(target = legalThrowawayTarget(), releasePoint=null) {
    if (!target) return false;
    const from=releasePoint??{ x: W.ball.x, y: W.ball.y, z: 1.4 };
    const plan = armRating == null ? null : planRatedPass({ from, predict: restingAt(target), rating: armRating, height: .2 });
    if (armRating != null && !plan) return false;
    const flight = plan?.launch ?? solveLaunch(from, { x: target.x, y: target.y, z: 0.2 }, 0.9, AERO.spiral);
    Object.assign(W.ball, { ...(releasePoint??{}), state: 'air', holder: null, vx: flight.vx, vy: flight.vy, vz: flight.vz, k: flight.k });
    W.ball.intentionalGround = true;
    W.ball.thrower = qb;
    W.ball.target = null;
    W.ball.landing = { x: target.x, y: target.y };
    W.ball.thrownAt = W.t;
    beginAirborneThrow({ type: 'throwaway', flightSeconds: plan?.flight ?? 0.9,
      landing: { x: target.x / YD, y: target.y / YD } });
    qb.hasBall = false;
    W.event('throw_away', { quarterback_id: qb.id, ...(plan ? { throw_power_rating: armRating, release_speed_mps: plan.speed, release_speed_limit_mps: plan.limit } : {}) });
    return true;
  }

  function startQbAction(intent){
    if(qbAction||terminal||carrier||W.ball.holder!==qb||!qb.hasBall||qb.down||tackle)return;
    const aim=intent.best?.aim??legalThrowawayTarget();
    if(!aim)return;
    qbActionIntent=intent;
    qbAction=createQbThrowAction(qb,{...aim,z:intent.best?1.5:.2},{kind:intent.best?'throw':'throwaway',los:cfg.los*YD,direction:dir});
    W.event('qb_action_intent',{player_id:qb.id,target_id:intent.best?.receiver.id??null,
      kind:intent.best?'throw':'throwaway',aim:qbAction.aim});
  }

  function advanceLiveQbAction(previousBall,dt){
    if(!qbAction)return;
    if(terminal||carrier||tackle||W.ball.holder!==qb||qb.down){
      if(!terminal)W.event('qb_action_interrupt',{player_id:qb.id,reason:'lost_control_or_carrier'});
      qbAction=null;qbActionIntent=null;return;
    }
    if(dt<=0)return;
    const phase=advanceQbThrowAction(W,qb,qbAction,dt,{
      previousBall,interrupted:qbActionContact,
      release:({from})=>{
        if(qbActionIntent.best){
          // Use the same receiver identity and frozen delivered aim.
          // Existing accuracy model and RNG now execute at actual release.
          const prepared=preparePassLaunch(qbActionIntent.best,from);
          if(!prepared)return null;
          launchPass(prepared);
          return {aim:prepared.to,flight_s:prepared.best.flight};
        }
        const target=legalThrowawayTarget();
        if(!target||(target.x-from.x)*dir<=0||!launchThrowaway(target,from))return null;
        return {aim:{...target,z:.2},flight_s:.9};
      }
    });
    if(['released','complete','cancelled'].includes(phase)){qbAction=null;qbActionIntent=null;}
  }

  // ------------------------------------------------------------ ball contest
  // Officiating state, not an input to player perception or movement. The
  // simulation has body centres rather than grounded feet. Preserve the
  // ordinary replay rules; this is an exact-path acquisition guard, not a
  // complete illegal-touching / forced-out foul reducer.
  const leftFieldBeforeCatch = new Set();
  let forwardPassTouched = false;
  let boundaryContactUnadjudicated = false;
  const inField = (pt) => pt.x > -10 * YD && pt.x < 110 * YD
    && pt.y > 0 && pt.y < FIELD_W_YD * YD;
  const forwardBoundaryActive = () => !pitchFlight;
  const boundaryCatchEligible = (p) => !forwardBoundaryActive() ||
    (inField(p.p) && (p.team !== 'O' || forwardPassTouched || !leftFieldBeforeCatch.has(p.id)));
  function trackReceiverBoundary() {
    if (!forwardBoundaryActive() || !snapped || carrier || fumble) return;
    for (const p of offense) if (!inField(p.p)) leftFieldBeforeCatch.add(p.id);
  }

  function catchCandidates() {
    const b = W.ball;
    const out = [];
    for (const p of W.players) {
      if (p.down) continue;
      if (isIneligibleOffensivePassCatcher(p)) continue;
      if (cfg.assignments && p.team === 'O' && !(pitchFlight&&p===runRunner) &&
        !receivingAssignmentActive(cfg.assignments.offense[p.slot],p.ai.protectionReleased,!!p.engaged)) continue;
      const geometry=ballCatchGeometry(p,b);
      if(!geometry)continue;
      if (!boundaryCatchEligible(p)) {
        W.auditDecision?.('boundary_catch_rejected', {player_id:p.id, role:p.roleKey,
          in_bounds:inField(p.p), previously_out:leftFieldBeforeCatch.has(p.id)});
        continue;
      }
      out.push({player:p,planar:geometry.planar});
    }
    return out.sort(compareBallContact);
  }

  function recordAirborneReachability() {
    if (!contestDiagnostics || !currentThrowDiagnostics || W.ball.state !== 'air') return;
    const eligibleReceivers = offense.filter((p) => !p.down
      && (!cfg.assignments || receivingAssignmentActive(cfg.assignments.offense[p.slot],
        p.ai.protectionReleased, !!p.engaged)));
    const availableDefenders = defense.filter((p) => !p.down);
    const distance = (p) => Math.hypot(p.p.x - W.ball.x, p.p.y - W.ball.y) / YD;
    const receiverDistances = eligibleReceivers.map((p) => ({ p, d: distance(p) }));
    const defenderDistances = availableDefenders.map((player) => ({ p: player, d: distance(player) }));
    const targetDistance = receiverDistances.find(({ p }) => p.id === currentThrowDiagnostics.target_id)?.d;
    const receiverMin = Math.min(...receiverDistances.map(({ d }) => d), Infinity);
    const defenderMin = Math.min(...defenderDistances.map(({ d }) => d), Infinity);
    if (Number.isFinite(targetDistance)) currentThrowDiagnostics.target_min_planar_yards = Math.min(
      currentThrowDiagnostics.target_min_planar_yards ?? targetDistance, targetDistance);
    if (Number.isFinite(receiverMin)) currentThrowDiagnostics.receiver_min_planar_yards = Math.min(
      currentThrowDiagnostics.receiver_min_planar_yards ?? receiverMin, receiverMin);
    if (Number.isFinite(defenderMin)) currentThrowDiagnostics.defender_min_planar_yards = Math.min(
      currentThrowDiagnostics.defender_min_planar_yards ?? defenderMin, defenderMin);
    if (W.ball.z >= 0.35 && W.ball.z <= 2.75) {
      const target = eligibleReceivers.find((p) => p.id === currentThrowDiagnostics.target_id);
      if (target && targetDistance <= 1.15 + target.r / YD) {
        currentThrowDiagnostics.target_reachable_ticks += 1;
      }
      if (receiverDistances.some(({ p, d }) => d <= 1.15 + p.r / YD)) {
        currentThrowDiagnostics.receiver_reachable_ticks += 1;
      }
      if (defenderDistances.some(({ p, d }) => d <= 1.15 + p.r / YD)) {
        currentThrowDiagnostics.defender_reachable_ticks += 1;
      }
    }
  }

  // Resolve the first player able to play the ball. The receiver wins the ball
  // on his own merits; an interception needs a defender who is genuinely at
  // the catch point, which is why most failed catches are simply incomplete.
  function resolveContest() {
    const geometricCandidates = catchCandidates();
    const candidates = geometricCandidates.filter(({player:p,planar}) => {
      const eligible = !cfg.assignments || (p.team === 'O'
        ? p.ai.receiverBallRecognized === true : coverageContestActive(cfg.assignments.defense[p.slot],p.ai.ballContestRecognized));
      if (!eligible) W.auditDecision?.(p.team==='D'?'coverage_contact_rejected':'receiver_contact_rejected',{player_id:p.id,role:p.roleKey,
        planar_yards:planar,ball_z:W.ball.z,reason:'pass_not_recognized'});
      return eligible;
    });
    W.auditDecision?.('catch_candidates',{ball:{x:W.ball.x,y:W.ball.y,z:W.ball.z},candidates:candidates.map(c=>({id:c.player.id,role:c.player.roleKey,team:c.player.team,planar_yards:c.planar,engaged:c.player.engaged?.id??null,heading:c.player.h,
      assignment:c.player.ai.playAssignment??null,recognized:c.player.ai.ballContestRecognized??null}))});
    const offenseCandidates = candidates.filter((candidate) => candidate.player.team === 'O');
    const defenseCandidates = candidates.filter((candidate) => candidate.player.team !== 'O');
    // Losing recognition does not end an uninterrupted physical opportunity.
    // Only geometric separation can re-arm a contact's probability draw.
    const activeCandidateIds = new Set(geometricCandidates.map((candidate) => candidate.player.id));
    pruneExitedContactAttempts(attemptedReceiverContacts,
      geometricCandidates.filter(c=>c.player.team==='O').map(c=>c.player.id));
    pruneExitedContactAttempts(attemptedDefenderContacts,
      geometricCandidates.filter(c=>c.player.team!=='O').map(c=>c.player.id));
    if (contestDiagnostics && currentThrowDiagnostics) {
      currentThrowDiagnostics.resolve_attempts += 1;
      if (candidates.length === 0) currentThrowDiagnostics.no_candidate_attempts += 1;
      currentThrowDiagnostics.receiver_candidate_ticks += offenseCandidates.length;
      currentThrowDiagnostics.defender_candidate_ticks += defenseCandidates.length;
      for (const id of activeContactOpportunities.keys()) {
        if (!activeCandidateIds.has(id)) activeContactOpportunities.delete(id);
      }
      for (const id of activePhysicalOpportunities.keys()) {
        if (!activeCandidateIds.has(id)) activePhysicalOpportunities.delete(id);
      }
      for (const candidate of geometricCandidates) {
        const playerId = candidate.player.id;
        let opportunity = activeContactOpportunities.get(playerId);
        if (!opportunity) {
          opportunity = {
            opportunity_id: `${currentThrowDiagnostics.throw_id}:${playerId}:${currentThrowDiagnostics.contact_opportunities.length + 1}`,
            player_id: playerId,
            first_time_seconds: Number(W.t.toFixed(4)),
            last_time_seconds: Number(W.t.toFixed(4)),
            first_planar_yards: Number(candidate.planar.toFixed(4)),
            last_planar_yards: Number(candidate.planar.toFixed(4)),
            min_planar_yards: Number(candidate.planar.toFixed(4)),
            max_planar_yards: Number(candidate.planar.toFixed(4)),
            resolve_attempts: 0,
            probability_draws: 0,
            draw_types: {},
          };
          activeContactOpportunities.set(playerId, opportunity);
          currentThrowDiagnostics.contact_opportunities.push(opportunity);
        }
        opportunity.resolve_attempts += 1;
        opportunity.last_time_seconds = Number(W.t.toFixed(4));
        opportunity.last_planar_yards = Number(candidate.planar.toFixed(4));
        opportunity.min_planar_yards = Math.min(opportunity.min_planar_yards, candidate.planar);
        opportunity.max_planar_yards = Math.max(opportunity.max_planar_yards, candidate.planar);
        let physicalOpportunity = activePhysicalOpportunities.get(playerId);
        if (!physicalOpportunity) {
          physicalOpportunity = {
            opportunity_id: `${currentThrowDiagnostics.throw_id}:contact:${++physicalOpportunitySequence}`,
            player_id: playerId,
            team: candidate.player.team,
            first_time_seconds: Number(W.t.toFixed(4)),
            last_time_seconds: Number(W.t.toFixed(4)),
            resolve_attempts: 0,
            probability_draws: 0,
            draw_types: {},
          };
          activePhysicalOpportunities.set(playerId, physicalOpportunity);
          currentThrowDiagnostics.physical_opportunities.push(physicalOpportunity);
        }
        physicalOpportunity.resolve_attempts += 1;
        physicalOpportunity.last_time_seconds = Number(W.t.toFixed(4));
      }
    }
    if (!candidates.length) return;

    const receiver = firstUnattemptedContact(offenseCandidates, attemptedReceiverContacts);
    const defender = firstUnattemptedContact(defenseCandidates, attemptedDefenderContacts);
    const separation = receiver && defender
      ? d2(receiver.player, defender.player) / YD
      : receiver ? 6 : 0;
    const ballZ = W.ball.z;

    // At a simultaneous reach, the closer unattempted player has the first
    // physical opportunity. A defender already touching the ball must not
    // pre-empt a newly arriving receiver with another probability draw.
    if (cfg.assignments && receiver && defender && compareBallContact(defender, receiver) < 0
        && !attemptedDefenderContacts.has(defender.player.id)) {
      attemptedDefenderContacts.add(defender.player.id);
      currentPhysicalOpportunityId = defender.player.id;
      const chance = clamp(0.045 - separation * 0.03
        + ((defender.player.R.PRC ?? 60) - 60) * 0.0005, 0.005, 0.05);
      W.event('catch_contest', { player_id: defender.player.id, team: defender.player.team,
        chance: Number(chance.toFixed(3)), separation_yards: Number(separation.toFixed(2)),
        ball_z: Number(ballZ.toFixed(2)) });
      if (contestRoll('contested_interception', defender.player, chance) < chance) {
        secure(defender.player); return;
      }
      knockDown(defender.player);
      return;
    }

    if (receiver) {
      let resolvedInteraction = false;
      if (!attemptedReceiverContacts.has(receiver.player.id)) {
        attemptedReceiverContacts.add(receiver.player.id);
        currentPhysicalOpportunityId = receiver.player.id;
        const traffic = defender ? clamp(1.8 - separation, 0, 1.8) : 0;
        const chance=receiverAcquisitionChance(receiver.player,ballZ,traffic);
        W.event('catch_contest', {
          player_id: receiver.player.id, team: receiver.player.team, chance: Number(chance.toFixed(3)),
          separation_yards: Number(separation.toFixed(2)), ball_z: Number(ballZ.toFixed(2)),
        });
        resolvedInteraction = true;
        if (contestRoll('receiver_catch', receiver.player, chance) < chance) { secure(receiver.player); return; }
      }
      // A defender's chance belongs to that defender's uninterrupted contact
      // with the ball. A changing nearest receiver does not create a new draw.
      const interceptionChance = defender
        ? clamp(0.045 - separation * 0.03 + ((defender.player.R.PRC ?? 60) - 60) * 0.0005, 0.005, 0.05)
        : 0;
      if (defender && !attemptedDefenderContacts.has(defender.player.id)) {
        attemptedDefenderContacts.add(defender.player.id);
        currentPhysicalOpportunityId = defender.player.id;
        resolvedInteraction = true;
        if (contestRoll('contested_interception', defender.player, interceptionChance) < interceptionChance) {
          secure(defender.player); return;
        }
      }
      if (resolvedInteraction) knockDown(defender?.player ?? receiver.player);
      return;
    }

    // Nobody on offence is at the ball: a defender can only catch what he can reach.
    if (!defender || attemptedDefenderContacts.has(defender.player.id)) return;
    attemptedDefenderContacts.add(defender.player.id);
    currentPhysicalOpportunityId = defender.player.id;
    const interceptionChance = clamp(0.10 - defender.planar * 0.04
      + ((defender.player.R.PRC ?? 60) - 60) * 0.001, 0.01, 0.12);
    if (contestRoll('uncontested_interception', defender.player, interceptionChance) < interceptionChance) {
      secure(defender.player); return;
    }
    knockDown(defender.player);
  }

  // Count existing probability draws without consuming any additional random
  // values. Contact opportunities are uninterrupted frames where a player is
  // physically within the ball's catchable reach; leaving that envelope ends
  // the opportunity, so a later re-entry gets a new id.
  function contestRoll(kind, player, chance) {
    const value = rand();
    W.auditDecision?.('contest_draw',{player_id:player.id,kind,chance,value,
      assignment:player.ai.playAssignment??null,recognized:(player.team==='O'?player.ai.receiverBallRecognized:player.ai.ballContestRecognized)??null});
    if (!contestDiagnostics || !currentThrowDiagnostics) return value;
    currentThrowDiagnostics.probability_draws += 1;
    const playerId = player.id;
    const playerRow = contestDiagnostics.by_player[playerId] ??= {
      probability_draws: 0, draw_types: {},
    };
    playerRow.probability_draws += 1;
    playerRow.draw_types[kind] = (playerRow.draw_types[kind] ?? 0) + 1;
    const throwPlayerRow = currentThrowDiagnostics.draws_by_player[playerId] ??= {
      probability_draws: 0, draw_types: {},
    };
    throwPlayerRow.probability_draws += 1;
    throwPlayerRow.draw_types[kind] = (throwPlayerRow.draw_types[kind] ?? 0) + 1;
    const playerOpportunity = activeContactOpportunities.get(playerId);
    const physicalOpportunity = activePhysicalOpportunities.get(currentPhysicalOpportunityId);
    const opportunityId = physicalOpportunity?.opportunity_id ?? null;
    if (playerOpportunity) {
      playerOpportunity.probability_draws += 1;
      playerOpportunity.draw_types[kind] = (playerOpportunity.draw_types[kind] ?? 0) + 1;
    }
    if (physicalOpportunity) {
      physicalOpportunity.probability_draws += 1;
      physicalOpportunity.draw_types[kind] = (physicalOpportunity.draw_types[kind] ?? 0) + 1;
    }
    currentThrowDiagnostics.probability_draw_trace.push({
      time_seconds: Number(W.t.toFixed(4)), kind, player_id: playerId,
      opportunity_id: opportunityId, chance: Number(chance.toFixed(6)),
      random_value: Number(value.toFixed(9)), outcome: value < chance ? 'success' : 'failure',
      planar_yards: playerOpportunity?.last_planar_yards ?? null,
      ball_z: Number(W.ball.z.toFixed(4)),
    });
    return value;
  }

  function knockDown(by) {
    if (by && forwardBoundaryActive() && boundaryCatchEligible(by)
      && !isIneligibleOffensivePassCatcher(by)) forwardPassTouched = true;
    W.ball.vz = -Math.abs(W.ball.vz) * 0.4 - 1.2;
    W.ball.vx *= 0.3; W.ball.vy *= 0.3;
    W.event('pass_deflected', { by: by?.id ?? null });
  }

  function secure(player) {
    const b = W.ball;
    b.state = 'held';
    b.holder = player;
    b.hand = 'chest';
    player.hasBall = true;
    player.pose = POSE.CATCH;
    possession = player.team;
    const interception = player.team !== 'O';
    if(pitchFlight&&player.team==='O'){
      const {planar,reach,ball_z}=ballCatchGeometry(player,b);
      pitchRecovery={player_id:player.id,team:player.team,spot:{x:b.x/YD,y:b.y/YD},kind:'air_acquisition'};
      W.event('pitch_acquisition',{player_id:player.id,from:qb.id,team:player.team,height_m:ball_z,
        contact_distance_m:planar*YD,reach_m:reach*YD,spot:pitchRecovery.spot,source:'unified-ball-contest'});
    }else if(pitchFlight){
      pitchRecovery={player_id:player.id,team:player.team,spot:{x:b.x/YD,y:b.y/YD},kind:'air_acquisition'};
      W.event('backward_pass_recovery',{passer_id:qb.id,recoverer_id:player.id,team:player.team,
        recovery_spot:pitchRecovery.spot,kind:'air_acquisition'});
      recordPitchStatFumble(W,qb.id,{x:pitchFlight.from.x/YD,y:pitchFlight.from.y/YD},pitchRecovery.spot,'opponent_acquisition');
      recordPitchStatRecovery(W,qb.id,pitchRecovery);
    }else W.event(interception ? 'interception' : 'catch', {
      player_id: player.id, at: { x: b.x / YD, y: b.y / YD }, time: W.t,
    });
    catches.push({ player_id: player.id, team: player.team, t: W.t, x: b.x / YD, y: b.y / YD });
    if (interception) {
      setIntent(player, 'return the interception', 'secure the ball and find the nearest open grass');
    } else {
      setIntent(player, 'run after the catch', 'protect the ball and gain what the blocking allows');
    }
    carrier = player;
    carrierSince = W.t;
    const catchX = b.x / YD;
    if (interception) {
      const ownGoal = dir === 1 ? 100 : 0;
      interceptionPossession = { ownGoal, acquiredInEndZone: dir === 1 ? catchX >= 100 : catchX <= 0,
        establishedInField: catchX > 0 && catchX < 100 };
      // An airborne pitch acquired by the defense is the same possession change.
      acquisition = establishPossession({ player, ball: b, direction: -dir, fromOpponent: true });
    }
    const carrierDir = player.team === 'O' ? dir : -dir;
    maxForward = { f: (catchX - cfg.los) * carrierDir, x: b.x, y: b.y, direction: carrierDir };
    beginCatchAcquisition(b);
    lastInBounds = { x: W.ball.x, y: W.ball.y };
    resolveAttempt = null;
    throwInfo = null;
    W.ball.thrower = null;
    W.ball.target = null;
  }

  W.onBallGround = () => {
    if (W.ball.state !== 'air') return;
    if(pitchFlight){
      const spot={x:W.ball.x,y:W.ball.y};
      fumble={fumbler:qb,forcedBy:null,spot,backwardPass:true};
      W.ball.state='loose';W.ball.holder=null;W.ball.z=0;W.ball.vx*=.25;W.ball.vy*=.25;W.ball.vz=0;W.ball.tumble=true;
      W.event('pitch_loose_ball',{release_player_id:qb.id,spot:{x:spot.x/YD,y:spot.y/YD}});
      recordPitchStatFumble(W,qb.id,{x:pitchFlight.from.x/YD,y:pitchFlight.from.y/YD},{x:spot.x/YD,y:spot.y/YD},'ground_contact');
      return;
    }
    W.event('incomplete', { thrown_at: W.ball.thrownAt, target_id: W.ball.target?.id ?? null, time: W.t });
    finish('incomplete', { x: ballAtSnap.x, y: ballAtSnap.y });
  };

  // ---------------------------------------------------------------- contact
  function attemptForcedFumble(d, victim, closing) {
    if (fumble || !victim || W.ball.holder !== victim) return false;
    const force = 0.55 * (d.R.TAK ?? 60) + 0.45 * (d.R.STR ?? 60) + closing * 1.4;
    const security = victim.R.CAR ?? 65;
    const chance = clamp(0.012 + (force - security) * 0.0014, 0.003, 0.14);
    const draw = rand();
    W.auditDecision?.('forced_fumble_draw', { player_id: d.id, carrier_id: victim.id,
      force, security, chance, draw, closing_speed_yards_per_s: closing, success: draw < chance });
    if (draw >= chance) return false;
    const spot = { x: W.ball.x, y: W.ball.y };
    fumble = { fumbler: victim, forcedBy: d, spot };
    victim.hasBall = false; victim.mode = 'loose_ball';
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
    const seen=cfg.assignments?roleMemory.ball(p,'loose-ball'):null;
    if(cfg.assignments&&!seen){scanForObservation(p);setIntent(p,'locate loose football','scan for a visible loose ball');return;}
    const target=seen?.position??{x:W.ball.x,y:W.ball.y};
    p.dv = seek(p, target, clamp(0.76 + (awareness - 60) * 0.003, 0.58, 0.94), 22);
    p.face = Math.atan2(target.y - p.p.y, target.x - p.p.x);
    setIntent(p, 'pursue the loose football', 'read its current bounce and close to recover');
  }

  function fumbleReturnBrain(p, possessionTransition = false) {
    if (p.down) { p.dv = { x: 0, y: 0 }; return; }
    if (p === carrier) {
      const attack = p.team === 'O' ? dir : -dir;
      p.dv = seek(p, { x: p.p.x + attack * 4.5 * YD,
        y: clamp(p.p.y + (FIELD_W_YD / 2 * YD - p.p.y) * 0.12, 1.2 * YD,
                 (FIELD_W_YD - 1.2) * YD) }, 0.94, 8.5);
      setIntent(p, possessionTransition ? 'advance the return' : 'advance the recovered fumble', 'protect the ball and attack open field ahead');
      return;
    }
    if (p.team !== carrier.team) {
      if (cfg.assignments) { observedCarrierPursuit(p,'fumble_return'); return; }
      p.dv = seek(p, lead(p, carrier, 0.18), 0.96, 18);
      setIntent(p, possessionTransition ? 'pursue the returner' : 'pursue the fumble returner', 'close on the current carrier and attempt a tackle');
      return;
    }
    const seenCarrier=cfg.assignments?roleMemory.read(p,carrier,'support:'+carrierSince):null;
    if(cfg.assignments && !seenCarrier){
      scanForObservation(p);
      setIntent(p,'locate teammate carrier','find teammate possession before escorting');
      return;
    }
    const threat = cfg.assignments
      ? roleMemory.players(p,W.players.filter(q=>q.team!==carrier.team),'support-threats',{maxDistance:12*YD})
        .sort((a,b)=>dist(a.estimate.position,p.p)-dist(b.estimate.position,p.p)||a.player.id.localeCompare(b.player.id))[0]?.player
      : W.players.filter((q) => q.team !== carrier.team && !q.down)
        .sort((a, b) => d2(p, a) - d2(p, b) || a.id.localeCompare(b.id))[0];
    if (threat && d2(threat, p) < 1.0 && !p.engaged && !threat.engaged) {
      const returnEscort=!!fumbleRecovery||p.team==='D';
      if (sharedSnapshot) pendingFumbleEngagements.set(p.id, { blocker: p, defender: threat, returnEscort });
      else W.engage(p, threat,{returnEscort});
    }
    const attack = p.team === 'O' ? dir : -dir;
    const carrierPosition=seenCarrier?.position??carrier.p;
    p.dv = seek(p, { x: carrierPosition.x - attack * 2.0 * YD,
      y: carrierPosition.y + (((p.ai.index ?? 0) % 3) - 1) * 1.0 * YD }, 0.82, 12);
    setIntent(p, possessionTransition ? 'escort the carrier' : 'escort the fumble return', 'screen the nearest pursuit player');
  }

  function recoverFumble() {
    if (!fumble || fumbleRecovery || W.ball.state !== 'loose') return;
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
    fumbleRecovery = p; fumbleRecoverySpot = { x: W.ball.x, y: W.ball.y };
    interceptionPossession = null; // a new recovery needs its own possession/impetus ruling
    carrier = p; carrierSince = W.t; possession = p.team;
    acquisition = establishPossession({ player: p, ball: W.ball,
      direction: p.team === 'O' ? dir : -dir, fromOpponent: p.team !== fumble.fumbler.team });
    p.hasBall = true; p.mode = 'carry';
    W.ball.state = 'held'; W.ball.holder = p; W.ball.hand = 'carry';
    maxForward = { f: (W.ball.x / YD - cfg.los) * (p.team === 'O' ? dir : -dir),
      x: W.ball.x, y: W.ball.y, direction: p.team === 'O' ? dir : -dir };
    lastInBounds = { x: W.ball.x, y: W.ball.y };
    if(fumble.backwardPass){
      pitchRecovery={player_id:p.id,team:p.team,spot:{x:W.ball.x/YD,y:W.ball.y/YD},kind:'ground_recovery'};
      W.event('backward_pass_recovery',{passer_id:qb.id,recoverer_id:p.id,team:p.team,
        recovery_spot:pitchRecovery.spot});
      recordPitchStatRecovery(W,qb.id,pitchRecovery);
    }else W.event('fumble_recovery', { fumbler_id: fumble.fumbler.id, recoverer_id: p.id,
      team: p.team, recovery_spot: { x: W.ball.x / YD, y: W.ball.y / YD } });
  }

  function startTackle(d, contactSource = 'body', contactFact = null) {
    if (terminal || !carrier || d.team === carrier.team) return;
    if (repairedContact && (d.engaged || d.down || d.stumble > 1e-9 || (d.ai.missUntil ?? 0) > W.t)) return;
    if (tackle) {
      if (!repairedContact || tackle === sack || tackle.carrier !== carrier || tackle.tackler === d || tackle.assists.length >= 1) return;
      tackle.assists.push(d);
      W.wrap(d, carrier, { fall: 0.48, keepCarrier: 0.25,
        assist: { primary_id: tackle.tackler.id, source: contactSource, distance_meters: dist(d.p, carrier.p) } });
      d.mode = 'tackling'; d.pose = POSE.WRAP;
      setIntent(d, 'assist tackle', 'join existing wrap through physical contact');
      return;
    }
    W.event('tackle_contact', { defender_id: d.id, carrier_id: carrier.id, source: contactSource,
      distance_meters: dist(d.p, carrier.p), carrier_spot: { x: carrier.p.x / YD, y: carrier.p.y / YD } });
    const kinematics = repairedContact ? tackleContactKinematics(d, carrier, contactFact) : null;
    const closing = kinematics ? kinematics.relative_mps / YD : Math.hypot(d.v.x - carrier.v.x, d.v.y - carrier.v.y) / YD;
    const tak = d.R.TAK ?? 60;
    const btk = Math.max(carrier.R.BTK ?? 55, carrier.R.ELU ?? 55);
    const strength = (d.R.STR ?? 55) - (carrier.R.STR ?? 55);
    const finishChance = tackleFinishChance({ tak, btk, strength, closing });
    d.ai.lastTackleAttempt = W.t;
    if (attemptForcedFumble(d, carrier, closing)) return;
    // Read-only diagnostic, same contract as the run loop's run_tackle_draw.
    // One draw, as before; failed draws are logged too.
    const draw = rand();
    W.auditDecision?.('tackle_draw', { player_id: d.id, carrier_id: carrier.id, source: contactSource, ...(kinematics ?? {}),
      closing_speed_yards_per_s: closing, chance: finishChance, draw, success: draw < finishChance });
    if (draw < finishChance) {
      tackle = { tackler: d, carrier, t0: W.t, assists: [], wrapSpot: { x: W.ball.x, y: W.ball.y } };
      d.mode = 'tackling'; carrier.mode = 'tackled';
      d.pose = POSE.WRAP; carrier.pose = POSE.WRAP;
      W.wrap(d, carrier, { fall: 0.48, keepCarrier: 0.25 });
      setIntent(d, 'finish the tackle', 'wrap and drive through the carrier');
      setIntent(carrier, 'protect the football', 'fight for forward progress');
      W.event('tackle_attempt', { defender_id: d.id, carrier_id: carrier.id, carrier_spot: { x: carrier.p.x / YD, y: carrier.p.y / YD }, closing_speed: Number(closing.toFixed(2)), chance: Number(finishChance.toFixed(3)) });
    } else {
      d.stumble = 0.24;
      d.ai.missUntil = W.t + (repairedContact ? d.stumble : 1.0);
      carrier.stumble = 0.10;
      W.event('broken_tackle', { defender_id: d.id, carrier_id: carrier.id, carrier_spot: { x: carrier.p.x / YD, y: carrier.p.y / YD }, closing_speed: Number(closing.toFixed(2)) });
      setIntent(d, 'recover the pursuit angle', 'regain balance after the carrier escaped');
    }
  }

  function recordPassInterference(a, b, closingSpeed = null, contactFact = null) {
    if (passInterference || W.ball.state !== 'air' || !W.ball.target) return;
    const receiver = W.ball.target;
    const defender = a === receiver ? b : b === receiver ? a : null;
    if (!defender || receiver.team !== 'O' || defender.team !== 'D' || defender.down) return;
    // A receiver beyond the end line or a sideline is out of bounds, and no foul spot exists there.
    if (!inField(receiver.p) || !boundaryCatchEligible(receiver)) return;
    // Lab uses measured restriction rather than blanket overlap-as-DPI.
    // Retain the previous rule proxy for frozen ordinary calls.
    const restriction=cfg.legalAlignment?receiverRestrictionFact(receiver,defender,contactFact):null;
    if(cfg.legalAlignment&&!restriction)return;
    if(restriction)closingSpeed=restriction.closing_mps;
    const ballDistance = dist(receiver.p, W.ball) / YD;
    // Downfield contact while the pass is still travelling is the observable
    // foul fact. Contact near the line or at the catch point remains legal
    // coverage/catch contention and never becomes an inferred penalty.
    const landing = W.ball.landing;
    const planarSpeed = Math.max(1, Math.hypot(W.ball.vx, W.ball.vy));
    const remainingFlight = landing
      ? clamp(dist(W.ball, landing) / planarSpeed, 0, 1.25)
      : 0;
    const receiverReach = receiver.vmax * remainingFlight / YD + 1.25;
    const landingDistance = landing ? dist(receiver.p, landing) / YD : Infinity;
    if (!passInterferenceContactEligible({ downfieldYards: fOf(receiver), ballDistanceYards: ballDistance,
      landingDistanceYards: landingDistance, receiverReachYards: receiverReach,
      closingSpeedMps: closingSpeed })) return;
    passInterference = { defender, receiver, x: receiver.p.x / YD, y: receiver.p.y / YD };
    W.event('pass_interference', {
      defender_id: defender.id, receiver_id: receiver.id,
      spot: { x: passInterference.x, y: passInterference.y },
      ball_distance_yards: Number(ballDistance.toFixed(2)),
      closing_speed_mps: closingSpeed == null ? null : Number(closingSpeed.toFixed(2)),
      ...(restriction?{restriction}:{}),
    });
    // Record the foul while the ball remains live. The pass, catch, interception,
    // return, and whistle still resolve through the ordinary execution path;
    // the rules adapter evaluates acceptance after those live facts exist.
  }

  W.onTouch = (a, b, contactFact) => {
    if(cfg.localPossessionDispatch&&(a===qb||b===qb)&&a.team!==b.team){
      qb.ai.contactSinceDecision=true;if(qbAction)qbActionContact=true;
    }
    recordPassInterference(a, b, null, contactFact);
    if (!carrier || tackle && !repairedContact || terminal || (a !== carrier && b !== carrier)) return;
    const d = a === carrier ? b : a;
    if (d.team !== carrier.team && !d.down && (d.ai.missUntil ?? 0) <= W.t) startTackle(d, 'body', contactFact);
  };

  W.onContact = (a, b, closingSpeed) => {
    if(!cfg.legalAlignment)recordPassInterference(a, b, closingSpeed);
  };

  function rushPasser(d,local=null) {
    if (d.engaged) {
      tryShed(d);
      if (d.engaged) {
        const toward = cfg.assignments ? unit(-dir,0) : unit(qb.p.x - d.p.x, qb.p.y - d.p.y);
        d.dv = { x: toward.x * 1.8, y: toward.y * 1.8 };
        d.face = Math.atan2(toward.y, toward.x);
        return;
      }
    }
    // A rusher with his own evidence that a forward pass left (forward
    // airborne ball, no loose ball before it) does not go back to rushing the
    // passer when he loses the ball; he keeps the existing flight behavior.
    if (local?local.kind!=='flight'&&!local.events?.passEvidence:W.ball.holder === qb) {
      const observed=cfg.assignments?roleMemory.read(d,qb,'rush',{maxDistance:20*YD}):null;
      W.auditDecision?.('pass_rush_read', { player_id:d.id, target_id:qb.id,
        source:cfg.assignments?'memory_or_landmark':'live_qb_truth', estimate:observed });
      const outside = cfg.assignments?.defense[d.slot]?.rush_lane === 'outside';
      const target = cfg.assignments ? (observed?leadEstimate(observed,0.12):at(-5.2,0)) : lead(d,qb,0.12);
      if (outside) {
        const lateralSide = Math.sign(d.ai.routeStart.l) || 1;
        target.y += dir * lateralSide * 1.5 * YD;
        setIntent(d, 'contain the passer', 'rush while preserving outside leverage');
      } else setIntent(d, 'rush the passer', 'win your gap and get to the quarterback');
      d.dv = seek(d, target, 1, 22);
      const faceTarget=cfg.assignments?target:qb.p;
      d.face = Math.atan2(faceTarget.y - d.p.y, faceTarget.x - d.p.x);
      if (d2(d, qb) < d.r + qb.r + 0.2) {
        if (sharedSnapshot) {
          // Resolve a same-tick sack after all player decisions, before the
          // deferred QB release is committed.
          pendingSackCandidates.add(d);
        } else {
          W.event('sack', { defender_id: d.id, quarterback_id: qb.id, time: W.t });
          sack = { defender: d, t0: W.t };
          carrier = qb;
      lastInBounds = { x: W.ball.x, y: W.ball.y };
          const closing = Math.hypot(d.v.x - qb.v.x, d.v.y - qb.v.y) / YD;
          if (attemptForcedFumble(d, qb, closing)) return;
          d.pose = POSE.WRAP;
          tackle = { tackler: d, carrier: qb, t0: W.t };
          W.wrap(d, qb, { fall: 0.5, keepCarrier: 0.1 });
          finish('sack', { x: W.ball.x, y: W.ball.y });
        }
      }
    } else {
      d.dv = seek(d, at(0.8, d.ai.gapL ?? 0), 0.5, 8);
      setIntent(d, 'hold the gap', 'the ball is no longer with the passer');
    }
  }

  // -------------------------------------------------------------- agent brain
  // After a turnover the offense becomes the defence: they pursue the returner
  // from live positions instead of continuing their routes.
  // Assigned post-possession opponent pursuit only. A visible carrier body is
  // a coarse possession cue (not a measured view of the ball in the hands).
  // The scheduler still knows the possession phase; it must not steer from
  // hidden carrier coordinates. Physical touch remains a separate opportunity.
  function observedCarrierPursuit(p, phase) {
    const awareness = p.team === 'D' ? (p.R.PRC ?? p.R.AWR ?? 60) : (p.R.AWR ?? 60);
    const delay = clamp(0.34 - awareness * 0.0026, 0.12, 0.30);
    const estimate=roleMemory.read(p,carrier,'carrier:'+carrierSince,{delay});
    const visibleEstimate=estimate;
    if (p.engaged) {
      tryShed(p);
      if (p.engaged) {
        // Local physical engagement is a known contact, not carrier perception.
        const toward = unit(p.engaged.p.x - p.p.x, p.engaged.p.y - p.p.y);
        p.dv = { x: toward.x * 1.7, y: toward.y * 1.7 };
        p.face = Math.atan2(toward.y, toward.x);
        setIntent(p, 'shed the block', 'resolve local contact before pursuit');
        return;
      }
    }
    if (!visibleEstimate) {
      // Brake while scanning from the player's own heading, not towards an
      // unobserved location. Retain physical momentum rather than teleporting.
      scanForObservation(p);
      setIntent(p, 'locate the carrier', 'scan for a visible possession cue');
      W.auditDecision?.('possession_search', { player_id: p.id, carrier_id: carrier.id,
        phase, carrier_since_s: carrierSince, reaction_delay_s: delay,
        estimate: estimate ?? null });
      return;
    }
    const leadScale = clamp(0.22 + (p.R.PUR ?? awareness) * 0.0012, 0.24, 0.36);
    // Post-catch pursuit needs an interception angle, not a fixed 0.3s
    // chase point. Retain the old turn-over return policy as a separate control.
    const intercept=phase==='post_catch'?pursuitIntercept(p.p,p.vmax*0.98,visibleEstimate,undefined,pursuitLead(p.R.PUR)):null;
    const target = intercept?.target ?? leadEstimate(visibleEstimate,leadScale);
    p.dv = seek(p, target, 0.98, 20);
    p.face = Math.atan2(target.y - p.p.y, target.x - p.p.x);
    W.auditDecision?.('possession_pursuit', { player_id: p.id, carrier_id: carrier.id,
      phase, carrier_since_s: carrierSince, reaction_delay_s: delay,
      target_source: 'delivered_carrier_estimate', estimate: visibleEstimate,
      lead_seconds: intercept?.seconds ?? leadScale, target_m: target,
      pursuit_geometry:intercept?'bounded_kinematic_intercept':'fixed_lead' });
    setIntent(p, phase === 'turnover_return' ? 'pursue the returner' : phase==='fumble_return'?'pursue the fumble returner':'pursue the carrier',
      'close from the delayed observed carrier position');
  }

  function pursuerBrain(p) {
    if (cfg.assignments) { observedCarrierPursuit(p, 'turnover_return'); return; }
    if (p.engaged) {
      tryShed(p);
      if (p.engaged) {
        const toward = unit(carrier.p.x - p.p.x, carrier.p.y - p.p.y);
        p.dv = { x: toward.x * 1.7, y: toward.y * 1.7 };
        p.face = Math.atan2(toward.y, toward.x);
        setIntent(p, 'shed the block', 'get free and close on the returner');
        return;
      }
    }
    const leadScale = clamp(0.22 + (p.R.PUR ?? p.R.AWR ?? 60) * 0.0012, 0.24, 0.36);
    const target = lead(p, carrier, leadScale);
    p.dv = seek(p, target, 0.98, 20);
    W.auditDecision?.('possession_pursuit', { player_id: p.id, carrier_id: carrier.id,
      phase: 'turnover_return', carrier_since_s: carrierSince, target_source: 'live_carrier_truth', target_m: target });
    p.face = Math.atan2(carrier.p.y - p.p.y, carrier.p.x - p.p.x);
    setIntent(p, 'pursue the returner', 'take the interception angle from the live carrier position');
  }

  function leadRunBlock(p) {
    if(p.engaged){
      const d=p.engaged;
      p.dv={x:dir*1.8,y:0};p.face=Math.atan2(d.p.y-p.p.y,d.p.x-p.p.x);
      setIntent(p,'lead block','drive the engaged defender away from the carrier lane');
      return;
    }
    const release=cfg.assignments?.offense[p.slot]?.screen_release;
    const expected=release?at(release.forward-2,release.lateral):rpoRbMesh;
    const gazePoint=p.ai.leadCarrierEstimate?.position??expected;
    const desired=Math.atan2(gazePoint.y-p.p.y,gazePoint.x-p.p.x);
    p.ai.leadGaze=turnHeadingToward(p.ai.leadGaze??p.h,desired,PLAYER_GAZE_TURN_RATE/DECISION_HZ);
    const seen=roleMemory.read(p,carrier,'lead-carrier:'+carrierSince,{heading:p.ai.leadGaze,maxDistance:18*YD});
    if(!seen){
      if(release){p.dv=seek(p,at(release.forward,release.lateral),.82,9);}
      else scanForObservation(p);
      setIntent(p,'locate teammate carrier','continue called lead landmark until local possession cue');return;
    }
    p.ai.leadCarrierEstimate=seen;
    const ahead={x:seen.position.x+dir*3*YD,y:seen.position.y+(p.ai.routeStart.l<0?-1:1)*YD};
    const threats=roleMemory.players(p,defense,'lead-block-threat',{maxDistance:14*YD})
      .filter(({estimate})=>(estimate.position.x-seen.position.x)*dir>=-.5*YD &&
        dist(estimate.position,ahead)<7*YD)
      .sort((a,b)=>dist(a.estimate.position,ahead)-dist(b.estimate.position,ahead)||a.player.id.localeCompare(b.player.id));
    const threat=threats[0];
    const target=threat?pursuitIntercept(p.p,p.vmax*.9,threat.estimate)?.target??leadEstimate(threat.estimate,.18):ahead;
    p.dv=seek(p,target,.9,12);p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
    W.auditDecision?.('lead_block_read',{player_id:p.id,target_id:threat?.player.id??null,source:'delivered_memory',target_m:target});
    if(threat&&!threat.player.engaged&&d2(p,threat.player)<=p.r+threat.player.r+.15){
      // Same shared-snapshot arbitration used by existing support contact.
      if(sharedSnapshot)pendingFumbleEngagements.set(p.id,{blocker:p,defender:threat.player});
      else W.engage(p,threat.player);
    }
    setIntent(p,'lead block',threat?'close on observed pursuit threat':'advance to lead landmark');
  }

  function assignedRunBlock(p,localRunPhase=null) {
    const give=localRunPhase===null?rpoChoice==='give':localRunPhase==='give';
    const beforeExchange=localRunPhase===null?rpoChoice===null:localRunPhase==='mesh';
    const track=zoneTrack(p);
    const task=cfg.assignments.offense[p.slot];
    const targetSlot=task.target_slot;
    p.ai.pullIndex ??= 0;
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
        setIntent(p,'pull backside guard','cross behind line before engaging assigned edge');
        return;
      }
      W.event('pull_complete',{player_id:p.id,target_slot:task.target_slot});
    }
    if(p.engaged&&task.combination_with){
      const climb=combinationClimb(W,p,{side,track:zoneTrack,named:targetSlot??null,
        observed:()=>roleMemory.players(p,defense.filter(q=>q.info.group==='LB'),'combo-second-level',{maxDistance:8*YD}),
        local:(spot)=>({f:(spot.x/YD-cfg.los)*dir,l:(spot.y/YD-cfg.ballY)*dir}),distance:(spot)=>dist(spot,p.p)});
      if(climb){
        p.ai.comboClimb=climb.target;
        pendingComboReleases.set(p.id,{engagement:climb.engagement,blocker:p,partner:climb.partner,target:climb.target});
        p.dv=seek(p,leadEstimate(climb.estimate,.18),.85,10);
        setIntent(p,'combination climb','release to the observed second-level threat');
        return;
      }
    }
    if(p.engaged){
      p.dv=seek(p,at(give?2:.35,track??p.ai.routeStart.l),.65,8);
      p.face=Math.atan2(p.engaged.p.y-p.p.y,p.engaged.p.x-p.p.x);
      p.pose=POSE.BLOCK;
      setIntent(p,'drive assigned block','maintain local physical engagement');
      return;
    }
    const climbing=p.ai.comboClimb&&!p.ai.comboClimb.down
      &&roleMemory.read(p,p.ai.comboClimb,'rpo-zone-track',{maxDistance:10*YD})?p.ai.comboClimb:null;
    const options=climbing?[climbing]:rankBlockTargets(p,localRunPhase);
    const d=options.find(q=>!q.engaged||q.engaged===p||canCombine(p,q));
    const observed=d?roleMemory.read(p,d,targetSlot?'named-block':'rpo-zone-track',
      {maxDistance:targetSlot?18*YD:10*YD}):null;
    let target=observed?leadEstimate(observed,.12):at(give?1.5:-.3,track??p.ai.routeStart.l);
    // Linemen stay at the line only while the ball can still be thrown (RPO).
    // On a called run they may climb at once, as on the split run engine.
    if(track!=null&&beforeExchange&&!designedGive)target={...target,x:(cfg.los+dir*Math.min(.45,(target.x/YD-cfg.los)*dir))*YD};
    p.dv=seek(p,target,.88,12);
    p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
    setIntent(p,'execute assigned run block',observed?'engage observed local threat':'hold assigned landmark');
    W.auditDecision?.('shared_run_block',{player_id:p.id,target_id:d?.id??null,
      track,target_m:target,declared_target:targetSlot??null,source:observed?'delivered_memory':'assignment_landmark'});
    if(observed)engageBlocker(p,d,climbing?'check_release':'pass_set',localRunPhase);
  }

  function offenseBrain(p, local=null) {
    if (!snapped) { p.dv = { x: 0, y: 0 }; p.face = dir > 0 ? 0 : Math.PI; return; }
    if (!local && carrier && p === carrier) { carrierBrain(p); return; }
    if (!local && carrier && p.team !== carrier.team) { pursuerBrain(p); return; }
    if (!local && cfg.assignments && carrier && p.team === carrier.team) {
      const task=cfg.assignments.offense[p.slot];
      if(carrier.team==='O'&&!fumble&&(rpoChoice==='give'||carrier===runRunner)&&blockingTask(p)){assignedRunBlock(p,'give');return;}
      if(carrier.team==='O'&&!fumble&&(task?.screen_release&&p.ai.screenReleased || rpoChoice==='give'&&task?.rpo_track!=null)){
        leadRunBlock(p);return;
      }
      fumbleReturnBrain(p, true); return;
    }
    if (p === qb) {
      if (!received) { p.dv = { x: 0, y: 0 }; return; }
      if (W.ball.holder !== qb) { p.dv = { x: 0, y: 0 }; setIntent(p, 'follow the throw', 'watch the ball and stay available'); return; }
      if (meshPending()) {
        p.dv=seek(p,rpoQbMesh,.7,9);
        const gaze=rpo?rpoKeyEstimate?.position??at(3,0):rpoRbMesh;
        p.face=Math.atan2(gaze.y-p.p.y,gaze.x-p.p.x);
        setIntent(p,playAction?'play-action mesh':rpo?'RPO mesh':'handoff mesh',playAction?'sell the called fake while retaining control':rpo?'hold ball at mesh and read designated defender':'approach assigned exchange point');
        return;
      }
      if(cfg.localPossessionDispatch){
        const pressure=sensedPressure(),drop=at(dropDepth,0);
        const move=p.ai.escape&&p.ai.escapeTarget?{target:p.ai.escapeTarget,mode:'escape'}:pocketLandmark({position:p.p,drop,at,direction:dir,pressure});
        p.dv=seek(p,move.target,move.mode==='escape'?.85:.8,9);
        // Continue reading downfield while moving, including escapes. Actual
        // heading turns at the existing physical rate; no instantaneous snap.
        p.face=dir>0?0:Math.PI;
        W.auditDecision?.('qb_pocket_move',{player_id:p.id,mode:move.mode,target_m:move.target,position_m:{...p.p},velocity_mps:{...p.v},desired_velocity_mps:{...p.dv},pressure_source:pressure.source});
        setIntent(p,move.mode,'move relative to pocket and delivered pressure cues');return;
      }
      if (p.ai.escape) {
        p.dv = { x: p.ai.escape.x * p.vmax * 0.85, y: p.ai.escape.y * p.vmax * 0.85 };
        p.face = Math.atan2(p.ai.escape.y, p.ai.escape.x);
        return;
      }
      const drop = at(dropDepth, 0);
      const elapsed = W.t - (W.ball.receivedAt ?? 0);
      if ((playAction?W.t-(qb.ai.playActionFakeAt??W.t):elapsed) < 1.25) {
        p.dv = seek(p, drop, 0.8, 9);
        p.face = dir > 0 ? 0 : Math.PI;
        setIntent(p, 'drop from the gun', 'set the feet and keep the eyes downfield');
      } else {
        const drift = closestRusherSide();
        p.dv = seek(p, { x: p.p.x + dir * 0.4 * YD, y: p.p.y + drift * 0.5 * YD }, 0.32, 6);
        p.face = dir > 0 ? 0 : Math.PI;
      }
      return;
    }
    if (meshPending() && p===runRunner) {
      p.dv=seek(p,rpoRbMesh,jet?.82:.8,9);
      p.face=Math.atan2(p.dv.y,p.dv.x);
      setIntent(p,playAction?'play-action mesh runner':rpo?'RPO mesh runner':'handoff mesh runner','approach physical exchange point');
      return;
    }
    if(pitchFlight&&p===runRunner){
      p.face=Math.atan2(qb.p.y-p.p.y,qb.p.x-p.p.x);
      const sensed=roleMemory.ball(p,'pitch-flight',{heading:p.h,maxDistance:14*YD});
      const estimate=sensed?roleMemory.deliveredBallCatchPoint(p,'pitch-flight',sensed):null;
      p.ai.receiverBallRecognized=!!estimate;
      if(estimate){p.dv=seek(p,estimate,1,14);p.face=Math.atan2(estimate.y-p.p.y,estimate.x-p.p.x);
        setIntent(p,'pursue backward pitch','track the observed live pitch with the designated receiver');return;}
    }
    if(playAction&&p===rb&&p.ai.playActionFakeAt!=null){
      const target=at(2,side*RUN_GAP_LATERAL.play_side_a);
      p.dv=seek(p,target,.90,10);p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
      setIntent(p,'sell fake run','carry out called backfield fake without possession');return;
    }
    if(local&&blockingTask(p)&&(designedGive||rpo&&(local.kind==='pocket'||local.kind==='candidate'||local.kind==='unknown'))){
      // Designed run is known to its own blockers. RPO linemen remain on
      // their tracks until a local ball cue, not the hidden QB branch.
      assignedRunBlock(p,p.ai.localRunBlockPhase??'mesh');return;
    }
    if(meshPending()&&blockingTask(p)){assignedRunBlock(p);return;}
    const release = cfg.assignments?.offense[p.slot]?.screen_release;
    if (release && received && W.t - W.ball.receivedAt >= release.after_seconds) {
      if(p.engaged){
        const engagement=W.engagements.find(e=>e.a===p||e.b===p);
        if(engagement){
          if(sharedSnapshot)pendingScreenReleases.set(p.id,{p,engagement});
          else W.disengage(engagement);
        }
      }
      if (!p.ai.screenReleased) {
        p.ai.screenReleased = true;
        W.event('screen_release', {player_id:p.id, role:p.roleKey,
          landmark:{forward_yards:release.forward,lateral_yards:release.lateral}});
      }
      const target = at(release.forward,release.lateral);
      p.dv = seek(p,target,0.82,9);
      p.face = Math.atan2(target.y-p.p.y,target.x-p.p.x);
      setIntent(p,'release for screen','move to the assigned behind-line escort landmark');
      return;
    }
    if (cfg.assignments ? cfg.assignments.offense[p.slot].kind === 'block' || (rpo && p===rb && rpoChoice==='pass') || (cfg.assignments.offense[p.slot].check_release && p.engaged) : ['LT', 'LG', 'C', 'RG', 'RT', 'TE'].includes(p.slot)) {
      if (p.engaged) {
        const d = p.engaged;
        const track=cfg.legalAlignment&&rpo&&rpoChoice===null?cfg.assignments.offense[p.slot]?.rpo_track:null;
        const pocket = cfg.assignments ? at(-5.2,0) : qb.p;
        const toward = unit(pocket.x - p.p.x, pocket.y - p.p.y);
        p.dv = track!=null?seek(p,at(.35,track),.55,8):{ x: toward.x * 1.6, y: toward.y * 1.6 };
        p.face = Math.atan2(d.p.y - p.p.y, d.p.x - p.p.x);
        p.pose = POSE.BLOCK;
        // Label only: an earlier local role may have left its own text.
        setIntent(p, cfg.assignments?.offense[p.slot]?.kind === 'block' ? `pass set ${p.slot}` : p.ai.assignment, `anchor against ${d.slot} and keep the pocket`);
        return;
      }
      if (p.ai.nextTargetAt == null || W.t >= p.ai.nextTargetAt || !p.ai.blockOn || (!cfg.assignments && (p.ai.blockOn.down || p.ai.blockOn.engaged))) {
        p.ai.blockOn = chooseBlockTarget(p);
        p.ai.nextTargetAt = W.t + 0.15;
        W.auditDecision?.('protection_target', { player_id:p.id, target_id:p.ai.blockOn?.id??null,
          area:cfg.assignments?.offense[p.slot]?.protection_area??null, source:cfg.assignments?'memory':'live_rusher_truth' });
      }
      const d = p.ai.blockOn;
      if (cfg.assignments?.offense[p.slot]?.kind === 'block') setIntent(p, `pass set ${p.slot}`, d ? `pick up ${d.slot}` : 'hold the protection area');
      const observed = cfg.assignments && d ? roleMemory.read(p,d,'protection',{maxDistance:14*YD}) : null;
      if (d && (!cfg.assignments || observed)) {
        p.ai.blockOn = d;
        let target = observed ? leadEstimate(observed,0.12) : lead(p,d,0.12);
        const track=cfg.legalAlignment&&rpo&&rpoChoice===null?cfg.assignments.offense[p.slot]?.rpo_track:null;
        if(track!=null){
          target={x:(cfg.los+dir*Math.min(.45,(target.x/YD-cfg.los)*dir))*YD,y:target.y};
          W.auditDecision?.('rpo_block_track',{player_id:p.id,target_id:d.id,track,source:'delivered_memory',target_m:target});
        }
        p.dv = seek(p, target, 0.9, 14);
        const faceTarget=cfg.assignments?target:d.p;
        p.face = Math.atan2(faceTarget.y - p.p.y, faceTarget.x - p.p.x);
        engageBlocker(p, d);
      } else {
        const area = cfg.assignments?.offense[p.slot]?.protection_area;
        const track=rpo&&rpoChoice===null?cfg.assignments.offense[p.slot].rpo_track:null;
        p.dv = seek(p, track!=null?at(-.3,track):at(-1.0, area ? clamp(p.ai.routeStart.l, area[0], area[1]) : p.ai.zoneL ?? lOf(p) * 0.5), 0.5, 8);
      }
      return;
    }
    // Receivers and the back follow their route landmarks from live positions.
    if (cfg.assignments?.offense[p.slot].check_release && !p.ai.protectionReleased) {
      const elapsed = W.t - (W.ball.receivedAt ?? W.t);
      const threats=roleMemory.players(p,defense,'protection',{maxDistance:14*YD});
      const pocket=at(-5.2,0);
      const threat=threats.filter(({estimate})=>dist(estimate.position,pocket)<3.2*YD &&
        (estimate.position.x/YD-cfg.los)*dir<1.5)
        .sort((a,b)=>dist(a.estimate.position,pocket)-dist(b.estimate.position,pocket)||a.player.id.localeCompare(b.player.id))[0];
      W.auditDecision?.('check_release_read', { player_id:p.id, threat_id:threat?.player.id??null,
        elapsed_s:elapsed, received, source:'memory' });
      if (threat) {
        p.dv = seek(p, leadEstimate(threat.estimate,0.1), 0.75, 12);
        engageBlocker(p, threat.player, 'check_release');
        setIntent(p, 'check protection', 'protect against the observed pressure');
        return;
      }
      if (!received || elapsed < 0.9) {
        p.dv = seek(p, at(-1.5, p.ai.routeStart.l), 0.5, 8);
        setIntent(p, 'check protection', 'hold in protection while reading the rush');
        return;
      }
      p.ai.protectionReleased = true;
      W.event('protection_release', { player_id: p.id, role: p.roleKey });
    }
    if (!cfg.assignments && p === rb) {
      const elapsed = W.t - (W.ball.receivedAt ?? 0);
      if (elapsed < 0.9 && !p.engaged && !throwInfo) {
        // Scan the rush before releasing.
        const threat = defense.filter((q) => q.info.group === 'DL' && !q.down)
          .sort((a, b) => d2(a, qb) - d2(b, qb))[0];
        if (threat && d2(threat, qb) < 3.2 * YD) {
          p.dv = seek(p, lead(p, threat, 0.1), 0.75, 12);
          engageBlocker(p, threat);
          setIntent(p, 'check protection', 'step into the nearest pressure before releasing');
          return;
        }
      }
    }
    const target = routeTarget(p);
    if (target) {
      p.dv = seekInField(p, target, 0.95, 11);
      p.face = Math.atan2(dir * (target.y - p.p.y) * 0 + (target.y - p.p.y), target.x - p.p.x);
    } else {
      p.dv = seek(p, at(4, lOf(p)), 0.5, 8);
    }
    if (local ? local.kind==='flight' : throwInfo) {
      if (local ? local.kind==='flight' : W.ball.state === 'air') {
        if (!cfg.assignments && cfg.behaviorMode === 'detailed') {
          // Preserve the unassigned detailed replay as a legacy comparison.
          // V1 Complete always supplies assignments and follows the causal path.
          legacyDetailedReceiverPursuit(p);
        } else {
          // Estimate the landing point from the ball's currently observable state.
          // The simulator's exact future landing coordinate is private physics state.
          const passerPosition=cfg.assignments?at(-5.2,0):qb.p;
          const passerHeading = Math.atan2(passerPosition.y - p.p.y, passerPosition.x - p.p.x);
          if(!local)p.ai.gazeHeading = turnHeadingToward(p.ai.gazeHeading ?? p.h, passerHeading,
            PLAYER_GAZE_TURN_RATE / DECISION_HZ);
          const estimate = local?roleMemory.deliveredBallCatchPoint(p,'possession-cue-ball',local.ball):estimateObservedBallCatchPoint(p);
          if(cfg.assignments)p.ai.receiverBallRecognized=!!estimate;
          W.auditDecision?.('receiver_ball_read',{player_id:p.id,estimate:estimate??null,
            gaze:p.ai.gazeHeading,route_index:p.ai.routeIndex??null});
          if (estimate) {
            p.dv = seekInField(p, estimate, 1, 14);
            setIntent(p, 'adjust to observed pass', 'pursue the estimated catch point from the live ball trajectory');
          }
        }
      }
    }
  }

  function legacyDetailedReceiverPursuit(p) {
    const ball = W.ball;
    p.dv = seek(p, { x: ball.landing?.x ?? ball.x, y: ball.landing?.y ?? ball.y }, 1, 14);
  }

  function closestRusherSide() {
    const r = nearestObservedRusher();
    if (!r) return 0;
    return Math.sign((r.estimate.position.y - qb.p.y) * dir || 1);
  }

  function captureObservedBall(p, observations, heading, fieldOfView) {
    if (!observations.has(p.id)) {
      observations.set(p.id, new ObservationMemory({ reactionDelaySeconds: cfg.assignments ? ratedReactionDelay(footballAwareness(p), 0.14) : 0.14,
        maxMemorySeconds: 0.9, maxPredictionSeconds: 0.18, confidenceDecaySeconds: 0.45,
        uncertaintyGrowthMetersPerSecond: 1.5 }));
    }
    const memory = observations.get(p.id);
    const ballObservation = { id: 'ball', p: { x: W.ball.x, y: W.ball.y },
      v: { x: W.ball.vx, y: W.ball.vy }, z: W.ball.z, vz: W.ball.vz, r: BALL_R };
    memory.capture(p, ballObservation, W.players, W.t, {
      heading, fieldOfView, maxDistance: 55 * YD,
      observerEyeHeight: 1.72, targetEyeHeight: Math.max(0.2, W.ball.z), defaultBlockerHeight: 1.9,
    });
    memory.advance(W.t);
    const estimate = memory.estimate('ball', W.t);
    if (!estimate || estimate.confidence < 0.12) return null;
    return { estimate, observation: memory.lastSeen.get('ball') };
  }

  function estimateObservedBallLanding(p) {
    if (cfg.behaviorMode === 'retro' && !cfg.assignments) {
      return estimateBallLanding({ position: { x: W.ball.x, y: W.ball.y }, velocity: { x: W.ball.vx, y: W.ball.vy },
        z: W.ball.z, vz: W.ball.vz, uncertaintyMeters: 0 }, G);
    }
    const sighting = captureObservedBall(p, defenderBallObservations, p.h, DEFENDER_FIELD_OF_VIEW);
    if (!sighting) return null;
    observedDefenderBallPredictions++;
    // Assigned defenders pursue an observable catch-height interception point,
    // not the ground landing of an untouched pass. Use the same drag-aware
    // estimator and observation age as the receiver, with independent memory.
    if (cfg.assignments) {
      const { estimate, observation } = sighting;
      return estimateBallCatchPoint({ position: observation.position, velocity: observation.velocity,
        z: observation.z, vz: observation.vz, ageSeconds: estimate.ageSeconds,
        uncertaintyMeters: estimate.uncertaintyMeters }, AERO.spiral);
    }
    return estimateBallLanding(sighting.estimate, G);
  }

  function estimateObservedBallCatchPoint(p) {
    if (cfg.behaviorMode === 'retro' && !cfg.assignments) {
      return estimateBallCatchPoint({ position: { x: W.ball.x, y: W.ball.y }, velocity: { x: W.ball.vx, y: W.ball.vy },
        z: W.ball.z, vz: W.ball.vz, uncertaintyMeters: 0 }, AERO.spiral);
    }
    const sighting = captureObservedBall(p, receiverBallObservations,
      p.ai.gazeHeading ?? p.h, RECEIVER_FIELD_OF_VIEW);
    if (!sighting) return null;
    observedReceiverBallPredictions++;
    const { estimate, observation: observedBall } = sighting;
    const landing = estimateBallCatchPoint({
      position: observedBall.position, velocity: observedBall.velocity,
      z: observedBall.z, vz: observedBall.vz,
      ageSeconds: estimate.ageSeconds, uncertaintyMeters: estimate.uncertaintyMeters,
    }, AERO.spiral);
    return landing;
  }

  const runCarrier = createRunnerPolicy({ cfg, W, rb:runRunner, qb, offense, defense, roleMemory, get,
    fOf, lOf, d2, seek, setIntent, side, dir });

  function carrierBrain(p) {
    if (tackle) { p.dv = { x: p.v.x, y: p.v.y }; return; }
    if (cfg.unifiedScrimmage && (rpoChoice === 'give' || designedGive) && p === runRunner) {
      collectBall(p);
      if((jet||pitch)&&!p.ai.perimeterTurn){
        const forward=fOf(p),lateral=side*lOf(p);
        const helpers=roleMemory.players(p,offense.filter(q=>q!==p&&q!==qb),'rb-front',{maxDistance:12*YD}).map(x=>x.estimate.position);
        const threats=roleMemory.players(p,defense,'rb-front',{maxDistance:12*YD}).map(({player,estimate})=>({id:player.id,
          blocked:helpers.some(h=>dist(h,estimate.position)<1),
          lateral:side*(estimate.position.y/YD-cfg.ballY)*dir,forward:(estimate.position.x/YD-cfg.los)*dir}));
        const turn=perimeterTurn({lateral,forward,threats});
        if(!turn){
          p.dv=seek(p,at(Math.max(-2.5,forward+.75),side*PERIMETER.aim),.96,9);
          p.face=Math.atan2(p.dv.y,p.dv.x);
          setIntent(p,'press sweep perimeter','gain width before turning upfield');return;
        }
        W.event('sweep_turn_upfield',{player_id:p.id,reason:turn,forward_yards:forward,lateral_yards:lOf(p)});
        p.ai.perimeterTurn=turn;
        // At the edge he is in open field. Cut off from it, he reads the lanes.
        if(turn!=='path_closed')p.ai.runnerState='open_field';
      }
      p.ai.aimingLane ??= side * RUN_GAP_LATERAL[cfg.assignments.offense[p.slot].aiming_gap ?? 'play_side_a'];
      runCarrier(p, carrierSince);
      return;
    }
    const forwards = p.team === 'O' ? dir : -dir;
    // Aim at open grass: step away from the nearest defender while keeping forward.
    let nearest = null, nearestD = Infinity;
    const threats=cfg.assignments?roleMemory.players(p,W.players.filter(q=>q.team!==p.team),'carrier-threats',{maxDistance:12*YD})
      .map(x=>x.estimate.position):W.players.filter(q=>q.team!==p.team&&!q.down).map(q=>q.p);
    for (const point of threats) {
      const d = dist(point,p.p);
      if (d < nearestD) { nearest = point; nearestD = d; }
    }
    let avoid = { x: 0, y: 0 };
    if (nearest && nearestD < 3.2 * YD) {
      const away = unit(p.p.x - nearest.x, p.p.y - nearest.y);
      avoid = { x: away.x * 0.9, y: away.y * 0.9 };
    }
    const ahead = { x: p.p.x + forwards * 3.0 * YD, y: p.p.y + (avoid.y * 3 + p.v.y * 0.15) };
    collectBall(p);
    p.dv = seek(p, ahead, 0.98, 10);
    p.face = Math.atan2(p.dv.y, p.dv.x);
    setIntent(p, p.team === 'O' ? (rpoChoice==='give'?'advance RPO give':'run after the catch') : 'return the interception', 'take the open grass and make the first defender miss');
  }

  // Motion man and his man defender, from the split run engine. Everyone else
  // is set. The defender slides with what he has seen, not with the truth.
  function jetMotionSteer(p){p.dv=seek(p,rpoRbMesh,.9,10);p.face=Math.atan2(p.dv.y,p.dv.x);}
  function preSnapMotion(p){
    p.dv={x:0,y:0};
    if(p===runRunner){jetMotionSteer(p);return;}
    const shell=p.team==='D'?cfg.assignments.defense[p.slot].pre_snap:null;
    if(shell?.kind!=='man'||shell.target_slot!==runRunner.slot)return;
    const seen=roleMemory.read(p,runRunner,'pre-snap-man',{maxDistance:24*YD,heading:dir>0?Math.PI:0});
    p.face=dir>0?Math.PI:0;
    if(!seen)return;
    const depth=p.ai.motionDepth??=Math.max(1.5,fOf(p));
    const target=at(depth,(seen.position.y/YD-cfg.ballY)*dir);
    p.dv=seek(p,target,.65,9);
    setIntent(p,'follow motion','slide with the assigned receiver before the snap');
    W.auditDecision?.('pre_snap_man_adjustment',{player_id:p.id,target_id:runRunner.id,source:'delivered_memory',target_m:target});
  }
  // How long he needs to the snap spot: his own body, run alone.
  function jetMotionSeconds(){
    const p=Object.assign(Object.create(Object.getPrototypeOf(runRunner)),runRunner,
      {p:{...runRunner.p},v:{...runRunner.v},ext:{x:0,y:0},ai:{}});
    let steps=0;
    while(side*lOf(p)<-2.5&&steps*physicsDt<2.5){jetMotionSteer(p);p.locomote(physicsDt);steps++;}
    return steps*physicsDt;
  }

  function collectBall(p) {
    if (cfg.unifiedScrimmage && (W.ball.holder!==p||W.ball.state!=='held'||!p.hasBall))
      throw Error('unified carrier lacks physical possession');
    if (W.ball.holder !== p) {
      W.ball.holder = p;
      W.ball.state = 'held';
      W.ball.hand = 'carry';
      p.hasBall = true;
    }
  }

  function defenseBrain(p, local=null) {
    if (!snapped) { p.dv = { x: 0, y: 0 }; p.face = dir > 0 ? Math.PI : 0; return; }
    if (!local && cfg.assignments && carrier && p.team === carrier.team) { fumbleReturnBrain(p, true); return; }
    if (!local && carrier && p.team !== carrier.team) {
      if (cfg.assignments) { observedCarrierPursuit(p, 'post_catch'); return; }
      if (p.engaged) {
        tryShed(p);
        if (p.engaged) {
          const toward = unit(carrier.p.x - p.p.x, carrier.p.y - p.p.y);
          p.dv = { x: toward.x * 1.7, y: toward.y * 1.7 };
          p.face = Math.atan2(toward.y, toward.x);
          setIntent(p, `shed ${p.engaged.slot}`, 'get free and close on the carrier');
          return;
        }
      }
      const pursuitDelay = clamp(0.34 - (p.R.PUR ?? p.R.AWR ?? 60) * 0.0026, 0.12, 0.30);
      const readyAt = carrierSince + pursuitDelay;
      if (W.t < readyAt) {
        p.dv = seek(p, at(2.0, lOf(p)), 0.5, 8);
        setIntent(p, p.ai.assignment, 'hold leverage until the ball is secured');
        return;
      }
      const leadScale = clamp(0.22 + (p.R.PUR ?? 60) * 0.0012, 0.24, 0.36);
      const target = lead(p, carrier, leadScale);
      p.dv = seek(p, target, 0.98, 20);
      W.auditDecision?.('possession_pursuit', { player_id: p.id, carrier_id: carrier.id,
        phase: 'post_catch', carrier_since_s: carrierSince, ready_at_s: readyAt,
        target_source: 'live_carrier_truth', target_m: target });
      p.face = Math.atan2(carrier.p.y - p.p.y, carrier.p.x - p.p.x);
      setIntent(p, 'pursue the carrier', 'take the interception angle from the live carrier position');
      return;
    }
    const defensiveTask=cfg.assignments?.defense[p.slot];
    const initialTask=cfg.unifiedScrimmage?(defensiveTask?.pre_snap??defensiveTask):defensiveTask;
    if(cfg.unifiedScrimmage&&initialTask?.kind==='gap_fit'){
      if(p.engaged){tryShed(p);if(p.engaged){p.dv={x:-dir*1.7,y:0};return;}}
      const target=at(-.8,RUN_GAP_LATERAL[initialTask.gap]*side);
      p.dv=seek(p,target,.88,14);p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
      W.auditDecision?.('assigned_gap_fit',{player_id:p.id,gap:initialTask.gap,target_m:target,source:'assigned_landmark'});
      // Physical contact is resolved after the shared controller pass.
      if((local||received&&W.ball.holder===qb)&&d2(p,qb)<p.r+qb.r+.2)pendingSackCandidates.add(p);
      setIntent(p,'fit assigned gap','attack gap landmark without reading opponent play call');
      return;
    }
    if (initialTask?.kind === 'rush') {
      // A rusher may intentionally contest a ball only after the same observed
      // flight cue as any other defender. Accidental body tips are not modeled.
      if(local?local.kind==='flight':W.ball.state==='air')p.ai.ballContestRecognized=!!(local?roleMemory.deliveredBallCatchPoint(p,'possession-cue-ball',local.ball):estimateObservedBallLanding(p));
      rushPasser(p,local); return;
    }
    if (!cfg.assignments && p.info.group === 'DL') { rushPasser(p); return; }
    if (local?local.kind==='flight':W.ball.state === 'air') {
      const estimate = local?roleMemory.deliveredBallCatchPoint(p,'possession-cue-ball',local.ball):estimateObservedBallLanding(p);
      const task = cfg.assignments?.defense[p.slot];
      if (estimate && task) p.ai.throwCueAt ??= W.t;
      const recognitionDelay = clamp(0.34 - (p.R.PRC ?? p.R.AWR ?? 60) * 0.0026, 0.08, 0.30);
      const recognized = !task || (p.ai.throwCueAt != null && W.t - p.ai.throwCueAt >= recognitionDelay);
      // This is the actual controller decision, not a fresh omniscient read
      // from the catch resolver. It is refreshed on the existing cadence.
      if (task) p.ai.ballContestRecognized = !!estimate && recognized;
      if (W.auditDecision) W.auditDecision('coverage_ball_read',{player_id:p.id,task,
        estimate:estimate??null,recognized,recognition_delay_s:recognitionDelay,
        cue_at_s:p.ai.throwCueAt??null,eligible:!!estimate&&(!task||coverageBallOpportunity({task,estimate,
          position:p.p,los:cfg.los,ballY:cfg.ballY,direction:dir,speed:p.vmax}))});
      if (estimate && recognized && (!task || coverageBallOpportunity({ task, estimate,
        position: p.p, los: cfg.los, ballY: cfg.ballY, direction: dir,
        speed: p.vmax }))) {
        p.dv = seekInField(p, estimate, 1, 16);
        p.face = Math.atan2(estimate.y - p.p.y, estimate.x - p.p.x);
        setIntent(p, 'break on the thrown ball', 'attack the reachable ball from an observed trajectory');
        return;
      }
    }
    if (cfg.assignments) {
      const task = initialTask;
      if (task.kind === 'man') {
        const target = get(`O.${task.target_slot}`);
        const seen=roleMemory.read(p,target,'man');
        let searchAnchor=null;
        if(!seen){
          const initial=p.ai.manInitialLandmark;
          searchAnchor=at(p.ai.routeStart.f,initial.l);
          p.dv=seekInField(p,searchAnchor,0.5,8);
          const look=at(initial.f,initial.l);
          p.face=Math.atan2(look.y-p.p.y,look.x-p.p.x);
          setIntent(p,`cover ${target.slot} man`,'hold assigned depth and reacquire from known alignment');
        }else{
          const pursuitTarget=inEndLine(leadEstimate(seen,0.18));
          p.dv=seekInField(p,pursuitTarget,0.95,16);
          p.face=Math.atan2(pursuitTarget.y-p.p.y,pursuitTarget.x-p.p.x);
          setIntent(p,`cover ${target.slot} man`,'stay in phase from observed receiver movement');
        }
        W.auditDecision?.('man_coverage_tracking',{player_id:p.id,target_id:target.id,
          target_source:seen?'memory':'assigned_landmark',estimate:seen,search_anchor_m:searchAnchor});
      } else {
        const bounds = task.kind === 'zone' ? task.bounds : [3, 7, p.ai.routeStart.l - 1, p.ai.routeStart.l + 1];
        const landmark = inEndLine(at((bounds[0] + bounds[1]) / 2, (bounds[2] + bounds[3]) / 2));
        p.dv = seekInField(p, landmark, 0.8, 12);
        const pocket=at(-5.2,0);
        p.face = Math.atan2(pocket.y - p.p.y, pocket.x - p.p.x);
        setIntent(p, task.kind === 'zone' ? 'cover assigned zone' : 'read the play', 'maintain responsibility and observe the quarterback');
      }
      return;
    }
    if (cfg.coverage === 'cover_1') {
      const target = manAssign.get(p.slot);
      if (target) {
        const leverage = { x: target.p.x + dir * 0.7 * YD, y: target.p.y - dir * side * 0.6 * YD };
        p.dv = seek(p, lead(p, target, 0.18), 0.95, 16);
        p.face = Math.atan2(target.p.y - p.p.y, target.p.x - p.p.x);
        setIntent(p, `cover ${target.slot} man`, 'stay in phase and squeeze the route');
      } else if (p.slot === 'FS') {
        const deep = at(16, -side * 3);
        p.dv = seek(p, deep, 0.8, 10);
        setIntent(p, 'play the deep middle', 'stay over the top of both inside routes');
      } else if (p.slot === 'SS') {
        const spot = at(8, -side * 4);
        p.dv = seek(p, spot, 0.8, 12);
        setIntent(p, 'rob the middle', 'read the quarterback and drive on the slant');
      } else {
        p.dv = seek(p, at(1.0, lOf(p)), 0.5, 10);
      }
      return;
    }
    const zone = zoneAssign.get(p.slot);
    if (zone) {
      const landmark = at(zone.depth, zone.l);
      const reached = d2(p, { p: landmark }) < 1.2 * YD;
      if (!reached) {
        p.dv = seek(p, landmark, p.slot.startsWith('L') || p.slot === 'FS' ? 0.9 : 0.75, 12);
        p.face = dir > 0 ? 0 : Math.PI;
        setIntent(p, p.ai.assignment, 'carry the zone landmark');
      } else {
        // Sit in the zone and read the quarterback's eyes.
        p.dv = seek(p, landmark, 0.35, 6);
        p.face = Math.atan2(qb.p.y - p.p.y, qb.p.x - p.p.x);
      }
    }
  }

  // Candidate uses an independent per-player visual hypothesis. Physical
  // possession remains authoritative only for the actor holding the ball
  // and for the arbiter. Non-carriers never branch on the carrier pointer.
  // The split executor uses the same recognizer for its defenders (see
  // splitPossessionRead); only unified routes every player through it.
  const possessionRecognizer=cfg.assignments?createPossessionRecognizer({
    memory:roleMemory,players:W.players,now:()=>W.t,los:cfg.los,direction:dir,
    audit:data=>W.auditDecision?.('local_possession_recognition',data)
  }):null;
  const recognizePossession=cfg.localPossessionDispatch?possessionRecognizer:null;
  // Split openFieldSearch, same rule and constants: once the recognized
  // runner was past the first level and moving downfield, and his estimate
  // has aged, follow his last delivered direction and look for a new sample.
  // The rule is for a chaser: a defender who was in front of the runner when
  // last seen would run away from him with his back turned, so he keeps
  // closing on the last estimate instead.
  function runnerSearch(p,estimate){
    if(!p.ai.carrierBehind)return null;
    const f=(estimate.position.x/YD-cfg.los)*dir,v=estimate.velocity;
    if(f<3||v.x*dir<=1)return null;
    const age=W.t-estimate.observedAt;
    if(age<=Math.max(.35,(p.ai.runReadDelay??.2)+.2))return null;
    const heading=unit(v.x,v.y),dx=estimate.position.x-p.p.x,dy=estimate.position.y-p.p.y;
    const u=dx*heading.x+dy*heading.y>0.6?unit(dx,dy):heading;
    return {heading:Math.atan2(u.y,u.x),direction:u,age,observedAt:estimate.observedAt};
  }
  function localDispatch(p,known){
    // A defender's own confirmed hypothesis that an opponent carries the
    // ball is kept while sight lapses, as the split executor latches
    // runRecognized: an unknown or unconfirmed hypothesis keeps pursuit on
    // the last fresh carrier estimate instead of the pre-snap pass shell.
    // Confirmed contradictory evidence (a loose or airborne ball, a
    // quarterback in the pocket, a carrier of his own team) clears it and a
    // new opposing carrier replaces it; an unconfirmed candidate does not.
    if(p.team==='D'){
      if(known.kind==='carrier'&&known.team==='O'){
        if(!known.retained){
          const e=known.estimate;
          p.ai.carrierKnown=known;
          p.ai.carrierBehind=(p.p.x-e.position.x)*e.velocity.x+(p.p.y-e.position.y)*e.velocity.y<0;
        }
      }else if(known.kind!=='unknown'&&known.kind!=='candidate')p.ai.carrierKnown=null;
      if(p.ai.carrierKnown&&(known.kind==='unknown'||known.kind==='candidate')){
        const last=p.ai.carrierKnown;
        W.auditDecision?.('local_carrier_retained',{player_id:p.id,carrier_id:last.candidateId,known_kind:known.kind,observed_at_s:last.observedAt});
        const search=runnerSearch(p,last.estimate);
        if(search&&!p.engaged){
          p.dv={x:search.direction.x*p.vmax*.98,y:search.direction.y*p.vmax*.98};p.face=search.heading;
          W.auditDecision?.('run_reacquire_direction',{player_id:p.id,source:'last_delivered_runner_velocity',observed_at_s:search.observedAt,observation_age_s:search.age,direction:search.direction});
          setIntent(p,'reacquire open-field runner','continue along last observed travel direction and scan for a fresh read');return true;
        }
        known={...last,retained:true};
      }
    }
    const role=possessionRole(p,known);
    W.auditDecision?.('local_role_dispatch',{player_id:p.id,role,known_kind:known.kind,
      target_id:known.kind==='carrier'?known.candidateId:null,observed_at_s:known.observedAt,
      source:'delivered_visual_geometry'});
    // Report a defender's own first recognition that the runner carries the
    // ball on a designed give, as the split run executor does. It is his
    // confirmed carrier hypothesis from delivered observations, reported
    // whether or not he is blocked. Reporting only: no decision reads it.
    // Never on a pass, play-action fake, interception or fumble.
    if(role==='pursuit'&&designedGive&&!playAction&&!fumble&&p.team==='D'&&known.team==='O'&&known.slot===runRunner.slot&&!p.ai.runReadReported){
      p.ai.runReadReported=true;
      W.event('defensive_run_read',{player_id:p.id,role:p.roleKey,observed_at:known.observedAt,
        reaction_delay_seconds:W.t-known.observedAt});
    }
    // A player directly feels an existing opposing block. Releasing from
    // that physical constraint cannot require prior visual ball recognition.
    // The contact initiator owns the block, not the current global carrier.
    const incoming=p.engaged?W.engagements.find(e=>e.b===p&&e.a.team!==p.team):null;
    if(incoming&&role!=='support'){
      tryShed(p);
      const task=p.team==='D'?cfg.assignments.defense[p.slot]:null;
      const attack=p.team==='D'?-dir:dir;
      const gap=task?.kind==='gap_fit'?RUN_GAP_LATERAL[task.gap]*side:lOf(p);
      const toward=unit(attack,dir*clamp(gap-lOf(p),-1,1));
      p.dv={x:toward.x*1.65,y:toward.y*1.65};
      p.face=Math.atan2(toward.y,toward.x);p.pose=POSE.BLOCK;
      W.auditDecision?.('local_contact_shed',{player_id:p.id,opponent_id:incoming.a.id,known_kind:known.kind,role,source:'own_physical_engagement'});
      setIntent(p,'shed opposing block','work free using physical contact while preserving assigned leverage');return true;
    }
    if(role==='recover'){
      // No globally triggered fumble branch: use the delivered ball point.
      if(p.engaged){tryShed(p);if(p.engaged)return true;}
      const target=known.ball.position;p.dv=seek(p,target,.88,22);
      p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
      setIntent(p,'locate loose football','close on observed grounded ball');return true;
    }
    if(role==='pursuit'){
      if(p.engaged){tryShed(p);if(p.engaged)return true;}
      const e=known.estimate;
      // Retain run-fit/force/deep responsibility until the locally seen
      // runner clears the first level. Pass defenders without a declared run
      // fit have no fabricated run assignment: close on the recognized ball.
      const task=p.team==='D'?cfg.assignments.defense[p.slot]:null;
      const f=(e.position.x/YD-cfg.los)*dir;
      let target,fraction=.98;
      if(known.team==='O'&&f<3&&task?.kind==='gap_fit'){
        const gap=RUN_GAP_LATERAL[task.gap]*side;
        const projected=leadEstimate(e,.32),pf=(projected.x/YD-cfg.los)*dir,pl=(projected.y/YD-cfg.ballY)*dir;
        // Reuse the split front-fit criterion: attack a locally observed
        // threatening path instead of freezing at a landmark until +3 yd.
        const threatens=frontFitPursues({forward:pf,lateral:pl,gap,forwardSpeedYds:e.velocity.x*dir/YD});
        target=threatens?projected:at(p.info.group==='DL'?.45:.85,gap);
        fraction=threatens?.98:p.info.group==='DL'?.82:.60;
        W.auditDecision?.('local_front_fit',{player_id:p.id,gap:task.gap,observed_at_s:known.observedAt,projected_forward:pf,projected_lateral:pl,pursue:threatens,target_m:target});
      }else if(known.team==='O'&&f<3&&task?.kind==='run_support'){
        const l=(e.position.y/YD-cfg.ballY)*dir;
        const outside=Math.sign(p.ai.routeStart.l)||1;
        const deep=task.responsibility==='deep';
        // Same bounded intercept as split run support: a recognized runner is
        // met on his path, not chased to a fixed leverage landmark.
        const read=runPursuitTarget({position:p.p,speed:p.vmax,estimate:e,los:cfg.los,direction:dir,
          leverageTarget:at(deep?Math.max(7,f+4):Math.max(1,f+1.5),l+(deep?0:outside*(task.responsibility==='force'?2:1))),
          initialFraction:.82,allowEarly:repairedContact&&cfg.legalAlignment,lead:pursuitLead(p.R.PUR)});
        target=read.target;fraction=read.fraction;
        W.auditDecision?.('run_pursuit_geometry',{player_id:p.id,source:'delivered_memory',...read});
      }else target=pursuitIntercept(p.p,p.vmax*.98,e,undefined,pursuitLead(p.R.PUR)).target;
      p.dv=seek(p,target,fraction,20);p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
      W.auditDecision?.('local_pursuit_action',{player_id:p.id,target_id:known.candidateId,observed_at_s:known.observedAt,target_m:target,desired_velocity_mps:{...p.dv}});
      setIntent(p,'pursue recognized carrier','preserve declared leverage before closing on observed possession');return true;
    }
    if(role==='support'){
      if(p.team==='O'&&known.team==='O'&&known.slot===runRunner.slot&&blockingTask(p)&&(designedGive||rpo)){
        W.auditDecision?.('local_assignment_retained',{player_id:p.id,carrier_id:known.candidateId,observed_at_s:known.observedAt,task:cfg.assignments.offense[p.slot]});
        p.ai.localRunBlockPhase='give';assignedRunBlock(p,'give');return true;
      }
      if(p.engaged){
        p.dv=seek(p,{x:p.p.x+(p.team==='O'?dir:-dir)*2*YD,y:p.p.y},.65,8);
        setIntent(p,'maintain local block','continue physical engagement after recognizing teammate possession');return true;
      }
      const attack=p.team==='O'?dir:-dir,e=known.estimate;
      const threats=roleMemory.players(p,W.players.filter(q=>q.team!==p.team),'local-support-threat',{maxDistance:12*YD})
        .sort((a,b)=>dist(a.estimate.position,p.p)-dist(b.estimate.position,p.p)||a.player.id.localeCompare(b.player.id));
      const threat=threats[0],target=threat&&dist(threat.estimate.position,p.p)<4*YD?leadEstimate(threat.estimate,.12):
        {x:e.position.x-attack*2*YD,y:e.position.y+(((p.ai.index??0)%3)-1)*YD};
      p.dv=seek(p,target,.82,12);p.face=Math.atan2(target.y-p.p.y,target.x-p.p.x);
      if(threat&&dist(threat.estimate.position,p.p)<4*YD)pendingFumbleEngagements.set(p.id,{blocker:p,defender:threat.player,returnEscort:p.team==='D'});
      W.auditDecision?.('local_support_threat',{player_id:p.id,threat_id:threat?.player.id??null,distance_m:threat?dist(threat.estimate.position,p.p):null,
        queued:!!threat&&dist(threat.estimate.position,p.p)<4*YD,threat_engaged_with:threat?.player.engaged?.id??null});
      setIntent(p,'support recognized teammate','screen observed pursuit or escort last seen carrier');return true;
    }
    return false;
  }
  // Split defenders, before any catch, handoff or quarterback run: read
  // possession with unified's recognizer from their own delayed, rated
  // observations of the ball and the bodies near it, never the play call or
  // the ball holder. A confirmed opposing carrier (a back seen with the ball
  // on a fake, say) goes through unified's own dispatch, including its latch
  // and its release when the ball is next seen elsewhere. Anything else
  // leaves the split assignment as it was. After a real catch, handoff or
  // quarterback run, split's own carrier pursuit takes over unchanged.
  function splitPossessionRead(p){
    const known=possessionRecognizer(p,p.h);
    const opposing=known.kind==='carrier'&&known.team==='O';
    const latched=p.ai.carrierKnown&&(known.kind==='unknown'||known.kind==='candidate');
    if(!opposing&&!latched){
      if(known.kind!=='unknown'&&known.kind!=='candidate')p.ai.carrierKnown=null;
      return false;
    }
    return localDispatch(p,known);
  }

  // ---------------------------------------------------------------- schedule
  const assignedInterval = p => ratedDecisionInterval(p, p.team === 'D', cfg.behaviorMode === 'detailed' ? 1 / DECISION_HZ : null);
  const brains = (p) => {
    if (cfg.assignments) {
      if (p.down) { p.dv = { x: 0, y: 0 }; return; }
      if(repairedContact&&tackle&&(p===tackle.tackler||tackle.assists?.includes(p)||p===tackle.carrier)){
        p.dv={...p.v};p.pose=POSE.WRAP;return;
      }
      if(recognizePossession){
        // A constant cadence phase deliberately removes hidden event wakeups.
        // Local receipt/control is directly known by the holder.
        if(!localDecisionDue(p,W.t,assignedInterval(p)))return;
        fieldSteering.delete(p);
        if(p.hasBall&&p===carrier){carrierBrain(p);return;}
        const task=p.team==='O'?cfg.assignments.offense[p.slot]:null;
        const known=recognizePossession(p,task?.kind==='route'?p.ai.gazeHeading:p.h);
        if(known.kind!=='flight'){p.ai.receiverBallRecognized=false;p.ai.ballContestRecognized=false;}
        if(p===qb&&p.hasBall){qbDecision();offenseBrain(p,known);p.ai.contactSinceDecision=false;return;}
        // The fake is the RB's own called action, not a defensive cue.
        // A locally recognized opponent/loose ball can interrupt it.
        if(playAction&&p===rb&&possessionRole(p,known)!=='pursuit'&&possessionRole(p,known)!=='recover'&&known.kind!=='flight'){offenseBrain(p,known);return;}
        if(localDispatch(p,known))return;
        if(p.team==='O')offenseBrain(p,known);else defenseBrain(p,known);
        return;
      }
      const phase = `${snapped}:${received}:${W.ball.state}:${carrier?.id ?? ''}:${!!tackle}:${!!fumble}:${!!fumbleRecovery}`;
      if (!strategicDecisionDue(p, W.t, assignedInterval(p), phase)) return;
      fieldSteering.delete(p);
      if (fumble) { fumbleRecovery ? fumbleReturnBrain(p) : looseBallBrain(p); return; }
      if (p === qb && received) qbDecision();
      if (p.team === 'O') offenseBrain(p);
      else if (!(snapped && !carrier && splitPossessionRead(p))) defenseBrain(p);
      return;
    }
    if (fumble) {
      fumbleRecovery ? fumbleReturnBrain(p) : looseBallBrain(p);
      return;
    }
    if (W.t + 1e-9 >= (p.ai.nextDecision ?? 0)) {
      p.ai.nextDecision = W.t + 1 / DECISION_HZ;
      if (!p.down) {
        if (p === qb && received) qbDecision();
        if (p.team === 'O') offenseBrain(p);
        else defenseBrain(p);
        return;
      }
    }
    if (p.down) { p.dv = { x: 0, y: 0 }; return; }
    // Between decisions the player keeps executing the latest intent; only the
    // continuous steering loop refreshes, not the chosen action.
    if (p.team === 'O') offenseBrain(p);
    else defenseBrain(p);
  };

  function resolveTickActions() {
    if (!sharedSnapshot) return;
    pendingCallbackEvents.sort((a, b) => stableEventValue([a.type, a.data])
      .localeCompare(stableEventValue([b.type, b.data])));
    for (const row of pendingCallbackEvents.splice(0)) originalEvent(row.type, row.data);
    resolveShedRequests();
    for(const {p,engagement} of [...pendingScreenReleases.values()].sort((a,b)=>a.p.id.localeCompare(b.p.id)))
      if(W.engagements.includes(engagement))W.disengage(engagement);
    pendingScreenReleases.clear();
    for(const {engagement,blocker,partner,target} of [...pendingComboReleases.values()].sort((a,b)=>a.blocker.id.localeCompare(b.blocker.id)))
      if(W.engagements.includes(engagement)){
        W.disengage(engagement);
        W.event('combination_climb',{blocker_id:blocker.id,partner_id:partner.id,defender_id:engagement.b.id,second_level_id:target.id});
      }
    pendingComboReleases.clear();
    resolveBlockRequests();
    resolveFumbleEngagements();
    if (!terminal && received && W.ball.holder === qb && pendingSackCandidates.size > 0) {
      const defender = [...pendingSackCandidates].filter((candidate) => !candidate.engaged)
        .sort((a, b) => d2(a, qb) - d2(b, qb)
        || a.id.localeCompare(b.id))[0];
      if (defender && designedGive) {
        carrier=qb;carrierSince=W.t;lastInBounds={x:W.ball.x,y:W.ball.y};
        rpoChoice='give';
        W.event('mesh_aborted',{reason:'quarterback_contact',player_id:qb.id,defender_id:defender.id});
        startTackle(defender);
      } else if (defender) {
        W.event('sack', { defender_id: defender.id, quarterback_id: qb.id, time: W.t });
        sack = { defender, t0: W.t };
        carrier = qb;
      lastInBounds = { x: W.ball.x, y: W.ball.y };
        const closing = Math.hypot(defender.v.x - qb.v.x, defender.v.y - qb.v.y) / YD;
        if (!attemptForcedFumble(defender, qb, closing)) {
          defender.pose = POSE.WRAP;
          tackle = { tackler: defender, carrier: qb, t0: W.t };
          W.wrap(defender, qb, { fall: 0.5, keepCarrier: 0.1 });
          finish('sack', { x: W.ball.x, y: W.ball.y });
        }
      }
    }
    pendingSackCandidates.clear();
    if (terminal || W.ball.holder !== qb) {
      pendingPass = null;
      pendingThrowaway = false;
      return;
    }
    if(cfg.qbPhysicalAction){
      if(pendingPass)startQbAction(pendingPass);
      else if(pendingThrowaway)startQbAction({throwaway:true});
    }else{
      if (pendingPass) launchPass(pendingPass);
      else if (pendingThrowaway) launchThrowaway();
    }
    pendingPass = null;
    pendingThrowaway = false;
  }

  // ------------------------------------------------------------------ finish
  function finish(reason, spot) {
    if (terminal) return;
    const physicalReason = reason;
    if (carrier?.team === 'O' && !fumble) ({reason,spot}=establishedOffenseDeadBallRuling(reason,spot,dir));
    else if (acquisition && carrier) {
      const ruling = adjudicateOwnEndZone({ carrier, reason, spot, wrapSpot: tackle?.wrapSpot,
        direction: carrier.team === 'O' ? dir : -dir, acquisition });
      if (ruling) {
        W.event('own_end_zone_ruling', ruling.event);
        if (ruling.reason === 'touchback') W.event('touchback', { player_id: carrier.id, team: carrier.team,
          spot: ruling.event.spot, basis: ruling.event.basis });
        ({ reason, spot } = ruling);
      }
    } else if (carrier?.team === 'D' && interceptionPossession && !fumble) {
      const ownGoal = interceptionPossession.ownGoal;
      const inOwnEndZone = ownGoal === 100 ? spot.x / YD >= 100 : spot.x / YD <= 0;
      if (inOwnEndZone && interceptionPossession.acquiredInEndZone
          && !interceptionPossession.establishedInField && ['tackle', 'out_of_bounds', 'safety'].includes(reason)) {
        reason = 'touchback';
        spot = { ...spot, x: ownGoal * YD };
        W.event('touchback', { player_id: carrier.id, team: 'D', spot: { x: ownGoal, y: spot.y / YD },
          basis: 'interception_in_own_end_zone_never_established_in_field' });
      } else if (inOwnEndZone && interceptionPossession.establishedInField
          && ['tackle', 'out_of_bounds'].includes(reason)) {
        // Retain the physical dead-ball event. The LP rules layer must decide
        // whether the defender supplied the impetus or a momentum exception applies.
        W.event('defensive_end_zone_dead_ball', { player_id: carrier.id, team: 'D',
          spot: { x: spot.x / YD, y: spot.y / YD }, physical_reason: reason });
      }
    }
    terminal = { reason, spot: { x: spot.x / YD, y: clamp(spot.y / YD, 0, FIELD_W_YD) }, time: W.t };
    if (reason === 'safety') {
      W.event('safety', { carrier_id: carrier.id, team: carrier.team === 'O' ? 'D' : 'O',
        spot: terminal.spot });
    }
    if ((physicalReason === 'tackle' || physicalReason === 'sack') && tackle) {
      const victim = tackle.carrier;
      victim.down = true; victim.pose = POSE.DOWN; victim.downT = W.t;
      for (const d of [tackle.tackler, ...(tackle.assists ?? [])]) { d.down = true; d.pose = POSE.DOWN; d.downT = W.t; }
    }
    if (reason === 'incomplete') {
      W.ball.state = 'dead';
    }
    for (const engagement of [...W.engagements]) W.disengage(engagement);
    if (W.ball.holder) W.ball.holder = null;
    // Keep the last physical pitch pose separate from the adjudicated spot.
    if (pitch) W.ball.state = 'dead';
    else if (reason !== 'incomplete') {
      W.ball.state = 'held'; W.ball.x = spot.x; W.ball.y = spot.y; W.ball.z = 0.15;
    }
    W.event('whistle', { reason, ball_spot: pitch ? terminal.spot : { x: W.ball.x / YD, y: W.ball.y / YD }, time: W.t });
    if (cfg.assignments) W.livePlayEnded = true;
  }

  function trackLive(previousAir=null,previousPlayers=null) {
    const b = W.ball;
    trackReceiverBoundary();
    if (b.state === 'air') {
      if(cfg.assignments){
        const from=previousAir??{x:b.x,y:b.y,z:b.z};
        const hits=W.players.filter(p=>!p.down&&p!==b.thrower)
          .map(p=>({p,hit:sweptBodyBallContact(from,b,p,previousPlayers?.get(p.id)??p.p)}))
          .filter(x=>x.hit);
        pruneExitedContactAttempts(attemptedBodyTips,new Set(hits.map(x=>x.p.id)));
        const tip=hits.filter(({p})=>!attemptedBodyTips.has(p.id)&&
          (!boundaryCatchEligible(p) || (p.team==='O'?p.ai.receiverBallRecognized!==true||!receivingAssignmentActive(cfg.assignments.offense[p.slot],p.ai.protectionReleased,!!p.engaged)
            :p.ai.ballContestRecognized!==true)))
          .sort((a,b)=>a.hit.fraction-b.hit.fraction||a.p.id.localeCompare(b.p.id))[0];
        if(tip){
          attemptedBodyTips.add(tip.p.id);
          const hit=tip.hit;
          if (forwardBoundaryActive() && !inField(tip.p.p)) {
            W.event('pass_out_of_bounds_contact',{player_id:tip.p.id});
            finish('incomplete',at(0,0));
            return;
          }
          if (forwardBoundaryActive() && !boundaryCatchEligible(tip.p)) {
            // No cross-repo penalty reducer for this contact yet. Do not
            // misreport a legal deflection or silently award possession.
            boundaryContactUnadjudicated = true;
            W.event('pass_boundary_contact_unadjudicated',{player_id:tip.p.id});
            return;
          }
          Object.assign(b,{x:hit.x,y:hit.y,z:hit.z});
          W.event('pass_body_tip',{player_id:tip.p.id,contact_height_m:hit.z,contact_distance_m:hit.planar_m});
          knockDown(tip.p);
          return;
        }
      }
      recordAirborneReachability();
      if (!resolveAttempt && b.z <= 2.4 && b.vz < 0) resolveAttempt = true;
      if (resolveAttempt) resolveContest();
      // Out-of-bounds flight is not a rule violation until the ball lands.
    }
    if (carrier && W.ball.holder === carrier) {
      const x = W.ball.x / YD;
      if (interceptionPossession && !interceptionPossession.establishedInField && x > 0 && x < 100) {
        interceptionPossession.establishedInField = true;
        W.event('interception_possession_established_in_field', { player_id: carrier.id,
          spot: { x, y: W.ball.y / YD } });
      }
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
    }
  }

  // --------------------------------------------------------------- main loop
  // The center holds the ball at the spot until the snap and his hands carry
  // it to the QB. Installed before the pre-snap motion, so the center keeps the ball during jet motion.
  // The exchange starts at the snap (time zero).
  const centerExchange=createCenterExchange(W,center,qb,{type:cfg.snapType==='under_center'?'under_center':'shotgun',
    flightSeconds:.16,dt:physicsDt});
  // Jet sweep: the runner crosses the formation and the ball is snapped with
  // him in motion. Time is negative until the snap, so the play starts at 0.
  const motionStart=jet?-jetMotionSeconds():0;
  if(jet){W.t=motionStart;for(const e of W.events)e.t=motionStart;} // the line-up comes first
  if (!cfg.resultOnly) record();
  nextRecord = motionStart + 1 / REC_HZ;
  if(jet){
    W.event('jet_motion_start',{player_id:runRunner.id,position:{x:runRunner.p.x/YD,y:runRunner.p.y/YD}});
    while(W.t<-physicsDt/2){
      if(control)yield {world:W,roster,frames};
      roleMemory.advanceClock();
      W.step(physicsDt,preSnapMotion);
      if(!cfg.resultOnly&&W.t>=nextRecord-1e-9){record();nextRecord+=1/REC_HZ;}
    }
    W.t=0;
    if(side*lOf(runRunner)<-2.5||side*dir*runRunner.v.y<=0)throw new Error('jet_motion_snap_window_not_reached');
    W.event('jet_motion_snap',{player_id:runRunner.id,position:{x:runRunner.p.x/YD,y:runRunner.p.y/YD},
      velocity_mps:{...runRunner.v},pre_snap_seconds:-motionStart});
  }
  const progress = makeLiveProgressTracker({ time: W.t, x: W.ball.x, y: W.ball.y,
    phase: W.ball.state, distance: 0.25 * YD });
  let failureReason = null;
  while (!terminal && (W.t < HARD_MAX_SECONDS || (tackle && W.t < HARD_MAX_SECONDS + 0.5))) {
    if (control) {
      yield { world: W, roster, frames };
      control.before?.(W, carrier, tackle);
    }
    if(rpo&&rpoChoice===null){
      // Pre-snap and mesh read use an independent bounded head direction,
      // never the key's hidden coordinates. Keep the read defender unblocked.
      const key=get('D.'+rpo.defender_slot),point=rpoKeyEstimate?.position??at(3,0);
      const heading=Math.atan2(point.y-qb.p.y,point.x-qb.p.x);
      rpoGaze=turnHeadingToward(rpoGaze??qb.h,heading,PLAYER_GAZE_TURN_RATE*physicsDt);
      rpoKeyEstimate=roleMemory.read(qb,key,'rpo-key',{maxDistance:18*YD,heading:rpoGaze});
    }
    if (W.t >= MAX_SECONDS && !carrier && !fumble && W.ball.state !== 'air' && !tackle) {
      failureReason = 'simulation_time_cap';
      break;
    }
    if (!snapped) {
      if(cfg.legalAlignment){
        const alignment=verifySnapAlignment(W.players,{los:cfg.los,ballY:cfg.ballY,dir,formation:cfg.formation});
        W.event('snap_alignment',alignment);
        if(!alignment.legal){failureReason='illegal_offensive_snap_alignment';break;}
      }
      // Signal the center before the exchange. No synthetic delay or noise bonus.
      if(cfg.snapCadence) W.event('snap_signal',{from:qb.id,to:center.id,
        cadence:cfg.snapCadence,channel:cfg.snapCadence==='silent'?'visual':'voice'});
      snapped = true;
      for (const p of W.players) if (p.pose === POSE.STANCE) p.pose = POSE.RUN;
      beginCenterExchange(centerExchange,W);
      W.event('snap', { play_call: cfg.concept, concept: cfg.concept, direction: cfg.direction, front: cfg.front, coverage: cfg.coverage, to: qb.id,
        snap_type: centerExchange.type, exchange_model: 'center_hands_v1',
        ...(cfg.legalAlignment?{reception_model:centerExchange.type==='under_center'?'hand_to_hand_v1':'swept_chest_v1'}:{}) });
    }
    if (!cfg.legalAlignment && W.ball.state === 'snap' && W.t >= W.ball.snapArrive) {
      W.ball.state = 'held';
      W.ball.holder = qb;
      W.ball.hand = 'chest';
      W.ball.receivedAt = W.t;
      center.hasBall = false;
      qb.hasBall = true;
      received = true;
      W.event('snap_receive', { quarterback_id: qb.id, time: W.t });
    }
    if(meshPending() && received && (!cfg.unifiedScrimmage||!carrier&&!tackle) && W.ball.holder===qb) {
      // Same live snap, same roster/world. Read only delivered defender memory,
      // and resolve the exchange outside per-player callbacks.
      const defender=rpo?get('D.'+rpo.defender_slot):null;
      const estimate=rpoKeyEstimate;
      const elapsed=W.t-W.ball.receivedAt;
      const exchangeReady=pitch?elapsed>=.3:
        elapsed>=(playAction?playAction.mesh_seconds:rpo?rpo.mesh_seconds:0)&&d2(qb,runRunner)<1.28;
      if(exchangeReady) {
        if(playAction){
          // Both participants know their own called fake and mesh contact.
          // Never transfer possession, emit an outcome, or alert defenders.
          qb.ai.playActionFakeAt=rb.ai.playActionFakeAt=W.t;rpoChoice='pass';
          if(!cfg.qbPhysicalAction)paRide={phase:'extend',until:W.t+.35,hand:{x:W.ball.x-qb.p.x,y:W.ball.y-qb.p.y,z:W.ball.z}};
          W.event('play_action_fake',{quarterback_id:qb.id,runner_id:rb.id,mesh_distance_m:d2(qb,rb),ball_holder_id:W.ball.holder.id,ball_m:{x:W.ball.x,y:W.ball.y,z:W.ball.z},qb_m:{...qb.p},rb_m:{...rb.p}});
        }else{
        const f=estimate?(estimate.position.x/YD-cfg.los)*dir:null;
        const l=estimate?(estimate.position.y/YD-cfg.ballY)*dir:null;
        // Authored control: a crashing key opens the pass; unseen key defaults give.
        // Read the projected conflict at the mesh, not merely a static
        // distance threshold from a delayed sample. Existing .35s bounded
        // lead horizon; no seed- or outcome-dependent choice.
        const projectedF=estimate?(estimate.position.x+estimate.velocity.x*.35)/YD*dir-cfg.los*dir:null;
        const projectedL=estimate?(estimate.position.y+estimate.velocity.y*.35)/YD*dir-cfg.ballY*dir:null;
        rpoChoice=rpo&&estimate&&Math.min(f,projectedF)<=2&&Math.abs(projectedL)<=3?'pass':'give';
        if(rpo)W.event('rpo_read',{player_id:qb.id,defender_id:defender.id,choice:rpoChoice,
          source:estimate?'delivered_memory':'unseen_give_control',
          observed_forward_yards:f,observed_lateral_yards:l,observation_age_s:estimate?.ageSeconds??null,
          projected_forward_yards:projectedF,projected_lateral_yards:projectedL,
          key_engaged:!!defender.engaged,
          mesh_distance_m:d2(qb,rb)});
        if(rpoChoice==='give'){
          if(pitch){
            const observed=roleMemory.read(qb,runRunner,'pitch-target',{maxDistance:12*YD});
            if(!observed){rpoChoice=null;}
            else {
            const seconds=.36,from={x:W.ball.x,y:W.ball.y,z:W.ball.z};
            const aim=leadEstimate(observed,seconds),to={x:aim.x,y:aim.y,z:1.1};
            if((to.x-from.x)*dir>=-.1*YD)throw Error('unified pitch release is not backward');
            const flight=solveLaunch(from,to,seconds,AERO.spiral);
            Object.assign(W.ball,{state:'air',holder:null,hand:'carry',...from,vx:flight.vx,vy:flight.vy,vz:flight.vz,k:flight.k,
              thrower:qb,target:runRunner,thrownAt:W.t});
            qb.hasBall=false;qb.ai.pitchFlightAt=W.t;pitchFlight={from,to,at:W.t};throwInfo={snapT:W.ball.receivedAt,thrownAt:W.t};carrier=null;
            W.event('pitch_release',{from:qb.id,to:runRunner.id,release:{x:from.x/YD,y:from.y/YD,z:from.z},
              aim:{x:to.x/YD,y:to.y/YD,z:to.z},flight_seconds:seconds,source:'memory'});
            }
          }else{
            if(!transferHeldBall(W,qb,runRunner,1.28,{syncPose:cfg.localPossessionDispatch}))throw Error('unified run mesh transfer violated held-ball ownership');
            carrier=runRunner;carrierSince=W.t;
            W.event('handoff',{from:qb.id,to:runRunner.id,...(rpo?{kind:'rpo_give'}:{kind:'designed_give',concept:runConcept})});
          }
          lastInBounds={x:W.ball.x,y:W.ball.y};
        }
        }
      }
    }
    // Once the quarterback crosses the line while holding the ball, the play
    // has become a run; subsequent decisions use the ordinary carrier path.
    if (cfg.assignments && received && !carrier && W.ball.holder === qb && fOf(qb) >= 0) {
      carrier = qb;
      lastInBounds = { x: W.ball.x, y: W.ball.y };
      carrierSince = W.t;
      qb.ai.escape = null;
      qb.ai.quarterbackState = 'carry';
      W.ball.hand = 'carry';
      W.event('quarterback_state', { player_id: qb.id, state: 'carry', reason: 'crossed_line' });
    }
    if (received && !carrier && W.ball.state === 'air') throwInfo = { snapT: W.ball.receivedAt, thrownAt: W.t };
    if (received && carrier) throwInfo = null;

    tickEngagementSnapshot = sharedSnapshot
      ? new Map(W.players.map((player) => [player.id, player.engaged])) : null;
    const tickBrains = (player) => {
      if (sharedSnapshot) collectingCallbackEvents = true;
      try { brains(player); constrainFieldSteering(player); }
      finally { if (sharedSnapshot) collectingCallbackEvents = false; }
    };
    const priorAir=cfg.assignments&&W.ball.state==='air'?{x:W.ball.x,y:W.ball.y,z:W.ball.z}:null;
    const priorPlayers=priorAir?new Map(W.players.map(p=>[p.id,{...p.p}])):null;
    const previousLoose=W.ball.state==='loose'?{x:W.ball.x,y:W.ball.y,z:W.ball.z}:null;
    const beforeSnap=cfg.legalAlignment?snapStepBefore(W,qb):null;
    if(cfg.localPossessionDispatch){
      // Sensor/observation delivery stage shares the physical snapshot.
      // All gaze motion is integrated by actual elapsed simulation seconds.
      lastSeenMemory.advance(W.t);
      if(qb.hasBall&&!qb.down){
        const elapsed=W.t-(W.ball.receivedAt??W.t);
        const sample=periodicDue(qbSensorClock,W.t,1/DECISION_HZ);
        updateQbPerception(elapsed,elapsedSince(qbGazeClock,W.t),sample);
        if(sample)W.auditDecision?.('qb_sensor_sample',{player_id:qb.id,time:W.t,gaze:qb.ai.gazeHeading,
          delivered:lastSeenMemory.counts.delivered,captured:lastSeenMemory.counts.captured});
      }else qbGazeClock.last=W.t;
      for(const p of routeReceivers){
        if(p.down)continue;
        let clock=receiverGazeClocks.get(p.id);if(!clock)receiverGazeClocks.set(p.id,clock={});
        const pocket=at(-5.2,0),desired=Math.atan2(pocket.y-p.p.y,pocket.x-p.p.x);
        p.ai.gazeHeading=turnHeadingToward(p.ai.gazeHeading??p.h,desired,PLAYER_GAZE_TURN_RATE*elapsedSince(clock,W.t));
      }
      // Refresh the possession sensor's gaze continuously, rather than waiting
      // for its tactical consumer. Other sensory tasks are subscribed on use.
      for(const p of W.players)if(!p.down){
        const heading=p.team==='O'&&cfg.assignments.offense[p.slot]?.kind==='route'?p.ai.gazeHeading:p.h;
        recognizePossession.subscribe(p,heading);
      }
      roleMemory.advanceClock();
    }
    const qbBallBefore={x:W.ball.x,y:W.ball.y,z:W.ball.z},qbStepBefore=W.t;
    qbActionContact=false;
    W.step(physicsDt, control ? p => {
      tickBrains(p);
      if (!tackle && (p !== qb || received)) control.drive?.(p, W, carrier);
    } : tickBrains, resolveTickActions);
    if(cfg.qbPhysicalAction&&!terminal)advanceLiveQbAction(qbBallBefore,W.t-qbStepBefore);
    if(!terminal){
      const exchange=advanceCenterExchange(centerExchange,W);
      if(exchange==='received')received=true;
      if(exchange==='loose'){failureReason='unadjudicated_live_loose_snap';break;}
      const snapResolution=resolvePhysicalSnap(W,qb,beforeSnap);
      if(snapResolution==='received')received=true;
      if(snapResolution==='loose'){failureReason='unadjudicated_live_loose_snap';break;}
    }
    for (const row of activeBlock.values()) {
      row.minDefF = Math.min(row.minDefF, fOf(row.defender));
      row.maxDefF = Math.max(row.maxDefF, fOf(row.defender));
    }
    // Detect a loose-ball exit before any recovery attempt at the endpoint.
    if(pitchFlight&&!pitchRecovery&&!pitchBoundary){
      const ruling=backwardPassBoundaryRuling(previousLoose??priorAir??pitchFlight.from,W.ball,dir);
      if(ruling){pitchBoundary=ruling;if(ruling.reason==='touchback')possession='D';W.event('backward_pass_boundary_ruling',ruling);
        finish(ruling.reason,{x:ruling.spot.x*YD,y:ruling.spot.y*YD});W.ball.state='dead';}
    }
    if(!terminal && fumble && !fumble.backwardPass&&!fumbleRecovery &&
        fumble.fumbler.team==='O' && !interceptionPossession && W.ball.state==='loose') {
      const ruling=looseFumbleBoundaryRuling(previousLoose??fumble.spot,W.ball,fumble.spot,dir);
      if(ruling){
        looseBallRuling={...ruling,fumbler_id:fumble.fumbler.id,forced_by_id:fumble.forcedBy.id};
        W.event('loose_ball_boundary_ruling',looseBallRuling);
        finish('fumble_out_of_bounds',{x:ruling.boundary.x*YD,y:ruling.boundary.y*YD});
        W.ball.state='dead';
      }
    }
    if(!terminal)recoverFumble();
    if (!terminal) trackLive(priorAir,priorPlayers);
    if (boundaryContactUnadjudicated) { failureReason='unadjudicated_receiver_boundary_contact'; break; }
    const liveActor = carrier ?? W.ball.holder;
    const livePosition = liveActor?.p ?? { x: W.ball.x, y: W.ball.y };
    const secondsWithoutProgress = progress.observe({ time: W.t, ...livePosition,
      phase: W.ball.state + ':' + (liveActor?.id ?? '') });
    if (!terminal && (!tackle || repairedContact) && carrier) {
      // Use the same physical arm-reach opportunity as the run executor.
      // This catches contact missed by the collision callback without enlarging the reach.
      for (const defender of W.players) {
        if (!carrier || tackle && (!repairedContact || tackle === sack || tackle.assists.length)) break;
        if (defender.team === carrier.team || defender.down || defender.engaged
            || (defender.ai.missUntil ?? 0) > W.t) continue;
        if (d2(defender, carrier) <= defender.r + carrier.r + 0.12) startTackle(defender, 'arm_reach');
      }
    }
    if (!terminal && !tackle && (carrier || fumble) && secondsWithoutProgress >= NO_PROGRESS_SECONDS) {
      failureReason = 'live_play_no_progress';
      break;
    }
    if (!terminal && tackle && W.t - tackle.t0 >= 0.48) {
      let spot = maxForward || { x: W.ball.x, y: W.ball.y };
      if (carrier?.team === 'D') {
        const carrierDir = -dir;
        const ownGoalX = carrierDir > 0 ? 0 : 100;
        if ((carrierDir > 0 && spot.x / YD < ownGoalX)
            || (carrierDir < 0 && spot.x / YD > ownGoalX)) spot = { ...spot, x: ownGoalX * YD };
      }
      finish(tackle === sack ? 'sack' : 'tackle', spot);
    }
    if (!cfg.resultOnly && !terminal && W.t >= nextRecord - 1e-9) {
      record();
      nextRecord += 1 / REC_HZ;
    }
  }

  // No artificial tackle or whistle at a watchdog deadline.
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
      ['tackle_attempt', 'pass_contest', 'catch_attempt', 'fumble', 'fumble_recovery'].includes(e.type)) ?? null,
  } : null;
  if (!terminal) {
    for (const engagement of [...W.engagements]) W.disengage(engagement);
    failureReason ??= 'simulation_hard_time_cap';
    W.event('simulation_failure', { reason: failureReason, time_limit_seconds: failureReason === 'simulation_time_cap' ? MAX_SECONDS : HARD_MAX_SECONDS,
      no_progress_limit_seconds: NO_PROGRESS_SECONDS });
  }
  // The final frame belongs to the instant of the whistle, not to the step
  // that finished integrating after the ball went dead.
  if (!cfg.resultOnly && (frames.length === 0 || W.t - motionStart - ((frames.length - 1) / REC_HZ) > 1e-6)) record(terminal?.time ?? W.t);
  for (const row of activeBlock.values()) row.end = W.t;

  const spot = terminal?.spot ?? null;
  // Geometry remains continuous. Box-score return yards are the difference
  // between the two whole-yard spots in one snap-offense frame, matching the
  // SLC event adapter's yardline conversion instead of rounding the continuous
  // displacement independently.
  const yardsGained = spot ? (spot.x - cfg.los) * dir : null;
  const blockers = offense.filter((p) => cfg.assignments
    ? cfg.assignments.offense[p.slot].kind === 'block' || cfg.assignments.offense[p.slot].check_release
    : ['LT', 'LG', 'C', 'RG', 'RT', 'TE'].includes(p.slot)).map((p) => {
    const rows = blockRows.filter((row) => row.blocker === p);
    const best = rows.map((row) => ({
      defender_id: row.defender.id,
      engaged_seconds: Math.max(0, (row.end ?? W.t) - row.start),
      defender_min_yards_from_los: row.minDefF,
      won: (row.end ?? W.t) - row.start >= 0.3 && row.minDefF <= 1.2,
    })).sort((a, b) => Number(b.won) - Number(a.won) || b.engaged_seconds - a.engaged_seconds)[0] ?? null;
    return { player_id: p.id, role: p.roleKey, won: !!best?.won, engagement: best };
  });
  const trajectories = Object.fromEntries([...samples].map(([id, path]) => [id, path]));
  const topSpeed = W.players.reduce((best, p) => p.speed > best.topSpeed ? { player_id: p.id, topSpeed: p.speed } : best, { player_id: null, topSpeed: 0 });
  const throwEvent = W.events.find((e) => e.type === 'throw') ?? null;

  const pitchStats=pitchStatFumble(W.events,pitchRecovery,terminal,carrier?.id,dir,possession);
  return {
    schema_version: 'gridiron.autonomous-pass.v1', mode: 'autonomous', play_call: cfg.concept,
    seed: String(cfg.seed), front: cfg.front, coverage: cfg.coverage, direction: cfg.direction, dir,
    line_of_scrimmage: cfg.los, ball_y: cfg.ballY, roster, hz: REC_HZ, t0: motionStart,
    stride: roster.length * 6 + 6, frames: cfg.resultOnly ? null : frames, trajectories,
    events: W.events,
    terminal: terminal ? { ...terminal, yards_gained: yardsGained, touchdown: terminal.reason === 'touchdown' } : null,
    resolved: !!terminal,
    carrier_id: carrier?.id ?? null,
    possession_team: possession,
    throw: throwEvent ? { quarterback_id: throwEvent.quarterback_id, target_id: throwEvent.target_id } : null,
    catches,
    failure: terminal ? null : { reason: failureReason, time_limit_seconds: failureReason === 'simulation_time_cap' ? MAX_SECONDS : HARD_MAX_SECONDS,
      no_progress_limit_seconds: NO_PROGRESS_SECONDS },
    tackle_id: terminal && (terminal.reason === 'tackle' || terminal.reason === 'sack') ? tackle?.tackler.id ?? null : null,
    sack_id: sack?.defender.id ?? null,
    ...(looseBallRuling ? {loose_ball_ruling:looseBallRuling} : {}),
    fumble: fumble && fumbleRecovery && !fumble.backwardPass ? {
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
    ...(pitchFlight?{backward_pass:{passer_id:qb.id,recovery:pitchRecovery,boundary:pitchBoundary,statistical_fumble:pitchStats}}:{}),
    interception_id: pitchFlight ? null : catches.find((c) => c.team === 'D')?.player_id ?? null,
    blockers, topSpeed,
    diagnostics: {
      ...(failureState ? { failure_state: failureState } : {}),
      ...(contestDiagnostics ? { pass_contests: contestDiagnostics } : {}),
      ...(sharedSnapshot ? { player_evaluation_mode: 'shared_snapshot' } : {}),
      ...(cfg.assignments ? { behavior_mode: cfg.behaviorMode } : {}),
      ...(cfg.assignments ? { cadence: cadenceRecord(W.players, assignedInterval) } : {}),
      qb_perception: {
        body_heading: qb.h, gaze_heading: qb.ai.gazeHeading,
        reaction_delay_seconds: lastSeenMemory.reactionDelaySeconds,
        observations: { ...lastSeenMemory.counts },
        last_seen: [...lastSeenMemory.lastSeen.entries()].map(([player_id, observation]) => ({
          player_id, age_seconds: Math.max(0, W.t - observation.observedAt),
        })).sort((a, b) => a.player_id.localeCompare(b.player_id)),
      },
      defender_ball_perception: {
        observers: defenderBallObservations.size,
        trajectory_estimates: observedDefenderBallPredictions,
        observations: Object.fromEntries([...defenderBallObservations].map(([playerId, memory]) =>
          [playerId, { ...memory.counts }])),
      },
      ...(cfg.assignments || cfg.behaviorMode === 'retro' ? { receiver_ball_perception: {
        observers: receiverBallObservations.size,
        trajectory_estimates: observedReceiverBallPredictions,
        observations: Object.fromEntries([...receiverBallObservations].map(([playerId, memory]) =>
          [playerId, { ...memory.counts }])),
      } } : {}),
    },
    provenance: {
      execution: 'snap-to-whistle player decisions and ball flight generated by the simulation',
      initial_profiles: 'authored physical archetypes adjusted by declared ratings',
      allowed_decision_inputs: ['declared formation and play call', 'declared front, coverage and direction', 'player roles, physical profiles, ratings and snap positions', cfg.behaviorMode === 'retro' ? 'current relevant player and ball positions and contact cues' : 'self state, physical contact cues, and delayed visible player/ball observations with uncertainty'],
      outcome_inputs: [],
    },
  };
}
