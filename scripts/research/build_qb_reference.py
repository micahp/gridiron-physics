#!/usr/bin/env python3
"""Evaluation-only BDB 2025 metadata reference, 2022 development weeks 1–5.

No player tracks or outcomes are controller inputs. Route-pair co-occurrence
is a broad proxy, NOT a called slant-flat concept or same-side alignment.
Use frozen tracking joins separately to resolve those limitations.
"""
from __future__ import annotations
import argparse
import csv
import json
import math
import random
import statistics
from collections import Counter, defaultdict
from pathlib import Path
from build_bdb2025_presnap_features import sha256_file, parse_key, WEEKS

THROWS = ("C", "I", "IN")
OUTCOMES = set(THROWS) | {"S", "R"}
MISSING = {"", "NA", "NaN", "nan", "NULL", "None"}
FILES = ("games.csv", "plays.csv", "player_play.csv")
METRICS = ("timeToThrow", "dropbackDistance", "passLength", "prePenaltyYardsGained", "timeToSack")
PLAY_COLS = ("gameId","playId","possessionTeam","defensiveTeam","isDropback","passResult",
             "playNullifiedByPenalty","qbSpike","offenseFormation","pff_manZone","pff_passCoverage",
             "playAction","dropbackType","passLocationType",*METRICS)
PLAYER_COLS = ("gameId","playId","nflId","teamAbbr","hadDropback","wasTargettedReceiver",
               "wasRunningRoute","routeRan","causedPressure")

def flag(x):
    v=str(x).strip().lower()
    if v in {"true","1","1.0"}: return True
    if v in {"false","0","0.0"}: return False
    return None

def number(x):
    if x is None or x in MISSING: return None
    v=float(x)
    return v if math.isfinite(v) else None

def table(path, required):
    with path.open(newline="",encoding="utf-8-sig") as f:
        reader=csv.DictReader(f)
        missing=set(required)-set(reader.fieldnames or ())
        if missing: raise ValueError(f"{path.name}: missing {sorted(missing)}")
        yield from reader

def quantile(v,p):
    i=p*(len(v)-1); j=int(i)
    return v[j]+(v[min(j+1,len(v)-1)]-v[j])*(i-j)

def distribution(values):
    v=sorted(x for x in values if x is not None)
    return {"n":len(v),"mean":statistics.mean(v),"p10":quantile(v,.1),"p50":quantile(v,.5),"p90":quantile(v,.9)} if v else {"n":0}

def label_routes(off):
    running=[r for r in off if flag(r["wasRunningRoute"]) is True]
    routes={r["routeRan"].strip().upper() for r in running if r["routeRan"] not in MISSING}
    if {"SLANT","FLAT"} <= routes: return "slant_flat_cooccurrence"
    if not running or any(r["routeRan"] in MISSING for r in running): return "unknown_route_coverage"
    return "other_labeled_routes"

def build(root,pins):
    if set(pins)!=set(FILES): raise ValueError("manifest must pin exactly games.csv, plays.csv, player_play.csv")
    for n in FILES:
        if sha256_file(root/n)!=pins[n]: raise ValueError(f"input hash mismatch: {n}")
    games={}
    for r in table(root/"games.csv",("gameId","season","week")):
        if int(r["season"])!=2022 or int(r["week"]) not in WEEKS: continue
        k=int(r["gameId"])
        if k in games: raise ValueError(f"duplicate game {k}")
        games[k]=int(r["week"])
    plays={};excluded=Counter()
    for r in table(root/"plays.csv",PLAY_COLS):
        k=parse_key(r["gameId"],r["playId"])
        if k[0] not in games: continue
        if flag(r["isDropback"]) is not True: continue
        if r["playNullifiedByPenalty"]!="N" or flag(r["qbSpike"]) is not False:
            excluded["nullified_or_unknown_penalty_spike"]+=1;continue
        if r["passResult"] not in OUTCOMES:
            excluded["unknown_dropback_outcome"]+=1;continue
        if k in plays: raise ValueError(f"duplicate play {k}")
        plays[k]=r
    participants=defaultdict(dict)
    for r in table(root/"player_play.csv",PLAYER_COLS):
        k=parse_key(r["gameId"],r["playId"])
        if k not in plays: continue
        pid=r["nflId"]
        if pid in MISSING or pid in participants[k]: raise ValueError(f"bad participant identity {k} {pid}")
        participants[k][pid]=r
    records=[]
    for k,p in sorted(plays.items()):
        roster=list(participants[k].values())
        off=[r for r in roster if r["teamAbbr"]==p["possessionTeam"]]
        defenders=[r for r in roster if r["teamAbbr"]==p["defensiveTeam"]]
        valid=len(off)==len(defenders)==11 and len(roster)==22
        targets=[r for r in off if flag(r["wasTargettedReceiver"]) is True]
        pressure=[flag(r["causedPressure"]) for r in defenders]
        # A positive tagged defender establishes any pressure. Missing
        # defender tags cannot establish no pressure.
        pressured=True if True in pressure else False if valid and all(v is False for v in pressure) else None
        result=p["passResult"]
        metrics={m:number(p[m]) for m in METRICS}
        if result not in THROWS:
            for m in ("timeToThrow","passLength"): metrics[m]=None
        if result!="S": metrics["timeToSack"]=None
        records.append({"game_id":k[0],"play_id":k[1],"week":games[k[0]],"outcome":result,
            "formation":p["offenseFormation"],"coverage":p["pff_passCoverage"],"man_zone":p["pff_manZone"],
            "play_action":flag(p["playAction"]),"dropback_type":p["dropbackType"],
            "pass_location_type":p["passLocationType"],"pressure_any_tag":pressured,
            "participant_census_11v11":valid,"unique_passer":sum(flag(r["hadDropback"]) is True for r in off)==1,
            "route_group":label_routes(off) if valid else "unknown_route_coverage",
            "target_route":targets[0]["routeRan"] if len(targets)==1 and targets[0]["routeRan"] not in MISSING else None,
            **metrics})
    for n in FILES:
        if sha256_file(root/n)!=pins[n]: raise ValueError(f"input changed: {n}")
    return records,dict(excluded)

