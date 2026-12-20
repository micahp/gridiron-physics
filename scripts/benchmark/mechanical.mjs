import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, statSync, existsSync, unlinkSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const VERSION = 'mechanical-v1';
const schemas = new Set(['gridiron.autonomous-result.v1','gridiron.autonomous-special-teams.v1']);
const finite = Number.isFinite;
const dist = (a,b) => a && b ? Math.hypot(a[0]-b[0],a[1]-b[1]) : null;
const sha = b => createHash('sha256').update(b).digest('hex');
const q = (xs,p) => {const a=xs.filter(finite).sort((a,b)=>a-b);if(!a.length)return null;const i=(a.length-1)*p,j=Math.floor(i);return a[j]+(a[Math.ceil(i)]-a[j])*(i-j);};
const preferred = x => [x?.engine_result,x?.result,x].find(r=>schemas.has(r?.schema_version)&&typeof r.status==='string');
export function* executions(x){
 if(schemas.has(x?.schema_version)){yield {path:'native',result:preferred(x)};return;}
 if(Array.isArray(x)){for(let i=0;i<x.length;i++)for(const r of executions(x[i]))yield {...r,path:i+'/'+r.path};return;}
 const g=x?.record??x;
 if(!g)return;
 if(Array.isArray(g.drives)){
  for(const [i,d] of g.drives.entries()){
   for(const [j,p] of (d.plays??[]).entries())yield {path:'drive/'+i+'/play/'+j,result:preferred(p.autonomous_execution)};
   const t=d.points_scored_on_drive?.try;
   if(t)yield {path:'drive/'+i+'/try',result:preferred(t.execution??t.autonomous_execution)};
  }
  for(const [i,k] of (g.kickoffs??[]).entries()){yield {path:'kickoff/'+i,result:preferred(k.execution)};if(k.try)yield {path:'kickoff/'+i+'/try',result:preferred(k.try.execution)};}
 }else if(preferred(g))yield {path:'execution',result:preferred(g)};
}
function framePoint(f,i){const x=f?.[6*i],y=f?.[6*i+1];return finite(x)&&finite(y)?[x,y]:null;}
export function measure(r){
 const events=Array.isArray(r?.events)?r.events.filter(e=>finite(e?.t)&&typeof e.type==='string').sort((a,b)=>a.t-b.t):[];
 const tr=r?.trajectory, roster=tr?.roster??[], frames=tr?.frames;
 const hz=tr?.hz,t0=tr?.t0;
 const tracking=Array.isArray(frames)&&frames.length>1&&Array.isArray(roster)&&roster.length>0&&tr.stride===6*(roster.length+1)&&finite(hz)&&hz>0&&finite(t0)&&frames.every(f=>f?.length===tr.stride&&roster.every((_,i)=>framePoint(f,i)));
 const whistle=events.find(e=>e.type==='whistle')?.t;
 const end=whistle??r?.result?.live_elapsed_seconds??r?.result?.elapsed_seconds??null;
 const direction=r?.situation?.offense_direction,los=r?.situation?.yardline_100;
 const hasField=(direction===1||direction===-1)&&finite(los);
 const family=r?.call?.family??r?.kind??null;
 const first=type=>events.find(e=>e.type===type);
 const stop=events.find(e=>['throw','throwaway','sack','handoff','scramble','whistle'].includes(e.type))?.t??end;
 const active=tracking?frames.map((f,i)=>({f,t:t0+i/hz})).filter(x=>!finite(end)||x.t<=end+1e-6):[];
 const assignments=new Map(events.filter(e=>e.type==='assignment_executed').map(e=>[e.player_id,e.task]));
 const players=[],interactions=[],samples=[];
 const metric=(scope,entity,name,value,unit,t=null)=>{if(finite(value))samples.push({scope,entity,name,value,unit,t});};
 for(const [i,p] of roster.entries()){
  const task=assignments.get(p.id)??r?.call?.assignments?.[p.team===r?.call?.offense?'offense':'defense']?.[p.slot];
  const opponents=roster.map((o,j)=>o.team!==p.team?j:-1).filter(j=>j>=0);
  const position=p.personnel_position??p.slot??null;
  players.push({id:p.id,team:p.team,position,slot:p.slot,assignment:task?.kind??null});
  if(!active.length)continue;
  const pts=active.map(x=>framePoint(x.f,i)),speeds=[],accelerations=[],seps=[];let path=0;
  for(let j=1;j<pts.length;j++){const d=dist(pts[j],pts[j-1]);path+=d;speeds.push(d*hz);if(speeds.length>1)accelerations.push((speeds.at(-1)-speeds.at(-2))*hz);}
  for(const {f} of active)if(opponents.length)seps.push(Math.min(...opponents.map(j=>dist(framePoint(f,i),framePoint(f,j)))));
  metric('player',p.id,'path_yards',path,'yd');
  metric('player',p.id,'speed_p90',q(speeds,.9),'yd/s');
  metric('player',p.id,'acceleration_p90',q(accelerations,.9),'yd/s2');
  metric('player',p.id,'nearest_opponent_p50',q(seps,.5),'yd');
  if(hasField)metric('player',p.id,'final_forward_depth',direction*(pts.at(-1)[0]-los),'yd');
  for(const t of [.5,1,1.5,2,2.5,3,4,5]){
   const j=Math.round((t-t0)*hz);if(j<0||j>=active.length||Math.abs(active[j].t-t)>0.5/hz+1e-6||(finite(end)&&t>end))continue;
   metric('player',p.id,'displacement_at_t',dist(pts[j],pts[0]),'yd',t);
   if(hasField)metric('player',p.id,'forward_depth_at_t',direction*(pts[j][0]-los),'yd',t);
   if(opponents.length)metric('player',p.id,'nearest_opponent_at_t',Math.min(...opponents.map(k=>dist(pts[j],framePoint(active[j].f,k)))),'yd',t);
   if(family==='pass'&&p.slot==='QB'&&finite(stop)&&t<stop){
    const rushers=opponents.filter(k=>['rush','blitz'].includes((assignments.get(roster[k].id)??r?.call?.assignments?.defense?.[roster[k].slot])?.kind));
    if(rushers.length)metric('player',p.id,'assigned_rusher_distance_at_risk',Math.min(...rushers.map(k=>dist(pts[j],framePoint(active[j].f,k)))),'yd',t);
   }
  }
  if(task?.kind==='route'){
   for(let j=2;j<pts.length;j++){
    const a=[pts[j-1][0]-pts[j-2][0],pts[j-1][1]-pts[j-2][1]],b=[pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]];
    const den=Math.hypot(...a)*Math.hypot(...b);
    if(Math.hypot(...a)*hz>1&&Math.hypot(...b)*hz>1&&den>0&&(a[0]*b[0]+a[1]*b[1])/den<Math.cos(Math.PI/4)){
     metric('player',p.id,'first_frame_turn_proxy',active[j].t,'s');if(hasField)metric('player',p.id,'first_frame_turn_depth_proxy',direction*(pts[j][0]-los),'yd');break;
    }
   }
  }
 }
 const open=new Map();
 for(const e of events){
  if(e.type==='block_engage'||e.type==='block_release'){
   const key=JSON.stringify([e.blocker_id,e.defender_id]);
   if(e.type==='block_engage'&&!open.has(key))open.set(key,e);
   else if(e.type==='block_release'&&open.has(key)){const a=open.get(key);open.delete(key);interactions.push({type:'block',a:a.blocker_id,b:a.defender_id,start:a.t,end:e.t,censored:finite(whistle)&&Math.abs(e.t-whistle)<1e-6?1:0});}
  }
  if(['tackle_contact','broken_tackle','tackle_attempt'].includes(e.type)){
   const pt=e.carrier_spot;
   interactions.push({type:e.type,a:e.defender_id,b:e.carrier_id,start:e.t,end:e.t,censored:0,carrier_x:finite(pt?.x)?pt.x:null,carrier_y:finite(pt?.y)?pt.y:null});
   if(hasField&&finite(pt?.x))metric('event',e.carrier_id,e.type+'_forward_depth',direction*(pt.x-los),'yd',e.t);
  }
 }
 for(const e of open.values())interactions.push({type:'block',a:e.blocker_id,b:e.defender_id,start:e.t,end:finite(end)?end:null,censored:1});
 for(const type of ['snap_receive','throw','sack','handoff','scramble','catch','tackle_contact','long_snap','snap_catch','ball_placed','kick_plant','kick_foot_contact','field_goal_kick','punt','kickoff','whistle']){
  const e=first(type);if(e)metric('snap','',type+'_time',e.t,'s');
 }
 return {tracking:!!tracking,eventsAvailable:Array.isArray(r?.events),family,end,players,interactions,samples,events};
}
export function collect({inputs,out,inventoryOnly=false,expect,maxOutputMb=256}){
 const files=[];
 function visit(p){const s=statSync(p);if(s.isDirectory()){for(const n of readdirSync(p).sort())visit(join(p,n));}else if(/\.json(\.gz)?$/.test(p))files.push(p);}
 for(const p of inputs)visit(resolve(p));
 let db,created=false,n=0,tracked=0,missing=0,events=0;
 try{
 if(!inventoryOnly){
 if(!out||existsSync(out))throw Error('new --out database required');
 db=new DatabaseSync(out);created=true;db.exec(`PRAGMA journal_mode=DELETE; PRAGMA page_size=4096; PRAGMA max_page_count=${Math.floor(maxOutputMb*1048576/4096)};
 CREATE TABLE mechanical_metadata(key TEXT PRIMARY KEY,value TEXT);
 CREATE TABLE mechanical_runs(id INTEGER PRIMARY KEY,path TEXT,sha256 TEXT);
 CREATE TABLE mechanical_snaps(id INTEGER PRIMARY KEY,run_id INTEGER,path TEXT,family TEXT,down INTEGER,distance REAL,field_spot REAL,direction INTEGER,coverage TEXT,front TEXT,status TEXT,tracking INTEGER,events_available INTEGER,end_seconds REAL);
 CREATE TABLE mechanical_players(snap_id INTEGER,player_id TEXT,team TEXT,position TEXT,slot TEXT,assignment TEXT);
 CREATE TABLE mechanical_interactions(snap_id INTEGER,type TEXT,actor TEXT,opponent TEXT,start_seconds REAL,end_seconds REAL,censored INTEGER,carrier_x REAL,carrier_y REAL);
 CREATE TABLE mechanical_events(snap_id INTEGER,type TEXT,t REAL,player TEXT,detail TEXT);
 CREATE TABLE mechanical_samples(snap_id INTEGER,scope TEXT,entity TEXT,metric TEXT,value REAL,unit TEXT,t REAL);
 BEGIN;`);
 db.prepare('INSERT INTO mechanical_metadata VALUES (?,?)').run('version',VERSION);
 }
 const statements=new Map();
 const insert=(table,args)=>{if(!db)return;if(!statements.has(table))statements.set(table,db.prepare('INSERT INTO '+table+' VALUES ('+args.map(()=>'?').join(',')+')'));statements.get(table).run(...args.map(x=>x??null));};
 for(const [i,file] of files.entries()){
  const raw=readFileSync(file),data=JSON.parse(file.endsWith('.gz')?gunzipSync(raw):raw);
  insert('mechanical_runs',[i+1,file,sha(raw)]);
  for(const {path,result:r} of executions(data)){
   n++;const m=measure(r);tracked+=Number(m.tracking);missing+=Number(!r);events+=Number(m.eventsAvailable);
   insert('mechanical_snaps',[n,i+1,path,m.family,r?.situation?.down,r?.situation?.yards_to_go,r?.situation?.yardline_100,r?.situation?.offense_direction,r?.call?.coverage,r?.call?.front,r?.status,m.tracking?1:0,m.eventsAvailable?1:0,m.end]);
   for(const p of m.players)insert('mechanical_players',[n,p.id,p.team,p.position,p.slot,p.assignment]);
   for(const x of m.interactions)insert('mechanical_interactions',[n,x.type,x.a,x.b,x.start,x.end,x.censored,x.carrier_x,x.carrier_y]);
   for(const e of m.events)if(!['decision','assignment_executed','perception'].includes(e.type))insert('mechanical_events',[n,e.type,e.t,e.player_id??e.carrier_id??e.quarterback_id??e.kicker_id,JSON.stringify(e)]);
   for(const s of m.samples)insert('mechanical_samples',[n,s.scope,s.entity,s.name,s.value,s.unit,s.t]);
  }
 }
 if(!n)throw Error('no recognized executions');
 if(expect!==undefined&&n!==expect)throw Error('expected '+expect+' snaps, got '+n);
 db?.exec('COMMIT');db?.close();db=null;
 return {version:VERSION,files:files.length,snaps:n,tracked,missing,events};
 }catch(e){if(db){try{db.close();}catch{}}if(created)for(const p of [out,out+'-journal'])if(existsSync(p))unlinkSync(p);throw e;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const a=process.argv.slice(2),inputs=[];let out,inventoryOnly=false,expect,maxOutputMb;
 for(let i=0;i<a.length;i++){switch(a[i]){case '--input':inputs.push(a[++i]);break;case '--out':out=a[++i];break;case '--inventory-only':inventoryOnly=true;break;case '--expect':expect=Number(a[++i]);break;case '--max-output-mb':maxOutputMb=Number(a[++i]);break;default:throw Error('unknown argument '+a[i]);}}
 if(!inputs.length||expect!==undefined&&(!Number.isInteger(expect)||expect<1)||maxOutputMb!==undefined&&(!finite(maxOutputMb)||maxOutputMb<=0))throw Error('valid --input / --expect / --max-output-mb required');
 console.log(JSON.stringify(collect({inputs,out,inventoryOnly,expect,maxOutputMb}),null,2));
}
