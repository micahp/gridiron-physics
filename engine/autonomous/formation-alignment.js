// Shared authored legal-line geometry for autonomous research calls.
// Centres are only a coarse proxy for helmets and feet: do not assert
// officiating completeness or articulated body legality from this check.
import {YD,FIELD_W_YD} from '../constants.js';
const LINE=new Set(['LT','LG','C','RG','RT']);
export function personnelPosition(formation,slot){
  if(LINE.has(slot))return 'OL';
  if(slot==='WR3'&&formation==='singleback_12')return 'TE';
  if(slot==='WR3'&&formation==='two_back_21')return 'FB';
  return slot.startsWith('WR')?'WR':slot;
}
export function legalLineOffsets(formation,offsets){
  const copy=Object.fromEntries(Object.entries(offsets).map(([s,p])=>[s,{...p}]));
  const ends=formation==='singleback_12'?['TE','WR3']:
    ['TE',['WR1','WR2'].find(s=>Math.sign(copy[s].l)!==Math.sign(copy.TE.l))];
  if(ends.some(x=>!x))throw new Error('no eligible end on both sides');
  const line=new Set([...LINE,...ends]);
  for(const [slot,p] of Object.entries(copy)){
    if(line.has(slot))p.f=-.28;
    else p.f=Math.min(p.f,-1.1);
  }
  return copy;
}
export function verifySnapAlignment(players,{los,ballY,dir,formation}){
  const positions=players.filter(p=>p.team==='O').map(p=>({
    slot:p.slot,player_id:p.id,position:personnelPosition(formation,p.slot),
    forward_yards:(p.p.x/YD-los)*dir,lateral_yards:(p.p.y/YD-ballY)*dir,
    field_yards:p.p.y/YD
  }));
  const line=positions.filter(p=>p.forward_yards>=-.5&&p.forward_yards<=.01)
    .sort((a,b)=>a.lateral_yards-b.lateral_yards);
  const ends=[line[0],line.at(-1)];
  const legal=positions.length===11&&line.length===7&&
    line.slice(1,-1).every(p=>LINE.has(p.slot))&&ends.every(p=>p&&['WR','TE'].includes(p.position))&&
    positions.filter(p=>!line.includes(p)).every(p=>p.forward_yards<=-1)&&
    positions.every(p=>p.field_yards>0&&p.field_yards<FIELD_W_YD);
  return {schema:'gridiron.snap-alignment-proxy.v1',legal,on_line_count:line.length,
    line_slots:line.map(p=>p.slot),eligible_end_slots:ends.filter(Boolean).map(p=>p.slot),positions};
}
