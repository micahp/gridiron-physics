// Stopping gate B: seeded complete play.html games, kickoff to final, through
// the real rules state and the shared engines (no injected outcomes). Every
// play is checked for invalid states: negative clock, fifth down, a live snap
// with no possessor, a score without the engine ruling behind it, an
// impossible line to gain, a game that never ends. A second set forces a tie
// late in the fourth quarter so overtime is played through the toss.
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

const GAMES = Number(process.env.GATE_B_GAMES || 100), OT_GAMES = Number(process.env.GATE_B_OT_GAMES || 12);
// GATE_B_CALLER=cpu: both teams call plays with the play.html CPU policy
// (web/play/cpu.js) instead of random example concepts. Gate D uses this and
// reads the per-call tally written to GATE_B_OUT.
const CALLER = process.env.GATE_B_CALLER || 'random';

if (isMainThread) {
  const jobs = [
    ...Array.from({ length: GAMES }, (_, i) => ({ seed: 9000 + i, length: i % 5 === 4 ? 300 : 150, forced: false })),
    ...Array.from({ length: OT_GAMES }, (_, i) => ({ seed: 7000 + i, length: 150, forced: true }))
  ];
  const lanes = Math.max(1, Math.min(4, availableParallelism()));
  const started = Date.now();
  const results = (await Promise.all(Array.from({ length: lanes }, (_, lane) => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % lanes === lane) });
    w.on('message', resolve); w.on('error', reject);
    w.on('exit', code => code && reject(Error('gate B worker exited ' + code)));
  })))).flat();
  const failed = results.filter(r => r.error);
  for (const f of failed) console.error(`seed ${f.seed}${f.forced ? ' (forced OT)' : ''}: ${f.error}`);
  assert.equal(failed.length, 0, failed.length + ' gate B games reached an invalid state');
  const regular = results.filter(r => !r.forced), forced = results.filter(r => r.forced);
  if (process.env.GATE_B_OUT) {
    const { writeFileSync } = await import('node:fs');
    const merge = key => { const t = {}; for (const r of results) for (const [k, v] of Object.entries(r[key] || {})) t[k] = (t[k] || 0) + v; return t; };
    writeFileSync(process.env.GATE_B_OUT, JSON.stringify({ caller: CALLER, games: regular.length, neutral: merge('neutral'), offense: merge('offenseCalls'), defense: merge('defenseCalls'), fourth: merge('fourth') }));
  }
  const ot = results.filter(r => r.overtime);
  const sum = key => results.reduce((n, r) => n + r[key], 0);
  const tally = {};
  for (const r of results) for (const [k, v] of Object.entries(r.events)) tally[k] = (tally[k] || 0) + v;
  assert.equal(regular.length, GAMES);
  if (OT_GAMES) assert.ok(ot.length >= 10, 'only ' + ot.length + ' games reached overtime');
  for (const k of ['two_minute_warning', 'cpu_timeout', 'two_point_try', 'delay_of_game', 'coin_toss_deferred', 'overtime_toss'])
    if (OT_GAMES || k !== 'overtime_toss') assert.ok(tally[k] > 0, 'gate B never exercised ' + k);
  const endings = {}; for (const r of ot) endings[r.otEnding] = (endings[r.otEnding] || 0) + 1;
  console.log(`Gate B: ${regular.length} seeded games (seeds 9000-${9000 + GAMES - 1}) and ${forced.length} forced-tie games (${forced.filter(r => r.overtime).length} reached overtime) (seeds 7000-${7000 + OT_GAMES - 1}), kickoff to final, zero invalid states`);
  console.log(`  ${sum('plays')} settled plays, ${sum('snaps')} checked snaps, ${ot.length} overtime games (${regular.filter(r => r.overtime).length} natural), ${results.filter(r => r.tie).length} ties`);
  console.log('  overtime endings', endings);
  console.log('  rule events', tally);
  console.log(`  ${((Date.now() - started) / 1000).toFixed(1)} s on ${lanes} threads`);
} else {
  const { scrimmage, kick } = await import('../web/play/football.js');
  const CPU = await import('../web/play/cpu.js');
  const { offenseCall } = await import('../web/play/playbook.js');
  const R = await import('../web/play/rules.js');
  const { executorOf } = await import('../web/play/executors.js');
  const CONCEPTS = ['inside_zone', 'power_o', 'slant_flat', 'mesh', 'four_verticals', 'curls'];
  const SHELLS = ['man', 'zone', 'man_blitz', 'zone_blitz'];
  const PERIOD_LENGTH = (m, q) => q === 5 ? R.overtimeLength(m.length) : m.length;

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function playOne({ seed, length, forced }) {
    const rand = rng(seed), pick = a => a[Math.floor(rand() * a.length)];
    const ev = {}, bump = k => ev[k] = (ev[k] || 0) + 1;
    // CPU-policy calling: each team keeps its own call history; a defense
    // remembers only what the other offense was seen to do (a throw or a run).
    const recent = [[], []], recentDef = [[], []], observed = [[], []];
    const neutral = {}, offenseCalls = {}, defenseCalls = {}, fourth = {}, tally = (t, k) => t[k] = (t[k] || 0) + 1;
    const m = R.match(length, 'toss');
    let setup = [0, 0], plays = 0, snaps = 0, overtime = false, otEnding = null, lastQ = 1;
    const kickoffs = {};
    if (forced) { // Forced setup: a tie with 6 seconds left in regulation.
      m.q = 4; m.clock = 6; m.score = [10, 10]; setup = [10, 10]; m.receivers = { 1: 0, 3: 1 }; m.tossPending = false; m.playClock = 25; m.dir = -1;
    }
    const fail = msg => { throw Error(`${msg} [q${m.q} ${m.clock.toFixed(1)}s side ${m.side} x ${m.x.toFixed(1)} line ${m.line.toFixed(1)} down ${m.down} pending ${m.pending} break '${m.break}' score ${m.score}]`); };
    const check = (cond, msg) => { if (!cond) fail(msg); };
    const always = () => {
      check(Number.isFinite(m.clock) && m.clock >= 0 && m.clock <= PERIOD_LENGTH(m, m.q), 'game clock out of range');
      check(m.playClock === null || (m.playClock >= 0 && m.playClock <= 40), 'play clock out of range');
      check([1, 2, 3, 4].includes(m.down), 'fifth down or invalid down');
      check(m.q >= 1 && m.q <= 5, 'invalid period');
      check(m.timeouts.every(t => t >= 0 && t <= 3), 'invalid timeouts');
      for (const t of [0, 1]) {
        const logged = m.scoring.filter(s => s.team === t).reduce((n, s) => n + s.points, setup[t]);
        check(logged === m.score[t], 'score without a logged scoring event');
      }
      if (m.break !== 'Final' && !m.tossPending) {
        check([0, 1].includes(m.side), 'no possessor');
        check(m.line > m.x && m.line <= 100 && m.x > 0 && m.x < 100, 'impossible line to gain');
      }
    };
    // Every point must rest on the engine ruling that produced it.
    const EVIDENCE = {
      touchdown: r => r.terminal?.reason === 'touchdown' && r.possession_team !== 'D',
      defensive_touchdown: r => r.terminal?.reason === 'touchdown' && r.possession_team === 'D',
      two_point_conversion: r => r.terminal?.reason === 'touchdown' && r.possession_team !== 'D',
      defensive_two_point_return: r => (r.terminal?.reason === 'touchdown' && r.possession_team === 'D') || r.special?.result?.scoring === 'touchdown',
      safety: r => r.terminal?.reason === 'safety' || r.special?.result?.scoring === 'safety',
      field_goal: r => r.special?.kind === 'field_goal' && r.special.result.result === 'made',
      extra_point: r => r.special?.kind === 'field_goal' && r.special.result.result === 'made',
      kickoff_return_touchdown: r => r.special?.kind === 'kickoff' && r.special.result.scoring === 'touchdown',
      punt_return_touchdown: r => r.special?.kind === 'punt' && r.special.result.scoring === 'touchdown',
      field_goal_return_touchdown: r => r.special?.kind === 'field_goal' && r.special.result.scoring === 'touchdown'
    };

    while (m.break !== 'Final') {
      check(++plays < 900, 'game never ended');
      always();
      if (m.q !== lastQ) { lastQ = m.q; if (m.q === 5) { overtime = true; } }
      if (m.tossPending || (m.q === 5 && !m.ot)) {
        check(m.tossPending, 'overtime began without a toss');
        if (m.break) m.break = '';
        const winner = rand() < .5 ? 0 : 1;
        const choice = winner === R.CPU_TEAM ? (m.q === 5 ? 'receive' : 'kick') : rand() < .5 ? 'receive' : 'kick';
        bump(m.q === 5 ? 'overtime_toss' : 'coin_toss'); if (choice === 'kick') bump('coin_toss_deferred');
        R.resolveToss(m, winner, choice);
        check(m.pending === 'kickoff' && m.side === 1 - m.toss.receiver, 'toss did not set the kickoff');
        continue;
      }
      if (m.break) { if (m.break === 'Two-minute warning') bump('two_minute_warning'); m.break = ''; }
      // Dead-ball time, as a player would spend it, with the clocks running.
      const dt = rand() < .06 ? 26 + rand() * 20 : 3 + rand() * 17;
      const lineBefore = m.line;
      const event = R.tickBetween(m, dt);
      if (event) {
        bump({ period: 'period_end', warning: 'two_minute_warning_between_plays', delay: 'delay_of_game', cpu_timeout: 'cpu_timeout' }[event]);
        if (event === 'delay') check(m.line === lineBefore && m.down >= 1, 'delay of game changed the line or down');
        always();
        if (event !== 'cpu_timeout') continue;
      }
      // Player clock management: a trailing player stops the clock late.
      if (m.clockRunning && m.timeouts[0] && R.lateWindow(m) && m.score[0] < m.score[1] && rand() < .5 && R.timeout(m, 0)) bump('player_timeout');
      // Try choice: the CPU follows its chart, the player goes for two sometimes.
      if (m.pending === 'xp') {
        const choice = m.side === R.CPU_TEAM ? R.cpuTry(m) : rand() < .25 ? 'two' : 'kick';
        R.chooseTry(m, choice);
        if (choice === 'two') bump('two_point_try');
      }
      // Live snap invariants.
      check(!m.break && !m.tossPending && [0, 1].includes(m.side), 'live snap with no possessor or during a break');
      // A two-point try lines up at the two, minus any try penalties
      // enforced on it (Rule 11), or at the enforcement spot when a
      // defensive foul replayed the try: any legal in-bounds spot.
      check(m.pending !== 'two' || (m.line === 100 && m.x > 0 && m.x < 100), 'two-point try not from a legal spot');
      snaps++;
      const fourthCall = CALLER === 'cpu' && m.down === 4 && !m.pending ? CPU.cpuFourthDown(m, m.side) : null;
      if (fourthCall) tally(fourth, fourthCall);
      const kickType = m.pending && m.pending !== 'two' ? m.pending
        : fourthCall ? (fourthCall === 'go' ? null : fourthCall)
        : m.down === 4 && !m.pending ? (m.x >= 62 ? 'fg' : (R.lateWindow(m) && m.score[m.side] < m.score[1 - m.side]) || m.line - m.x <= 1 ? null : 'punt') : null;
      if (kickType === 'kickoff' && m.clock === m.length && [1, 3].includes(m.q) && !kickoffs[m.q]) kickoffs[m.q] = m.side + 1;
      const id = seed * 1000 + plays;
      let r;
      if (kickType) r = kick(m, kickType, .9 + rand() * .1, [0, 1], id);
      else {
        let concept, shell, side;
        if (CALLER === 'cpu') {
          const o = m.side, d = 1 - m.side;
          concept = CPU.cpuOffense({ m, recent: recent[o] }, rand);
          const off = offenseCall(concept);
          shell = CPU.cpuDefense({ m, personnel: CPU.visibleOffense(off).personnel, observed: observed[d], recent: recentDef[d] }, rand);
          side = off.side;
          const lead = m.score[o] - m.score[d];
          if (m.down === 1 && Math.round(m.line - m.x) === 10 && m.x >= 20 && m.x <= 80 && Math.abs(lead) <= 7 && !(R.lateWindow(m)) && !m.pending) tally(neutral, concept);
          tally(offenseCalls, concept); tally(defenseCalls, shell);
          recent[o].push(concept); recentDef[d].push(shell);
        } else { concept = pick(CONCEPTS); shell = pick(SHELLS); side = rand() < .5 ? 'right' : 'left'; }
        const { play } = scrimmage(m, [0, 1], concept, shell, side, String(id), false);
        while (play.step());
        const out = play.result(); r = { ...out, executorId: executorOf(out) };
        if (CALLER === 'cpu') observed[1 - m.side].push(out.throw ? 'pass' : 'run');
      }
      const before = { score: [...m.score], logged: m.scoring.length, state: JSON.stringify(m) };
      const label = R.settle(m, r);
      if (/stopped/.test(label)) { bump('engine_retry'); check(JSON.stringify(m) === before.state, 'a stopped play changed the state'); continue; }
      bump(kickType ? 'kick:' + kickType : m.scoring.length > before.logged && m.scoring.at(-1).cause.includes('two') ? 'two_point_play' : 'scrimmage');
      for (const s of m.scoring.slice(before.logged)) {
        check(EVIDENCE[s.cause]?.(r), `score '${s.cause}' with no matching engine ruling`);
        bump('score:' + s.cause);
      }
      const gained = m.score.map((s, t) => s - before.score[t]);
      check(gained.every(g => g >= 0) && gained.reduce((a, b) => a + b, 0) === m.scoring.slice(before.logged).reduce((n, s) => n + s.points, 0), 'points without matching log entries');
      if (m.line !== JSON.parse(before.state).line && m.break !== 'Final') check(m.down === 1 && Math.abs(m.line - Math.min(100, m.x + 10)) < 1e-9, 'line to gain not ten yards from a new series');
      if (m.pending !== 'xp' && m.pending !== 'two' && m.break !== 'Final' && R.cpuTimeout(m)) bump('cpu_timeout');
    }
    always();
    if (m.q === 5) {
      const t = m.scoring.at(-1), otScore = t && t.q === 5;
      otEnding = m.score[0] === m.score[1] ? 'tie when overtime expired' : m.clock === 0 ? 'leader when overtime expired' :
        !otScore ? 'leader after both possessions' : m.ot.stage === 'sudden' ? 'sudden-death score' :
        m.ot.stage === 'first' ? 'defense scored on the first possession' :
        t.team === m.ot.second ? 'second team took the lead' : 'defense scored on the second possession';
    }
    check(m.clock === 0 || m.q === 5, 'regulation ended with time left');
    if (!forced) check(kickoffs[1] && kickoffs[3] && kickoffs[1] !== kickoffs[3], 'the same team kicked off both halves');
    if (m.q === 4) check(m.score[0] !== m.score[1], 'regulation ended tied without overtime');
    return { seed, forced, plays, snaps, overtime, otEnding, tie: m.score[0] === m.score[1], events: ev, score: m.score, neutral, offenseCalls, defenseCalls, fourth };
  }

  parentPort.postMessage(workerData.map(job => { try { return playOne(job); } catch (e) { return { ...job, error: e.stack.split('\n').slice(0, 3).join(' | '), events: {} }; } }));
}
