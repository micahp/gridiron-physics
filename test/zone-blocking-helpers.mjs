// Shared measurement for the zone blocking regression (Autonomous and
// Playable suites). Graded on each blocker's own target and engagement.
import {readFileSync} from 'node:fs';
import {World} from '../engine/world.js';

export const fixture=JSON.parse(readFileSync(new URL('./fixtures/zone-blocking-witnesses.json',import.meta.url)));

// A hold is seen after the blocker's reaction delay (at most 0.30 s,
// RoleMemory.entryFor) and acted on at his next target pick (0.12 s), plus
// one 120 Hz tick.
export const LIMIT_S=0.30+0.12+1/120;

/** Run fn while collecting block target picks from both executors. */
export function withTargetAudit(fn){
  const audit=[],prior=World.prototype.auditDecision;
  World.prototype.auditDecision=function(type,d){
    // Split audits block_target; the unified executor audits shared_run_block.
    if(type==='block_target')audit.push({t:this.t,...d});
    else if(type==='shared_run_block')audit.push({t:this.t,selected_id:d.target_id,...d});
  };
  try{return {value:fn(),audit};}
  finally{if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
}

// Engagement intervals from the record's own block events.
export function engagements(events){
  const open=new Map(),rows=[];
  for(const e of events){
    if(e.type==='block_engage')open.set(e.blocker_id,{blocker:e.blocker_id,defender:e.defender_id,start:e.t,end:Infinity});
    if(e.type==='block_release'){const row=open.get(e.blocker_id);if(row){row.end=e.t;rows.push(row);open.delete(e.blocker_id);}}
  }
  return [...rows,...open.values()];
}

// Longest continuous stretch each zone blocker spent unengaged while
// selecting a defender held by another blocker who is not his declared
// combination partner.
// Run blocking ends when the ball comes loose: blockers stop picking block
// targets and go after the ball, so a blocker's last pick does not stand
// past the fumble.
export function heldTargetSeconds({assignments,events,end,audit}){
  const loose=events.find(e=>e.type==='fumble');
  if(loose)end=Math.min(end,loose.t);
  const rows=engagements(events),zone=Object.entries(assignments.offense).filter(([,t])=>t.kind==='zone_block');
  const out={};
  for(const [slot,task] of zone){
    const id='O.'+slot,partner=task.combination_with?'O.'+task.combination_with:null;
    const picks=audit.filter(a=>a.player_id===id);
    let held=0,run=0;
    picks.forEach((a,i)=>{
      const next=picks[i+1]?.t??end,at=a.t;
      const own=rows.some(r=>r.blocker===id&&r.start<=at&&at<r.end);
      const other=a.selected_id&&rows.some(r=>r.defender===a.selected_id&&r.blocker!==id&&r.blocker!==partner&&r.start<=at&&at<r.end);
      run=!own&&other?run+next-at:0;held=Math.max(held,run);
    });
    out[id]=+held.toFixed(3);
  }
  return out;
}
