import { benchGeometry } from './athlete.js';
import { animateAthlete } from './motion/playback.js';
// Longhorn country at dusk. Positions are in the renderer's yard coordinates.
import * as T from '../vendor/three.module.js';
const W = 160/3, PI=Math.PI;
const V=(x,y,z)=>new T.Vector3(x,y,z);
function canvas(w,h,draw){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=T.RepeatWrapping;
  return t;
}
function generator(){
  let a=30301;
  return ()=>((a=Math.imul(1664525,a)+1013904223>>>0)/4294967296);
}

// Rounded rectangular rings, with circular corners that widen up the decks.
function ring(offset,y){
  const points=[];
  for(let i=0;i<4;i++){
    const a=i*PI/2, x=i===0||i===3?52:-52,z=i<2?20:-20;
    for(let j=0;j<=12;j++){
      const b=a+PI*j/24;
      points.push(V(50+x+(18+offset)*Math.cos(b),y,W/2+z+(18+offset)*Math.sin(b)));
    }
    const count=i%2?12:32;
    for(let j=1;j<count;j++){
      const p=points[points.length-1].clone();
      if(i%2)p.z+=i===1?-40/count:40/count;
      else p.x+=i===0?-104/count:104/count;
      points.push(p);
    }
  }
  points.push(points[0]);
  return points;
}
function skyTexture(random){
  const N=256, values=Float32Array.from({length:N*N},random);
  const at=(x,y)=>values[(x&255)+256*(y&255)];
  function noise(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v;
  }
  return canvas(2048,512,(g,w,h)=>{
    const im=g.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const y=j/h,x=i/w,k=4*(j*w+i);
      const t=Math.max(0,(y-.38)/.62),glow=Math.exp(-Math.pow((x-.54)*7,2));
      const n=noise(x*16,y*14)*.55+noise(x*32,y*40)*.24+noise(x*64,y*80)*.12+noise(x*128,y*170)*.065+noise(x*256,y*300)*.035;
      const cloud=Math.min(1,Math.max(0,(n-.43)*5))*t;
      const light=glow*t*t;
      im.data[k]=20+100*t+175*light+75*t**5+cloud*(100-130*t);
      im.data[k+1]=36+96*t+61*light+35*t**5+cloud*(75-129*t);
      im.data[k+2]=76+115*t-58*light-59*t**5+cloud*(49-102*t);
      im.data[k+3]=255;
    }
    g.putImageData(im,0,0);
  });
}
function people(random){
  return canvas(2048,384,(g,w,h)=>{
    g.fillStyle='#152338';g.fillRect(0,0,w,h);
    for(let row=0;row<24;row++){
      const y=row*16;
      g.fillStyle='#080f20';g.fillRect(0,y+12,w,4);
      for(let x=0;x<w;x+=10){
        const col=x%512;
        if(col<28){
          g.fillStyle='#78818e';g.fillRect(x,y,10,14);
          g.fillStyle='#343e50';g.fillRect(x,y+7,10,2);continue;
        }
        g.fillStyle='#344b68';g.fillRect(x,y+2,9,9);
        if(random()<.12)continue;
        const u=x+random()*2,v=y+random()*3;
        g.fillStyle=['#922d18','#e95e22','#ff833b','#d5d4c8','#344260','#14182a','#ef652a','#536883','#bac2c6','#171726'][Math.floor(random()*10)];
        g.fillRect(u,v+5,8,8);g.fillStyle='#0005';g.fillRect(u,v+9,8,4);
        g.fillStyle=random()<.5?'#bb8262':'#80533e';g.fillRect(u+2,v+1,4,5);
        g.fillStyle=random()<.7?'#231e23':'#efe8cc';g.fillRect(u+1,v,6,2);
      }
    }
    for(let x=0;x<w;x+=512){
      g.fillStyle='#0c1221';g.fillRect(x+191,224,140,78);
      g.strokeStyle='#abb6bf';g.lineWidth=3;g.strokeRect(x+191,224,140,78);
      g.fillStyle='#eac886';g.fillRect(x+208,231,105,3);
      g.fillStyle='#0d182b';g.fillRect(x+239,298,40,86);
    }
  });
}

