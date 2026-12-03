// Shared native/worker/browser entry for exact historical contact witnesses.
// Per-call repair flag; neither a global mode nor a different physics revision.
import {runViewerPlay} from './autonomous-playbook.js';
import {YD} from '../engine/constants.js';
export const CONTACT_CASES=['contact_curls_catch','contact_curls_deflection','contact_slant_flat'];
export function contactSetup(input){
 if(!CONTACT_CASES.includes(input.concept))throw Error('Unknown contact witness');
 return {concept:input.concept==='contact_slant_flat'?'slant_flat':'curls',personnel:'11',
  front:input.concept==='contact_slant_flat'?'nickel_over':'base_34_odd',shell:'zone',
  side:input.side??'right',direction:input.dir??1,seed:String(input.seed??300025),
  ol:76,dl:75,rb:78,tha:input.concept==='contact_curls_deflection'?85:75};
}
export function runContactLab(input,contactFixes){
 const options=contactSetup(input),{record,run,rosterInfo}=runViewerPlay(options,{contactFixes});
 const roster=run.roster.map(r=>({...rosterInfo.find(p=>p.id===r.id),...r}));
 const nativeReplay={...run,roster,frames:run.frames.map(f=>Array.from(f))};
 const B=roster.length*6;
 const frames=nativeReplay.frames.map((f,k)=>{
  const prev=nativeReplay.frames[Math.max(0,k-1)],next=nativeReplay.frames[Math.min(k+1,nativeReplay.frames.length-1)];
  const dt=(Math.min(k+1,nativeReplay.frames.length-1)-Math.max(0,k-1))/run.hz;
  const players=roster.map((r,i)=>{const b=i*6;return {id:r.id,slot:r.slot,team:r.team,p:{x:f[b]*YD,y:f[b+1]*YD},v:{x:dt?(next[b]-prev[b])*YD/dt:0,y:dt?(next[b+1]-prev[b+1])*YD/dt:0},h:f[b+2],pose:f[b+4],hasBall:f[b+5]>.5};});
  const holder=players.find(p=>p.hasBall)?.id??null;
  return {t:run.t0+k/run.hz,players,ball:{x:f[B]*YD,y:f[B+1]*YD,z:f[B+2],holder,state:holder?'held':null}};
 });
 return {kind:'contact',name:input.concept,contactFixes,setup:options,engine:record.diagnostics.scrimmage_kernel+' · contact fixes '+(contactFixes?'ON':'OFF'),
  dir:options.direction,los:run.line_of_scrimmage,seed:options.seed,hz:run.hz,roster,frames,events:run.events,nativeReplay,
  result:record.result,status:record.status,failure:record.failure,reconciliation:record.diagnostics.reconciliation,
  errors:record.status==='complete'&&record.diagnostics.reconciliation.ok?[]:[record.failure?.reason??'reconciliation failed']};
}
// Original UI exposed the final result throughout replay; candidate follows
// actual terminal time and is reversible, including a seek back from the end.
export function contactResultVisible(trace,time){
 if(!trace.contactFixes)return true;
 const whistle=trace.events.findLast(e=>e.type==='whistle');
 return time>=(whistle?.t??trace.frames.at(-1).t)-1e-6;
}
