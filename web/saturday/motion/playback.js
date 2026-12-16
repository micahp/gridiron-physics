// Consume only witnessed frame transitions. Cache phase with the recording
// so a slow render, a pause and a seek to a given frame produce the same pose.
export { meet } from './contact.js';
import { ACTIONS } from './actions.js';
import { fill, fk, ORDER, lerpVal, sampleKeys, D } from './skeleton.js';
import { CENTER_EXCHANGE } from '../../../engine/autonomous/scrimmage-mechanics.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const stride={walk:1.16,jog:2.4,sprint:3.8,carry:3.8,backpedal:1.035,shuffleL:.52,shuffleR:.52};
const library=new Map();
const history=new WeakMap();
const blend=(a,b,t)=>{
  if(t>=1)return b;
  if(t<=0)return a;
  const p={};
  for(const key in a)p[key]=lerpVal(a[key],b[key],t);
  return p;
};
// Retarget the plant, contact, follow-through and recovery from the project's
// FB_Kick (scripts/football_clips.py at b7d750b) into local joint angles.
const kickKeys=[[-37,70,20,39,2],[57,0,17,31,-2],[114,93,12,24,-5],[18,29,12,24,6]]
  .map(([hip,knee,plant,flex,pitch],i)=>({
    t:[0,.25,.59,1][i],root:{pitch:pitch*D},hipR:[hip*D,.09,0],knR:knee*D,
    hipL:[plant*D,.1,0],knL:flex*D,flatL:true,
    shL:[.33,.56,0],shR:[-.24,.43,0],elL:.34,elR:.28
  }));
const kick={fn:t=>sampleKeys(kickKeys,t)};

