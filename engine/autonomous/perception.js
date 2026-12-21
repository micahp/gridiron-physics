import { AERO, dragK, flyStep } from '../ball.js';
import { footballAwareness, ratedReactionDelay } from './retro-cadence.js';
import {periodicDue} from './cognition-clock.js';
import { G, MU } from '../constants.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function angleDifference(a, b) {
  let difference = a - b;
  while (difference > Math.PI) difference -= Math.PI * 2;
  // (-pi, pi]: an exact about-face turns the same way in both field directions.
  while (difference <= -Math.PI) difference += Math.PI * 2;
  return difference;
}

/** Geometric field-of-view and body-height sightline check for a point observer. */
export function observationVisibility(observer, target, blockers = [], {
  heading = observer.headDirection ?? observer.h ?? 0,
  fieldOfView = 220 * Math.PI / 180,
  maxDistance = Infinity,
  observerEyeHeight = 1.72,
  targetEyeHeight = 1.72,
  defaultBlockerHeight = 1.85,
  endpointMargin = 0.08,
} = {}) {
  const dx = target.p.x - observer.p.x, dy = target.p.y - observer.p.y;
  const distance = Math.hypot(dx, dy);
  if (distance > maxDistance) return { visible: false, reason: 'out_of_range', distance };
  if (distance > 1e-8 && Math.abs(angleDifference(Math.atan2(dy, dx), heading)) > fieldOfView / 2) {
    return { visible: false, reason: 'outside_fov', distance };
  }
  if (distance <= 1e-8) return { visible: true, reason: 'visible', distance };

  const ux = dx / distance, uy = dy / distance;
  for (const blocker of blockers) {
    if (blocker === observer || blocker === target || blocker.down) continue;
    const rx = blocker.p.x - observer.p.x, ry = blocker.p.y - observer.p.y;
    const along = rx * ux + ry * uy;
    const near = (observer.r ?? 0) + endpointMargin;
    const far = distance - (target.r ?? 0) - endpointMargin;
    if (along <= near || along >= far) continue;
    const perpendicular = Math.abs(rx * uy - ry * ux);
    if (perpendicular > (blocker.r ?? 0) + endpointMargin) continue;
    const heightOnSightline = observerEyeHeight + (targetEyeHeight - observerEyeHeight) * (along / distance);
    if (heightOnSightline <= (blocker.height ?? defaultBlockerHeight)) {
      return { visible: false, reason: 'occluded', distance, blockerId: blocker.id };
    }
  }
  return { visible: true, reason: 'visible', distance };
}

/** Delayed, finite player observations with last-seen extrapolation and growing uncertainty. */
export class ObservationMemory {
  constructor({
    reactionDelaySeconds = 0.18,
    maxMemorySeconds = 1.6,
    maxPredictionSeconds = 0.35,
    confidenceDecaySeconds = 0.7,
    baseUncertaintyMeters = 0.12,
    uncertaintyGrowthMetersPerSecond = 1.1,
  } = {}) {
    this.reactionDelaySeconds = reactionDelaySeconds;
    this.maxMemorySeconds = maxMemorySeconds;
    this.maxPredictionSeconds = maxPredictionSeconds;
    this.confidenceDecaySeconds = confidenceDecaySeconds;
    this.baseUncertaintyMeters = baseUncertaintyMeters;
    this.uncertaintyGrowthMetersPerSecond = uncertaintyGrowthMetersPerSecond;
    this.pending = [];
    this.lastSeen = new Map();
    this.counts = { captured: 0, delivered: 0, outside_fov: 0, occluded: 0, out_of_range: 0, stale_reads: 0, expired_reads: 0 };
  }

  capture(observer, target, blockers, observedAt, options = {}) {
    const visibility = observationVisibility(observer, target, blockers, options);
    if (!visibility.visible) {
      if (Object.hasOwn(this.counts, visibility.reason)) this.counts[visibility.reason]++;
      return visibility;
    }
    this.pending.push({
      id: target.id,
      position: { x: target.p.x, y: target.p.y },
      velocity: { x: target.v?.x ?? 0, y: target.v?.y ?? 0 },
      z: target.z ?? 0,
      vz: target.vz ?? 0,
      down: !!target.down,
      observedAt,
      availableAt: observedAt + this.reactionDelaySeconds,
    });
    this.counts.captured++;
    return { ...visibility, reason: 'queued', availableAt: observedAt + this.reactionDelaySeconds };
  }

