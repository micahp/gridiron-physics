import csv
import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"/"research"))
import build_qb_reference as q

class Reference(unittest.TestCase):
    def test_reference_denominator_and_negative_outcomes(self):
        records=[]
        for game,outcome,yards in [(1,"C",-2),(1,"I",0),(2,"IN",0),(2,"S",-7),(2,"R",3)]:
            records.append(dict(game_id=game,outcome=outcome,pressure_any_tag=None,
                participant_census_11v11=True,target_route=None,timeToThrow=2 if outcome in q.THROWS else None,
                dropbackDistance=4,passLength=2 if outcome in q.THROWS else None,
                prePenaltyYardsGained=yards,timeToSack=3 if outcome=="S" else None))
        s=q.summary(records,100)
        self.assertEqual(s["dropbacks"],5)
        self.assertEqual(s["pass_attempts"],3)
        self.assertAlmostEqual(s["completion_rate"],1/3)
        self.assertEqual(s["metrics"]["prePenaltyYardsGained"]["n"],5)
        self.assertEqual(s["metrics"]["timeToThrow"]["n"],3)
        self.assertEqual(s["outcomes"]["S"],1)
        self.assertIn("completion_game_cluster_bootstrap95",s)

    def test_route_labels_not_target_or_outcome(self):
        a={"wasRunningRoute":"True","routeRan":"SLANT"}
        b={"wasRunningRoute":"1","routeRan":"FLAT"}
        self.assertEqual(q.label_routes([a,b]),"slant_flat_cooccurrence")
        self.assertEqual(q.label_routes([a,dict(b,wasRunningRoute="0")]),"other_labeled_routes")
        self.assertEqual(q.label_routes([a,dict(b,routeRan="NA")]),"unknown_route_coverage")

    def test_pinned_metadata_and_reserved_week(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            def write(n,cols,rs):
                with (root/n).open("w",newline="") as f:
                    w=csv.DictWriter(f,fieldnames=cols);w.writeheader();w.writerows(rs)
            write("games.csv",["gameId","season","week"],[
                {"gameId":1,"season":2022,"week":1},{"gameId":2,"season":2022,"week":6}])
            p=dict.fromkeys(q.PLAY_COLS,"NA")
            p.update(gameId=1,playId=1,possessionTeam="A",defensiveTeam="B",isDropback="True",
                passResult="I",playNullifiedByPenalty="N",qbSpike="False",timeToThrow="2.1",
                prePenaltyYardsGained="0",offenseFormation="SHOTGUN")
            write("plays.csv",q.PLAY_COLS,[p,dict(p,gameId=2,passResult="C"),dict(p,playId=2,playNullifiedByPenalty="Y")])
            ps=[]
            for i in range(22):
                r=dict.fromkeys(q.PLAYER_COLS,"0")
                r.update(gameId=1,playId=1,nflId=i+1,teamAbbr="A" if i<11 else "B",
                    hadDropback="1" if i==0 else "0",routeRan="NA",causedPressure="False")
                if i in (1,2):r.update(wasRunningRoute="1",routeRan="SLANT" if i==1 else "FLAT")
                ps.append(r)
            write("player_play.csv",q.PLAYER_COLS,ps)
            pins={n:q.sha256_file(root/n) for n in q.FILES}
            rs,excluded=q.build(root,pins)
            self.assertEqual(len(rs),1)
            self.assertEqual(rs[0]["route_group"],"slant_flat_cooccurrence")
            self.assertEqual(rs[0]["outcome"],"I")
            self.assertEqual(rs[0]["timeToThrow"],2.1)
            self.assertFalse(rs[0]["pressure_any_tag"])
            self.assertEqual(excluded["nullified_or_unknown_penalty_spike"],1)
            self.assertFalse(q.report(rs,excluded,pins)["realism_accepted"])
            with (root/"plays.csv").open("a") as f:f.write("\n")
            with self.assertRaisesRegex(ValueError,"hash mismatch"):q.build(root,pins)

if __name__=="__main__":unittest.main()
