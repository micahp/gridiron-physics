#!/usr/bin/env node
//   node scripts/benchmark/lp-boxscore.mjs RUN_DIR/<lp workload> LABEL [LABEL...]
// Where the points come from: per team-game box score and drive anatomy from stored LP bridge games.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const root = process.argv[2], revs = process.argv.slice(3);
const out = {};
for (const rev of revs) {
  const dir = path.join(root, `${rev}@lp-bridge`, 'games'); if (!fs.existsSync(dir)) continue;
  const A = { tg: 0, games: 0, pts: 0, drives: 0, plays: 0, snaps: 0, runoff: 0, runs: 0, runYds: 0, stuffs: 0, passAtt: 0, comp: 0, passYds: 0, sacks: 0, offTD: 0, retTD: 0, fgA: 0, fgM: 0, xpA: 0, xpM: 0, to: 0, punts: 0,
    big20: 0, tdLen: [], startYl: [], term: {}, tdOnPlay1: 0, driveTD: 0, scrimPlays: 0, firstDowns: 0, kickRetYds: 0, kickRets: 0, kickoffs: 0 };
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json.gz'))) {
    const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, f)))); const r = d.record; if (!d.summary?.legal_game_complete) continue;
    A.games++;
    for (const t of ['A', 'B']) { const s0 = r.stats.team[t], s = new Proxy(s0, { get: (o, k) => o[k] ?? 0 }); A.tg++; A.pts += s.points; A.offTD += s.offensive_touchdowns; A.retTD += s.touchdowns - s.offensive_touchdowns; A.fgA += s.fg_att; A.fgM += s.fg_made;
      A.xpA += s.extra_point_att; A.xpM += s.extra_point_made; A.to += s.turnovers; A.punts += s.punts; A.kickRetYds += s.kickoff_return_yards; A.kickRets += s.kickoff_returns; A.kickoffs += s.kickoffs; }
    for (const dr of r.drives) {
      const sc = dr.plays.filter((p) => ['run', 'pass_complete', 'pass_incomplete'].includes(p.event_type));
      if (!dr.plays.length) continue;
      A.drives++; A.startYl.push(dr.plays[0].state_before.yardline_100);
      const k = typeof dr.terminal === 'string' ? dr.terminal : JSON.stringify(dr.terminal); A.term[k] = (A.term[k] ?? 0) + 1;
      if (dr.touchdown_scored_by) { A.driveTD++; if (sc.length === 1) A.tdOnPlay1++; }
      for (const p of dr.plays) { A.runoff += p.outcome.clock_runoff_seconds ?? 0; A.snaps++; }
      for (const p of sc) { const o = p.outcome, y = o.yards_gained ?? 0; A.scrimPlays++;
        if (p.event_type === 'run') { A.runs++; A.runYds += y; if (y <= 0) A.stuffs++; } else { A.passAtt++; if (p.event_type === 'pass_complete') { A.comp++; A.passYds += y; } }
        if (y >= 20) A.big20++; if (o.first_down) A.firstDowns++; if (o.touchdown && !o.return_touchdown) A.tdLen.push(y + 0); }
    }
  }
  const per = (x) => +(x / A.tg).toFixed(1), pct = (n, d) => `${(100 * n / d).toFixed(1)}%`, med = (v) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  out[rev] = { games: A.games, 'points / team-game': per(A.pts), 'drives / team-game': per(A.drives / 1 * 1), 'points / drive': +(A.pts / A.drives).toFixed(2),
    'scrimmage plays / team-game': per(A.scrimPlays), 'plays / drive': +(A.scrimPlays / A.drives).toFixed(1), 'clock seconds / snap': +(A.runoff / A.snaps).toFixed(1),
    'yards / play': +((A.runYds + A.passYds) / A.scrimPlays).toFixed(1), 'yards / carry': +(A.runYds / A.runs).toFixed(1), 'runs stopped at or behind line': pct(A.stuffs, A.runs),
    'completion %': pct(A.comp, A.passAtt), 'yards / pass attempt': +(A.passYds / A.passAtt).toFixed(1), 'plays of 20+ yards': pct(A.big20, A.scrimPlays),
    'offensive TD / team-game': per(A.offTD), 'return TD / team-game': per(A.retTD), 'median TD play length': med(A.tdLen), 'TD drives that took 1 play': pct(A.tdOnPlay1, A.driveTD),
    'drives ending in TD': pct(A.driveTD, A.drives), 'FG made / att': `${A.fgM}/${A.fgA}`, 'XP made / att': `${A.xpM}/${A.xpA}`, 'turnovers / team-game': per(A.to), 'punts / team-game': per(A.punts),
    'kickoff return avg': +(A.kickRetYds / A.kickRets).toFixed(1), 'median drive start (yards from goal)': med(A.startYl), terminals: A.term };
}
console.log(JSON.stringify(out, null, 1));
