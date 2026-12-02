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
