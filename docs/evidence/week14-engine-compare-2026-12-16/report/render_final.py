import json
S = json.load(open('summary.json'))
P = json.load(open('physics.json'))
E = S['engines']
G = [('9eb885f', '9eb885f + bc8b58a'), ('79af483', '79af483 + 523823a'), ('447572e', '447572e'), ('c7c2005', '469ff1d + c7c2005'), ('2e8b5a5', '2e8b5a5')]
def table(head, rows):
    return '\n'.join(['| ' + ' | '.join(head) + ' |', '|' + '---|' * len(head)] + ['| ' + ' | '.join(map(str, r)) + ' |' for r in rows]) + '\n'
f = lambda v, n=1: 'n/a' if v is None else f'{v:.{n}f}'
frac = lambda v: f'{v[0]} of {v[1]}'
C = lambda e: E[e]['common']
m = C('c7c2005')['predict']; pm = S['prior_model']; act = S['actual_common']
done = sum(S['counts'].values())
head = ['Measure'] + [g[1] for g in G]

pred = []
for name, key, n in (('Winners right', 'win_ok', None), ('Win Brier (lower is better)', 'brier', 3), ('Margin error, points', 'margin_err', 1),
                     ('Total error, points', 'total_err', 1), ('Spread side right', 'cover_ok', None), ('Over/under side right', 'over_ok', None)):
    pred.append([name] + [frac(C(e)['predict'][key]) if n is None else f(C(e)['predict'][key], n) for e, _ in G])
pred.append(['Player prop side right'] + [f'{C(e)["props"]["side_hit"]:.1%}' for e, _ in G])
pred.append(['Player prop Brier'] + [f(C(e)['props']['brier'], 3) for e, _ in G])

prod = []
for name, key in (('Points', 'points'), ('Pass attempts', 'pass_att'), ('Completions', 'pass_comp'), ('Passing yards', 'pass_yds'), ('Interceptions thrown', 'pass_int'),
                  ('Rush attempts', 'rush_att'), ('Rushing yards', 'rush_yds'), ('Offensive touchdowns', 'offensive_touchdowns'), ('Field goal tries', 'fg_att'), ('Field goals made', 'fg_made'),
                  ('Plays', 'plays'), ('Drives', 'drives'), ('Punts', 'punts'), ('Turnovers on downs', 'turnovers_on_downs'), ('Fumbles', 'fumbles'),
                  ('Kickoff returns', 'kickoff_returns'), ('Punt returns', 'punt_returns'), ('Block engagements', 'block_engagements'), ('Block sheds', 'block_sheds'),
                  ('Broken tackles', 'broken_tackles'), ('Tackles', 'def_tackles'), ('Pass deflections', 'def_pass_deflections')):
    prod.append([name, f(act[key]) if key in act else 'n/a'] + [f(C(e)['production'][key]) for e, _ in G])
prod.append(['Sacks', f(act['sacks'])] + ['0.0'] * len(G))

beh = []
for name, key in (('Seeds that passed the score check', 'accepted'), ('Pass share of run and pass', 'pass_share'), ('Goes for it on 4th down', 'go_on_4th'),
                  ('4th downs per game', 'fourth_downs'), ('Drives per game', 'drives'), ('Penalty flags per game', 'penalty_flags'), ('Total points per game', 'points_total')):
    row = [name]
    for e, _ in G:
        v = C(e)['behaviour'][key]
        row.append(f'{v} of {C(e)["behaviour"]["games"]}' if key == 'accepted' else f'{v:.0%}' if key in ('pass_share', 'go_on_4th') else f(v))
    beh.append(row)

A = E['c7c2005']['all']
ap = A['predict']
cur = [['Winners right', frac(ap['win_ok']), frac(ap['mkt_ok'])], ['Win Brier', f(ap['brier'], 3), f(ap['brier_mkt'], 3)],
       ['Margin error', f(ap['margin_err']), f(ap['mkt_margin_err'])], ['Total error', f(ap['total_err']), f(ap['mkt_total_err'])],
       ['Spread side right', frac(ap['cover_ok']), 'n/a'], ['Over/under side right', frac(ap['over_ok']), 'n/a'],
       ['Prop side right', f'{A["props"]["side_hit"]:.1%}', 'n/a'], ['Prop Brier', f(A['props']['brier'], 3), f(A['props']['brier_mkt'], 3)]]
games = [[r['game'][8:].replace('_', ' at '), r['seeds'], f'{r["sim_away"]:.0f} to {r["sim_home"]:.0f}', f'{r["p_home"]:.0%}'] for r in ap['rows']]
sch = {}
mk = [[k.replace('_', ' '), v['n'], f'{v["hit"]:.0%}', f(v['brier'], 3), f(v['brier_mkt'], 3)] for k, v in sorted(A['props']['markets'].items(), key=lambda x: -x[1]['n'])
      if k not in ('completions', 'passing_attempts')]

