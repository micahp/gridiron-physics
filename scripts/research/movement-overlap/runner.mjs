// Same pass plays, seeds and calls on two engines, with full trajectories for
// movement_audit.py. Report: docs/research/MOVEMENT-OVERLAP-COMPARE-2026-12-10.md
// Usage: node runner.mjs OUT_DIR BASELINE_ROOT HEAD_ROOT
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [,, outArg, baseRoot, headRoot] = process.argv;
const load = (root, file) => import(pathToFileURL(resolve(root, file)).href);
const rev = (root) => execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const {exampleAssignments,exampleRunAssignments,examplePowerAssignments,exampleJetAssignments,examplePitchAssignments,withRunCoverage} = await load(headRoot, 'engine/autonomous/example-assignments.js');
const {buildSampleCall} = await load(headRoot, 'test/autonomous-fixtures.mjs');
const {personnelPosition} = await load(headRoot, 'engine/autonomous/formation-alignment.js');
const {simulateAutonomousPlay: baseline} = await load(baseRoot, 'engine/autonomous/simulator.js');
const {simulateAutonomousPlay: head} = await load(headRoot, 'engine/autonomous/simulator.js');
const output=resolve(outArg); fs.mkdirSync(output+'/replays',{recursive:true});
const fixture=JSON.parse(fs.readFileSync(resolve(headRoot,'test/fixtures/playbook-lab-v1.json')));
const plays=fixture.plays.filter(p=>['slant_flat','flat_first','curls','four_verticals','flood','dagger'].includes(p.id));
const engines=[{id:'baseline',revision:rev(baseRoot),execute:baseline},{id:'head',revision:rev(headRoot),execute:head}];
const builders={inside_zone:exampleRunAssignments,power_o:examplePowerAssignments,jet_sweep:exampleJetAssignments,pitch:examplePitchAssignments};
const manifest={plays:plays.map(({id,family})=>({id,family})),seeds:Array.from({length:50},(_,i)=>6000+i),engines:engines.map(({id,revision})=>({id,revision})),configuration:'11 personnel, man coverage, right side, direction +1, yardline 45, same authored profiles and assignments',rows:[]};
fs.writeFileSync(output+'/inventory.json',JSON.stringify(manifest,null,2));
for(const play of plays)for(const seed of manifest.seeds){
 const pass=play.family==='pass';let call;
 try {call=buildSampleCall({family:play.family,concept:pass?'assigned':play.id,direction:'right',snap_type:pass?'shotgun':'under_center',coverage:'cover_1'}); call.seed=String(seed);call.play_id=`${play.id}:${seed}`;Object.assign(call.situation,{legal_placement_version:'exact-legal-placement-v1',offense_direction:1,yardline_100:45,ball_lateral_yards:160/6});call.offense.formation='singleback_11';call.output_mode='full';for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);call.assignments=pass?exampleAssignments(play.id==='flat_first'?'slant_flat':play.id,'man','right'):withRunCoverage(builders[play.id]('right'),'man','right');if(play.id==='flat_first')call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];}
 catch(e){for(const eng of engines)manifest.rows.push({play:play.id,seed,engine:eng.id,status:'execution failure',error:'fixture: '+e.message});continue}
 for(const eng of engines){const row={play:play.id,family:play.family,seed,engine:eng.id,revision:eng.revision};let input=structuredClone(call); if(eng.id==='archive'||eng.id==='head'){input.research_playbook_version='playbook-lab-v1';input.player_evaluation_mode='shared_snapshot';if(pass)input.behavior_mode='retro'}
 try{let native;const result=eng.execute(input,{inspect:r=>native=r.trajectories}); if(result.status!=='complete')throw new Error('engine status '+result.status+' '+JSON.stringify(result.failure)); const t=result.trajectory;if(!t?.frames?.length||t.roster.length!==22)throw new Error('missing full trajectory');const file=`replays/${eng.id}-${play.id}-${seed}.json`;fs.writeFileSync(output+'/'+file,JSON.stringify({input,result,native_player_trajectories:native??null},(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v));row.path=file;row.sha256=createHash('sha256').update(fs.readFileSync(output+'/'+file)).digest('hex');row.status='requires visual inspection';row.frames=t.frames.length;row.warnings=result.diagnostics?.physical_warnings??null;row.reconciliation=result.diagnostics?.reconciliation??null;row.outcome=result.result;}
 catch(e){row.status=/unsupported|not supported|unknown|requires admitted|invalid.*concept/i.test(e.message)?'unsupported':'execution failure';row.error=e.stack??String(e);fs.writeFileSync(`${output}/replays/${eng.id}-${play.id}-${seed}.error.json`,JSON.stringify({input,error:row.error},null,2));}
 manifest.rows.push(row);fs.writeFileSync(output+'/coverage.json',JSON.stringify(manifest,null,2));}
 console.log(play.id,seed,manifest.rows.slice(-3).map(x=>x.status).join(' | '));
}
