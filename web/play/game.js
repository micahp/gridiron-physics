// The original consumer play.html shell. The engine owns every live outcome.
import { MeshScene } from './visual.js';
import { Input } from './input.js';
import { clubs } from './clubs.js';
import { match, settle, tickBetween, timeout, liveClock, resolveToss, chooseTry, cpuTry, cpuTimeout, CPU_TEAM } from './rules.js';
const $=id=>document.getElementById(id);
const ORD=['','1st','2nd','3rd','4th'];
// Receiver buttons on the right edge, matched by floating labels on the field.
const RECV=['A','B','X','Y','Z'];
// Kicks the human receives: the returner takes the stick.
const humanReturn=job=>!!job&&['kickoff','safety_kick','punt'].includes(job.kick)&&job.m.side===1;
const OFF=[
 ['Inside zone','inside_zone','M36 33L36 20 13 4'],
 ['Power right','power_o','M34 33Q55 30 55 4 M15 20Q37 24 48 10'],
 ['Slants','slant_flat','M5 26V16L25 4 M62 26V16L42 4 M46 26L64 20'],
 ['Curls','curls','M7 25V4L15 12 M60 25V4L52 12 M42 25V5L34 12'],
 ['Verticals','four_verticals','M7 26V3 M60 26V3 M25 26V3 M43 26V3'],
 ['Mesh','mesh','M6 26L20 13H60 M62 26L43 18H7']
];
const DEF=[
 ['Man','man','M7 8V25 M56 8V25 M40 8V25'],
 ['Zone','zone','M5 12Q16 3 28 12 M36 12Q50 3 62 12'],
 ['Man blitz','man_blitz','M7 8V25 M56 8V25 M31 5L35 31'],
 ['Zone blitz','zone_blitz','M5 12Q16 3 28 12 M36 12Q50 3 62 12 M25 9L34 31']
];
const KICK={kickoff:'Kickoff',safety_kick:'Safety free kick',xp:'Extra point',two:'Two-point try',fg:'Field goal',punt:'Punt'};
const fmt=n=>{const t=Math.max(0,Math.ceil(n));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
const safeText=s=>String(s).replace(/[&<>"]/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[v]);
const SOUND={snap:'snap.ogg',whistle:'whistle.ogg',bigcheer:'crowd-big-cheer.ogg',bed:'stadium-bed.ogg'};
let audio,buffers={},bed;
function sound(name,gain=.6,loop=false){
  if(!audio||!buffers[name])return;
  const src=audio.createBufferSource(),vol=audio.createGain();
  src.buffer=buffers[name];src.loop=loop;vol.gain.value=gain;src.connect(vol).connect(audio.destination);src.start();
  if(loop)bed=src;
}
async function initAudio(){
  try{
    if(audio){await audio.resume();return;}
    audio=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();
    await Promise.all(Object.entries(SOUND).map(async([k,v])=>{
      const r=await fetch('web/audio/'+v);if(!r.ok)return;
      buffers[k]=await audio.decodeAudioData(await r.arrayBuffer());
    }));
    if(!bed)sound('bed',.18,true);
  }catch{}
}
const diagram=path=>'<svg viewBox="0 0 68 36"><path stroke="#8694ac" stroke-dasharray="3 3" d="M0 24H68" fill="none"/><path stroke="#f5d33a" stroke-width="2.5" fill="none" d="'+path+'"/><circle cx="34" cy="28" r="3" fill="white"/></svg>';
export class Game {
  constructor(){
    this.view=new MeshScene($('view'));this.input=new Input($('hud'));
    this.phase='title';this.teams=[0,1];this.length=240;this.m=match(this.length);
    this.clockAt=performance.now();this.renderAt=0;this.liveTime=0;this.routes=[];this.job=null;this.worker=null;
    this.seedParam=new URLSearchParams(location.search).get('seed');this.sequence=Number(this.seedParam)>>>0;
    this.buttons={hike:$('b-hike'),sprint:$('b-sprint'),juke:$('b-juke'),stiff:$('b-stiff')};
    for(const [name,b] of Object.entries(this.buttons))this.input.bindButton(b,name,{hold:name==='sprint'});
    const opts=clubs.map((c,i)=>'<option value="'+i+'">'+safeText(c[0]+' '+c[1])+'</option>').join('');
    $('home-team').innerHTML=$('away-team').innerHTML=opts;$('home-team').value='0';$('away-team').value='1';
    for(const id of ['home-team','away-team'])$(id).onchange=()=>{
      const other=$(id==='home-team'?'away-team':'home-team');
      if($(id).value===other.value)other.value=String((+other.value+1)%clubs.length);
    };
    $('go').disabled=false;$('go').textContent='KICK IT OFF';
    $('go').onclick=()=>{initAudio();this.teams=[+$('home-team').value,+$('away-team').value];this.length=+$('quarter-length').value;this.start();};
    $('timeout').onclick=()=>{this.advanceClock(performance.now());if(['playcall','presnap','dead'].includes(this.phase)&&timeout(this.m,0)){this.toast('Timeout · '+this.m.timeouts[0]+' remaining');this.board();}};
    $('pause').onclick=()=>this.pause();
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(this.phase==='paused')this.resume();else this.pause();}});
    document.addEventListener('visibilitychange',()=>{this.clockAt=performance.now();if(document.hidden)this.pause();});
    $('stamp').textContent='Shared engine · play.html';
    this.setPhase('title');this.frame=this.frame.bind(this);requestAnimationFrame(this.frame);
  }
  get score(){return {home:this.m.score[0],away:this.m.score[1]};}
  get clock(){return this.m.clock;}
  get quarter(){return this.m.q;}
  get drive(){return {los:this.m.x,down:this.m.down,toGo:this.m.line-this.m.x};}
  random(){
    if(this.seedParam===null)return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
    this.sequence=(Math.imul(this.sequence,1664525)+1013904223)>>>0;return this.sequence/4294967296;
  }
  pick(a){return a[Math.floor(this.random()*a.length)];}
  setPhase(p){
    this.phase=p;this.clockAt=performance.now();
    $('game-tools').hidden=['title','final','paused'].includes(p);
    $('bug').hidden=p==='title';this.input.clear();
    if(!['presnap','live'].includes(p)){this.input.held.delete('sprint');$('bubs').replaceChildren();}
    this.returning=humanReturn(this.job);
    this.input.stickZone.hidden=!['presnap','live'].includes(p)||!!this.job?.kick&&!this.returning;
    for(const b of Object.values(this.buttons))b.classList.add('hide');
    if(p==='presnap'){this.buttons.hike.textContent=this.job?.kick?'KICK':'SNAP';this.buttons.hike.classList.remove('hide');}
    if(p==='live'&&(!this.job?.kick||this.returning))this.liveButtons();
    this.board();
  }
  // Only actions the shared engine consumes get a button. Juke, stiff arm,
  // dive and tackle requests wait for engine intents (spec REQ: no button
  // until integrated); sprint is also automatic near full stick.
  liveButtons(){
    this.buttons.sprint.classList.remove('hide');this.buttons.juke.classList.add('hide');
    if(this.returning){
      this.buttons.stiff.textContent='FAIR CATCH';
      this.buttons.stiff.classList.toggle('hide',this.job.kick!=='punt'||this.caught);
      return;
    }
    this.buttons.stiff.textContent='SWITCH';this.buttons.stiff.classList.toggle('hide',!this.defending);
  }
  board(){
    const m=this.m,live=this.phase==='live'||(this.phase==='paused'&&this.pausedPhase==='live');
    const t=live?liveClock(m,this.liveTime,this.job?.kick,this.kickTiming):m.clock;
    $('hs').textContent=m.score[0];$('as').textContent=m.score[1];
    $('hn').textContent=clubs[this.teams[0]][2];$('an').textContent=clubs[this.teams[1]][2];
    $('qt').firstChild.nodeValue=(m.q===5?'OT':'Q'+m.q)+' ';
    $('game-clock').textContent=fmt(t);
    const play=!live&&!m.break&&m.playClock!==null?String(Math.ceil(m.playClock)).padStart(2,'0'):'—';
    $('play-clock').textContent=play;$('play-clock').classList.toggle('urgent',play!=='—'&&+play<=5);
    $('dd').textContent=m.tossPending?'Coin toss':m.pending?KICK[m.pending]:ORD[m.down]+' & '+(m.line>=100?'Goal':Math.max(1,Math.ceil(m.line-m.x)));
    $('bo').textContent=(m.x<50?'OWN ':m.x>50?'OPP ':'')+(m.x===50?'50':Math.round(Math.min(m.x,100-m.x)));
    $('bug').querySelector('.home').classList.toggle('possession',m.side===0);
    $('bug').querySelector('.away').classList.toggle('possession',m.side===1);
    $('timeout').hidden=!!m.break||!!m.pending||m.tossPending||!['playcall','presnap','dead'].includes(this.phase);
    $('timeout').textContent='TO '+m.timeouts[0];$('timeout').disabled=!m.timeouts[0];
    $('pause').hidden=!['playcall','presnap','live','dead'].includes(this.phase);
  }
  stopWorker(){this.worker?.terminate();this.worker=null;this.job=null;this.routes=[];}
  start(){
    this.stopWorker();this.m=match(this.length,'toss');this.plays=[];this.liveTime=0;this.kickTiming=null;this.lastResult=null;this.resultLabel='';
    this.view.setTeams(this.teams);this.view.select(null);
    const root=document.documentElement.style;
    root.setProperty('--home',clubs[this.teams[0]][3]);root.setProperty('--homeAlt',clubs[this.teams[0]][4]);
    root.setProperty('--away',clubs[this.teams[1]][3]);root.setProperty('--awayAlt',clubs[this.teams[1]][4]);
    $('title').classList.add('off');$('final').classList.add('off');$('rotate').classList.add('on');
    setTimeout(()=>$('rotate').classList.remove('on'),6000);this.showCalls();
  }
  menu(){
    this.stopWorker();this.callPanel();$('final').classList.add('off');$('title').classList.remove('off');this.setPhase('title');
  }
  callPanel(items=[],message='',meter=false){
    const root=$('call');root.replaceChildren();
    if(message){const label=document.createElement('div');label.className='result';label.textContent=message;root.append(label);}
    if(meter){const el=document.createElement('meter');el.min=0;el.max=1;el.value=0;root.append(el);}
    for(const item of items){
      const b=document.createElement('button');b.className=item.path?'card':item.primary?'action':'card alt';
      if(item.path)b.innerHTML='<b>'+safeText(item.label)+'</b>'+diagram(item.path);else b.textContent=item.label;
      b.addEventListener('click',()=>item.action());root.append(b);
    }
    root.classList.toggle('on',!!(items.length||message||meter));
  }
  showCalls(){
    this.liveTime=0;this.m.break='';this.job=null;this.routes=[];this.view.select(null);this.setPhase('playcall');
    const m=this.m,items=[];
    const select=(concept,shell,side,kick=null)=>()=>this.prepare(concept,shell,side,kick);
    if(m.tossPending){this.showToss();return;}
    if(m.pending==='xp'&&!m.side){
      this.callPanel([{label:'Extra point',primary:true,action:select('inside_zone','man','right','xp')},
        {label:'Go for two',action:()=>{if(this.phase!=='playcall')return;this.advanceClock(performance.now());if(this.phase!=='playcall'||this.m.pending!=='xp')return;chooseTry(this.m,'two');this.board();this.showCalls();}}],
        clubs[this.teams[0]][2]+' · TRY');return;
    }
    if(m.pending&&m.pending!=='two'){
      items.push({label:(m.side?'Watch ':'')+KICK[m.pending],primary:true,action:select('inside_zone','man','right',m.pending)});
      this.callPanel(items,clubs[this.teams[m.side]][2]+' · '+KICK[m.pending]);return;
    }
    if(m.side&&m.down===4&&!m.pending){
      const kick=m.x>=54?'fg':'punt';
      this.callPanel([{label:'Watch '+KICK[kick].toLowerCase(),primary:true,action:select('inside_zone','man','right',kick)}],'CPU special teams');return;
    }
    if(m.side){
      const attack=this.pick(m.down>=3&&m.line-m.x>4?OFF.slice(2):OFF);
      for(const [label,shell,path] of DEF)items.push({label,path,action:select(attack[1],shell,attack[1]==='power_o'?'left':'right')});
    }else{
      for(const [label,concept,path] of OFF)items.push({label,path,action:()=>this.prepare(concept,this.pick(DEF)[1],concept==='power_o'?'left':'right',null)});
      if(!m.pending)items.push({label:'Punt',action:select('inside_zone','man','right','punt')});
      if(!m.pending&&m.x>=53)items.push({label:'Field goal · '+Math.round(117-m.x)+' yd',action:select('inside_zone','man','right','fg')});
    }
    this.callPanel(items,(m.pending==='two'?'TWO-POINT TRY · ':'')+(m.side?'CHOOSE DEFENSE':'CHOOSE OFFENSE'));
  }
  // Coin toss: the player calls it; the winner receives or defers. The CPU
  // defers at the opening toss and receives in overtime.
  showToss(){
    const m=this.m,ot=m.q===5;
    const call=side=>()=>{
      if(this.phase!=='playcall'||!this.m.tossPending)return;
      const coin=this.random()<.5?'Heads':'Tails',won=coin===side;
      if(!won){resolveToss(m,CPU_TEAM,ot?'receive':'kick');this.toast(coin+' · CPU '+(ot?'receives':'defers'));this.board();this.showCalls();return;}
      const pick=choice=>()=>{if(this.phase!=='playcall'||!this.m.tossPending)return;resolveToss(m,0,choice);this.board();this.showCalls();};
      this.callPanel([{label:'Receive',primary:true,action:pick('receive')},{label:'Kick',action:pick('kick')}],coin+' · you won the toss');
    };
    this.callPanel([{label:'Heads',primary:true,action:call('Heads')},{label:'Tails',action:call('Tails')}],(ot?'OVERTIME · ':'')+'COIN TOSS · CALL IT');
  }
  prepare(concept,shell,side,kick){
    if(this.phase!=='playcall')return;
    this.advanceClock(performance.now());if(this.phase!=='playcall')return;
    this.routes=[];this.liveTime=0;this.kickTiming=null;this.power=0;this.selected=null;this.caught=false;
    this.job={type:'prepare',m:{...this.m},teams:this.teams,concept,shell,side,kick,seed:Math.floor(this.random()*4294967296)};
    this.worker??=new Worker(new URL('./live.js',import.meta.url),{type:'module'});
    const job=this.job,worker=this.worker;
    this.setPhase('loading');this.callPanel([],'Breaking huddle…');
    worker.onmessage=({data:d})=>{
      if(worker!==this.worker||job!==this.job||d.seed!==job.seed)return;
      try{this.onMessage(d);}catch(e){this.fail(e);}
    };
    worker.onerror=e=>{if(worker===this.worker)this.fail(e.message);};worker.postMessage(job);
  }
  onMessage(d){
    if(d.type==='error'){this.fail(d.message);return;}
    if(d.type==='ready'){
      const kind=this.job.kick||(['inside_zone','power_o'].includes(this.job.concept)?'run':'pass');
      this.view.prepare(d.roster,d.info,d.frame,this.job.m,kind,d.hz||30);
      // Face the return: the camera turns around so stick up is upfield.
      if(humanReturn(this.job)){this.view.dir=-this.job.m.dir;this.view.draw(0,'presnap',true);}
      this.defending=!!this.job.m.side;this.routes=this.defending?[]:d.routes;this.selected=d.id;
      this.view.select(d.id);this.showReady();return;
    }
    if(d.type==='motion'){
      this.view.phase='live';for(const f of d.frames)this.view.apply(f);
      this.liveTime=d.time;this.kickTiming=d.kickTiming??this.kickTiming;this.selected=d.id;this.view.select(d.id);
      if(d.air||d.carry)this.routes=[];
      if(d.owner&&!this.job.kick){this.defending=d.owner!==(this.job.m.side?'D':'O');if(this.phase==='live')this.liveButtons();}
      if(this.returning&&!this.caught&&d.frames.some(f=>f.some((v,i)=>i%6===5&&i<f.length-6&&v))){this.caught=true;if(this.phase==='live')this.liveButtons();}
      this.board();return;
    }
    if(d.type==='end')this.end(d);
  }
  showReady(){
    this.readyAt=performance.now();this.setPhase('presnap');
    const kick=this.job.kick;
    const label=kick?(this.m.side?'CPU '+KICK[kick]+(humanReturn(this.job)?' · steer the returner'+(kick==='punt'?' · fair catch while the ball is up':''):''):'Time the kick near full power'):this.m.side?'Switch defenders · steer to the carrier':this.routes.length?'Choose a receiver after the snap':'Automatic handoff · steer the runner';
    this.callPanel([{label:'Change play',action:()=>{this.stopWorker();this.showCalls();}}],label,!!kick&&!this.m.side);
  }
  go(){
    if(this.phase!=='presnap')return;
    this.advanceClock(performance.now());if(this.phase!=='presnap')return;
    this.liveTime=0;this.lastKey='';this.setPhase('live');this.callPanel();this.view.phase='live';sound('snap');
    this.worker.postMessage({type:'go',clock:Math.ceil(this.m.clock),power:this.m.side ? .9+this.random()*.1 : this.power});
  }
  send(input){if(this.phase==='live'&&this.worker)this.worker.postMessage({type:'input',input,stamp:performance.now()});}
  liveInput(){
    if(this.job.kick&&!this.returning)return;
    const st=this.input.stick,auto=Math.hypot(st.x,st.y)>.88;
    const s={x:st.x,y:st.y,sprint:this.input.held.has('sprint')||auto},key=JSON.stringify(s);
    if(key!==this.lastKey){this.lastKey=key;this.send(s);}
    this.input.take('juke');
    if(this.returning){
      if(this.input.take('stiff')&&this.job.kick==='punt'&&!this.caught)this.send({fairCatch:true});
      return;
    }
    if(this.input.take('stiff')&&this.defending)this.send({change:true});
    this.routes.forEach((id,i)=>{if(this.input.take('throw'+i))this.send({target:id});});
  }
  bubbles(){
    const root=$('bubs'),routes=this.phase==='live'&&!this.defending?this.routes:[];
    const edge=$('recv');
    if(edge&&edge.childElementCount!==routes.length){
      edge.replaceChildren();routes.forEach((id,i)=>{
        const b=document.createElement('button');b.className='rbtn';b.textContent=RECV[i]??String(i+1);
        b.setAttribute('aria-label','Throw to '+id.split('.').at(-1));b.dataset.receiver=id;
        b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.send({target:id});});edge.append(b);
      });
    }
    if(!routes.length){if(root.childElementCount)root.replaceChildren();return;}
    if(root.childElementCount!==routes.length){
      root.replaceChildren();routes.forEach((id,i)=>{
        const b=document.createElement('button');b.className='bub';b.setAttribute('aria-label','Throw to '+id.split('.').at(-1));b.textContent=RECV[i]??String(i+1);
        const small=document.createElement('small');small.textContent=id.split('.').at(-1);b.append(small);
        b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.send({target:id});});root.append(b);
      });
    }
    routes.forEach((id,i)=>{const p=this.view.project(id),el=root.children[i];el.style.display=p?.visible?'flex':'none';if(p){el.style.left=p.x+'px';el.style.top=p.y+'px';}});
  }
  end(d){
    const wasPaused=this.phase==='paused'&&this.pausedPhase==='live';
    if(this.phase!=='live'&&!wasPaused)return;
    const before=this.m.score.join();this.lastResult=d;this.liveTime=0;this.routes=[];
    // Gate A audit trail: which shared executor decided each settled play.
    this.plays.push({executorId:d.executorId??null,kick:this.job?.kick??null,concept:this.job?.kick?null:this.job?.concept,offense:this.job?.m.side,reason:d.terminal?.reason??d.failure?.reason??null});
    this.resultLabel=settle(this.m,d);this.view.select(null);sound('whistle',.5);
    if(this.m.pending==='xp'&&this.m.side===CPU_TEAM&&!this.m.break){chooseTry(this.m,cpuTry(this.m));if(this.m.pending==='two')this.resultLabel+=' · CPU goes for two';}
    else if(cpuTimeout(this.m))this.resultLabel+=' · CPU timeout';
    if(this.m.score.join()!==before)sound('bigcheer',.8);
    if(wasPaused){this.pausedPhase='dead';this.board();}else this.showDead();
  }
  showDead(){
    this.setPhase('dead');
    this.callPanel([{label:this.m.break||'Next play',primary:true,action:()=>this.m.break?this.showBreak():this.showCalls()}],this.resultLabel);
  }
  showBreak(){
    this.stopWorker();this.callPanel();const final=this.m.break==='Final';this.setPhase(final?'final':'break');
    const score=this.m.score,headline=final?(score[0]===score[1]?'TIE GAME':score[0]>score[1]?'YOU WIN':'YOU LOSE'):this.m.break.toUpperCase();
    this.overlay(headline,clubs[this.teams[0]][2]+' '+score[0]+' · '+clubs[this.teams[1]][2]+' '+score[1],
      final?[['PLAY AGAIN',()=>this.start()],['MENU',()=>this.menu()]]:[['CONTINUE',()=>{$('final').classList.add('off');this.showCalls();}]]);
  }
  overlay(title,body,buttons){
    const root=$('final');root.replaceChildren();
    const h=document.createElement('h1');h.textContent=title;
    const p=document.createElement('p');p.style.font='800 32px var(--f-display)';p.style.color='#fff';p.textContent=body;root.append(h,p);
    buttons.forEach(([name,fn],i)=>{const b=document.createElement('button');b.className='go'+(i?' secondary':'');b.textContent=name;b.onclick=fn;root.append(b);});
    root.classList.remove('off');
  }
  pause(){
    if(!['playcall','presnap','live','dead'].includes(this.phase))return;
    this.advanceClock(performance.now());if(!['playcall','presnap','live','dead'].includes(this.phase))return;
    this.pausedPhase=this.phase;if(this.phase==='live')this.worker?.postMessage({type:'pause'});
    this.setPhase('paused');this.overlay('PAUSED',fmt(this.m.clock)+' · '+(this.m.q===5?'OT':'Q'+this.m.q),
      [['RESUME',()=>this.resume()],['RESTART',()=>this.start()],['MENU',()=>this.menu()]]);
  }
  resume(){
    if(this.phase!=='paused')return;
    const p=this.pausedPhase;$('final').classList.add('off');
    if(p==='presnap')this.showReady();
    else if(p==='live'){this.setPhase('live');this.callPanel();this.lastKey='';this.worker?.postMessage({type:'resume'});}
    else if(p==='dead')this.showDead();else this.showCalls();
  }
  toast(text){const el=$('toast');el.textContent=text;el.classList.add('on');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>el.classList.remove('on'),2200);}
  fail(error){
    console.error(error);this.stopWorker();this.liveTime=0;this.resultLabel='Play unavailable · no down or points awarded';
    this.setPhase('error');this.callPanel([{label:'Retry down',primary:true,action:()=>this.showCalls()},{label:'Menu',action:()=>this.menu()}],this.resultLabel);
  }
  advanceClock(now){
    const dt=Math.max(0,(now-this.clockAt)/1000);this.clockAt=now;
    if(document.hidden||!['playcall','presnap','dead'].includes(this.phase)||this.m.break)return;
    const event=tickBetween(this.m,dt);
    if(event==='period'){this.stopWorker();this.showBreak();}
    else if(event==='warning'){this.stopWorker();this.showBreak();}
    else if(event==='cpu_timeout'){this.toast('CPU timeout · '+this.m.timeouts[CPU_TEAM]+' remaining');}
    else if(event==='delay'){this.stopWorker();this.resultLabel='Delay of game · five yards or half the distance';this.showDead();}
    this.board();
  }
  frame(now){
    requestAnimationFrame(this.frame);this.advanceClock(now);this.input.update();
    if(this.input.take('hike')&&this.phase==='presnap'){this.input.take('juke');this.go();}
    if(this.phase==='presnap'&&this.job?.kick&&!this.m.side){
      this.power=1-Math.abs(((now-this.readyAt)/900)%2-1);const meter=$('call').querySelector('meter');if(meter)meter.value=this.power;
    }
    if(this.phase==='live')this.liveInput();
    if(document.hidden||this.phase==='paused')return;
    if(now-this.renderAt>=33){
      const dt=Math.min(.1,(now-this.renderAt)/1000);this.renderAt=now;
      try{this.view.draw(dt,this.phase);this.bubbles();}catch(e){if(this.phase!=='error')this.fail(e);}
    }
  }
}
try{window.__play=new Game();}catch(e){console.error(e);$('go').textContent='Could not load the game';}
