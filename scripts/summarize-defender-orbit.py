"""Descriptive diagnostic; episode thresholds are not engine rules."""
import json,math,statistics,collections,sys
def clusters(r):
 groups=collections.defaultdict(list)
 for s in r['samples']:
  groups[s['d'],s['h']].append(s)
 for (d,h),ss in groups.items():
  cur=[]
  for s in ss:
   if s['engaged'] or s['stumble']>1e-9 or s['missUntil']>s['t']+1e-8 or s['dist']>2 or (cur and s['t']-cur[-1]['t']>.02):
    if cur:yield d,h,cur
    cur=[]
   if not s['engaged'] and s['stumble']<=1e-9 and s['missUntil']<=s['t']+1e-8 and s['dist']<=2:cur.append(s)
  if cur:yield d,h,cur
def analyse(f):
 rows=[json.loads(l) for l in open(f)];episodes=[];near=0;unmatched=[]
 for r in rows:
  for d,h,s in clusters(r):
   dur=s[-1]['t']-s[0]['t'];angle=sum(math.remainder(b['theta']-a['theta'],2*math.pi) for a,b in zip(s,s[1:]))
   if dur>.4 and abs(angle)>math.pi/2:episodes.append((dur,angle,min(x['dist'] for x in s),r['seed'],r['executor'],r['side'],d,h,round(s[0]['t'],3),round(s[-1]['t'],3),r['yards']))
   for x in s:
    if x['dist']<=x['reach']:
     near+=1
     if not any(e['type']=='tackle_contact' and e['defender_id']==d and e['carrier_id']==h and abs(e['t']-x['t'])<.02 for e in r['contacts']):unmatched.append((r['seed'],r['executor'],d,x['t'],x['dist'],x['reach']))
 print(f,len(rows),'mean_yards',round(statistics.mean(r['yards'] for r in rows),2),'touchdowns',sum(r['event']=='touchdown' for r in rows),'plays_with_contact',sum(any(e['type']=='tackle_contact' for e in r['contacts']) for r in rows),'held',sum(bool(x['samples']) for x in rows),'orbit',len(episodes),'near',near,'unmatched',len(unmatched),unmatched[:3]);return sorted(episodes,reverse=True)
if __name__=='__main__':
 for f in sys.argv[1:]:
  for e in analyse(f)[:3]:print(' ',e)
