// Shared authored legal-line geometry for autonomous research calls.
// Centres are only a coarse proxy for helmets and feet: do not assert
// officiating completeness or articulated body legality from this check.
import {YD,FIELD_W_YD} from '../constants.js';
const LINE=new Set(['LT','LG','C','RG','RT']);
export const OFFENSE_FORMATIONS=['singleback_10','singleback_11','singleback_12','two_back_20','two_back_21','two_back_22'];
export function personnelPosition(formation,slot){
  if(LINE.has(slot))return 'OL';
  if(slot==='TE'&&['singleback_10','two_back_20'].includes(formation))return 'WR';
  if(slot==='WR2'&&formation==='two_back_22')return 'TE';
  if(slot==='WR3'&&formation==='singleback_12')return 'TE';
  if(slot==='WR3'&&['two_back_20','two_back_21','two_back_22'].includes(formation))return 'FB';
  return slot.startsWith('WR')?'WR':slot;
}
// Only the new packages override the original geometry. Both executors
// use the same role-to-position and eligible-line-end definitions.
export function alternatePackageOffset(formation,slot,side,pass){
  if(formation==='singleback_10'||formation==='two_back_20'){
    if(slot==='TE')return {f:-1.2,l:side*9.5};
    if(slot==='WR3'&&formation==='singleback_10')return {f:-1.2,l:-side*6.6};
    if(slot==='WR3')return pass?{f:-5.6,l:side*1.5}:{f:-3.1,l:side*1.5};
  }
  if(formation==='two_back_22'){
    if(slot==='WR2')return {f:-.35,l:-side*(pass?3.6:4.1)};
    if(slot==='WR3')return pass?{f:-5.6,l:side*1.5}:{f:-3.1,l:side*1.5};
  }
  return null;
}
const standard={LEDGE:'LDE',LDT:'LDT',RDT:'RDT',REDGE:'RDE',MLB:'MIKE',WLB:'WILL',NB:'NB',LCB:'LCB',RCB:'RCB',SS:'SS',FS:'FS'};
export const LAB_DEFENSIVE_FRONTS={
  base_43_over:{roster:'over',slots:{...standard,NB:'SAM'}},
  base_43_under:{roster:'under',slots:{...standard,NB:'SAM'}},
  base_34_odd:{roster:'odd',slots:{...standard,LDT:'NT',RDT:'RDE',REDGE:'ROLB',NB:'LOLB'}},
  dime_41:{roster:'dime',slots:{...standard,WLB:'DIME'}}
};
export function defensivePhysicalSlot(front,slot){
  if(LAB_DEFENSIVE_FRONTS[front])return LAB_DEFENSIVE_FRONTS[front].slots[slot];
  if(['even','over','under'].includes(front)&&slot==='NB')return 'SAM';
  return standard[slot];
}
export function defensivePersonnelPosition(front,slot){
  const actual=defensivePhysicalSlot(front,slot);
  if(['LDE','LDT','NT','RDT','RDE'].includes(actual))return 'DL';
  if(['MIKE','WILL','SAM','LOLB','ROLB'].includes(actual))return 'LB';
  if(['NB','DIME','LCB','RCB','SS','FS'].includes(actual))return 'DB';
  throw Error('unsupported physical defensive slot: '+slot);
}
export function legalLineOffsets(formation,offsets){
  const copy=Object.fromEntries(Object.entries(offsets).map(([s,p])=>[s,{...p}]));
  const ends=formation==='singleback_12'?['TE','WR3']:
    formation==='two_back_22'?['TE','WR2']:
    ['singleback_10','two_back_20'].includes(formation)?['WR1','WR2']:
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
// Declared front -> the front key the rosters align.
export const RUSH_FRONT = { nickel_over: 'nickel', nickel_under: 'nickel', nickel: 'nickel', over: 'over', under: 'under', even: 'even', odd: 'odd', bear: 'bear',
  ...Object.fromEntries(Object.entries(LAB_DEFENSIVE_FRONTS).map(([k,v])=>[k,v.roster])) };
