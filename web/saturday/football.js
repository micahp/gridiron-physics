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
export const clubs = [
  ['Austin', 'Comets', 'AUS', '#ac3414', '#ee5726', 83, 76, 80, 74],
  ['Houston', 'Orbit', 'HOU', '#1646ae', '#2469ed', 74, 86, 75, 78],
  ['Tulsa', 'Voltage', 'TUL', '#582b90', '#8945d7', 77, 79, 73, 85],
  ['Oakland', 'Oaks', 'OAK', '#006450', '#009572', 79, 72, 86, 77]
];
export { match, settle } from './rules.js';
import { simulateKick } from './special.js';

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
    // Yards to the opponent goal in either direction; m.x is yards from the
    // offense own goal (special.js and play.html use the same mapping).
    yardline_100: 100 - m.x,
    quarter: m.q,
    period_type: m.q===5?'overtime':'regulation',
    clock_seconds: Math.ceil(m.clock),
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

// Existing contested special-teams executor, rendered through the same field.
export function kick(m, type, power, teams=[0,1], seed=42) {
  return simulateKick(m,clubs,teams,type,power,seed);
}
