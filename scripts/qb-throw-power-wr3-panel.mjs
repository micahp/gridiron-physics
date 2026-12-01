// Same-call cross-revision diagnostic. No outcome quota and no forced target.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {buildSampleCall} from '../test/autonomous-fixtures.mjs';
import {exampleAssignments} from '../engine/autonomous/example-assignments.js';
const [outDir,...pairs]=process.argv.slice(2);fs.mkdirSync(outDir,{recursive:true});
const calls=[];
for(const concept of ['slant_flat','curls','four_verticals'])for(const variant of ['authored','swap_WR2_WR3'])for(const coverage of ['man','zone'])for(const direction of ['left','right'])for(const field of [1,-1])for(const seed of [20000,20001,20002,20003]){
 const call=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:coverage==='man'?'cover_1':'cover_3',direction});
 call.seed=String(seed);call.situation.offense_direction=field;call.situation.yardline_100=50;call.output_mode='result_only';call.player_evaluation_mode='shared_snapshot';
 call.assignments=exampleAssignments(concept,coverage,direction);
 if(variant!=='authored'){
   const a=call.assignments.offense;[a.WR2,a.WR3]=[a.WR3,a.WR2];
   a.QB.read_order=a.QB.read_order.map(s=>s==='WR2'?'WR3':s==='WR3'?'WR2':s);
 }
 calls.push({concept,variant,coverage,direction,field,seed,call});
}
fs.writeFileSync(path.join(outDir,'calls.json'),JSON.stringify(calls));
const hash=createHash('sha256').update(JSON.stringify(calls)).digest('hex');
const results=[];
for(const pair of pairs){
 const [name,root]=pair.split('=');
 const mod=await import(pathToFileURL(path.resolve(root,'engine/autonomous/simulator.js')));
 const {World}=await import(pathToFileURL(path.resolve(root,'engine/world.js')));
 const orig=World.prototype.event;
 let release=null;
 World.prototype.event=function(type,data){
  if(type==='throw'&&this.ball.state==='air')release=Math.hypot(this.ball.vx,this.ball.vy,this.ball.vz);
  return orig.call(this,type,data);
 };
 const rows=[];
 try{
 for(const x of calls){
  const {call:raw,...labels}=x,call=structuredClone(raw);const qb=call.offense.lineup.QB;
  const rating=name.includes('thp30')?30:name.includes('thp95')?95:null;
  if(rating!==null)call.player_profiles[qb].ratings.THP=rating;
  const options=name.includes('anticipatory')?{qbRegistry:{[qb]:{profile:'anticipatory'}}}:{};
  release=null;
  try{
   const r=mod.simulateAutonomousPlay(call,options),es=r.events??[];
   const t=es.find(e=>e.type==='throw'),i=es.find(e=>e.type==='interception');
   const targetSlot=Object.keys(call.offense.lineup).find(k=>call.offense.lineup[k]===t?.target_id)??null;
   const interId=i?.player_id??i?.interceptor_id??r.participants?.interceptor??null;
   const interceptorSlot=Object.keys(call.defense.lineup).find(k=>call.defense.lineup[k]===interId)??null;
   const interTask=call.assignments.defense[interceptorSlot];
   const result=r.result??{};
   const rec={...labels,clean:r.status==='complete'&&r.diagnostics.reconciliation.ok,
    target:targetSlot,route:targetSlot?call.assignments.offense[targetSlot].route:null,
    catch:es.some(e=>e.type==='catch'),int:!!i,interceptor:interceptorSlot,marker:interTask?.target_slot??null,
    td:!!result.is_touchdown,def_td:!!result.is_touchdown&&result.possession_team===call.defense.team,
    sack:es.some(e=>e.type==='sack'),throwaway:es.some(e=>e.type==='throw_away'),flags:es.filter(e=>e.type==='pass_interference').length,
    release_speed:t?.release_speed_mps??release,flight_s:t?.flight_seconds??null,lane_risk:t?.lane_risk??null,
    separation:t?.separation_yards??null,yards:result.yards_gained??null,terminal:result.event??null,
    failure:r.failure??null};
   if(rating!==null&&t)assert.ok(rec.release_speed<=t.release_speed_limit_mps+1e-8);
   rows.push(rec);
  }catch(e){rows.push({...labels,clean:false,error:String(e)});}
 }
 }finally{World.prototype.event=orig;}
 const agg=(list)=>{const groups={};for(const r of list){const k=r.target??'no_throw';const g=groups[k]??={targets:0,catches:0,ints:0,def_td:0,flight_sum:0,flight_n:0,speed_sum:0,speed_n:0};g.targets++;g.catches+=Number(!!r.catch);g.ints+=Number(!!r.int);g.def_td+=Number(!!r.def_td);if(Number.isFinite(r.flight_s)){g.flight_sum+=r.flight_s;g.flight_n++;}if(Number.isFinite(r.release_speed)){g.speed_sum+=r.release_speed;g.speed_n++;}}return groups;};
 const cohorts={};for(const x of rows){const k=[x.concept,x.variant,x.coverage].join('/');(cohorts[k]??=[]).push(x);}
 const summary={name,attempts:rows.length,clean:rows.filter(r=>r.clean).length,errors:rows.filter(r=>r.error).length,all:agg(rows),cohorts:Object.fromEntries(Object.entries(cohorts).map(([k,v])=>[k,agg(v)])),interceptions:rows.filter(r=>r.int).map(({concept,variant,coverage,direction,field,seed,target,route,interceptor,marker,def_td,flight_s,release_speed,lane_risk,separation})=>({concept,variant,coverage,direction,field,seed,target,route,interceptor,marker,def_td,flight_s,release_speed,lane_risk,separation}))};
 fs.writeFileSync(path.join(outDir,name+'.json'),JSON.stringify(rows,null,2));
 results.push(summary);console.log(JSON.stringify({name,attempts:summary.attempts,clean:summary.clean,errors:summary.errors,all:summary.all,authored_WR3:Object.fromEntries(Object.entries(summary.cohorts).filter(([k])=>k.includes('/authored/')).map(([k,v])=>[k,v.WR3??null])),swap_WR2:Object.fromEntries(Object.entries(summary.cohorts).filter(([k])=>k.includes('/swap_WR2_WR3/')).map(([k,v])=>[k,v.WR2??null])),interceptions:summary.interceptions}));
}
fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify({hash,calls:calls.length,results},null,2));console.log('fixture_sha256='+hash);
