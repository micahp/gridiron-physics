import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {buildSampleCall,profileFor} from '../test/autonomous-fixtures.mjs';
import {exampleAssignments,exampleRunAssignments,examplePowerAssignments,
  exampleJetAssignments,examplePitchAssignments,withRunCoverage,withCombinationBlocking} from '../engine/autonomous/example-assignments.js';
import fs from 'node:fs';
import {build as researchCall} from '../engine/autonomous/research-call.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
const runBuilders={inside_zone:exampleRunAssignments,power_o:examplePowerAssignments,jet_sweep:exampleJetAssignments,pitch:examplePitchAssignments},combination=false;
function build(play,pkg,coverage,dir,side,seed){
  const pass=play.family==='pass';
  const call=buildSampleCall({family:play.family,concept:pass?'assigned':play.id,
    direction:side,snap_type:pass?'shotgun':'under_center',coverage:coverage.startsWith('man')?'cover_1':'cover_3'});
  call.seed=String(seed);
  call.play_id=[play.id,pkg.id,coverage,dir,side,seed].join(':');
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.situation.offense_direction=dir;
  call.situation.yardline_100=dir===1?45:55;
  call.situation.ball_lateral_yards=160/6;
  call.offense.formation=pkg.formation;
  call.player_evaluation_mode='shared_snapshot';
  call.research_playbook_version='playbook-lab-v1';
  call.output_mode='full';
  if(pkg.id!=='11'){
    // WR3 is the explicit flex ALIGNMENT SLOT; a distinct TE2/FB player fills it.
    const old=call.offense.lineup.WR3;
    const id=pkg.id==='12'?'ne-te2':'ne-fb';
    call.offense.lineup.WR3=id;
    delete call.player_profiles[old];
    call.player_profiles[id]=profileFor(pkg.id==='12'?'TE':'RB','O');
    call.player_profiles[id].physics.mass=112;
    if(pass)for(const k of ['IBL','BCV','TRK','CIT'])delete call.player_profiles[id].ratings[k];
  }
  for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(pkg.formation,slot);
  if(pass){
    call.assignments=exampleAssignments(play.id==='flat_first'?'slant_flat':play.id,coverage,side);
    if(play.id==='flat_first')call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];
    call.behavior_mode='retro';
  }else{
    call.assignments=withRunCoverage(runBuilders[play.id](side),coverage,side);
    if(combination)call.assignments=withCombinationBlocking(call.assignments,side);
    if(pkg.id==='21'){
      call.assignments.offense.WR3={kind:'block',target_slot:'MLB'};
      if(play.id==='power_o')call.assignments.offense[side==='left'?'LT':'RT'].target_slot=side==='left'?'LDT':'RDT';
    }
  }
  return call;
}
const dir='movement-panel/',read=p=>JSON.parse(fs.readFileSync(p)),fixture=read('test/fixtures/playbook-lab-v1.json'),plays=[];
function execute(id,concept,family,call){
 let tracks;const path='archive/replays/'+id+'.json';
 try{const r=simulateAutonomousPlay(call,{inspect:x=>tracks=x.trajectories});r.native_player_trajectories=tracks??{};r.evaluation={input:call};fs.writeFileSync(dir+path,JSON.stringify(r,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v));plays.push({id,concept,family,seed:call.seed,path,status:r.status});}catch(e){fs.writeFileSync(dir+path,JSON.stringify({call,error:e.message}));plays.push({id,concept,family,seed:call.seed,path,error:e.message});}
}
for(const p of read(dir+'playbook-evaluation-manifest.json').plays)execute(p.id,p.concept,p.family,read(dir+p.path).evaluation.input);
for(const p of [...fixture.plays,{id:'play_action',family:'pass'}])for(const seed of p.family==='run'?Array.from({length:10},(_,i)=>6000+i):[7100]){
const c=p.id==='play_action'?researchCall(p.id,'man',1,'right',seed):build(p,fixture.packages[0],'man',1,'right',seed);c.output_mode='full';execute('lab-'+p.id+'-'+seed,p.id,p.family,c)}
fs.writeFileSync(dir+'archive-manifest.json',JSON.stringify({engine:'80f0f545',plays},null,2));console.log(plays.filter(p=>p.status!=='complete'))