  advance(now) {
    const stillPending = [];
    for (const observation of this.pending) {
      if (observation.availableAt > now + 1e-9) {
        stillPending.push(observation);
        continue;
      }
      const previous = this.lastSeen.get(observation.id);
      if (!previous || observation.observedAt > previous.observedAt) {
        this.lastSeen.set(observation.id, observation);
        this.counts.delivered++;
      }
    }
    this.pending = stillPending;
  }

  estimate(id, now) {
    const observation = this.lastSeen.get(id);
    if (!observation) return null;
    const age = Math.max(0, now - observation.observedAt);
    if (age > this.maxMemorySeconds) {
      this.counts.expired_reads++;
      return null;
    }
    if (age > this.reactionDelaySeconds + 0.05) this.counts.stale_reads++;
    const predicted = Math.min(age, this.maxPredictionSeconds);
    return {
      id,
      position: { x: observation.position.x + observation.velocity.x * predicted,
        y: observation.position.y + observation.velocity.y * predicted },
      velocity: { ...observation.velocity },
      z: observation.z + observation.vz * predicted,
      vz: observation.vz,
      down: observation.down,
      observedAt: observation.observedAt,
      ageSeconds: age,
      confidence: Math.exp(-age / this.confidenceDecaySeconds),
      uncertaintyMeters: this.baseUncertaintyMeters + age * this.uncertaintyGrowthMetersPerSecond,
    };
  }
}

/** Estimate where an observed airborne ball will reach turf, ignoring drag and spin. */
export function estimateBallLanding(observation, gravity = 9.80665) {
  const z = Math.max(0, observation.z);
  const vz = observation.vz;
  const flightSeconds = (vz + Math.sqrt(vz * vz + 2 * gravity * z)) / gravity;
  return {
    x: observation.position.x + observation.velocity.x * flightSeconds,
    y: observation.position.y + observation.velocity.y * flightSeconds,
    flightSeconds,
    uncertaintyMeters: observation.uncertaintyMeters + flightSeconds * 0.8,
  };
}

/** Estimate the descending pass point at a catch height from the observed flight state. */
export function estimateBallCatchPoint(observation, aero = AERO.spiral, catchHeight = 1.5) {
  const ball = {
    x: observation.position.x, y: observation.position.y, z: Math.max(0, observation.z),
    vx: observation.velocity.x, vy: observation.velocity.y, vz: observation.vz,
  };
  const k = dragK(aero);
  const step = 1 / 120;
  let flightSeconds = 0;
  let observationAge = 0;
  while (observationAge < (observation.ageSeconds ?? 0)) {
    const dt = Math.min(step, observation.ageSeconds - observationAge);
    flyStep(ball, dt, k);
    observationAge += dt;
    if (ball.z <= 0 && ball.vz < 0) {
      ball.z = 0;
      ball.vz = 0;
      break;
    }
  }
  let previous = { ...ball };
  while (flightSeconds < 5 && !(ball.z <= catchHeight && ball.vz <= 0)) {
    previous = { ...ball };
    flyStep(ball, step, k);
    flightSeconds += step;
  }
  if (previous.z > catchHeight && ball.z <= catchHeight && ball.vz < 0) {
    const fraction = (previous.z - catchHeight) / (previous.z - ball.z);
    ball.x = previous.x + (ball.x - previous.x) * fraction;
    ball.y = previous.y + (ball.y - previous.y) * fraction;
    flightSeconds -= step * (1 - fraction);
  }
  return {
    x: ball.x, y: ball.y, flightSeconds,
    uncertaintyMeters: observation.uncertaintyMeters + flightSeconds * 0.8,
  };
}

export function turnHeadingToward(current, target, maxTurnRadians) {
  const difference = angleDifference(target, current);
  return current + clamp(difference, -maxTurnRadians, maxTurnRadians);
}


