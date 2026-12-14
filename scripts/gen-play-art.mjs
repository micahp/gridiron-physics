// Writes web/play/play-art.js: the play-card diagrams for play.html.
// Each picture is drawn from the actual call: players stand where the shared
// executor lines them up at the snap, and the lines are the assignments it is
// handed (routes from engine/routes.js, blocks, run paths, zones, man and rush).
// test/play-gate-d.mjs regenerates this and fails if the checked-in file differs.
//   node scripts/gen-play-art.mjs [--check]
import { writeFileSync, readFileSync } from 'node:fs';
import { OFFENSE, DEFENSE, offenseCall, customCall } from '../web/play/playbook.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { validatePlayInput } from '../engine/autonomous/schema.js';
import { scenarioFromCall } from '../engine/autonomous/simulator.js';
import { startLivePass } from '../engine/autonomous/passing.js';
import { startInsideZone } from '../engine/autonomous-run.js';
import { routeOffsets } from '../engine/routes.js';

const OUT = new URL('../web/play/play-art.js', import.meta.url);
const r1 = v => Math.round(v * 10) / 10;

function snapshot(off, def) {
  const call = validatePlayInput(buildViewerCall({ custom: customCall(off, def, off.side), personnel: off.personnel,
    front: def.front, side: off.side, direction: 1, seed: '1' }));
  const { kind, config } = scenarioFromCall(call);
  const control = { quarterback: false, id: 'O.QB', x: 0, y: 0, before() {}, drive() { return false; } };
  const play = (kind === 'pass' ? startLivePass : startInsideZone)(config, control);
  const w = play.world, bx = w.ball.x, by = w.ball.y;
  // f: yards past the line (offense moves +x); l: yards to the offense's left (+y).
  const at = {};
  for (const p of w.players) at[p.id] = { f: p.p.x - bx, l: p.p.y - by };
  return { at, assignments: call.assignments };
}

// Card frame: 68 x 36, line of scrimmage at y = 24, ball at x = 34.
const X = l => r1(34 - l * 1.9), Y = f => r1(Math.max(1.5, Math.min(35, 24 - f * .62)));
const pt = (f, l) => X(l) + ' ' + Y(f);
const poly = pts => 'M' + pts.map(([f, l]) => pt(f, l)).join('L');
const GAP = { a: 1.1, b: 3.3, c: 6.5 };
const gapLateral = (gap, side) => {
  const [where, , letter] = gap.split('_');
  const play = side === 'left' ? 1 : -1;
  return (where === 'play' ? play : -play) * GAP[letter ?? gap.at(-1)];
};

function offenseArt(off) {
  const def = DEFENSE.find(d => d.front === (['10', '11'].includes(off.personnel) ? 'nickel_over' : 'base_43_over') && d.group === 'zone');
  const { at, assignments } = snapshot(off, def);
  const routes = [], blocks = [], runs = [], dots = [];
  for (const [slot, t] of Object.entries(assignments.offense)) {
    const p = at['O.' + slot];
    if (!p) continue;
    dots.push(slot === 'QB' ? null : [p.f, p.l, ['LT', 'LG', 'C', 'RG', 'RT'].includes(slot)]);
    if (t.kind === 'route') {
      routes.push(poly([[p.f, p.l], ...routeOffsets(t.route, p.l || 1).map(([df, dl]) => [p.f + df, p.l + dl])]));
    } else if (t.kind === 'runner') {
      const l = gapLateral(t.aiming_gap, off.side);
      // Counter: the back's jab step away from the play (the executor's own landmark).
      const jab = off.concept === 'counter' ? [[-4.55, (off.side === 'left' ? -1 : 1) * 2.3]] : [];
      runs.push(slot === 'RB' ? poly([[p.f, p.l], ...jab, [.6, l], [7, l * 1.15]]) : poly([[p.f, p.l], [-1.4, 0], [1, l], [7, l * 1.3]]));
    } else if (t.kind === 'mesh_runner') {
      runs.push(poly([[p.f, p.l], [.6, (off.side === 'left' ? 1 : -1) * GAP.a]]));
    } else if (t.kind === 'pull_block') {
      // Pull landmarks are yards from the ball, as the executor steers to them.
      blocks.push(poly([[p.f, p.l], ...t.waypoints]));
    } else if (t.kind === 'zone_block') {
      const s = off.side === 'left' ? 1 : -1;
      blocks.push(poly([[p.f, p.l], [p.f + 1.2, p.l + s * .9]]));
    } else if (t.kind === 'block' && t.screen_release) {
      // Screen release landmark: yards from the ball, as the executor steers to it.
      blocks.push(poly([[p.f, p.l], [p.f - .4, p.l], [t.screen_release.forward, t.screen_release.lateral]]));
    } else if (t.kind === 'block') {
      blocks.push(poly([[p.f, p.l], [p.f + 1, p.l]]) + 'M' + X(p.l - .6) + ' ' + Y(p.f + 1) + 'H' + X(p.l + .6));
    }
  }
  return svg([
    path(blocks.join(''), '#8694ac', 1.2),
    path(runs.join(''), '#f5d33a', 2.4),
    path(routes.join(''), '#f5d33a', 1.6),
    ...dots.filter(Boolean).map(([f, l, line]) => line ? rect(X(l) - 1.1, Y(f) - 1.1, 2.2, 2.2, '#fff') : dot(X(l), Y(f), 1.3, '#fff'))
  ]);
}

