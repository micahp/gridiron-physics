// Test the actual exhibition page, not the isolated playable.html snap viewer.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const out=new URL('../audit-output/playable-browser/',import.meta.url);
await mkdir(out,{recursive:true});
const port=8767;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore',cwd:new URL('..',import.meta.url).pathname});
let browser;
try{
  await new Promise(r=>setTimeout(r,800));
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  page.setDefaultTimeout(45000);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:'+port+'/saturday.html?seed=2026');
  const wait=async(...states)=>page.waitForFunction(s=>s.includes(window.saturday?.phase),states);
  const state=()=>page.evaluate(()=>({phase:saturday.phase,game:saturday.game,kick:saturday.job?.kick,result:saturday.result?.terminal}));
  const tap=async name=>page.getByRole('button',{name}).first().tap();
  const snapshot=name=>page.screenshot({path:new URL('saturday-'+name+'.png',out).pathname});
  async function choose(){
    const {game:m}=await state();
    if(m.pending)await tap(new RegExp(({kickoff:'Kickoff',xp:'Extra point',safety_kick:'Safety free kick'})[m.pending]));
    else if(m.side&&m.down===4)await tap(/Watch/);
    else if(m.side)await tap(/Man blitz/);
    else if(m.down===4)await tap(/Punt/);
    else await tap(/Power R/);
    await wait('ready','break','final','dead');
  }
  async function snap(){
    const s=await state();
    if(s.phase!=='ready')return;
    if(s.kick&&!s.game.side)await page.waitForFunction(()=>document.querySelector('meter')?.value>.8);
    await tap(s.kick?/^Kick$/:/^Snap$/);
    await wait('live','dead','break','final');
    await wait('dead','break','final');
  }
  async function next(){
    const s=await state();
    if(s.phase==='dead')await tap(s.game.break||'Next play');
    else if(s.phase==='break')await tap('Continue');
  }
  await wait('menu');
  await tap('Matchup');
  await tap(/Quarter/); // 45 -> 90
  await tap(/Kick off/);await wait('intro');await tap(/Skip intro/);
  await wait('call');
  assert.equal(await page.locator('#game-clock').innerText(),'1:30');
  assert.equal(await page.locator('#play-clock').innerText(),'—');
  await snapshot('opening-clock');
  await choose();await snap();await next();await wait('call');
  // A real pre-snap clock advances, and pausing freezes it.
  await choose();await wait('ready');
  assert.ok(Number(await page.locator('#play-clock').innerText())>0);
  const start=(await state()).game.playClock;
  await page.waitForTimeout(1250);
  assert.ok((await state()).game.playClock<start-.8,'play clock did not advance');
  await tap('Ⅱ');await wait('paused');
  const stopped=(await state()).game;
  await page.waitForTimeout(1250);
  assert.equal((await state()).game.playClock,stopped.playClock);
  assert.equal((await state()).game.clock,stopped.clock);
  await tap('Resume');await wait('ready');
  await snapshot('ready-clock');
  await snap();
  // Find an actual in-bounds engine result, not an injected match state.
  let sawRunning=false;
  for(let i=0;i<18;i++){
    const s=await state();
    if(s.phase==='dead'&&s.game.clockRunning&&s.game.clock>4&&s.game.playClock>4){
      const before=s.game.clock;
      await page.waitForTimeout(1250);
      const after=(await state()).game.clock;
      assert.ok(after<before-.8,'game clock did not run after in-bounds whistle');
      await page.locator('#timeout').tap();
      const to=(await state()).game;
      assert.equal(to.timeouts[0],2);
      assert.equal(to.clockRunning,false);
      await page.waitForTimeout(1250);
      assert.equal((await state()).game.clock,to.clock,'timeout failed to stop game clock');
      await snapshot('timeout-clock');
      sawRunning=true;break;
    }
    if(s.phase==='final')break;
    if(s.phase==='dead'||s.phase==='break'){await next();continue;}
    if(s.phase==='call')await choose();
    if((await state()).phase==='ready')await snap();
  }
  assert.ok(sawRunning,'no verified in-bounds clock sequence');
  // Full game from the actual UI, with short quarters.
  await tap('Menu');await wait('menu');await tap('Matchup');await tap(/Quarter/); // 90 -> 15
  await tap(/Kick off/);await wait('intro');await tap(/Skip intro/);await wait('call');
  assert.equal(await page.locator('#game-clock').innerText(),'0:15');
  const periods=new Set();
  for(let i=0;i<160;i++){
    await wait('call','ready','dead','break','final');
    const s=await state();periods.add(s.game.q);
    if(s.phase==='final')break;
    // A running game clock can remove the call, Snap or Next play
    // button between observing it and Playwright delivering the tap.
    try{
      if(s.phase==='call')await choose();
      else if(s.phase==='ready')await snap();
      else await next();
    }catch(error){
      const now=await state();
      if(error.name!=='TimeoutError'||!['break','final'].includes(now.phase)
        ||now.phase===s.phase||now.game.clock>0&&now.game.q===s.game.q)throw error;
    }
  }
  await wait('final');
  assert.ok([1,2,3,4].every(q=>periods.has(q)),'not all regulation quarters played');
  const final=(await state()).game;
  assert.equal(final.clock,0);
  assert.equal(await page.locator('#game-clock').innerText(),'0:00');
  assert.ok(final.q===4||final.q===5);
  await snapshot('final-clock');
  assert.deepEqual(errors,[]);
  console.log('Saturday browser clock, pause, timeout and complete game passed',final.score,[...periods]);
}finally{await browser?.close();server.kill();}