/** Shared role-facing sensory interface. The world remains the authority for
 * physical contact and officiating; decisions receive only delivered estimates.
 * One bounded memory per observer/channel, with a 10 Hz capture cadence.
 * Phase-specific channels prevent reuse of observations from a previous ball
 * state. No RNG consumption or reads of another agent's private assignment. */
export class RoleMemory {
  constructor(world, { maxDistance = 50, sampleSeconds = 0.10, independentClock = false } = {}) {
    this.world = world;
    this.maxDistance = maxDistance;
    this.sampleSeconds = sampleSeconds;
    this.observers = new Map();
    this.independentClock=independentClock;
    this.subscriptions=new Map();
    this.subscriptionIndex=new Map(); // observer id -> channel -> target id -> subscription
  }

  entryFor(observer,channel,options={}) {
    let channels = this.observers.get(observer.id);
    if (!channels) this.observers.set(observer.id, channels = new Map());
    let entry = channels.get(channel);
    if (!entry) {
      const awareness = footballAwareness(observer, options.defensive ?? observer.team === 'D');
      const delay = options.delay ?? clamp(ratedReactionDelay(awareness), 0.12, 0.30);
      entry = { memory: new ObservationMemory({ reactionDelaySeconds: delay }), captured: new Map() };
      channels.set(channel, entry);
    }
    return entry;
  }

  subscribe(observer,target,channel='players',options={}){
    if(!this.independentClock||!target||observer===target)return;
    const entry=this.entryFor(observer,channel,options);
    // Find the live subscription through a nested index instead of building a JSON key on every call
    // (about a third of engine CPU in full-game runs). Same entries, same insertion order in
    // this.subscriptions, same reuse and expiry as before.
    let byObserver=this.subscriptionIndex.get(observer.id);
    if(!byObserver)this.subscriptionIndex.set(observer.id,byObserver=new Map());
    let byChannel=byObserver.get(channel);
    if(!byChannel)byObserver.set(channel,byChannel=new Map());
    let subscription=byChannel.get(target.id);
    if(!subscription||this.subscriptions.get(subscription.key)!==subscription){
      const key=JSON.stringify([observer.id,channel,target.id]);
      subscription=this.subscriptions.get(key)??{observer,target,entry,clock:{}};
      subscription.key=key;byChannel.set(target.id,subscription);
      this.subscriptions.set(key,subscription);
    }
    subscription.options=options;subscription.lastRequested=this.world.t;
  }

  read(observer,target,channel='players',options={}){
    if(!target||observer===target)return null;
    const now=this.world.t,entry=this.entryFor(observer,channel,options);
    if(this.independentClock){this.subscribe(observer,target,channel,options);}
    else if (now + 1e-9 >= (entry.captured.get(target.id) ?? -Infinity) + this.sampleSeconds) {
      entry.captured.set(target.id, now);
      entry.memory.capture(observer, target, this.world.players, now, {
        heading: options.heading ?? observer.h,
        fieldOfView: options.fieldOfView ?? 190 * Math.PI / 180,
        maxDistance: options.maxDistance ?? this.maxDistance,
        ...(options.targetEyeHeight == null ? {} : { targetEyeHeight: options.targetEyeHeight }),
      });
    }
    if(!this.independentClock)entry.memory.advance(now);
    const raw = entry.memory.estimate(target.id, now);
    const estimate = raw && raw.confidence >= 0.12 ? raw : null;
    this.world.auditDecision?.('role_observation', { player_id: observer.id, target_id: target.id,
      channel, reaction_delay_s: entry.memory.reactionDelaySeconds, estimate });
    return estimate;
  }

