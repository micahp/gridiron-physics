import {
  Renderer
} from '../render.js';
import {
  Input
} from '../play/input.js';
import * as T from '../vendor/three.module.js';
import {
  clubs,
  match,
  settle
} from './football.js';
import { tickBetween, timeout, liveClock } from './rules.js';

const $ = s => document.querySelector(s),
  main = $('main'),
  hud = $('#hud'),
  markers = $('#markers'),
  actions = $('#actions');
const input = new Input(hud),
  teams = [0, 1],
  club = i => clubs[teams[i]];
let defending = false;
let length = 45,
  m = match(),
  practice = false,
  phase = '',
  paused = '',
  job, worker, rec, routes = [],
  power = 0,
  readyAt = 0,
  selected, liveTime = 0,
  lastKey = '',
  last = 0,
  dirty = true,
  clockAt = performance.now(), kickTiming = null;
const param = new URLSearchParams(location.search).get('seed');
let sequence = Number(param) >>> 0;

function random() {
  if (param === null) return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  sequence = (Math.imul(sequence, 1664525) + 1013904223) >>> 0;
  return sequence / 4294967296;
}
const debug = window.saturday = {
  get phase() {
    return phase
  },
  get game() {
    return m
  },
  get job() {
    return job
  },
  times: [],
  get player() {
    return selected
  }
};
const field = {
  home: 'O',
  away: 'D',
  teams: {},
  players: {}
};

function colors() {
  for (const [i, id] of ['O', 'D'].entries()) {
    const [name, short, abbr, color, alt] = club(i);
    field.teams[id] = {
      name,
      short,
      abbr,
      color,
      alt,
      id
    };
  }
}
colors();
const view = new Renderer($('#field'), field, {
  displayFont: 'Arial',
  antialias: false
});
view.r3.shadowMap.enabled = false;
view.field.material = new T.MeshBasicMaterial({
  map: view.field.material.map,
  toneMapped: false
});
view.trail.visible = false;
view.r3.setPixelRatio(Math.min(devicePixelRatio, 1.35));
view.scene.background = new T.Color('#6387be');
view.scene.fog = new T.Fog('#96b3d6', 90, 220);
view.trailGeo.setDrawRange(0, 0);
view.resize();
onresize = () => {
  view.resize();
  dirty = true
};
// Bake the crowd once. Four sloped stands cost eight triangles.
const crowd = document.createElement('canvas');
crowd.width = 1200;
crowd.height = 96;
const paint = crowd.getContext('2d');
paint.fillStyle = '#15203c';
paint.fillRect(0, 0, 1200, 96);
for (let y = 0; y < 96; y += 8)
  for (let x = 0; x < 1200; x += 6) {
    paint.fillStyle = ['#fcdfad', '#142a59', '#e94c22', '#efefdc', '#2c4572'][Math.floor(Math.random() * 5)];
    paint.fillRect(x, y, 4, 5);
  }
const fabric = new T.CanvasTexture(crowd);
fabric.colorSpace = T.SRGBColorSpace;
for (const sign of [-1, 1]) {
  for (const end of [false, true]) {
    const tier = new T.Mesh(new T.PlaneGeometry(end ? 95 : 139, 20), new T.MeshBasicMaterial({
      map: fabric,
      side: T.DoubleSide
    }));
    tier.position.set(end ? 50 + sign * 76 : 50, 7, end ? 26.67 : 26.67 + sign * 44);
    tier.rotation.order = 'YXZ';
    tier.rotation.y = end ? Math.PI / 2 : 0;
    tier.rotation.x = sign * .9;
    view.scene.add(tier);
  }
}
// Preserve the original joint hierarchy and numbers with cheaper mobile lighting.
function lightKit(root) {
  const materials = new Map();

  function simple(old) {
    if (!old.isMeshStandardMaterial) return old;
    if (!materials.has(old)) {
      materials.set(old, new T.MeshLambertMaterial({
        color: old.color,
        map: old.map
      }));
      old.dispose();
    }
    return materials.get(old);
  }
  root.traverse(o => {
    if (o.material) o.material = Array.isArray(o.material) ? o.material.map(simple) : simple(o.material);
  });
}

function dispose(obj) {
  obj.traverse(o => {
    o.geometry?.dispose();
    for (const mat of [o.material].flat())
      if (mat) {
        mat.map?.dispose();
        mat.dispose()
      }
  });
}