export function buildBowl(view){
  const {scene}=view,rand=generator();
  const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,side:T.DoubleSide,toneMapped:false});
  const mesh=(geo,mat)=>{const o=new T.Mesh(geo,mat);scene.add(o);return o};
  // Keep the generic Film Room stadium out of this scene.
  const dome=mesh(new T.SphereGeometry(490,64,24,0,PI*2,0,PI/2+.035),basic(0xffffff,skyTexture(rand)));
  dome.material.fog=false;dome.position.set(50,-6,W/2);
  scene.fog=new T.FogExp2('#e9b5a1',.0025);
  const positions=[],colors=[],indices=[];
  function quad(a,b,c,d,color){
    const n=positions.length/3;
    positions.push(...a.toArray(),...b.toArray(),...c.toArray(),...d.toArray());
    const col=new T.Color(color);
    for(let i=0;i<4;i++)colors.push(col.r,col.g,col.b);
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  function beam(a,b,size,color){
    const axis=b.clone().sub(a).normalize();
    const u=axis.clone().cross(Math.abs(axis.y)>.96?V(1,0,0):V(0,1,0)).normalize().multiplyScalar(size/2);
    const v=axis.clone().cross(u);
    const corners=[u.clone().add(v),v.clone().sub(u),u.clone().add(v).negate(),u.clone().sub(v)];
    for(let i=0;i<4;i++){
      const s=corners[i],t=corners[(i+1)%4];
      quad(a.clone().add(s),b.clone().add(s),b.clone().add(t),a.clone().add(t),color);
    }
  }
  function band(r,y,s,h,color,texture,reps=1){
    const A=ring(r,y),B=ring(s,h),pos=[],uv=[],idx=[];
    for(let i=0;i<A.length;i++){
      if(texture){
        const u=i*reps/(A.length-1);
        pos.push(...A[i].toArray(),...B[i].toArray());uv.push(u,0,u,1);
        const k=2*i;
        if(i)idx.push(k-2,k-1,k,k,k-1,k+1);
      }else if(i)quad(A[i-1],A[i],B[i],B[i-1],color);
    }
    if(texture){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(idx);mesh(geo,basic(color,texture));
    }
  }
  const fascia=canvas(2048,72,(g,w,h)=>{
    g.fillStyle='#0d1831';g.fillRect(0,0,w,h);
    g.fillStyle='#ff652a';g.fillRect(0,0,510,h);g.fillRect(1260,0,340,h);
    g.fillStyle='white';g.font='italic 900 50px Arial';g.textAlign='center';
    g.fillText('AUSTIN   ★',255,54);g.fillText('GRIDIRON    SATURDAY',882,54);g.fillText('SFL',1430,54);g.fillText('★   ★   ★',1820,54);
  });
  const suite=canvas(1024,64,(g,w,h)=>{
    g.fillStyle='#0a111f';g.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=32){
      const lit=rand()<.42;
      g.fillStyle=lit?'#b49269':'#344357';g.fillRect(x,7,28,48);
      g.fillStyle=lit?'#ffe4ab':'#677588';g.fillRect(x,8,28,4);
      for(let j=0;j<4;j++){g.fillStyle='#131729';g.fillRect(x+j*7,37+rand()*8,5,14)}
    }
  });
  const fans=people(rand);
  band(-1,0,-1,2.1,'#111b30');
  band(-1.05,.4,-1.05,1.75,'white',fascia,9);
  for(const [base,y,rows,rise,tint] of [[0,2,24,.466,'#f7dfd0'],[15,18.3,12,.55,'#cec5c9'],[22,30.2,20,.65,'#9e9eb0']]){
    const end=base+rows*.81,top=y+rows*rise;
    band(base-.05,y,end,top,tint,fans,6+Math.round(base/10));
    band(base-.1,y-.2,base-.1,y+.15,'#bec2cd');
    for(let j=0;j<rows;j+=4){
      const start=base+j*.81,level=y+j*rise;
      band(start,level,start,level+.105,'#171e2e');
    }
    const fence=ring(base-.05,y+.94);
    for(let j=0;j<fence.length-1;j++){
      const p=fence[j];
      beam(p,fence[j+1],.062,'#a4acba');
      beam(p,p.clone().add(V(0,-.96,0)),.075,'#b2bcc0');
    }
    band(end,top,end,top+.7,'#758398');
    if(base!==22){
      const edge=base===0?15:22,high=base===0?18.3:30.2;
      band(end,top,end,high,'white',suite,17);
      band(end,high-2,edge,high-2,'#111423');
      band(edge,high-2,edge,high-.25,'white',fascia,10);
      band(edge,high-2.2,edge,high-2,'#ffe6b3');
      band(edge,high-.25,edge,high,'#c5cdd4');
    }
  }
  // Two cantilevered grandstand roofs with rising ribs and triangulated girders.
  for(const sign of [-1,1]){
    const roof=(x,d,h=0)=>V(50+x,45+6*Math.cos(x/49)+h+(77-d)*.09,W/2+sign*d);
    for(let x=-76;x<76;x+=4){
      quad(roof(x,79),roof(x+4,79),roof(x+4,42),roof(x,42),x%8?'#222f42':'#253246');
      beam(roof(x,78),roof(x,42),.28,'#83909d');
      beam(roof(x,78,-4),roof(x,42,-1),.24,'#687887');
      for(let k=0;k<6;k++){
        const d=78-6*k,b=-4+.5*k;
        beam(roof(x,d),roof(x,d-3,b+.25),.14,'#85939f');
        beam(roof(x,d-3,b+.25),roof(x,d-6),.14,'#8091a1');
        beam(roof(x,d),roof(x+4,d),.16,'#5b6c7f');
      }
      beam(roof(x,42),roof(x+4,42),.55,'#b1bdc9');
      beam(roof(x,42,-1),roof(x+4,42,-1),.2,'#67778c');
      if(x%12===0)beam(roof(x,78),roof(x,78,-21),.8,'#293441');
    }
    // Ends of the field stay open to the city.
    for(let z=-24;z<=24;z+=8){
      const x=50+sign*108;
      beam(V(x,37,W/2+z),V(x,56,W/2+z),.65,'#202c40');
      if(z<24)beam(V(x,43,W/2+z),V(x,52,W/2+z+8),.35,'#3f4b61');
    }
    for(const z of [-30,30]){
      const x=50+sign*99;
      beam(V(x,39,W/2+z),V(x,61,W/2+z),.38,'#3b4253');
      for(let k=0;k<5;k++){
        const v=61-k*.55;
        quad(V(x,v,z+W/2),V(x,v-.55,z+W/2),V(x+3,v-.25,z+W/2+1.5),V(x+3,v+.3,z+W/2+1.5),k%2?'#f06328':'#e6e4dc');
      }
    }
  }
  // Illuminated high-rise silhouettes beyond the end stands.
  for(let i=0;i<155;i++){
    const a=rand()*2*PI,r=235+rand()*90,h=38+rand()**3*68+(i%12===0?14:0);
    const x=50+r*Math.cos(a),z=W/2+r*Math.sin(a),w=3+rand()*7;
    const point=(dx,y,dz)=>V(x+dx,y,z+dz);
    quad(point(-w,0,-w),point(w,0,-w),point(w,h,-w),point(-w,h,-w),'#2a354b');
    quad(point(w,0,-w),point(w,0,w),point(w,h,w),point(w,h,-w),'#475369');
    if(i%3===0)beam(point(0,h,0),point(0,h+9,0),.5,'#293549');
    for(let y=47;y<h-2;y+=2.8)if(rand()<.6)quad(point(-w,y,-w-.1),point(w,y,-w-.1),point(w,y+.5,-w-.1),point(-w,y+.5,-w-.1),'#f3b276');
  }
  const glow=canvas(256,256,g=>{
    const grad=g.createRadialGradient(128,128,1,128,128,128);
    for(const [i,c] of [[0,'#fffffff0'],[.16,'#d7efff80'],[.4,'#8fbaff25'],[1,'#80aaff00']])grad.addColorStop(i,c);
    g.fillStyle=grad;g.fillRect(0,0,256,256);
  });
  for(const s of [-1,1])for(let x=-64;x<=64;x+=16){
    const y=44+6*Math.cos(x/49)+2.9;
    const a=50+x,b=W/2+s*42;
    for(let i=-5;i<=5;i++)for(let j=0;j<2;j++){
      const l=a+i*.83,h=y-j*.73;
      quad(V(l,h,b),V(l+.7,h,b),V(l+.7,h+.6,b),V(l,h+.6,b),'#fffcf1');
    }
    const lamp=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    lamp.position.set(a,y,b-s);lamp.scale.set(29,16,1);scene.add(lamp);
  }
  const board=canvas(1024,320,()=>{});
  for(const s of [-1,1]){
    const x=50+s*101;
    const screen=mesh(new T.PlaneGeometry(46,14.375),basic('white',board));
    screen.position.set(x,49,W/2);screen.rotation.y=-s*PI/2;
    for(const y of [41.5,56.5])beam(V(x,y,W/2-24),V(x,y,W/2+24),1,'#111726');
    for(const z of [-23.5,23.5])beam(V(x,41,W/2+z),V(x,57,W/2+z),1,'#131b29');
  }
  // Sideline turf, boundary, pylons and bench areas.
  for(const s of [-1,1]){
    const z=W/2+s*(W/2+1);
    quad(V(-10,.01,z-s),V(110,.01,z-s),V(110,.01,z+s),V(-10,.01,z+s),'#e7e4d8');
    for(const x of [0,100])beam(V(x,0,z-s),V(x,.58,z-s),.19,'#ff5716');
    for(let x=20;x<=80;x+=8){
      beam(V(x,.55,z+5*s),V(x+5,.55,z+5*s),.55,'#b4c1ca');
    }
  }
  const benches=[];
  let teamKey;
  function substitutes(a,b){
    if(teamKey===a[2]+b[2])return;
    teamKey=a[2]+b[2];
    for(const obj of benches){
      scene.remove(obj);obj.dispose();obj.geometry.dispose();obj.material.dispose();
    }
    benches.length=0;
    const seed=generator();
    for(const s of [-1,1]){
      const club=s>0?a:b;
      const geometry=benchGeometry({jersey:s>0?club[4]:'#f4f5f2',helmet:club[3]},animateAthlete);
      const obj=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({vertexColors:true,toneMapped:false}),24);
      for(let i=0;i<24;i++){
        const h=.93+seed()*.13;
        const transform=new T.Matrix4().makeRotationY(s*Math.PI/2+seed()*.48-.24);
        transform.scale(V(h,h,h)).setPosition(20+i*2.63+seed(),0,W/2+s*(W/2+3+seed()*1.7));
        obj.setMatrixAt(i,transform);
      }
      benches.push(obj);scene.add(obj);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  let lastScore;
  return (a,b,m)=>{
    const key=[a[2],b[2],m.q,...m.score].join();
    if(key===lastScore)return;
    lastScore=key;
    substitutes(a,b);
    const g=board.image.getContext('2d');
    g.fillStyle='#091529';g.fillRect(0,0,1024,320);
    g.textAlign='center';g.fillStyle='#eff4ff';g.font='italic 900 51px Arial';
    g.fillText('★   GRIDIRON   SATURDAY   ★',512,66);
    for(const [i,team] of [a,b].entries()){
      g.fillStyle=team[3];g.fillRect(i*514,90,510,180);
      g.fillStyle='white';g.font='bold 85px Arial';g.fillText(team[2],146+i*514,210);
      g.font='900 136px Arial';g.fillText(m.score[i],380+i*514,228);
    }
    g.font='bold 29px Arial';g.fillText('H I L L   C O U N T R Y     •     A U S T I N ,   T X',512,307);
    board.needsUpdate=true;
  };
}

