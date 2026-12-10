import assert from 'node:assert/strict';
import { World, Player } from '../engine/world.js';
import { DT } from '../engine/constants.js';
const PENETRATION_LIMIT_M=.05;
const penetration=(a,b)=>Math.max(0,a.r+b.r-Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y));
function actor(id,team,x,y=0) {
  const p=new Player({id,ratings:{},physics:{mass:130,radius:.34,vmax:8,f0:900,drive:900,alat:5,reach:.7}},team,id);
  p.p={x,y};return p;
}
{
  const w=new World(()=>.5),a=w.add(actor('a','O',0)),b=w.add(actor('b','D',.1));
  let touches=0;w.onTouch=()=>touches++;
  w.engage(a,b);assert.equal(a.engaged,b);w.collide();
  assert.ok(penetration(a,b)<1e-8);assert.equal(touches,0,'no new gameplay contact from existing grip');
  for(let k=0;k<240;k++) {w.step(DT,p=>{p.dv={x:p===a?4:-4,y:0};});assert.ok(penetration(a,b)<=PENETRATION_LIMIT_M);}
  w.disengage(w.engagements[0],b);assert.equal(a.engaged,null);
  for(let k=0;k<60;k++){w.step(DT,p=>{p.dv={x:p===a?4:-4,y:0};});assert.ok(penetration(a,b)<=PENETRATION_LIMIT_M);}
}
{
  const w=new World(()=>.5),a=w.add(actor('a','O',0)),b=w.add(actor('b','D',0));w.collide();
  assert.ok(penetration(a,b)<1e-8,'coincident standing bodies separate');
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
