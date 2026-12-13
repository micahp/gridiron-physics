// Whole-play SVG (WHOLE-PLAY-AUDIT-DESIGN-2026-12-11): phase timeline for
// both executors and the unified line engagement timeline, drawn from a
// whole-play-trace.mjs output and the obstruction witness rows. Read-only.
// Usage: node whole-play-svg.mjs TRACE.json WITNESS.jsonl FINDINGS.json OUT.svg
// FINDINGS may set: title, subtitle, svg_title, timeline_title, phase_rows
// ([{label, exec, trace?}]), focus_exec, rows, knowledge_strip (default true).
import { readFileSync, writeFileSync } from 'node:fs';

const [traceFile, witnessFile, findingsFile, outFile] = process.argv.slice(2);
const trace = JSON.parse(readFileSync(traceFile, 'utf8'));
const F = JSON.parse(readFileSync(findingsFile, 'utf8')), { revision, items: findings } = F;
const [split] = trace.executions, unified = trace.executions[F.focus_exec ?? 1];
const witness = readFileSync(witnessFile, 'utf8').trim().split('\n').map(JSON.parse)
  .filter(r => r.play === trace.play_id && r.executor === unified.executor && r.repeated_steering_into);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const short = id => unified.slots[id]?.slot ?? id;
// Times past T1 (a long run after the catch) are drawn at the axis end.
const X0 = 132, X1 = 928, T1 = 5.0, x = t => X0 + (X1 - X0) * Math.min(t, T1) / T1;
const C = { protect: '#c9c9c9', flight: '#86aee0', rac: '#93c393', after: '#e6e6e6', engaged: '#4a6fa5', knows: '#3b8a4a', lost: '#7fa7d6', unaware: '#d9952b', A: '#c0392b', B: '#7d3c98', ink: '#202020', muted: '#595959' };
const out = [];
const text = (tx, ty, s, o = {}) => out.push(`<text x="${tx}" y="${ty}" font-size="${o.size ?? 13}"${o.weight ? ` font-weight="${o.weight}"` : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''} fill="${o.fill ?? C.ink}">${esc(s)}</text>`);
const rect = (rx, ry, w, h, fill, extra = '') => out.push(`<rect x="${rx.toFixed(1)}" y="${ry}" width="${Math.max(0, w).toFixed(1)}" height="${h}" fill="${fill}"${extra}/>`);
const ev = (x, type) => x.events.find(e => e.type === type)?.t;

text(32, 40, F.title ?? 'Slant-flat vs zone blitz, seed 7: whole play', { size: 24, weight: 700 });
text(32, 64, F.subtitle ?? `Same call, two executors. Split +${split.result.yards_gained.toFixed(1)} yd, unified +${unified.result.yards_gained.toFixed(1)} yd. Screen results, not proven bugs.`, { size: 14, fill: C.muted });

// Time axis and phases.
let y = 96;
for (let t = 0; t <= T1 + 1e-9; t += 0.5) {
  out.push(`<line x1="${x(t)}" y1="${y - 6}" x2="${x(t)}" y2="${y + 600}" stroke="#eeeeee"/>`);
  text(x(t), y - 10, t.toFixed(1) + ' s', { size: 11, anchor: 'middle', fill: C.muted });
}
y += 6;
const phased = [];
for (const { label, exec, trace: other } of F.phase_rows ?? [{ label: 'Split', exec: 0 }, { label: 'Unified', exec: 1 }]) {
  const e = (other ? JSON.parse(readFileSync(other, 'utf8')) : trace).executions[exec];
  phased.push(e);
  const [th, ca, wh] = ['throw', 'catch', 'whistle'].map(k => ev(e, k)), tk = ev(e, 'tackle') ?? ev(e, 'sack') ?? wh;
  const endProtect = th ?? tk, endFlight = ca ?? (th != null ? tk : null);
  text(32, y + 15, label, { weight: 700 });
  rect(x(0), y, x(endProtect) - x(0), 20, C.protect);
  if (th != null) rect(x(th), y, x(endFlight) - x(th), 20, C.flight);
  if (ca != null) rect(x(ca), y, x(tk) - x(ca), 20, C.rac);
  rect(x(tk), y, x(wh) - x(tk), 20, C.after);
  for (const [t, s] of [[th, 'throw'], [ca, 'catch'], [ev(e, 'sack') ?? ev(e, 'tackle'), ev(e, 'sack') != null ? 'sack' : 'tackle']]) if (t != null && t < T1) text(x(t) + 3, y + 14, `${s} ${t.toFixed(2)}`, { size: 11 });
  y += 26;
}
rect(X0, y + 3, 12, 10, C.protect); text(X0 + 16, y + 12, 'protection', { size: 11, fill: C.muted });
if (phased.some(e => ev(e, 'throw') != null)) {
  rect(X0 + 90, y + 3, 12, 10, C.flight); text(X0 + 106, y + 12, 'ball in flight', { size: 11, fill: C.muted });
  rect(X0 + 196, y + 3, 12, 10, C.rac); text(X0 + 212, y + 12, 'run after catch', { size: 11, fill: C.muted });
}

