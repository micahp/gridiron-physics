// Historical replay pose sampling. No renderer state, random phase, or wall-clock time.
const POSE = { STANCE: 0, RUN: 1, BLOCK: 2, DOWN: 3, THROW: 4, CATCH: 5, KICK: 6, HOLD: 7, CELEBRATE: 8, BACKPEDAL: 9, WRAP: 10, KNEEL: 11, STUMBLE: 13 };
function target(pose, speed, phase, carrying) {
  const swing = Math.min(0.95, speed * 0.11);
  let lean = Math.min(0.38, speed * 0.04);
  let crouch = 0;
  let armF = [Math.sin(phase) * swing * 0.8, -Math.sin(phase) * swing * 0.8];
  let armOut = 0.12;
  let legA = [Math.sin(phase) * swing, -Math.sin(phase) * swing];
  let kneeB = [Math.max(0, -Math.cos(phase)) * swing * 1.4, Math.max(0, Math.cos(phase)) * swing * 1.4];
  let lieT = 0, lift = 0;
  switch (pose) {
    case POSE.STANCE:
      crouch = 0.32; lean = 0.75; legA = [0.9, 0.6]; kneeB = [1.4, 1.2]; armF = [0.9, 0.3]; break;
    case POSE.BLOCK:
      lean = 0.5; crouch = 0.12; armF = [1.3, 1.3]; armOut = 0.05;
      legA = [0.5 + Math.sin(phase) * 0.25, -0.2 - Math.sin(phase) * 0.25]; kneeB = [0.7, 0.5]; break;
    case POSE.WRAP:
      lean = 0.85; crouch = 0.15; armF = [1.5, 1.5]; armOut = -0.15; break;
    case POSE.STUMBLE:
      // A bounded recovery pose driven by the actual contact recovery state.
      lean = 0.58; crouch = 0.16; armOut = 0.58; armF = [0.65, 0.9];
      legA = [0.42, -0.18]; kneeB = [0.8, 0.52]; break;
    case POSE.DOWN:
      lieT = Math.PI / 2; armF = [2.6, 2.4]; legA = [0.1, -0.1]; kneeB = [0.2, 0.2]; break;
    case POSE.THROW:
      armF = [-2.6, 0.6]; lean = 0.1; break;
    case POSE.CATCH:
      armF = [2.8, 2.8]; armOut = 0.25; lean = 0.05; break;
    case POSE.KICK:
      legA = [-1.3, 0.2]; kneeB = [0, 0.3]; lean = -0.2; armF = [0.6, -0.8]; armOut = 0.7; break;
    case POSE.HOLD:
    case POSE.KNEEL:
      crouch = 0.42; legA = [1.5, -0.2]; kneeB = [1.6, 2.2]; lean = 0.2; armF = [0.9, 0.9]; break;
    case POSE.CELEBRATE:
      armF = [3.0, 3.0]; armOut = 0.5; lift = Math.abs(Math.sin(phase * 1.3)) * 0.18; break;
    case POSE.BACKPEDAL:
      lean = 0.25; crouch = 0.1; break;
  }
  if (carrying && pose !== POSE.DOWN) armF[1] = 1.4;
  return {legA,kneeB,armF,armOut,lean,crouch,lie:lieT,lift,elbow:pose===POSE.CATCH?0.2:0.5};
}
const phaseCache = new WeakMap();
function phases(rec) {
  let cached = phaseCache.get(rec);
  if (cached) return cached;
  const n=rec.roster.length;
  cached=rec.frames.map(()=>new Float64Array(n));
  for(let k=1;k<rec.frames.length;k++) for(let i=0;i<n;i++) {
    const b=i*6;
    cached[k][i]=cached[k-1][i]+(2.2+0.9*(rec.frames[k-1][b+3]+rec.frames[k][b+3])/2)/rec.hz;
  }
  phaseCache.set(rec,cached);return cached;
}
const mix=(a,b,t)=>a+(b-a)*t;
// Presentation-only action from recorded contact facts. Incidental body tips
// do not cause a fabricated swat. No effect on the controller or ball solver.
const contactCache=new WeakMap();
function contactActions(rec){
  let m=contactCache.get(rec);if(m)return m;
  m=new Map();for(const e of rec.events??[]){
    if(e.type!=='pass_deflected'||e.contact_kind!=='contest'||!e.by||!e.contact_m||!e.actor_m)continue;
    if(!m.has(e.by))m.set(e.by,[]);m.get(e.by).push(e);
  }
  contactCache.set(rec,m);return m;
}
function applyContactAction(rec,i,t,p){
  const events=contactActions(rec).get(rec.roster[i].id)??[];
  for(const e of events){
    const elapsed=t-e.t;
    // Small replay-only interpolation window, peaking at the recorded impulse.
    if(elapsed<-.065||elapsed>.16||p.lie>0)continue;
    const w=elapsed<0?1+elapsed/.065:1-elapsed/.16;
    const dx=e.contact_m.x-e.actor_m.x,dy=e.contact_m.y-e.actor_m.y,h=e.actor_m.heading;
    const forward=dx*Math.cos(h)+dy*Math.sin(h);
    const lateral=-dx*Math.sin(h)+dy*Math.cos(h);
    const arm=lateral>=0?0:1;
    // Aim the primitive arm toward the recorded contact height and side;
    // approximate pose, not an articulated contact solver.
    const angle=Math.atan2(forward,1.47-e.contact_m.z);
    p.armF[arm]=mix(p.armF[arm],angle,w);
    p.armOut=mix(p.armOut,-Math.min(1.05,Math.abs(Math.atan2(lateral,Math.hypot(forward,e.contact_m.z-1.47)))),w);
    p.elbow=mix(p.elbow,.12,w);
  }
  return p;
}
export function sampleReplayPose(rec,i,t,{recover=false}={}) {
  const fi=Math.max(0,Math.min(rec.frames.length-1,(t-rec.t0)*rec.hz));
  const k=Math.floor(fi),next=Math.min(k+1,rec.frames.length-1),a=fi-k,b=i*6;
  const f=rec.frames[k],g=rec.frames[next],p=phases(rec);
  const speed=mix(f[b+3],g[b+3],a),phase=mix(p[k][i],p[next][i],a)+i*0.618;
  const x=target(recover?POSE.RUN:f[b+4],speed,phase,!recover&&f[b+5]>0.5),y=target(recover?POSE.RUN:g[b+4],speed,phase,!recover&&g[b+5]>0.5);
  // Do not start rising while the recorded body is still set before the snap.
  const blend=f[b+4]===POSE.STANCE && g[b+4]!==POSE.STANCE && t<0?0:a;
  const sampled=Object.fromEntries(Object.keys(x).map(key=>[key,Array.isArray(x[key])?x[key].map((v,j)=>mix(v,y[key][j],blend)):mix(x[key],y[key],blend)]));
  return applyContactAction(rec,i,t,sampled);
}
// Analytic support point of the existing primitive leg/shoe geometry.
// Same dimensions as buildPlayer: no IK, no physics input, no render-time state.
// Translate the presentation body as a unit so the lowest shoe is on turf.
function shoeBottom(hip,knee) {
  const angle=hip-knee, c=Math.cos(angle), s=Math.sin(angle);
  return .93-.46*Math.cos(hip)+.05*s-.45*c-.11*Math.abs(s)-.03*Math.abs(c);
}
export function applyReplayPose(root,p) {
  const {legs,arms,torso,body,headPivot}=root.userData;
  if(headPivot)headPivot.rotation.set(0,0,0);
  legs.forEach((l,i)=>{l.hip.rotation.set(0,0,p.legA[i]);l.knee.rotation.set(0,0,-p.kneeB[i]);if(l.foot)l.foot.rotation.set(0,0,0);});
  arms.forEach((a,i)=>{a.sh.rotation.set((i?-1:1)*p.armOut,0,p.armF[i]);a.el.rotation.set(0,0,p.elbow);});
  torso.rotation.set(0,0,-p.lean);torso.position.y=0.95-p.crouch;
  // Rotate the existing torso around the core center, not an offset that
  // advances both players' chests through one another in a block.
  torso.position.x=-.3*Math.sin(p.lean);
  body.rotation.set(0,0,-p.lie);
  const grounded=p.lie===0&&p.lift===0;
  const groundOffset=grounded?-Math.min(...p.legA.map((a,i)=>shoeBottom(a,p.kneeB[i]))):0;
  body.position.y=p.lift+(p.lie>0.1?0.12:0)+groundOffset;
}