def summary(rs,bootstrap=0):
    c=Counter(r["outcome"] for r in rs); throws=sum(c[t] for t in THROWS)
    answer={"dropbacks":len(rs),"games":len({r["game_id"] for r in rs}),"outcomes":dict(c),
            "pass_attempts":throws,"completion_rate":c["C"]/throws if throws else None,
            "metrics":{m:distribution(r[m] for r in rs) for m in METRICS},
            "unknown_pressure":sum(r["pressure_any_tag"] is None for r in rs),
            "incomplete_participant_census":sum(not r["participant_census_11v11"] for r in rs),
            "target_route_counts":dict(Counter(r["target_route"] or "unknown" for r in rs))}
    if bootstrap and answer["games"]>=2:
        by=defaultdict(Counter)
        for r in rs: by[r["game_id"]][r["outcome"]]+=1
        rng=random.Random(20261129); groups=list(by.values()); vals=[]
        for _ in range(bootstrap):
            cnt=Counter()
            for g in rng.choices(groups,k=len(groups)): cnt.update(g)
            n=sum(cnt[t] for t in THROWS)
            if n: vals.append(cnt["C"]/n)
        vals.sort()
        answer["completion_game_cluster_bootstrap95"]=[quantile(vals,.025),quantile(vals,.975)] if vals else None
    return answer

def report(records,excluded,pins):
    cells=defaultdict(list)
    for r in records:
        # Prespecified modest strata; don't conflate target route or outcome
        # with concept selection, and do not condition controller on these tags.
        cells[(r["route_group"],r["formation"],r["man_zone"],str(r["pressure_any_tag"]))].append(r)
    groups={g:[r for r in records if r["route_group"]==g] for g in sorted({r["route_group"] for r in records})}
    return {"schema":"gridiron.qb-reference-metadata.v1","evaluation_only":True,
            "season":2022,"weeks":list(WEEKS),"reserved_weeks_not_read":list(range(6,10)),
            "input_sha256":pins,"exclusions":excluded,
            "definitions":{"completion_denominator":"C + I + IN; sacks and scrambles remain in dropbacks",
                "route_group":"co-occurring labeled routes; not a confirmed same-side concept",
                "pressure":"any tagged defender over whole dropback; not instantaneous pressure",
                "yardage":"pre-penalty net gain; no positive-gain filter",
                "throw_time":"snap to pass, seconds; no inference of windup duration",
                "scope":"development reference, not held-out acceptance; no trajectories or forced outcomes"},
            "overall":summary(records,1000),"route_groups":{g:summary(rs,1000) for g,rs in groups.items()},
            "cells":[{"route_group":k[0],"formation":k[1],"man_zone":k[2],"pressure_any_tag":k[3],
                      **summary(rs)} for k,rs in sorted(cells.items())],"realism_accepted":False}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",type=Path,required=True)
    p.add_argument("--pins",type=Path,required=True,help="JSON mapping exact three filenames to trusted SHA256 digests")
    p.add_argument("--out",type=Path,required=True)
    a=p.parse_args()
    pins=json.loads(a.pins.read_text()); records,excluded=build(a.root,pins)
    if not records: raise ValueError("no eligible development dropbacks")
    a.out.mkdir(parents=True,exist_ok=False)
    (a.out/"reference.json").write_text(json.dumps(report(records,excluded,pins),indent=2)+"\n")
    (a.out/"records.jsonl").write_text("".join(json.dumps(r)+"\n" for r in records))
    print(json.dumps({"records":len(records),"excluded":excluded,"output":str(a.out),"realism_accepted":False}))

if __name__=="__main__": main()
