// Original play.html procedural stadium, field and smooth skinned players.
// This is a presentation-only adapter. It never steps a player, decides a
// catch/tackle or changes possession; all spatial state is from engine frames.
import * as THREE from '../vendor/three.module.js';
import { fieldMesh, goalPosts, strip, W } from './field.js';
import { buildNflDome } from '../nfl-dome.js';
import { GameMeshes } from '../mesh/game-meshes.js';
import { makeBall, playerMaterial, BALL_R } from '../mesh/body-mesh.js';
import { KITS } from './visual-kits.js';
import { POSE } from '../pose-codes.js';
import { ACTIONS, KICK_CONTACT, run } from '../stack/actions.js';
import { strideOf } from '../mesh/stride.js';
const KICK_LEAD=KICK_CONTACT*ACTIONS.kick.dur;
import { clubs } from './football.js';

const YD=.9144;
const SLOTS=['LT','LG','C','RG','RT','TE','QB','RB','WR1','WR2','SLOT'];
const NUM=[72,64,55,66,77,88,7,22,1,11,4];
function team(i){
  const c=clubs[i];return {name:c[0]+' '+c[1],short:c[2],color:c[3],alt:c[4]};
}
function uniform(i,away){
  if(i===0&&!away)return KITS[0];
  if(i===1&&away)return KITS[1];
  const c=clubs[i],a=c[3],b=c[4],j=away?'#f4f5f2':a;
  return {jersey:j,trim:b,number:away?a:b,pants:away?a:b,pantStripe:away?b:a,helmet:a,helmetStripe:b,mask:'#bfc4ca',sock:j,sockStripe:b,glove:b,cleat:'#202020'};
}
// The pose half of a tackle (mesh/tackles.js) from the engine's ruling: the hit
// direction picks how the carrier falls, the closing speed how hard. The engine
// still moves both bodies; this only chooses what they look like together.
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function tackleRecord(c,d,t){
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
function dispose(root){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root?.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const mat of [o.material].flat().filter(Boolean)){
      materials.add(mat);
      for(const value of Object.values(mat))if(value?.isTexture)textures.add(value);
    }
  });
  for(const t of textures)t.dispose();
  for(const m of materials)m.dispose();
  for(const g of geometries)g.dispose();
}

