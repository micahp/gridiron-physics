import json,glob,shutil,sys,hashlib,subprocess
from pathlib import Path
R=Path('/root/runs/week-14/engine-compare-20261216'); I=R/'inputs'
sys.path[:0]=['/root/legendarypicks/scripts/nfl_sequence','/root/legendarypicks','/root/legendarypicks/backend']
import snap_update
# snap counts, weeks 1-13 only
data=snap_update.load_published(I/'raw',2026,I/'raw/players.csv')
for k in ('team_snaps','player_snaps','active'): data[k]=[r for r in data[k] if r[1]<=13]
(I/'participation-snap-counts-2026-through-week13.json').write_text(json.dumps(data,separators=(',',':')))
old=json.load(open('/root/runs/week-13/research-noon-2026-12-06/inputs/participation-snap-counts-2026-through-week12.json'))
for k in ('team_snaps','player_snaps','active'):
    a=[r for r in data[k] if r[1]<=12]; b=old[k]
    have={json.dumps(y) for y in b}; same=sum(json.dumps(x) in have for x in a)
    print('check week<=12',k,'new',len(a),'old',len(b),'same',same)
# latest pregame snapshot per game
best={}
for f in glob.glob('/root/runs/week-14/snapshots/**/2026_14_*.json',recursive=True):
    if 'streak' in f: continue
    j=json.load(open(f)); s=j.get('pregame_snapshot',j)
    sch=s.get('schedule') or {}
    if s.get('schema')!='lp-nfl-pregame-snapshot-1' or not sch.get('game_id'): continue
    if s['as_of']>=sch['scheduled_kickoff_utc']: continue
    ev=s.get('evaluation') or {}
    key=(ev.get('verified') is True, s['as_of'])
    g=sch['game_id']
    if g not in best or key>best[g][0]: best[g]=(key,f,ev.get('class'))
(I/'snapshots').mkdir(exist_ok=True)
man={}
for g,(key,f,cls) in sorted(best.items()):
    shutil.copy(f,I/'snapshots'/f'{g}.json')
    man[g]={'source':f,'as_of':key[1],'verified':key[0],'class':cls,'sha256':hashlib.sha256(Path(f).read_bytes()).hexdigest()}
    print(g,key[1],'verified' if key[0] else 'UNVERIFIED',cls,f.split('snapshots/')[1])
(I/'snapshots-manifest.json').write_text(json.dumps(man,indent=1))
tool='/root/runs/week-13/ratings-recovery-183fb87f/tool/ratings_from_frozen_roster.py'
bad=[]
for g in man:
    out=I/'ratings'/f'{g}.json'
    if out.exists(): continue
    p=subprocess.run(['/root/envs/lp-py312/bin/python',tool,'--snapshot',str(I/'snapshots'/f'{g}.json'),'--raw-dir',str(I/'raw'),'--output',str(out)],capture_output=True,text=True,timeout=1200)
    if p.returncode: bad.append(g); print('RATINGS FAIL',g,(p.stderr.strip().splitlines() or ['?'])[-1][:300])
    else: print(g,p.stdout.strip().splitlines()[-1][-110:])
print('games',len(man),'ratings failed',bad)
