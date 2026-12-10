// Run the real historical entry point and the shared World contact solver.
// Default: all confirmed historical defects are hard gates. --focused is only a repair smoke test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { World, Player } from '../engine/world.js';
import { DT } from '../engine/constants.js';
import { simulatePlay } from '../engine/play.js';
import { nextBallY } from '../engine/game.js';
import { sampleReplayPose, applyReplayPose } from '../web/replay-pose.js';
const PENETRATION_LIMIT_M=.05;
const penetration=(a,b)=>Math.max(0,a.r+b.r-Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y));
function actor(id,team,x,y=0) {
  const p=new Player({id,ratings:{},physics:{mass:130,radius:.34,vmax:8,f0:900,drive:900,alat:5,reach:.7}},team,id);
  p.p={x,y};return p;
}
{
  const w=new World(()=>.5),a=w.add(actor('a','O',0)),b=w.add(actor('b','D',.1));
  let touches=0;w.onTouch=()=>touches++;
  assert.equal(w.engage(a,b),true);w.collide();
  assert.ok(penetration(a,b)<1e-8);assert.equal(touches,0,'no new gameplay contact from existing grip');
  for(let k=0;k<240;k++) {w.step(DT,p=>{p.dv={x:p===a?4:-4,y:0};});assert.ok(penetration(a,b)<=PENETRATION_LIMIT_M);}
  w.disengage(w.engagements[0],b);assert.equal(a.engaged,null);
  for(let k=0;k<60;k++){w.step(DT,p=>{p.dv={x:p===a?4:-4,y:0};});assert.ok(penetration(a,b)<=PENETRATION_LIMIT_M);}
}
{
  const w=new World(()=>.5),a=w.add(actor('a','O',0)),b=w.add(actor('b','D',0));w.collide();
  assert.ok(penetration(a,b)<1e-8,'coincident standing bodies separate');
}
{
  const w=new World(()=>.5),a=w.add(actor('a','O',-.6,-.3)),c=w.add(actor('c','O',-.6,.3)),b=w.add(actor('b','D',0));
  assert.equal(w.engage(a,b),true);assert.equal(w.engage(c,b,{combination:true}),true);
  for(let k=0;k<240;k++){w.step(DT,p=>{p.dv={x:p===b?-3:3,y:0};});for(const [x,y] of [[a,b],[c,b],[a,c]])assert.ok(penetration(x,y)<=PENETRATION_LIMIT_M,'double-team standing separation');}
}
// Dense standing contacts must not reopen an already solved pair.
{
  const w=new World(()=>.5), a=w.add(actor('crowd-a','O',-.1)),
    b=w.add(actor('crowd-b','D',0)), c=w.add(actor('crowd-c','O',.1));
  const before=a.p.x*a.m+b.p.x*b.m+c.p.x*c.m;
  w.collide();
  for(const [x,y] of [[a,b],[a,c],[b,c]])assert.ok(penetration(x,y)<=PENETRATION_LIMIT_M,'dense contact reopens a solved pair');
  assert.ok(Math.abs(a.p.x*a.m+b.p.x*b.m+c.p.x*c.m-before)<1e-8,'projection conserves center of mass');
}
const game=JSON.parse(readFileSync(new URL('../web/data/game.json',import.meta.url)));
let current,stats,previous=null,rows=[],target,targetSource;
const spots=[];
const step=World.prototype.step;
World.prototype.step=function(dt,brains,...rest){
  if(!stats.first)stats.first=this.players.map(p=>({...p.p}));
  step.call(this,dt,brains,...rest);stats.steps++;
  const P=this.players;
  for(let i=0;i<P.length;i++){
    const a=P[i];assert.ok(Number.isFinite(a.p.x)&&Number.isFinite(a.p.y),'finite body position');
    if(this.t<0&&current.kind!=='presnap'&&current.kindGroup!=='kick')stats.pre=Math.max(stats.pre,Math.hypot(a.p.x-stats.first[i].x,a.p.y-stats.first[i].y));
    if(a.down)continue;
    for(let j=i+1;j<P.length;j++){
      const b=P[j];if(b.down)continue;
      const depth=penetration(a,b),engaged=a.engaged===b||b.engaged===a;
      if(depth>stats.over){stats.over=depth;stats.worst={t:this.t,a:a.id,b:b.id,slots:[a.slot,b.slot],engaged};}
      if(engaged)stats.eng=Math.max(stats.eng,depth);
    }
  }
};
try{
  for(let i=0;i<game.plays.length;i++){
    current=game.plays[i];if(current.kind==='admin')continue;
    stats={i,id:current.id,kind:current.kind,pre:0,over:0,eng:0,steps:0,first:null};
    const r=simulatePlay(game,current,{ballY:nextBallY(previous,current)});if(!r)continue;
    previous=r;delete stats.first;
    stats.preEvents=r.events.filter(e=>e.t<0&&['hit','tackle','shed','handoff'].includes(e.type)).length;
    stats.end=r.end.reason;rows.push(stats);
    // Same historical ball-spot contract as validate.mjs (not an autonomous outcome quota).
    let expected=null;
    if(['run','scramble','complete','sack','kneel'].includes(current.kind)&&!current.td)expected=current.los+current.dir*(current.gain??0);
    if(current.kind==='int'||(['punt','kickoff'].includes(current.kind)&&current.returner&&!current.fairCatch&&!current.touchback))expected=current.end;
    if(current.kind==='punt'&&(current.fairCatch||current.oob))expected=current.land;
    if(expected!=null){const tolerance=/out_of_bounds/.test(r.end.reason)?1.5:1;const error=Math.abs(r.end.x-expected);spots.push({i,id:current.id,expected,actual:r.end.x,error,tolerance,pass:Number.isFinite(error)&&error<=tolerance});}
    if(current.id==='4018729951469'){target=r;targetSource=current;assert.equal(r.end.reason,'touchdown');assert.ok(stats.over<=PENETRATION_LIMIT_M);}
  }
}finally{World.prototype.step=step;}
assert.ok(target&&rows.length>100,'historical witness and whole-game coverage');
const pre=rows.filter(r=>r.pre>.01||r.preEvents),engaged=rows.filter(r=>r.eng>PENETRATION_LIMIT_M),standing=rows.filter(r=>r.over>PENETRATION_LIMIT_M);
console.log('FILM_ROOM_PHYSICS '+JSON.stringify({plays:rows.length,ticks:rows.reduce((n,r)=>n+r.steps,0),preFailures:pre,engagedFailures:engaged,standingFailures:standing}));
assert.deepEqual(pre,[],'set players cannot execute before snap');
assert.deepEqual(engaged,[],'engaged standing pairs stay solid');

