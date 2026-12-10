import assert from 'node:assert/strict';
import {YD} from '../engine/constants.js';
import {perceivedPressure,pocketLandmark,escapeLandmark} from '../engine/autonomous/qb-pocket.js';
import {observe} from '../scripts/verify-play-action-deception.mjs';
import {build} from '../scripts/verify-local-possession.mjs';
const rel=(p,d)=>({x:p.x*d/YD,y:p.y*d/YD});
for(const dir of [1,-1]){
 const at=(f,l)=>({x:f*dir*YD,y:l*dir*YD}),position=at(-6,0),drop=at(-7.6,0);
 const defender={id:'rusher',position:at(-6,3),velocity:{x:0,y:-dir*4},confidence:.8,observedAt:1};
 const no=perceivedPressure(position,[]);
 assert.equal(no.level,'none');assert.equal(no.source,'no_delivered_threat');
 assert.deepEqual(pocketLandmark({position,drop,at,direction:dir,pressure:no}).target,drop);
 assert.equal(perceivedPressure(position,[{...defender,confidence:0}]).level,'none');
 const cue=perceivedPressure(position,[defender]);
 assert.equal(cue.level,'nearby');assert.equal(cue.source,'delivered_memory');
 const move=pocketLandmark({position,drop,at,direction:dir,pressure:cue});
 assert.ok(rel(move.target,dir).y<=0,'move away from observed positive lateral threat');
 const escape=escapeLandmark({position,at,direction:dir,side:1,pressure:cue});
 assert.ok(rel(escape,dir).y<0,'escape opposite the observed threat in both directions');
 const contact=perceivedPressure(position,[],true);assert.equal(contact.source,'own_contact');assert.equal(contact.level,'contact');assert.equal(contact.nearest,null);
}
let releases=0,fakes=0,early=0,moving=0,pressureReads=0;
for(const dir of [1,-1])for(const concept of ['slant_flat','play_action']){
 const c=build(concept,'zone',dir,'right',10000),r=observe(c);
 assert.deepEqual(r.errors,[]);
 for(const x of r.qb_pressure_cues){
  pressureReads++;
  assert.ok(['own_contact','delivered_memory','no_delivered_threat'].includes(x.source));
  for(const e of x.threats)assert.ok(e.observedAt<=x.t+1e-8&&e.confidence>.12);
 }
 for(const m of r.qb_pocket_moves)assert.ok(Number.isFinite(m.target_m.x)&&Number.isFinite(m.target_m.y));
 if(r.fake)fakes++;
 if(r.release?.type==='throw'){
  releases++;
  const x=r.qb_release_ready.findLast(a=>a.t<=r.release.t+1e-8);
  assert.ok(x.geometry.ready&&x.geometry.controlled&&x.geometry.behind_line&&x.geometry.forward&&x.geometry.facing);
  if(x.elapsed_s<.75+(c.assignments.offense.QB.decision_delay_seconds??0)-1e-8)early++;
  if(x.geometry.speed_mps>.1)moving++;
 }
 console.log('POCKET_CASE '+JSON.stringify({dir,concept,release:r.release?.t??null,fake:r.fake?.t??null,result:r.result,ready:r.qb_release_ready,pressure_cues:r.qb_pressure_cues.length,moves:r.qb_pocket_moves.map(m=>m.mode)}));
}
console.log('POCKET_SMOKE '+JSON.stringify({releases,fakes,early,moving,pressureReads}));
assert.ok(releases>0&&fakes===2&&early>0&&moving>0&&pressureReads>0,'live early moving release and local cognition witness');
