import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import * as THREE from './vendor/three.module.js';
import {Renderer} from './render.js';
import {packLabReplay,labGame} from './lab-replay.js';
import {YD} from '../engine/constants.js';
import {loadCmuClip} from './qb-cmu-motion.js';
let cmuClip=null,cmuLoading=false,cmuError='';
const $=id=>document.getElementById(id);
const colors=[0x68aaff,0xffb64d],css=['#68aaff','#ffb64d'];
const canvas=$('three'),flat=$('flat'),ctx=flat.getContext('2d');
let renderer,group,handMarker,visualMarker,gapLine,pendingRun,traceKey='',traces=[],records=[],activeArm=-1,index=0,playing=false,last=0,accum=0,maxIndex=0;
let origin={x:0,y:0,z:0};
const point=p=>new THREE.Vector3(p.x/YD,(p.z??0)/YD,p.y/YD);
const configuration=()=>({mechanic:$('mechanic').value,trajectory:$('trajectory').value,distanceYd:Number($('distance').value),thp:$('thp').valueAsNumber});
function make3d(){
 if(renderer)return;
 renderer=new Renderer(canvas,labGame(),{displayFont:'"Saira Condensed", "Arial Narrow", sans-serif'});
 group=new THREE.Group();renderer.scene.add(group);renderer.setLines(45,null);renderer.setCamera('free');
}
function disposeGroup(){
 if(!group)return;
 for(const o of [...group.children]){group.remove(o);o.traverse(x=>{x.geometry?.dispose();if(x.material){for(const m of Array.isArray(x.material)?x.material:[x.material])m.dispose();}});}
}
function line(points,color){
 const geometry=new THREE.BufferGeometry().setFromPoints(points.map(point));
 const obj=new THREE.Line(geometry,new THREE.LineBasicMaterial({color,depthTest:true}));group.add(obj);return obj;
}
function marker(radius,color){const m=new THREE.Mesh(new THREE.SphereGeometry(radius,12,10),new THREE.MeshBasicMaterial({color}));group.add(m);return m;}
function worldHand(f){
 if(!f.hand)return null;const q=f.qb,h=f.hand,c=Math.cos(q.h),s=Math.sin(q.h);
 return {x:q.p.x+c*h.x-s*h.y,y:q.p.y+s*h.x+c*h.y,z:h.z};
}
function selectArm(){
 const arm=Number($('arm').value);if(!renderer||!traces[arm]||activeArm===arm)return;
 const tr=traces[arm];renderer.game.players=labGame(tr.roster).players;renderer.setRoster(tr.roster);
 renderer.select(tr.roster.find(p=>p.slot==='QB')?.id);renderer.clearTrail();activeArm=arm;
}
function reset3d(){
 make3d();renderer.ball.visible=true;disposeGroup();activeArm=-1;selectArm();
 const dist=traces[0].throwProbe.distanceYd,from=point(origin);
 const aim=traces[0].probeResult?.aim;
 if(aim){const target=marker(.16,0x49c47a);target.position.copy(point(aim));}
 traces.forEach((tr,i)=>{
  const air=tr.frames.filter(f=>f.ball.state==='air').map(f=>f.ball);if(air.length>1)line(air,colors[i]);
  const hands=tr.frames.filter(f=>f.ball.state==='held').map(worldHand).filter(Boolean);if(hands.length>1)line(hands,colors[i]);
  const path=tr.frames.map(f=>({...f.qb.p,z:.025}));if(path.length>1)line(path,colors[i]);
 });
 // Real field coordinates; user can orbit/zoom without the camera chasing the ball.
 renderer.controls.target.set(from.x+dist*.42,Math.max(1,dist*.055),from.z);
 renderer.camera.fov=42;renderer.camera.updateProjectionMatrix();
 renderer.camera.position.set(from.x+dist*.30,Math.max(5,dist*.48),from.z+Math.max(8,dist*.9));
 renderer.controls.update();renderer.sun.target.position.copy(from);renderer.sun.position.set(from.x+30,90,from.z+40);
 handMarker=marker(.065,0x00eeff);visualMarker=marker(.065,0xff50be);gapLine=line([{x:0,y:0,z:0},{x:0,y:0,z:0}],0xff50be);
 resize();
}
function resize(){renderer?.resize();}
function frame(tr){return tr.frames[Math.min(index,tr.frames.length-1)];}
function draw3d(){
 if(!renderer||!traces.length||!group||activeArm===-1||traceKey!==JSON.stringify(configuration()))return;selectArm();const tr=traces[activeArm],rec=records[activeArm];
 const mode=$('animation').value;
 renderer.qbAnimationMode=mode;renderer.qbAnimationEnabled=mode==='coordinated';renderer.qbCmuClip=cmuClip;
 renderer.draw(rec,Math.min(index,tr.frames.length-1)/rec.hz,0);
 const d=renderer.qbAnimationDiagnostics;
 $('animation-detail').textContent=mode==='cmu'?(cmuError?'CMU unavailable: '+cmuError+' (original pose)':!cmuClip?'Loading CMU (original pose)':!rec.qbCmuEligible?'CMU unsupported for this trace (original pose)':d?.mode==='cmu'?'CMU experimental · source frame '+d.source_frame.toFixed(1)+' · timing '+d.pre_release_rate.toFixed(2)+'×'+(d.before_m==null?' · recorded recovery':' · '+d.before_m.toFixed(3)+' → '+d.after_m.toFixed(3)+' m')+(d.clamped?' · correction limited':''):'CMU recovery complete (base pose)'):d?d.phase+' · '+d.before_m.toFixed(3)+' → '+d.after_m.toFixed(3)+' m'+(d.clamped?' · reach limited':''):renderer.qbAnimationEnabled?'No active recorded anchor':'Original pose (same trace)';
 const f=frame(tr),qb=tr.roster.find(p=>p.slot==='QB'),root=renderer.players.get(qb.id),hand=worldHand(f);
 // Measure the actual articulated arm endpoint after the real pose sampler.
 // +body-y is the recorded throwing-side anchor; this is a mesh endpoint
 // diagnostic, not anatomical grasp or permission to change ball physics.
 const elbow=root?.userData.arms?.[0]?.el;
 const valid=!!(hand&&elbow&&((f.ball.state==='held'&&f.ball.holder===qb.id)||index===rec.qbAnimation?.releaseIndex));
 handMarker.visible=visualMarker.visible=gapLine.visible=valid;
 if(valid){root.updateMatrixWorld(true);const actual=elbow.localToWorld(new THREE.Vector3(0,-.3,0)),expected=point(f.ball);
 handMarker.position.copy(expected);visualMarker.position.copy(actual);
 const a=gapLine.geometry.attributes.position;a.setXYZ(0,expected.x,expected.y,expected.z);a.setXYZ(1,actual.x,actual.y,actual.z);a.needsUpdate=true;gapLine.frustumCulled=false;
 const gap=actual.distanceTo(expected)*YD;$('hand-gap').textContent=gap.toFixed(3)+' m';
 }else $('hand-gap').textContent='— (not held)';
 renderer.clearTrail(); // recorded full flight overlays are separate; no accumulated phantom trail
 renderer.controls.update();renderer.render();
}
function drawFlat(){
 const {width,height}=$('viewport').getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);
 flat.width=Math.round(width*dpr);flat.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#16482f';ctx.fillRect(0,0,width,height);
 if(!traces.length)return;
 const side=$('view').value==='side',pts=traces.flatMap(tr=>tr.frames.flatMap(f=>[f.ball,{...f.qb.p,z:0}]));const aim=traces[0].probeResult?.aim;if(aim)pts.push(aim);
 const xx=p=>p.x-origin.x, yy=p=>side?(p.z??0):p.y-origin.y;
 const xmin=Math.min(-2,...pts.map(xx)),xmax=Math.max(2,...pts.map(xx))+2,ymin=Math.min(side?0:-2,...pts.map(yy))-(side?0:1),ymax=Math.max(side?2:2,...pts.map(yy))+1;
 const scale=Math.min((width-48)/(xmax-xmin),(height-48)/(ymax-ymin)),x=p=>24+(xx(p)-xmin)*scale,y=p=>height-24-(yy(p)-ymin)*scale;
 ctx.strokeStyle='#94b8a0';ctx.beginPath();ctx.moveTo(24,y({z:0,y:origin.y}));ctx.lineTo(width-24,y({z:0,y:origin.y}));ctx.stroke();
 const path=(ps,color)=>{if(!ps.length)return;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ps.forEach((p,j)=>j?ctx.lineTo(x(p),y(p)):ctx.moveTo(x(p),y(p)));ctx.stroke();};
 const dot=(p,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(p),y(p),r,0,2*Math.PI);ctx.fill();};
 traces.forEach((tr,i)=>{path(tr.frames.filter(f=>f.ball.state==='air').map(f=>f.ball),css[i]);const f=frame(tr);dot({...f.qb.p,z:0},7,css[i]);dot(f.ball,4,css[i]);});if(aim)dot(aim,5,'#49c47a');
 ctx.fillStyle='#e8edf2';ctx.font='12px system-ui';ctx.fillText(side?'Elevation (m) · physical scale':'Plan view · physical scale',14,16);
}
const fmt=n=>Number.isFinite(n)?n.toFixed(3):'—';
function showMetrics(){
 const rows=[['Requested throw',r=>r.probeResult?.feasible?'Feasible':'No release'],['Validation',r=>r.errors.length?r.errors.join('; '):'Numerical pass'],['Power cap (m/s)',r=>fmt(r.probeResult?.cap_mps)],['Actual release (m/s)',r=>fmt(r.probeResult?.launch_mps)],['Relative release (m/s)',r=>fmt(r.probeResult?.relative_mps)],['Launch angle (°)',r=>fmt(r.probeResult?.angle_deg)],['Release attempt (s)',r=>fmt(r.probeResult?.release_attempt_s)],['Actual release (s)',r=>fmt(r.metrics.release_s)],['Distance from release (m)',r=>fmt(r.probeResult?.distance_m)],['Flight duration (s)',r=>fmt(r.probeResult?.flight_s)],['Predicted apex (m)',r=>fmt(r.probeResult?.apex_m)],['Actual apex (m)',r=>r.probeResult?.feasible?fmt(Math.max(...r.frames.map(f=>f.ball.z))):'—'],['Actual endpoint error (m)',r=>fmt(r.metrics.flight_error_m)]];
 const table=document.createElement('table'),head=table.insertRow();['Metric','Control','Candidate'].forEach(s=>{const c=document.createElement('th');c.textContent=s;head.append(c);});rows.forEach(([name,get])=>{const r=table.insertRow();[name,...traces.map(get)].forEach(v=>r.insertCell().textContent=v);});$('metrics').replaceChildren(table);
}
function sample(){if(!traces.length)return;$('clock').value=(index/120).toFixed(3)+' s';$('scrub').value=index;$('sample').textContent=JSON.stringify(traces.map((r,i)=>{const f=frame(r);return {arm:r.throwProbe.arm,t:f.t,phase:f.phase,qb:f.qb,hand_world:worldHand(f),ball:f.ball};}),null,2);}
function displayMode(){const three=['3d','close'].includes($('view').value);if(!three){$('hand-gap').textContent='— (3D view only)';$('animation-detail').textContent='—';}canvas.hidden=!three;flat.hidden=three;if(three&&traces.length)try{if(activeArm===-1||$('view').value==='3d')reset3d();if($('view').value==='close'){const p=point(frame(traces[activeArm]).qb.p);renderer.controls.target.set(p.x,p.y+1.1,p.z);renderer.camera.position.set(p.x+2,p.y+2.2,p.z+3.8);renderer.controls.update();}resize();}catch(e){$('status').textContent='3D unavailable: '+e.message+'; recorded side view retained.';$('view').value='side';canvas.hidden=true;flat.hidden=false;}if(!flat.hidden)drawFlat();}
$('view').onchange=displayMode;
$('arm').onchange=()=>{if(!canvas.hidden)draw3d();};
$('animation').onchange=async()=>{
 if($('animation').value==='cmu'&&!cmuClip&&!cmuLoading){
  cmuLoading=true;cmuError='';if(!canvas.hidden)draw3d();
  try{cmuClip=await loadCmuClip();}catch(e){cmuError=e.message;}finally{cmuLoading=false;}
 }
 if(!canvas.hidden)draw3d();
};
function runSelection(){
 clearTimeout(pendingRun);playing=false;$('run').disabled=true;$('status').textContent='Executing selected configuration…';$('executed').textContent='Pending';canvas.dataset.executed='';
 pendingRun=setTimeout(()=>{try{
 const {mechanic,trajectory,distanceYd,thp}=configuration();
 traces=['control','candidate'].map(arm=>runActionLab('prepared_throw',{hz:120,dir:1,side:1,seed:10000,throwProbe:{mechanic,trajectory,distanceYd,thp,arm}}));
 origin={...traces[0].frames[0].qb.p,z:0};index=0;accum=0;maxIndex=Math.max(...traces.map(r=>r.frames.length-1));$('scrub').max=maxIndex;
 records=traces.map(packLabReplay);traceKey=JSON.stringify(configuration());$('executed').textContent=mechanic+' / '+trajectory+' / '+distanceYd+' yd / THP '+thp;canvas.dataset.executed=trajectory;activeArm=-1;if(renderer)disposeGroup();showMetrics();sample();for(const id of ['play','step','scrub','export'])$(id).disabled=false;
 $('status').textContent=traces.some(r=>r.errors.length)?'Validation failures retained. Inspect the trace.':'Matched traces ready. No release is a recorded capability limit.';
 $('play').textContent='Play';displayMode();
 }catch(e){$('status').textContent='Execution failed: '+e.message;$('executed').textContent='No valid execution';traceKey='';traces=[];for(const id of ['play','step','scrub','export'])$(id).disabled=true;$('metrics').textContent='No valid trace';$('sample').textContent='—';records=[];activeArm=-1;if(renderer){disposeGroup();renderer.setRoster([]);renderer.clearTrail();renderer.ball.visible=false;renderer.render();}if(!flat.hidden)drawFlat();}finally{$('run').disabled=false;}},0);
}
$('run').onclick=runSelection;
for(const id of ['mechanic','trajectory','distance','thp'])$(id).addEventListener('change',runSelection);
$('play').onclick=()=>{if(!traces.length)return;if(index>=maxIndex)index=0;playing=!playing;accum=0;$('play').textContent=playing?'Pause':'Play';sample();};
function seek(i){playing=false;index=Math.max(0,Math.min(maxIndex,i));$('play').textContent='Play';sample();if(!flat.hidden)drawFlat();}
$('step').onclick=()=>seek(index+1);$('scrub').oninput=()=>seek(Number($('scrub').value));
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({calibrated:false,integrated:false,traces},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='qb-throw-matched-traces.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
new ResizeObserver(()=>{resize();if(!flat.hidden)drawFlat();}).observe($('viewport'));
function tick(now){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(playing){accum+=dt*120*Number($('speed').value);const n=Math.floor(accum);accum-=n;if(n){index=Math.min(maxIndex,index+n);sample();if(!flat.hidden)drawFlat();}if(index>=maxIndex){playing=false;$('play').textContent='Replay';}}if(!canvas.hidden)draw3d();requestAnimationFrame(tick);}
requestAnimationFrame(tick);$('run').click();