// Unified line engagement timeline.
y += 40;
text(32, y, F.timeline_title ?? 'Unified line: who is engaged with whom, and who knows the ball was caught', { size: 16, weight: 700 });
y += 12;
const rows = F.rows ?? ['LT', 'LG', 'C', 'RG', 'RT', 'TE', 'LEDGE', 'LDT', 'RDT', 'REDGE', 'MLB'];
const idOf = Object.fromEntries(Object.entries(unified.slots).map(([id, s]) => [s.slot, id]));
const catchT = ev(unified, 'catch'), tackleT = ev(unified, 'tackle'), strip = F.knowledge_strip !== false && catchT != null, dt = unified.samples[1].t - unified.samples[0].t;
for (const slot of rows) {
  const id = idOf[slot];
  y += 42;
  text(32, y + 13, slot, { weight: 700 });
  // Engagement segments from sampled state.
  let seg = null;
  const flush = end => { if (!seg) return; rect(x(seg.t0), y, x(end) - x(seg.t0), 16, C.engaged);
    if (x(end) - x(seg.t0) > 34) text(x(seg.t0) + 4, y + 12, short(seg.to), { size: 11, fill: '#ffffff' }); seg = null; };
  for (const s of unified.samples) {
    const to = s.p[id][3];
    if (seg && seg.to !== to) flush(s.t);
    if (to && !seg) seg = { t0: s.t, to };
  }
  flush(unified.samples.at(-1).t + dt);
  // Catch knowledge strip from the player's own recognition, catch to tackle:
  // confirmed carrier, flight seen earlier but no carrier now, or no transition seen.
  const throwT = ev(unified, 'throw');
  const rec = unified.decisions.filter(d => d.id === id && d.t >= throwT).flatMap(d => d.why.filter(w => w.type === 'local_possession_recognition').map(w => [d.t, w.kind]));
  if (strip) for (let t = catchT; t < tackleT; t += dt) {
    const last = rec.filter(([rt]) => rt <= t).at(-1);
    const sawFlight = rec.some(([rt, k]) => rt <= t && k === 'flight');
    rect(x(t), y + 18, x(Math.min(tackleT, t + dt)) - x(t) + .3, 5, last?.[1] === 'carrier' ? C.knows : sawFlight ? C.lost : C.unaware);
  }
  // Repeated steering episodes where this player is the pusher.
  // Labels that would overlap on one row are merged into the first one.
  const marks = [];
  for (const r of witness.slice().sort((a, b) => a.t0 - b.t0)) for (const side of r.sides.filter(s => s.id === id && s.into_ticks_share >= .5)) {
    const kind = side.engaged_with_at_start ? 'B' : 'A', label = `${kind} into ${short(r.pair.find(p => p !== id))}`;
    rect(x(r.t0), y - 5, x(r.t1) - x(r.t0), 3, C[kind]);
    const last = marks.at(-1);
    if (last && x(r.t0) < last.x + last.label.length * 5.4 + 6) last.label += ', ' + label;
    else marks.push({ x: x(r.t0), label, kind });
  }
  for (const m of marks) text(m.x, y - 8, m.label, { size: 10, fill: C[m.kind] });
}
y += 42;
const legend = [[C.engaged, 'engaged (opponent named)'], ...(strip ? [[C.knows, 'confirms carrier'], [C.lost, 'saw flight, lost it'], [C.unaware, 'saw no transition']] : []),
  [C.A, 'A: free, into a held body'], [C.B, 'B: engaged, crowds a pair']];
let lx = 32;
for (const [fill, label] of legend) { rect(lx, y - 9, 12, 10, fill); text(lx + 16, y, label, { size: 11 }); lx += 24 + label.length * 5.9; }

// Findings.
y += 26;
rect(32, y, 896, 36 + findings.length * 40, '#ffffff', ' stroke="#bbbbbb" rx="5"');
y += 24;
text(48, y, 'Findings, ranked by system impact', { size: 16, weight: 700 });
for (const [i, f] of findings.entries()) {
  y += 22;
  text(48, y, `${i + 1}. ${f.title}`, { size: 13.5, weight: 700 });
  text(48, y + 17, f.detail, { size: 12.5, fill: C.muted });
  y += 18;
}
y += 32;
text(32, y, revision, { size: 11, fill: C.muted });
const H = y + 16;
writeFileSync(outFile, `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${H}" viewBox="0 0 960 ${H}" role="img" aria-labelledby="title desc"><title id="title">${esc(F.svg_title ?? 'Slant-flat vs zone blitz whole play')}</title><desc id="desc">${esc(F.svg_desc ?? 'Phase timeline for split and unified executions, unified line engagement timeline with catch recognition and obstruction episodes, and ranked findings.')}</desc><rect width="960" height="${H}" rx="8" fill="#ffffff"/><g font-family="Arial, Helvetica, sans-serif">${out.join('')}</g></svg>\n`);
