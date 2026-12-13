// Saturday • one skinned draw per athlete. Each vertex starts in its joint's
// local space. Rigid pads overlap at seams like separate pieces of equipment.
import * as T from '../vendor/three.module.js';
import { ORDER } from './motion/skeleton.js';

const white='#fffaf0', dark='#101932', steel='#8995ae';
const skins=['#643421','#ad6540','#63311f','#e7a676','#874423','#bc724b'];
const palette={
  '#ac3414':['#ff5215','#8c260f','#fff3db','#121c33'],
  '#1646ae':['#2162ff','#102868','#ffda68','#103584'],
  '#582b90':['#863ad4','#351657','#9cfaff','#33145f'],
  '#006450':['#008564','#07392f','#ffcb48','#103b35']
};
const digits=['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];
const bars=[[0,1,1,.31],[.36,.5,.28,1],[.36,-.5,.28,1],[0,-1,1,.31],[-.36,-.5,.28,1],[-.36,.5,.28,1],[0,0,1,.31]];
const vec=(...a)=>new T.Vector3(...a);
const colors=new Map();
function rgb(hex){
  if(!colors.has(hex))colors.set(hex,new T.Color(hex).toArray());
  return colors.get(hex);
}

export function athlete(info,kit){
  const away=kit.jersey==='#f4f5f2';
  const [team,deep,accent,shell]=palette[kit.helmet]||[kit.jersey,kit.helmet,white,dark];
  const shirt=away?white:team, ink=away?deep:white, pant=away?deep:white;
  const trim=away?team:deep;
  const skin=skins[(Number(info.jersey)||1)%skins.length];
  const bulk=Math.max(.96,Math.min(1.14,1+((info.physics?.mass||100)-100)/265));
  const height=(info.physics?.height||1.88)/1.88;
  const pos=[],col=[],joints=[],weights=[],idx=[];
  let bone;
  function vertex(x,y,z,color){
    pos.push(x,y,z);col.push(...rgb(color));
    joints.push(bone,0,0,0);weights.push(1,0,0,0);
  }
  // Profile entries are [height, depth, half width, forward offset].
  function form(name,color,rows,z=0,steps=12,shape=1){
    if(info.bench)steps=6;
    bone=ORDER.indexOf(name);
    const start=pos.length/3;
    const raised=x=>Math.sign(x)*Math.pow(Math.abs(x),shape);
    for(const [y,a,b,x=0] of rows)for(let i=0;i<steps;i++){
      const t=i*2*Math.PI/steps;
      vertex(x+a*raised(Math.cos(t)),y,z+b*raised(Math.sin(t)),color);
    }
    const last=start+(rows.length-1)*steps;
    for(let i=0;i<steps;i++){
      const j=(i+1)%steps;
      for(let r=start;r<last;r+=steps)idx.push(r+i,r+i+steps,r+j,r+j,r+i+steps,r+j+steps);
      if(i>0&&i+1<steps)idx.push(start,start+i,start+j,last,last+j,last+i);
    }
  }
  function oval(name,color,x,y,z,a,b,c,n=10){
    form(name,color,[-1,-.72,0,.72,1].map(u=>{
      const r=Math.sqrt(1-.98*u*u);
      return [y+u*b,r*a,r*c,x];
    }),z,n);
  }
  function rod(name,color,r,...path){
    if(info.bench)return;
    bone=ORDER.indexOf(name);
    for(let i=1;i<path.length;i++){
      const a=vec(...path[i-1]),b=vec(...path[i]),axis=b.clone().sub(a).normalize();
      const u=vec(0,1,0);if(Math.abs(axis.y)>.9)u.set(0,0,1);
      u.cross(axis).normalize();const v=u.clone().cross(axis);
      const base=pos.length/3;
      for(let j=0;j<6;j++){
        const t=j*Math.PI/3;
        for(const p of [a,b]){
          const q=p.clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t));
          vertex(q.x,q.y,q.z,color);
        }
        const l=base+j*2,k=base+(j+1)%6*2;
        idx.push(l,l+1,k,k,l+1,k+1);
      }
    }
  }
  // Flat ink on the jersey. The oriented winding keeps both sides readable.
  function patch(name,color,points,flip=false){
    bone=ORDER.indexOf(name);
    const n=pos.length/3;
    for(const p of points)vertex(...p,color);
    for(let i=1;i<points.length-1;i++)idx.push(n,n+i+(flip?1:0),n+i+(flip?0:1));
  }
  form('pelvis',pant,[[-.137,.115,.177],[-.046,.164,.224],[.11,.15,.201]],0,12,.72);
  form('pelvis',dark,[[.049,.165,.22],[.096,.166,.219]],0,12,.7);
  form('spine',shirt,[[-.026,.155,.204],[.08,.16,.211],[.25,.18,.247]],0,12,.72);
  form('chest',shirt,[[-.148,.152,.19],[-.088,.18,.235],[.205,.18,.28],[.26,.164,.284],[.318,.12,.2]],0,16,.56);
  form('chest',trim,[[.279,.141,.163],[.32,.145,.153],[.33,.104,.128]]);
  form('neck',skin,[[-.069,.107,.105],[.114,.103,.106]]);
  const number=info.bench?'':String(info.jersey||'0');
  for(const s of [-1,1]){
    const rect=(color,x,y,z,w,h)=>{
      const point=(a,b)=>[s*x,y+b*h,-s*(z+a*w)];
      patch('chest',color,[point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5)]);
    };
    for(let i=0;i<number.length;i++){
      const glyph=digits[Number(number[i])]||digits[0];
      for(const [depth,color,pad] of [[.183,away?team:deep,.012],[.186,ink,0]]){
        bars.forEach(([u,v,w,h],k)=>{
          if(glyph[k]==='1')rect(color,depth,.058+v*.119,(i-(number.length-1)/2)*.157+(number[i]==='1'?0:u)*.132,w*.132+pad,h*.119+pad);
        });
      }
    }
    rect(ink,.182,.231,0,.17,.016);
    oval('chest',shirt,0,.215,s*.248,.19,.124,.151);
    const side=s>0?'R':'L',sh='sh'+side,el='el'+side,wr='wr'+side,hip='hip'+side,kn='kn'+side,an='an'+side;
    form(sh,shirt,[[-.186,.105,.114],[-.072,.132,.139],[.026,.159,.149],[.094,.105,.102]],s*.042);
    form(sh,trim,[[-.19,.108,.116],[-.122,.128,.129]],s*.042);
    form(sh,away?accent:white,[[-.163,.122,.127],[-.137,.129,.132]],s*.042);
    form(sh,skin,[[-.337,.062,.06],[-.262,.084,.086],[-.201,.09,.091],[-.14,.076,.082]],s*.017,9);
    form(el,skin,[[-.268,.052,.055],[-.12,.076,.074],[-.057,.084,.08],[.024,.069,.067]],0,9);
    form(el,white,[[-.252,.065,.062],[-.188,.067,.066]],0,9);
    form(el,deep,[[-.257,.064,.065],[-.231,.068,.065]],0,9);
    oval(wr,away?team:dark,.003,-.07,0,.068,.105,.064,8);
    oval(wr,ink,.052,-.067,-s*.029,.03,.057,.034,7);
    form(hip,pant,[[-.483,.078,.079],[-.36,.107,.108,.012],[-.184,.133,.121,.011],[-.03,.141,.124],[.064,.109,.103]],s*.007,10);
    for(const off of [-.024,.024])rod(hip,off>0?team:away?accent:deep,.017,[off,-.033,s*.122],[off,-.185,s*.124],[off,-.357,s*.108]);
    oval(kn,pant,.021,.002,0,.099,.107,.091);
    form(kn,deep,[[-.445,.053,.051],[-.33,.061,.062],[-.184,.085,.084,-.018],[-.07,.079,.081],[.022,.071,.076]],0,10);
    form(kn,team,[[-.185,.091,.088,-.016],[-.087,.084,.085,-.009]],0,10);
    form(kn,white,[[-.141,.091,.088,-.016],[-.115,.09,.088,-.014]],0,10);
    form(an,dark,[[-.076,.151,.079,.056],[-.037,.162,.081,.056],[.01,.144,.076,.047],[.067,.079,.065,-.005]],0,10,.72);
    form(an,away?white:team,[[-.081,.153,.08,.055],[-.061,.16,.083,.055]],0,10,.72);
    for(const x of [.044,.078,.112])rod(an,white,.007,[x,.04-x*.23,-.046],[x,.04-x*.23,.046]);
  }
  // Oversized hard shell, recessed dark visor, two-tone racing stripe and cage.
  form('head',shell,[[-.116,.13,.176,-.039],[-.055,.169,.204,-.032],[.089,.218,.208],[.167,.19,.18],[.219,.119,.123],[.244,.042,.055]],0,16);
  const crown=[[-.18,-.083],[-.204,-.022],[-.217,.09],[-.191,.17],[-.119,.224],[-.043,.249],[.043,.249],[.119,.224],[.191,.17],[.218,.09]];
  for(let i=1;i<crown.length;i++){
    const [x,y]=crown[i-1],[u,v]=crown[i];
    for(const [offset,w,color] of [[0,.025,white],[-.036,.008,team],[.036,.008,team]]){
      patch('head',color,[[x,y,offset+w],[u,v,offset+w],[u,v,offset-w],[x,y,offset-w]]);
    }
  }
  form('head','#0a1326',[[-.101,.138,.125,.071],[-.04,.174,.173,.059],[.052,.173,.183,.061],[.092,.15,.171,.052]],0,16);
  form('head','#4974a4',[[.044,.176,.177,.061],[.061,.175,.178,.061]],0,16);
  for(const s of [-1,1]){
    oval('head',shell,.016,-.028,s*.17,.098,.116,.039);
    oval('head',dark,.019,-.052,s*.207,.026,.026,.007,8);
    oval('head',accent,-.029,.073,s*.207,.066,.066,.011);
    oval('head',team,-.029,.073,s*.217,.048,.048,.007);
    rod('head',steel,.014,[.081,.01,s*.177],[.219,-.071,s*.15],[.287,-.084,s*.082],[.289,-.084,0]);
    rod('head',white,.012,[.083,-.064,s*.167],[.181,-.147,s*.123],[.258,-.163,s*.066],[.259,-.163,0]);
    rod('head',steel,.011,[.282,-.081,s*.07],[.258,-.164,s*.066]);
    rod('head',steel,.011,[.192,-.052,s*.155],[.178,-.144,s*.123]);
  }
  oval('head',white,.153,-.129,0,.068,.042,.084);

  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  geo.setIndex(idx);geo.computeVertexNormals();
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:21,specular:0x202532,toneMapped:false});
  const mesh=new T.SkinnedMesh(geo,mat);
  const bones=ORDER.map(name=>{
    const b=new T.Bone();b.name=name;b.matrixAutoUpdate=false;mesh.add(b);return b;
  });
  mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled=false;
  mesh.scale.set(1.06*bulk,height,1.09*bulk).divideScalar(.9144);
  const root=new T.Group();
  const ring=new T.Mesh(new T.RingGeometry(.63,.695,40),new T.MeshBasicMaterial({color:'#ffda42',side:T.DoubleSide,toneMapped:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.042;ring.visible=false;
  root.add(mesh,ring);
  root.userData={mesh,bones,ring,id:info.id};
  return root;
}

// Bake a sideline pose once per uniform. The substitutes share two instanced
// meshes instead of running dozens of extra skeletons and controllers.
export function benchGeometry(kit,animate){
  const model=athlete({id:'D.NB',jersey:'',bench:true},kit);
  const {mesh,bones}=model.userData;
  animate(model,{frames:[[0,0,0,0,0,0]],roster:[{id:'D.NB'}],hz:30},0,0);
  const g=mesh.geometry,position=g.attributes.position,index=g.attributes.skinIndex;
  const v=vec();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(bones[index.getX(i)].matrix);
    v.multiply(mesh.scale).add(mesh.position);
    position.setXYZ(i,v.x,v.y,v.z);
  }
  g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');
  g.computeVertexNormals();
  mesh.skeleton.dispose();
  mesh.material.dispose();
  model.userData.ring.geometry.dispose();model.userData.ring.material.dispose();
  return g;
}
