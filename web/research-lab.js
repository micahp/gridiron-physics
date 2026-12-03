import {CONTACT_CASES,contactResultVisible} from './contact-lab.js';
import {CASES} from '../engine/autonomous/qb-action-lab.js';
import {YD} from '../engine/constants.js';
import {packLabReplay,labGame} from './lab-replay.js';
const $=id=>document.getElementById(id),ui=Object.fromEntries(['action-tab','play-tab','progression-tab','concept','shell-wrap','shell','direction','side','seed','hz-wrap','hz','awr-wrap','awr','tha-wrap','tha','contact-wrap','contact-fixes','compare','compare-label','run','notice','scenario-title','view','camera-wrap','camera','field','field3d','toggle','step','scrub','speed','time','result','metrics','actor','actor-detail','perception','events','comparison','download'].map(id=>[id,$(id)]));
const playConcepts=['inside_zone','slant_flat','rpo','play_action','play_action_control','slant_flat_double_primary'];
const name=s=>String(s).replaceAll('_',' ');
const progressionConcepts=['slant_flat','play_action','play_action_control','slant_flat_double_primary'];
let replay=null;
let mode='action',trace=null,control=null,request=0,playing=false,time=0,last=0,worker=null,renderer=null,renderRecord=null,bounds=null,detailKey=null,auditIndex=new Map(),lastEventIndex=-1;
const show=(id,v)=>ui[id].hidden=!v,fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):'—';
function selectMode(next){
 mode=next;replay=null;renderRecord=null;if(renderer){renderer.setRoster([]);renderer.clearTrail();renderer.ball.visible=false;renderer.render();}request++;worker?.terminate();worker=null;trace=control=null;playing=false;time=0;ui.run.disabled=false;
 ui['action-tab'].setAttribute('aria-pressed',String(mode==='action'));ui['play-tab'].setAttribute('aria-pressed',String(mode==='play'));ui['progression-tab'].setAttribute('aria-pressed',String(mode==='progression'));
 ui.concept.replaceChildren(...(mode==='action'?[...CASES,...CONTACT_CASES]:mode==='progression'?progressionConcepts:playConcepts).map(c=>new Option(name(c),c)));
 ui.concept.value=mode==='action'?'prepared_throw':'slant_flat';
 for(const id of ['shell-wrap','awr-wrap','tha-wrap'])show(id,mode!=='action');show('hz-wrap',mode==='action');
 ui['compare-label'].textContent=mode==='action'?'Compare instantaneous throw':'Compare frozen unified V0';ui.run.textContent=mode==='action'?'Run action':'Snap play';
 syncCompare();ui.notice.textContent=mode==='progression'?'QB progression research: actual delivered perception and decisions; FTN calibration not yet verified.':'Choose a fixture and run the actual engine.';ui.result.textContent='No trace';ui.metrics.replaceChildren();ui.events.replaceChildren();ui.actor.replaceChildren();ui['actor-detail'].textContent=ui.perception.textContent='—';ui.comparison.textContent='Enable comparison before running.';ui['scenario-title'].textContent='Awaiting trace';
 for(const id of ['toggle','step','scrub','actor','download'])ui[id].disabled=true;ui.time.textContent='0.000 s';
 draw(0);
}
ui['action-tab'].onclick=()=>selectMode('action');ui['play-tab'].onclick=()=>selectMode('play');ui['progression-tab'].onclick=()=>selectMode('progression');
const frameAt=(tr,t)=>{let lo=0,hi=tr.frames.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(tr.frames[mid].t<=t+1e-9)lo=mid;else hi=mid-1;}return lo;};
const end=()=>trace?.frames.at(-1)?.t??0;
const start=()=>trace?.frames[0]?.t??0;
const isContact=()=>mode==='action'&&CONTACT_CASES.includes(ui.concept.value);
const resultLabel=tr=>tr.result?name(tr.result.event)+' · '+fmt(tr.result.yards_gained)+' yd':'FAILED · '+(tr.failure?.reason??'unresolved');
function setText(el,value){if(el.textContent!==value)el.textContent=value;}
function details(){
 const index=frameAt(trace,time),f=trace.frames[index],key=index+':'+ui.actor.value;
 setText(ui.toggle,playing?'Pause':time>=end()?'Replay':'Play');
 if(trace.kind==='contact')setText(ui.result,contactResultVisible(trace,time)?resultLabel(trace):'In progress · result pending');
 if(key===detailKey)return;detailKey=key;
 const p=f.players.find(p=>p.id===ui.actor.value);
 if(p)setText(ui['actor-detail'],JSON.stringify({slot:p.slot,position_m:p.p,velocity_mps:p.v,heading_rad:p.h,gaze_rad:p.gaze,has_ball:p.hasBall,assignment:p.assignment,decision:p.decision,phase:f.phase,ball:f.ball,hand:f.hand},null,2));
 const rows=auditIndex.get(ui.actor.value)??[];
 const types=['qb_progression','qb_pressure_cue','qb_pocket_move','qb_release_ready','local_possession_recognition','local_role_dispatch'];
 const latest=types.flatMap(type=>{const row=rows.findLast(a=>a.type===type&&a.t<=f.t+1e-9);return row?[row]:[];});
 setText(ui.perception,latest.length?JSON.stringify(latest,null,2):'No delivered decision record at this frame (action fixtures are commanded, not autonomous).');
 setText(ui.time,fmt(f.t,3)+' s');ui.scrub.value=String(index);
 for(const b of ui.events.children)b.classList.toggle('future',Number(b.dataset.t)>f.t+1e-9);
}
function metric(label,value){const box=document.createElement('div');box.className='metric';const small=document.createElement('small'),b=document.createElement('b');small.textContent=label;b.textContent=value;box.append(small,b);return box;}
function load(data){
 trace=data.primary;replay=packLabReplay(trace);control=data.comparison;time=start();playing=false;renderRecord=null;detailKey=null;auditIndex=new Map();
 for(const row of trace.audit??[]){const rows=auditIndex.get(row.player_id)??[];rows.push(row);auditIndex.set(row.player_id,rows);}
 const pts=trace.frames.flatMap(f=>[...f.players.map(p=>p.p),f.ball]);
 if(control)for(const f of control.frames)pts.push(f.ball,...f.players.map(p=>p.p));
 bounds=pts.reduce((b,p)=>({minX:Math.min(b.minX,p.x/YD-3),maxX:Math.max(b.maxX,p.x/YD+3),minY:Math.min(b.minY,p.y/YD-3),maxY:Math.max(b.maxY,p.y/YD+3)}),{minX:trace.los-3,maxX:trace.los+3,minY:Infinity,maxY:-Infinity});
 ui['scenario-title'].textContent=name(trace.name)+' · '+trace.engine;
 ui.result.textContent=(trace.kind==='play'||trace.kind==='contact')?(trace.result?name(trace.result.event)+' · '+fmt(trace.result.yards_gained)+' yd': 'FAILED · '+(trace.failure?.reason??'unresolved')):(trace.errors.length?'Fixture failed: '+trace.errors.join(', '):'Numerical fixture passed');
 ui.metrics.replaceChildren(...[metric('Trace duration',fmt(end(),3)+' s'),metric('Players',String(trace.roster.length)),metric('Frames',String(trace.frames.length)),metric('Release',fmt(trace.metrics?.release_s??trace.events.find(e=>e.type==='throw')?.t,3)+' s'),metric('Peak QB speed',fmt(trace.metrics?.peak_speed_mps??Math.max(...trace.frames.map(f=>{const p=f.players.find(p=>p.slot==='QB');return p?Math.hypot(p.v.x,p.v.y):0;})))+' m/s'),metric('Validation',trace.errors.length?'Failed':'Numerical pass')]);
 ui.actor.replaceChildren(...trace.roster.map(p=>new Option(p.team+' '+p.slot,p.id)));ui.actor.value=trace.roster.find(p=>p.slot==='QB')?.id??trace.roster[0].id;
 ui.events.replaceChildren(...trace.events.filter(e=>!['decision','assignment_executed'].includes(e.type)).map(e=>{const b=document.createElement('button');b.dataset.t=String(e.t);b.textContent=fmt(e.t,3)+'  '+name(e.type)+'  '+(e.target_id??e.player_id??e.by??e.reason??'');b.onclick=()=>{playing=false;time=Math.max(start(),Math.min(end(),e.t));if(trace.kind==='contact'&&['catch','interception','pass_deflected'].includes(e.type)){const actor=e.player_id??e.by;if(trace.roster.some(p=>p.id===actor)){ui.actor.value=actor;renderer?.select(actor);}}draw(0);details();};return b;}));
 ui.comparison.textContent=data.comparisonError??(control?control.engine+' · '+name(control.name)+' · '+(control.result?name(control.result.event)+' '+fmt(control.result.yards_gained)+' yd':'duration '+fmt(control.frames.at(-1).t,3)+' s')+' · release '+fmt(control.metrics?.release_s??control.events.find(e=>e.type==='throw')?.t,3)+' s':'No comparison requested');
 ui.notice.textContent='Engine trace ready. '+(mode==='progression'?'FTN calibration unverified. ':'')+(trace.errors.length?'Failed validation retained.':'Replay from any recorded frame.');
 ui.scrub.max=String(trace.frames.length-1);for(const id of ['toggle','step','scrub','actor','download'])ui[id].disabled=false;
 if(ui.view.value==='3d')setup3d();draw(0);details();
}
function syncCompare(){
 const contact=isContact();show('contact-wrap',contact);show('hz-wrap',mode==='action'&&!contact);
 ui['compare-label'].textContent=contact?'Compare other contact arm':mode==='action'?'Compare instantaneous throw':'Compare frozen unified V0';
 const available=contact||(mode!=='action'?!['play_action'].includes(ui.concept.value):['instant_throw','prepared_throw'].includes(ui.concept.value));ui.compare.disabled=!available;if(!available)ui.compare.checked=false;
}
ui.concept.onchange=()=>{if(isContact()){ui.seed.value='300025';ui.direction.value='1';ui.side.value='right';ui.compare.checked=true;}syncCompare();};
ui['contact-fixes'].onchange=()=>{if(isContact()&&!ui.run.disabled)ui.run.click();};
ui.run.onclick=async()=>{
 const id=++request;worker?.terminate();worker=null;
 const input={id,kind:isContact()?'contact':mode==='action'?'action':'play',contactFixes:ui['contact-fixes'].checked,concept:ui.concept.value,shell:ui.shell.value,dir:Number(ui.direction.value),side:ui.side.value,seed:Number(ui.seed.value),hz:Number(ui.hz.value),awr:Number(ui.awr.value),tha:Number(ui.tha.value),compare:ui.compare.checked};
 ui.run.disabled=true;playing=false;ui.notice.textContent='Executing engine…';
 let finished=false,timer;
 const finish=data=>{
  if(id!==request||finished)return;finished=true;clearTimeout(timer);worker?.terminate();worker=null;ui.run.disabled=false;
  if(data.error){ui.notice.textContent=data.error;return;}
  try{load(data);}catch(e){ui.notice.textContent='Trace display failed: '+String(e.stack??e);}
 };
 let fallbackStarted=false;
 const fallback=async reason=>{
  if(id!==request||finished||fallbackStarted)return;fallbackStarted=true;clearTimeout(timer);worker?.terminate();worker=null;
  ui.notice.textContent='Worker unavailable ('+reason+'); executing the same engine in this page…';
  try{
   const {executeResearchLab}=await import('./research-lab-runtime.js');
   await new Promise(resolve=>setTimeout(resolve,0));
   if(id!==request)return;
   const data=executeResearchLab(input);finish(data);
   if(id===request&&finished&&!data.error&&ui.notice.textContent.startsWith('Engine trace ready.'))ui.notice.textContent+=' Direct execution (worker unavailable).';
  }catch(e){finish({error:'Engine load/execution failed: '+String(e.stack??e)+'; worker: '+reason});}
 };
 try{
  worker=new Worker(new URL('./research-lab-worker.js',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{if(data.id===id)finish(data);};
  worker.onerror=e=>{e.preventDefault?.();fallback(e.message||e.error?.message||'module worker startup error (no detail provided)');};
  worker.onmessageerror=()=>fallback('worker message could not be decoded');
  timer=setTimeout(()=>fallback('worker did not respond within 30 seconds'),30000);
  worker.postMessage(input);
 }catch(e){fallback(String(e.message??e));}
};
const ctx=ui.field.getContext('2d');
function draw2d(){
 const rect=ui.field.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const w=Math.round(rect.width*devicePixelRatio),h=Math.round(rect.height*devicePixelRatio);
 if(ui.field.width!==w||ui.field.height!==h){ui.field.width=w;ui.field.height=h;}
 ctx.fillStyle='#16482f';ctx.fillRect(0,0,w,h);if(!trace)return;
 const f=trace.frames[frameAt(trace,time)],{minX,maxX,minY,maxY}=bounds;
 const scale=Math.min((w-30)/(maxX-minX),(h-30)/(maxY-minY)),x=v=>(v/YD-(minX+maxX)/2)*scale+w/2,y=v=>(v/YD-(minY+maxY)/2)*scale+h/2;
 ctx.lineWidth=1*devicePixelRatio;ctx.font=11*devicePixelRatio+'px system-ui';
 for(let line=Math.floor(minX/5)*5;line<=maxX;line+=5){ctx.strokeStyle=line===trace.los?'#84cfff':'#ffffff30';ctx.beginPath();ctx.moveTo(x(line*YD),0);ctx.lineTo(x(line*YD),h);ctx.stroke();ctx.fillStyle='#ffffffa0';ctx.fillText(String(line),x(line*YD)+3,14*devicePixelRatio);}
 ctx.strokeStyle='#84cfff';ctx.beginPath();ctx.moveTo(x(trace.los*YD),0);ctx.lineTo(x(trace.los*YD),h);ctx.stroke();
 const path=(tr,id,dashed,color)=>{ctx.strokeStyle=color;ctx.setLineDash(dashed?[6,5]:[]);ctx.beginPath();let first=true;for(const q of tr.frames){if(q.t>time+1e-9)break;const p=id==='ball'?q.ball:q.players.find(p=>p.id===id)?.p;if(!p)continue;first?ctx.moveTo(x(p.x),y(p.y)):ctx.lineTo(x(p.x),y(p.y));first=false;}ctx.stroke();ctx.setLineDash([]);};
 path(trace,ui.actor.value,false,'#b8e67b');path(trace,'ball',false,'#ffd36a');if(control){path(control,'ball',true,'#f5e7b1');const cq=control.roster.find(p=>p.slot==='QB');if(cq)path(control,cq.id,true,'#96caff');}
 const radius=Math.max(6*devicePixelRatio,Math.min(12*devicePixelRatio,.42*scale));
 for(const p of f.players){ctx.fillStyle=p.team==='O'?'#dceef8':'#e89d70';ctx.strokeStyle=p.id===ui.actor.value?'#b8e67b':'#17212b';ctx.lineWidth=p.id===ui.actor.value?3*devicePixelRatio:1*devicePixelRatio;ctx.beginPath();ctx.arc(x(p.p.x),y(p.p.y),radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#192630';ctx.beginPath();ctx.moveTo(x(p.p.x),y(p.p.y));ctx.lineTo(x(p.p.x)+Math.cos(p.h)*radius,y(p.p.y)+Math.sin(p.h)*radius);ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(p.slot,x(p.p.x)+radius+2,y(p.p.y)-radius);}
 ctx.fillStyle='#ffd36a';ctx.beginPath();ctx.arc(x(f.ball.x),y(f.ball.y),4.5*devicePixelRatio,0,Math.PI*2);ctx.fill();ctx.fillText('z '+fmt(f.ball.z)+' m',x(f.ball.x)+8,y(f.ball.y)+14);
}
async function setup3d(){
 const active=trace;if(!active)return;
 try{
  if(!renderer){const {Renderer}=await import('./render.js');if(trace!==active)return;
   renderer=new Renderer(ui.field3d,labGame(),{displayFont:'"Saira Condensed", "Arial Narrow", sans-serif'});
  }
  if(trace!==active)return;renderer.game.players=labGame(trace.roster).players;renderer.setRoster(trace.roster);renderer.ball.visible=true;renderer.setLines(trace.los,null);renderer.setCamera(ui.camera.value);renderer.select(ui.actor.value);renderer.resize();renderer.clearTrail();renderRecord=active;draw(0);
 }catch(e){ui.notice.textContent='3D unavailable: '+e.message+'; tactical trace remains available.';ui.view.value='top';show('field',true);show('field3d',false);show('camera-wrap',false);}
}
function draw(dt){
 if(ui.view.value==='top'){draw2d();return;}
 if(!trace||!renderer||renderRecord!==trace)return;
 const index=frameAt(trace,time);
 renderer.draw(replay,trace.kind==='contact'?time:index/replay.hz,0);renderer.clearTrail();renderer.updateCamera(dt||.05,{dir:trace.dir});renderer.render();
  if(trace.kind==='contact'){ui.field3d.dataset.contactArm=trace.contactFixes?'on':'off';ui.field3d.dataset.contactTime=String(time);}else{delete ui.field3d.dataset.contactArm;delete ui.field3d.dataset.contactTime;}
}
ui.view.onchange=()=>{const three=ui.view.value==='3d';show('field',!three);show('field3d',three);show('camera-wrap',three);if(three)setup3d();else draw(0);};
ui.camera.onchange=()=>renderer?.setCamera(ui.camera.value);
ui.actor.onchange=()=>{renderer?.select(ui.actor.value);draw(0);if(trace)details();};
ui.toggle.onclick=()=>{if(!trace)return;if(time>=end())time=start();playing=!playing;details();};
ui.step.onclick=()=>{if(!trace)return;playing=false;time=trace.frames[Math.min(trace.frames.length-1,frameAt(trace,time)+1)].t;renderer?.clearTrail();draw(0);details();};
ui.scrub.oninput=()=>{if(!trace)return;playing=false;time=trace.frames[Number(ui.scrub.value)].t;renderer?.clearTrail();draw(0);details();};
ui.download.onclick=()=>{if(!trace)return;const u=URL.createObjectURL(new Blob([JSON.stringify({trace,control})],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=trace.name+'-trace.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
// Observe the fixed stage container, never a live-text element or a canvas
// whose intrinsic buffer size is itself updated by the renderer.
let viewSize='';new ResizeObserver(entries=>{const {width,height}=entries[0].contentRect,key=width+':'+height;if(key===viewSize)return;viewSize=key;if(ui.view.value==='3d')renderer?.resize();draw(0);}).observe(document.querySelector('.viewport'));
function animate(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;const wasPlaying=playing;if(trace&&playing){time=Math.min(end(),time+dt*Number(ui.speed.value));if(time>=end())playing=false;details();}if(wasPlaying||ui.view.value==='3d')draw(dt);requestAnimationFrame(animate);}
selectMode(location.hash==='#progression'?'progression':location.hash==='#play'?'play':'action');ui.view.onchange();requestAnimationFrame(animate);
