"""Grade the finished seeds of the engine comparison. Reads saved games only; writes one JSON summary."""
import collections, csv, glob, gzip, hashlib, json, os, sqlite3, statistics as st, sys
from pathlib import Path

R = Path('/root/runs/week-14/engine-compare-20261216')
W = Path(sys.argv[1])  # holds week14-seed-grades.json and stats_player_week_2026.csv
ENGINES = ['9eb885f', 'bc8b58a', '79af483', '523823a', '447572e', '469ff1d', 'c7c2005', '2e8b5a5']
PASS = ('pass_complete', 'pass_incomplete', 'interception')

db = sqlite3.connect(f'file:{R}/inputs/slim.db?mode=ro', uri=True)
sched = {r[0]: dict(zip(('away_score', 'home_score', 'away_ml', 'home_ml', 'spread', 'total'), r[1:])) for r in db.execute(
    'select game_id,away_score,home_score,away_moneyline,home_moneyline,spread_line,total_line from nfl_schedule where season=2026 and week=14')}
old = json.load(open(W / 'week14-seed-grades.json'))
implied = lambda ml: -ml / (-ml + 100) if ml < 0 else 100 / (ml + 100)

MARKET = {'passing_yards': [('passing', 'yds')], 'rushing_yards': [('rushing', 'yds')], 'receiving_yards': [('receiving', 'yds')],
          'receptions': [('receiving', 'rec')], 'rush_attempts': [('rushing', 'att')], 'total_rush_attempts': [('rushing', 'att')],
          'pass_attempts': [('passing', 'att')], 'total_passing_attempts': [('passing', 'att')],
          'pass_completions': [('passing', 'comp')], 'total_completions': [('passing', 'comp')],
          'passing_touchdowns': [('passing', 'td')], 'total_passing_touchdowns': [('passing', 'td')],
          'interceptions_thrown': [('passing', 'int')], 'total_interceptions_thrown': [('passing', 'int')],
          'rushing_receiving_yards': [('rushing', 'yds'), ('receiving', 'yds')],
          'passing_rushing_yards': [('passing', 'yds'), ('rushing', 'yds')]}

def load(path):
    p = json.load(gzip.open(path, 'rt'))
    r = p['record']
    plays = [x for d in r['drives'] for x in d['plays']]
    players = {x['player_id']: x for x in r['stats']['player']}
    stat = {pid: {(g, k): v for g in ('passing', 'rushing', 'receiving') for k, v in (x.get(g) or {}).items()} for pid, x in players.items()}
    team = r['stats']['team']
    block = collections.Counter()
    for x in players.values():
        for k, v in (x.get('diagnostics') or {}).items():
            if isinstance(v, (int, float)):
                block[k] += v
        for k, v in (x.get('defense') or {}).items():
            if isinstance(v, (int, float)):
                block['def_' + k] += v
    events = collections.Counter(x.get('event_type') for x in plays)
    fourth = [x for x in plays if (x.get('state_before') or {}).get('down') == 4]
    sig = [(x.get('event_type'), (x.get('outcome') or {}).get('yards_gained'),
            (x.get('state_before') or {}).get('down'), (x.get('state_before') or {}).get('yardline_100')) for x in plays]
    return {'home': p['summary']['home_points'], 'away': p['summary']['away_points'], 'accepted': p['accepted'],
            'stat': stat, 'team': team, 'block': block, 'events': events, 'sig': sig,
            'drives': p['summary']['drives'],
            'fourth': len(fourth), 'go': sum(x.get('event_type') in PASS + ('run',) for x in fourth),
            'penalty': sum(bool((x.get('outcome') or {}).get('penalty')) for x in plays)}

cells = {}
for e in ENGINES:
    for f in sorted(glob.glob(f'{R}/out/{e}/*.json.gz')):
        if f.endswith('.full.json.gz'):
            continue
        game, seed = os.path.basename(f)[:-8].rsplit('-', 1)
        try:
            cells[e, game, int(seed)] = load(f)
        except Exception as exc:  # a file being written right now
            print('skip', f, type(exc).__name__, file=sys.stderr)
have = {e: {(g, s) for (x, g, s) in cells if x == e} for e in ENGINES}
common = sorted(set.intersection(*have.values()))

def mean(v):
    v = list(v)
    return round(st.mean(v), 3) if v else None

