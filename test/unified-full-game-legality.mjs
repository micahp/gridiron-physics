import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startUnifiedSnap, simulateLocalPossessionScrimmage } from '../engine/autonomous/simulator.js';
import { FIELD_W_YD, YD } from '../engine/constants.js';

// Five unified calls that stopped LP full games in the 2026-12-17 policy panel, stored as LP sent them.
const dir = new URL('./fixtures/full-game-legality-2026-12-17/', import.meta.url);
const calls = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.call.json'))
  .map((f) => [f.replace('.call.json', ''), JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))]));
assert.equal(Object.keys(calls).length, 5);

// Inspect native physics ticks (not just sampled frames), including alignment
// and the airborne phase. Stop on possession change: a carrier can legally
// go out of bounds, and a physical contact must not be converted to a wall.
function boundaryTrace(call, name) {
  const live = startUnifiedSnap(structuredClone(call));
  const leftAt = new Map();
  let deepest = -Infinity, checked = 0, firstLegalTouch = false, ended = false;
  const inField = p => p.p.x > -10*YD && p.p.x < 110*YD
    && p.p.y > 0 && p.p.y < FIELD_W_YD*YD;
  for (const p of live.world.players) assert.ok(inField(p), `${name}: ${p.slot} starts out of bounds`);
  for (;;) {
    const w = live.world;
    for (const e of w.events.slice(checked)) {
      if (e.type === 'catch' || e.type === 'interception') {
        const p = w.players.find(p => p.id === e.player_id);
        assert.ok(inField(p), `${name}: acquisition outside the field`);
        if (e.type === 'catch' && !firstLegalTouch) {
          assert.ok(!leftAt.has(p.id), `${name}: first catch after leaving the field`);
        }
        ended = true;
      }
      if (e.type === 'pass_deflected') firstLegalTouch = true;
    }
    checked = w.events.length;
    if (!ended && live.live()) for (const p of w.players) {
      if (!inField(p) && !leftAt.has(p.id)) leftAt.set(p.id, w.t);
      if (p.team === 'D' || /^WR|^TE$/.test(p.slot)) {
        deepest = Math.max(deepest, p.p.x/YD-110, -10-p.p.x/YD);
      }
    }
    if (!live.live()) break;
    live.step();
  }
  const r = live.record();
  assert.equal(r.status, 'complete', name);
  for (const e of r.events.filter(e => e.type === 'pass_interference')) {
    assert.ok(e.spot.x >= -10 && e.spot.x <= 110 && e.spot.y >= 0 && e.spot.y <= FIELD_W_YD,
      `${name}: foul spot outside the field`);
  }
  return { deepest, result:r };
}

// Original stored near-goal witnesses: no tolerance for the old self-driven
// overshoot in these specific native replays. This is not a global wall rule.
for (const name of ['2-unified-pass_2026_12_CHI_DET_300002', '2-unified-pass_2026_12_DEN_PIT_300002',
  '2-unified-pass_2026_12_GB_LA_300001', '3-unified-pass-run_2026_12_GB_LA_300001']) {
  const {deepest, result} = boundaryTrace(calls[name],name);
  assert.ok(deepest < 0, `${name}: route/coverage beyond end line by ${deepest.toFixed(2)} yards`);
  const batch=simulateLocalPossessionScrimmage(structuredClone(calls[name]));
  assert.deepEqual(result.events,batch.events,`${name}: live and batch events differ`);
}

// Test-only controlled state injection, not gameplay movement: take the
// original target off the field for one physics tick and restore its state.
// Reestablishment alone must not allow the first catch; a later legal
// deflection may restore eligibility. No requirement to complete the pass.
{
  const call=structuredClone(calls['3-unified-pass-run_2026_12_GB_LA_300001']);
  let injected=false, saved=null;
  const live=startUnifiedSnap(call,{before(w){
    const p=w.players.find(p=>p.team==='O'&&p.slot==='WR3');
    if(saved){p.p=saved.p;p.v=saved.v;saved=null;}
    else if(!injected&&w.t>.6){
      injected=true;saved={p:{...p.p},v:{...p.v}};
      p.p={x:111*YD,y:p.p.y};p.v={x:0,y:0};
    }
  },drive(){}});
  const rejected=[];
  live.world.auditDecision=(type,data)=>{
    if(type==='boundary_catch_rejected')rejected.push(data);
  };
  while(live.live())live.step();
  assert.ok(injected);
  assert.ok(rejected.some(e=>e.role==='O.WR3'&&e.in_bounds&&e.previously_out),
    'reentered receiver must be rejected before legal touching');
  const result=live.record(), id=live.roster.find(p=>p.team==='O'&&p.slot==='WR3').id;
  const catchEvent=result.events.find(e=>e.type==='catch'&&e.player_id===id);
  if(catchEvent)assert.ok(result.events.some(e=>e.type==='pass_deflected'&&e.by!==id&&e.t<catchEvent.t),
    'reentered receiver caught before an eligible player touched the pass');
}

// Strip sack: the defense recovers, so the final reason is tackle. The sacker must still be listed.
{
  const name = '2-unified-pass_2026_12_GB_LA_300002';
  const a = simulateLocalPossessionScrimmage(structuredClone(calls[name]));
  const b = simulateLocalPossessionScrimmage(structuredClone(calls[name]));
  const sack = a.events.find((e) => e.type === 'sack');
  assert.ok(sack, `${name}: the stored witness sack no longer occurs`);
  assert.ok(a.events.some((e) => e.type === 'fumble' || e.type === 'fumble_recovery') || a.result.fumble, `${name}: no fumble`);
  assert.deepEqual(a.participants.sackers, [sack.defender_id]);
  assert.deepEqual(a.participants, b.participants);
  assert.equal(a.events.length, b.events.length);
}

console.log('unified full-game legality: 5 stored calls plus controlled boundary witness ok');