function defenseArt(def) {
  // Shown against the offense the defense would most often see in that front.
  const off = offenseCall(def.front === 'nickel_over' ? 'trips_mesh' : 'ace_curls');
  const { at, assignments } = snapshot(off, def);
  const zones = [], man = [], rush = [], dots = [];
  for (const [slot, t] of Object.entries(assignments.defense)) {
    const p = at['D.' + slot];
    if (!p) continue;
    dots.push([p.f, p.l]);
    if (t.kind === 'zone') {
      const [f0, f1, l0, l1] = t.bounds;
      const x0 = X(l1), x1 = X(l0), y0 = Y(f1), y1 = Y(f0);
      zones.push(rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), 'rgba(80,160,255,.12)', 'rgba(120,180,255,.55)'));
    } else if (t.kind === 'man') {
      const q = at['O.' + t.target_slot];
      man.push(poly([[p.f, p.l], [q.f, q.l]]));
    } else if (t.kind === 'rush') {
      const q = at['O.QB'];
      rush.push(poly([[p.f, p.l], [q.f + 1.5, q.l + (p.l - q.l) * .3]]));
    }
  }
  const offense = Object.entries(at).filter(([id]) => id.startsWith('O.') && id !== 'O.QB').map(([, p]) => dot(X(p.l), Y(p.f), 1, '#8694ac'));
  return svg([...zones, path(man.join(''), '#fff', 1.4), path(rush.join(''), '#ff6b5b', 1.8), ...offense,
    ...dots.map(([f, l]) => dot(X(l), Y(f), 1.3, '#f5d33a'))]);
}

const path = (d, stroke, w, dash) => d ? `<path d="${d}" stroke="${stroke}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} fill="none" stroke-linejoin="round" stroke-linecap="round"/>` : '';
const dot = (x, y, r, fill) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${fill}"/>`;
const rect = (x, y, w, h, fill, stroke) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx=".8" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width=".5"` : ''}/>`;
const svg = parts => '<svg viewBox="0 0 68 36"><path d="M0 24H68" stroke="#8694ac" stroke-dasharray="3 3" fill="none"/>' + parts.join('') + '<circle cx="34" cy="24.6" r="1" fill="#c47a3a"/></svg>';

export function playArt() {
  const art = {};
  for (const o of OFFENSE) art[o.id] = offenseArt(o);
  for (const d of DEFENSE) art[d.id] = defenseArt(d);
  return '// Generated by scripts/gen-play-art.mjs from the executor\'s snap alignment\n// and each call\'s assignments. Do not edit by hand.\nexport const ART = ' + JSON.stringify(art, null, 1) + ';\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = playArt();
  if (process.argv.includes('--check')) {
    if (readFileSync(OUT, 'utf8') !== text) { console.error('web/play/play-art.js is stale: run node scripts/gen-play-art.mjs'); process.exit(1); }
    console.log('play art current');
  } else { writeFileSync(OUT, text); console.log('wrote web/play/play-art.js'); }
}
