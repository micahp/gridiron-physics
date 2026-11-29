// Evaluator-only truth. No policy access, forced fake, or desired error rate.
import assert from 'node:assert/strict';
import {mkdirSync,appendFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {World} from '../engine/world.js';
import {YD} from '../engine/constants.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {build} from './verify-local-possession.mjs';
const key=t=>Number(t).toFixed(8),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hash=r=>createHash('sha256').update(JSON.stringify({result:r.result,events:r.events,status:r.status,failure:r.failure})).digest('hex');
export function observe(call){
 const step=World.prototype.step,audit=World.prototype.auditDecision;
 const plain=simulateAutonomousPlay(structuredClone(call)),frames=new Map(),reads=[],actions=[],qbOptions=[],qbLaunch=[],progression=[],releaseReady=[],pressureCues=[],pocketMoves=[];
 const qb=call.offense.lineup.QB,rb=call.offense.lineup.RB,dir=call.situation.offense_direction;
 const meta=Object.fromEntries(['offense','defense'].flatMap(team=>Object.entries(call[team].lineup).map(([slot,id])=>[id,{team,slot}])));
 let actual;
 try{
  World.prototype.step=function(dt,brain,after){
   frames.set(key(this.t),{t:this.t,holder:this.ball.holder?.id??null,state:this.ball.state,ball:{x:this.ball.x,y:this.ball.y,z:this.ball.z},
    players:Object.fromEntries(this.players.map(p=>[p.id,{x:p.p.x,y:p.p.y,down:p.down}]))});
   return step.call(this,dt,brain,after);
  };
  World.prototype.auditDecision=function(type,d){
   if(type==='local_possession_recognition')reads.push({...d,t:this.t});
   if(type==='local_pursuit_action')actions.push({...d,t:this.t});
   if(type==='qb_options')qbOptions.push({...d,t:this.t});
   if(type==='qb_launch')qbLaunch.push({...d,t:this.t});
   if(type==='qb_progression')progression.push({...d,t:this.t});
   if(type==='qb_release_ready')releaseReady.push({...d,t:this.t});
   if(type==='qb_pressure_cue')pressureCues.push({...d,t:this.t});
   if(type==='qb_pocket_move')pocketMoves.push({...d,t:this.t});
  };
  actual=simulateAutonomousPlay(structuredClone(call));
 }finally{World.prototype.step=step;if(audit===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=audit;}
 const fake=actual.events.find(e=>e.type==='play_action_fake'),exchange=actual.events.find(e=>e.type==='handoff'),rpo=actual.events.find(e=>e.type==='rpo_read');
 const release=actual.events.find(e=>e.type==='throw'||e.type==='throw_away'),received=actual.events.find(e=>e.type==='snap_receive');
 const end=[...frames.values()].at(-1)?.t??0,errors=[];
 const meshFrames=[...frames.values()].filter(f=>f.state==='held'&&f.holder===qb&&f.players[qb]&&f.players[rb]);
 const closestMesh=meshFrames.reduce((best,f)=>{const d=dist(f.players[qb],f.players[rb]);return !best||d<best.distance_m?{t:f.t,distance_m:d,qb:f.players[qb],rb:f.players[rb]}:best;},null);
 if(hash(plain)!==hash(actual))errors.push('instrumentation replay');
 if(actual.status!=='complete'||!actual.diagnostics?.reconciliation?.ok)errors.push('structural');
 if(actual.diagnostics?.scrimmage_kernel!=='unified-local-possession-v1')errors.push('wrong kernel');
 if(call.assignments.offense.QB.play_action){
  if(exchange)errors.push('fake transferred possession');
  if(fake&&(fake.ball_holder_id!==qb||fake.mesh_distance_m>=1.28))errors.push('fake geometry/ownership');
  if(release&&(!fake||release.t<fake.t-1e-8))errors.push('release before physical fake');
 }
 if(release?.type==='throw'){
  const ready=releaseReady.findLast(x=>x.t<=release.t+1e-8);
  if(!ready||!ready.geometry?.ready||ready.target_id!==release.target_id||ready.observed_at_s>ready.t+1e-8)errors.push('release without local physical readiness');
 }
 const perActor={},records=[],byDecision=new Map();
 for(const row of reads){
  const f=row.observed_at_s==null?null:frames.get(key(row.observed_at_s)),id=row.player_id,c=row.candidate_id;
  const p=perActor[id]??={...meta[id],reads:0,comparable:0,distinct_error_samples:0,classes:{},episodes:[],pursuits:0,mistaken_pursuits:0};
  p.reads++;
  const confirmed=row.kind==='carrier'||row.kind==='pocket';
  const mesh=f?.players[qb]&&f?.players[rb]?dist(f.players[qb],f.players[rb]):null;
  const gap=f?.players[c]?dist(f.players[c],f.ball):null;
  let cat='not_comparable';
  if(confirmed&&f){
   p.comparable++;
   if(c===f.holder)cat='correct_at_capture';
   else if(f.state==='held'&&f.holder===qb&&c===rb&&mesh<1.28)cat=meta[id].team==='defense'?'defender_mesh_confusion':'offensive_mesh_confusion';
   else if(f.state==='held'&&meta[f.holder]?.team!==meta[c]?.team)cat=gap!=null&&gap<=.8?'cross_team_close_contact':'cross_team_inconsistent_geometry';
   else if(f.state==='held'&&f.holder===qb&&c===rb)cat='qb_rb_outside_mesh';
   else cat=f.state==='held'?'other_held_identity':'association_without_held_ball';
  }else if(row.kind==='flight'&&f?.state==='air')cat='observed_flight';
  else if(row.kind==='loose'&&f?.state==='loose')cat='observed_loose';
  p.classes[cat]=(p.classes[cat]??0)+1;
  const mistake=confirmed&&f&&c!==f.holder;
  if(mistake){
   const rec={actor:id,...meta[id],decision_s:row.t,sample_s:row.observed_at_s,candidate:c,actual_holder:f.holder,state:f.state,category:cat,mesh_distance_m:mesh,candidate_ball_distance_m:gap};
   records.push(rec);byDecision.set(id+':'+key(row.t),rec);
   p._seen??=new Set();const k=key(row.observed_at_s)+':'+c;
   if(!p._seen.has(k)){p._seen.add(k);p.distinct_error_samples++}
   let e=p._active;if(!e){e=p._active={first_s:row.t,last_s:row.t,last_sample_s:row.observed_at_s,first_category:cat,records:0,recovered_s:null};p.episodes.push(e)}
   e.last_s=row.t;e.last_sample_s=row.observed_at_s;e.records++;
  }else if(p._active&&row.observed_at_s>p._active.last_sample_s+1e-8&&['correct_at_capture','observed_flight','observed_loose'].includes(cat)){
   p._active.recovered_s=row.t;p._active.recovery_latency_s=row.t-p._active.first_s;delete p._active;
  }
 }
 for(const a of actions){const p=perActor[a.player_id];if(!p)continue;p.pursuits++;if(byDecision.get(a.player_id+':'+key(a.t))?.candidate===a.target_id)p.mistaken_pursuits++;}
 const initial=[...frames.values()][0],fixed=[...frames.values()].find(f=>f.t>=(received?.t??0)+1.25-1e-8),rf=release?frames.get(key(release.t)):null;
 const target=rf?.players[release?.target_id];
 for(const [id,p] of Object.entries(perActor)){
  delete p._seen;delete p._active;
  for(const e of p.episodes){e.observed_span_s=e.last_s-e.first_s;e.right_censored=e.recovered_s==null;if(e.right_censored)e.censored_at_s=end;}
  const a=initial?.players[id],b=fixed?.players[id],c=rf?.players[id];
  p.forward_displacement_1_25s_yards=a&&b?(b.x-a.x)*dir/YD:null;
  p.lateral_displacement_1_25s_yards=a&&b?(b.y-a.y)*dir/YD:null;
  p.release_target_distance_yards=c&&target?dist(c,target)/YD:null;
 }
 const separation=target?Math.min(...Object.values(call.defense.lineup).map(id=>rf.players[id]).filter(p=>p&&!p.down).map(p=>dist(p,target)/YD)):null;
 return {status:actual.status,result:actual.result,hash:hash(actual),errors,fake:fake??null,exchange:exchange??null,rpo:rpo??null,release:release??null,
  catches:actual.events.filter(e=>e.type==='catch').length,sacks:Number(actual.events.some(e=>e.type==='sack')),sack_events:actual.events.filter(e=>e.type==='sack').length,interceptions:Number(actual.events.some(e=>e.type==='interception')),
  rb_fake_run:actual.events.some(e=>e.type==='decision'&&e.player_id===rb&&e.assignment==='sell fake run'),
  nearest_defender_at_release_yards:Number.isFinite(separation)?separation:null,per_actor:perActor,mistakes:records,
  closest_mesh:closestMesh,qb_options:qbOptions,qb_launch:qbLaunch,qb_progression:progression,qb_release_ready:releaseReady,qb_pressure_cues:pressureCues,qb_pocket_moves:pocketMoves,terminal_time_s:end,
  qb_decisions:actual.events.filter(e=>e.type==='decision'&&(e.player_id===qb||e.player_id===rb)),
  events:actual.events.filter(e=>['snap_receive','play_action_fake','handoff','rpo_read','throw','throw_away','catch','sack','interception','whistle'].includes(e.type))};
}
if(process.argv[1]?.endsWith('verify-play-action-deception.mjs')){
 const [out,n='4']=process.argv.slice(2),count=Number(n);assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=32);
 mkdirSync(out,{recursive:true});const groups={},failures=[];
 for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=10000;seed<10000+count;seed++)for(const PRC of [40,95])for(const concept of ['inside_zone','rpo','play_action','play_action_control']){
  const c=build(concept,shell,dir,side,seed);
  for(const slot of ['MLB','WLB'])c.player_profiles[c.defense.lineup[slot]].ratings.PRC=PRC;
  const label={concept,shell,dir,side,seed,PRC};
  try{
   const s=observe(c);appendFileSync(join(out,'attempts.jsonl'),JSON.stringify({...label,...s})+'\n');
   if(s.errors.length)failures.push({...label,errors:s.errors});
   const g=groups[concept+':'+PRC]??={n:0,fakes:0,throws:0,catches:0,sacks:0,interceptions:0,yards:0,defender_mesh_plays:0,lb_mesh_plays:0,defenders_fooled:0,mistaken_pursuits:0,recovered:0,censored:0,recovery_sum:0,classes:{},release_sum:0,release_n:0,targets:{},sack_events:0};
   g.n++;g.fakes+=Number(!!s.fake);g.throws+=Number(s.release?.type==='throw');g.catches+=s.catches;g.sacks+=s.sacks;g.sack_events+=s.sack_events;g.interceptions+=s.interceptions;
   if(s.release?.type==='throw'){const slot=Object.keys(c.offense.lineup).find(k=>c.offense.lineup[k]===s.release.target_id);g.targets[slot]=(g.targets[slot]??0)+1;}g.yards+=s.result?.yards_gained??0;
   let mesh=false,lb=false;
   for(const p of Object.values(s.per_actor)){
    for(const [k,v] of Object.entries(p.classes))g.classes[k]=(g.classes[k]??0)+v;
    if(p.team!=='defense')continue;
    const m=(p.classes.defender_mesh_confusion??0)>0;mesh||=m;lb||=m&&['MLB','WLB'].includes(p.slot);g.defenders_fooled+=Number(m);g.mistaken_pursuits+=p.mistaken_pursuits;
    for(const e of p.episodes){if(e.right_censored)g.censored++;else{g.recovered++;g.recovery_sum+=e.recovery_latency_s;}}
   }
   g.defender_mesh_plays+=Number(mesh);g.lb_mesh_plays+=Number(lb);
   if(s.nearest_defender_at_release_yards!=null){g.release_sum+=s.nearest_defender_at_release_yards;g.release_n++}
  }catch(e){failures.push({...label,error:String(e.stack??e)})}
 }
 for(const g of Object.values(groups)){g.mean_yards=g.yards/g.n;g.mean_recovery_s=g.recovered?g.recovery_sum/g.recovered:null;g.mean_release_separation_yards=g.release_n?g.release_sum/g.release_n:null;}
 const report={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),count,expected:128*count,groups,failures,causal_certified:false,full_game_valid:false};
 writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2));console.log('DECEPTION '+JSON.stringify(report));
 assert.equal(Object.values(groups).reduce((a,g)=>a+g.n,0),128*count);assert.deepEqual(failures,[]);
 assert.ok(groups['play_action:40'].fakes+groups['play_action:95'].fakes>0,'no fake witness');
 assert.ok(groups['play_action:40'].throws+groups['play_action:95'].throws>0,'no release witness');
}
