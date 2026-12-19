import {
  scrimmage,
  kick,
  returnKick
} from './football.js';
import { kickRunoff } from './rules.js';
import { executorOf } from './executors.js';
import { foulsOf } from '../../engine/officiating.js';
// Older mobile worker runtimes only clone plain assignment data.
Object.hasOwn ??= (o, k) => Object.prototype.hasOwnProperty.call(o, k);
self.structuredClone ??= value => JSON.parse(JSON.stringify(value));
Array.prototype.at ??= function(i) {
  return this[i < 0 ? this.length + i : i]
};
let stamp, log, snap, timer, origin, paused, seen, told, job, flight, ret;
// Test-only speed (play.html?testSpeed=N): engine seconds per wall second.
// The step budget per pump grows with it so the engine can keep up.
let speed = 1, budget = 10;
// The rulings the view draws: the pair starts on a tackle (a sack, a return
// tackle), a fumble ends it; the rest are logged for the presentation checks.
const VIEW_EVENTS=new Set(['tackle','assist','broken_tackle','fumble','fumble_recovery','sack','return_tackle','whistle']);
const viewEvents=list=>list.filter(e=>VIEW_EVENTS.has(e.type)&&!e.statistical_only).map(e=>({type:e.type,t:e.t,
  by:e.by??e.defender_id??e.tackler_id??e.forced_by_id??null,
  on:e.on??e.carrier_id??e.quarterback_id??e.returner_id??e.fumbler_id??null}));
// Kicks the human receives are stepped live so the returner takes the stick.
const humanReturn = d => ['kickoff', 'safety_kick', 'punt'].includes(d.kick) && d.m.side === 1;
onmessage = ({
  data: d
}) => {
  try {
    if (d.type === 'prepare') {
      clearTimeout(timer);
      job = d;
      flight = null;
      ret = null;
      stamp = 0;
      log = [];
      if (d.kick) {
        snap = null;
        // Preview the actual special-teams lineup. The chosen power is applied at go.
        flight = kick(d.m, d.kick, 1, d.teams, d.seed);
        seen = 1;
        told = 0;
        postMessage({seed:job.seed,type:'ready',info:flight.info,routes:[],
          roster:flight.roster,frame:flight.frames[0],id:null,hz:flight.hz});
        return;
      }
      snap = scrimmage(d.m, d.teams, d.concept, d.shell, d.side, d.seed);
      told = 0;
      const {
        info,
        routes,
        play,
        control
      } = snap;
      seen = 1;
      postMessage({
        seed: job.seed,
        type: 'ready',
        info,
        routes,
        roster: play.roster,
        frame: play.frames[0],
        id: control.id
      });
    } else if (d.type === 'go') {
      paused = false;
      speed = d.speed > 1 && d.speed <= 16 ? d.speed : 1;
      budget = Math.min(40, 10 * speed);
      const actualClock=d.clock??Math.ceil(job.m.clock);
      if (job.kick && humanReturn(job)) {
        flight = null;
        ret = returnKick(job.m, job.kick, d.power, job.teams, job.seed);
        seen = 1;
      } else if (job.kick && d.power !== 1) flight = kick(job.m, job.kick, d.power, job.teams, job.seed);
      if(!job.kick && Math.ceil(job.m.clock)!==actualClock){
        job.m.clock=actualClock;
        snap=scrimmage(job.m,job.teams,job.concept,job.shell,job.side,job.seed);
        seen=1;told=0;
      }
      if (job.kick) told = 0;
      origin = performance.now();
      pump();
    } else if (d.type === 'pause') {
      paused = performance.now();
      clearTimeout(timer);
    } else if (d.type === 'resume' && paused) {
      origin += performance.now() - paused;
      paused = false;
      pump();
    } else if (d.type === 'input' && ret) {
      stamp = d.stamp;
      log.push({ time: ret.time, input: d.input });
      for (const k of ['x', 'y', 'sprint', 'fairCatch']) if (Object.hasOwn(d.input, k)) ret.control[k] = d.input[k];
    } else if (d.type === 'input' && snap) {
      stamp = d.stamp;
      log.push({
        time: snap.play.time,
        input: d.input
      });
      Object.assign(snap.control, d.input);
    }
  } catch (e) {
    fail(e)
  }
};

