import assert from 'node:assert/strict';
import {PLAYS,FRONTS,SHELLS,buildViewerCall,viewerSetupSupported,runViewerPlay} from '../web/autonomous-playbook.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('./fixtures/playbook-lab-v1.json',import.meta.url)));
for(const p of manifest.plays)assert.deepEqual(PLAYS.find(x=>x[0]===p.id)?.[2],p.packages);
const panel=PLAYS.map(([concept])=>({concept,seed:'10000'}));
panel.push({concept:'inside_zone',personnel:'12',shell:'zone',direction:-1,seed:'7'},{concept:'power_o',personnel:'21',shell:'man_blitz',seed:'7'});
for(const [front] of FRONTS.slice(1))panel.push({concept:'slant_flat',front,shell:'zone_blitz',seed:'7'});
const rows=[];
for(const options of panel){
 assert.ok(viewerSetupSupported(options),JSON.stringify(options));
 const {record,run,rosterInfo}=runViewerPlay(options);
 assert.equal(run.roster.length,22);assert.equal(rosterInfo.length,22);
 assert.equal(run.frames,record.trajectory.frames);assert.ok(run.frames.length>1);
 assert.equal(run.events,record.events);assert.ok(Object.values(run.trajectories).every(p=>p.length>0));
 assert.equal(record.diagnostics.outcome_inputs.length,0);
 assert.ok(record.diagnostics.scrimmage_kernel);
 if(record.status==='complete')assert.ok(record.diagnostics.reconciliation.ok,JSON.stringify({options,problems:record.diagnostics.reconciliation.problems}));
 else assert.ok(record.failure,'technical failures must be disclosed');
 rows.push({options,status:record.status,kernel:record.diagnostics.scrimmage_kernel,event:record.result?.event,failure:record.failure});
}
const options={concept:'inside_zone',seed:'7'};
const direct=simulateAutonomousPlay(buildViewerCall(options)),view=runViewerPlay(options).record;
assert.deepEqual(view,direct,'viewer inspection must not alter engine output');
assert.equal(viewerSetupSupported({concept:'jet_sweep',personnel:'12'}),false);
assert.equal(viewerSetupSupported({concept:'play_action',front:'base_43_over'}),false);
console.log('VIEWER_PLAYBOOK '+JSON.stringify(rows));