function kit() {
  colors();
  const map = view.field.material.map,
    ctx = map.image.getContext('2d');
  for (const i of [0, 1]) {
    ctx.save();
    ctx.translate(i ? 2760 : 120, 640);
    ctx.rotate(i ? Math.PI / 2 : -Math.PI / 2);
    ctx.fillStyle = club(i)[3];
    ctx.fillRect(-640, -120, 1280, 240);
    ctx.fillStyle = '#fff';
    ctx.font = 'italic 900 142px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(club(i)[1].toUpperCase(), 0, 0);
    ctx.restore();
  }
  map.needsUpdate = true;
}
let audio, vol, sound = true;

function tone(freq, duration = .1, end = freq) {
  if (!audio || !sound) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, t + duration);
  g.gain.value = .1;
  g.gain.exponentialRampToValueAtTime(.001, t + duration);
  o.connect(g).connect(vol);
  o.start();
  o.stop(t + duration);
}
addEventListener('pointerdown', () => {
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    vol = audio.createGain();
    vol.connect(audio.destination);
    const buf = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate),
      noise = buf.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = (Math.random() - .5) * .065 * (1 + .3 * Math.sin(i * 2 * Math.PI / noise.length));
    const src = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    filter.frequency.value = 950;
    src.buffer = buf;
    src.loop = true;
    src.connect(filter).connect(vol);
    src.start();
  }
  tone(520, .05, 750);
}, true);
$('#sound').onclick = e => {
  sound = !sound;
  if (vol) vol.gain.value = +sound;
  e.target.textContent = sound ? 'Sound on' : 'Muted'
};

function board() {
  const score=$('#score'), timeoutButton=$('#timeout');
  const active=!['menu','setup','tutorial'].includes(phase);
  score.hidden=!active;
  timeoutButton.hidden=!active||practice||!!m.break||!!m.pending||!['call','ready','dead'].includes(phase);
  timeoutButton.disabled=!m.timeouts[0];
  timeoutButton.textContent='TO '+m.timeouts[0];
  if(!active)return;
  const isLive=phase==='live'||(phase==='paused'&&paused==='live');
  const t=Math.ceil(isLive?liveClock(m,liveTime,job?.kick,kickTiming):m.clock);
  const time=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  const playClock=!isLive&&!m.break&&m.playClock!==null&&!practice?String(Math.ceil(m.playClock)).padStart(2,'0'):'—';
  const html=teams.map((_,i)=>'<b class="team-score" style="background:'+club(i)[3]+'">'+(m.side===i?'● ':'')+club(i)[2]+' '+m.score[i]+'<small>TO '+m.timeouts[i]+'</small></b>').join('')+
    '<b class="game-time"><small>'+(practice?'PRACTICE':m.q===5?'OT':'Q'+m.q)+'</small><strong id="game-clock">'+(practice?'DRILL':time)+'</strong></b>'+
    '<b class="play-time"><small>PLAY</small><strong id="play-clock" class="'+(Number(playClock)<=5?'urgent':'')+'">'+playClock+'</strong></b>'+
    '<span class="down-info">'+(m.pending?kickLabel(m.pending):['','1st','2nd','3rd','4th'][m.down]+' & '+(m.line===100?'G':Math.ceil(m.line-m.x)))+'</span>';
  if(score.dataset.last!==html){score.innerHTML=html;score.dataset.last=html;}
}
function stopWorker(){
  worker?.terminate();worker=null;job=null;
}
function showBreak(){
  if(m.break==='Final')panel('final',summary(),[['Rematch',()=>start(false),'primary'],['Menu',menu]]);
  else panel('break',summary(),[['Continue',calls,'primary']]);
}
function advanceClock(now){
  const dt=Math.max(0,(now-clockAt)/1000);clockAt=now;
  if(practice||document.hidden||!['call','ready','dead'].includes(phase)||m.break)return;
  const event=tickBetween(m,dt);
  if(event==='period'){
    // The quarter can expire while the play is being called; discard the stale lineup.
    // Keep the last rendered job for the camera, but stop its worker.
    worker?.terminate();worker=null;showBreak();
  }else if(event==='delay'){
    worker?.terminate();worker=null;
    panel('dead','<h2>Delay of game</h2><p>Five yards or half the distance to the goal.</p>',[['Next play',calls,'primary'],['Menu',menu]],true);
  }
  board();
}
$('#timeout').onclick=()=>{
  advanceClock(performance.now());
  if(['call','ready','dead'].includes(phase)&&timeout(m,0)){
    tone(860,.12,600);board();
  }
};

