// Saturday skin only. These vertices have one rigid influence in joint
// space. Cache the index selection, never a pose or the last render.
import {Vector3, Matrix4, Quaternion} from '../../vendor/three.module.js';
const surfaces=new WeakMap();
function body(root){
  const {mesh,bones}=root.userData;
  let data=surfaces.get(mesh);
  if(!data){
    const {position,skinIndex}=mesh.geometry.attributes;
    const points=[];
    for(let i=0;i<position.count;i++){
      const bone=bones[skinIndex.getX(i)];
      // Sleeve ends at -.19. Exclude the uncovered arm below it.
      if(bone.name.startsWith('sh')&&position.getY(i)<-.19)continue;
      if(/^(head|neck|chest|spine|pelvis|shL|shR)$/.test(bone.name))
        points.push({bone,local:new Vector3().fromBufferAttribute(position,i),v:new Vector3()});
    }
    data={points,root,joints:Object.fromEntries(bones.map(b=>[b.name,b.matrix]))};
    surfaces.set(mesh,data);
  }
  root.updateMatrixWorld(true);
  data.x=data.z=0;
  for(const {bone,local,v} of data.points)v.copy(local).applyMatrix4(bone.matrixWorld);
  return data;
}
function support(a,x,z){
  let max=-Infinity;
  for(const {v} of a.points)max=Math.max(max,v.x*x+v.z*z);
  return max;
}
// Rotate each rigid segment to its new endpoints without changing length.
function point(m){return new Vector3().setFromMatrixPosition(m)}
function aim(m,origin,axis,target){
  const rotation=new Quaternion().setFromUnitVectors(axis.normalize(),target.clone().sub(origin).normalize());
  m.premultiply(new Matrix4().makeRotationFromQuaternion(rotation)).setPosition(origin);
}
function load(a){
  const j=a.joints,root=a.root;
  const d=new Vector3(a.x,0,a.z).applyQuaternion(root.quaternion.clone().invert()).divide(root.userData.mesh.scale);
  const legs=['L','R'].map(side=>{
    const thigh=j['hip'+side],shin=j['kn'+side],shoe=j['an'+side];
    const hip=point(thigh),knee=point(shin),ankle=point(shoe);
    const u=knee.clone().sub(hip),v=ankle.clone().sub(knee);
    return {thigh,shin,shoe,hip,ankle,u,v};
  });
  // When a straight leg would pull a planted shoe up, flex at the hips.
  for(const {hip,ankle,u,v} of legs){
    const reach=u.length()+v.length();
    const y=Math.sqrt(Math.max(0,reach**2-(hip.x+d.x-ankle.x)**2-(hip.z+d.z-ankle.z)**2));
    if(hip.y-ankle.y>.38)d.y=Math.max(-.26,Math.min(d.y,ankle.y+y-hip.y));
  }
  for(const [name,m] of Object.entries(j)){
    if(!/^(hip|kn|an)[RL]$/.test(name))m.setPosition(point(m).add(d));
  }
  for(const {thigh,shin,shoe,hip,ankle,u,v} of legs){
    const original=ankle.clone().sub(hip).normalize();
    hip.add(d);
    const axis=ankle.clone().sub(hip),length=axis.length(),l=u.length(),r=v.length();
    axis.normalize();
    const span=Math.min(l+r,Math.max(Math.abs(l-r),length));
    if(span!==length){
      // Outside the reach cone, replant horizontally instead of lifting
      // the shoe or stretching the shin.
      const y=ankle.y-hip.y;
      axis.set(axis.x,0,axis.z).setLength(Math.sqrt(Math.max(0,span**2-y*y)));
      axis.y=y;
      axis.normalize();
      shoe.setPosition(ankle.copy(hip).addScaledVector(axis,span));
    }
    const along=(l*l-r*r+span*span)/(2*span);
    const bend=u.clone().addScaledVector(original,-u.dot(original));
    if(bend.lengthSq()<1e-12)bend.setFromMatrixColumn(thigh,0);
    bend.normalize().applyQuaternion(new Quaternion().setFromUnitVectors(original,axis));
    const knee=hip.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l*l-along*along)));
    aim(thigh,hip,u,knee);
    aim(shin,knee,v,ankle);
  }
}
export function meet(view,rec){
  const bodies=new Map(),pairs=[];
  const players=rec.roster.map(({id})=>view.players.get(id));
  const get=p=>{
    if(!bodies.has(p))bodies.set(p,body(p));
    return bodies.get(p);
  };
  for(let i=0;i<players.length;i++)for(let k=i+1;k<players.length;k++){
    const p=players[i],q=players[k];
    const dx=q.position.x-p.position.x,dz=q.position.z-p.position.z;
    const dist=Math.hypot(dx,dz);
    if(dist>2.6)continue;
    const a=get(p),b=get(q),x=dist?dx/dist:1,z=dist?dz/dist:0;
    // Keep the two fronts ordered even if the authored pose has already
    // crossed its opponent. Only the equipment participates, never gloves.
    const overlap=support(a,x,z)+support(b,-x,-z);
    pairs.push({a,b,x,z,overlap,pressure:0});
  }
  // Neighbouring double teams share the load. Reuse the same projections
  // because the equipment moves rigidly over the legs.
  for(let n=0;n<32;n++){
    let worst=0;
    for(const pair of pairs){
      const {a,b,x,z,overlap}=pair;
      const need=overlap+(a.x-b.x)*x+(a.z-b.z)*z;
      // Release excess pressure when a second opponent moves away.
      const shift=Math.max(-pair.pressure,(need+.002)/2);
      pair.pressure+=shift;
      worst=Math.max(worst,Math.abs(shift));
      a.x-=x*shift;a.z-=z*shift;b.x+=x*shift;b.z+=z*shift;
    }
    if(worst<.0001)break;
  }
  for(const a of bodies.values())if(a.x||a.z)load(a);
}
