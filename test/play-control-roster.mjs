// play.html hands the player a defender, quarterback or back by id. That id
// must be a player the executor actually put on the field, or the player's
// input drives no one. Every playbook call on both sides is checked, and the
// resolver is checked against a roster that names the middle linebacker MIKE.
import assert from 'node:assert/strict';
import {scrimmage,match,controlledId} from '../web/play/football.js';
import {OFFENSE,DEFENSE} from '../web/play/playbook.js';
let n=0;
for(const side of [0,1])for(const o of OFFENSE)for(const d of DEFENSE){
  const m=match();m.side=side;m.dir=side?-1:1;
  const s=scrimmage(m,[0,1],o.id,d.id,o.side||'right',7,true);
  const p=s.play.world.players.find(p=>p.id===s.control.id);
  assert.ok(p,`${side?'defense':'offense'} ${o.id} v ${d.id}: controlled ${s.control.id} is not on the field`);
  assert.equal(p.team,side?'D':'O',`${o.id} v ${d.id}: control is on the wrong team`);
  n++;
}
const P=(id,slot,group)=>({id,team:id[0],slot,info:{group}});
const mike=[P('D.LDE','LDE','DL'),P('D.WILL','WILL','LB'),P('D.MIKE','MIKE','LB'),P('D.SS','SS','DB')];
assert.equal(controlledId(mike,'D.MLB'),'D.MIKE','split run roster names him MIKE');
assert.equal(controlledId([P('D.ILB','MIKE','LB'),P('D.SS','SS','DB')],'D.MLB'),'D.ILB','MIKE slot under another id');
assert.equal(controlledId([P('D.WILL','WILL','LB'),P('D.SS','SS','DB')],'D.MLB'),'D.WILL','no middle linebacker: first linebacker');
assert.equal(controlledId([P('O.QB','QB','QB'),P('O.HB','HB','RB')],'O.RB'),'O.HB','back named HB');
console.log(`play control roster: ${n} calls ok, resolver ok`);
