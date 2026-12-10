// Geometry assertions on actual Film Room meshes and Renderer.draw, with no GPU.
// The only stub is jersey texture canvas drawing; Three.js transforms are real.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../web/vendor/three.module.js';
import { Renderer } from '../web/render.js';
import { simulateGame } from '../engine/game.js';
import { YD } from '../engine/constants.js';
globalThis.document ??= {createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext(){return {fillRect(){},strokeText(){},fillText(){}};}};}};
const game=JSON.parse(readFileSync(new URL('../web/data/game.json',import.meta.url)));
const records=simulateGame(game);
const r=Object.create(Renderer.prototype);
Object.assign(r,{game,scene:new THREE.Scene(),players:new Map(),paths:new THREE.Group(),ball:new THREE.Group(),ballMesh:new THREE.Group(),trailPos:new Float32Array(360),trailN:0,trailGeo:new THREE.BufferGeometry()});
r.trailGeo.setAttribute('position',new THREE.BufferAttribute(r.trailPos,3));r.kits=r.makeKits();
const failures=[];
const check=(id,pass,evidence)=>{console.log('VISUAL_PHYSICS_DEFECT '+JSON.stringify({id,pass,evidence}));if(!pass)failures.push(id);};
// Five centimeters is a deliberately generous diagnostic tolerance for primitive
// standing feet/core boxes; it is not anatomical fidelity or an IK target.
const margin=.05;
const vertexMinY=mesh=>{const p=mesh.geometry.getAttribute('position'),v=new THREE.Vector3();let y=Infinity;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);y=Math.min(y,v.y*YD);}return y;};
function box(mesh){
 const e=mesh.matrixWorld.elements,p=mesh.geometry.parameters;
 const axes=[new THREE.Vector3(e[0],e[1],e[2]),new THREE.Vector3(e[4],e[5],e[6]),new THREE.Vector3(e[8],e[9],e[10])];
 const half=[p.width,p.height,p.depth].map((d,i)=>d*axes[i].length()/2);
 axes.forEach(a=>a.normalize());
 return {center:new THREE.Vector3(e[12],e[13],e[14]),axes,half};
}
function overlap(a,b){
 const delta=b.center.clone().sub(a.center),axes=[...a.axes,...b.axes];
 for(const x of a.axes)for(const y of b.axes){const c=x.clone().cross(y);if(c.lengthSq()>1e-12)axes.push(c.normalize());}
 let depth=Infinity;
 for(const axis of axes){
  const radius=o=>o.axes.reduce((v,u,i)=>v+Math.abs(axis.dot(u))*o.half[i],0);
  const d=radius(a)+radius(b)-Math.abs(delta.dot(axis));
  if(d<=0)return 0;depth=Math.min(depth,d);
 }
 return depth*YD;
}
const line=/^(LT|LG|C|RG|RT|LEDGE|LDT|RDT|REDGE)$/;
let float=[],below=[],core=[],samples=0,stanceSamples=0,corePairs=0;
for(const id of ['4018729951469','4018729954551']){
 const i=game.plays.findIndex(p=>p.id===id),rec=records[i];assert.ok(rec,'witness replay '+id);
 r.setRoster(rec.roster);
 for(let k=0;k<rec.frames.length;k++){
  const t=rec.t0+k/rec.hz,f=rec.frames[k];r.draw(rec,t,0);r.scene.updateMatrixWorld(true);samples++;
  const standing=[];
  for(let j=0;j<rec.roster.length;j++){
   const p=rec.roster[j],root=r.players.get(p.id),pose=f[j*6+4];if(pose===3)continue;
   const feet=root.userData.legs.map(l=>l.knee.children.find(m=>m.geometry?.type==='BoxGeometry'));
   assert.ok(feet.every(Boolean),'actual shoe mesh exists');
   if(line.test(p.slot)&&pose===0&&t<-.05){
    stanceSamples++;
    const heights=feet.map(vertexMinY);
    if(Math.min(...heights)>margin)float.push({id,t,player:p.id,slot:p.slot,heights});
    if(Math.min(...heights)<-margin)below.push({id,t,player:p.id,slot:p.slot,heights});
   }
   const chest=root.userData.torso.children.find(m=>m.geometry?.type==='BoxGeometry');
   assert.ok(chest,'actual torso box exists');
   standing.push({p,shape:box(chest)});
  }
  for(let a=0;a<standing.length;a++)for(let b=a+1;b<standing.length;b++){
   const x=standing[a],y=standing[b];
   if(!line.test(x.p.slot)&&!line.test(y.p.slot))continue;
   corePairs++;const depth=overlap(x.shape,y.shape);
   if(depth>margin)core.push({id,t,a:x.p.id,b:y.p.id,slots:[x.p.slot,y.p.slot],depth});
  }
 }
}
assert.ok(samples>100&&stanceSamples>0&&corePairs>0,'real geometry witnesses sampled');
check('set-lineman-ground-contact',float.length===0&&below.length===0,{stanceSamples,floatCount:float.length,belowCount:below.length,worstFloat:float.sort((a,b)=>Math.min(...b.heights)-Math.min(...a.heights)).slice(0,5),worstBelow:below.sort((a,b)=>Math.min(...a.heights)-Math.min(...b.heights)).slice(0,5)});
check('standing-core-mesh-penetration',core.length===0,{samples,corePairs,count:core.length,worst:core.sort((a,b)=>b.depth-a.depth).slice(0,10)});
assert.deepEqual(failures,[],'real rendered geometry must satisfy primitive contact invariants');
