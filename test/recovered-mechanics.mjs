import assert from 'node:assert/strict';
import {buildViewerCall} from '../web/autonomous-playbook.js';
import {simulateSplitScrimmage,simulateLocalPossessionScrimmage} from '../engine/autonomous/simulator.js';
import {World} from '../engine/world.js';

let witnessedContact=0,witnessedDeepWait=0,witnessedPursuitDifference=0;
for(const sim of [simulateSplitScrimmage,simulateLocalPossessionScrimmage]){
 for(const direction of [1,-1]){
  const call=buildViewerCall({concept:'inside_zone',direction,seed:'300001'});
  const r=sim(call);
  assert.equal(r.status,'complete');
  for(const e of r.events.filter(e=>e.type==='tackle_contact')){
   assert.ok(Number.isFinite(e.carrier_spot?.x)&&Number.isFinite(e.carrier_spot?.y));
   witnessedContact++;
  }
 }
 const trace=(rating)=>{
  const call=buildViewerCall({concept:'inside_zone',seed:'5'});
  for(const id of Object.values(call.defense.lineup))call.player_profiles[id].ratings.PUR=rating;
  const rows=[],prior=World.prototype.auditDecision;
  World.prototype.auditDecision=function(type,data){
   if(type==='run_pursuit_geometry'&&data.phase==='open_field_intercept')rows.push({t:this.t,...data});
   prior?.call(this,type,data);
  };
  try{assert.equal(sim(call).status,'complete');return rows;}
  finally{if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
 };
 const low=trace(5),high=trace(95);
 if(low.length&&high.length) {
  assert.notDeepEqual(low,high);
  witnessedPursuitDifference++;
 }
}
for(const concept of ['curls','four_verticals','slant_flat']){
 const call=buildViewerCall({concept,seed:'300001'}),rows=[],prior=World.prototype.auditDecision;
 World.prototype.auditDecision=function(type,data){if(type==='qb_options')rows.push(data);prior?.call(this,type,data);};
 try{assert.equal(simulateLocalPossessionScrimmage(call).status,'complete');}
 finally{if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
 for(const row of rows)for(const c of row.candidates){
  if(c.route_window_forward_yards>=8&&c.observedForward<c.route_window_forward_yards){
   assert.equal(c.ready,false);witnessedDeepWait++;
  }
 }
}
assert.ok(witnessedContact>0);
assert.ok(witnessedDeepWait>0);
assert.equal(witnessedPursuitDifference,2);
console.log({witnessedContact,witnessedDeepWait,witnessedPursuitDifference});
