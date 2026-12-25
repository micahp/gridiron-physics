import * as T from '../../vendor/three.module.js';
import {OrbitControls} from '../../vendor/OrbitControls.js';
import {GLTFLoader} from '../../vendor/GLTFLoader.js';

const smooth=T.MathUtils.smoothstep;
const peak=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
export async function createModel(stage){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 stage.append(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.enablePan=false;controls.minZoom=.65;controls.maxZoom=3;
 controls.minPolarAngle=1.05;controls.maxPolarAngle=1.95;
 scene.add(new T.HemisphereLight(0xfffaff,0xffebe3,1.65));
 function light(color,power,x,y,z){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
 }
 light(0xfff1e5,2.05,-3,5,4);light(0xe0e7ff,1.05,4,2,2);light(0xfffaff,3,1,3,-3);
 const {scene:actor}=await new GLTFLoader().loadAsync('../../assets/photoreal/mh_player.glb');
 scene.add(actor);actor.updateMatrixWorld(true);
 const parts=[],uniforms={};
 for(const k of ['top','bottom','trim','skin','hair','eyes']) uniforms[k]={value:new T.Color()};
 uniforms.sleeve={value:0};uniforms.buzz={value:1};
 actor.traverse(mesh=>{
  if(!mesh.isMesh)return;
  mesh.frustumCulled=false;
  const geo=mesh.geometry,m=mesh.material,attr=geo.attributes.position;
  const rest=new T.BufferAttribute(new Float32Array(attr.count*3),3),v=new T.Vector3();
  for(let i=0;i<attr.count;i++){
   mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
   rest.setXYZ(i,v.x,v.y,v.z);
  }
  geo.setAttribute('rest',rest);
  parts.push({attr,base:attr.array.slice(),rest:rest.array});
  const skin=['MH_Body','MH_Head'].includes(m.name);
  const eye=m.name.startsWith('MH_Eye');
  if(!skin&&!eye)return;
  m.roughness=eye?.4:.72;
  m.customProgramCacheKey=()=>skin?'suit1':'iris1';
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='attribute vec3 rest; varying vec3 pRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npRest=rest;');
   shader.fragmentShader='varying vec3 pRest; uniform vec3 top,bottom,trim,skin,hair,eyes; uniform float sleeve,buzz;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 p=pRest;
    float x=abs(p.x);
    float grain=fract(sin(dot(floor(p.xy*1600.+p.z*700.),vec2(12.9898,78.233)))*43758.54);
    ${skin?`
    diffuseColor.rgb*=skin;
    float cuff=1.02+sleeve;
    float collar=1.47-0.04*smoothstep(0.0,0.08,p.z);
    bool arm=x>0.203 && p.y>0.78 && x>0.19+(1.25-p.y)*0.27;
    float forearm=p.y-.68*(x-(.45-sleeve*.74));
    if(p.y<collar && !(arm && forearm<cuff)){
      vec3 fabric=(arm || p.y>1.02)?top:bottom;
      if(!arm && p.y>1.005 && p.y<1.05)fabric=bottom*.62;
      if((!arm && abs(p.y-1.046)<.003) || abs(p.y-collar)<.009 || (arm && abs(forearm-cuff)<.012))fabric=trim;
      float seam=abs(p.y-(1.13+.47*x));
      if(x<.179 && seam<.003 && p.z>0.)fabric=mix(top,trim,.52);
      if(!arm && p.y<.98 && x>.145 && abs(p.z+.02)<.012)fabric=trim;
      if(p.y<.122)fabric=bottom*.45;
      diffuseColor.rgb=fabric*(.95+.10*grain);
    }
    float edge=1.666-.042*pow(min(1.,x/.081),3.)-.125*smoothstep(-.028,.062,.036-p.z);
    float mask=smoothstep(edge-.006,edge+.004,p.y+.003*(grain-.5));
    if(x>.072 && p.y<1.631 && p.z>-.048)mask*=smoothstep(1.619,1.632,p.y);
    if(buzz>.5)diffuseColor.rgb=mix(diffuseColor.rgb,hair*(.42+grain),mask);
    float brow=1.628+.008*sin((x-.014)*70.)-.006*smoothstep(.045,.06,x);
    float ink=smoothstep(.012,.019,x)*(1.-smoothstep(.042,.062,x))*(1.-smoothstep(.001,.005,abs(p.y-brow)));
    if(p.z>.071) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.009,.006),ink*(.65+.25*grain));
    `:`
    vec2 iris=vec2(x-.032,p.y-1.609);
    if(p.z>.103){
      diffuseColor.rgb*=1.75;
      if(length(iris)<.006)diffuseColor.rgb*=eyes;
      if(length(vec2(p.x-sign(p.x)*.032+.002,p.y-1.611))<.00085)diffuseColor.rgb=vec3(1.);
    }
    `}
   `);
  };
 });
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(128,128,0,128,128,128);
 gradient.addColorStop(0,'#28203b66');gradient.addColorStop(.48,'#28203b25');gradient.addColorStop(1,'#28203b00');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.28,.88),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 let view='Full body',height=1.72,spin=false,dirty=true,last=0;
 const invalidate=()=>dirty=true;
 controls.addEventListener('change',invalidate);
 function fit(){
  const w=stage.clientWidth,h=stage.clientHeight,ratio=w/h;
  const [size,y]=view==='Face'?[.45,1.566]:view==='Torso'?[1.02,1.29]:[Math.max(2.24,1.39/ratio),.81];
  const span=size*height/1.72;
  renderer.setSize(w,h);Object.assign(camera,{left:-span*ratio/2,right:span*ratio/2,top:span/2,bottom:-span/2});
  camera.updateProjectionMatrix();
  const dy=y*height/1.72-controls.target.y;
  camera.position.y+=dy;controls.target.y+=dy;controls.update();invalidate();
 }
 function frame(v){
  view=v;camera.zoom=1;camera.position.set(0,controls.target.y+(v==='Full body'?.62:0),4);
  fit();
 }
 function update(s){
  height=s.height/100;
  for(const k of ['top','bottom','trim','skin','hair','eyes']) uniforms[k].value.set(s[k]);
  uniforms.sleeve.value=s.sleeve;uniforms.buzz.value=s.buzz;
  actor.scale.setScalar(height/1.72);
  for(const {attr,base,rest} of parts){
   for(let i=0;i<base.length;i+=3){
    const x=rest[i],y=rest[i+1],z=rest[i+2],a=Math.abs(x);
    const waist=peak(y,1.065,.095)*(1-smooth(a,.17,.26))*s.waist*.0025;
    const hips=peak(y,.88,.125)*(1-smooth(a,.19,.28))*s.hips*.002;
    const upper=peak(y,1.338,.12)*smooth(a,.065,.18)*s.shoulders*.002;
    const jaw=peak(y,1.529,.036)*s.jaw*.002;
    const cheek=peak(y,1.58,.025)*s.cheeks*.0016;
    const nose=peak(y,1.574,.018)*peak(x,0,.014)*smooth(z,.105,.129)*s.nose*.00016;
    attr.array[i]=base[i]+x*(waist+hips+upper+jaw+cheek);
    attr.array[i+1]=base[i+1];
    attr.array[i+2]=base[i+2]+z*(waist+hips)*.8+nose;
   }
   attr.needsUpdate=true;
  }
  fit();
 }
 new ResizeObserver(fit).observe(stage);
 frame(view);
 renderer.setAnimationLoop(t=>{
  if(spin){const d=Math.min(50,t-last)*.00065;camera.position.applyAxisAngle(new T.Vector3(0,1,0),d);controls.update();dirty=true}
  last=t;
  if(dirty){renderer.render(scene,camera);dirty=false}
 });
 return {update,frame,spin:v=>spin=v,back(){camera.position.x*=-1;camera.position.z*=-1;controls.update()},photo(){renderer.render(scene,camera);return renderer.domElement.toDataURL()}};
}
