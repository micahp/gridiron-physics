// Read-only diagnostic. Run in a dedicated Node process, never in the shared
// simulation server. This observes the actual synchronous executor, not a clone.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Player, World } from '../engine/world.js';
import { ObservationMemory } from '../engine/autonomous/perception.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { simulateAutonomousSpecialTeams } from '../engine/autonomous/special-teams.js';
import { exampleAssignments, exampleRunAssignments } from '../engine/autonomous/example-assignments.js';
import { buildSampleCall } from '../test/autonomous-fixtures.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const copy = value => {
  if (value instanceof Player) return { player_ref: value.id };
  if (value instanceof Map) return [...value.entries()].map(([k,v]) => [copy(k), copy(v)]);
  if (value instanceof Set) return [...value].map(copy);
  if (Array.isArray(value)) return value.map(copy);
  if (value && typeof value === 'object') return Object.fromEntries(
    Object.entries(value).filter(([,v]) => typeof v !== 'function' && v !== undefined)
      .map(([k,v]) => [k,copy(v)]));
  return typeof value === 'function' || value === undefined ? null : value;
};
const playerState = p => ({
  id:p.id, role:p.roleKey, slot:p.slot, team:p.team, mode:p.mode, position_m:copy(p.p),
  velocity_mps:copy(p.v), desired_velocity_mps:copy(p.dv), force_N:copy(p.ext),
  heading_rad:p.h, face_rad:p.face, pose:p.pose, down:p.down, has_ball:p.hasBall,
  engaged_with:p.engaged?.id ?? null, shed_cooldown:p.shedCD, speed_cap:p.speedCap,
  force_cap:p.forceCap, stumble:p.stumble, ai:copy(p.ai),
});
const worldState = w => ({
  time_s:w.t, ball:copy(w.ball), players:w.players.map(playerState),
  engagements:copy(w.engagements), wraps:copy(w.wraps), event_count:w.events.length,
});
function changed(before,after) {
  return Object.fromEntries(Object.entries(after).filter(([k,v]) =>
    JSON.stringify(v)!==JSON.stringify(before[k])));
}
const execute = call => call.schema_version === 'gridiron.autonomous-special-teams.v1' ? simulateAutonomousSpecialTeams(call) : simulateAutonomousPlay(call);
export function tracePlay(call, runner=execute, {onTick=null, retainTicks=true, compactMemory=false}={}) {
  const ticks=[], owners=new WeakMap(), memoryIds=new WeakMap(), visible=new WeakMap(), deliveredAt=new WeakMap();
  let memorySerial=0, tickCount=0, previous=null, initial=null, actor=null;
  let tick=null, world=null;
  const memoryId=m=>{if(!memoryIds.has(m))memoryIds.set(m,++memorySerial);return memoryIds.get(m);};
  const outsideTickReasons=[],outsideTickMemory=[];
  const memoryRow=row=>{if(tick)tick.memory.push(row);else outsideTickMemory.push(row);};
  const original=World.prototype.step;
  const priorAudit=World.prototype.auditDecision;
  World.prototype.auditDecision=function(type,data){ const row={type,t_s:this.t,active_actor:actor,...copy(data)}; if(tick) tick.reasons.push(row);else outsideTickReasons.push(row); };
  const capture=ObservationMemory.prototype.capture, advance=ObservationMemory.prototype.advance,
    estimate=ObservationMemory.prototype.estimate;
  function memoryState(m) {return {pending:copy(m.pending),last_seen:copy(m.lastSeen),counts:copy(m.counts)};}
  ObservationMemory.prototype.capture=function(observer,target,blockers,at,options) {
    owners.set(this,observer.id);
    const result=capture.call(this,observer,target,blockers,at,options);
    if(result.visible){if(!visible.has(this))visible.set(this,new Map());visible.get(this).set(JSON.stringify([target.id,at]),result.availableAt);}
    memoryRow({op:'capture',memory_id:memoryId(this),active_actor:actor,observer:observer.id,target:target.id,at_s:at,reaction_delay_s:this.reactionDelaySeconds,result:copy(result)});
    return result;
  };
  ObservationMemory.prototype.advance=function(now) {
    const before=new Map(this.lastSeen);const result=advance.call(this,now);
    if(!deliveredAt.has(this))deliveredAt.set(this,new Map());
    for(const [id,v] of this.lastSeen)if(before.get(id)!==v)deliveredAt.get(this).set(JSON.stringify([id,v.observedAt]),now);
    memoryRow({op:'advance',memory_id:memoryId(this),active_actor:actor,observer:owners.get(this)??null,at_s:now,
      delivered:[...this.lastSeen].filter(([id,v])=>before.get(id)!==v).map(([id,v])=>({id,...copy(v)})),
      ...(compactMemory?{}:{state:memoryState(this)})});
    return result;
  };
  ObservationMemory.prototype.estimate=function(id,now) {
    const result=estimate.call(this,id,now);
    const available=result?visible.get(this)?.get(JSON.stringify([id,result.observedAt])):null;
    memoryRow({op:'estimate',memory_id:memoryId(this),active_actor:actor,observer:owners.get(this)??null,target:id,at_s:now,result:copy(result),
      observed_at_s:result?.observedAt??null,available_at_s:this.lastSeen.get(id)?.availableAt??null,visible_capture_available_at_s:available??null,delivered_at_s:result?deliveredAt.get(this)?.get(JSON.stringify([id,result.observedAt]))??null:null});
    return result;
  };
  World.prototype.step=function(dt,brain,afterBrains) {
    world=this;
    const row={index:tickCount++,dt_s:dt,before:worldState(this),decisions:[],memory:[],reasons:[],contacts:[],ended_before:!!this.livePlayEnded};
    if(!initial)initial={world:row.before,profiles:this.players.map(p=>({id:p.id,role:p.roleKey??p.slot,ratings:copy(p.R),physics:{mass:p.m,radius:p.r,vmax:p.vmax,f0:p.f0,drive:p.drive,alat:p.alat,reach:p.reach}}))};
    if(previous)row.between_steps=changed(previous,row.before);
    tick=row;
    const result=original.call(this,dt,player=>{
      actor=player.id;const before=playerState(player),memory_start=row.memory.length,reason_start=row.reasons.length,ended_before=!!this.livePlayEnded;
      brain(player);
      const after=playerState(player);actor=null;
      row.decisions.push({id:player.id,role:player.roleKey,before,after,
        changed:changed(before,after),ended_before,memory_start,memory_end:row.memory.length,reason_start,reason_end:row.reasons.length,
        strategic_evaluation:(after.ai.tickCount??0)>(before.ai.tickCount??0),
        global_phase_wakeup:(after.ai.tickCount??0)>(before.ai.tickCount??0)&&before.ai.lastPhase!==after.ai.lastPhase});
    },()=>{
      if(afterBrains)afterBrains();
      row.after_arbitration=worldState(this);
    });
    row.after_physics=worldState(this);
    row.events=copy(this.events.slice(row.before.event_count));
    previous=row.after_physics;if(retainTicks)ticks.push(row);if(onTick)onTick(row);tick=null;
    return result;
  };
  const wrapped=[];
  // Capture real changes at physical interaction boundaries. These are
  // evaluation-only snapshots, never inputs to the player policy.
  if(compactMemory)for(const name of ['engage','disengage','wrap','collide','ballStep']){
    const fn=World.prototype[name];if(typeof fn!=='function')continue;
    wrapped.push([name,fn]);
    World.prototype[name]=function(...args){
      const before=tick?worldState(this):null;
      const result=fn.apply(this,args);
      if(tick&&before){const after=worldState(this);const changes=changed(before,after);const players=after.players.flatMap((p,i)=>JSON.stringify(p)===JSON.stringify(before.players[i])?[]:[{id:p.id,before:before.players[i],after:p}]);delete changes.players;tick.contacts.push({kind:name,actor,players,changes,ball_before:before.ball,ball_after:after.ball});}
      return result;
    };
  }
  try {
    const record=runner(call);
    assert.ok(world && tickCount,'actual World.step must execute');
    assert.ok(!retainTicks||ticks.every(t=>t.decisions.length===22 && t.before.players.length===22
      && new Set(t.decisions.map(d=>d.id)).size===22),'each tick must visit all 22 players exactly once');
    return {schema:'gridiron.liquid-ai-tick-audit.v1',call:copy(call),
      units:{position:'meters',velocity:'meters/second',heading:'radians',time:'seconds'},
      ticks,tick_count:tickCount,initial,outside_tick_reasons:outsideTickReasons,outside_tick_memory:outsideTickMemory,final_world:worldState(world),record:copy(record)};
  } finally {
    for(const [name,fn] of wrapped)World.prototype[name]=fn;
    World.prototype.step=original;
    if(priorAudit===undefined) delete World.prototype.auditDecision; else World.prototype.auditDecision=priorAudit;
    ObservationMemory.prototype.capture=capture;
    ObservationMemory.prototype.advance=advance;
    ObservationMemory.prototype.estimate=estimate;
  }
}
