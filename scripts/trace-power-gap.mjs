// Run in a fresh Node 24 process per arm. Diagnostic overrides stay in memory.
// node scripts/trace-power-gap.mjs baseline|mask|edge|line|free 13000 8 [left|right] [power_o|inside_zone]
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const [arm='baseline',start='13001',count='1',forceSide='alternating',concept='power_o']=process.argv.slice(2);
assert.ok(['baseline','mask','edge','line','free'].includes(arm));
assert.ok(['left','right','alternating'].includes(forceSide));
assert.ok(['power_o','inside_zone'].includes(concept));
assert.ok(Number.isSafeInteger(+start)&&Number.isSafeInteger(+count)&&+count>0);
let patched=false;
const gate={edge:"player.id==='chi-ledge'",line:"player.info.group==='DL'",free:"player.info.group==='DL'&&!player.engaged"}[arm];
if(gate)registerHooks({load(url,context,next){
 const file=next(url,context);
 if(!url.endsWith('/engine/autonomous/scrimmage-mechanics.js'))return file;
 const code=Buffer.from(file.source).toString(),needle="player.info.group==='LB'?player.p.x:x,y},front:";
 assert.equal(code.split(needle).length,2,'probe requires the observed-fit candidate');
 patched=true;
 return {...file,source:code.replace(needle,`player.info.group==='LB'?player.p.x:(${gate})?direction*Math.min(direction*player.p.x,direction*x):x,y},front:`)};
}});
const {simulateSplitScrimmage,simulateLocalPossessionScrimmage}=await import('../engine/autonomous/simulator.js');
if(gate)assert.ok(patched);
const {World}=await import('../engine/world.js');
const {RoleMemory}=await import('../engine/autonomous/perception.js');
const {buildSampleCall}=await import('../test/autonomous-fixtures.mjs');
const {examplePowerAssignments,exampleRunAssignments}=await import('../engine/autonomous/example-assignments.js');
const {personnelPosition}=await import('../engine/autonomous/formation-alignment.js');
const read=RoleMemory.prototype.read;
for(const [mode,run] of [['unified',simulateLocalPossessionScrimmage],['split',simulateSplitScrimmage]])for(let i=+start;i<+start+Number(count);i++){
 const side=forceSide==='alternating'?(i%2?'left':'right'):forceSide,edge=side==='left'?'chi-ledge':'chi-redge',pull=side==='left'?'ne-rg':'ne-lg';
 const c=buildSampleCall({family:'run',concept,direction:side,snap_type:'under_center',coverage:'cover_3'});
 c.play_id='run-panel';c.seed=String(i);c.situation.legal_placement_version='exact-legal-placement-v1';c.research_playbook_version='playbook-lab-v1';c.player_evaluation_mode='shared_snapshot';c.assignments=(concept==='power_o'?examplePowerAssignments:exampleRunAssignments)(side);c.output_mode='result_only';
 for(const [slot,id] of Object.entries(c.offense.lineup))c.player_profiles[id].personnel_position=personnelPosition(c.offense.formation,slot);
 let masked=0,trace=[];
 RoleMemory.prototype.read=function(p,q,ch,...args){const e=read.call(this,p,q,ch,...args);if(arm==='mask'&&ch==='defensive-gap-boundary'&&q?.id===pull&&e){masked++;return null;}return e};
 World.prototype.auditDecision=function(kind,e){if(this.t>2.2||e.player_id!==edge||!['assigned_gap_fit','front_fit','local_front_fit','local_contact_shed','local_pursuit_action'].includes(kind))return;
 const find=id=>this.players.find(p=>p.id===id),xy=p=>p&&[p.x/.9144-45,p.y/.9144-26.67].map(v=>+v.toFixed(2));
 const d=find(edge);trace.push([+this.t.toFixed(3),kind,xy(d.p),xy(find('ne-rb').p),xy(e.target_m),e.fit?.boundary_ids,d.engaged?.id,e.pursue,[d.v.x,d.v.y]]);};
 const r=run(c);console.log(JSON.stringify({arm,concept,mode,i,side,masked,status:r.status,yards:r.result?.yards_gained,first:r.events.find(e=>e.type==='tackle_contact'),blocks:r.events.filter(e=>e.type==='block_engage'&&e.t<2.3),trace}));
}
