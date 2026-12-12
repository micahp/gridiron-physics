import {
  buildViewerCall
} from '../autonomous-playbook.js';
import {
  validatePlayInput
} from '../../engine/autonomous/schema.js';
import {
  scenarioFromCall
} from '../../engine/autonomous/simulator.js';
import {
  startInsideZone,
  createInsideZoneRoster
} from '../../engine/autonomous-run.js';
import {
  startLivePass,
  createPassRoster
} from '../../engine/autonomous/passing.js';
import {
  AERO,
  dragK,
  flyStep
} from '../../engine/ball.js';
import {
  YD
} from '../../engine/constants.js';

export const clubs = [
  ['Austin', 'Comets', 'AUS', '#ac3414', '#ee5726', 83, 76, 80, 74],
  ['Houston', 'Orbit', 'HOU', '#1646ae', '#2469ed', 74, 86, 75, 78],
  ['Tulsa', 'Voltage', 'TUL', '#582b90', '#8945d7', 77, 79, 73, 85],
  ['Oakland', 'Oaks', 'OAK', '#006450', '#009572', 79, 72, 86, 77]
];
export function match(length = 45) {
  return {
    length,
    clock: length,
    q: 1,
    side: 0,
    x: 25,
    line: 35,
    down: 1,
    score: [0, 0],
    stats: [0, 1].map(() => ({
      snaps: 0,
      yards: 0,
      takeaways: 0,
      firsts: 0,
      sacks: 0
    })),
    dir: 1
  };
}
export function settle(m, r) {
  const t = r.terminal;
  if (!t) return 'No play · repeat down';
  const a = m.side,
    b = 1 - a,
    ret = r.possession_team === 'D',
    owner = ret ? b : a;
  let label = t.reason.replaceAll('_', ' '),
    spot = m.dir === 1 ? t.spot.x : 100 - t.spot.x;
  const series = (side, x) => {
    m.side = side;
    m.x = Math.max(.01, Math.min(99.99, x));
    m.line = Math.min(100, m.x + 10);
    m.down = 1;
  };
  const score = (team, n) => {
    m.score[team] += n;
    series(n === 2 ? team : 1 - team, n === 2 ? 40 : 25)
  };
  const stats = m.stats[a];
  stats.snaps++;
  if (t.reason === 'field_goal') score(a, 3);
  else if (t.reason === 'miss') series(b, Math.max(20, 107 - m.x));
  else if (t.reason === 'punt') series(b, spot >= 100 ? 20 : 100 - spot);
  else {
    if (ret) m.stats[b].takeaways++;
    if (t.reason === 'sack') m.stats[b].sacks++;
    if (t.reason === 'incomplete') spot = m.x;
    if (!ret) {
      const gain = Math.min(100, Math.max(0, spot)) - m.x;
      stats.yards += gain;
      if (t.reason !== 'incomplete') label += '  ' + (gain >= 0 ? '+' : '') + gain.toFixed(1) + ' yd';
    } else label = 'Turnover · ' + label;
    if (t.reason === 'touchdown') score(owner, 7);
    else if (t.reason === 'safety') score(1 - owner, 2);
    else if (t.reason === 'touchback') series(b, 20);
    else if (ret) series(b, 100 - spot);
    else if (spot >= m.line) {
      stats.firsts++;
      series(a, spot);
      label += ' · First down'
    } else if (m.down === 4) {
      series(b, 100 - spot);
      label += ' · On downs'
    } else {
      m.x = spot;
      m.down++
    }
  }
  m.clock = Math.max(0, m.clock - Math.ceil(t.time) - 5);
  m.break = '';
  if (!m.clock) {
    if (m.q === 4) {
      m.break = 'Final';
      return label
    }
    m.q++;
    m.clock = m.length;
    m.break = m.q === 3 ? 'Halftime' : 'Quarter ' + m.q;
    if (m.q === 3) series(1, 25);
  }
  m.dir = (m.side ? -1 : 1) * ([1, 4].includes(m.q) ? 1 : -1);
  return label;
}

