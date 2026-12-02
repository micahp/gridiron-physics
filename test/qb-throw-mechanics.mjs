import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import {findThrowLaunch,powerLimit} from '../engine/autonomous/qb-throw-envelope.js';
const probe=(o={})=>({mechanic:'planted',trajectory:'bullet',distanceYd:15,thp:95,arm:'control',...o});
const run=p=>runActionLab('prepared_throw',{throwProbe:p,hz:120,dir:1,side:1,seed:10000});
test('prior power witnesses and monotonicity',()=>{
 assert.equal(powerLimit(30),17.5);assert.ok(Math.abs(powerLimit(95)-23.73)<1e-9);
 assert.ok(powerLimit(30)<powerLimit(95));
});
test('planted control and candidate share exact execution',()=>{
 const a=run(probe()),b=run(probe({arm:'candidate'}));
 assert.deepEqual(a.errors,[]);assert.deepEqual(b.errors,[]);
 assert.ok(a.probeResult.feasible);assert.deepEqual(a.frames,b.frames);
 assert.deepEqual(a,run(probe()));
 const release=a.events.find(e=>e.type==='qb_action_release');
 assert.ok(release);assert.equal(a.frames.at(-1).ball.holder,null);
 assert.ok(a.metrics.flight_error_m<=.6);
});
test('moving and retreating probes use actual World root velocity',()=>{
 for(const mechanic of ['on_run','back_foot']){
  const a=run(probe({mechanic,trajectory:'touch',distanceYd:15}));
  assert.deepEqual(a.errors,[]);assert.ok(a.probeResult);
  if(mechanic==='on_run')assert.ok(Math.abs(a.probeResult.body_velocity_mps.y)>1);
  else assert.ok(a.probeResult.body_velocity_mps.x<-1);
 }
});
test('impossible long bullet does not release or lose possession',()=>{
 const a=run(probe({thp:30,distanceYd:45}));
 assert.deepEqual(a.errors,[]);assert.equal(a.probeResult.feasible,false);
 assert.equal(a.events.some(e=>e.type==='qb_action_release'),false);
 assert.equal(a.frames.at(-1).ball.state,'held');
 assert.ok(a.frames.at(-1).ball.holder);
});
test('same launch inputs and stricter cap cannot make an impossible throw feasible',()=>{
 const from={x:0,y:0,z:1.55},aim={x:13.716,y:0,z:1.5},v={x:0,y:2};
 for(const trajectory of ['bullet','touch','lob']){
  const a=findThrowLaunch(from,aim,v,probe({mechanic:'on_run',trajectory}),120);
  const b=findThrowLaunch(from,aim,v,probe({mechanic:'on_run',trajectory,arm:'candidate'}),120);
  assert.ok(b.cap_mps<a.cap_mps);assert.ok(!b.feasible||a.feasible);
  for(const r of [a,b])if(r.feasible){assert.ok(r.relative_mps<=r.cap_mps+1e-9);assert.ok(r.solver_error_m<=.6);}
 }
});

test('three throw families have distinct actual flights at the same start and target',()=>{
 const traces=['bullet','touch','lob'].map(trajectory=>run(probe({trajectory})));
 const bands=[[-10,15],[15,32],[32,65]];
 for(let i=0;i<traces.length;i++){
  const a=traces[i],r=a.probeResult;
  assert.deepEqual(a.errors,[]);assert.ok(r.feasible,'15yd THP95 '+a.throwProbe.trajectory);
  assert.ok(r.angle_deg>=bands[i][0]&&r.angle_deg<bands[i][1]);
  assert.equal(a.frames[0].players.find(p=>p.slot==='QB').pose,1);
  const release=a.events.find(e=>e.type==='qb_action_release');
  assert.ok(release);
  const air=a.frames.filter(f=>f.ball.state==='air');
  assert.ok(air.length>1);
  assert.ok(Math.hypot(air[0].ball.x-release.from.x,air[0].ball.y-release.from.y,air[0].ball.z-release.from.z)<1e-6);
  assert.ok(Math.abs(Math.max(...air.map(f=>f.ball.z))-r.apex_m)<.1);
  assert.deepEqual(r.aim,traces[0].probeResult.aim);
 }
 for(let i=1;i<traces.length;i++){
  assert.ok(traces[i].probeResult.flight_s>traces[i-1].probeResult.flight_s);
  assert.ok(traces[i].probeResult.apex_m>traces[i-1].probeResult.apex_m+.2);
 }
});
