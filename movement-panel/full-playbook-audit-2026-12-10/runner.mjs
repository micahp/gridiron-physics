import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {exampleAssignments,exampleRunAssignments,examplePowerAssignments,exampleJetAssignments,examplePitchAssignments,withRunCoverage} from '../../engine/autonomous/example-assignments.js';
import {buildSampleCall} from '../../test/autonomous-fixtures.mjs';
import {personnelPosition} from '../../engine/autonomous/formation-alignment.js';
import {simulateAutonomousPlay as archived} from '../../engine/autonomous/simulator.js';
import {simulateAutonomousPlay as baseline} from '/root/gridiron-physics/engine/autonomous/simulator.js';
import {simulateAutonomousPlay as collision} from '/tmp/gridiron-panel-integration/engine/autonomous/simulator.js';
const output=process.argv[2]; fs.mkdirSync(output+'/replays',{recursive:true});
const fixture=JSON.parse(fs.readFileSync(new URL('../../test/fixtures/playbook-lab-v1.json',import.meta.url)));
const plays=[...fixture.plays,{id:'play_action',family:'pass'}];
const engines=[{id:'baseline',revision:'a535995d141dbe6334543b505d402971be24f491',execute:baseline},{id:'collision',revision:'2367b105cd352cf58dbc59ed29924a185291c937',execute:collision},{id:'archive',revision:'80f0f54551ff4ad3bd57c27bcdf0af038b868049',execute:archived}];
const builders={inside_zone:exampleRunAssignments,power_o:examplePowerAssignments,jet_sweep:exampleJetAssignments,pitch:examplePitchAssignments};
const manifest={plays:plays.map(({id,family})=>({id,family})),seeds:Array.from({length:10},(_,i)=>6000+i),engines:engines.map(({id,revision})=>({id,revision})),configuration:'11 personnel, man coverage, right side, direction +1, yardline 45, same authored profiles and assignments',rows:[]};
fs.writeFileSync(output+'/inventory.json',JSON.stringify(manifest,null,2));
for(const play of plays)for(const seed of manifest.seeds){
 const pass=play.family==='pass';let call;
 try {call=buildSampleCall({family:play.family,concept:pass?'assigned':play.id,direction:'right',snap_type:pass?'shotgun':'under_center',coverage:'cover_1'}); call.seed=String(seed);call.play_id=`${play.id}:${seed}`;Object.assign(call.situation,{legal_placement_version:'exact-legal-placement-v1',offense_direction:1,yardline_100:45,ball_lateral_yards:160/6});call.offense.formation='singleback_11';call.output_mode='full';for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);call.assignments=pass?exampleAssignments(play.id==='flat_first'?'slant_flat':play.id,'man','right'):withRunCoverage(builders[play.id]('right'),'man','right');if(play.id==='flat_first')call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];}
 catch(e){for(const eng of engines)manifest.rows.push({play:play.id,seed,engine:eng.id,status:'execution failure',error:'fixture: '+e.message});continue}
 for(const eng of engines){const row={play:play.id,family:play.family,seed,engine:eng.id,revision:eng.revision};let input=structuredClone(call); if(eng.id==='archive'){input.research_playbook_version='playbook-lab-v1';input.player_evaluation_mode='shared_snapshot';if(pass)input.behavior_mode='retro'}
 try{let native;const result=eng.execute(input,{inspect:r=>native=r.trajectories}); if(result.status!=='complete')throw new Error('engine status '+result.status+' '+JSON.stringify(result.failure)); const t=result.trajectory;if(!t?.frames?.length||t.roster.length!==22)throw new Error('missing full trajectory');const file=`replays/${eng.id}-${play.id}-${seed}.json`;fs.writeFileSync(output+'/'+file,JSON.stringify({input,result,native_player_trajectories:native??null},(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v));row.path=file;row.sha256=createHash('sha256').update(fs.readFileSync(output+'/'+file)).digest('hex');row.status='requires visual inspection';row.frames=t.frames.length;row.warnings=result.diagnostics?.physical_warnings??null;row.reconciliation=result.diagnostics?.reconciliation??null;row.outcome=result.result;}
 catch(e){row.status=/unsupported|not supported|unknown|requires admitted|invalid.*concept/i.test(e.message)?'unsupported':'execution failure';row.error=e.stack??String(e);fs.writeFileSync(`${output}/replays/${eng.id}-${play.id}-${seed}.error.json`,JSON.stringify({input,error:row.error},null,2));}
 manifest.rows.push(row);fs.writeFileSync(output+'/coverage.json',JSON.stringify(manifest,null,2));}
 console.log(play.id,seed,manifest.rows.slice(-3).map(x=>x.status).join(' | '));
}
