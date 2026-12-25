import {createModel} from './model.js';
const $=id=>document.getElementById(id);
const icons={
 open:'M3 16v4h18v-4 M12 16V3m-5 5 5-5 5 5',save:'M3 16v4h18v-4 M12 3v13m-5-5 5 5 5-5',
 reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',pen:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
 Body:'M9 3h6l1 3 5 2-2 6-3-1 1 8H7l1-8-3 1-2-6 5-2z',
 Face:'M5 10q0-8 7-8t7 8v4q-2 7-7 7t-7-7zM9 10v1m6-1v1m-5 4q2 2 4 0',
 Kit:'M8 4q4 6 8 0l6 4-3 5-2-1v9H7v-9l-2 1-3-5z',
 Rotate:'M4 9a9 6 0 1 1 1 7M3 4v6h6M12 8v8',
 'Reverse view':'M3 8h18l-4-4M21 16H3l4 4',
 'Reset camera':'M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5',
 Snapshot:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'}
function el(tag,parent,cls='',text=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e}
function btn(parent,label,fn,cls=''){const b=el('button',parent,cls,label);b.onclick=fn;return b}
const initial={name:'Maya',height:172,shoulders:0,waist:0,hips:0,jaw:0,cheeks:0,nose:0,skin:'#ffffff',hair:'#291f20',buzz:1,top:'#7656db',bottom:'#29253f',trim:'#d5c8ff',sleeve:0,eyes:'#ffffff'};
const bounds={height:[150,195],shoulders:[-40,40],waist:[-40,40],hips:[-40,40],jaw:[-40,40],cheeks:[-40,40],nose:[-40,40]};
const presets={Original:[172,0,0,0],Athletic:[178,27,-13,8],Curvy:[170,0,-24,34]};
let state={...initial},tab='Body',view='Full body',model,timer,rotate=false;
function notice(t){$('notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',2800)}
function read(data){
 if(data?.version!==1||data.asset!=='mh_player')throw Error('Unsupported profile');
 const v=data.parameters;
 for(const [k,d] of Object.entries(initial)){
  if(k==='name'){if(typeof v[k]!=='string'||v[k].length>24)throw Error('Invalid name')}
  else if(typeof d==='string'){if(!/^#[0-9a-f]{6}$/i.test(v[k]))throw Error('Invalid color')}
  else if(bounds[k]?(!Number.isInteger(v[k])||v[k]<bounds[k][0]||v[k]>bounds[k][1]):!(k==='buzz'?[0,1]:[0,.17,.24]).includes(v[k]))throw Error('Invalid '+k);
 }
 return Object.fromEntries(Object.keys(initial).map(k=>[k,v[k]]));
}
const profile=()=>({asset:'mh_player',version:1,parameters:state});
try{const cached=localStorage.getItem('forma.v1');if(cached)state=read(JSON.parse(cached))}catch{}
function apply(){
 $('height').hidden=view!=='Full body';$('height').firstElementChild.textContent=state.height+' cm';
 $('name').value=state.name;$('name').style.width=Math.min(22,Math.max(3,state.name.length*.95+.8))+'ch';
 model?.update(state);
 try{localStorage.setItem('forma.v1',JSON.stringify(profile()))}catch{}
 document.querySelectorAll('.preset').forEach(b=>b.classList.toggle('on',presets[b.textContent].every((v,i)=>v===state[Object.keys(bounds)[i]])));
}
const panel=$('panel');
function group(title){if(panel.children.length)el('hr',panel);el('h2',panel,'',title)}
function slider(key,label){
 const wrap=el('div',panel,'slider'),line=el('div',wrap,'line');el('label',line,'',label).htmlFor='range-'+key;
 const out=el('output',line),s=el('input',wrap);s.id='range-'+key;s.type='range';[s.min,s.max]=bounds[key];s.value=state[key];
 function show(){out.value=key==='height'?s.value+' cm':(+s.value>0?'+':'')+s.value;s.style.setProperty('--fill',100*(s.value-s.min)/(s.max-s.min)+'%')}
 show();s.oninput=()=>{state[key]=+s.value;show();apply()};
}
function colors(key,title,palette){
 group(title);const row=el('div',panel,'row');
 for(const c of palette.split(' ')){
  const color='#'+c,b=btn(row,'',()=>{state[key]=color;draw()},'swatch'+(state[key]===color?' on':''));
  b.title=title+' '+color;b.setAttribute('aria-label',b.title);b.style.setProperty('--c',color);
 }
}
function choices(key,title,items){
 group(title);const row=el('div',panel,'row');
 for(const [label,v] of Object.entries(items))btn(row,label,()=>{state[key]=v;draw()},'choice'+(state[key]===v?' on':''));
}
function draw(){
 panel.replaceChildren();
 for(const b of $('tabs').children)b.classList.toggle('on',b.textContent===tab);
 if(tab==='Body'){
  group('Physique');const row=el('div',panel,'row');
  Object.entries(presets).forEach(([label,values],i)=>{
   const b=btn(row,label,()=>{values.forEach((v,j)=>state[Object.keys(bounds)[j]]=v);draw()},'preset');
   const w=[12,15,11][i],hip=[11,11,14][i];
   b.insertAdjacentHTML('afterbegin',`<svg viewBox="-20 0 40 54"><g fill="currentColor" fill-opacity=".09"><path d="M-4 2v4L-${w} 10Q-${w+2} 12 -9 23Q-6 28 -${hip} 36L-${hip-1} 51H-3L0 40L3 51H${hip-1}L${hip} 36Q6 28 9 23Q${w+2} 12 ${w} 10L4 6V2Z"/></g><path d="M-8 28h16M-5 9q5 4 10 0"/></svg>`);
  });
  group('Measurements');slider('height','Height');slider('shoulders','Shoulder width');slider('waist','Waist');slider('hips','Hip width');
  colors('skin','Skin tint','ffffff ffe6cb efc3a5 d6a081 b87b5f 945e4c 72483d');
 }else if(tab==='Face'){
  group('Facial features');slider('jaw','Jaw width');slider('cheeks','Cheek width');slider('nose','Nose projection');
  choices('buzz','Hair',{Cropped:1,Shaved:0});
  if(state.buzz)colors('hair','Crop color','211d20 291f20 573429 8c5c3c b8925c c9beb2');
  colors('eyes','Iris tint','ffffff b2caff 96d1a9 e3b079 977068');
 }else{
  choices('sleeve','Training top',{'Long sleeve':0,'Short sleeve':.17,'Cap sleeve':.24});
  for(const [k,title] of [['top','Top color'],['bottom','Leggings'],['trim','Trim']])colors(k,title,'29253f 7656db 344ca1 17837d cf485c ee8643 d5c8ff f4f3f1');
  el('p',panel,'hint','Compression kit preview · Colors are saved with your character.');
 }
 apply();
}
function setView(v){view=v;model?.frame(v);$('height').hidden=v!=='Full body';for(const b of $('views').children)b.classList.toggle('on',b.textContent===v)}
for(const t of ['Body','Face','Kit'])btn($('tabs'),t,()=>{tab=t;setView(t==='Face'?'Face':'Full body');draw()}).insertAdjacentHTML('afterbegin',icon(t));
for(const v of ['Full body','Torso','Face'])btn($('views'),v,()=>setView(v));
function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
for(const [k,fn] of Object.entries({Rotate:e=>{rotate=!rotate;model?.spin(rotate);e.currentTarget.classList.toggle('on',rotate)},'Reverse view':()=>model?.back(),'Reset camera':()=>setView(view),Snapshot:()=>{if(model)download(model.photo(),'forma.png')}})){
 const b=btn($('tools'),'',fn);b.title=k;b.setAttribute('aria-label',k);b.innerHTML=icon(k)
}
for(const k of ['open','save','reset'])$(k).insertAdjacentHTML('afterbegin',icon(k));
$('pen').innerHTML=icon('pen');$('name').oninput=e=>{state.name=e.target.value;apply()};
$('reset').onclick=()=>{state={...initial};tab='Body';setView('Full body');draw()};
$('save').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(profile(),null,2)],{type:'application/json'}));download(url,'forma-profile.json');setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>16384)throw Error();state=read(JSON.parse(await file.text()));draw();notice('Profile loaded')}catch{notice('Choose a valid Forma profile')}finally{e.target.value=''}};
draw();setView(view);
try{model=await createModel($('stage'));apply();setView(view);model.spin(rotate);$('loading').hidden=true}
catch(e){console.error(e);$('loading').textContent='Model unavailable. Check the GLB path and WebGL support.'}
