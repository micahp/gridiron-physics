"""FTN observed-read audit and held-out frequency baseline. Evaluation only."""
import argparse, hashlib, json
from pathlib import Path
import pandas as pd
import numpy as np

KEY=['game_id','play_id']
LABELS=['0','1','2','CHK','DES','SD']
def digest(p): return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def read(p): return pd.read_parquet(p) if p.suffix=='.parquet' else pd.read_csv(p,dtype={'read_thrown':'string'})
def unique(df,name):
    if df[KEY].isna().any().any() or df.duplicated(KEY).any(): raise ValueError(name+' invalid/duplicate keys')
def run(ftn,pbp,out,accept):
    f=read(ftn).rename(columns={'nflverse_game_id':'game_id','nflverse_play_id':'play_id'})
    p=read(pbp)
    unique(f,'FTN'); unique(p,'PBP')
    f['raw']=f.read_thrown.astype('string').str.strip().str.replace(r'^([012])\.0$',r'\1',regex=True)
    raw=f.groupby(['season','raw'],dropna=False).size().reset_index(name='n')
    j=f.merge(p[KEY+['pass_attempt','passer_player_id','air_yards','qb_scramble','sack']],on=KEY,how='left',validate='one_to_one',indicator=True)
    eligible=j[(j._merge=='both') & j.pass_attempt.eq(1) & j.sack.eq(0) & j.qb_scramble.eq(0) & ~j.is_throw_away.eq(True)].copy()
    counts=eligible.groupby(['season','raw'],dropna=False).size()
    audit={'inputs':{str(ftn):digest(ftn),str(pbp):digest(pbp)},'ftn_rows':len(f),'matched':int(j._merge.eq('both').sum()),'eligible':len(eligible),'raw_counts':json.loads(raw.to_json(orient='records')),'eligible_counts':json.loads(counts.reset_index(name='n').to_json(orient='records')),'mapping_verified_by_script':False}
    out.mkdir(parents=True,exist_ok=False)
    (out/'audit.json').write_text(json.dumps(audit,indent=2))
    if not accept: return
    # Explicit external review gate. Never silently interpret 2022 null as primary.
    d=eligible[eligible.season.ge(2023)&eligible.raw.isin(LABELS)].copy()
    d=d[d.passer_player_id.notna()]
    if not len(d): raise ValueError('no usable labels')
    d['depth']=pd.cut(d.air_yards,[-np.inf,0,10,20,np.inf],labels=['behind','short','medium','deep']).astype('string').fillna('unknown')
    # Air yards is post-decision: descriptive only, not a predictive input.
    d.groupby(['season','passer_player_id','depth','raw'],dropna=False).size().rename('n').to_csv(out/'descriptive.csv')
    years=sorted(d.season.unique())
    if len(years)<2: raise ValueError('need at least two post-2022 seasons')
    train=d[d.season<years[-1]]; test=d[d.season==years[-1]]
    prior=(train.raw.value_counts().reindex(LABELS,fill_value=0).to_numpy()+1).astype(float); prior/=prior.sum()
    def score(probs):
        y=np.array([LABELS.index(x) for x in test.raw])
        return {'log_loss':float(-np.log(probs[np.arange(len(y)),y]).mean()),'multiclass_brier_sum':float(((probs-np.eye(len(LABELS))[y])**2).sum(axis=1).mean())}
    by=train.groupby('passer_player_id').raw.value_counts().unstack(fill_value=0).reindex(columns=LABELS,fill_value=0)
    probs=[]
    for qb in test.passer_player_id:
        n=by.loc[qb].to_numpy() if qb in by.index else np.zeros(len(LABELS))
        probs.append((n+30*prior)/(n.sum()+30))
    result={'train_seasons':[int(x) for x in years[:-1]],'test_season':int(years[-1]),'train_n':len(train),'test_n':len(test),'global':score(np.tile(prior,(len(test),1))),'qb_shrunk':score(np.array(probs)),'codes':LABELS,'mapping_review_attestation':accept,'engine_comparison':False}
    (out/'baseline.json').write_text(json.dumps(result,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser(); a.add_argument('ftn',type=Path);a.add_argument('pbp',type=Path);a.add_argument('out',type=Path);a.add_argument('--mapping-review',help='reference to independent codebook review, required to enable baseline');v=a.parse_args();run(v.ftn,v.pbp,v.out,v.mapping_review)
