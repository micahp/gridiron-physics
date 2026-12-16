// The renderer-free half of play.html's view: engine frames and rulings in,
// per-player presentation state out (position, pose code, action cues, the
// paired tackle). MeshScene (visual.js) draws it; tests drive it headless.
// Nothing here steps a player or feeds back into the engine.
import { POSE } from '../pose-codes.js';
import { ACTIONS, KICK_CONTACT, run } from '../stack/actions.js';
import { strideOf } from '../mesh/stride.js';
const KICK_LEAD=KICK_CONTACT*ACTIONS.kick.dur;

export const YD=.9144;
export const SLOTS=['LT','LG','C','RG','RT','TE','QB','RB','WR1','WR2','SLOT'];
export const NUM=[72,64,55,66,77,88,7,22,1,11,4];
// The pose half of a tackle (mesh/tackles.js) from the engine's ruling: the hit
// direction picks how the carrier falls, the closing speed how hard. The engine
// still moves both bodies; this only chooses what they look like together.
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function tackleRecord(c,d,t){
  const vx=d.vx-c.vx,vz=d.vz-c.vz,vr=Math.hypot(vx,vz);
  const real=vr>1.5?Math.atan2(vz,vx):Math.atan2(c.z-d.z,c.x-d.x),theta=wrapAngle(real-c.yaw),a=Math.abs(theta);
  const fall=a<Math.PI*.3?'fwd':a>Math.PI*.7?'back':theta>0?'R':'L';
  const style=Math.hypot(c.x-d.x,c.z-d.z)>1.05||(fall==='fwd'&&Math.hypot(d.vx,d.vz)>6.2)?'dive':'wrap';
  const hit=Math.min(1,Math.max(0,(vr-4.5)/4.5));
  return {t0:t,until:t+(hit>.6&&fall==='back'?.14:style==='dive'?.22:.35),tFall:null,
    ang:Math.atan2(c.z-d.z,c.x-d.x),real,fall,theta,style,hit,front:fall==='back',amp:.5,phC:0,phD:0};
}
// Legs in a pile churn at the pace the engine moves it, so planted feet do not skate.
function churn(w,c,dt){
  const sp=Math.hypot(c.vx,c.vz)*YD;
  w.amp=Math.round(Math.min(1,Math.max(.35,sp/6))*20)/20;
  w.phC+=sp/strideOf('carry@'+w.amp,ph=>run(ph,{amp:w.amp,lean:14,carry:'R'}))*dt;
  w.phD+=sp/strideOf('run@'+w.amp,ph=>run(ph,{amp:w.amp,lean:14}))*dt;
}