function panel(state, html, buttons = [], dock = false) {
  input.held.delete('sprint');
  phase = state;
  clockAt=performance.now();
  main.className = dock ? 'dock' : 'cover';
  hud.hidden = true;
  markers.replaceChildren();
  input.clear();
  main.innerHTML = '<section>' + html + '<div class="row"></div></section>';
  for (const [label, fn, style] of buttons) {
    const b = document.createElement('button');
    b.innerHTML = label;
    b.className = style || '';
    b.onclick = () => {
      b.blur();
      fn()
    };
    $('.row').append(b);
  }
  $('#pause').hidden = !['ready', 'live', 'call'].includes(state);
  dirty = true;
  board();
}

function menu() {
  stopWorker();
  m = match(length);
  $('#score').dataset.last = '';
  practice = false;
  panel('menu', '<small>★ &nbsp; Saturday Football League &nbsp; / &nbsp; 01</small><h1>Gridiron<br><em>Saturday</em></h1><p>' + club(0)[0] + ' ' + club(0)[1] + ' &nbsp; / &nbsp; ' + club(1)[0] + ' ' + club(1)[1] + '</p>', [
    ['Quick play →', () => start(false), 'primary'],
    ['Matchup', setup],
    ['Practice', () => start(true)],
    ['How to play', tutorial]
  ]);
  prepare('inside_zone', 'man', 'right', null, true);
}

function setup() {
  panel('setup', '<small>Exhibition &nbsp; / &nbsp; Tap a club to cycle</small><h2>Matchup</h2>', [
    ...teams.map((v, i) => ['<small>' + (i ? 'CPU · White' : 'You · Color') + '</small>' + clubs[v][0] + '<br>' + clubs[v][1], () => {
      do {
        teams[i] = (teams[i] + 1) % 4
      } while (teams[i] === teams[1 - i]);
      setup()
    }, 'club']),
    ['Quarter · ' + length + 's', () => {
      length = ({
        15: 45,
        45: 90,
        90: 15
      })[length];
      setup()
    }],
    ['Kick off →', () => start(false), 'primary'],
    ['Back', menu]
  ]);
  document.querySelectorAll('.club').forEach((b, i) => b.style.background = club(i)[3]);
}

function tutorial() {
  panel('tutorial', '<small>Controls &nbsp; / &nbsp; Learn by playing</small><h2>Read the field</h2><p>Snap with Enter. Drag on the left or use WASD to steer. Up always follows the offense. Hold Shift to sprint. Space cuts sideways.</p><p>Runs hand off automatically. On passes, tap a number or press 1–5. Take over after the catch. On defense use Q to switch and Space to close for contact.</p><p>Try a slant. Snap, wait for the receivers to break, then pick a number.</p>', [
    ['Try slant →', () => {
      start(true);
      prepare('slant_flat', 'man', 'right')
    }, 'primary'],
    ['Menu', menu]
  ]);
}

function start(drill) {
  worker?.terminate();worker=null;
  practice = drill;
  m = match(length, !drill);
  kit();
  calls();
}
const plays = [
  ['Zone L', 'inside_zone', 'M36 33L36 20 13 4'],
  ['Power R', 'power_o', 'M34 33Q55 30 55 4 M15 20Q37 24 48 10'],
  ['Slants', 'slant_flat', 'M5 26V16L25 4 M62 26V16L42 4 M46 26L64 20'],
  ['Curls', 'curls', 'M7 25V4L15 12 M60 25V4L52 12 M42 25V5L34 12'],
  ['Verticals', 'four_verticals', 'M7 26V3 M60 26V3 M25 26V3 M43 26V3'],
  ['Mesh', 'mesh', 'M6 26L20 13H60 M62 26L43 18H7']
];
const defenses = [
  ['Man', 'man', 'M7 8V25 M56 8V25 M40 8V25'],
  ['Zone', 'zone', 'M5 12Q16 3 28 12 M36 12Q50 3 62 12'],
  ['Man blitz', 'man_blitz', 'M7 8V25 M56 8V25 M31 5L35 31'],
  ['Zone blitz', 'zone_blitz', 'M5 12Q16 3 28 12 M36 12Q50 3 62 12 M25 9L34 31']
];

