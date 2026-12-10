// Reanalyze the existing split playbook lab without replacing seeds.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [input,out]=process.argv.slice(2);assert.ok(input&&out,'usage: attempts.jsonl output.json');
const rows=readFileSync(input,'utf8').trim().split('\n').map(JSON.parse);
const cells=new Map();
for(const r of rows){
 const k=[r.play,r.package,r.coverage,r.direction,r.side].join(':');
 const c=cells.get(k)??{cell:k,attempts:0,positive_witness:0,sequence_without_positive:0,partial_sequence:0,not_observed:0,structural_failure:0,examples:[]};cells.set(k,c);c.attempts++;
 const m=r.mechanism??{};let full=false,partial=false;
 if(r.play==='rb_screen'){full=!!(m.screen_target&&m.behind_line_catch&&m.released_blockers?.length&&m.post_catch_block_contacts?.length);partial=!!(m.screen_target||m.released_blockers?.length||m.behind_line_catch)}
 else if(r.play==='rpo'){full=!!(m.give||m.pass&&m.release_eligibility?.linemen_beyond_one_yard?.length===0);partial=!!m.decision}
 else if(r.play==='power_o'){full=!!(m.waypoints?.length===3&&m.complete&&m.block_contacts?.length);partial=!!m.waypoints?.length}
 else if(r.play==='jet_sweep'){full=!!(m.motion&&m.motion_snap&&m.handoff);partial=!!(m.motion||m.motion_snap)}
 else if(r.play==='pitch'){full=!!(m.release&&m.backwards&&(m.acquisition||m.recovery||m.boundary));partial=!!m.release}
 else if(r.family==='run'){full=!!m.handoff;partial=!!m.lane_reads}
 else{full=!!m.throw;partial=!!m.route_breaks}
 const cls=r.structural_problems?.length?'structural_failure':m.witness?'positive_witness':full?'sequence_without_positive':partial?'partial_sequence':'not_observed';
 c[cls]++;c.examples.push({seed:r.seed,classification:cls,blockers:r.mechanism_blockers??[],result:r.result});
}
const missing=[...cells.values()].filter(c=>!c.positive_witness);
writeFileSync(out,JSON.stringify({attempts:rows.length,cells:cells.size,missing_positive_cells:missing.length,missing,definitions:'Sequence evidence is weaker than verified tactical execution. A legal incompletion or loss is not automatically a defect. Each cell preserves every attempt and blocker; these are per-concept sequence proxies.'},null,2));
console.log(JSON.stringify({attempts:rows.length,cells:cells.size,missing_positive_cells:missing.length,sequence_without_positive_cells:missing.filter(c=>c.sequence_without_positive).length}));
