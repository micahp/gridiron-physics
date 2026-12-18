// Renderer's actual root interpolation + rigid skinning. No GL context required.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {scrimmage,match} from '../web/saturday/football.js';
import {athlete} from '../web/saturday/athlete.js';
import * as motion from '../web/saturday/motion/playback.js';
import {Renderer} from '../web/render.js';
import * as T from '../web/vendor/three.module.js';

const ray=new T.Ray(),hit=new T.Vector3();
function edges(a,b){
  for(let k=0;k<3;k++){
    const start=a[k],end=a[(k+1)%3];
    ray.origin.copy(start);
    ray.direction.subVectors(end,start).normalize();
    if(ray.intersectTriangle(b[0],b[1],b[2],false,hit)&&
      hit.distanceToSquared(start)<start.distanceToSquared(end)-1e-12&&hit.distanceToSquared(start)>1e-12)return true;
  }
  return false;
}
function intersects(a,b){
  if(!a.box.intersectsBox(b.box))return false;
  for(const u of a.faces)if(u.box.intersectsBox(b.box)){
    for(const v of b.faces)if(u.box.intersectsBox(v.box)&&(edges(u,v)||edges(v,u)))return true;
  }
  return false;
}
function surface(root,legs=false){
  const {mesh,bones}=root.userData,g=mesh.geometry;
  const attr=g.attributes,groups={},verts=[];
  // Separate the connected primitives (including each face-cage bar).
  const index=g.index.array;
  const parent=Array.from({length:attr.position.count},(_,i)=>i);
  function find(i){return parent[i]===i?i:parent[i]=find(parent[i])}
  for(let j=0;j<index.length;j+=3){
    const i=find(index[j]);parent[find(index[j+1])]=i;parent[find(index[j+2])]=i;
  }
  const counts=new Map();
  for(let i=0;i<parent.length;i++)counts.set(find(i),(counts.get(find(i))||0)+1);
  const parts=new Map();
  for(let j=0;j<index.length;j+=3){
    const n=index[j],b=attr.skinIndex.getX(n),key=bones[b].name;
    if(legs?!/^(hip|kn|an)[LR]$/.test(key):!['head','chest','spine','neck','pelvis','shR','shL'].includes(key))continue;
    const count=counts.get(find(n));
    if(key.startsWith('sh')&&count===36)continue;
    // athlete.js uses 6-sided open rods (12 vertices), 5 x 10
    // shoulder ovals, and a 4 x 9 uncovered arm below the sleeve.
    const name=legs?key:key==='head'?(count===12?'mask':'helmet'):
      (key==='chest'&&count===50)||key.startsWith('sh')?'pad':'torso';
    if(!parts.has(name))parts.set(name,{name,faces:[],box:new T.Box3()});
    const part=parts.get(name);
    const face=[];
    for(let h=0;h<3;h++){
      const i=index[j+h];
      if(!verts[i]){
        assert.equal(attr.skinWeight.getX(i),1);
        verts[i]=new T.Vector3();
        (groups[b]??=[]).push([verts[i],new T.Vector3().fromBufferAttribute(attr.position,i),part.box]);
      }
      face.push(verts[i]);
    }
    face.box=new T.Box3();part.faces.push(face);
  }
  const matrices=Object.entries(groups).map(([b,points])=>[bones[b],points,new T.Matrix4()]);
  return ()=>{
    root.updateMatrixWorld(true);
    for(const part of parts.values())part.box.makeEmpty();
    for(const [bone,points,m] of matrices){
      m.copy(bone.matrixWorld);
      for(const [v,local,box] of points)box.expandByPoint(v.copy(local).applyMatrix4(m));
    }
    for(const part of parts.values())for(const face of part.faces)face.box.setFromPoints(face);
    return [...parts.values()];
  };
}
const cases=process.argv.includes('--matrix');
const trace=process.argv.includes('--trace');
const digest=createHash('sha256');
const stats={calls:0,samples:0,pairs:0,negative:0,worst:0,hits:0,byPhase:{},types:{}};
let first,witness,worstPair;
let travel=0,feet=0,readyFeet=0,front=-Infinity;
const position=m=>new T.Vector3().setFromMatrixPosition(m);
const models=new Map();
function inspect(concept,shell,dir){
  const {info,play:p}=scrimmage({...match(),dir},[0,1],concept,shell,concept==='power_o'?'left':'right',21);
  const ready=p.frames[0].slice();
  while(p.step());
  const result=p.result();
  assert.deepEqual(p.frames[0],ready);
  const saved=p.frames.map(f=>f.slice());
  const rec={frames:p.frames,roster:p.roster,hz:30,t0:0,concept};
  const players=new Map();
  const actors=p.roster.map(({id},i)=>{
    const data=info.find(o=>o.id===id),key=JSON.stringify([id,data.jersey,data.physics.mass,data.physics.height]);
    if(!models.has(key)){
      const o=athlete(data,{helmet:id.startsWith('O')?'#ac3414':'#1646ae'});
      models.set(key,{o,read:surface(o),legs:id==='O.C'||id==='O.QB'?surface(o,true):null});
    }
    const model=models.get(key);
    players.set(id,model.o);
    return {...model,id,i,r:data.physics.radius/.9144};
  });
  const view={players,playerAnimator:motion.animateAthlete,ball:new T.Group(),ballMesh:new T.Group(),
    trailPos:new Float32Array(360),trailN:0,trailGeo:{setDrawRange(){},attributes:{position:{}}}};
  stats.calls++;
  function frame(k,idle=0,finish=0){
    rec.idle=idle;rec.finish=finish;
    const t=k/30;
    Renderer.prototype.draw.call(view,rec,t,1/30);
    const before=actors.map(({o})=>o.userData.bones.map(b=>position(b.matrix)));
    // Optional only so the exact test can run on the pre-fix checkout.
    motion.meet?.(view,rec);
    motion.settleExchange?.(view,rec);
    motion.heldProp(view,rec,t);
    for(const {o,id,i} of actors){
      const joints={};
      for(const [index,b] of o.userData.bones.entries()){
        const v=position(b.matrix);
        joints[b.name]=v;
        const shift=v.distanceTo(before[i][index]);
        if(b.name==='pelvis')travel=Math.max(travel,shift);
        // A falling player's feet are off the ground; contact may move his
        // whole body (motion/contact.js). Planted feet must stay put.
        if(b.name.startsWith('an')&&!['fallFwd','fallBack','dive'].includes(o.userData.action)){
          feet=Math.max(feet,shift);
          if(k===0)readyFeet=Math.max(readyFeet,shift);
        }
      }
      for(const side of ['R','L']){
        assert.ok(Math.abs(joints['hip'+side].distanceTo(joints['kn'+side])-.45)<1e-6);
        assert.ok(Math.abs(joints['kn'+side].distanceTo(joints['an'+side])-.43)<1e-6);
      }
      if(!k&&['stance3','snapStance'].includes(o.userData.action)){
        const sign=dir*(id.startsWith('O.')?1:-1);
        const x=o.localToWorld(joints.head.multiply(o.userData.mesh.scale)).x;
        front=Math.max(front,sign*(x-ready[132]));
      }
    }
    const phase=!k?(idle?'hold':'ready'):finish?'whistle':k<=15?'snap':'live';
    stats.samples++;
    const cached=[];
    for(const a of actors)for(const b of actors){
      if(a.i>=b.i)continue;
      const dist=a.o.position.distanceTo(b.o.position);
      if(dist>3.4)continue;
      const gap=dist-a.r-b.r;
      stats.pairs++;
      stats.worst=Math.min(stats.worst,gap);
      if(gap < -1e-5)stats.negative++;
      const parts=[];
      let left=cached[a.i]??=a.read(),right=cached[b.i]??=b.read();
      // Include thighs, shins and cleats in the entire snap, even while
      // the QB is turning away from the center.
      if(a.legs&&b.legs&&k<=15){
        left=left.concat(a.legs());
        right=right.concat(b.legs());
      }
      for(const u of left)for(const v of right)if(intersects(u,v))parts.push(u.name+'/'+v.name);
      const pair=a.id==='O.LG'&&b.id==='D.LDT';
      const describe=({o,id})=>[id,o.userData.action,o.position.x,o.position.z,-o.rotation.y];
      if(parts.length||pair||gap<0||trace){
        const record={concept,shell,dir,phase,k,idle,finish,a:describe(a),b:describe(b),dist,gap,parts};
        if(gap<0&&(!worstPair||gap<worstPair.gap))worstPair=record;
        if(pair&&k===3&&dir===1&&concept==='inside_zone'&&shell==='man')witness=record;
        if(trace||parts.length&&stats.hits<4)console.log(JSON.stringify(record));
        if(parts.length){
          first??=record;stats.hits++;
          stats.byPhase[phase]=(stats.byPhase[phase]||0)+1;
          for(const key of parts)stats.types[key]=(stats.types[key]||0)+1;
        }
      }
    }
  }
  for(const idle of [0,.3,.6,.9,1.2,1.5,1.8,2.1])frame(0,idle);
  const full=concept==='inside_zone'&&shell==='man'||concept==='slant_flat'&&shell==='zone';
  for(let k=1;k<Math.min(full?p.frames.length:16,p.frames.length);k++)frame(k);
  if(full)for(const d of [.1,.2,.3,.4,.5])frame(p.frames.length-1,0,d);
  assert.deepEqual(p.frames,saved,'presentation changed the recording');
  for(const f of p.frames)digest.update(JSON.stringify([...f]));
  digest.update(JSON.stringify([result.terminal,result.events]));
}
for(const concept of cases?['inside_zone','power_o','slant_flat','curls','four_verticals','mesh']:['inside_zone'])
 for(const shell of cases?['man','zone','man_blitz','zone_blitz']:['man'])
 for(const dir of cases?[1,-1]:[1])inspect(concept,shell,dir);
console.log(JSON.stringify({stats,witness,worstPair,travel,feet,readyFeet,front,hash:digest.digest('hex')}));
assert.equal(stats.calls,cases?48:1);
assert.ok(Math.abs(witness.dist-.871136)<1e-5);
assert.ok(Math.abs(witness.gap-.11)<.01);
assert.deepEqual(witness.parts,[],'frame 3 helmet witness');
assert.ok(front<0,'set helmet centers crossed the ball');
assert.ok(readyFeet<1e-6,'set feet displaced');
assert.equal(stats.hits,0,JSON.stringify(first));
assert.ok(feet<.005,'contact moved a sampled ankle by more than 5 mm in rig space');
