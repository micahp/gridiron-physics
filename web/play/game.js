// The original consumer play.html shell. The engine owns every live outcome.
import { MeshScene } from './visual.js';
import { kickLineup } from './football.js';
import { Input } from './input.js';
import { clubs } from './clubs.js';
import { testSpeed } from './test-speed.js';
import { match, settle, tickBetween, timeout, liveClock, resolveToss, chooseTry, cpuTry, cpuTimeout, CPU_TEAM } from './rules.js';
import { OFFENSE, DEFENSE, FORMATIONS, offenseCall, defenseCall } from './playbook.js';
import { ART } from './play-art.js';
import { cpuOffense, cpuDefense, cpuFourthDown, offenseShares, defenseShares, coachPicks, offenseKind, defenseKind, visibleOffense, kickDistance } from './cpu.js';
const $=id=>document.getElementById(id);
const ORD=['','1st','2nd','3rd','4th'];
// Receiver buttons on the right edge, matched by floating labels on the field.
const RECV=['A','B','X','Y','Z'];
// Kicks the human receives: the returner takes the stick.
const humanReturn=job=>!!job&&['kickoff','safety_kick','punt'].includes(job.kick)&&job.m.side===1;
const FREE_KICKS=['kickoff','safety_kick'];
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
const FRONT={nickel_over:'Nickel',base_43_over:'4-3'};
const OFF_TABS=['COACH PICKS','FORMATION','RUN','PASS'],DEF_TABS=['COACH PICKS','FORMATION','MAN','ZONE','BLITZ'];
export class Game {
  constructor(){
    this.view=new MeshScene($('view'));this.input=new Input($('hud'));
    this.phase='title';this.teams=[0,1];this.length=240;this.m=match(this.length);
    this.clockAt=performance.now();this.renderAt=0;this.liveTime=0;this.routes=[];this.job=null;this.worker=null;
    this.speed=testSpeed(location.search);this.seedParam=new URLSearchParams(location.search).get('seed');this.sequence=Number(this.seedParam)>>>0;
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
    $('stamp').textContent='Shared engine · play.html'+(this.speed>1?' · test speed ×'+this.speed:'');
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
    $('dd').textContent=m.untimedDown?'Untimed down':m.tossPending?'Coin toss':m.pending?KICK[m.pending]:ORD[m.down]+' & '+(m.line>=100?'Goal':Math.max(1,Math.ceil(m.line-m.x)));
    $('bo').textContent=(m.x<50?'OWN ':m.x>50?'OPP ':'')+(m.x===50?'50':Math.round(Math.min(m.x,100-m.x)));
    $('bug').querySelector('.home').classList.toggle('possession',m.side===0);
    $('bug').querySelector('.away').classList.toggle('possession',m.side===1);
    $('timeout').hidden=!!m.break||!!m.pending||m.tossPending||!['playcall','presnap','dead'].includes(this.phase);
    $('timeout').textContent='TO '+m.timeouts[0];$('timeout').disabled=!m.timeouts[0];
    $('pause').hidden=!['playcall','presnap','live','dead'].includes(this.phase);
  }
  stopWorker(){this.worker?.terminate();this.worker=null;this.job=null;this.routes=[];}
  start(){
    this.stopWorker();this.m=match(this.length,'toss');this.plays=[];this.cpuCalls={offense:[],defense:[]};this.humanCalls=[];this.observed=[];this.cpuAttack=null;this.liveTime=0;this.kickTiming=null;this.lastResult=null;this.resultLabel='';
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
  callPanel(items=[],message='',meter=false,tabs=null){
    const root=$('call');root.replaceChildren();root.classList.toggle('sheet',!!tabs);
    const button=(cls,text,action)=>{const b=document.createElement('button');b.className=cls;b.textContent=text;b.addEventListener('click',action);return b;};
    if(message){const label=document.createElement('div');label.className='result';label.textContent=message;root.append(label);}
    if(meter){const el=document.createElement('meter');el.min=0;el.max=1;el.value=0;root.append(el);}
    if(tabs){
      for(const row of tabs){
        const bar=document.createElement('div');bar.className=row.chips?'tabs chips':'tabs';bar.setAttribute('role','tablist');
        for(const t of row.items){const b=button('tab'+(t.active?' on':''),t.label,t.action);b.setAttribute('role','tab');b.setAttribute('aria-selected',String(!!t.active));bar.append(b);}
        root.append(bar);
      }
    }
    const cards=tabs?document.createElement('div'):root;if(tabs){cards.className='cards';root.append(cards);}
    for(const item of items){
      let b;
      if(item.art){
        b=document.createElement('button');b.className='card';b.setAttribute('aria-label',item.label+' · '+item.sub);
        b.innerHTML='<b>'+safeText(item.label)+'</b><span>'+safeText(item.sub)+'</span>'+item.art+'<i>'+safeText(item.desc)+'</i>';
        b.addEventListener('click',()=>item.action());
      }else b=button(item.primary?'action':'card alt',item.label,()=>item.action());
      cards.append(b);
    }
    root.classList.toggle('on',!!(items.length||message||meter));
  }
  // The play-call sheet. side 'offense' lists OFFENSE, 'defense' lists DEFENSE.
  // Coach picks come from the same situational policy the CPU uses, run on
  // what this team can see; the opponent's call is never an input.
  playSheet(sheet){
    const {side,message,extras=[]}=sheet,off=side==='offense';
    const tab=sheet.tab??'COACH PICKS';
    const all=off?OFFENSE:DEFENSE;
    let list;
    if(tab==='COACH PICKS')list=sheet.picks.map(id=>all.find(c=>c.id===id));
    else if(tab==='FORMATION'){const key=sheet.formation??(off?all[0].formation:all[0].front);list=all.filter(c=>(off?c.formation:c.front)===key);}
    else list=all.filter(c=>off?(tab==='RUN')===(c.family==='run'||c.tag==='option'):c.group===tab.toLowerCase());
    const show=t=>()=>{if(this.phase==='playcall')this.playSheet({...sheet,tab:t});};
    const rows=[{items:(off?OFF_TABS:DEF_TABS).map(t=>({label:t,active:t===tab,action:show(t)}))}];
    if(tab==='FORMATION'){
      const keys=off?Object.keys(FORMATIONS):Object.keys(FRONT),current=sheet.formation??keys[0];
      rows.push({chips:true,items:keys.map(k=>({label:off?FORMATIONS[k]:FRONT[k],active:k===current,
        action:()=>{if(this.phase==='playcall')this.playSheet({...sheet,tab,formation:k});}}))});
    }
    const items=list.map(c=>({label:c.name,sub:off?FORMATIONS[c.formation]+' · '+c.personnel:FRONT[c.front],art:ART[c.id],desc:c.desc,
      action:()=>{if(this.phase==='playcall')sheet.pick(c.id);}}));
    this.callPanel([...items,...extras],message,false,rows);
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
      if(FREE_KICKS.includes(m.pending))this.showKickLineup();
      items.push({label:(m.side?'Watch ':'')+KICK[m.pending],primary:true,action:select('inside_zone','man','right',m.pending)});
      this.callPanel(items,clubs[this.teams[m.side]][2]+' · '+KICK[m.pending]);return;
    }
    const rand=()=>this.random(),two=m.pending==='two'?'TWO-POINT TRY · ':'';
    if(m.side&&m.down===4&&!m.pending){
      const kick=cpuFourthDown(m,CPU_TEAM);
      if(kick!=='go'){this.callPanel([{label:'Watch '+KICK[kick].toLowerCase(),primary:true,action:select('inside_zone','man','right',kick)}],'CPU special teams');return;}
    }
    if(m.side){
      // The CPU calls its play first, from the situation alone. The player then
      // sees its personnel at the line, as a defense would, and calls a defense.
      const attack=offenseCall(this.cpuAttack??=cpuOffense({m,recent:this.cpuCalls.offense},rand));
      const picks=coachPicks(defenseShares({m,personnel:visibleOffense(attack).personnel,observed:[],recent:[]}),defenseKind);
      this.playSheet({side:'defense',picks,message:two+'CHOOSE DEFENSE · CPU in '+FORMATIONS[attack.formation]+' · '+attack.personnel+' personnel',
        pick:id=>this.prepare(attack.id,id,attack.side,null)});
      return;
    }
    const extras=[];
    if(!m.pending)extras.push({label:'Punt',action:select('inside_zone','man','right','punt')});
    if(!m.pending&&m.x>=53)extras.push({label:'Field goal · '+kickDistance(m)+' yd',action:select('inside_zone','man','right','fg')});
    const picks=coachPicks(offenseShares({m,recent:this.humanCalls}),offenseKind);
    this.playSheet({side:'offense',picks,extras,message:two+'CHOOSE OFFENSE',pick:id=>{
      // The CPU defense sees only the personnel that comes out of the huddle.
      const off=offenseCall(id),def=cpuDefense({m,personnel:visibleOffense(off).personnel,observed:this.observed,recent:this.cpuCalls.defense},rand);
      this.prepare(id,def,off.side,null);
    }});
  }
  // While a kickoff or safety kick is being called, the field shows that kick's
  // own lineup (the engine's first frame), not the formation the last play left.
  showKickLineup(){
    const m=this.m,kick=m.pending;
    try{
      const l=kickLineup({...m},kick,this.teams);
      this.view.prepare(l.roster,l.info,l.frame,m,kick,l.hz);
      if(humanReturn({kick,m})){this.view.dir=-m.dir;this.view.draw(0,'presnap',true);}
    }catch(e){console.error(e);}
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
      const call=offenseCall(this.job.concept);
      const kind=this.job.kick||(call?(call.family==='run'?'run':'pass'):['inside_zone','power_o'].includes(this.job.concept)?'run':'pass');
      this.view.prepare(d.roster,d.info,d.frame,this.job.m,kind,d.hz||30);
      // Face the return: the camera turns around so stick up is upfield.
      if(humanReturn(this.job)){this.view.dir=-this.job.m.dir;this.view.draw(0,'presnap',true);}
      this.defending=!!this.job.m.side;this.routes=this.defending?[]:d.routes;this.selected=d.id;
      this.view.select(d.id);this.showReady();return;
    }
    if(d.type==='motion'){
      this.view.ingest(d.frames,d.first,d.events);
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
    this.liveTime=0;this.lastKey='';this.setPhase('live');this.callPanel();this.view.startLive();sound('snap');
    this.worker.postMessage({type:'go',clock:Math.ceil(this.m.clock),power:this.m.side ? .9+this.random()*.1 : this.power,speed:this.speed});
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
    this.plays.push({executorId:d.executorId??null,kick:this.job?.kick??null,concept:this.job?.kick?null:this.job?.concept,defense:this.job?.kick?null:this.job?.shell,offense:this.job?.m.side,reason:d.terminal?.reason??d.failure?.reason??null});
    // What the CPU defense saw the player's offense do: a throw or a run.
    // Calls are remembered once snapped, so changing a play before the snap does not count.
    if(!this.job?.kick&&this.job?.m.side===0){this.observed.push(d.pass?'pass':'run');this.humanCalls.push(this.job.concept);this.cpuCalls.defense.push(this.job.shell);}
    if(!this.job?.kick&&this.job?.m.side===1)this.cpuCalls.offense.push(this.job.concept);
    if(!this.job?.kick)this.cpuAttack=null;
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
    this.stopWorker();this.cpuAttack=null;this.callPanel();const final=this.m.break==='Final';this.setPhase(final?'final':'break');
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
    const dt=Math.max(0,(now-this.clockAt)/1000)*this.speed;this.clockAt=now;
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
