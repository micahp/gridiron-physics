import {
  scrimmage,
  kick
} from './football.js';
// Older mobile worker runtimes only clone plain assignment data.
Object.hasOwn ??= (o, k) => Object.prototype.hasOwnProperty.call(o, k);
self.structuredClone ??= value => JSON.parse(JSON.stringify(value));
Array.prototype.at ??= function(i) {
  return this[i < 0 ? this.length + i : i]
};
let stamp, log, snap, timer, origin, paused, seen, job, flight;
onmessage = ({
  data: d
}) => {
  try {
    if (d.type === 'prepare') {
      clearTimeout(timer);
      job = d;
      flight = null;
      stamp = 0;
      log = [];
      snap = scrimmage(d.m, d.teams, d.concept, d.shell, d.side, d.seed);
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
      origin = performance.now();
      paused = false;
      if (job.kick) flight = kick(job.m, job.kick, d.power);
      pump();
    } else if (d.type === 'pause') {
      paused = performance.now();
      clearTimeout(timer);
    } else if (d.type === 'resume' && paused) {
      origin += performance.now() - paused;
      paused = false;
      pump();
    } else if (d.type === 'input') {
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
      elapsed = (now - origin) / 1000;
    const {
      play: p,
      control: c
    } = snap;
    let done = false,
      frames = [];
    if (flight) {
      const i = Math.min(flight.frames.length - 1, Math.floor(elapsed * 30));
      const f = p.frames[0].slice();
      f.set(flight.frames[i], 132);
      frames = [f];
      done = i === flight.frames.length - 1;
    } else {
      while (p.time < elapsed && performance.now() - now < 10) {
        if (!p.step()) {
          done = true;
          break
        }
      }
      if (done) p.result(); // The run executor records the whistle in result().
      frames = p.frames.slice(seen);
      seen = p.frames.length;
    }
    if (frames.length) postMessage({
      seed: job.seed,
      type: 'motion',
      stamp,
      owner: p.world.ball.holder?.team,
      frames,
      id: c.id,
      air: c.air,
      carry: c.carry,
      time: flight ? elapsed : p.time,
      cost: performance.now() - now
    });
    if (frames.length) stamp = 0;
    if (done) {
      const {
        terminal,
        possession_team,
        throw: pass,
        failure,
        carrier_id
      } = flight || p.result();
      postMessage({
        seed: job.seed,
        type: 'end',
        log,
        terminal,
        possession_team,
        pass,
        failure,
        carrier_id
      });
    } else timer = setTimeout(pump, 7);
  } catch (e) {
    fail(e)
  }
}
