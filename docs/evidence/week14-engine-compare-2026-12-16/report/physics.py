"""Engine events and physical warnings on the full records (first seed of each game, same games for every engine)."""
import collections, gzip, json
R = '/root/runs/week-14/engine-compare-20261216'
ENGINES = ['9eb885f', 'bc8b58a', '79af483', '523823a', '447572e', '469ff1d', 'c7c2005', '2e8b5a5']
import glob, os
GAMES = sorted({os.path.basename(f).split('-')[0] for f in glob.glob(R + '/out/c7c2005/*-300001.full.json.gz')})
out = {}
for e in ENGINES:
    ev, warn, plays, bad, sample = collections.Counter(), collections.Counter(), 0, 0, None
    for g in GAMES:
        r = json.load(gzip.open(f'{R}/out/{e}/{g}-300001.full.json.gz', 'rt'))['record']
        for x in [x for d in r['drives'] for x in d['plays']]:
            res = (x.get('autonomous_execution') or {}).get('result')
            if not res:
                continue
            plays += 1
            ev.update((res.get('event_summary') or {}).get('types') or {})
            w = (res.get('diagnostics') or {}).get('physical_warnings') or []
            bad += bool(w)
            for i in w:
                k = i if isinstance(i, str) else i.get('type') or i.get('code') or json.dumps(sorted(i))
                warn[str(k)] += 1
                sample = sample or i
    out[e] = {'plays': plays, 'plays_with_warning': bad, 'warnings': dict(warn), 'sample': sample, 'events': dict(ev)}
json.dump(out, open(R + '/report/physics.json', 'w'), indent=1)
for e, v in out.items():
    print(e, v['plays'], v['plays_with_warning'], json.dumps(v['warnings'])[:300])
print('sample', json.dumps(next((v['sample'] for v in out.values() if v['sample']), None))[:400])
base = set(out['c7c2005']['events'])
for e, v in out.items():
    print(e, 'missing', sorted(base - set(v['events'])), 'extra', sorted(set(v['events']) - base))