const i=target.roster.findIndex(p=>p.slot==='RT');
assert.ok(i>=0);const t=target.t0;
const node=()=>({rotation:{x:0,z:0},position:{y:0}});
const root={userData:{legs:[{hip:node(),knee:node()},{hip:node(),knee:node()}],arms:[{sh:node(),el:node()},{sh:node(),el:node()}],torso:node(),body:node()}};
applyReplayPose(root,sampleReplayPose(target,i,t));assert.equal(root.userData.torso.rotation.z,-.75);
const at=.25;applyReplayPose(root,sampleReplayPose(target,i,at));const expected=structuredClone(root);
for(const time of [1.2,-.8,3,.01,at])applyReplayPose(root,sampleReplayPose(target,i,time));
assert.deepEqual(root,expected,'pose independent of seek order');
assert.notEqual(sampleReplayPose(target,i,at).lean,.75,'leaves set stance on live play');
// Independent assertions collected before the final failure, so fixing one does not hide the others.
const failures=[];
function check(id,pass,evidence){console.log('PHYSICS_DEFECT '+JSON.stringify({id,pass,evidence}));if(!pass)failures.push(id);}
check('standing-body-penetration',standing.length===0,{count:standing.length,worst:[...standing].sort((a,b)=>b.over-a.over).slice(0,5)});
const snap=target.events.find(e=>e.type==='snap');
const firstPossession=target.frames.flatMap((f,k)=>target.roster.flatMap((p,j)=>f[j*6+5]>.5?[{id:p.id,t:target.t0+k/target.hz}]:[]))[0];
const handoffs=target.events.filter(e=>e.type==='handoff');
assert.match(targetSource.text,/Direct snap to R\.Harvey/i,'fixture provenance');
assert.equal(targetSource.carrier,'4568490','historical direct-snap recipient');
check('direct-snap-possession',snap?.to===targetSource.carrier&&firstPossession?.id===targetSource.carrier&&handoffs.length===0,{play:targetSource.id,expected:targetSource.carrier,snap,firstPossession,handoffs});
const matched=spots.filter(s=>s.pass).length;
assert.ok(spots.length>=100,'historical spot evaluation cohort present');
check('historical-ball-spot-accuracy',matched/spots.length>=.9,{matched,total:spots.length,minimum:.9,failures:spots.filter(s=>!s.pass).sort((a,b)=>b.error-a.error)});
console.log('PHYSICS_DEFECT_SUMMARY '+JSON.stringify({failures,focused:process.argv.includes('--focused')}));
if(!process.argv.includes('--focused'))assert.deepEqual(failures,[],'all known historical physics defects must be resolved');
else console.log('Focused repair smoke only; known-defect failures above are NOT a pass of the full gate.');
