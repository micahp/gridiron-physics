import { fk } from './skeleton.js';

const D = Math.PI / 180;
const LO = [-50 * D, -25 * D, 0], HI = [135 * D, 70 * D, 155 * D];
export function reachLeg(pose, side, target, iters = 6) {
  const hip = 'hip' + side, kn = 'kn' + side;
  let x = [pose[hip][0], pose[hip][1], pose[kn]];
  const err = (y) => { const J = fk({ ...pose, [hip]: [y[0], y[1], pose[hip][2]], [kn]: y[2] }); const a = J['an' + side].p; return [a[0] - target[0], a[1] - target[1], a[2] - target[2]]; };
  for (let it = 0; it < iters; it++) {
    const r = err(x);
    if (Math.hypot(r[0], r[1], r[2]) < 0.003) break;
    const cols = [];
    for (let k = 0; k < 3; k++) { const y = x.slice(); y[k] += 0.01; const r2 = err(y); cols.push([(r2[0] - r[0]) / 0.01, (r2[1] - r[1]) / 0.01, (r2[2] - r[2]) / 0.01]); }
    // damped least squares, 3x3: dx = (J^T J + l^2 I)^-1 J^T r
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], g = [0, 0, 0], l2 = 0.002;
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) A[i][j] = cols[i][0] * cols[j][0] + cols[i][1] * cols[j][1] + cols[i][2] * cols[j][2] + (i === j ? l2 : 0); g[i] = cols[i][0] * r[0] + cols[i][1] * r[1] + cols[i][2] * r[2]; }
    const d = solve3(A, g);
    for (let k = 0; k < 3; k++) x[k] = Math.min(HI[k], Math.max(LO[k], x[k] - d[k]));
  }
  return { [hip]: [x[0], x[1], pose[hip][2]], [kn]: x[2] };
}
function solve3(A, b) {
  const [a, bb, c] = A[0], [d, e, f] = A[1], [g, h, i] = A[2];
  const det = a * (e * i - f * h) - bb * (d * i - f * g) + c * (d * h - e * g) || 1e-9;
  return [
    ((e * i - f * h) * b[0] + (c * h - bb * i) * b[1] + (bb * f - c * e) * b[2]) / det,
    ((f * g - d * i) * b[0] + (a * i - c * g) * b[1] + (c * d - a * f) * b[2]) / det,
    ((d * h - e * g) * b[0] + (bb * g - a * h) * b[1] + (a * e - bb * d) * b[2]) / det,
  ];
}
