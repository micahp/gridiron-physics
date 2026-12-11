// Frozen-control parity probe (2026-12-11), read-only. Runs the representative
// call inside_zone:man:1:left:10000 against any engine tree. Recorded at cedea53:
// call 1ae4e89e598566a1, replay 0e75de539794a56b, +34.874 yd.
// Usage: node frozen-parity-probe.mjs TREE_ROOT [frozen|default|server]
// frozen = simulateFrozenUnifiedScrimmage (or simulateAutonomousPlay on trees without it).
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const [root,mode='default']=process.argv.slice(2);
const imp=f=>import(pathToFileURL(root+'/'+f).href);
const {buildSampleCall}=await imp('test/autonomous-fixtures.mjs');
const {personnelPosition}=await imp('engine/autonomous/formation-alignment.js');
const {exampleRunAssignments,withRunCoverage}=await imp('engine/autonomous/example-assignments.js');
const sim=await imp('engine/autonomous/simulator.js');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const call=buildSampleCall({family:'run',concept:'inside_zone',direction:'left',snap_type:'under_center',coverage:'cover_1'});
call.play_id='inside_zone:man:1:left:10000';call.seed='10000';
call.situation={...call.situation,legal_placement_version:'exact-legal-placement-v1',offense_direction:1,yardline_100:45};
call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';call.output_mode='result_only';
call.assignments=withRunCoverage(exampleRunAssignments('left'),'man','left');
for(const [slot,player] of Object.entries(call.offense.lineup))call.player_profiles[player].personnel_position=personnelPosition(call.offense.formation,slot);
const call_sha=hash(call);
let r;
if(mode==='server'){
  const p=spawnSync(process.execPath,['engine/autonomous/slc-server.js'],{cwd:root,input:JSON.stringify({id:1,op:'lab_play',call})+'\n',encoding:'utf8'});
  r=JSON.parse(p.stdout.trim().split('\n')[0]).value;
}else r=mode==='frozen'?(sim.simulateFrozenUnifiedScrimmage??sim.simulateAutonomousPlay)(structuredClone(call)):sim.simulateAutonomousPlay(structuredClone(call));
console.log(JSON.stringify({root:root.split('/').pop(),mode,call_sha:call_sha.slice(0,16),kernel:r.diagnostics?.scrimmage_kernel,yards:r.result?.yards_gained,
  replay:hash({result:r.result,events:r.events,status:r.status,failure:r.failure}).slice(0,16)}));