def predict(game_sims):
    """game_sims: {game: [(home, away)]}. Same definitions as the 12-13 grade file."""
    rows = []
    for g, sims in game_sims.items():
        s = sched[g]
        if s['home_score'] is None:
            continue
        margin, total = s['home_score'] - s['away_score'], s['home_score'] + s['away_score']
        p = sum(h > a for h, a in sims) / len(sims)
        sm, stt = st.mean(h - a for h, a in sims), st.mean(h + a for h, a in sims)
        pm = implied(s['home_ml']) / (implied(s['home_ml']) + implied(s['away_ml']))
        cover = sum(h - a > s['spread'] for h, a in sims) / len(sims)
        over = sum(h + a > s['total'] for h, a in sims) / len(sims)
        rows.append({'game': g, 'seeds': len(sims), 'p_home': p, 'sim_home': st.mean(h for h, a in sims), 'sim_away': st.mean(a for h, a in sims),
                     'win_ok': None if p == .5 or margin == 0 else int((p > .5) == (margin > 0)),
                     'mkt_ok': None if margin == 0 else int((pm > .5) == (margin > 0)),
                     'brier': (p - (margin > 0)) ** 2, 'brier_mkt': (pm - (margin > 0)) ** 2,
                     'margin_err': abs(sm - margin), 'total_err': abs(stt - total),
                     'mkt_margin_err': abs(s['spread'] - margin), 'mkt_total_err': abs(s['total'] - total),
                     'cover_ok': None if margin == s['spread'] or cover == .5 else int((cover > .5) == (margin > s['spread'])),
                     'over_ok': None if total == s['total'] or over == .5 else int((over > .5) == (total > s['total']))})
    k = lambda n: [r[n] for r in rows if r[n] is not None]
    out = {n: mean(k(n)) for n in ('brier', 'brier_mkt', 'margin_err', 'total_err', 'mkt_margin_err', 'mkt_total_err')}
    for n in ('win_ok', 'mkt_ok', 'cover_ok', 'over_ok'):
        out[n] = [sum(k(n)), len(k(n))]
    out['games'] = len(rows)
    out['rows'] = rows
    return out

def props(e, keys):
    by_game = collections.defaultdict(list)
    for g, s in keys:
        by_game[g].append(cells[e, g, s])
    n = hit = picked = 0
    b = bm = 0.0
    mk = collections.defaultdict(lambda: [0, 0, 0, 0.0, 0.0])
    for x in old['props']:
        sims = by_game.get(x['game_id'])
        if not sims:
            continue
        cols = MARKET[x['market']]
        vals = [sum(c['stat'].get(x['gsis_id'], {}).get(col, 0) or 0 for col in cols) for c in sims]
        p = sum(v > x['line'] for v in vals) / len(vals)
        side = 'over' if p > x['p_market'] else 'under' if p < x['p_market'] else None
        err, errm = (p - x['over']) ** 2, (x['p_market'] - x['over']) ** 2
        n += 1; b += err; bm += errm
        m = mk[x['market'].replace('total_', '')]
        m[0] += 1; m[3] += err; m[4] += errm
        if side:
            ok = int((side == 'over') == bool(x['over']))
            picked += 1; hit += ok; m[1] += 1; m[2] += ok
    return {'graded': n, 'brier': round(b / n, 4) if n else None, 'brier_mkt': round(bm / n, 4) if n else None,
            'sides': picked, 'side_hit': round(hit / picked, 4) if picked else None,
            'markets': {k: {'n': v[0], 'hit': round(v[2] / v[1], 3) if v[1] else None, 'brier': round(v[3] / v[0], 3), 'brier_mkt': round(v[4] / v[0], 3)} for k, v in mk.items()}}

TEAM = ['points', 'plays', 'drives', 'pass_att', 'pass_comp', 'pass_yds', 'rush_att', 'rush_yds', 'offensive_touchdowns', 'fg_att', 'fg_made', 'punts', 'turnovers_on_downs', 'fumbles', 'kickoffs', 'kickoff_returns', 'punt_returns']

def production(e, keys):
    cs = [cells[e, g, s] for g, s in keys]
    sides = [c['team'][k] for c in cs for k in c['team']]
    out = {f: mean(t.get(f, 0) for t in sides) for f in TEAM}
    out['pass_int'] = mean(sum(v.get(('passing', 'int'), 0) for v in c['stat'].values()) / 2 for c in cs)
    for n in ('block_engagements', 'block_sheds', 'broken_tackles', 'def_tackles', 'def_pass_deflections', 'def_interceptions'):
        out[n] = mean(c['block'][n] / 2 for c in cs)
    return out