// The loose or flying ball, in metres: makeBall() is a unit sphere, so it takes
// the same real-ball radii the carried ball uses (body-mesh.js BALL_R, 28 cm long).
export function fieldBall(){const b=makeBall();b.scale.set(...BALL_R);return b;}
export class MeshScene {
  constructor(canvas){
    const r=this.r3=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
    r.setPixelRatio(Math.min(devicePixelRatio||1,1.25));
    r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.25;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#0b1016');this.scene.fog=new THREE.Fog('#0b1016',140,300);
    this.camera=new THREE.PerspectiveCamera(50,1,.5,700);
    this.scene.add(new THREE.HemisphereLight('#eef2ff','#33452c',1.45));
    const sun=new THREE.DirectionalLight('#fff4e0',1.9);sun.position.set(20,80,60);this.scene.add(sun);
    const surround=new THREE.Mesh(new THREE.PlaneGeometry(500,300),new THREE.MeshStandardMaterial({color:'#2b5a26',roughness:1}));
    surround.rotation.x=-Math.PI/2;surround.position.set(50,-.03,W/2);
    this.scene.add(surround,goalPosts());
    this.losLine=strip('#3d8bff',.9);this.fdLine=strip('#f5d33a',.95);this.scene.add(this.losLine,this.fdLine);
    this.losLine.visible=this.fdLine.visible=false;
    this.ball=new THREE.Group();this.ball.scale.setScalar(1/YD);this.ball.add(fieldBall());this.scene.add(this.ball);this.ball.visible=false;
    this.ring=new THREE.Mesh(new THREE.RingGeometry(.85,1.05,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#f5d33a',side:THREE.DoubleSide,depthWrite:false}));
    this.ring.visible=false;this.scene.add(this.ring);
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
    const grad=g.createRadialGradient(32,32,3,32,32,31);grad.addColorStop(0,'rgba(0,0,0,.45)');grad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);
    const blobGeo=new THREE.PlaneGeometry(1.5,1.5).rotateX(-Math.PI/2);
    const blobMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false});
    // Use the original procedural mesh, at a coarser grid for the phone.
    this.meshes=new GameMeshes(this.scene,{grid:.028,blobGeo,blobMat});
    this.players=Array.from({length:22},(_,i)=>({i,slot:SLOTS[i%11],off:i<11,number:NUM[i%11],kit:uniform(i<11?0:1,i>=11),x:0,z:0,vx:0,vz:0,yaw:0,pose:POSE.STANCE,cues:[]}));
    this.meshes.attach(this);this.meshes.group.visible=false;this.meshes.blobs.visible=false;
    this.t=0;this.phase='title';this.play=null;this.ballState={holder:null,flight:null};
    this.dir=1;this.lastFrame=null;this.map=[];this.focus=new THREE.Vector3(25,0,W/2);
    this.setTeams([0,1]);this.resize();
    this.resizeHandler=()=>this.resize();window.addEventListener('resize',this.resizeHandler);
    this.camera.position.set(9,10,W/2);this.camera.lookAt(35,0,W/2);
    this.r3.render(this.scene,this.camera);
  }
  resize(){
    const w=window.innerWidth,h=window.innerHeight;
    this.r3.setSize(w,h,false);this.camera.aspect=w/h;this.camera.fov=w<h?62:50;this.camera.updateProjectionMatrix();
  }
  setTeams(ids){
    if(this.teamIds?.join()===ids.join())return;
    this.teamIds=ids.slice();
    if(this.field){this.scene.remove(this.field);dispose(this.field);}
    if(this.stadium){this.scene.remove(this.stadium);dispose(this.stadium);}
    const home=team(ids[0]),away=team(ids[1]);this.field=fieldMesh({home,away});this.scene.add(this.field);
    this.stadium=buildNflDome({teams:{home,away},home:'home',away:'away',seed:7});this.scene.add(this.stadium);
    for(const p of this.players){
      const n=p.i<11?0:1;
      p.kit=uniform(ids[n],n===1);
      const mp=this.meshes.mp[p.i];mp.material.dispose();mp.material=playerMaterial(p.kit,((p.i*.618)%1)*.9,p.number);mp.mesh.material=mp.material;
    }
  }
  prepare(roster,info,frame,m,kind,hz=30){
    this.dir=m.dir;this.side=m.side;this.hz=hz;this.lastFrame=null;this.map=[];this.selected=null;this.phase='presnap';
    this.play={kind,carrier:null};this.qb=null;
    const counters=[0,0],byId=new Map(info.map(p=>[p.id,p]));
    for(const [i,r] of roster.entries()){
      const team=r.team==='O'?m.side:1-m.side,n=team*11+counters[team]++;
      if(n<0||n>=22||this.map.includes(n))throw Error('Invalid 22-player roster');
      const p=this.players[n],data=byId.get(r.id);
      p.id=r.id;p.slot=r.id.split('.').at(-1);p.off=r.team==='O';p.number=Number.parseInt(data?.jersey,10)||NUM[n%11];
      p.cues=[];p.mk=null;p.pose=POSE.STANCE;p.down=0;p.role=0;p.carrying=false;p.tackle=null;p.vx=p.vz=0;
      this.meshes.mp[n].setNumber(p.number);this.map.push(n);
      if(p.slot==='QB'&&p.off)this.qb=p;
    }
    if(counters.some(n=>n!==11))throw Error('Roster does not have 11 players per team');
    this.apply(frame);
    this.meshes.group.visible=true;this.meshes.blobs.visible=true;this.ball.visible=true;
    this.losLine.visible=this.fdLine.visible=!['kickoff','safety_kick','xp','fg','punt'].includes(kind);
    this.losLine.position.x=m.dir===1?m.x:100-m.x;this.fdLine.position.x=m.dir===1?m.line:100-m.line;
    this.focus.set(this.ball.position.x,0,this.ball.position.z);
    this.draw(0,'presnap',true);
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
    this.ball.position.set(frame[b],Math.max(.10,frame[b+2]/YD),frame[b+1]);
    this.ball.rotation.set(frame[b+3]*.3,-frame[b+4],frame[b+5]);
    this.lastFrame=frame;
  }
  // Engine rulings for this batch of frames. A tackle pairs the two bodies.
  events(list){
    for(const e of list){
      if(e.type!=='tackle'||this.phase!=='live')continue;
      const d=this.players.find(p=>p.id===e.by),c=this.players.find(p=>p.id===e.on);
      if(!d||!c||d.tackle||c.tackle)continue;
      const w=tackleRecord(c,d,this.t);d.tackle={role:'tackler',w};c.tackle={role:'carrier',w};
    }
  }
  // ball centre in world metres, for the hands that hold it (game-meshes.js)
  ballWorldM(){const b=this.ball.position;return [b.x*YD,b.y*YD,b.z*YD];}
  select(id){this.selected=id;}
  draw(dt,phase,immediate=false){
    this.phase=phase;this.t+=dt;
    if(this.lastFrame){
      this.meshes.update(this,dt);
      const p=this.players.find(p=>p.id===this.selected);
      this.ring.visible=!!p&&['presnap','live'].includes(phase);
      if(p)this.ring.position.set(p.x,.04,p.z);
      const b=this.ball.position,wide=this.play.kind==='pass'||b.y>2||!this.losLine.visible;
      const dist=(wide?17:12)*(this.camera.aspect<1?1.4:1),height=(wide?10:7)*(this.camera.aspect<1?1.4:1);
      const k=immediate||phase==='presnap'?1:1-Math.exp(-Math.max(dt,.016)*7);
      this.focus.lerp(new THREE.Vector3(b.x,0,b.z*.8+W*.1),k);
      this.camera.position.set(this.focus.x-this.dir*dist,height,this.focus.z);
      this.camera.lookAt(this.focus.x+this.dir*7,0,this.focus.z);
    }
    this.r3.render(this.scene,this.camera);
  }
  project(id){
    const p=this.players.find(p=>p.id===id);if(!p)return null;
    const v=new THREE.Vector3(p.x,2.35,p.z).project(this.camera);
    return {x:Math.max(24,Math.min(innerWidth-24,(v.x*.5+.5)*innerWidth)),y:Math.max(24,Math.min(innerHeight-100,(-v.y*.5+.5)*innerHeight)),visible:v.z<1&&v.z>-1};
  }
}