function diagram([name, , path]) {
  return '<svg viewBox="0 0 68 36"><path stroke="#8694ac" stroke-dasharray="3 3" d="M0 24H68"/><path stroke="#deff45" stroke-width="2.5" fill="none" d="' + path + '"/><circle cx="34" cy="28" r="3" fill="white"/></svg>' + name;
}
const pick = a => a[Math.floor(random() * a.length)];

const kickLabel = kind => ({xp:'Extra point',kickoff:'Kickoff',safety_kick:'Safety free kick',fg:'Field goal',punt:'Punt'})[kind];
function calls() {
  liveTime = 0;
  m.break = '';
  board();
  if(m.pending){
    const kind=m.pending;
    panel('call','<small>'+kickLabel(kind)+' · '+club(m.side)[2]+'</small>',
      [[(m.side?'Watch ':'')+kickLabel(kind),()=>prepare('inside_zone','man','right',kind),'primary']],true);
    return;
  }
  const cpuKick = m.side && m.down === 4 ? (m.x >= 54 ? 'fg' : 'punt') : null;
  const attack = pick(m.down >= 3 && m.line - m.x > 4 ? plays.slice(2) : plays);
  const cards = (m.side ? defenses : plays).map((p, i) => [diagram(p), () => {
    const off = m.side ? attack : p;
    prepare(off[1], m.side ? p[1] : pick(defenses)[1], off === plays[1] ? 'left' : 'right');
  }, 'card']);
  if (!m.side) cards.push(['Punt', () => prepare('inside_zone', 'man', 'right', 'punt')]);
  if (!m.side && m.x >= 53) cards.push(['FG · ' + Math.round(117 - m.x) + ' yd', () => prepare('inside_zone', 'man', 'right', 'fg')]);
  if (practice) cards.push(['Red zone', () => {
    Object.assign(m, {
      x: 80,
      line: 90,
      down: 1
    });
    calls()
  }], ['Swap sides', () => {
    m.side = 1 - m.side;
    m.dir *= -1;
    calls()
  }]);
  panel('call', '<small>' + (m.side ? 'Defense' : 'Offense') + ' &nbsp; / &nbsp; ' + (m.x > 50 ? 'Their ' : 'Own ') + Math.round(Math.min(m.x, 100 - m.x)) + '</small>', cpuKick ? [
    [cpuKick === 'fg' ? 'Watch field goal' : 'Watch punt', () => prepare('inside_zone', 'man', 'right', cpuKick), 'primary']
  ] : cards, true);
}

function prepare(concept, shell, side, kick, preview = false) {
  power = 0;
  kickTiming=null;
  worker ??= new Worker(new URL('./live.js', import.meta.url), {
    type: 'module'
  });
  job = {
    type: 'prepare',
    m: {
      ...m
    },
    teams,
    concept,
    shell,
    side,
    kick,
    seed: Math.floor(random() * 4294967296)
  };
  if (!preview) panel('loading', '<small>Breaking huddle…</small>', [], true);
  worker.onmessage = ({
    data: d
  }) => {
    if (d.seed !== job?.seed) return;
    if (d.type === 'error') {
      console.error(d.message);
      panel('error', 'Play unavailable', [
        ['Choose another', calls],
        ['Menu', menu]
      ]);
      return
    }
    if (d.type === 'ready') {
      for (const o of view.players.values()) dispose(o);
      field.players = Object.fromEntries(d.info.map(p => [p.id, p]));
      field.home = m.side ? 'D' : 'O';
      field.away = m.side ? 'O' : 'D';
      field.teams[field.home] = {
        color: club(0)[3],
        alt: club(0)[4]
      };
      field.teams[field.away] = {
        color: club(1)[3],
        alt: club(1)[4]
      };
      view.kits = view.makeKits();
      view.setRoster(d.roster);
      view.clearTrail();
      for (const o of view.players.values()) {
        lightKit(o);
        const shade = new T.Mesh(new T.CircleGeometry(.55, 12), new T.MeshBasicMaterial({
          color: 0x04161c,
          transparent: true,
          opacity: .36
        }));
        shade.rotation.x = -Math.PI / 2;
        shade.position.y = .03;
        o.add(shade);
      }
      rec = {
        roster: d.roster,
        frames: [d.frame],
        hz: d.hz || 30,
        t0: 0
      };
      defending = !!m.side;
      routes = m.side ? [] : d.routes;
      selected = d.id;
      view.select(preview || kick ? null : selected);
      view.setLines(preview || kick ? null : d.frame[132], preview || kick ? null : m.dir > 0 ? m.line : 100 - m.line);
      dirty = true;
      if (!preview) ready();
    }
    if (d.type === 'motion') {
      if (d.stamp) debug.inputToFrame = performance.now() - d.stamp;
      rec.frames.push(...d.frames);
      liveTime = d.time;
      if(d.kickTiming)kickTiming=d.kickTiming;
      selected = d.id;
      debug.cost = d.cost;
      if (!kick) view.select(selected);
      if (phase === 'live' && !m.side && (d.air || d.carry) && routes.length) {
        routes = [];
        controls()
      }
      if (!kick && phase === 'live' && d.owner && defending !== (d.owner !== (m.side ? 'D' : 'O'))) {
        defending = !defending;
        controls();
      }
      board();
      dirty = true;
    }
    if (d.type === 'end') end(d);
  };
  worker.postMessage(job);
}