// Bake once per clip, including the original foot-path gait solves.
function clip(name,phase){
  const source=name==='kick'?kick:ACTIONS[name];
  if(!library.has(name)){
    library.set(name,Array.from({length:25},(_,i)=>fill(source.fn(i/24))));
  }
  const data=library.get(name);
  const u=24*(source.loop?phase%1:clamp(phase)),j=Math.min(23,Math.floor(u));
  return blend(data[j],data[j+1],u-j);
}
const upper=['spine','chest','neck','head','shR','elR','wrR','shL','elL','wrL'];
function overlay(base,action,weight=1){
  const p={...base};
  for(const key of upper)p[key]=lerpVal(base[key],action[key],weight);
  return p;
}
const line=/\.(LT|LG|C|RG|RT|LDT|RDT|LEDGE|REDGE)$/;
const YD=.9144;
// The quarterback is under the center when the recording lines him up within
// arm's reach of the center's hips at the snap (the engine's under-center
// alignment is 1.1 yd; its shotgun depth is 4 yd and more).
function underCenter(rec){
  if(rec._underCenter!==undefined)return rec._underCenter;
  const f=rec.frames[0],q=rec.roster.findIndex(p=>p.id==='O.QB'),c=rec.roster.findIndex(p=>p.id==='O.C');
  const yes=q>=0&&c>=0&&Math.hypot(f[q*6]-f[c*6],f[q*6+1]-f[c*6+1])<1.6;
  Object.defineProperty(rec,'_underCenter',{value:yes,enumerable:false});
  return yes;
}
function startPose(id,rec){
  return id==='O.QB'?(underCenter(rec)?'underCenter':'shotgun'):id==='O.C'?'snapStance':line.test(id)?'stance3':/\.(WR|TE|RB|LCB|RCB)/.test(id)?'stance2':'ready';
}
function track(rec,i,frame){
  let all=history.get(rec);
  if(!all){all=rec.roster.map(()=>[]);history.set(rec,all)}
  const cache=all[i],b=i*6,id=rec.roster[i].id;
  const run=/^(inside_zone|power_o)$/.test(rec.concept);
  for(let k=cache.length;k<=frame;k++){
    const f=rec.frames[k],prev=rec.frames[Math.max(0,k-1)];
    const old=cache[k-1],code=f[b+4],has=f[b+5]>.5;
    const dx=f[b]-prev[b],dy=f[b+1]-prev[b+1],speed=f[b+3];
    const dist=Math.hypot(dx,dy)*.9144;
    const dir=Math.atan2(dy,dx)-f[b+2];
    const since=old&&code===old.code?old.since:k;
    const got=has&&!prev[b+5]?k:old?.got??-999;
    const release=!has&&prev[b+5]?k:old?.release??-999;
    const strike=code===6&&(!k||prev[b+4]!==6)?k:old?.strike??-999;
    const qb=id==='O.QB';
    const transfer=(k-release)/rec.hz;
    let gait=speed<.38?'ready':speed<2?'walk':speed<5?'jog':'sprint';
    if(speed>.6&&dist>.001){
      if(Math.cos(dir)<-.53||code===9)gait='backpedal';
      else if(Math.abs(Math.sin(dir))>.82&&speed<5)gait=Math.sin(dir)>0?'shuffleR':'shuffleL';
    }
    if(has&&!qb&&gait==='sprint')gait='carry';
    const ph=(old?.ph??(i*.387)%1)+dist/(stride[gait]||1);
    let name=gait;
    if((code===0&&speed<.3)||!k)name=startPose(id,rec);
    else if(code===3)name='fallFwd';
    else if(code===8)name='celebrate';
    else if(code===10)name=has?'protect':'wrap';
    else if((k-strike)/rec.hz<.62)name='kick';
    else if(code===7||code===11)name='holder';
    else if(code===2)name=run?'block':'passPro';
    // Fire out low. A few frames of shuffle before engagement used to
    // stand a guard up completely and immediately squat him again.
    else if(rec.concept&&line.test(id)&&k/rec.hz<.30)name=run||!id.startsWith('O.')?'drive':'set';
    else if(qb&&(!has||got===k)&&release<0&&underCenter(rec)&&k/rec.hz<.4)name='underCenter';
    else if(qb&&transfer<.36)name=run?'handoffGive':'throw';
    else if(qb&&has)name=run?'give':'drop';
    else if(id==='O.RB'&&run&&has&&(k-got)/rec.hz<.27)name='handoffTake';
    else if(code===5&&(k-since)/rec.hz<.30)name='catch';
    else if(has)name='carry';
    const changed=old&&name!==old.name;
    cache.push({code,has,since,got,release,strike,ph,gait,name,
      start:changed?k:old?.start??0,prior:changed?old:old?.prior});
  }
  return cache[frame];
}
function pose(state,k,hz,idle){
  const {name,ph,gait}=state,age=(k-state.start)/hz;
  const t=k/hz+idle;
  switch(name){
    case 'stance2':case 'stance3':case 'snapStance':case 'shotgun':case 'underCenter':case 'ready':return clip(name,t/2.4+ph);
    case 'drive':case 'set':return clip(name==='drive'?'block':'passPro',t/.56+ph);
    case 'passPro':case 'block':return clip(name,t/.56+ph);
    case 'wrap':return clip(name,.32+age*1.5);
    case 'protect':return overlay(clip('block',ph),clip('carry',.2));
    case 'fallFwd':return clip(name,age/.48);
    case 'celebrate':return clip(name,Math.min(.8,age));
    case 'holder':return clip('stance3',0);
    case 'kick':return clip('kick',.25+(k-state.strike)/hz/.78);
    case 'drop':return overlay(clip(gait,ph),clip('throw',.06));
    case 'give':return overlay(clip(gait,ph),clip('handoffGive',Math.min(.55,age*2)));
    case 'throw':case 'handoffGive':
      return clip(name,(name==='throw'?.38:.6)+(k-state.release)/hz*1.6);
    case 'catch':return overlay(clip(gait,ph),clip('catch',.42+(k-state.since)/hz*1.94));
    case 'handoffTake':return overlay(clip(gait,ph),clip(name,.56+age*1.65));
    case 'carry':return gait==='carry'?clip(name,ph):overlay(clip(gait,ph),clip(name,ph));
    default:return clip(name,ph);
  }
}
export function sampleAthlete(rec,i,t){
  const frame=Math.min(rec.frames.length-1,Math.max(0,Math.round(t*rec.hz)));
  const state=track(rec,i,frame),hz=rec.hz;
  const k=frame+(rec.finish||0)*hz;
  const raw=pose(state,k,hz,rec.idle||0);
  return {name:state.name,raw,result:transition(state,k,hz,raw)};
}
// The engine anchor is inside the player's footprint. In a three-point
// stance the hips sit behind that anchor and the helmet is over it.
// Keep the authored joint curves, including the stagger of the cleats.
const depth={drive:.32,set:.16,stance3:.67,snapStance:.44,stance2:.22,ready:.24,block:.32,passPro:.16,wrap:.26,protect:.27};
function transition(state,k,hz,raw=pose(state,k,hz,0)){
  const x=depth[state.name]||0;
  const target=x?{...raw,root:{...raw.root,x:raw.root.x-x}}:raw;
  const duration=['stance3','snapStance'].includes(state.prior?.name)?.23:state.name==='throw'||state.name==='catch'?.05:.125;
  const w=smooth(((k-state.start)+.45)/(duration*hz));
  // Start from the pose actually reached. A one-tick ready or walk
  // between stance and block must not finish the previous fade early.
  return w<1&&state.prior?blend(transition(state.prior,state.start-1,hz),target,w):target;
}
// Bounded reach correction at the snap exchange. The engine ball is
// authoritative: while the center holds it, his snapping hand is placed on it,
// and an under-center quarterback's hands wait at the exchange point under the
// center's hips (CENTER_EXCHANGE in the engine). Only the shoulder (flex,
// abduction, twist) and elbow of that arm change; the clip keeps the body.
// Damped least squares on the knuckle point, within the joint limits below.
const REACH=[[-70*D,175*D],[-45*D,95*D],[-60*D,80*D],[0,150*D]];
function armPose(pose,side,q){
  return {...pose,['sh'+side]:[q[0],q[1],q[2]],['el'+side]:q[3]};
}
function solveReach(pose,side,target){
  const tip='fi'+side,q=[...pose['sh'+side],pose['el'+side]];
  const at=v=>fk(armPose(pose,side,v))[tip].p;
  for(let n=0;n<40;n++){
    const p0=at(q),e=[0,1,2].map(r=>target[r]-p0[r]);
    if(Math.hypot(...e)<.003)break;
    const J=q.map((_,c)=>{const v=q.slice();v[c]+=1e-4;const p=at(v);return [0,1,2].map(r=>(p[r]-p0[r])/1e-4);});
    const A=[0,1,2].map(r=>[0,1,2].map(k=>J.reduce((sum,col)=>sum+col[r]*col[k],0)+(r===k?.001:0)));
    const y=solve3(A,e);
    for(let c=0;c<q.length;c++)q[c]=Math.max(REACH[c][0],Math.min(REACH[c][1],q[c]+J[c][0]*y[0]+J[c][1]*y[1]+J[c][2]*y[2]));
  }
  return q;
}
function solve3(A,b){
  const D3=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
  const det=D3(A);
  return [0,1,2].map(k=>D3(A.map((row,r)=>row.map((x,c)=>c===k?b[r]:x)))/det);
}
// Interpolated recording value, the way Renderer.draw places the ball.
function sample(rec,t,index){
  const u=Math.max(0,Math.min(rec.frames.length-1.001,(t-(rec.t0||0))*rec.hz)),k=Math.floor(u),a=u-k;
  const f0=rec.frames[k],f1=rec.frames[Math.min(rec.frames.length-1,k+1)];
  return f0[index]+(f1[index]-f0[index])*a;
}
// World point (yards, three.js x/y/z) into this athlete's skeleton space (metres).
function toSkeleton(root,w){
  const {mesh}=root.userData,h=-root.rotation.y,dx=w[0]-root.position.x,dz=w[2]-root.position.z;
  const local=[dx*Math.cos(h)+dz*Math.sin(h),w[1]-root.position.y,-dx*Math.sin(h)+dz*Math.cos(h)];
  return [(local[0]-mesh.position.x)/mesh.scale.x,(local[1]-mesh.position.y)/mesh.scale.y,(local[2]-mesh.position.z)/mesh.scale.z];
}
// The scaled center's seat extends behind the simulation anchor. Receive
// the rear tip of the football with the wrists clear of the pants.
const GRIP_BACK=.28;
// Ownership is sampled at the closest tick. Finish the pull just as
// the receiver first owns the ball.
const receiveWeight=(t,hz)=>smooth((t-CENTER_EXCHANGE.under_center.seconds)*hz+1.5);
const CENTER_LET_GO=.12;
function exchangeReach(root,rec,i,t,state){
  const id=rec.roster[i].id,B=rec.roster.length*6;
  if(id==='O.C'){
    const frame=Math.min(rec.frames.length-1,Math.max(0,Math.round(t*rec.hz)));
    const has=rec.frames[frame][i*6+5]>.5;
    let at=t,w=1;
    if(!has){
      if(state.release<0)return null;
      const age=(frame-state.release)/rec.hz;
      if(age>=CENTER_LET_GO)return null;
      at=(state.release-(underCenter(rec)?0:1))/rec.hz;w=1-age/CENTER_LET_GO;
    }
    const h=sample(rec,at,i*6+2),up=(has || !underCenter(rec) ? .06 : .015)/YD,back=-.05/YD;
    const ball=[sample(rec,at,B)+Math.cos(h)*back,Math.max(.12,sample(rec,at,B+2)/YD)+up,sample(rec,at,B+1)+Math.sin(h)*back];
    if(has&&underCenter(rec)){
      const pull=receiveWeight(t,rec.hz),end=CENTER_EXCHANGE.under_center.end;
      const heading=rec.frames[0][i*6+2];
      const nose=[sample(rec,t,i*6)+Math.cos(heading)*(end.f-.05)/YD,
        (end.z+.015)/YD,sample(rec,t,i*6+1)+Math.sin(heading)*(end.f-.05)/YD];
      for(let k=0;k<3;k++)ball[k]+=(nose[k]-ball[k])*pull;
    }
    return [{side:'R',target:ball,w}];
  }
  if(id==='O.QB'&&underCenter(rec)&&(state.name==='underCenter'||(state.has&&state.got>0&&t-state.got/rec.hz<.15))){
    const c=rec.roster.findIndex(p=>p.id==='O.C');
    if(c<0)return null;
    const end=CENTER_EXCHANGE.under_center.end,f=end.f-GRIP_BACK,z=end.z;
    const age=state.got>0?Math.max(0,t-state.got/rec.hz):0;
    const w=1-smooth((age-.07)/.08);
    // Keep the pocket square as the center turns to his block.
    const h=rec.frames[0][c*6+2],pull=smooth(age/.105);
    const cx=sample(rec,t,c*6),cy=sample(rec,t,c*6+1);
    const point=(lat,dz)=>{
      const x=cx+(Math.cos(h)*f-Math.sin(h)*lat)/YD;
      const y=cy+(Math.sin(h)*f+Math.cos(h)*lat)/YD;
      // Draw the ball into the chest as the quarterback pivots.
      const turn=-root.rotation.y;
      const tx=root.position.x-(.16*Math.cos(h)+Math.sin(turn)*lat)/YD;
      const ty=root.position.z-(.16*Math.sin(h)-Math.cos(turn)*lat)/YD;
      return [x+(tx-x)*pull,(z+dz+.46*pull)/YD,y+(ty-y)*pull];
    };
    // Right hand on top (palm up to the center's crotch), left hand under it.
    return [{side:'R',target:point(.022,0),w},{side:'L',target:point(-.022,-.04),w}];
  }
  return null;
}
export function animateAthlete(root,rec,i,t){
  let {name,result}=sampleAthlete(rec,i,t);
  const id=rec.roster[i].id;
  if((id==='O.C'||id==='O.QB')&&underCenter(rec)&&t<.55){
    // Stay square through receipt. Fade the QB stance depth along the
    // original line of play so his pivot cannot swing a foot into the center.
    const h=rec.frames[0][i*6+2],delta=root.rotation.y+h;
    root.rotation.y=-h+Math.atan2(Math.sin(delta),Math.cos(delta))*smooth((t-CENTER_EXCHANGE.under_center.seconds)/(id==='O.QB' ? .14 : .08));
    if(id==='O.QB'){
      const depth=.47*(1-smooth((t-.22)/.33)),angle=h+root.rotation.y;
      const {root:r}=result;
      result={...result,root:{...r,x:r.x-depth*Math.cos(angle),z:r.z-depth*Math.sin(angle)}};
    }
  }
  let j=fk(result);
  const {bones,mesh}=root.userData;
  root.userData.action=name;
  let bottom=Infinity;
  for(const side of ['R','L']){
    const {R,p}=j['an'+side];
    bottom=Math.min(bottom,p[1]+Math.min(-.098*R[3],.208*R[3])-.081*Math.abs(R[4])-.08*Math.abs(R[5]));
  }
  for(const [key,r] of [['head',.22],['chest',.21],['pelvis',.16],['wrR',.086],['wrL',.086],['knR',.093],['knL',.093]]){
    bottom=Math.min(bottom,j[key].p[1]-r);
  }
  mesh.position.y=(Math.max(0,result.root.lift)-bottom)*mesh.scale.y;
  const frame=Math.min(rec.frames.length-1,Math.max(0,Math.round(t*rec.hz)));
  const reach=exchangeReach(root,rec,i,t,track(rec,i,frame));
  root.userData.exchange=null;
  if(reach){
    const base=result;
    for(const {side,target,w} of reach){
      const q=solveReach(result,side,toSkeleton(root,target)),from=[...result['sh'+side],result['el'+side]];
      result=armPose(result,side,from.map((x,k)=>x+(q[k]-x)*w));
    }
    j=fk(result);
    root.userData.exchange={base,reach};
  }
  for(let n=0;n<ORDER.length;n++){
    const {R,p}=j[ORDER[n]];
    bones[n].matrix.set(R[0],R[1],R[2],p[0],R[3],R[4],R[5],p[1],R[6],R[7],R[8],p[2],0,0,0,1);
    bones[n].matrixWorldNeedsUpdate=true;
  }
}

