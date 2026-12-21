// Diagnostic only. Sample actual post-integration states before the executor's arm-reach scan.
// node scripts/trace-defender-orbit.mjs 15000 8 [pitch|power_o|inside_zone|slant_flat|four_verticals|rb_screen] [split|unified|both] [baseline|direct|untraced]
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const [start='15000',count='8',concept='pitch',mode='both',arm='baseline']=process.argv.slice(2);
assert.ok(['baseline','direct','untraced'].includes(arm));
assert.ok(['pitch','power_o','inside_zone','slant_flat','four_verticals','rb_screen'].includes(concept));
assert.ok(['split','unified','both'].includes(mode));
let patched=0;
// Expose body-estimate time separately from possession-event time. Diagnostic
// only: the latter can stay constant even as the carrier is being tracked.
registerHooks({load(url,context,next){
 const file=next(url,context);
 if(url.endsWith('/engine/autonomous/passing.js')){
  const code=Buffer.from(file.source).toString(),needle='observed_at_s:known.observedAt,target_m:target,desired_velocity_mps';
  assert.equal(code.split(needle).length,2);
  return {...file,source:code.replace(needle,'observed_at_s:known.observedAt,body_observed_at_s:e.observedAt,retained:known.retained??false,target_m:target,desired_velocity_mps')};
 }
 if(arm==='direct'&&url.endsWith('/engine/autonomous/perception.js')){
  const code=Buffer.from(file.source).toString(),needle='target:leadEstimate(estimate,seconds*lead),seconds:seconds*lead';
  assert.equal(code.split(needle).length,2);
  patched++;
  return {...file,source:code.replace(needle,'target:leadEstimate(estimate,0),seconds:0')};
 }
 return file;
}});
const {World}=await import('../engine/world.js');
const {buildSampleCall}=await import('../test/autonomous-fixtures.mjs');
const {exampleAssignments,examplePitchAssignments,examplePowerAssignments,exampleRunAssignments}=await import('../engine/autonomous/example-assignments.js');
const {personnelPosition}=await import('../engine/autonomous/formation-alignment.js');
const {simulateSplitScrimmage,simulateLocalPossessionScrimmage}=await import('../engine/autonomous/simulator.js');
if(arm==='direct')assert.equal(patched,1);
const step=World.prototype.step, isRun=['pitch','power_o','inside_zone'].includes(concept);
const runAssign={pitch:examplePitchAssignments,power_o:examplePowerAssignments,inside_zone:exampleRunAssignments};
for(const [executor,run] of [['split',simulateSplitScrimmage],['unified',simulateLocalPossessionScrimmage]]){
 if(mode!=='both'&&mode!==executor)continue;
 for(let i=0;i<Number(count);i++){
  const side=i%2?'left':'right',shell=i%4<2?'zone':'man';
  const c=buildSampleCall({family:isRun?'run':'pass',concept:isRun?concept:'assigned',direction:side,snap_type:isRun?'under_center':'shotgun',coverage:isRun||shell==='zone'?'cover_3':'cover_1'});
  c.play_id='orbit-panel';c.seed=String(Number(start)+i);c.situation.legal_placement_version='exact-legal-placement-v1';c.research_playbook_version='playbook-lab-v1';c.player_evaluation_mode='shared_snapshot';c.output_mode='result_only';
  c.assignments=isRun?runAssign[concept](side):exampleAssignments(concept,shell,side);
  for(const [slot,id] of Object.entries(c.offense.lineup))c.player_profiles[id].personnel_position=personnelPosition(c.offense.formation,slot);
  let samples=[];
  const originalAudit=World.prototype.auditDecision;
  if(arm!=='untraced')World.prototype.step=function(...args){
   const value=step.apply(this,args);const b=this.ball,h=b.holder;
   if(this.livePlayEnded||b.state!=='held'||!h?.hasBall||h.id===c.offense.lineup.QB||this.wraps.length)return value;
   for(const d of this.players){
    if(d.team===h.team||d.down)continue;
    const dx=d.p.x-h.p.x,dy=d.p.y-h.p.y,dist=Math.hypot(dx,dy),reach=d.r+h.r+.12;
    if(dist>3)continue;
    const row={t:this.t,d:d.id,h:h.id,dist,reach,theta:Math.atan2(dy,dx),engaged:d.engaged?.id??null,stumble:d.stumble,missUntil:d.ai.missUntil??0,assignment:d.ai.assignment,decision:d.ai.decision,dp:[d.p.x,d.p.y],hp:[h.p.x,h.p.y],v:[d.v.x,d.v.y],dv:[d.dv.x,d.dv.y],hv:[h.v.x,h.v.y]};
    samples.push(row);
   }return value;
  };
  const audit=[];
  if(arm!=='untraced')World.prototype.auditDecision=function(kind,e){if(['local_pursuit_action','possession_pursuit','run_pursuit_geometry','local_front_fit','front_fit','tackle_draw','run_tackle_draw','local_carrier_retained','run_reacquire_direction'].includes(kind))audit.push({t:this.t,kind,...e})};
  try{const r=run(c);console.log(JSON.stringify({executor,concept,seed:c.seed,side,status:r.status,yards:r.result?.yards_gained,carrier:r.result?.carrier_id,event:r.result?.event,contacts:r.events.filter(e=>['tackle_contact','tackle_attempt','broken_tackle','tackle','handoff','pitch','catch','possession','fumble','block_engage','block_release'].includes(e.type)),samples,audit}));}
  catch(e){console.error(concept,executor,c.seed,e.stack);process.exitCode=1;}
  finally{World.prototype.step=step;if(originalAudit)World.prototype.auditDecision=originalAudit;else delete World.prototype.auditDecision;}
 }
}
