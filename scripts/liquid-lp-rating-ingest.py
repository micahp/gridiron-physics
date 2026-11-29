#!/usr/bin/env python3
"""Extract actual named-player calls through the pinned LP preflight and bridge.

Read-only diagnostic, no full game or repin. Use existing frozen input paths
from the server's accepted preflight. Every attempted call is retained.
"""
import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--lp-root', type=Path, required=True)
    p.add_argument('--snapshot', type=Path, required=True)
    p.add_argument('--participation-field', type=Path, required=True)
    p.add_argument('--participation-sha256', required=True)
    p.add_argument('--participation-snap-counts', type=Path)
    p.add_argument('--participation-snap-counts-sha256')
    p.add_argument('--participation-entry-current', action=argparse.BooleanOptionalAction, default=True)
    p.add_argument('--playbook-dir', type=Path, required=True)
    p.add_argument('--playbook-manifest', type=Path, required=True)
    p.add_argument('--engine-root', type=Path, required=True, help='existing LP-approved engine, NOT the new research checkout')
    p.add_argument('--rating-profile', type=Path, required=True)
    p.add_argument('--seed', type=int, default=300001)
    p.add_argument('--seeds', type=int, default=1)
    p.add_argument('--allow-unverified-snapshot', action='store_true')
    p.add_argument('--exact-legal-placement', action='store_true')
    p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    if not 1 <= a.seeds <= 8:
        p.error('seeds must be 1..8')
    if bool(a.participation_snap_counts) != bool(a.participation_snap_counts_sha256):
        p.error('snap count path and hash required together')
    if a.participation_entry_current and not a.participation_snap_counts:
        p.error('existing HE snap count inputs required, or explicitly use the original control mode')
    root = a.lp_root.resolve()
    sys.path[:0] = [str(root/'scripts/nfl_sequence'), str(root), str(root/'backend')]
    import autonomous_game as ag
    import gridiron_bridge as bridge
    import pregame_snapshot
    a.output.mkdir(parents=True, exist_ok=False)
    def save(name, payload):
        (a.output/name).write_text(json.dumps(payload, indent=2, sort_keys=True, allow_nan=False)+'\n')
    def digest(path):
        return hashlib.sha256(Path(path).read_bytes()).hexdigest()
    head = subprocess.check_output(['git','rev-parse','HEAD'], cwd=root, text=True).strip()
    snapshot = pregame_snapshot.load_frozen_snapshot(str(a.snapshot))
    ratings, provenance = bridge._ratings(a.rating_profile)
    manifest = {'lp_head': head, 'game_id': snapshot['schedule']['game_id'],
                'snapshot_hash': digest(a.snapshot), 'rating_file_hash': digest(a.rating_profile),
                'rating_provenance': provenance, 'seed': a.seed, 'seeds': a.seeds,
                'exact_legal_placement': a.exact_legal_placement, 'full_game': False}
    save('manifest.json', manifest)
    summary = {'preflight': None, 'attempts': 0, 'failures': [], 'rating_population': {},
               'role_population': {}, 'ingestion_differences': []}
    for row in ratings.values():
        for key in row.get('ratings', {}):
            summary['rating_population'][key] = summary['rating_population'].get(key, 0)+1
    source = None
    try:
        source = ag.AutonomousGameExecution(
            seed=a.seed, snapshot_path=str(a.snapshot),
            participation_path=str(a.participation_field), participation_sha256=a.participation_sha256,
            playbook_dir=str(a.playbook_dir), playbook_manifest=str(a.playbook_manifest),
            engine_root=str(a.engine_root), ratings_path=str(a.rating_profile),
            participation_snap_counts=(str(a.participation_snap_counts), a.participation_snap_counts_sha256)
                if a.participation_snap_counts else None,
            participation_entry_current=a.participation_entry_current,
            allow_unverified_snapshot=a.allow_unverified_snapshot,
            exact_legal_placement=a.exact_legal_placement)
        summary['preflight'] = source.preflight_report
        def record(name, call, evidence, special=False):
            row = {'name': name, 'call': call, 'provenance': evidence,
                   'source_profiles': {}, 'rating_differences': [], 'pinned_execution': None}
            slots = ({**{'O.'+k:v for k,v in call['offense']['lineup'].items()},
                      **{'D.'+k:v for k,v in call['defense']['lineup'].items()}} if not special else
                     {**{'K.'+k:v for k,v in call['lineups']['kicking'].items() if isinstance(v,str)},
                      **{'K.coverage.'+str(i):v for i,v in enumerate(call['lineups']['kicking']['coverage'])},
                      'R.returner':call['lineups']['receiving']['returner'],
                      **{'R.blocker.'+str(i):v for i,v in enumerate(call['lineups']['receiving']['blockers'])}})
            if len(slots)!=22 or len(set(slots.values()))!=22:
                row['rating_differences'].append({'problem':'lineup_not_22_unique'})
            for role,pid in slots.items():
                raw=ratings.get(pid, {})
                before=raw.get('ratings', {})
                after=call['player_profiles'][pid]['ratings']
                expected=({k:v for k,v in before.items() if k in ag.SPECIAL_TEAMS_RATING_KEYS} if special else
                          bridge._scrimmage_ratings(before, family=call['offense']['call']['family'],
                              player_id=pid, quarterback_id=call['offense']['lineup']['QB']))
                row['source_profiles'][pid]={'role':role,'ratings':before,'physics':raw.get('physics',{}),
                                             'transmitted':after,'dropped':sorted(set(before)-set(after))}
                if after!=expected:
                    row['rating_differences'].append({'player':pid,'problem':'bridge_filter_mismatch'})
                counts=summary['role_population'].setdefault(role,{})
                for key in set(before)|set(after):
                    c=counts.setdefault(key,{'source':0,'transmitted':0})
                    c['source']+=int(key in before);c['transmitted']+=int(key in after)
            try:
                result,timing=(source.session.special_teams(call) if special else source.session.play(call))
                row['pinned_execution']={'status':result['status'],'result':result.get('result'),'timing':timing}
            except Exception as exc:
                row['pinned_execution']={'status':'failed','error':str(exc)}
                summary['failures'].append({'name':name,'stage':'pinned_execution','error':str(exc)})
            summary['attempts']+=1
            summary['ingestion_differences']+= [{'name':name,**d} for d in row['rating_differences']]
            with (a.output/'calls.jsonl').open('a') as handle:
                handle.write(json.dumps(row,sort_keys=True,allow_nan=False)+'\n')
        for seed in range(a.seed,a.seed+a.seeds):
            for side,team in source.team_by_side.items():
                other='B' if side=='A' else 'A';opponent=source.team_by_side[other]
                state={'offense':side,'defense':other,'quarter':1,'clock':900,'down':1,'togo':10,'yl':75,
                       'offense_direction':1 if side=='A' else -1,'exact_legal_placement':a.exact_legal_placement}
                for family in ('run','pass'):
                    name=f'{seed}:{team}:{family}'
                    try:
                        prepared=source.participation.prepare(team,state,seed,group='11')
                        call,provenance=bridge.build_call(source.snapshot_path,source.field,source.participation_sha256,
                            source.profile_paths,source.playbook_manifest,seed=seed,family=family,state=state,
                            ratings_path=source._rating_profile_path(),prepared_participation=prepared,
                            resolved_rosters=source._actor_resolved_rosters)
                        record(name,call,provenance)
                    except Exception as exc:
                        summary['failures'].append({'name':name,'stage':'build_call','error':str(exc)})
                for kind,spot in (('kickoff',65),('punt',60),('field_goal',25)):
                    name=f'{seed}:{team}:{kind}'
                    try:
                        call,_,provenance=source._special_teams_call(kind,team,opponent,spot,seed-a.seed)
                        ag.validate_special_teams_profiles(call)
                        record(name,call,provenance,True)
                    except Exception as exc:
                        summary['failures'].append({'name':name,'stage':'special_call','error':str(exc)})
    except Exception as exc:
        summary['failures'].append({'stage':'preflight','error':str(exc)})
    finally:
        if source is not None:
            source.close()
        summary['expected_attempts']=10*a.seeds
        save('summary.json',summary)
    print(json.dumps({'attempts':summary['attempts'],'failures':len(summary['failures']),
                      'ingestion_differences':len(summary['ingestion_differences'])}))
    return int(bool(summary['failures'] or summary['ingestion_differences'] or summary['attempts']!=summary['expected_attempts']))


if __name__=='__main__':
    raise SystemExit(main())
