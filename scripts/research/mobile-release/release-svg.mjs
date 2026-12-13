// Mobile release SVG (docs/diagrams/mobile-release-evaluation.svg). Usage: node release-svg.mjs OUT.svg
import { writeFileSync } from 'node:fs';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wrap = (s, w) => { const out = []; let line = ''; for (const word of s.replace(/(\d) (s|ms|px|of)\b/g, '$1 $2').split(' ')) { if ((line + ' ' + word).trim().length * 6.1 > w) { out.push(line.trim()); line = word; } else line += ' ' + word; } if (line.trim()) out.push(line.trim()); return out; };
const C = { ship: '#e3f1e6', fix: '#f8e1df', later: '#eef0f4', shipb: '#3b8a4a', fixb: '#b03a2e', laterb: '#6b7280', ink: '#202020', mut: '#555' };
const cols = [
  ['ship', 'Ship', [
    ['Autonomous playbook viewer on phones', 'The only surface where the engine decides the play.'],
    ['Dev engine 402de95', '2,016 of 2,016 exposed runs complete and reconcile; every play runs its own mechanism.'],
    ['15 of 16 plays', 'Every concept, package, front and shell the viewer exposes, except pitch.'],
    ['Rating sliders and real profiles', 'No new failure class. Real players fumble less (pitch 55 to 13 of 96).'],
  ]],
  ['fix', 'Fix before shipping (viewer only)', [
    ['Snap freezes the page', '3.0 to 5.3 s to playable on a desktop CPU. Use the existing Worker.'],
    ['Fixed default seed', 'Seed 10000: 240 of 320 passes incomplete, 0 interceptions. New seed per Snap.'],
    ['Remove pitch', 'Ball jump on 192 of 192 runs; 68 of 192 fumble.'],
    ['Phone layout', 'Header overlaps; iPhone SE field covered; landscape label collision; 31 px buttons.'],
    ['Ball snaps to the catcher', 'One-frame jump on about 86% of catches. Smooth the drawn ball only.'],
    ['Research copy, field direction', 'Release copy; fix direction at +1 (mirrored jet sweep jump 16 of 16).'],
  ]],
  ['later', 'After release', [
    ['Game balance', 'Run fumbles 128 of 736; interceptions swing 0 to 54 by seed.'],
    ['Candidate R1', 'Clean here, more completions; full suite not run at 5e73339.'],
    ['Small movement defects', 'Speed over vmax, bent ball flight, one-frame steps: 2% to 3% of plays.'],
    ['Models, animation, camera', 'Primitive bodies; no catch or tackle clip; small players in portrait.'],
    ['All-22 interaction gaps', 'Path feasibility and the blocker register, unchanged.'],
    ['Touch prototype', 'Separate game without the engine. Owner decision.'],
  ]],
];
const X0 = 32, CW = 300, GAP = 14, W = X0 * 2 + CW * 3 + GAP * 2, out = [];
const t = (x, y, s, o = {}) => out.push(`<text x="${x}" y="${y}" font-size="${o.size ?? 12}"${o.w ? ` font-weight="${o.w}"` : ''} fill="${o.fill ?? C.ink}">${esc(s)}</text>`);
t(X0, 40, 'Mobile release: what to ship, fix first, and leave for later', { size: 22, w: 700 });
t(X0, 63, 'Every viewer-exposed play: 504 cells x 4 seeds on candidate, dev and ordinary; real and extreme ratings on 2 seeds. 2026-12-12.', { size: 13, fill: C.mut });
let maxY = 0;
cols.forEach(([k, title, items], i) => {
  const x = X0 + i * (CW + GAP);
  let y = 92;
  out.push(`<rect x="${x}" y="${y - 18}" width="${CW}" height="26" rx="4" fill="${C[k + 'b']}"/>`);
  t(x + 10, y, title, { size: 14, w: 700, fill: '#ffffff' });
  y += 20;
  for (const [head, body] of items) {
    const lines = wrap(body, CW - 28), h = 31 + lines.length * 15;
    out.push(`<rect x="${x}" y="${y}" width="${CW}" height="${h}" rx="4" fill="${C[k]}"/><rect x="${x}" y="${y}" width="4" height="${h}" fill="${C[k + 'b']}"/>`);
    t(x + 14, y + 18, head, { size: 13, w: 700 });
    lines.forEach((l, j) => t(x + 14, y + 35 + j * 15, l, { size: 11.5 }));
    y += h + 8;
  }
  maxY = Math.max(maxY, y);
});
let y = maxY + 14;
t(X0, y, 'Not viable: ordinary engine 2e8b5a5c accepts 96 of 2,016 exposed calls; all 96 draw the carried ball up to 4.2 m away.', { size: 12 });
t(X0, y + 22, 'Source: docs/research/MOBILE-RELEASE-EVALUATION-2026-12-12.md; movement_audit.py (unchanged); phone probe on headless Chromium, not a real phone.', { size: 11, fill: C.mut });
t(X0, y + 37, 'Outcome counts are per seed, not rates. No engine change, gameplay mechanism or repin is part of any release item.', { size: 11, fill: C.mut });
const H = y + 58;
writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Helvetica, Arial, sans-serif"><rect width="${W}" height="${H}" fill="#ffffff"/>${out.join('')}</svg>\n`);