// Front row of the camera box. Seats are instanced, with a sloping concrete
// riser and handrails. Only displayed in the spectator camera.
export function spectatorBox(scene){
  const box=new T.Group();
  scene.add(box);
  function part(geometry,color,matrices){
    const mat=new T.MeshPhongMaterial({color,shininess:18});
    const m=new T.InstancedMesh(geometry,mat,matrices.length);
    matrices.forEach((a,i)=>m.setMatrixAt(i,a));
    box.add(m);
  }
  const matrix=(x,y,z,tilt=0)=>new T.Matrix4().makeRotationX(tilt).setPosition(x,y,z);
  const backs=[],seat=[],arms=[],steps=[],rivets=[],posts=[],rails=[];
  for(let j=0;j<3;j++){
    const y=-1.96-.46*j,z=-1.64-.83*j;
    steps.push(matrix(0,y-.25,z));
    for(let i=-11;i<=11;i++){
      const x=i*.59;
      backs.push(matrix(x,y+.69,z+.19,.13));
      seat.push(matrix(x,y+.41,z-.03));
      arms.push(matrix(x-.28,y+.58,z));
      rivets.push(matrix(x,y+.86,z+.26));
    }
  }
  for(let i=-4;i<=4;i++)posts.push(matrix(i*1.67,-2.22,-3.89));
  rails.push(matrix(0,-1.63,-3.89));
  part(new T.BoxGeometry(13.7,.5,.84),'#33455c',steps);
  part(new T.BoxGeometry(.526,.51,.073),'#183257',backs);
  part(new T.BoxGeometry(.526,.085,.46),'#112344',seat);
  part(new T.BoxGeometry(.045,.055,.34),'#526175',arms);
  part(new T.BoxGeometry(.083,.042,.005),'#ddd5b5',rivets);
  part(new T.BoxGeometry(.04,1.22,.04),'#687681',posts);
  part(new T.BoxGeometry(13.5,.045,.05),'#8998a2',rails);
  box.visible=false;
  return box;
}
