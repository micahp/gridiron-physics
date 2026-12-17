"""V1 Complete (integrated LP copy, see lp/COMMIT) on one Gridiron engine revision, all Week 14 games, fixed seeds.

Only the engine revision changes between processes. A rejected game is recorded and the run goes on.
"""
import argparse, gzip, hashlib, json, os, shutil, sys, time, traceback
from pathlib import Path
from types import SimpleNamespace

R = Path(__file__).resolve().parent
LP = R / 'lp'
V1 = LP / 'scripts/nfl_sequence/models/v1_complete'
sys.path[:0] = [str(V1 / 'scripts/nfl_sequence'), str(V1), str(V1 / 'backend'), str(LP), str(LP / 'backend')]
import simulate_autonomous_gridiron as sim
import gridiron_bridge, e2_reference

ap = argparse.ArgumentParser()
ap.add_argument('--engine', required=True)
ap.add_argument('--games', nargs='*')
ap.add_argument('--seeds', type=int, default=10)
ap.add_argument('--seed-start', type=int, default=300001)
ap.add_argument('--out', default=str(R / 'out'))
a = ap.parse_args()

engine_root = next(p for p in (R / 'engines').iterdir() if p.name.startswith(a.engine))
gridiron_bridge.ENGINE_COMMIT = engine_root.name
I = R / 'inputs'
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
FIELD = I / 'participation-field-v4.json'
SNAPS = I / 'participation-snap-counts-2026-through-week13.json'
PB = I
DB = str(I / 'slim.db')
_load, _cache = e2_reference.load, {}
def load_once(*args, **kwargs):
    key = (args, tuple(sorted(kwargs.items())))
    if key not in _cache:
        _cache[key] = _load(*args, **kwargs)
    return _cache[key]
e2_reference.load = load_once
sim.runtime_provenance_block = lambda args, reference, execution_args, commit: {
    'engine_commit': commit, 'model_code_commit': (LP / 'COMMIT').read_text().strip(),
    'python': sys.version.split()[0]}

# bc8b58a only: it reads the absolute field x as yards to goal when the offense goes +1 (fixed later in 934b1a7).
# Send that engine the mirrored value so it places the snap where the other engines do. The model's call is not changed.
if engine_root.name.startswith('bc8b58a'):
    _request = gridiron_bridge.GridironSession.request
    def mirrored(self, op, **kwargs):
        call = kwargs.get('call')
        if op == 'play' and call and call['situation'].get('offense_direction') == 1:
            s = call['situation']
            kwargs['call'] = {**call, 'situation': {**s, 'yardline_100': 100 - s['yardline_100']}}
        return _request(self, op, **kwargs)
    gridiron_bridge.GridironSession.request = mirrored

sim.write_output = lambda path, payload: None  # the game record is written once, below
out = Path(a.out) / engine_root.name[:7]
out.mkdir(parents=True, exist_ok=True)
rows = out / 'rows.jsonl'
games = a.games or sorted(p.stem for p in (I / 'snapshots').glob('*.json'))
for game in games:
    todo = [s for s in range(a.seed_start, a.seed_start + a.seeds) if not (out / f'{game}-{s}.json.gz').exists()]
    if not todo:
        continue
    args = SimpleNamespace(
        snapshot=I / 'snapshots' / f'{game}.json', game_id=game, participation_field=FIELD,
        participation_sha256=sha(FIELD), participation_snap_counts=str(SNAPS),
        participation_snap_counts_sha256=sha(SNAPS), participation_entry_current=True,
        playbook_dir=PB / 'playbooks', playbook_manifest=PB / 'playbook-manifest.json',
        engine_root=engine_root, rating_profile=I / 'ratings' / f'{game}.json', db=DB,
        paired_randomness=False, allow_unverified_snapshot=False, exact_legal_placement=False,
        research_play_policy=False, expanded_pass_policy=False, expanded_run_policy=False,
        unified_engine_commit=None)
    try:
        snapshot, reference, excluded, execution_args = sim.prepare(args)
    except Exception as exc:
        with rows.open('a') as f:
            f.write(json.dumps({'game': game, 'seed': None, 'error': f'prepare: {type(exc).__name__}: {exc}'[:2000]}) + '\n')
        print(game, 'PREPARE FAILED', type(exc).__name__, str(exc)[:300], flush=True)
        continue
    for seed in todo:
        path = out / f'{game}-{seed}.json'
        path.unlink(missing_ok=True)
        t = time.monotonic()
        row = {'game': game, 'seed': seed, 'engine': engine_root.name, 'reference': reference.model_inputs}
        try:
            p = sim.simulate_one(args, snapshot, reference, excluded, execution_args, seed, path)
            row.update(accepted=p['accepted'], summary=p['summary'], validation_error=p['validation_error'])
            record = p['record']
            if seed == a.seed_start:  # full record for one seed per cell; every seed is reproducible
                with gzip.open(out / f'{game}-{seed}.full.json.gz', 'wt', compresslevel=4) as dst:
                    json.dump(p, dst, separators=(',', ':'))
            record.pop('pregame_snapshot', None)
            for play in [x for d in record['drives'] for x in d['plays']]:
                play.pop('autonomous_execution', None)
                play.pop('participants', None)
            with gzip.open(str(path) + '.gz', 'wt', compresslevel=6) as dst:
                json.dump(p, dst, separators=(',', ':'))
        except Exception as exc:
            row.update(accepted=False, error=f'{type(exc).__name__}: {exc}'[:2000], trace=traceback.format_exc()[-1500:])
        row['seconds'] = round(time.monotonic() - t, 1)
        with rows.open('a') as f:
            f.write(json.dumps(row, sort_keys=True, default=str) + '\n')
        s = row.get('summary') or {}
        print(game, seed, 'ok' if row['accepted'] else 'NOT-ACCEPTED', s.get('away_points'), s.get('home_points'),
              row['seconds'], row.get('error', '')[:200], flush=True)
print('DONE', engine_root.name[:7], flush=True)