// Only attach the visual prop during recorded possession. Ball flight, the
// camera target, collisions and the spot continue to use the engine trace.
export function heldProp(view,rec,t){
  const frame=rec.frames[Math.min(rec.frames.length-1,Math.round(t*rec.hz))];
  const i=rec.roster.findIndex((p,i)=>frame[6*i+5]>.5);
  if(i<0||frame[6*i+4]===0)return;
  // Ease the last part of the snap into the receiving pocket across
  // the possession tick instead of teleporting the prop between owners.
  const id=rec.roster[i].id;
  const receive=underCenter(rec)&&(id==='O.QB'||id==='O.C')&&view.players.get('O.QB')?.userData.exchange;
  const root=view.players.get(receive?'O.QB':id);
  const {bones,mesh,action}=root.userData;
  const point=name=>bones[ORDER.indexOf(name)].matrix.elements.slice(12,15);
  const wrist=point('wrR'),elbow=point('elR');
  if(receive){
    const a=point('fiR'),b=point('fiL');
    const w=receive.reach[0].w;
    const anchor=action==='drop'?point('wrL'):wrist;
    const grip=a.map((x,k)=>((x+b[k])*w+(wrist[k]+anchor[k])*(1-w))/2);
    grip[0]+=.087*w;
    const target=view.ball.position.clone().set(...grip).multiply(mesh.scale).add(mesh.position).applyQuaternion(root.quaternion).add(root.position);
    view.ball.position.lerp(target,receiveWeight(t,rec.hz));
    view.ball.rotation.copy(root.rotation);
    view.ballMesh.rotation.set(0,action==='drop'?(1-w)*Math.PI/2:0,0);
    return;
  }
  const carry=['carry','protect','fallFwd'].includes(action);
  const two=['drop','catch','handoffTake'].includes(action);
  if(!carry&&!two&&!['give','handoffGive'].includes(action))return;
  const anchor=carry?elbow:two?point('wrL'):wrist;
  const xyz=wrist.map((x,k)=>(x+anchor[k])/2);
  if(carry){xyz[0]+=.036;xyz[1]+=.096;xyz[2]+=.009}
  const v=view.ball.position.set(...xyz).multiply(mesh.scale).add(mesh.position);
  v.applyQuaternion(root.quaternion).add(root.position);
  view.ball.rotation.copy(root.rotation);
  view.ballMesh.rotation.set(0,two?Math.PI*.5:0,carry?.44:0);
}