function ready() {
  readyAt = performance.now();
  const tip = job.kick ? (m.side ? 'CPU kick' : 'Time the kick near full power') : m.side ? 'Steer down to pursue · Q switches' : routes.length ? 'Throw with 1–' + routes.length + ' · Move with WASD' : 'Automatic handoff · Steer the runner';
  panel('ready', '<small>' + tip + '</small>' + (job.kick && !m.side ? '<meter></meter>' : ''), [
    [job.kick ? 'Kick' : 'Snap', go, 'primary'],
    ['Audible', calls]
  ], true);
  badges();
}

function badges() {
  dirty = true;
  markers.innerHTML = routes.map((_, i) => '<i>' + (i + 1) + '</i>').join('');
}

function send(input) {
  worker.postMessage({
    type: 'input',
    input,
    stamp: performance.now()
  })
}

function controls() {
  actions.replaceChildren();
  badges();
  if (job.kick) return;
  const button = (label, key, hold = false) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (hold) input.bindButton(b, key, {
      hold
    });
    else b.onpointerdown = e => {
      e.preventDefault();
      if (key.startsWith('throw')) send({
        target: routes[Number(key.slice(5))]
      });
      else send(key === 'stiff' ? {
        change: true
      } : {
        action: true
      });
    };
    actions.append(b);
    return b;
  };
  routes.forEach((id, i) => button((i + 1) + ' ' + id.slice(2), 'throw' + i).className = 'primary');
  if (defending) button('Switch', 'stiff');
  button(defending ? 'Tackle' : 'Cut', 'juke');
  button('Sprint', 'sprint', true);
}

function go() {
  if (phase !== 'ready') return;
  advanceClock(performance.now());
  if (phase !== 'ready') return;
  phase = 'live';
  liveTime=0;clockAt=performance.now();
  last = 0;
  main.replaceChildren();
  main.className = '';
  input.clear();
  lastKey = '';
  hud.hidden = !!job.kick;
  controls();
  board();
  tone(185, .14, 48);
  worker.postMessage({
    type: 'go',
    clock: Math.ceil(m.clock),
    power: m.side ? .87 + random() * .13 : power
  });
}

