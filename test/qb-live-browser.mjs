import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const out='audit-output/qb-cmu-live';await mkdir(out,{recursive:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(String(e)));
try{
 await page.goto((process.env.BASE_URL||'http://127.0.0.1:8080')+'/autonomous.html');
 await page.locator('#play-call').selectOption('slant_flat');
 // The playbook viewer names shells; man maps to cover_1. Coverage changes refresh the fronts.
 await page.locator('#coverage').selectOption('man');
 await page.locator('#front').selectOption('nickel_over');
 await page.locator('#seed').fill('slant-flat-1');
 await page.waitForFunction(()=>document.querySelector('#field').dataset.qbMotionAsset==='ready');
 await page.locator('#snap').click();
 await page.waitForFunction(()=>!document.querySelector('#snap').disabled&&!document.querySelector('#scrub').disabled);
 const seek=async value=>page.locator('#scrub').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},value);
 await seek(1000);
 const end=parseFloat(await page.locator('#clock').textContent());
 assert.ok(end>1);
 await page.locator('#focus-player').selectOption('O.QB');
 for(const [name,t] of [['prepare',.6],['release',1],['recover',1.25]]){
  await seek(Math.round(1000*t/end));
  await page.waitForFunction(()=>document.querySelector('#field').dataset.qbMotion.startsWith('cmu-'));
  await page.screenshot({path:out+'/'+name+'.png'});
 }
 await seek(0);assert.equal(await page.locator('#field').getAttribute('data-qb-motion'),'base');
 await seek(1000);assert.equal(await page.locator('#field').getAttribute('data-qb-motion'),'base');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