  // One sensor stage per physical tick, before tactical callbacks. Dynamic
  // ball state is sampled HERE, not at tactical request time.
  advanceClock(){
    if(!this.independentClock)return;
    const now=this.world.t;
    for(const channels of this.observers.values())for(const entry of channels.values())entry.memory.advance(now);
    for(const [key,s] of this.subscriptions){
      if(s.observer.down||now-s.lastRequested>0.5){this.subscriptions.delete(key);continue;}
      if(!periodicDue(s.clock,now,this.sampleSeconds))continue;
      const target=s.target.id==='role-ball'?this.ballTarget():s.target,options=s.options;
      s.entry.memory.capture(s.observer,target,this.world.players,now,{
        heading:options.heading??s.observer.h,fieldOfView:options.fieldOfView??190*Math.PI/180,
        maxDistance:options.maxDistance??this.maxDistance,
        ...(target.id==='role-ball'?{targetEyeHeight:Math.max(.2,target.z)}:options.targetEyeHeight==null?{}:{targetEyeHeight:options.targetEyeHeight}),
      });
    }
  }

  players(observer, candidates, channel = 'players', options = {}) {
    return candidates.flatMap(player => {
      const estimate = this.read(observer, player, channel, options);
      return estimate && !estimate.down ? [{ player, estimate }] : [];
    });
  }

  ballTarget(){const b=this.world.ball;return {id:'role-ball',p:{x:b.x,y:b.y},v:{x:b.vx??0,y:b.vy??0},z:b.z,vz:b.vz??0,r:.11};}
  ball(observer, channel, options = {}) {
    if(this.independentClock)return this.read(observer,{id:'role-ball'},channel,options);
    const target=this.ballTarget();
    return this.read(observer,target,channel,{...options,targetEyeHeight:Math.max(.2,target.z)});
  }

  ballCatchPoint(observer,channel,options={},catchHeight=1.5){
    const estimate=this.ball(observer,channel,options);
    if(!estimate)return null;
    return {estimate,point:this.deliveredBallCatchPoint(observer,channel,estimate,catchHeight)};
  }

  // Original delivered observation, not a fresh world read or extrapolation.
  // Copy so a consumer cannot mutate memory.
  deliveredSample(observer,channel,targetId,estimate){
    const raw=this.observers.get(observer.id)?.get(channel)?.memory.lastSeen.get(targetId);
    if(!raw||!estimate||raw.observedAt!==estimate.observedAt)return null;
    return {...raw,position:{...raw.position},velocity:{...raw.velocity}};
  }

  // Reuse an already delivered sample without a second capture or reaction delay.
  deliveredBallCatchPoint(observer,channel,estimate,catchHeight=1.5){
    const raw=this.observers.get(observer.id)?.get(channel)?.memory.lastSeen.get('role-ball');
    if(!raw||!estimate||raw.observedAt!==estimate.observedAt)return null;
    // Flight integrator advances from the delivered RAW observation once.
    // Passing an already extrapolated position and its age would double-count motion.
    return estimateBallCatchPoint({...raw,ageSeconds:estimate.ageSeconds,
      uncertaintyMeters:estimate.uncertaintyMeters},AERO.spiral,catchHeight);
  }
}

export function leadEstimate(estimate, seconds = 0) {
  return { x: estimate.position.x + estimate.velocity.x * seconds,
    y: estimate.position.y + estimate.velocity.y * seconds };
}

/** Pursuit rating (PUR): the share of the true intercept lead a defender
 * takes. A poor pursuer runs at the runner and trails him; the best one takes
 * the whole angle. The scale is the engine's original PUR lead (0.22 s plus
 * 0.0012 s a point, held to 0.24-0.36 s), relative to a 99 rating. It changes
 * the aim point only: not top speed, sight or the tackle. No rating, full
 * lead. */
export function pursuitLead(rating) {
  if (rating == null) return 1;
  const seconds = (r) => Math.max(0.24, Math.min(0.36, 0.22 + r * 0.0012));
  return Math.min(1, seconds(rating) / seconds(99));
}

/** A bounded constant-velocity intercept of a delivered observation. This is
 * a desired steering point, not a physical hit prediction or an outcome.
 * Uses the observer's own maximum speed and no unseen target state.
 * A 1.5s horizon bounds extrapolation for a repeatedly re-evaluated decision.
 */
