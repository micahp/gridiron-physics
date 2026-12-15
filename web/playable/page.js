// Playable page: shared renderer, prototype touch input, engine in a worker.
// The page only draws frames and sends the stick; the worker steps the
// autonomous executor, which owns every outcome.
import { Renderer } from '../render.js';
import { Input } from '../play/input.js';

const $ = (s) => document.querySelector(s);
const el = { canvas: $('#field'), hud: $('#hud'), snap: $('#snap'), banner: $('#banner'), status: $('#status'),
  front: $('#front'), shell: $('#shell'), side: $('#side') };
const game = {
  home: 'O', away: 'D',
  teams: {
    O: { id: 'O', abbr: 'OFF', name: 'Offense', short: 'OFF', color: '#174e38', alt: '#f3cf4b', logo: '' },
    D: { id: 'D', abbr: 'DEF', name: 'Defense', short: 'DEF', color: '#18304a', alt: '#e8edf2', logo: '' },
  },
  players: {},
};
const renderer = new Renderer(el.canvas, game, { displayFont: '"Saira Condensed", "Arial Narrow", sans-serif' });
renderer.resize();
new ResizeObserver(() => renderer.resize()).observe(el.canvas);
const input = new Input(el.hud);
input.bindButton(el.snap, 'hike');
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

let rec = null, dir = 1, live = false, seed = 10000, lastSent = 'null', lastFrameAt = 0;
const state = { snaps: 0, lagMax: 0 };
window.__playable = state;
window.__playableCamera = renderer.camera;

function snap() {
  if (live) return;
  seed += 1;
  el.banner.classList.remove('on');
  el.snap.hidden = true;
  el.status.textContent = 'Snap…';
  const stick = fieldStick();
  lastSent = JSON.stringify(stick);
  worker.postMessage({ type: 'snap', stick, setup: { front: el.front.value, shell: el.shell.value, side: el.side.value, seed: String(seed) } });
}

worker.onmessage = ({ data }) => {
  if (data.type === 'error') { el.status.textContent = data.message; el.snap.hidden = false; return; }
  if (data.type === 'start') {
    game.players = Object.fromEntries(data.rosterInfo.map((p) => [p.id, p]));
    rec = { roster: data.roster, frames: [], t0: 0, hz: data.hz };
    renderer.setRoster(data.roster);
    renderer.clearTrail();
    renderer.select('O.RB');
    renderer.setCamera('chase');
    renderer.setLines(data.line_of_scrimmage, null);
    dir = data.direction;
    live = true;
    state.snaps++;
    state.frames = 0;
    state.start = data;
    el.status.textContent = `Handoff coming: you are the running back. ${data.kernel === 'split-compatibility' ? 'Split compatibility engine.' : 'Unified engine.'}`;
    return;
  }
  if (data.type === 'frames') {
    // A new record object per chunk: the shared pose sampler caches per record.
    rec = { ...rec, frames: rec.frames.concat(data.frames) };
    lastFrameAt = performance.now();
    state.frames = rec.frames.length;
    state.lagMax = Math.max(state.lagMax, data.lag);
    return;
  }
  if (data.type === 'end') {
    live = false;
    state.end = { ...data, n: state.snaps };
    const t = data.terminal;
    const words = { tackle: 'TACKLED', touchdown: 'TOUCHDOWN', out_of_bounds: 'OUT OF BOUNDS', safety: 'SAFETY' };
    if (t) {
      const yd = t.yards_gained;
      el.banner.innerHTML = `${words[t.reason] ?? t.reason.toUpperCase()}<small>${yd >= 0 ? '+' : ''}${yd.toFixed(1)} yd</small>`;
    } else {
      el.banner.innerHTML = `PLAY STOPPED<small>Engine limit: ${data.failure.reason.replaceAll('_', ' ')}</small>`;
    }
    el.banner.classList.add('on');
    el.status.textContent = data.human_control ? 'You ran it. Snap again.' : 'No human input this snap. Snap again.';
    el.snap.hidden = false;
    el.snap.textContent = 'AGAIN';
  }
};

// Screen stick to the offense frame. The chase camera looks straight
// downfield from behind the runner for either field direction, so screen up
// is forward, and screen right is the engine's offense-left (+y when
// attacking +x; the renderer draws field y as three.js z). Fixed by the view,
// not by the camera's current swing. A stick at rest is no input (null), so
// the engine runs the carrier exactly as it would with no human.
function fieldStick() {
  const s = input.stick;
  return Math.hypot(s.x, s.y) < 0.08 ? null : { forward: s.y, left: s.x };
}

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;
  input.update();
  state.stick = { ...input.stick };
  if (input.take('hike')) snap();
  if (live) {
    const stick = fieldStick();
    const key = JSON.stringify(stick);
    if (key !== lastSent) { worker.postMessage({ type: 'stick', stick }); lastSent = key; }
  }
  if (rec && rec.frames.length) {
    // Draw one recorded frame behind the newest so interpolation has two.
    const newest = (rec.frames.length - 1) / rec.hz;
    const since = live ? Math.min(1 / rec.hz, (now - lastFrameAt) / 1000) : 0;
    renderer.draw(rec, Math.max(0, newest - 1 / rec.hz + since), dt);
  }
  renderer.updateCamera(dt, { dir });
  renderer.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
el.canvas.dataset.ready = 'true';
