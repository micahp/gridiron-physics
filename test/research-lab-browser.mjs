import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import {build} from '../engine/autonomous/research-call.js';
import {simulateAutonomousPlay,simulateFrozenUnifiedScrimmage} from '../engine/autonomous/simulator.js';
// Cross-engine IEEE-754 math can differ by one ULP. Keep all structure,
// decisions, identities and event order exact; tolerate only tiny numeric noise.
function parity(a,b,path='root'){
 if(typeof a==='number'&&typeof b==='number'){assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)),path+': '+a+' != '+b);return;}
 if(a&&b&&typeof a==='object'&&typeof b==='object'){assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),path);for(const k of Object.keys(a))parity(a[k],b[k],path+'.'+k);return;}
 assert.equal(a,b,path);
}
const out='audit-output/research-lab-browser';mkdirSync(out,{recursive:true});
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
const root='http://127.0.0.1:8765';let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(root+'/research-lab.html')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(root+'/index.html');assert.equal(await page.locator('a[href="research-lab.html"]').count(),1);
 await page.locator('a[href="research-lab.html"]').click();
 async function run(concept){
  await page.selectOption('#concept',concept);
  await page.click('#run');
  await page.waitForFunction(()=>document.querySelector('#notice').textContent.startsWith('Engine trace ready.'),{},{timeout:60000});
  assert.equal(await page.locator('#download').isEnabled(),true);
  const downloadPromise=page.waitForEvent('download');await page.click('#download');const download=await downloadPromise;
  const json=JSON.parse(readFileSync(await download.path(),'utf8'));
  assert.equal(json.trace.name,concept);assert.ok(json.trace.frames.length>1);
  return json;
 }
 await page.check('#compare');const action=await run('prepared_throw');
 const expected=runActionLab('prepared_throw',{hz:120,dir:1,side:-1,seed:10000});
 parity(action.trace.metrics,expected.metrics);parity(action.trace.events,expected.events);
 assert.equal(action.control.name,'instant_throw');assert.equal(action.trace.errors.length,0);
 await page.click('#step');assert.notEqual(await page.locator('#time').innerText(),'0.000 s');
 await page.locator('#scrub').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'));});
 assert.match(await page.locator('#actor-detail').innerText(),/position_m/);
 await page.screenshot({path:out+'/action-lab.png',fullPage:true});
 // Exercise actual playback, not merely initial render.
 await page.click('#toggle');await page.waitForTimeout(300);await page.click('#toggle');
 assert.ok(Number(await page.locator('#scrub').inputValue())>0);
 await page.selectOption('#view','3d');
 await page.waitForFunction(()=>document.querySelector('#field3d').width>300&&document.querySelector('#field3d').height>200);
 assert.equal(await page.locator('#view').inputValue(),'3d');
 await page.waitForTimeout(600);await page.screenshot({path:out+'/action-3d.png',fullPage:true});
 await page.selectOption('#view','top');
 await page.click('#play-tab');await page.check('#compare');
 const play=await run('slant_flat'),call=build('slant_flat','zone',1,'right',10000);
 call.player_profiles[call.offense.lineup.QB].ratings.AWR=68;call.player_profiles[call.offense.lineup.QB].ratings.THA=70;
 const direct=simulateAutonomousPlay(call),frozen=simulateFrozenUnifiedScrimmage(call);
 assert.equal(play.trace.engine,'unified-local-possession-v1');assert.equal(play.trace.roster.length,22);
 parity(play.trace.result,direct.result);parity(play.trace.events,direct.events);
 parity(play.control.result,frozen.result);parity(play.control.events,frozen.events);
 assert.ok(play.trace.audit.some(a=>a.type==='qb_progression'));
 await page.locator('#scrub').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'));});
 assert.match(await page.locator('#perception').innerText(),/qb_progression/);
 await page.screenshot({path:out+'/play-lab.png',fullPage:true});
 const pa=await run('play_action');
 assert.ok(pa.trace.events.some(e=>e.type==='play_action_fake')); // A pass outcome is not a UI acceptance gate; preserve failures.
 assert.equal(pa.trace.engine,'unified-local-possession-v1');
 assert.equal(pa.control,null);assert.equal(await page.locator('#compare').isDisabled(),true);
 const runTrace=await run('inside_zone');assert.equal(runTrace.trace.engine,'unified-local-possession-v1');assert.equal(runTrace.trace.roster.length,22);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:out+'/mobile.png',fullPage:true});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 // Reproduce a module-worker startup error with no message. The identical
 // engine must execute in-page, not silently substitute fixtures.
 await page.addInitScript(()=>{window.Worker=class{postMessage(){setTimeout(()=>this.onerror?.(new Event('error')),0);}terminate(){}};});
 await page.goto(root+'/research-lab.html');const directAction=await run('prepared_throw');
 parity(directAction.trace.events,expected.events);assert.match(await page.locator('#notice').innerText(),/Direct execution/);
 await page.click('#play-tab');const directPlay=await run('slant_flat');parity(directPlay.trace.events,direct.events);assert.match(await page.locator('#notice').innerText(),/Direct execution/);
 await page.screenshot({path:out+'/worker-unavailable.png',fullPage:true});
 assert.deepEqual(errors,[]);console.log('RESEARCH_LAB_BROWSER '+JSON.stringify({action_frames:action.trace.frames.length,play_frames:play.trace.frames.length,play_audit:play.trace.audit.length,play_action_events:pa.trace.events.length,run_frames:runTrace.trace.frames.length,browser_errors:errors,parity:true}));
}finally{await browser?.close();server.kill();}