export function pursuitIntercept(position, speed, estimate, horizon = 1.5, lead = 1) {
  const dx=estimate.position.x-position.x,dy=estimate.position.y-position.y;
  const vx=estimate.velocity.x,vy=estimate.velocity.y;
  const a=vx*vx+vy*vy-speed*speed, b=2*(dx*vx+dy*vy), c=dx*dx+dy*dy;
  const roots=[];
  if(c<=1e-12)roots.push(0);
  else if(Math.abs(a)<1e-9){if(Math.abs(b)>1e-9)roots.push(-c/b);}
  else {const discriminant=b*b-4*a*c;
    if(discriminant>=0){const d=Math.sqrt(discriminant);roots.push((-b-d)/(2*a),(-b+d)/(2*a));}}
  const feasible=roots.filter(t=>Number.isFinite(t)&&t>=0).sort((x,y)=>x-y)[0];
  const seconds=Math.min(horizon,feasible??horizon);
  return {target:leadEstimate(estimate,seconds*lead),seconds:seconds*lead,reachableWithinHorizon:feasible!=null&&feasible<=horizon};
}

/** Search without an unseen target bearing. Existing momentum is not erased. */
export function scanForObservation(player) {
  player.dv = { x: player.v.x * 0.35, y: player.v.y * 0.35 };
  player.face = player.h + 0.4;
}


// Close on a moving carrier in his reference frame instead of treating the
// interception point as a stationary stop. The long-range tactical aim stays
// intact. Only transition to a relative approach when the athlete is near
// enough that braking/turning the current relative velocity matters.
export function pursuitApproach(player, estimate, desired, fraction = .98) {
  const dx=estimate.position.x-player.p.x, dy=estimate.position.y-player.p.y;
  const distance=Math.hypot(dx,dy);
  if(distance<1e-6) return desired;
  const rvx=player.v.x-estimate.velocity.x, rvy=player.v.y-estimate.velocity.y;
  const relativeSpeed=Math.hypot(rvx,rvy);
  const brake=Math.min(G*MU,player.alat*1.2);
  if(!(brake>0)) return desired;
  const turn=Math.min(G*MU,player.alat*(player.speed>6?.8:1));
  const limit=Math.min(brake,turn);
  if(!(limit>0)) return desired;
  // Same response constant as World.locomote; include the distance that
  // relative momentum can carry the defender before he can redirect it.
  const maneuverSpeed=relativeSpeed;
  const envelope=player.r+maneuverSpeed*.12+maneuverSpeed*maneuverSpeed/(2*limit);
  if(distance>=envelope+player.r)return desired;
  const weight=clamp((envelope+player.r-distance)/Math.max(player.r,1e-6),0,1);
  const closing=Math.min(Math.sqrt(2*brake*distance),distance/(.12+Math.sqrt(distance/limit)));
  const x=estimate.velocity.x+dx/distance*closing;
  const y=estimate.velocity.y+dy/distance*closing;
  let vx=desired.x+(x-desired.x)*weight,vy=desired.y+(y-desired.y)*weight;
  const speed=Math.hypot(vx,vy), cap=player.vmax*player.speedCap*fraction;
  if(speed>cap){vx*=cap/speed;vy*=cap/speed;}
  return {x:vx,y:vy};
}

// The tactical clock owns changes of target/assignment; motor feedback uses
// only that decision's delivered estimate and the athlete's own body state.
export function beginPursuitApproach(player,estimate,desired,fraction,now){
  player.ai.pursuitApproach={estimate:{...estimate,position:{...estimate.position},velocity:{...estimate.velocity}},desired:{...desired},fraction,now};
  return pursuitApproach(player,estimate,desired,fraction);
}
export function refreshPursuitApproach(player,now){
  const plan=player.ai.pursuitApproach;
  if(!plan||player.engaged||player.down||player.hasBall||player.stumble>0||
      (player.ai.missUntil??0)>now)return;
  // No new observation or extra strategic action. Preserve the existing
  // bounded observation extrapolation across the motor feedback interval.
  const elapsed=Math.min(Math.max(0,now-plan.now),Math.max(0,.35-(plan.estimate.ageSeconds??0)));
  const estimate={...plan.estimate,position:leadEstimate(plan.estimate,elapsed)};
  player.dv=pursuitApproach(player,estimate,plan.desired,plan.fraction);
}
