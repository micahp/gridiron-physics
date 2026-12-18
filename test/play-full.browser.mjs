// Actual consumer entry point, real input, no injected game outcomes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { SHARED_EXECUTORS } from '../web/play/executors.js';
const SHARED=[...SHARED_EXECUTORS.scrimmage,...SHARED_EXECUTORS.special];
const out=new URL('../audit-output/playable-browser/',import.meta.url);
await mkdir(out,{recursive:true});
const port=8768;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore',cwd:new URL('..',import.meta.url).pathname});
let browser;
try{
  await new Promise(r=>setTimeout(r,800));
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  page.setDefaultTimeout(90000);
  const errors=[];page.on('pageerror',e=>errors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:'+port+'/play.html?seed=2026');
  const tap=async name=>page.getByRole('button',{name}).first().tap();
  // The game and play clocks run during play selection and pre-snap, as in
  // the game. At software-GL frame rates the test can be slower than them, so
  // a delay of game or the end of a period legally replaces the panel while
  // the test taps it. Accept those rulings and let the loop continue, as a
  // slow player would. A missing button with no new ruling, or an error, throws.
  let delays=0,expiries=0;
  const tapIn=async(name,phase)=>{
    try{await page.getByRole('button',{name}).first().tap({timeout:20000});return true;}
    catch(e){
      const s=await state();
      if(s.phase===phase||s.phase==='error')throw e;
      if(/Delay of game/.test(await page.locator('#call').innerText())){delays++;return false;}
      if(['break','final'].includes(s.phase)||s.m.break){expiries++;return false;}
      throw e;
    }
  };
  const wait=async(...phases)=>page.waitForFunction(p=>p.includes(window.__play?.phase),phases);
  const state=()=>page.evaluate(()=>({phase:__play.phase,m:__play.m,kick:__play.job?.kick,concept:__play.job?.concept,
    routes:__play.routes,liveTime:__play.liveTime,selected:__play.selected,result:__play.lastResult}));
  const shot=name=>page.screenshot({path:new URL('full-'+name+'.png',out).pathname,timeout:90000});
  const cdp=await page.context().newCDPSession(page);
  let sawOffense=false,sawDefense=false,sawInput=false,sawKick=false,sawToss=false,tosses=0,twoPoint=0,tackles=0;const unpaired=[];
  async function choose(i){
    const s=await state(),m=s.m;
    if(s.phase!=='playcall')return;
    // Coin toss (opening and overtime): call heads, receive if the call wins.
    if(m.tossPending){
      await tap(/^Heads$/);
      const receive=page.getByRole('button',{name:/^Receive$/});
      if(await receive.count()){sawToss=true;await receive.first().tap();}
      await page.waitForFunction(()=>!__play.m.tossPending);
      tosses++;return choose(i);
    }
    const kick=m.pending&&m.pending!=='two',scrimmage=!m.pending||m.pending==='two';
    if(m.pending==='two')twoPoint++;
    // Scrimmage calls sit on the play sheet's tabs: open the tab, then tap the
    // card. On 4th down the CPU may go for it, which shows the defense sheet.
    const sheetTab=async tab=>{try{await page.getByRole('tab',{name:tab,exact:true}).first().tap({timeout:5000});}catch{}};
    let name;
    if(kick)name=new RegExp(({kickoff:'Kickoff',xp:'Extra point',safety_kick:'Safety free kick'})[m.pending],'i');
    else if(m.side&&m.down===4&&!m.pending&&await page.getByRole('button',{name:/^Watch/}).count())name=/^Watch/i;
    else if(m.side){await sheetTab('BLITZ');name=/Blitz/;}
    else if(m.down===4&&scrimmage&&!m.pending)name=/^Punt$/;
    else{await sheetTab(i%2?'PASS':'RUN');name=i%2?/^Slants/:/^Power R/;}
    if(kick)sawKick=true;
    if(!await tapIn(name,'playcall'))return;
    await wait('presnap','dead','break','final','error');
    assert.notEqual((await state()).phase,'error',errors.join('\n'));
  }
  async function snap(touch=false,liveShot=null){
    const s=await state();
    if(s.phase!=='presnap')return;
    if(s.kick&&!s.m.side)await page.waitForFunction(()=>document.querySelector('meter')?.value>.8);
    // A delay of game runs no play and leaves the last result in place: mark it.
    await page.evaluate(()=>{if(__play.lastResult)__play.lastResult.stale=true;});
    if(!await tapIn(s.kick?/^KICK$/:/^SNAP$/,'presnap'))return;
    await wait('live','dead','break','final','error');
    if(!s.kick&&(await state()).phase==='live'){
      if(liveShot)await shot(liveShot).catch(()=>{});
      if(s.m.side){sawDefense=true;await page.keyboard.press('q');}
      else sawOffense=true;
      if(s.routes.length&&!s.m.side){
        await page.keyboard.press('2');
      }else if(touch){
        const zone=await page.locator('.stick-zone').boundingBox();
        if(zone){
          const x=zone.x+90,y=zone.y+zone.height-100;
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+20,y:y+(s.m.side?45:-45),id:1}]});
          await page.waitForTimeout(300);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }
      }else await page.keyboard.down(s.m.side?'s':'w');
    }
    await wait('dead','break','final','error');
    await page.keyboard.up('w');await page.keyboard.up('s');
    const r=await state();assert.notEqual(r.phase,'error',errors.join('\n'));
    assert.ok(r.result,'no engine result');
    if(r.result.stale)return;
    assert.ok(!r.result.failure,JSON.stringify(r.result.failure));
    if(s.kick)assert.equal(r.result.special.status,'complete');
    // An engine tackle is drawn as the paired tackle: both bodies hold it and pose it.
    if(!s.kick&&r.result.terminal?.reason==='tackle'){
      tackles++;
      const pair=await page.evaluate(()=>__play.view.players.filter(p=>p.tackle).map(p=>p.tackle.role+':'+(p.mk?.key||'')));
      if(pair.length!==2||!pair.every(k=>/^(tackler|carrier):tackle:/.test(k)))unpaired.push(r.result.carrier_id+' '+JSON.stringify(pair)+' '+JSON.stringify(r.result.terminal));
    }
    if(!s.kick&&r.result.log?.some(x=>Math.abs(x.input.x||0)>.01||Math.abs(x.input.y||0)>.01||x.input.target||x.input.change))sawInput=true;
  }
  // Between plays the clocks keep running, so the game may legally replace the
  // panel while the test is tapping it: the period can end (break overlay) or a
  // delay of game can redraw the dead-ball panel. Re-read the ruling and tap the
  // button the game shows now, instead of waiting on a button it has removed.
  async function next(){
    let last;
    for(let attempt=0;attempt<6;attempt++){
      const s=await state();
      const name=s.phase==='dead'?(s.m.break||'Next play'):s.phase==='break'?'CONTINUE':null;
      if(!name)return;
      try{await page.getByRole('button',{name}).first().tap({timeout:15000});return;}
      catch(e){last=e;}
    }
    throw last;
  }
  await wait('title');
  assert.ok(await page.locator('#go').isEnabled(),'could not load skinned players');
  await page.setViewportSize({width:390,height:844});await shot('portrait-title');
  await page.setViewportSize({width:844,height:390});
  await page.locator('#quarter-length').selectOption('90');
  await tap('KICK IT OFF');await wait('playcall');
  assert.equal(await page.locator('#game-clock').innerText(),'1:30');
  assert.equal(await page.locator('#play-clock').innerText(),'—');
  await choose(0);await shot('opening-kick');await snap();await next();await wait('playcall');
  await choose(0);await wait('presnap');
  const start=(await state()).m.playClock;assert.ok(start>0);
  await page.waitForFunction(v=>__play.m.playClock<v-.7,start,{timeout:20000});
  await tap('PAUSE');await wait('paused');const stopped=(await state()).m;
  await page.waitForTimeout(1250);assert.equal((await state()).m.clock,stopped.clock);assert.equal((await state()).m.playClock,stopped.playClock);
  await tap('RESUME');await wait('presnap');await shot('scorebug');await snap(true,'live-real-time');
  let sawClock=false;
  for(let i=0;i<28;i++){
    const s=await state();
    if(s.phase==='dead'&&s.m.clockRunning&&s.m.clock>4&&s.m.playClock>4){
      const before=s.m.clock;
      await page.waitForFunction(v=>__play.m.clock<v-.7,before,{timeout:20000}).catch(()=>{throw Error('game clock not running after in-bounds play');});
      await page.locator('#timeout').tap();const to=(await state()).m;assert.equal(to.timeouts[0],2);assert.equal(to.clockRunning,false);
      await page.waitForTimeout(1250);assert.equal((await state()).m.clock,to.clock);
      sawClock=true;await shot('timeout');break;
    }
    if(s.phase==='final')break;
    if(s.phase==='dead'||s.phase==='break')await next();else if(s.phase==='playcall')await choose(i);else if(s.phase==='presnap')await snap(true);
  }
  assert.ok(sawClock,'no in-bounds clock sequence observed');
  await tap('PAUSE');await wait('paused');await tap('MENU');await wait('title');
  // One complete game with the test-only speed setting (play.html?testSpeed=4):
  // live plays and both clocks run four times faster; the pause, timeout and
  // touch checks above ran in real time. Touch steers the even snaps and the
  // keyboard the odd ones. A 45-second quarter at four times the clock speed
  // gives about as many plays per game as the 15-second quarters did.
  const SPEED=4,QUARTER=45;
  await page.goto('http://127.0.0.1:'+port+'/play.html?seed=2026&testSpeed='+SPEED);
  await wait('title');
  assert.ok(await page.locator('#go').isEnabled(),'could not load skinned players');
  assert.equal(await page.evaluate(()=>__play.speed),SPEED);
  assert.match(await page.locator('#stamp').innerText(),/test speed ×4/);
  await page.locator('#quarter-length').selectOption(String(QUARTER));await tap('KICK IT OFF');
  const gameStart=Date.now(),periods=new Set();let snaps=0,liveShot=false;
  for(let i=0;i<220;i++){
    await wait('playcall','presnap','dead','break','final','error');const s=await state();periods.add(s.m.q);
    assert.notEqual(s.phase,'error',errors.join('\n'));
    if(s.phase==='final')break;
    if(s.phase==='playcall')await choose(i);
    else if(s.phase==='presnap'){
      const scrimmage=!s.kick;
      await snap(snaps++%2===0,scrimmage&&!liveShot?'live-test-speed':null);
      if(scrimmage)liveShot=true;
    }else await next();
  }
  await wait('final');const s=await state();
  assert.ok([1,2,3,4].every(q=>periods.has(q)),'missing regulation quarter');
  assert.equal(s.m.clock,0);assert.equal(await page.locator('#game-clock').innerText(),'0:00');
  assert.ok(s.m.q===4||s.m.q===5);await shot('final');
  // Gate A: every settled play in the consumer game came from a shared executor.
  const plays=await page.evaluate(()=>__play.plays),executors={};
  assert.ok(plays.length>0,'no settled plays recorded');
  for(const p of plays){assert.ok(SHARED.includes(p.executorId),'play without a shared executor: '+JSON.stringify(p));executors[p.executorId]=(executors[p.executorId]||0)+1;}
  console.log('Complete consumer game at test speed',SPEED,s.m.score,[...periods],executors,`${plays.length} plays in ${((Date.now()-gameStart)/1000).toFixed(0)} s`);
  // The rematch starts a fresh game: score, clock and coin toss reset.
  await tap('PLAY AGAIN');await wait('playcall');
  const again=await state();
  assert.deepEqual(again.m.score,[0,0]);assert.equal(again.m.clock,QUARTER);assert.equal(again.m.q,1);assert.ok(again.m.tossPending,'rematch has no opening coin toss');
  assert.ok(sawKick&&sawOffense&&sawDefense&&sawInput,'missing real gameplay path or input');
  assert.deepEqual(errors,[]);
  assert.ok(tackles>0,'no scrimmage tackle observed');
  assert.deepEqual(unpaired,[],`${unpaired.length} of ${tackles} engine tackles drawn without the paired tackle`);
  console.log('Engine tackles drawn as paired tackles:',tackles);
  assert.ok(tosses>=2,'opening coin toss not played in every game');
  console.log('Coin tosses',tosses,'(player won and received at least once:',sawToss+')','two-point tries',twoPoint);
  console.log('play.html mobile viewport, real input, real-time clocks, a complete game at test speed and rematch passed'+(delays||expiries?` (${delays} delay-of-game rulings, ${expiries} periods ended mid-selection at this frame rate)`:''));
}finally{await browser?.close();server.kill();}
