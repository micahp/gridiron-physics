// Execution modes SVG (docs/diagrams/execution-modes.svg). Usage: node modes-svg.mjs OUT.svg
import { writeFileSync } from 'node:fs';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wrap = (s, w) => { const out = []; let line = ''; for (const word of s.split(' ')) { if ((line + ' ' + word).trim().length * 6.1 > w) { out.push(line.trim()); line = word; } else line += ' ' + word; } if (line.trim()) out.push(line.trim()); return out; };
const C = { shared: '#e3eefb', sharedb: '#2f6fb3', mode: '#f3f4f6', modeb: '#6b7280', gap: '#fbf0d9', gapb: '#b7791f', ink: '#202020', mut: '#555' };
const X0 = 32, LW = 150, CW = 250, W = X0 * 2 + LW + CW * 3, out = [];
const t = (x, y, s, o = {}) => out.push(`<text x="${x}" y="${y}" font-size="${o.size ?? 12}"${o.w ? ` font-weight="${o.w}"` : ''} fill="${o.fill ?? C.ink}">${esc(s)}</text>`);
const box = (x, y, w, h, k, lines, head) => {
  out.push(`<rect x="${x + 2}" y="${y}" width="${w - 4}" height="${h}" rx="4" fill="${C[k]}"/><rect x="${x + 2}" y="${y}" width="4" height="${h}" fill="${C[k + 'b']}"/>`);
  let yy = y + 18;
  if (head) { t(x + 14, yy, head, { size: 12.5, w: 700 }); yy += 16; }
  for (const l of lines) { t(x + 14, yy, l, { size: 11.5 }); yy += 15; }
};
t(X0, 40, 'Three execution modes, shared mechanics', { size: 22, w: 700 });
t(X0, 63, 'Owner decision 2026-12-12. Shared layers in blue; separate controllers in grey; Playable limits in amber.', { size: 13, fill: C.mut });
let y = 92;
['Film Room (historical)', 'Autonomous (generated)', 'Playable (human)'].forEach((c, i) => t(X0 + LW + i * CW + 10, y, c, { size: 14, w: 700 }));
y += 12;
const rows = [
  ['Controller', 'cells', [
    ['mode', 'engine/play.js, game.js', 'Plays from play-by-play. Tackle where the recorded spot is reached; no warping.'],
    ['mode', 'engine/autonomous/', 'Perception, decisions, executors; no historical outcome.'],
    ['mode', 'web/playable/', 'Inside zone: the autonomous run executor stepped per tick; touch stick drives the RB after the handoff.']]],
  ['Outcome authority', 'cells', [
    ['mode', 'Recorded result', 'Gate: 115 of 123 recorded spots (90% needed); forward progress is the legal spot.'],
    ['mode', 'Ratings, contact and rules', 'Outcome-neutral acceptance.'],
    ['mode', 'Autonomous contact and rules', 'The executor resolves tackles, fumbles, whistle and result.']]],
  ['Mechanics', 'band3', 'world.js, ball.js, routes.js, rng.js, constants.js: bodies, limits, collision, engagement, wrap, ball flight. One loop body for batch and Playable.'],
  ['Presentation', 'band', 'render.js, replay-pose.js, CMU motion: field, primitive bodies, seven cameras (chase for Playable)', 'Skinned bodies: prototype branch only'],
  ['Tests and CI', 'cells', [
    ['mode', 'test:mode:film-room', 'Spots, continuity, direct snap, What-If.'],
    ['mode', 'test:mode:autonomous', 'Autonomous suite, roles, viewer.'],
    ['mode', 'test:mode:playable', 'Batch and stepped parity, human runs, replay, phone browser.']]],
];
for (const [label, kind, a, b] of rows) {
  if (kind === 'cells') {
    const ls = a.map(([, h, s]) => wrap(s, CW - 30)), h = 30 + Math.max(...ls.map(l => l.length)) * 15;
    t(X0, y + 20, label, { size: 13.5, w: 700 });
    a.forEach(([k, head], i) => box(X0 + LW + i * CW, y, CW, h, k, ls[i], head));
    y += h + 8;
  } else if (kind === 'band3') {
    const ls = wrap(a, 3 * CW - 30), h = 22 + ls.length * 15 + 6;
    t(X0, y + 20, label, { size: 13.5, w: 700 });
    box(X0 + LW, y, 3 * CW, h, 'shared', ls);
    y += h + 8;
  } else {
    const ls = wrap(a, 2 * CW - 30), h = 22 + ls.length * 15 + 6;
    t(X0, y + 20, label, { size: 13.5, w: 700 });
    box(X0 + LW, y, 2 * CW, h, 'shared', ls);
    box(X0 + LW + 2 * CW, y, CW, h, 'gap', wrap(b, CW - 30));
    y += h + 8;
  }
}
y += 10;
t(X0, y, 'CI: execution-modes.yml on dev and main pushes and pull requests. A shared change runs test:shared and every mode.', { size: 12 });
t(X0, y + 22, 'Source: docs/research/EXECUTION-MODES-ARCHITECTURE-2026-12-12.md; CI groups from measured import closures (scripts/ci/mode-groups.mjs).', { size: 11, fill: C.mut });
const H = y + 42;
writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Helvetica, Arial, sans-serif"><rect width="${W}" height="${H}" fill="#ffffff"/>${out.join('')}</svg>\n`);