// Equipment contact (motion/contact.js meet) may shift an upper body rigidly.
// Re-place an exchange hand after it, so the shift never takes the center's
// hand off the ball or the quarterback's hands off the exchange point.
const ARM=side=>['sh','el','wr','fi','fi2','th'].map(n=>n+side);
export function settleExchange(view,rec){
  for(const id of ['O.C','O.QB']){
    const root=view.players.get(id),ex=root?.userData.exchange,d=root?.userData.contactShift;
    if(!ex||!d||!(d.x||d.y||d.z))continue;
    let pose=ex.base;
    for(const {side,target,w} of ex.reach){
      const goal=toSkeleton(root,target);
      const q=solveReach(pose,side,[goal[0]-d.x,goal[1]-d.y,goal[2]-d.z]),from=[...pose['sh'+side],pose['el'+side]];
      pose=armPose(pose,side,from.map((x,k)=>x+(q[k]-x)*w));
    }
    const j=fk(pose),{bones}=root.userData;
    for(const {side} of ex.reach)for(const name of ARM(side)){
      const {R,p}=j[name],bone=bones[ORDER.indexOf(name)];
      bone.matrix.set(R[0],R[1],R[2],p[0]+d.x,R[3],R[4],R[5],p[1]+d.y,R[6],R[7],R[8],p[2]+d.z,0,0,0,1);
      bone.matrixWorldNeedsUpdate=true;
    }
  }
}
