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
import { clubs } from './clubs.js';
import { offenseCall, defenseCall, customCall } from './playbook.js';
export { clubs } from './clubs.js';

export { match, settle } from './rules.js';
import { simulateKick, liveKick, kickLineup as specialLineup } from './special.js';

// Input changes desired velocity only. Contact, traction and possession stay in World.
// concept/shell are play.html playbook ids (web/play/playbook.js), or the older
// example concept and shell names, which the earlier gate tests still use.
export function scrimmage(m, teams, concept, shell, side, seed, human = true) {
  const a = clubs[teams[m.side]],
    b = clubs[teams[1 - m.side]],
    dir = m.dir;
  const off = offenseCall(concept), def = defenseCall(shell);
  if ((off || def) && !(off && def)) throw RangeError('a playbook call needs both an offensive and a defensive call');
  const ratings = { seed, direction: dir, rb: a[5], tha: a[6], ol: a[7], dl: b[8] };
  const request = off
    ? buildViewerCall({ ...ratings, custom: customCall(off, def, side), personnel: off.personnel, front: def.front, side })
    : buildViewerCall({ ...ratings, concept, shell, side, front: 'base_43_over' });
  Object.assign(request.situation, {
    // Absolute field x of the line of scrimmage; m.x is yards from the offense own goal.
    yardline_100: dir > 0 ? m.x : 100 - m.x,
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
  control.id = controlledId(play.world.players, control.id);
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

// The player starts on the middle linebacker (defense), the quarterback (pass)
// or the back (run). Executors name the middle linebacker differently (id MLB
// on the playbook roster, slot or id MIKE in the split run roster), so the
// player is taken from the roster the executor actually built: the id, then a
// player in that slot, then the unit's first player of that position group.
const CONTROL_NAMES = { 'D.MLB': ['MLB', 'MIKE'], 'O.QB': ['QB'], 'O.RB': ['RB', 'HB', 'TB'] };
export function controlledId(players, wanted) {
  const team = wanted[0], same = players.filter(p => p.team === team);
  if (same.some(p => p.id === wanted)) return wanted;
  const names = CONTROL_NAMES[wanted] ?? [wanted.slice(2)];
  for (const n of names) {
    const hit = same.find(p => p.id === team + '.' + n || p.slot === n);
    if (hit) return hit.id;
  }
  const group = { 'D.MLB': 'LB', 'O.QB': 'QB', 'O.RB': 'RB' }[wanted];
  const pick = same.find(p => (p.info?.group ?? p.info?.role) === group) ?? same[0];
  if (!pick) throw Error(`No ${team} player to control in this roster`);
  return pick.id;
}

// Existing contested special-teams executor, rendered through the same field.
// A kickoff or punt the human receives: stepped live so the stick reaches the returner.
export function returnKick(m, type, power, teams=[0,1], seed=42) {
  return liveKick(m,clubs,teams,type,power,seed,-1);
}
// The kick unit lined up before the kick, for the kickoff call screen.
export function kickLineup(m, type, teams=[0,1]) {
  return specialLineup(m,clubs,teams,type);
}

export function kick(m, type, power, teams=[0,1], seed=42) {
  return simulateKick(m,clubs,teams,type,power,seed);
}
