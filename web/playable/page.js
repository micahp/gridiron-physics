// Playable page: shared renderer, prototype touch input, engine in a worker.
// The page only draws frames and sends the stick; the worker steps the
// autonomous executor, which owns every outcome.
// Two modes (?mode=game): a single inside-zone snap you run after the
// handoff, or a full game from kickoff (web/playable/game-page.js).
// In both, the players are drawn lined up before the snap control appears.
import { Renderer } from '../render.js';
import { Input } from '../play/input.js';
import { clubs } from '../play/clubs.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const MODE = params.get('mode') === 'game' ? 'game' : 'single';
const el = { canvas: $('#field'), hud: $('#hud'), snap: $('#snap'), banner: $('#banner'), status: $('#status'),
  front: $('#front'), shell: $('#shell'), side: $('#side'), mode: $('#mode'), call: $('#call'), qlen: $('#qlen'),
  bug: $('#bug'), recv: $('#recv'), toast: $('#toast'), switch: $('#switch'), newgame: $('#newgame') };
el.mode.value = MODE;
el.mode.addEventListener('change', () => {
  const next = new URLSearchParams(location.search);
  if (el.mode.value === 'game') next.set('mode', 'game'); else next.delete('mode');
  location.search = next.toString();
});
for (const k of ['front', 'shell', 'side']) el[k].hidden = MODE === 'game';

const club = (c) => ({ abbr: c[2], name: c[0] + ' ' + c[1], short: c[2], color: c[3], alt: c[4], logo: '' });
const teams = [0, 1];
const game = MODE === 'game'
  ? { home: 'H', away: 'A', teams: { H: { id: 'H', ...club(clubs[teams[0]]) }, A: { id: 'A', ...club(clubs[teams[1]]) } }, players: {} }
  : {
    home: 'O', away: 'D',
    teams: {
      O: { id: 'O', abbr: 'OFF', name: 'Offense', short: 'OFF', color: '#174e38', alt: '#f3cf4b', logo: '' },
      D: { id: 'D', abbr: 'DEF', name: 'Defense', short: 'DEF', color: '#18304a', alt: '#e8edf2', logo: '' },
    },
    players: {},
  };
const renderer = new Renderer(el.canvas, game, { displayFont: '"Saira Condensed", "Arial Narrow", sans-serif', ball: 'real' });
renderer.resize();
new ResizeObserver(() => renderer.resize()).observe(el.canvas);
const input = new Input(el.hud);
input.bindButton(el.snap, 'hike');
window.__playableCamera = renderer.camera;

if (MODE === 'game') {
  const { startGamePage } = await import('./game-page.js');
  startGamePage({ renderer, game, input, el, params, teams });
} else startSinglePage();

function startSinglePage() {
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  let rec = null, dir = 1, live = false, ready = false, queued = false, seed = 10000, lastSent = 'null', lastFrameAt = 0, drawn = false, nextTimer = null;
  const state = { mode: 'single', snaps: 0, lagMax: 0, prepared: 0 };
  window.__playable = state;

  // The next snap is built (and its players drawn) as soon as the last one ends.
  function prepare() {
    clearTimeout(nextTimer);
    nextTimer = null;
    if (live) return;
    seed += 1;
    ready = false;
    el.snap.hidden = true;
    worker.postMessage({ type: 'prepare', setup: { front: el.front.value, shell: el.shell.value, side: el.side.value, seed: String(seed) } });
  }
  for (const k of ['front', 'shell', 'side']) el[k].addEventListener('change', prepare);

  function snap() {
    if (live) return;
    // A tap while the players are still lining up snaps as soon as they are set.
    if (!ready) { queued = true; return; }
    queued = false;
    ready = false;
    el.banner.classList.remove('on');
    el.snap.hidden = true;
    el.status.textContent = 'Snap…';
    const stick = fieldStick();
    lastSent = JSON.stringify(stick);
    worker.postMessage({ type: 'go', stick });
  }

  worker.onmessage = ({ data }) => {
    if (data.type === 'error') { el.status.textContent = data.message; el.snap.hidden = false; return; }
    if (data.type === 'ready') {
      game.players = Object.fromEntries(data.rosterInfo.map((p) => [p.id, p]));
      rec = { roster: data.roster, frames: [data.frame], t0: 0, hz: data.hz };
      renderer.setRoster(data.roster);
      renderer.clearTrail();
      renderer.select('O.RB');
      renderer.setCamera('chase');
      renderer.setLines(data.line_of_scrimmage, null);
      dir = data.direction;
      state.prepared++;
      state.ready = { setup: data.setup, players: data.roster.length };
      ready = true;
      el.snap.hidden = false;
      if (!state.snaps) el.status.textContent = 'Inside zone. Snap, then run with the stick after the handoff.';
      if (queued) snap();
      return;
    }
    if (data.type === 'start') {
      live = true;
      state.snaps++;
      state.frames = 1;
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
      el.snap.textContent = 'AGAIN';
      // Leave the result on screen a moment, then line up the next snap
      // (sooner if the player already tapped to go again).
      nextTimer = setTimeout(prepare, queued ? 0 : 1200);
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
    if (queued && !live && nextTimer && !ready) { clearTimeout(nextTimer); nextTimer = null; prepare(); }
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
    // Ready once the first line-up is on screen and the camera has cut to it.
    if (!drawn && rec) { drawn = true; requestAnimationFrame(() => { el.canvas.dataset.ready = 'true'; }); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  prepare();
}