def behaviour(e, keys):
    cs = [cells[e, g, s] for g, s in keys]
    ev = sum((c['events'] for c in cs), collections.Counter())
    passes, runs = sum(ev[k] for k in PASS), ev['run']
    same = diff_at = None
    firsts, same = [], 0
    for g, s in keys:
        a, b = cells[e, g, s]['sig'], cells['c7c2005', g, s]['sig']
        if a == b:
            same += 1
        else:
            firsts.append(next((i + 1 for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)) + 1))
    return {'games': len(cs), 'accepted': sum(c['accepted'] for c in cs), 'pass_share': round(passes / (passes + runs), 3),
            'go_on_4th': round(sum(c['go'] for c in cs) / max(1, sum(c['fourth'] for c in cs)), 3),
            'fourth_downs': mean(c['fourth'] for c in cs), 'drives': mean(c['drives'] for c in cs),
            'penalty_flags': mean(c['penalty'] for c in cs), 'points_total': mean(c['home'] + c['away'] for c in cs),
            'same_as_c7': same, 'median_first_diff_play': st.median(firsts) if firsts else None}

def sims_for(e, keys):
    d = collections.defaultdict(list)
    for g, s in keys:
        d[g].append((cells[e, g, s]['home'], cells[e, g, s]['away']))
    return d

# Exact duplicates across engines, over the cells both have.
pairs = {}
for i, a in enumerate(ENGINES):
    for b in ENGINES[i + 1:]:
        k = have[a] & have[b]
        pairs[f'{a}={b}'] = [sum(cells[a, g, s]['sig'] == cells[b, g, s]['sig'] for g, s in k), len(k)]

# Actual Week 14 team production, per team per game.
act = collections.defaultdict(collections.Counter)
cols = {'pass_att': 'attempts', 'pass_comp': 'completions', 'pass_yds': 'passing_yards', 'pass_int': 'passing_interceptions', 'rush_att': 'carries',
        'rush_yds': 'rushing_yards', 'sacks': 'sacks_suffered', 'fg_att': 'fg_att', 'fg_made': 'fg_made', 'pass_td': 'passing_tds', 'rush_td': 'rushing_tds'}
for r in csv.DictReader(open(W / 'stats_player_week_2026.csv')):
    if r['week'] == '14' and r.get('season_type', 'REG') == 'REG':
        for k, c in cols.items():
            act[r['game_id'], r['team']][k] += float(r.get(c) or 0)
def actual(games):
    teams = [v for (g, t), v in act.items() if g in games]
    out = {k: mean(v[k] for v in teams) for k in cols}
    out['points'] = mean(x for g in games for x in (sched[g]['home_score'], sched[g]['away_score']))
    out['offensive_touchdowns'] = mean(v['pass_td'] + v['rush_td'] for v in teams)
    out['teams'] = len(teams)
    return out

common_games = sorted({g for g, s in common})
# 12-13 model run, same games (sim means and probabilities as stored in its grade file)
ref = [x for x in old['games'] if x['game_id'] in common_games]
best = {}
for x in ref:
    best[x['game_id']] = x  # later run wins when a game was run twice
prior = {'games': len(best), 'brier': mean(x['brier_home_win_sim'] if 'brier_home_win_sim' in x else (x['sim_p']['home_win'] - x['result']['home_won']) ** 2 for x in best.values()),
         'margin_err': mean(x['margin_abs_error'] for x in best.values()), 'total_err': mean(x['total_abs_error'] for x in best.values()),
         'win_ok': [sum((x['sim_p']['home_win'] > .5) == bool(x['result']['home_won']) for x in best.values() if x['sim_p']['home_win'] != .5),
                    sum(x['sim_p']['home_win'] != .5 for x in best.values())],
         'runs': sorted({x['run'] for x in best.values()})}

out = {'counts': {e: len(have[e]) for e in ENGINES}, 'common_cells': len(common),
       'common_games': {g: sum(1 for x, s in common if x == g) for g in common_games}, 'pairs_identical': pairs,
       'actual_common': actual(common_games), 'actual_all': actual(sorted(sched)), 'prior_model': prior, 'engines': {}}
for e in ENGINES:
    allk = sorted(have[e])
    out['engines'][e] = {'common': {'predict': predict(sims_for(e, common)), 'props': props(e, common), 'production': production(e, common), 'behaviour': behaviour(e, common)},
                         'all': {'predict': predict(sims_for(e, allk)), 'props': props(e, allk), 'production': production(e, allk)}}
json.dump(out, open(W / 'summary.json', 'w'), indent=1)
print('done', out['counts'], 'common', out['common_games'])
