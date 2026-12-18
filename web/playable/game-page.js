// Playable full game page (?mode=game). Kickoff, four quarters, overtime.
// Plays run in play.html's own worker (web/play/live.js) on the shared
// executors; the rules and CPU calls are play.html's (full-game.js). This file
// only draws, takes the stick and buttons, and moves from play to play.
import { createFullGame, humanReturns, KICK_NAME, HUMAN } from './full-game.js';
import { liveClock } from '../play/rules.js';
import { clubs } from '../play/clubs.js';
import { REC_HZ } from '../../engine/constants.js';

const ORD = ['', '1st', '2nd', '3rd', '4th'];
const fmt = (n) => { const t = Math.max(0, Math.ceil(n)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const RECV = ['A', 'B', 'X', 'Y', 'Z'];

export function startGamePage({ renderer, game, input, el, params, teams }) {
  const length = [60, 120, 240, 480].includes(+params.get('quarter')) ? +params.get('quarter') : Math.max(5, +params.get('quarter') || 240);
  const seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : null;
  const fg = createFullGame({ teams, length, seed });
  const worker = new Worker(new URL('../play/live.js', import.meta.url), { type: 'module' });
  const names = teams.map((t) => clubs[t][2]);
  let phase = 'loading', job = null, rec = null, dir = 1, liveTime = 0, kickTiming = null, routes = [], defending = false,
    selected = null, lastKey = '', lastFrameAt = 0, clockAt = performance.now(), queued = false, drawn = false, after = null, caught = false;
  const state = { mode: 'game', phase, snaps: 0, plays: [], breaks: [], tosses: [], labels: [], ready: null, kicks: [] };
  window.__playable = state;
  window.__playableGame = fg;

  el.call.hidden = false;
  el.qlen.hidden = false;
  el.qlen.value = String(length);
  if (el.qlen.value !== String(length)) el.qlen.value = '240';
  el.qlen.addEventListener('change', () => { const p = new URLSearchParams(location.search); p.set('quarter', el.qlen.value); location.search = p.toString(); });
  el.bug.hidden = false;
  el.newgame.addEventListener('click', () => location.reload());
  input.bindButton(el.switch, 'switch');
  el.call.addEventListener('change', () => { if (['loading', 'presnap'].includes(phase) && fg.m.break === '') prepare(el.call.value); });

  const setPhase = (p) => { phase = p; state.phase = p; };
  let toastTimer = null;
  const toast = (text) => { el.toast.textContent = text; el.toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.remove('on'), 2600); };
  const banner = (big, small = '') => { el.banner.innerHTML = ''; el.banner.append(big); if (small) { const s = document.createElement('small'); s.textContent = small; el.banner.append(s); } el.banner.classList.add('on'); };
  const scoreLine = () => names[0] + ' ' + fg.m.score[0] + ' · ' + names[1] + ' ' + fg.m.score[1];

  function fillCall(c) {
    el.call.replaceChildren();
    const groups = new Map();
    for (const it of c.items) {
      const o = document.createElement('option'); o.value = it.id; o.textContent = it.label;
      if (!it.group) { el.call.append(o); continue; }
      if (!groups.has(it.group)) { const g = document.createElement('optgroup'); g.label = it.group; groups.set(it.group, g); el.call.append(g); }
      groups.get(it.group).append(o);
    }
    el.call.disabled = c.items.length < 2;
  }

  // The next play: toss if one is due, the default call, and the line-up.
  function next() {
    clearTimeout(after);
    if (fg.m.break === 'Final') return showFinal();
    const toss = fg.coin();
    if (toss) { toast(toss); state.tosses.push(toss); }
    const c = fg.choices();
    prepare(c.default);
  }

  function prepare(choice) {
    job = fg.prepare(choice);
    fillCall(fg.choices());
    el.call.value = job.choice;
    setPhase('loading');
    el.snap.hidden = true;
    el.recv.replaceChildren();
    el.switch.hidden = true;
    el.status.textContent = 'Lining up…';
    worker.postMessage(job);
  }

  worker.onmessage = ({ data: d }) => {
    if (!job || d.seed !== job.seed) return;
    try { onMessage(d); } catch (e) { fail(e); }
  };
  worker.onerror = (e) => fail(e.message);

  function onMessage(d) {
    if (d.type === 'error') return fail(d.message);
    if (d.type === 'ready') return onReady(d);
    if (d.type === 'motion') {
      rec = { ...rec, frames: rec.frames.concat(d.frames) };
      lastFrameAt = performance.now();
      state.frames = rec.frames.length;
      liveTime = d.time; kickTiming = d.kickTiming ?? kickTiming;
      if (d.id && d.id !== selected) { selected = d.id; renderer.select(selected); }
      if (d.air || d.carry) routes = [];
      if (d.owner && !job.kick) defending = d.owner !== (job.m.side ? 'D' : 'O');
      if (humanReturns(job) && !caught && d.frames.some((f) => f.some((v, i) => i % 6 === 5 && i < f.length - 6 && v))) caught = true;
      return;
    }
    if (d.type === 'end') return onEnd(d);
  }

  function onReady(d) {
    // Engine rosters name the team with the ball 'O' (the kicking team on a
    // kick); the field draws the two clubs, home in colour.
    const map = job.m.side === HUMAN ? { O: 'H', D: 'A' } : { O: 'A', D: 'H' };
    game.players = Object.fromEntries((d.info ?? []).map((p) => [p.id, p]));
    const roster = d.roster.map((r) => ({ ...r, team: map[r.team] }));
    rec = { roster, frames: [d.frame], t0: 0, hz: d.hz || REC_HZ };
    renderer.setRoster(roster);
    renderer.clearTrail();
    const ret = humanReturns(job);
    // The camera looks the way the player moves: downfield for the offense
    // (and the defense, as play.html does), back up the field on a return.
    dir = ret ? -job.m.dir : job.m.dir;
    selected = ret ? 'D.R' : d.id ?? null;
    renderer.select(selected);
    renderer.setCamera('chase');
    const n = d.roster.length, los = d.frame[n * 6];
    const m = job.m, fd = !job.kick && m.line < 100 ? (m.dir > 0 ? m.line : 100 - m.line) : null;
    renderer.setLines(los, fd);
    defending = !job.kick && job.m.side !== HUMAN;
    routes = !job.kick && job.m.side === HUMAN ? d.routes ?? [] : [];
    caught = false; liveTime = 0; kickTiming = null;
    state.ready = { kick: job.kick, side: job.m.side, q: job.m.q, players: n, ids: d.roster.map((r) => r.id), frame: Array.from(d.frame), at: performance.now() };
    if (job.kick) state.kicks.push({ kick: job.kick, q: job.m.q, side: job.m.side });
    setPhase('presnap');
    // The last play's result stays up until the next line-up is drawn.
    el.banner.classList.remove('on');
    const kick = job.kick, human = job.m.side === HUMAN;
    el.snap.textContent = kick ? (human ? 'KICK' : 'READY') : 'SNAP';
    el.snap.hidden = false;
    el.status.textContent = kick
      ? (ret ? 'CPU ' + KICK_NAME[kick].toLowerCase() + ': steer the returner once he has the ball.' : human ? KICK_NAME[kick] + ': tap KICK.' : 'CPU ' + KICK_NAME[kick].toLowerCase() + ': tap READY.')
      : defending ? 'You have the middle linebacker. Steer to the ball; SWITCH changes player.'
        : routes.length ? 'Snap, then tap a receiver to throw. Steer him after the catch.' : 'Snap, then steer the runner after the handoff.';
    if (queued) go();
  }

  function go() {
    if (phase !== 'presnap') { if (phase === 'loading') queued = true; return; }
    queued = false;
    advanceClock(performance.now());
    if (phase !== 'presnap') return;
    setPhase('live');
    el.snap.hidden = true;
    el.banner.classList.remove('on');
    lastKey = '';
    state.snaps++;
    worker.postMessage({ type: 'go', clock: Math.ceil(fg.m.clock), power: job.power });
    // Replace the pre-snap hint: its button has just gone.
    el.status.textContent = job.kick
      ? (humanReturns(job) ? 'Steer the returner once he has the ball.' : KICK_NAME[job.kick] + ' away.')
      : defending ? 'Steer to the ball; SWITCH changes player.'
        : routes.length ? 'Tap a receiver to throw.' : 'Steer the runner after the handoff.';
    if (routes.length) showReceivers();
    el.switch.hidden = !defending;
  }

  function showReceivers() {
    el.recv.replaceChildren();
    routes.forEach((id, i) => {
      const b = document.createElement('button'); b.className = 'rbtn'; b.dataset.receiver = id;
      b.textContent = RECV[i] ?? String(i + 1);
      const s = document.createElement('small'); s.textContent = id.split('.').at(-1); b.append(s);
      b.setAttribute('aria-label', 'Throw to ' + id.split('.').at(-1));
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); send({ target: id }); });
      el.recv.append(b);
    });
  }

  const send = (input) => { if (phase === 'live') worker.postMessage({ type: 'input', input, stamp: performance.now() }); };

  function liveInput() {
    if (job.kick && !humanReturns(job)) return;
    const st = input.stick, n = Math.hypot(st.x, st.y);
    // Screen right is the player's left in the engine frame for every camera
    // direction used here (see single mode's fieldStick); full stick sprints.
    const s = n < 0.08 ? { x: 0, y: 0, sprint: false } : { x: st.x, y: st.y, sprint: n > 0.88 };
    const key = JSON.stringify(s);
    if (key !== lastKey) { lastKey = key; send(s); }
    if (input.take('switch') && defending) send({ change: true });
    el.switch.hidden = !defending;
    if ((!routes.length || defending) && el.recv.childElementCount) el.recv.replaceChildren();
  }

  function onEnd(d) {
    if (phase !== 'live') return;
    const before = fg.m.score.join();
    const label = fg.settle(d);
    state.plays.push({ kick: job.kick, side: job.m.side, q: job.m.q, reason: d.terminal?.reason ?? d.failure?.reason ?? null, label, score: [...fg.m.score] });
    state.labels.push(label);
    job = null; routes = []; liveTime = 0;
    el.recv.replaceChildren(); el.switch.hidden = true;
    renderer.select(null);
    const scored = fg.m.score.join() !== before;
    banner(scored ? 'SCORE' : label.split('  ')[0].split(' · ')[0].toUpperCase(), scored ? label + ' · ' + scoreLine() : label);
    setPhase('result');
    after = setTimeout(() => (fg.m.break ? showBreak() : next()), queued ? 600 : 1800);
  }

  function showBreak() {
    if (fg.m.break === 'Final') return showFinal();
    setPhase('break');
    state.breaks.push({ name: fg.m.break, q: fg.m.q, score: [...fg.m.score] });
    banner(fg.m.break.toUpperCase(), scoreLine());
    el.snap.hidden = true;
    after = setTimeout(() => { fg.resume(); next(); }, 2200);
  }

  function showFinal() {
    setPhase('final');
    const s = fg.m.score;
    state.breaks.push({ name: 'Final', q: fg.m.q, score: [...s] });
    banner(s[0] === s[1] ? 'TIE GAME' : s[0] > s[1] ? 'YOU WIN' : 'YOU LOSE', 'Final' + (fg.m.q === 5 ? ' (OT)' : '') + ' · ' + scoreLine());
    el.snap.hidden = true;
    el.newgame.hidden = false;
    el.status.textContent = 'Game over.';
  }

  function fail(error) {
    console.error(error);
    job = null;
    setPhase('error');
    el.status.textContent = 'Play unavailable · no down or points awarded. Lining up again.';
    after = setTimeout(next, 1500);
  }

  // Dead-ball time runs while the teams line up (rules.js tickBetween).
  function advanceClock(now) {
    const dt = Math.max(0, (now - clockAt) / 1000); clockAt = now;
    if (document.hidden || !['loading', 'presnap'].includes(phase) || fg.m.break) return;
    const event = fg.tick(dt);
    if (event === 'period' || event === 'warning') { job = null; showBreak(); }
    else if (event === 'delay') { toast('Delay of game · five yards'); next(); }
    else if (event === 'cpu_timeout') toast('CPU timeout');
  }

  function board() {
    const m = fg.m, live = phase === 'live';
    el.bug.querySelector('#bug-hn').textContent = names[0];
    el.bug.querySelector('#bug-an').textContent = names[1];
    el.bug.querySelector('#bug-hs').textContent = m.score[0];
    el.bug.querySelector('#bug-as').textContent = m.score[1];
    el.bug.querySelector('#bug-h').classList.toggle('ball', m.side === 0 && m.break !== 'Final');
    el.bug.querySelector('#bug-a').classList.toggle('ball', m.side === 1 && m.break !== 'Final');
    el.bug.querySelector('#bug-q').textContent = m.break === 'Final' ? 'FINAL' : m.q === 5 ? 'OT' : 'Q' + m.q;
    const t = live && job ? liveClock(m, liveTime, job.kick, kickTiming) : m.clock;
    el.bug.querySelector('#bug-clock').textContent = fmt(t);
    const dd = m.tossPending ? 'Coin toss' : m.pending ? KICK_NAME[m.pending] : ORD[m.down] + ' & ' + (m.line >= 100 ? 'Goal' : Math.max(1, Math.ceil(m.line - m.x)));
    const spot = m.x < 50 ? 'own ' + Math.round(m.x) : m.x > 50 ? 'opp ' + Math.round(100 - m.x) : '50';
    el.bug.querySelector('#bug-dd').textContent = m.break === 'Final' ? '' : dd + (m.pending && m.pending !== 'two' ? '' : ' · ' + spot);
    Object.assign(state, { q: m.q, clock: t, score: [...m.score], side: m.side, pending: m.pending, down: m.down, break: m.break });
  }

  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    input.update();
    state.stick = { ...input.stick };
    advanceClock(now);
    if (input.take('hike')) go();
    if (phase === 'live' && job) liveInput();
    if (rec && rec.frames.length) {
      const newest = (rec.frames.length - 1) / rec.hz;
      const since = phase === 'live' ? Math.min(1 / rec.hz, (now - lastFrameAt) / 1000) : 0;
      renderer.draw(rec, Math.max(0, newest - 1 / rec.hz + since), dt);
    }
    renderer.updateCamera(dt, { dir });
    renderer.render();
    board();
    if (!drawn && rec) { drawn = true; requestAnimationFrame(() => { el.canvas.dataset.ready = 'true'; }); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  next();
}
