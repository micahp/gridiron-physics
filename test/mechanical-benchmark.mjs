import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {buildViewerCall} from '../web/autonomous-playbook.js';
import {simulateLocalPossessionScrimmage} from '../engine/autonomous/simulator.js';
import {simulateAutonomousSpecialTeams} from '../engine/autonomous/special-teams.js';
import {specialCall} from './autonomous-special-fixtures.mjs';
import {measure,collect,VERSION} from '../scripts/benchmark/mechanical.mjs';
import {compare} from '../scripts/benchmark/mechanical-reference.mjs';
const native=concept=>simulateLocalPossessionScrimmage(buildViewerCall({concept,seed:'300001'}));
const pass=native('curls'),run=native('inside_zone'),fg=simulateAutonomousSpecialTeams(specialCall({kind:'field_goal'})),kick=simulateAutonomousSpecialTeams(specialCall({kind:'kickoff'}));
for(const r of [pass,run,fg,kick]){
 assert.equal(r.status,'complete');const m=measure(r);assert.equal(m.tracking,true);assert.equal(m.players.length,22);
 assert.equal(m.samples.filter(s=>s.name==='path_yards').length,22);
}
assert.ok(measure(pass).samples.some(s=>s.name==='assigned_rusher_distance_at_risk'));
assert.ok(measure(run).interactions.some(s=>s.type==='tackle_contact'&&Number.isFinite(s.carrier_x)));
assert.ok(measure(fg).samples.some(s=>s.name==='kick_foot_contact_time'));
const mir=structuredClone(run);mir.situation.offense_direction=-1;mir.situation.yardline_100=100-run.situation.yardline_100;
for(const e of mir.events)if(e.carrier_spot)e.carrier_spot.x=100-e.carrier_spot.x;
for(const f of mir.trajectory.frames)for(let i=0;i<mir.trajectory.roster.length;i++)f[i*6]=100-f[i*6];
const depths=r=>measure(r).samples.filter(s=>s.name==='final_forward_depth').map(s=>s.value);
assert.ok(depths(run).every((d,i)=>Math.abs(d-depths(mir)[i])<.00002));
const censored=structuredClone(run);censored.events=censored.events.filter(e=>e.type!=='block_release');assert.ok(measure(censored).interactions.some(x=>x.type==='block'&&x.censored===1));
const compact={...pass,trajectory:null};
const tmp=mkdtempSync(join(tmpdir(),'mechanical-'));
try{
 const p=join(tmp,'input.full.json.gz'),out=join(tmp,'out.sqlite');
 const serial=(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v;
 writeFileSync(p,gzipSync(JSON.stringify({record:{drives:[{plays:[{autonomous_execution:{result:compact,engine_result:pass}},{autonomous_execution:{result:run}},{autonomous_execution:{result:compact}},{}],points_scored_on_drive:{try:{execution:{result:fg}}}}],kickoffs:[{execution:{result:kick}}]}},serial)));
 const a=collect({inputs:[p],out,expect:6});assert.deepEqual([a.snaps,a.tracked,a.missing,a.events],[6,4,1,5]);
 const db=new DatabaseSync(out,{readOnly:true});
 const cohort={family:'pass',metric:'path_yards',unit:'yd',scope:'player',position:'QB',assignment:'quarterback',down:2,coverage:pass.call.coverage,front:pass.call.front,n:1,median:0,distance_min:4,distance_max:10};
 const c=compare(db,{version:VERSION,cohorts:[cohort]})[0];assert.equal(c.sim_n,1);assert.ok(c.sim_median>0);db.close();
 assert.equal(collect({inputs:[p],inventoryOnly:true}).tracked,4);
 const small=join(tmp,'small.sqlite');assert.throws(()=>collect({inputs:[p],out:small,maxOutputMb:.02}));assert.equal(existsSync(small),false);
 assert.throws(()=>collect({inputs:[p],inventoryOnly:true,expect:5}));
}finally{rmSync(tmp,{recursive:true,force:true});}
console.log('native pass/run/FG/kickoff; mirrored depth; censored block; compressed LP envelope, missing data, cohort and storage guard passed');
