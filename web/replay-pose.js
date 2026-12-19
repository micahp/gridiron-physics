// Historical replay pose sampling. No renderer state, random phase, or wall-clock time.
const POSE = { STANCE: 0, RUN: 1, BLOCK: 2, DOWN: 3, THROW: 4, CATCH: 5, KICK: 6, HOLD: 7, CELEBRATE: 8, BACKPEDAL: 9, WRAP: 10, KNEEL: 11, STUMBLE: 13 };
import { kickLeg, shoeBottom, KICK_PLANT_LEG } from '../engine/kick-motion.js';
function target(pose, speed, phase, carrying, kickAge = 0) {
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
    case POSE.KICK: {
      // Recorded KICK starts at foot contact and lasts the follow-through
      // (KICK_POSE_SECONDS in the engine). kickAge is seconds from contact,
      // negative during a recorded swing. The engine kicks with this same leg.
      const k = kickLeg(kickAge);
      legA = [k[0], KICK_PLANT_LEG[0]]; kneeB = [k[1], KICK_PLANT_LEG[1]]; lean = k[2]; armF = [0.6, -0.6]; armOut = 0.7; break;
    }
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
  if (cached?.length === rec.frames.length) return cached;
  const n=rec.roster.length;
  // A live recording grows between draws. Extend its integrals in place.
  cached ??= [];
  const start=Math.max(1,cached.length);
  while(cached.length<rec.frames.length) cached.push(new Float64Array(n));
  for(let k=start;k<rec.frames.length;k++) for(let i=0;i<n;i++) {
    const b=i*6;
    cached[k][i]=cached[k-1][i]+(2.2+0.9*(rec.frames[k-1][b+3]+rec.frames[k][b+3])/2)/rec.hz;
  }
  phaseCache.set(rec,cached);return cached;
}
const mix=(a,b,t)=>a+(b-a)*t;
// Seconds since player i entered the KICK pose, at frame k.
function kickAge(rec,i,k) {
  const b=i*6;if(rec.frames[k][b+4]!==POSE.KICK)return 0;
  let j=k;while(j>0&&rec.frames[j-1][b+4]===POSE.KICK)j--;
  return (k-j)/rec.hz;
}
export function sampleReplayPose(rec,i,t,{recover=false}={}) {
  const fi=Math.max(0,Math.min(rec.frames.length-1,(t-rec.t0)*rec.hz));
  const k=Math.floor(fi),next=Math.min(k+1,rec.frames.length-1),a=fi-k,b=i*6;
  const f=rec.frames[k],g=rec.frames[next],p=phases(rec);
  const speed=mix(f[b+3],g[b+3],a),phase=mix(p[k][i],p[next][i],a)+i*0.618;
  // A recorded foot contact (field goal): draw the swing and follow-through on
  // the contact clock, so the drawn foot meets the ball when the engine's did.
  // The leg's clock starts at the engine's swing start, not at the contact tick.
  const kc=rec.kick_contact,swing=kc&&(kc.swing_start_t??kc.t-kc.swing_seconds);
  // Contact falls between recorded frames, so the frame before the first KICK
  // frame can still be the run.
  if(!recover&&kc?.player_index===i&&t>=swing&&(t<kc.t+1/rec.hz||f[b+4]===POSE.KICK))
    return target(POSE.KICK,speed,phase,f[b+5]>0.5,t-swing-kc.swing_seconds);
  const x=target(recover?POSE.RUN:f[b+4],speed,phase,!recover&&f[b+5]>0.5,kickAge(rec,i,k)),y=target(recover?POSE.RUN:g[b+4],speed,phase,!recover&&g[b+5]>0.5,kickAge(rec,i,next));
  // Do not start rising while the recorded body is still set before the snap.
  const blend=f[b+4]===POSE.STANCE && g[b+4]!==POSE.STANCE && t<0?0:a;
  return Object.fromEntries(Object.keys(x).map(key=>[key,Array.isArray(x[key])?x[key].map((v,j)=>mix(v,y[key][j],blend)):mix(x[key],y[key],blend)]));
}
// shoeBottom (kick-motion.js) is the analytic support point of the primitive
// leg/shoe geometry in buildPlayer: no IK, no physics input, no render-time
// state. Translate the presentation body as a unit so the lowest shoe is on turf.
export function applyReplayPose(root,p) {
  const {legs,arms,torso,body,headPivot}=root.userData;
  // Reset every axis, since CMU motion also turns x and y. Plain objects work too.
  const rot=(o,x,y,z)=>{o.rotation.x=x;o.rotation.y=y;o.rotation.z=z;};
  if(headPivot)rot(headPivot,0,0,0);
  legs.forEach((l,i)=>{rot(l.hip,0,0,p.legA[i]);rot(l.knee,0,0,-p.kneeB[i]);if(l.foot)rot(l.foot,0,0,0);});
  arms.forEach((a,i)=>{rot(a.sh,(i?-1:1)*p.armOut,0,p.armF[i]);rot(a.el,0,0,p.elbow);});
  rot(torso,0,0,-p.lean);torso.position.y=0.95-p.crouch;
  // Rotate the existing torso around the core center, not an offset that
  // advances both players' chests through one another in a block.
  torso.position.x=-.3*Math.sin(p.lean);
  rot(body,0,0,-p.lie);
  const grounded=p.lie===0&&p.lift===0;
  const groundOffset=grounded?-Math.min(...p.legA.map((a,i)=>shoeBottom(a,p.kneeB[i]))):0;
  body.position.y=p.lift+(p.lie>0.1?0.12:0)+groundOffset;
}