function summary() {
  const rows = [
    ['Score', ...m.score], ...Object.keys(m.stats[0]).map(k => [k, ...m.stats.map(s => Math.round(s[k]))])
  ];
  const result=m.break==='Final'?(m.score[0]===m.score[1]?'Tie game':m.score[0]>m.score[1]?'You win':'You lose'):m.break;
  return '<h2>' + result+'</h2><table><tr><th></th><th>' + club(0)[2] + '</th><th>' + club(1)[2] + '</th></tr>' + rows.map(row => '<tr>' + row.map(v => '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table>';
}

function end(d) {
  debug.result = d;
  dirty = true;
  if (d.terminal?.reason === 'touchdown') {
    const i = rec.roster.findIndex(p => p.id === d.carrier_id);
    if (i >= 0) rec.frames[rec.frames.length - 1][6 * i + 4] = 8;
  }
  debug.memory = view.r3.info.memory;
  liveTime = 0;
  if (['tackle', 'sack'].includes(d.terminal?.reason)) tone(100, .22, 30);
  const before = m.score.join(),
    label = settle(m, d);
  if (practice) {
    m.clock = length;
    m.break = '';
    m.q = 1;
    m.dir = m.side ? -1 : 1
  }
  board();
  tone(1700, .21, 1400);
  if (before !== m.score.join())
    for (let i = 0; i < 4; i++) setTimeout(() => tone(330 * 1.26 ** i, .4), 130 * i);
  const next = () => m.break ? showBreak() : calls();
  panel('dead', '<h2>' + label + '</h2>', [
    [m.break || 'Next play', next, 'primary'],
    ['Menu', menu]
  ], true);
}

function pause() {
  if (!['ready', 'call', 'live'].includes(phase)) return;
  paused = phase;
  if (paused === 'live') worker.postMessage({
    type: 'pause'
  });
  panel('paused', '<h2>Paused</h2>', [
    ['Resume', () => {
      if (paused === 'ready') ready();
      else if (paused === 'call') calls();
      else {
        phase = 'live';
        main.replaceChildren();
        main.className = '';
        hud.hidden = !!job.kick;
        $('#pause').hidden = false;
        controls();
        board();
        worker.postMessage({
          type: 'resume'
        })
      }
    }, 'primary'],
    ['Restart', () => {
      worker?.terminate();
      worker = null;
      start(practice)
    }],
    ['Menu', menu]
  ]);
}
$('#pause').onclick = pause;
addEventListener('keydown', e => {
  if (e.key === 'Escape') pause()
});
document.addEventListener('visibilitychange', () => {
  clockAt=performance.now();
  if (document.hidden) pause()
});

function frame(now) {
  requestAnimationFrame(frame);
  advanceClock(now);
  input.update();
  if (input.take('hike') && phase === 'ready') go();
  if (phase === 'ready' && $('meter')) $('meter').value = power = 1 - Math.abs(((now - readyAt) / 900) % 2 - 1);
  if (phase === 'live' && !job.kick) {
    const s = {
      ...input.stick,
      sprint: input.held.has('sprint')
    };
    const key = JSON.stringify(s);
    if (lastKey !== key) {
      lastKey = key;
      send(s)
    }
    if (input.take('stiff')) send({
      change: true
    });
    if (input.take('juke')) send({
      action: true
    });
    routes.forEach((id, i) => {
      if (input.take('throw' + i)) send({
        target: id
      })
    });
  }
  if (!rec || !job || !dirty) return;
  if (phase === 'live' && last && now - last > 65 && view.r3.getPixelRatio() > .8) {
    view.r3.setPixelRatio(.8);
    view.resize()
  }
  const dt = Math.min(.12, (now - last) / 1000);
  if (phase === 'live' && last) {
    debug.times.push(now - last);
    if (debug.times.length > 300) debug.times.shift()
  }
  last = now;
  dirty = false;
  view.draw(rec, (rec.frames.length - 1) / rec.hz, dt);
  const ball = view.ballPos,
    dir = job.m.dir,
    cam = view.camera;
  const title = ['menu', 'setup', 'tutorial'].includes(phase);
  const wide = routes.length > 0 || job.kick || ball.z > 2;
  const dist = wide ? Math.max(14, Math.min(27, 22 / cam.aspect)) : 12;
  const blend = phase === 'live' ? 1 - Math.exp(-dt * 9) : 1;
  cam.fov += ((wide ? 64 : 53) - cam.fov) * blend;
  if (title) {
    cam.position.set(18, 2.7, 33);
    cam.lookAt(32, 1, 16);
  } else {
    const x = ball.x,
      z = ball.y;
    cam.position.lerp(new T.Vector3(x - dir * dist, dist * .63 + ball.z * .45, z), blend);
    cam.lookAt(x + dir * (wide ? 6 : 3), ball.z * .3, z);
  }
  cam.updateProjectionMatrix();
  view.render();
  [...markers.children].forEach((el, i) => {
    const p = view.players.get(routes[i]).position.clone();
    p.y = 2.5;
    p.project(cam);
    el.style.left = Math.max(4, Math.min(96, 50 + 50 * p.x)) + '%';
    el.style.top = Math.max(15, 50 - 50 * p.y) + '%';
  });
}
kit();
menu();
requestAnimationFrame(frame);
