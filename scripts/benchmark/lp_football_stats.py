#!/usr/bin/env python3
"""Football statistics from stored LP bridge full games, with a same-definition NFL reference.

  python scripts/benchmark/lp_football_stats.py --pbp PLAY_BY_PLAY.parquet [--weeks 1-13] --out OUT.json \
      LABEL=GLOB [LABEL=GLOB ...]

GLOB matches stored game files (*.json or *.json.gz) that hold {"record": ...}. Nothing is simulated.

One EP table is built from the NFL play-by-play file (mean nflverse `ep` by down, distance band and
5-yard field band) and applied to both the simulated states and the NFL states, so EPA and success
rate share one definition. Success = EPA > 0.

Fourth-down conversion is read from the next legal state, not from yards: the same offense snapping
1st down next, or an offensive touchdown, is a conversion; a possession change is a failure. The
`first_down` flag and the yards rule are reported beside it as cross-checks.
"""
import argparse, collections as C, glob, gzip, json, statistics as st, sys

ap = argparse.ArgumentParser()
ap.add_argument('--pbp', required=True)
ap.add_argument('--weeks', default='1-13')
ap.add_argument('--out', required=True)
ap.add_argument('sets', nargs='+')
a = ap.parse_args()

SCRIM = ('run', 'pass_complete', 'pass_incomplete', 'interception', 'sack')
PASS = ('pass_complete', 'pass_incomplete', 'interception', 'sack')
def tband(t): return 1 if t <= 1 else 2 if t <= 2 else 3 if t <= 3 else 6 if t <= 6 else 10 if t <= 10 else 11
def yband(y): return min(19, max(0, (int(y) - 1) // 5))
def rband(y): return 'negative' if y < 0 else 'zero' if y == 0 else '1-3' if y <= 3 else '4-9' if y <= 9 else '10-19' if y <= 19 else '20+'
def zone(y): return 'own 0-39' if y > 60 else 'midfield 40-60' if y > 40 else 'opp 21-40' if y > 20 else 'opp 1-20'
def togo(t): return '1-2' if t <= 2 else '3-5' if t <= 5 else '6-10' if t <= 10 else '11+'
def fgband(d): return '<30' if d < 30 else '30-39' if d < 40 else '40-49' if d < 50 else '50-59' if d < 60 else '60+'
def pct(xs, ps=(10, 25, 50, 75, 90)):
    s = sorted(xs)
    return {f'p{p}': s[min(len(s) - 1, int(p / 100 * len(s)))] for p in ps} if s else None
def share(c):
    n = sum(c.values()); return {k: f'{v / n:.1%}' for k, v in c.most_common()} if n else {}
def dist(c):
    n = sum(c.values()); return {k: f'{c[k]} ({c[k] / n:.1%})' for k in ('negative', 'zero', '1-3', '4-9', '10-19', '20+')} if n else {}

# ---- EP table from NFL play-by-play
import pyarrow.parquet as pq
w0, w1 = map(int, a.weeks.split('-'))
cols = ['play_type', 'rush_attempt', 'pass_attempt', 'sack', 'yards_gained', 'air_yards', 'yards_after_catch', 'complete_pass', 'down',
        'ydstogo', 'yardline_100', 'posteam', 'ep', 'fourth_down_converted', 'fourth_down_failed', 'field_goal_result', 'kick_distance',
        'week', 'season_type', 'receiver_player_id', 'fixed_drive', 'fixed_drive_result', 'game_id', 'qb_scramble', 'two_point_attempt',
        'touchdown', 'td_team', 'interception', 'qb_hit', 'drive_play_count', 'drive_time_of_possession', 'drive_start_yard_line', 'qb_kneel', 'qb_spike', 'aborted_play']
pbp = pq.read_table(a.pbp, columns=cols).to_pylist()
pbp = [r for r in pbp if r['season_type'] == 'REG' and w0 <= (r['week'] or 0) <= w1]
cell, coarse = C.defaultdict(list), C.defaultdict(list)
for r in pbp:
    if r['down'] and r['ep'] is not None and r['yardline_100'] is not None and r['ydstogo']:
        cell[(int(r['down']), tband(r['ydstogo']), yband(r['yardline_100']))].append(r['ep']); coarse[yband(r['yardline_100'])].append(r['ep'])
EP = {k: st.mean(v) for k, v in cell.items() if len(v) >= 20}
EPC = {k: st.mean(v) for k, v in coarse.items()}
def ep(down, ytg, yl):
    yl = max(1, min(99, yl))
    return EP.get((down, tband(ytg), yband(yl)), EPC[yband(yl)])
def kickoff_ep(): return -ep(1, 10, 75)  # the scoring team kicks off; the receiver starts near its 25

def new():
    return {'games': 0, 'team_games': 0, 'rush': [], 'rush_band': C.Counter(), 'air_c': [], 'yac': [], 'tgt': C.Counter(), 'rec': C.Counter(),
            'dropbacks': 0, 'sacks': 0, 'qb_hits': 0, 'release': C.defaultdict(list), 'press': C.Counter(), 'sack_t': [],
            'ext': [], 'drives': [], 'clock': C.Counter(), 'stops': C.Counter(), 'fourth': C.defaultdict(lambda: C.Counter()),
            'fourth_rows': [], 'fd_flag': C.Counter(), 'fg': C.defaultdict(lambda: [0, 0]), 'epa': {'run': [], 'pass': []}, 'concepts': C.Counter(),
            'coverage': C.Counter(), 'formation': C.Counter(), 'front': C.Counter()}

def sim_set(label, pattern):
    S = new()
    for f in sorted(glob.glob(pattern)):
        d = json.load(gzip.open(f) if f.endswith('.gz') else open(f)); r = d.get('record') or {}
        if not (d.get('summary') or {}).get('legal_game_complete'): continue
        S['games'] += 1; gid = f.split('/')[-1].split('.json')[0]
        plays = [p for dr in r['drives'] for p in dr['plays']]
        per = {t: {'run': [], 'pass': []} for t in ('A', 'B')}
        for i, p in enumerate(plays):
            sb, o, et = p.get('state_before') or {}, p['outcome'], p['event_type']
            team, y = sb.get('offense_team'), o.get('yards_gained') or 0
            tc = (o.get('timeout_decision') or {}).get('clock') or {}
            S['clock']['live'] += tc.get('live_seconds') or 0; S['clock']['dead'] += tc.get('dead_seconds') or 0; S['clock']['snaps'] += 1
            for s in (o.get('clock_transition') or {}).get('stoppages') or []: S['stops'][s.get('kind')] += 1
            nxt = plays[i + 1].get('state_before') if i + 1 < len(plays) else None
            if et == 'field_goal_attempt':
                dkey = fgband(sb['yardline_100'] + 17); S['fg'][dkey][0] += 1; S['fg'][dkey][1] += o.get('field_goal_result') == 'made'
            if sb.get('down') == 4 and (et in SCRIM or et in ('punt', 'field_goal_attempt')):
                choice = 'punt' if et == 'punt' else 'field goal' if et == 'field_goal_attempt' else 'go'
                cd = ((p.get('decision') or {}).get('note') or {}).get('coaching_decision') or {}
                row = {'id': f"{gid}#{p.get('sequence')}", 'togo': sb['yards_to_go'], 'yardline_100': sb['yardline_100'], 'choice': choice,
                       'candidate_ep': cd.get('candidate_expected_points'), 'coach_choice': cd.get('choice')}
                if choice == 'go':
                    off_td = bool(o.get('touchdown')) and o.get('scoring_team') == team
                    by_state = off_td or bool(nxt and nxt.get('offense_team') == team and nxt.get('down') == 1)
                    if o.get('penalty'): row['penalty'] = True
                    row.update(converted=by_state, by_yards=y >= sb['yards_to_go'] and et != 'interception', first_down_flag=bool(o.get('first_down')))
                    S['fourth'][f"{togo(sb['yards_to_go'])} | {zone(sb['yardline_100'])}"]['go'] += 1
                    S['fourth'][f"{togo(sb['yards_to_go'])} | {zone(sb['yardline_100'])}"]['converted'] += by_state
                else:
                    S['fourth'][f"{togo(sb['yards_to_go'])} | {zone(sb['yardline_100'])}"][choice] += 1
                S['fourth_rows'].append(row)
            if et not in SCRIM or team not in per: continue
            # First-down flag versus the next legal state (same offense, 1st down) on every non-scoring scrimmage snap.
            # LP's legacy integer path never writes the flag; e1_drive.py infers first downs from the state change instead.
            if not o.get('touchdown') and not o.get('safety'):
                by_state = bool(nxt and nxt.get('offense_team') == team and nxt.get('down') == 1)
                S['fd_flag'][(bool(o.get('first_down')), by_state)] += 1
            # EPA on one EP table.
            before = ep(sb['down'], sb['yards_to_go'], sb['yardline_100'])
            if o.get('touchdown'): after = (7 if o.get('scoring_team') == team else -7) + kickoff_ep() * (1 if o.get('scoring_team') == team else -1)
            elif o.get('safety'): after = -2 - ep(1, 10, 75) * 0
            elif nxt and nxt.get('offense_team') == team: after = ep(nxt['down'], nxt['yards_to_go'], nxt['yardline_100'])
            elif nxt: after = -ep(nxt['down'], nxt['yards_to_go'], nxt['yardline_100'])
            else: after = before
            S['epa']['run' if et == 'run' else 'pass'].append(after - before)
            ae = p.get('autonomous_execution') or {}; call = ae.get('call') or {}; ev = (ae.get('engine_result') or {}).get('events') or []
            pv = ae.get('provenance') or {}
            concept = ((pv.get('pass_concept_selection') or pv.get('run_concept_selection') or {}).get('selected_concept')
                       or ((call.get('offense') or {}).get('call') or {}).get('concept'))
            if concept == 'assigned': concept = 'slant_flat (default)'
            S['concepts'][f"{'run' if et == 'run' else 'pass'}: {concept}"] += 1
            S['coverage'][((call.get('defense') or {}).get('call') or {}).get('coverage')] += 1
            S['front'][((call.get('defense') or {}).get('call') or {}).get('front')] += 1
            S['formation'][(call.get('offense') or {}).get('formation')] += 1
            pid = f"{gid}#{p.get('sequence')}"
            if et == 'run':
                S['rush'].append(y); S['rush_band'][rband(y)] += 1; per[team]['run'].append((y, pid)); continue
            S['dropbacks'] += 1
            slot = {v: k for k, v in ((call.get('offense') or {}).get('lineup') or {}).items()}
            qb = next((e.get('quarterback_id') for e in ev if e['type'] == 'snap_receive'), None)
            th = next((e for e in ev if e['type'] == 'throw'), None)
            if th:
                pb = 'none (4.5+ yd)' if (th.get('pressure_yards') or 9) >= 4.5 else 'nearby (1.1-4.5 yd)' if th['pressure_yards'] >= 1.1 else 'contact (<1.1 yd)'
                S['release'][concept].append(th['t']); S['press'][pb] += 1
                if any(e['type'] == 'hit' and qb in (e.get('a'), e.get('b')) and e['t'] < th['t'] for e in ev): S['qb_hits'] += 1
                S['tgt'][slot.get(th.get('target_id'), '?')[:2] if slot.get(th.get('target_id'), '?').startswith('WR') else slot.get(th.get('target_id'), '?')] += 1
            if et == 'sack':
                S['sacks'] += 1; sk = next((e for e in ev if e['type'] in ('tackle', 'whistle')), None)
                if sk: S['sack_t'].append(sk['t'])
            ce = ae.get('ceg_event') or {}
            if et == 'pass_complete':
                rp = (ce.get('players') or {}).get('receiver', {}).get('player_id'); s0 = slot.get(rp, '?')
                S['rec'][s0[:2] if s0.startswith('WR') else s0] += 1
                if ce.get('air_yards') is not None: S['air_c'].append(ce['air_yards'])
                if ce.get('yards_after_catch') is not None: S['yac'].append(ce['yards_after_catch'])
            per[team]['pass'].append((y if et in ('pass_complete', 'sack') else 0, pid))
        for t in ('A', 'B'):
            S['team_games'] += 1
            for k in ('run', 'pass'):
                if per[t][k]:
                    S['ext'].append({'team_game': f'{gid}:{t}', 'kind': k, 'longest': max(per[t][k]), 'worst': min(per[t][k])})
        for dr in r['drives']:
            if not dr['plays']: continue
            S['drives'].append({'start': dr['plays'][0]['state_before']['yardline_100'], 'terminal': dr['terminal'] if isinstance(dr['terminal'], str) else json.dumps(dr['terminal']),
                                'points': (dr.get('points_scored_on_drive') or {}).get('points', 0) if (dr.get('points_scored_on_drive') or {}).get('team') == dr['offense_team'] else 0,
                                'seconds': sum(p['outcome'].get('clock_runoff_seconds') or 0 for p in dr['plays']),
                                'plays': sum(p['event_type'] in SCRIM for p in dr['plays'])})
    return S

def summarize(S):
    n = S['team_games'] or 1
    ext = C.defaultdict(list)
    for e in S['ext']: ext[(e['kind'], 'longest')].append(e); ext[(e['kind'], 'worst')].append(e)
    def ex(kind, which):
        v = ext[(kind, which)]; key = which
        if not v: return None
        vals = [e[key][0] for e in v]; best = (max if which == 'longest' else min)(v, key=lambda e: e[key][0])
        return {'median': st.median(vals), 'min': min(vals), 'max': max(vals), 'extreme_play': best[key][1]}
    dr = S['drives']; term = C.Counter(d['terminal'] for d in dr)
    fr = S['fourth_rows']; go = [x for x in fr if x['choice'] == 'go']
    return {
        'games': S['games'], 'team_games': S['team_games'],
        'calls': {'formation': share(S['formation']), 'front': share(S['front']), 'coverage': share(S['coverage']), 'concepts': share(S['concepts'])},
        'extremes per team-game': {f'{w} {k}': ex(k, w) for k in ('run', 'pass') for w in ('longest', 'worst')},
        'rushing': {'carries': len(S['rush']), 'percentiles': pct(S['rush']), 'bands': dist(S['rush_band'])},
        'passing': {'dropbacks': S['dropbacks'], 'sacks': S['sacks'], 'sack rate': f"{S['sacks'] / max(1, S['dropbacks']):.1%}",
                    'QB hit before throw': S['qb_hits'], 'completed air yards': pct(S['air_c']), 'YAC': pct(S['yac']),
                    'intended air yards': 'not stored: incompletions keep no target spot (trajectory frames omitted)',
                    'target share': share(S['tgt']), 'reception share': share(S['rec'])},
        'QB release': {'seconds from snap, by concept': {c: {'n': len(v), **pct(v, (10, 50, 90))} for c, v in S['release'].items()},
                       'pressure at throw': share(S['press']), 'sack time (s)': pct(S['sack_t'], (10, 50, 90))},
        'drives': {'per team-game': round(len(dr) / n, 1), 'start yardline_100': pct([d['start'] for d in dr]),
                   'points per drive': round(sum(d['points'] for d in dr) / max(1, len(dr)), 2),
                   'seconds per drive': pct([d['seconds'] for d in dr], (25, 50, 75)), 'plays per drive': pct([d['plays'] for d in dr], (25, 50, 75)),
                   'terminal': share(term)},
        'clock': {'live seconds per snap': round(S['clock']['live'] / max(1, S['clock']['snaps']), 2),
                  'dead seconds per snap': round(S['clock']['dead'] / max(1, S['clock']['snaps']), 2), 'stoppages': dict(S['stops'].most_common())},
        'fourth down': {'table': {k: dict(v) for k, v in sorted(S['fourth'].items())},
                        'go': len(go), 'converted by next state': sum(x['converted'] for x in go),
                        'converted by yards': sum(x['by_yards'] for x in go), 'first_down flag set': sum(x['first_down_flag'] for x in go),
                        'with penalty': sum(1 for x in go if x.get('penalty')),
                        'coach choice matches played choice': sum(1 for x in fr if x.get('coach_choice') and
                            {'go': 'go', 'punt': 'punt', 'field goal': 'field_goal'}[x['choice']] == x['coach_choice']),
                        'go with go EP below best alternative': sum(1 for x in go if x['candidate_ep'] and
                            x['candidate_ep'].get('go', 0) < max(v for k, v in x['candidate_ep'].items() if k != 'go'))},
        'first_down flag vs next legal state (flag, state)': {f'{k[0]}/{k[1]}': v for k, v in S['fd_flag'].items()},
        'field goals by distance': {k: f'{v[1]}/{v[0]}' for k, v in sorted(S['fg'].items())},
        'EPA': {k: {'plays': len(v), 'EPA/play': round(st.mean(v), 3) if v else None, 'success rate': f'{sum(x > 0 for x in v) / max(1, len(v)):.1%}'}
                for k, v in S['epa'].items()},
        'fourth down rows (sample)': fr[:5],
    }

def nfl_reference():
    R = new(); games = C.defaultdict(set)
    rows = [r for r in pbp if r['posteam'] and not r['two_point_attempt'] and not r['qb_kneel'] and not r['qb_spike'] and not r['aborted_play']]
    for r in rows: games[r['game_id']].add(r['posteam'])
    R['games'] = len(games); R['team_games'] = sum(len(v) for v in games.values())
    for r in rows:
        y = r['yards_gained'] or 0
        if r['play_type'] == 'run' and r['rush_attempt'] and not r['qb_scramble']:
            R['rush'].append(y); R['rush_band'][rband(y)] += 1
        elif r['pass_attempt'] or r['sack'] or r['qb_scramble']:
            R['dropbacks'] += 1; R['sacks'] += bool(r['sack']); R['qb_hits'] += bool(r['qb_hit'])
            if r['complete_pass'] and r['air_yards'] is not None: R['air_c'].append(r['air_yards']); R['yac'].append(r['yards_after_catch'] or 0)
        if r['play_type'] == 'field_goal' and r['kick_distance']:
            k = fgband(r['kick_distance']); R['fg'][k][0] += 1; R['fg'][k][1] += r['field_goal_result'] == 'made'
        if r['down'] == 4 and r['play_type'] in ('run', 'pass', 'punt', 'field_goal'):
            key = f"{togo(r['ydstogo'])} | {zone(r['yardline_100'])}"
            if r['play_type'] in ('run', 'pass'):
                R['fourth'][key]['go'] += 1; R['fourth'][key]['converted'] += bool(r['fourth_down_converted'])
            else: R['fourth'][key]['punt' if r['play_type'] == 'punt' else 'field goal'] += 1
    # EPA on the same table: consecutive plays of one game.
    epa = {'run': [], 'pass': []}
    by_game = C.defaultdict(list)
    for r in rows:
        if r['down'] and r['yardline_100'] is not None: by_game[r['game_id']].append(r)
    for g in by_game.values():
        for i, r in enumerate(g):
            kind = 'run' if (r['play_type'] == 'run' and not r['qb_scramble']) else 'pass' if r['play_type'] == 'pass' else None
            if not kind: continue
            before = ep(int(r['down']), r['ydstogo'], r['yardline_100']); nx = g[i + 1] if i + 1 < len(g) else None
            if r['touchdown'] and r['td_team']: after = (7 + kickoff_ep()) if r['td_team'] == r['posteam'] else -(7 + kickoff_ep())
            elif nx and nx['posteam'] == r['posteam'] and nx['fixed_drive'] == r['fixed_drive']: after = ep(int(nx['down']), nx['ydstogo'], nx['yardline_100'])
            elif nx and nx['posteam'] != r['posteam']: after = -ep(int(nx['down']), nx['ydstogo'], nx['yardline_100'])
            else: continue
            epa[kind].append(after - before)
    R['epa'] = epa
    drives = {}
    for r in rows:
        if r['fixed_drive'] is not None: drives[(r['game_id'], r['fixed_drive'])] = r
    dvals = list(drives.values())
    out = summarize({**R, 'drives': []})
    out['drives'] = {'per team-game': round(len(dvals) / R['team_games'], 1), 'terminal': share(C.Counter(d['fixed_drive_result'] for d in dvals))}
    for k in ('extremes per team-game', 'QB release', 'clock', 'first_down flag vs next legal state (flag, state)', 'fourth down rows (sample)', 'calls'):
        out.pop(k, None)
    out['passing'].pop('target share'); out['passing'].pop('reception share'); out['passing'].pop('intended air yards')
    out['passing']['note'] = 'dropbacks = pass attempts + sacks + scrambles; QB hit is the nflverse qb_hit flag'
    return out

res = {'definitions': __doc__.strip().split('\n\n', 2)[-1], 'ep_table_cells': len(EP), 'nfl_reference': {'weeks': a.weeks, **nfl_reference()}}
for spec in a.sets:
    label, pattern = spec.split('=', 1)
    res[label] = summarize(sim_set(label, pattern)); print(label, res[label]['games'], 'games', file=sys.stderr, flush=True)
json.dump(res, open(a.out, 'w'), indent=1, default=str)
print('wrote', a.out, file=sys.stderr)
