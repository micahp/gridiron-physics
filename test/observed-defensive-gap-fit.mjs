import assert from 'node:assert/strict';
import { observedFrontFit, observedFrontThreat } from '../engine/autonomous/scrimmage-mechanics.js';
import { YD } from '../engine/constants.js';
import { World } from '../engine/world.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { exampleRunAssignments } from '../engine/autonomous/example-assignments.js';
import { personnelPosition } from '../engine/autonomous/formation-alignment.js';
import { simulateSplitScrimmage, simulateLocalPossessionScrimmage } from '../engine/autonomous/simulator.js';

function fixture(dir, group='DL') {
  const positions=new Map([['C',{x:0,y:0}],['LG',{x:0,y:1.2*dir}]]);
  const bodies=new Map([...positions].map(([id,p])=>['O.'+id,{id,r:.35,info:{group:'OL'},p:{...p}}]));
  const reads=[];
  const player={id:'d',r:.3,p:{x:dir,y:.6*dir},info:{group}};
  const roleMemory={read(observer,body,channel){assert.equal(observer,player);assert.equal(channel,'defensive-gap-boundary'); if(!body)return null; reads.push(body.id); const p=positions.get(body.id);return p?{id:body.id,position:{...p},observedAt:1,down:false}:null;}};
  const query=()=>observedFrontFit({player,gap:'play_side_a',side:1,direction:dir,get:key=>bodies.get(key),roleMemory});
  return {positions,bodies,player,query,reads};
}
for (const dir of [1,-1]) {
  const f=fixture(dir); const a=f.query();assert.equal(a.source,'observed_pair');
  assert.deepEqual(a.boundary_ids,['C','LG']);
  // Translate the *observations*, not the bodies or LOS: target must follow.
  for(const p of f.positions.values()){p.x+=dir*2;p.y+=dir*.1;}
  const b=f.query();assert.ok(Math.abs((b.target.x-a.target.x)*dir-2)<1e-8);
  assert.ok(Math.abs((b.target.y-a.target.y)*dir-.1)<1e-8);
  // Real live positions are not delivered: changing them must not change target.
  for(const o of f.bodies.values()){o.p.x+=50;o.p.y+=50;}
  assert.deepEqual(f.query(),b);
  f.positions.delete('LG');assert.equal(f.query().source,'observed_shoulder');
  f.positions.clear();assert.equal(f.query(),null);
  const lb=fixture(dir,'LB');assert.equal(lb.query().target.x,lb.player.p.x);
  const fit=lb.query();assert.equal(observedFrontThreat({fit,projected:{x:-dir,y:.6*dir},velocity:{x:dir*4},direction:dir,los:0}),true);
}
for(const [mode,run] of [['split',simulateSplitScrimmage],['unified',simulateLocalPossessionScrimmage]]){
  const events=[];World.prototype.auditDecision=function(kind,fields){
    if(['assigned_gap_fit','local_front_fit','front_fit'].includes(kind))events.push({t:this.t,kind,...fields});
  };
  const c=buildSampleCall({family:'run',concept:'inside_zone',direction:'right',snap_type:'under_center',coverage:'cover_3'});
  c.play_id='observed-gap-fit';c.seed='12000';c.situation.legal_placement_version='exact-legal-placement-v1';c.research_playbook_version='playbook-lab-v1';c.player_evaluation_mode='shared_snapshot';c.assignments=exampleRunAssignments('right');c.output_mode='result_only';
  for(const [slot,id] of Object.entries(c.offense.lineup))c.player_profiles[id].personnel_position=personnelPosition(c.offense.formation,slot);
  const a=run(c); assert.equal(a.status,'complete');
  const delivered=events.filter(e=>e.fit);
  assert.ok(delivered.length>0,mode+' never exercised delivered gap geometry');
  for(const e of delivered){assert.ok(e.fit.observed_at<=e.t);assert.ok(e.fit.boundary_ids.length>0);assert.ok(['observed_pair','observed_shoulder'].includes(e.fit.source));}
  const count=delivered.length;delete World.prototype.auditDecision;
  const b=run(c);assert.deepEqual(a.result,b.result);assert.deepEqual(a.events,b.events);
  console.log(mode,count,'delivered gap decisions; complete and deterministic');
}
