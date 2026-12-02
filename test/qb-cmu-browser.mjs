import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.LAB_URL||'http://127.0.0.1:8080';
const out=process.env.LAB_SCREENSHOTS||'audit-output/qb-cmu-visual';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(base+'/qb-throw-lab.html');
 await page.waitForFunction(()=>document.querySelector('#three').dataset.executed==='bullet');
 await page.locator('#view').selectOption('close');
 await page.locator('#animation').selectOption('cmu');
 await page.waitForFunction(()=>document.querySelector('#animation-detail').textContent.includes('CMU experimental'),{},{timeout:30000});
 for(const frame of [0,19,38,56,90]){
  await page.locator('#scrub').evaluate((el,i)=>{el.value=i;el.dispatchEvent(new Event('input',{bubbles:true}));},frame);
  const sample=await page.locator('#sample').textContent();
  for(const mode of ['original','coordinated','cmu']){
   await page.locator('#animation').selectOption(mode);
   if(mode==='cmu')await page.waitForFunction(()=>document.querySelector('#animation-detail').textContent.includes('CMU experimental'));
   assert.equal(await page.locator('#sample').textContent(),sample);
   await page.screenshot({path:out+'/'+String(frame).padStart(3,'0')+'-'+mode+'.png'});
  }
 }
 await page.locator('#mechanic').selectOption('on_run');
 await page.waitForFunction(()=>document.querySelector('#executed').textContent.startsWith('on_run'));
 await page.waitForFunction(()=>document.querySelector('#animation-detail').textContent.includes('CMU unsupported'));
 assert.deepEqual(errors,[]);
 console.log('Actual shared renderer screenshots captured; visual inspection still required.');
}finally{await browser.close();}