function fail(e) {
  postMessage({
    seed: job.seed,
    type: 'error',
    message: String(e.stack)
  })
}

function pump() {
  try {
    const now = performance.now(),
      elapsed = (now - origin) / 1000 * speed;
    if(ret){
      let done=ret.done;
      while(!done&&ret.time<elapsed&&performance.now()-now<budget)done=!ret.step();
      const first=seen,frames=ret.frames(seen);
      seen+=frames.length;
      const all=ret.events(),events=viewEvents(all.slice(told));told=all.length;
      const start=ret.clockStart;
      const out=done?ret.result():null;
      const kickTiming=out?{start:out.special.result?.clock_started_at??0,runoff:kickRunoff(out.special.result)}:
        {start:start??1e9,runoff:1e9};
      if(frames.length||events.length)postMessage({seed:job.seed,type:'motion',stamp,first,frames,events,id:ret.control.steered??'D.R',time:ret.time,kickTiming,cost:performance.now()-now});
      if(frames.length||events.length)stamp=0;
      if(done){
        postMessage({seed:job.seed,type:'end',executorId:out.executorId,log,terminal:out.terminal,
          failure:out.failure,special:out.special,carrier_id:out.carrier_id,human_control:ret.control.steered??null});
      }else timer=setTimeout(pump,7);
      return;
    }
    if(flight){
      const index=Math.min(flight.frames.length-1,Math.floor(elapsed*flight.hz));
      const first=seen,frames=flight.frames.slice(seen,index+1);
      seen=Math.max(seen,index+1);
      const due=(flight.events??[]).filter(e=>e.t<=index/flight.hz+1e-6),events=viewEvents(due.slice(told));told=due.length;
      const result=flight.special.result;
      const kickTiming=result?{start:result.clock_started_at??0,runoff:kickRunoff(result)}:{start:0,runoff:0};
      if(frames.length||events.length)postMessage({seed:job.seed,type:'motion',stamp:0,first,frames,events,id:null,time:index/flight.hz,kickTiming,cost:performance.now()-now});
      if(index===flight.frames.length-1){
        postMessage({seed:job.seed,type:'end',executorId:flight.executorId,log,terminal:flight.terminal,
          failure:flight.failure,special:flight.special,carrier_id:flight.carrier_id});
      }else timer=setTimeout(pump,7);
      return;
    }
    const {play:p,control:c}=snap;
    let done=false;
    while(p.time<elapsed && performance.now()-now<budget){
      if(!p.step()){done=true;break;}
    }
    if(done)p.result();
    const first=seen,frames=p.frames.slice(seen);
    seen=p.frames.length;
    // The engine's rulings ride with the frames they happened in.
    const events=viewEvents(p.world.events.slice(told));
    told=p.world.events.length;
    if (frames.length||events.length) postMessage({
      seed: job.seed,
      type: 'motion',
      stamp,
      owner: p.world.ball.holder?.team,
      first,
      frames,
      events,
      id: c.id,
      air: c.air,
      carry: c.carry,
      time: p.time,
      cost: performance.now() - now
    });
    if (frames.length||events.length) stamp = 0;
    if (done) {
      const result = p.result(), {
        terminal,
        possession_team,
        throw: pass,
        failure,
        carrier_id
      } = result;
      postMessage({
        seed: job.seed,
        type: 'end',
        executorId: executorOf(result),
        log,
        terminal,
        possession_team,
        pass,
        failure,
        carrier_id,
        // The engine's recorded fouls ride to the rules controller. Omitting
        // them here makes detected fouls vanish between the engine and the
        // rules state (the seed-25 pass-interference witness).
        fouls: foulsOf(result.events)
      });
    } else timer = setTimeout(pump, 7);
  } catch (e) {
    fail(e)
  }
}