sch = json.load(open('sched.json'))
games = [[r['game'][8:].replace('_', ' at '), f'{sch[r["game"]][0]} to {sch[r["game"]][1]}', f'{r["sim_away"]:.0f} to {r["sim_home"]:.0f}', f'{r["p_home"]:.0%}'] for r in ap['rows']]
cm = lambda e, k: C(e)['predict'][k]
text = f'''# Week 14 engine comparison, final report (2026-12-17)

## Result first

- The run is done: 1,200 of 1,200 games, 8 engines x 15 games x 10 seeds, no errors.
- No engine predicts Week 14 well. Every engine is worse than the betting market on win Brier, margin error and total error. Two engine groups match the market on winners picked (10 of 15).
- The newest engines pass the ball like the NFL ({f(C('c7c2005')['production']['pass_comp'])} completions of {f(C('c7c2005')['production']['pass_att'])} tries, real {f(act['pass_comp'])} of {f(act['pass_att'])}). The older engines complete only about 30%.
- All engines except 2e8b5a5 run the ball far too well ({f(C('c7c2005')['production']['rush_yds'], 0)} yards per team on current main, real {f(act['rush_yds'], 0)}). Teams score {f(C('c7c2005')['production']['points'], 0)} points on current main, real {f(act['points'], 0)}.
- 2e8b5a5 has the best margin and total errors only because it scores {f(C('2e8b5a5')['production']['points'], 0)} points per team. It gains almost no yards. Do not use it.
- Current main (c7c2005) has the worst win Brier ({f(cm('c7c2005', 'brier'), 3)}). A coin flip is 0.250.
- There are no sacks in any engine.
- Eight engines give only five different results.

## What is in this report

- 15 games, 10 seeds each, for each of 8 engines. Same seeds (300001 to 300010), same inputs, same model.
- Only the engine changed.
- "Real" means the Week 14 final scores and box scores.
- 2 caveats. Fifteen games is still a small sample for win accuracy. The old model run of 12-13 has no PIT at JAX.

## Engines that are twins

| Twins | Same plays |
|---|---|
| 469ff1d and c7c2005 | {S['pairs_identical']['469ff1d=c7c2005'][0]} of {S['pairs_identical']['469ff1d=c7c2005'][1]} seeds |
| 79af483 and 523823a | {S['pairs_identical']['79af483=523823a'][0]} of {S['pairs_identical']['79af483=523823a'][1]} seeds |
| 9eb885f and bc8b58a | {S['pairs_identical']['9eb885f=bc8b58a'][0]} of {S['pairs_identical']['9eb885f=bc8b58a'][1]} seeds |

"Same plays" means the same play types, yards, downs and field positions. All other engine pairs matched in 0 seeds. They differ from the first play.

bc8b58a ran with a runner fix for its field position bug. Without the fix it cannot finish a game.

## 1. Prediction

{table(head, pred)}
References:

{table(['Reference', 'Winners right', 'Win Brier', 'Margin error', 'Total error'], [['Betting market (15 games)', frac(m['mkt_ok']), f(m['brier_mkt'], 3), f(m['mkt_margin_err']), f(m['mkt_total_err'])], ['Model run of 12-13 (14 games)', frac(pm['win_ok']), f(pm['brier'], 3), f(pm['margin_err']), f(pm['total_err'])]])}
Market player prop Brier: {f(C('c7c2005')['props']['brier_mkt'], 3)}. A coin flip is 0.250.

The over/under record is not a skill for the engines that score too high. They always pick over.

## 2. Football production (per team per game)

{table(['Measure', 'Real Week 14'] + [g[1] for g in G], prod)}
## 3. Engine behavior

{table(head, beh)}
The score check only rejects scores that are too high. So 2e8b5a5 passes it, but it is not good football.

Capabilities, from the first seed of each game:

- Field goals work only in 469ff1d and c7c2005 ({C('c7c2005')['production']['fg_made'] / C('c7c2005')['production']['fg_att']:.0%} made, real {act['fg_made'] / act['fg_att']:.0%}). All other engines make {max(C(e)['production']['fg_made'] / C(e)['production']['fg_att'] for e, _ in G if e != 'c7c2005'):.0%} or less.
- Penalties show only in 2e8b5a5 (it has pass interference). The box score still does not count them.
- 2e8b5a5 does not have: assisted tackles, fair catch signal, kick contact, pass body tip.
- The engines before 447572e do not have the snap release event.
- The engine's own physics warning list is empty on all {sum(v['plays'] for v in P.values()):,} plays checked. This is not a separate physics test.

## Why there are no sacks

- I replayed 3 games on c7c2005: 288 pass plays.
- The ball left the quarterback 1.03 seconds after the snap (middle value). The slowest was 1.05 seconds.
- In the NFL the normal time is about 2.5 to 3 seconds.
- A blocker was beaten before the throw on 141 of those plays. The rusher did not get there in time.
- The quarterback never reported pressure.
- Cause: `engine/autonomous/passing.js:1163`. The quarterback waits 0.75 seconds after he gets the snap, then reads and throws. The code comment says this is a game timing, not an NFL timing.

## Current engine (c7c2005) by game

{table(['Game', 'Real score', 'Engine average', 'Engine home win'], games)}
Player props by market (c7c2005):

{table(['Market', 'Graded', 'Side right', 'Brier', 'Market Brier'], mk)}
## How to read this

- Brier: 0 is perfect. 0.25 is the same as a coin flip.
- Props use the same lines as the 12-13 grade, with one row for each book.
- PIT at JAX has no prop lines in that file.
- Files are in `/root/runs/week-14/engine-compare-20261216/report/`.
'''
open('week14-engine-compare-final.md', 'w').write(text)
