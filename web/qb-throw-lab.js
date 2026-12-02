import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import * as THREE from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
const $=id=>document.getElementById(id);
const colors=[0x2166ac,0xb45f06],css=['#2166ac','#b45f06'];
const canvas=$('three'),flat=$('flat'),ctx=flat.getContext('2d');
let renderer,scene,camera,controls,group,traces=[],actors=[],index=0,playing=false,last=0,accum=0,maxIndex=0;
const point=p=>new THREE.Vector3(p.x,p.z??0,p.y);
let origin={x:0,y:0,z:0};
const rel=p=>({x:p.x-origin.x,y:p.y-origin.y,z:p.z??0});
function make3d(){
 if(renderer)return;
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 scene=new THREE.Scene();scene.background=new THREE.Color('#e9f1f4');
 camera=new THREE.PerspectiveCamera(42,1,.1,200);controls=new OrbitControls(camera,canvas);controls.enableDamping=true;
 scene.add(new THREE.HemisphereLight(0xffffff,0x7d8d78,2));
 const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(5,20,12);scene.add(light);
 group=new THREE.Group();scene.add(group);
}
function disposeGroup(){
 for(const o of [...group.children]){group.remove(o);o.traverse(x=>{x.geometry?.dispose();if(x.material){for(const m of Array.isArray(x.material)?x.material:[x.material])m.dispose();}});}
}
function line(points,color){
 const geometry=new THREE.BufferGeometry().setFromPoints(points.map(p=>point(rel(p))));
 const obj=new THREE.Line(geometry,new THREE.LineBasicMaterial({color}));group.add(obj);return obj;
}
function marker(radius,color){const m=new THREE.Mesh(new THREE.SphereGeometry(radius,12,10),new THREE.MeshStandardMaterial({color}));group.add(m);return m;}
function rootMarker(color){const m=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color,transparent:true,opacity:.72});
 const body=new THREE.Mesh(new THREE.CylinderGeometry(.22,.25,1.15,10),mat);body.position.y=.9;
 const head=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),mat);head.position.y=1.62;m.add(body,head);
 const arrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(0,.05,0),.75,color,.25,.15);m.add(arrow);group.add(m);return m;
}
function worldHand(f){
 if(!f.hand)return null;const q=f.qb,h=f.hand,c=Math.cos(q.h),s=Math.sin(q.h);
 return {x:q.p.x+c*h.x-s*h.y,y:q.p.y+s*h.x+c*h.y,z:h.z};
}
function reset3d(){
 make3d();disposeGroup();actors=[];
 const dist=Number($('distance').value)*.9144;
 const grid=new THREE.GridHelper(Math.ceil((dist+8)/5)*5,Math.ceil((dist+8)/5)*5,0x9aafaa,0xc4d1cc);grid.position.x=dist/2;group.add(grid);
 const target=marker(.18,0x27834e);const aim=traces[0].probeResult?.aim;if(aim)target.position.copy(point(rel(aim)));else target.visible=false;
 traces.forEach((tr,i)=>{
  const air=tr.frames.filter(f=>f.ball.state==='air').map(f=>f.ball);
  if(air.length>1)line(air,colors[i]);
  const hands=tr.frames.filter(f=>f.ball.state==='held').map(worldHand).filter(Boolean);
  if(hands.length>1)line(hands,colors[i]);
  const path=tr.frames.map(f=>({...f.qb.p,z:.02}));if(path.length>1)line(path,colors[i]);
  const root=rootMarker(colors[i]),ball=marker(.10,colors[i]),hand=marker(.045,colors[i]);actors.push({root,ball,hand});
 });
 controls.target.set(dist*.48,Math.max(1,dist*.07),0);camera.position.set(dist*.4,Math.max(6,dist*.55),Math.max(9,dist*.95));controls.update();resize();
}
function resize(){if(!renderer)return;const {width,height}=$('viewport').getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
function frame(tr){return tr.frames[Math.min(index,tr.frames.length-1)];}
function draw3d(){if(!renderer)return;traces.forEach((tr,i)=>{const f=frame(tr),a=actors[i];if(!a)return;a.root.position.copy(point(rel(f.qb.p)));a.root.rotation.y=-f.qb.h;a.ball.position.copy(point(rel(f.ball)));const hand=worldHand(f);a.hand.visible=!!hand&&f.ball.state==='held';if(hand)a.hand.position.copy(point(rel(hand)));});controls.update();renderer.render(scene,camera);}
function drawFlat(){
 const {width,height}=$('viewport').getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);
 flat.width=Math.round(width*dpr);flat.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#eef3f3';ctx.fillRect(0,0,width,height);
 if(!traces.length)return;
 const side=$('view').value==='side',pts=traces.flatMap(tr=>tr.frames.flatMap(f=>[f.ball,{...f.qb.p,z:0}]));const aim=traces[0].probeResult?.aim;if(aim)pts.push(aim);
 const xx=p=>p.x-origin.x, yy=p=>side?(p.z??0):p.y-origin.y;
 const xmin=Math.min(-2,...pts.map(xx)),xmax=Math.max(2,...pts.map(xx))+2,ymin=Math.min(side?0:-2,...pts.map(yy))-(side?0:1),ymax=Math.max(side?2:2,...pts.map(yy))+1;
 const scale=Math.min((width-48)/(xmax-xmin),(height-48)/(ymax-ymin)),x=p=>24+(xx(p)-xmin)*scale,y=p=>height-24-(yy(p)-ymin)*scale;
 ctx.strokeStyle='#acbdb8';ctx.beginPath();ctx.moveTo(24,y({z:0,y:origin.y}));ctx.lineTo(width-24,y({z:0,y:origin.y}));ctx.stroke();
 const path=(ps,color)=>{if(!ps.length)return;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ps.forEach((p,j)=>j?ctx.lineTo(x(p),y(p)):ctx.moveTo(x(p),y(p)));ctx.stroke();};
 const dot=(p,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(p),y(p),r,0,2*Math.PI);ctx.fill();};
 traces.forEach((tr,i)=>{path(tr.frames.filter(f=>f.ball.state==='air').map(f=>f.ball),css[i]);const f=frame(tr);dot({...f.qb.p,z:0},7,css[i]);dot(f.ball,4,css[i]);});if(aim)dot(aim,5,'#27834e');
 ctx.fillStyle='#526475';ctx.font='12px system-ui';ctx.fillText(side?'Elevation (m) · physical scale':'Plan view · physical scale',14,16);
}
const fmt=n=>Number.isFinite(n)?n.toFixed(3):'—';
function showMetrics(){
 const rows=[['Requested throw',r=>r.probeResult?.feasible?'Feasible':'No release'],['Validation',r=>r.errors.length?r.errors.join('; '):'Numerical pass'],['Power cap (m/s)',r=>fmt(r.probeResult?.cap_mps)],['Actual release (m/s)',r=>fmt(r.probeResult?.launch_mps)],['Relative release (m/s)',r=>fmt(r.probeResult?.relative_mps)],['Launch angle (°)',r=>fmt(r.probeResult?.angle_deg)],['Release attempt (s)',r=>fmt(r.probeResult?.release_attempt_s)],['Actual release (s)',r=>fmt(r.metrics.release_s)],['Distance from release (m)',r=>fmt(r.probeResult?.distance_m)],['Flight duration (s)',r=>fmt(r.probeResult?.flight_s)],['Predicted apex (m)',r=>fmt(r.probeResult?.apex_m)],['Actual apex (m)',r=>r.probeResult?.feasible?fmt(Math.max(...r.frames.map(f=>f.ball.z))):'—'],['Actual endpoint error (m)',r=>fmt(r.metrics.flight_error_m)]];
 const table=document.createElement('table'),head=table.insertRow();['Metric','Control','Candidate'].forEach(s=>{const c=document.createElement('th');c.textContent=s;head.append(c);});rows.forEach(([name,get])=>{const r=table.insertRow();[name,...traces.map(get)].forEach(v=>r.insertCell().textContent=v);});$('metrics').replaceChildren(table);
}
function sample(){if(!traces.length)return;$('clock').value=(index/120).toFixed(3)+' s';$('scrub').value=index;$('sample').textContent=JSON.stringify(traces.map((r,i)=>{const f=frame(r);return {arm:r.throwProbe.arm,t:f.t,phase:f.phase,qb:f.qb,hand_world:worldHand(f),ball:f.ball};}),null,2);}
function displayMode(){const three=$('view').value==='3d';canvas.hidden=!three;flat.hidden=three;if(three&&traces.length)try{if(!actors.length)reset3d();resize();}catch(e){$('status').textContent='3D unavailable: '+e.message+'; recorded side view retained.';$('view').value='side';canvas.hidden=true;flat.hidden=false;}if(!flat.hidden)drawFlat();}
$('view').onchange=displayMode;
$('run').onclick=()=>{
 playing=false;$('run').disabled=true;$('status').textContent='Executing matched isolated traces…';
 setTimeout(()=>{try{
 const mechanic=$('mechanic').value,trajectory=$('trajectory').value,distanceYd=Number($('distance').value),thp=$('thp').valueAsNumber;
 traces=['control','candidate'].map(arm=>runActionLab('prepared_throw',{hz:120,dir:1,side:1,seed:10000,throwProbe:{mechanic,trajectory,distanceYd,thp,arm}}));
 origin={...traces[0].frames[0].qb.p,z:0};index=0;accum=0;maxIndex=Math.max(...traces.map(r=>r.frames.length-1));$('scrub').max=maxIndex;
 actors=[];if(renderer)disposeGroup();showMetrics();sample();for(const id of ['play','step','scrub','export'])$(id).disabled=false;
 $('status').textContent=traces.some(r=>r.errors.length)?'Validation failures retained. Inspect the trace.':'Matched traces ready. No release is a recorded capability limit.';
 $('play').textContent='Play';displayMode();
 }catch(e){$('status').textContent='Execution failed: '+e.message;traces=[];for(const id of ['play','step','scrub','export'])$(id).disabled=true;$('metrics').textContent='No valid trace';$('sample').textContent='—';actors=[];if(renderer)disposeGroup();if(!flat.hidden)drawFlat();}finally{$('run').disabled=false;}},0);
};
$('play').onclick=()=>{if(!traces.length)return;if(index>=maxIndex)index=0;playing=!playing;accum=0;$('play').textContent=playing?'Pause':'Play';sample();};
function seek(i){playing=false;index=Math.max(0,Math.min(maxIndex,i));$('play').textContent='Play';sample();if(!flat.hidden)drawFlat();}
$('step').onclick=()=>seek(index+1);$('scrub').oninput=()=>seek(Number($('scrub').value));
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({calibrated:false,integrated:false,traces},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='qb-throw-matched-traces.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
new ResizeObserver(()=>{resize();if(!flat.hidden)drawFlat();}).observe($('viewport'));
function tick(now){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(playing){accum+=dt*120*Number($('speed').value);const n=Math.floor(accum);accum-=n;if(n){index=Math.min(maxIndex,index+n);sample();if(!flat.hidden)drawFlat();}if(index>=maxIndex){playing=false;$('play').textContent='Replay';}}if(!canvas.hidden)draw3d();requestAnimationFrame(tick);}
requestAnimationFrame(tick);$('run').click();
