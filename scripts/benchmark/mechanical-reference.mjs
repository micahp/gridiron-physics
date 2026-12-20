import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { VERSION } from './mechanical.mjs';
// Cohort definition must be identical and authored externally from tracking.
export function compare(db,ref){
 if(ref.version!==VERSION)throw Error('metric version mismatch');
 if(db.prepare("SELECT value FROM mechanical_metadata WHERE key='version'").get()?.value!==VERSION)throw Error('database version mismatch');
 return ref.cohorts.map(c=>{
  if(!c.family||!c.metric||!c.unit||!Number.isInteger(c.n)||c.n<1||!Number.isFinite(c.median))throw Error('invalid reference cohort');
  const rows=db.prepare(`SELECT m.value FROM mechanical_samples m JOIN mechanical_snaps s ON m.snap_id=s.id LEFT JOIN mechanical_players p ON p.snap_id=m.snap_id AND p.player_id=m.entity AND m.scope='player'
    WHERE s.tracking=1 AND s.family=? AND m.metric=? AND m.unit=? AND m.scope=? AND s.down IS ? AND p.position IS ? AND p.assignment IS ? AND m.t IS ? AND s.coverage IS ? AND s.front IS ? AND (s.distance>=? AND s.distance<? OR s.distance IS NULL AND ?=1) ORDER BY m.value`).all(c.family,c.metric,c.unit,c.scope,c.down??null,c.position??null,c.assignment??null,c.t??null,c.coverage??null,c.front??null,c.distance_min??0,c.distance_max??1000,c.distance_min==null&&c.distance_max==null?1:0);
  const n=rows.length,median=n?(rows[Math.floor((n-1)/2)].value+rows[Math.ceil((n-1)/2)].value)/2:null;
  return {...c,reference_n:c.n,sim_n:n,sim_median:median,median_delta:median===null?null:median-c.median};
 });
}
if(process.argv.length===4){const db=new DatabaseSync(process.argv[2],{readOnly:true});try{console.log(JSON.stringify(compare(db,JSON.parse(readFileSync(process.argv[3]))),null,2));}finally{db.close();}}
