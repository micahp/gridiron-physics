// Consume only witnessed frame transitions. Cache phase with the recording
// so a slow render, a pause and a seek to a given frame produce the same pose.
export { meet } from './contact.js';
import { ACTIONS } from './actions.js';
import { fill, fk, ORDER, lerpVal, sampleKeys, D } from './skeleton.js';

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
function startPose(id){
  return id==='O.QB'?'shotgun':line.test(id)?'stance3':/\.(WR|TE|RB|LCB|RCB)/.test(id)?'stance2':'ready';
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
    if((code===0&&speed<.3)||!k)name=startPose(id);
    else if(code===3)name='fallFwd';
    else if(code===8)name='celebrate';
    else if(code===10)name=has?'protect':'wrap';
    else if((k-strike)/rec.hz<.62)name='kick';
    else if(code===7||code===11)name='holder';
    else if(code===2)name=run?'block':'passPro';
    // Fire out low. A few frames of shuffle before engagement used to
    // stand a guard up completely and immediately squat him again.
    else if(rec.concept&&line.test(id)&&k/rec.hz<.30)name=run||!id.startsWith('O.')?'drive':'set';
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
    case 'stance2':case 'stance3':case 'shotgun':case 'ready':return clip(name,t/2.4+ph);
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
const depth={drive:.32,set:.16,stance3:.67,stance2:.22,ready:.24,block:.32,passPro:.16,wrap:.26,protect:.27};
function transition(state,k,hz,raw=pose(state,k,hz,0)){
  const x=depth[state.name]||0;
  const target=x?{...raw,root:{...raw.root,x:raw.root.x-x}}:raw;
  const duration=state.prior?.name==='stance3'?.23:state.name==='throw'||state.name==='catch'?.05:.125;
  const w=smooth(((k-state.start)+.45)/(duration*hz));
  // Start from the pose actually reached. A one-tick ready or walk
  // between stance and block must not finish the previous fade early.
  return w<1&&state.prior?blend(transition(state.prior,state.start-1,hz),target,w):target;
}
export function animateAthlete(root,rec,i,t){
  const {name,result}=sampleAthlete(rec,i,t),j=fk(result);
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
  const root=view.players.get(rec.roster[i].id);
  const {bones,mesh,action}=root.userData;
  const point=name=>bones[ORDER.indexOf(name)].matrix.elements.slice(12,15);
  const wrist=point('wrR'),elbow=point('elR');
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