// Input changes desired velocity only. Contact, traction and possession stay in World.
export function scrimmage(m, teams, concept, shell, side, seed, human = true) {
  const a = clubs[teams[m.side]],
    b = clubs[teams[1 - m.side]],
    dir = m.dir;
  const request = buildViewerCall({
    concept,
    shell,
    side,
    seed,
    direction: dir,
    front: 'base_43_over',
    rb: a[5],
    tha: a[6],
    ol: a[7],
    dl: b[8]
  });
  Object.assign(request.situation, {
    yardline_100: dir > 0 ? m.x : 100 - m.x,
    quarter: m.q,
    clock_seconds: m.clock,
    down: m.down,
    yards_to_go: m.line - m.x
  });
  const call = validatePlayInput(request),
    {
      kind,
      config
    } = scenarioFromCall(call);
  const pass = kind === 'pass',
    team = m.side ? 'D' : 'O';
  const control = {
    quarterback: human && !m.side && pass,
    id: m.side ? 'D.MLB' : pass ? 'O.QB' : 'O.RB',
    x: 0,
    y: 0,
    before(w, carrier, tackle) {
      if (!human) return;
      const holder = w.ball.holder;
      this.air = w.ball.state === 'air';
      this.carry = !!carrier && holder === carrier;
      if (holder?.team === team && carrier) this.id = holder.id;
      if (this.change && holder?.team !== team) {
        const d = p => Math.hypot(p.p.x - w.ball.x, p.p.y - w.ball.y);
        const next = w.players.filter(p => p.team === team && !p.down && p.id !== this.id && !p.engaged).sort((a, b) => d(a) - d(b))[0];
        if (next) this.id = next.id;
      }
      this.change = false;
      if (this.action) {
        this.until = w.t + .34;
        this.action = false
      }
    },
    drive(p, w, carrier) {
      if (!human || p.id !== this.id || p.down || p.engaged) return false;
      let {
        x,
        y
      } = this;
      if (team === 'O' && p !== w.ball.holder && !carrier) return false;
      if (w.t < this.until) {
        if (w.ball.holder === p) {
          x = Math.sign(x || 1);
          y = .3
        } else {
          x = (w.ball.y - p.p.y) * dir;
          y = (w.ball.x - p.p.x) * dir
        }
      }
      const n = Math.hypot(x, y);
      if (n < .07) return false;
      const speed = p.vmax * (this.sprint || w.t < this.until ? 1 : .81) / Math.max(1, n);
      p.dv = {
        x: dir * y * speed,
        y: dir * x * speed
      };
      p.face = Math.atan2(p.dv.y, p.dv.x);
      return true;
    }
  };
  const play = pass ? startLivePass(config, control) : startInsideZone(config, control);
  const info = (pass ? createPassRoster : createInsideZoneRoster)(config);
  const routes = Object.entries(call.assignments.offense).filter(([, v]) => v.kind === 'route').map(([id]) => 'O.' + id);
  return {
    play,
    control,
    info,
    routes,
    call: request
  };
}

// Unopposed special teams. Resolve at first ground or goal-plane crossing.
export function kick(m, type, power) {
  const fg = type === 'fg',
    v = (fg ? 38 : 32) * (.55 + .45 * power);
  const ball = {
    x: (m.x - (fg ? 7 : 10)) * YD,
    y: 0,
    z: fg ? .15 : 1,
    vx: v * .8,
    vy: 0,
    vz: v * .6
  };
  const frames = [];
  for (let i = 1; i < 800; i++) {
    flyStep(ball, 1 / 120, dragK(AERO.tumble));
    const x = ball.x / YD;
    if (i % 4 === 0) frames.push([m.dir > 0 ? x : 100 - x, 26.67, ball.z]);
    if (ball.z <= 0 || x >= 110) {
      const reason = fg ? (x >= 110 && ball.z >= 3.048 ? 'field_goal' : 'miss') : 'punt';
      return {
        terminal: {
          reason,
          time: i / 120,
          spot: {
            x: m.dir > 0 ? x : 100 - x
          }
        },
        frames
      };
    }
  }
  throw Error('Kick flight limit');
}
