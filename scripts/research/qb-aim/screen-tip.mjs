// G2 (2026-12-11): ball path and players within 1.5 m of the ball after the release, and
// the events of the first 0.6 s. Usage: node screen-tip.mjs ROOT PLAY SEED
import {loadLab, YD} from './lab.mjs';
const [root, playId, seed] = process.argv.slice(2);
const lab = await loadLab(root);
const call = lab.call(lab.plays.find((p) => p.id === playId), Number(seed));
const slotOf = {}; for (const [s, id] of Object.entries(call.offense.lineup)) slotOf[id] = 'O.' + s;
for (const [s, id] of Object.entries(call.defense.lineup)) slotOf[id] = 'D.' + s;
const ticks = []; let launch = null;
lab.World.prototype.auditDecision = function (type, data) { if (type === 'qb_launch') launch ??= {t: this.t, target: slotOf[data.target_id], data}; };
const step = lab.World.prototype.step;
lab.World.prototype.step = function (...a) {
  const out = step.apply(this, a);
  if (this.ball.state === 'air' || ticks.length && ticks.at(-1).air) {
    const b = this.ball;
    ticks.push({t: +this.t.toFixed(3), air: b.state === 'air', ball: [b.x / YD, b.y / YD, b.z].map((v) => +v.toFixed(2)), vz: +b.vz.toFixed(2),
      near: this.players.map((p) => ({s: slotOf[p.id], d: Math.hypot(p.p.x - b.x, p.p.y - b.y), h: p.height ?? p.info?.height, r: p.r,
        eng: !!p.engaged, down: !!p.down, rec: p.ai.receiverBallRecognized ?? null, con: p.ai.ballContestRecognized ?? null, rel: p.ai.protectionReleased ?? null,
        xy: [p.p.x / YD, p.p.y / YD].map((v) => +v.toFixed(2))})).filter((x) => x.d < 1.5).map((x) => ({...x, d: +x.d.toFixed(2)}))});
  }
  return out;
};
let r; try { r = lab.simulate(call); } finally { lab.World.prototype.step = step; delete lab.World.prototype.auditDecision; }
console.log('kernel', r.diagnostics.scrimmage_kernel, 'launch', launch?.t, 'target', launch?.target, 'result', r.result.event);
const qbEv = r.events.filter((e) => e.t >= (launch?.t ?? 0) - 0.05 && e.t <= (launch?.t ?? 0) + 0.6);
for (const e of qbEv) console.log('ev', JSON.stringify({...e, who: slotOf[e.player_id ?? e.by] }));
for (const k of ticks.slice(0, 12)) console.log(JSON.stringify(k));
