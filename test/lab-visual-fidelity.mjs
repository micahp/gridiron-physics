import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.LAB_URL||'http://127.0.0.1:8080';
const out=process.env.LAB_SCREENSHOTS||'audit-output/lab-visual';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 // Instrument the real Renderer at the browser boundary, without substituting
 // its model, scene, animation or rendering implementation.
 await page.route('**/web/render.js',async route=>{
  const response=await route.fetch(),body=await response.text();
  await route.fulfill({response,body:body+`\nconst originalLabRender=Renderer.prototype.render;
Renderer.prototype.render=function(...args){
 const result=originalLabRender.apply(this,args);
 this.canvas.dataset.sharedRenderer='true';
 this.canvas.dataset.playerCount=String(this.players.size);
 this.canvas.dataset.articulated=String([...this.players.values()].every(p=>p.userData.arms?.length===2&&p.userData.legs?.length===2&&p.userData.torso&&p.userData.body));
 return result;
};\n`});
 });
 async function verify(canvas,minPlayers,shot){
  await page.waitForFunction(({canvas,minPlayers})=>{
   const c=document.querySelector(canvas);
   return c&&!c.hidden&&c.dataset.sharedRenderer==='true'&&c.dataset.articulated==='true'&&Number(c.dataset.playerCount)>=minPlayers;
  },{canvas,minPlayers},{timeout:30000});
  assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(11, 16, 22)');
  await page.screenshot({path:out+'/'+shot+'.png'});
 }
 await page.goto(base+'/qb-throw-lab.html');
 await verify('#three',1,'throw-start');
 await page.locator('#view').selectOption('close');
 const physicalSample=await page.locator('#sample').textContent();
 await page.locator('#animation').selectOption('original');
 const originalGap=parseFloat(await page.locator('#hand-gap').textContent());
 await page.screenshot({path:out+'/qb-original-hold.png'});
 await page.locator('#animation').selectOption('coordinated');
 const alignedGap=parseFloat(await page.locator('#hand-gap').textContent());
 assert.ok(Number.isFinite(originalGap)&&Number.isFinite(alignedGap)&&alignedGap<originalGap);
 assert.equal(await page.locator('#sample').textContent(),physicalSample);
 await page.screenshot({path:out+'/qb-coordinated-hold.png'});
 await page.locator('#view').selectOption('3d');
 const familyMetrics=[];
 for(const family of ['bullet','touch','lob']){
  await page.locator('#trajectory').selectOption(family);
  await page.waitForFunction(f=>document.querySelector('#three').dataset.executed===f,family,{timeout:30000});
  const row=await page.locator('#metrics tr').filter({hasText:'Launch angle'}).locator('td').nth(1).textContent();
  const apex=await page.locator('#metrics tr').filter({hasText:'Actual apex'}).locator('td').nth(1).textContent();
  familyMetrics.push([Number(row),Number(apex)]);
  await page.screenshot({path:out+'/throw-'+family+'.png'});
 }
 assert.ok(familyMetrics.every(([angle,apex])=>Number.isFinite(angle)&&Number.isFinite(apex)));
 for(let i=1;i<familyMetrics.length;i++){assert.ok(familyMetrics[i][0]>familyMetrics[i-1][0]);assert.ok(familyMetrics[i][1]>familyMetrics[i-1][1]);}
 assert.match(await page.locator('#hand-gap').textContent(),/^\\d+\\.\\d+ m$/);
 await page.locator('#arm').selectOption('0');
 await page.locator('#scrub').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}));});
 await verify('#three',1,'throw-end-control');
 await page.goto(base+'/research-lab.html');
 await page.locator('#run').click();
 await verify('#field3d',1,'action');
 await page.goto(base+'/research-lab.html#progression');
 await page.reload();
 await page.locator('#run').click();
 await verify('#field3d',22,'progression');
 assert.equal(await page.locator('#progression-tab').getAttribute('aria-pressed'),'true');
 assert.deepEqual(errors,[]);
 console.log('Shared renderer and dark theme verified for all three lab entry points; screenshots saved.');
}finally{await browser.close();}
