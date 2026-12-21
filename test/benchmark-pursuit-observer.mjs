import assert from 'node:assert/strict';
import {pursuitObserver} from '../scripts/benchmark/pursuit-observer.mjs';
const h={id:'rb',team:'O',hasBall:true,p:{x:0,y:0},r:.3};
const d={id:'cb',team:'D',p:{x:0,y:0},r:.3,ai:{},stumble:0};
const w={ball:{state:'held',holder:h},players:[h,d],wraps:[],t:0};
const observe=pursuitObserver('qb');
for(let i=0;i<=60;i++){
 w.t=i/100;d.p={x:Math.cos(i/20),y:Math.sin(i/20)};observe.step(w);
}
assert.deepEqual(observe.finish(),{orbit_episodes:1,eligible_reach_ticks:0});
const blocked=pursuitObserver('qb');
d.engaged=h;for(let i=0;i<60;i++){w.t=i/100;blocked.step(w);}
assert.deepEqual(blocked.finish(),{orbit_episodes:0,eligible_reach_ticks:0});
console.log('pursuit observer: eligible angular episode and engaged negative control passed');