export class FrameState {
  constructor(){
    this.players=Array.from({length:22},(_,i)=>({i,slot:SLOTS[i%11],off:i<11,number:NUM[i%11],x:0,z:0,vx:0,vz:0,yaw:0,pose:POSE.STANCE,cues:[]}));
    this.t=0;this.phase='title';this.play=null;this.ballState={holder:null,flight:null};
    this.dir=1;this.lastFrame=null;this.map=[];this.ballPos=[0,0,0];this.ballRot=[0,0,0];
  }
  // Seat the engine roster on the 22 drawn players; returns the ones renumbered.
  seat(roster,info,m,kind,hz=30){
    this.dir=m.dir;this.side=m.side;this.hz=hz;this.lastFrame=null;this.map=[];this.selected=null;this.phase='presnap';
    this.play={kind,carrier:null};this.qb=null;
    const counters=[0,0],byId=new Map(info.map(p=>[p.id,p]));
    for(const r of roster){
      const team=r.team==='O'?m.side:1-m.side,n=team*11+counters[team]++;
      if(n<0||n>=22||this.map.includes(n))throw Error('Invalid 22-player roster');
      const p=this.players[n],data=byId.get(r.id);
      p.id=r.id;p.slot=r.id.split('.').at(-1);p.off=r.team==='O';p.number=Number.parseInt(data?.jersey,10)||NUM[n%11];
      p.cues=[];p.mk=null;p.pose=POSE.STANCE;p.down=0;p.role=0;p.carrying=false;p.tackle=null;p.vx=p.vz=0;
      this.map.push(n);
      if(p.slot==='QB'&&p.off)this.qb=p;
    }
    if(counters.some(n=>n!==11))throw Error('Roster does not have 11 players per team');
  }
  apply(frame){
    if(!frame||frame.length!==this.map.length*6+6)throw Error('Invalid engine frame');
    let holder=null;
    for(let i=0;i<this.map.length;i++){
      const p=this.players[this.map[i]],b=i*6,pose=frame[b+4],previous=p.pose;
      p.vx=this.lastFrame?(frame[b]-this.lastFrame[b])*this.hz:0;
      p.vz=this.lastFrame?(frame[b+1]-this.lastFrame[b+1])*this.hz:0;
      p.x=frame[b];p.z=frame[b+1];p.yaw=frame[b+2];p.pose=pose;p.down=pose===POSE.DOWN?1:0;
      p.carrying=!!frame[b+5];p.role=pose===POSE.BLOCK?1:0;if(p.carrying)holder=p;
      if(pose!==previous&&this.phase==='live'){
        if(pose===POSE.THROW)p.cues.push({kind:'throw',at:this.t});
        if(pose===POSE.CATCH)p.cues.push({kind:'catch',at:this.t});
        if(pose===POSE.DOWN)p.cues.push({kind:'fall_variant',at:this.t});
        if(pose===POSE.DOWN&&p.tackle&&p.tackle.w.tFall==null)p.tackle.w.tFall=this.t;
      }
      if(p.tackle?.role==='carrier'&&p.tackle.w.tFall==null)churn(p.tackle.w,p,1/this.hz);
      // KICK starts at foot contact; start the one-shot early so its contact frame lands there.
      if(pose===POSE.KICK&&previous!==POSE.KICK)p.cues.push({kind:'kick',at:this.t-KICK_LEAD});
    }
    const old=this.ballState.holder;
    if(this.phase==='live'&&old&&holder&&old!==holder&&old===this.qb&&this.play.kind==='run'){
      old.cues.push({kind:'handoff_give',at:this.t});holder.cues.push({kind:'handoff_take',at:this.t});
    }
    this.ballState={holder,flight:!holder};this.play.carrier=holder===this.qb?null:holder;
    const b=this.map.length*6;
    this.ballPos=[frame[b],Math.max(.10,frame[b+2]/YD),frame[b+1]];
    this.ballRot=[frame[b+3]*.3,-frame[b+4],frame[b+5]];
    this.lastFrame=frame;
  }
  // The snap starts the engine clock; live presentation time is that clock.
  startLive(){
    if(this.phase==='live')return;
    this.base=this.t;this.phase='live';this.told=[];
  }
  // One worker message: frames from engine index `first`, and the rulings made
  // while they were stepped. Each ruling is applied right after the frame of
  // its own engine time, so a tackle starts on the bodies as they were when the
  // engine wrapped them, not on the last frame of the batch.
  ingest(frames,first,list=[]){
    this.startLive();
    const queue=list.slice().sort((a,b)=>a.t-b.t);
    frames.forEach((f,k)=>{
      const T=(first+k)/this.hz;
      this.t=this.base+T;this.apply(f);
      const due=[];
      while(queue.length&&queue[0].t<=T+1e-6)due.push(queue.shift());
      if(due.length)this.events(due);
    });
    // rulings after the last frame sent wait for none: apply them on it
    if(queue.length)this.events(queue);
  }
  // Engine rulings. A tackle pairs the two bodies; a fumble out of a pair ends it.
  events(list){
    for(const e of list){
      if(this.phase!=='live')continue;
      this.told?.push({type:e.type,t:e.t,at:this.t-this.base});
      if(e.type==='fumble'){
        const c=this.players.find(p=>p.id===e.on);
        if(c?.tackle)for(const p of this.players)if(p.tackle?.w===c.tackle.w)p.tackle=null;
        continue;
      }
      if(e.type!=='tackle')continue;
      const d=this.players.find(p=>p.id===e.by),c=this.players.find(p=>p.id===e.on);
      if(!d||!c||d.tackle||c.tackle)continue;
      const w=tackleRecord(c,d,this.t);d.tackle={role:'tackler',w};c.tackle={role:'carrier',w};
    }
  }
  // ball centre in world metres, for the hands that hold it (game-meshes.js)
  ballWorldM(){const b=this.ballPos;return [b[0]*YD,b[1]*YD,b[2]*YD];}
  select(id){this.selected=id;}
}
