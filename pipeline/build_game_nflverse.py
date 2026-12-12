"""Film Room game file from nflverse play-by-play only (no ESPN).

Same play schema as build_game.py, so engine/play.js replays it unchanged.
Participants, gains and spots come from nflverse columns and the GSIS play
description (`desc`). Lineups come from a rated roster: the players the
play-by-play names are forced on the field, the rest are depth starters by
rating group and overall estimate. No 2026 participation data exists, so the
other 11 are an estimate, as in build_game.py (ESPN depth charts).

Field direction uses build_game.py's convention: the home team attacks
toward x=100 in quarters 1 and 3. It is authored, not observed.

Usage:
  python3 pipeline/build_game_nflverse.py GAME_ID PBP.csv.gz ROSTER OUT.json
ROSTER is a gridiron.matchup.v1 snapshot (data/teams/week7-six-*.json) or
data/ratings.json (players carry an nflverse `gsis` id).
"""
import csv
import gzip
import json
import re
import sys
from collections import Counter

GAME_ID, PBP, ROSTER, OUT = sys.argv[1:5]
rows = []
with gzip.open(PBP, "rt") as f:
    for r in csv.DictReader(f):
        if r["game_id"] == GAME_ID:
            rows.append(r)
assert rows, f"no rows for {GAME_ID}"
HOME, AWAY = rows[0]["home_team"], rows[0]["away_team"]
TEAMS = (HOME, AWAY)

# ---------------------------------------------------------------- players
src = json.load(open(ROSTER))
RATED = {}
if src.get("schema_version") == "gridiron.matchup.v1":
    for abbr in TEAMS:
        for p in src["teams"][abbr]["roster"]:
            if not p.get("ratings") or not p.get("physics"):
                continue
            first, _, last = p["name"].partition(" ")
            RATED[p["gsis_id"]] = {
                "id": p["gsis_id"], "team": abbr, "name": p["name"], "short": f"{first[:1]}. {last}",
                "jersey": p.get("jersey"), "pos": p.get("rating_position"), "group": p.get("rating_group"),
                "depth": p.get("depth_chart_position"), "height_in": p.get("height_in"),
                "weight_lb": p.get("weight_lb"), "age": p.get("age_on_snapshot_date"),
                "experience": p.get("experience_years"), "college": p.get("college"),
                "headshot": p.get("headshot_url"), "ovr": p.get("overall_estimate") or 50,
                "ratings": p["ratings"], "physics": p["physics"], "measurables": p.get("measurables"),
                "imputed_drills": p.get("imputed_combine_drills"), "available": p.get("availability") == "available",
            }
else:
    for p in src["players"].values():
        if p.get("gsis") and p.get("team") in TEAMS:
            RATED[p["gsis"]] = {**p, "id": p["gsis"], "depth": p.get("pos"), "available": True}

# Who the play-by-play names, per team: they surely played.
NAMED = Counter()
ID_COLS = [c for c in rows[0] if c.endswith("_player_id")]
for r in rows:
    for c in ID_COLS:
        if r[c]:
            NAMED[r[c]] += 1


def rank(pid):
    p = RATED[pid]
    return (-(pid in NAMED), -p["available"], -(p["ovr"] or 0))


def pool(abbr, groups, depth=None):
    ids = [pid for pid, p in RATED.items() if p["team"] == abbr and p["group"] in groups
           and (depth is None or p["depth"] in depth)]
    return sorted(ids, key=rank)


def depth_chart(abbr):
    """build_game.py depth keys from rating groups and nflverse depth positions."""
    D = {}
    ot, iol = pool(abbr, {"OT"}), pool(abbr, {"IOL"})
    centers = [p for p in iol if RATED[p]["depth"] == "C"] or iol[:1]
    guards = [p for p in iol if p not in centers[:1]]
    D["lt"], D["rt"] = ot[0::2], ot[1::2]
    D["c"] = centers + [p for p in iol if p not in centers]
    D["lg"], D["rg"] = guards[0::2], guards[1::2]
    for key, groups in (("qb", {"QB"}), ("rb", {"RB"}), ("fb", {"FB"}), ("te", {"TE"}), ("wr", {"WR"}),
                        ("pk", {"K"}), ("ls", {"LS"})):
        D[key] = pool(abbr, groups)
    D["h"] = pool(abbr, {"P"})
    edge, idl, lb, cb = pool(abbr, {"EDGE"}), pool(abbr, {"IDL"}), pool(abbr, {"LB"}), pool(abbr, {"CB"})
    s = pool(abbr, {"S"})
    D["wlb"], D["slb"] = edge[0::2], edge[1::2]
    D["lde"], D["rde"] = idl[0::2], idl[1::2]
    D["nt"] = idl[2:] + idl[:2]
    D["lilb"], D["rilb"] = lb[0::2], lb[1::2]
    D["lcb"], D["rcb"] = cb[0::2], cb[1::2]
    D["nb"] = cb[2:] + cb[:2]
    ss = [p for p in s if RATED[p]["depth"] == "SS"] + [p for p in s if RATED[p]["depth"] != "SS"]
    D["ss"] = ss
    D["fs"] = [p for p in s if p != (ss or [None])[0]]
    return D


DEPTH = {t: depth_chart(t) for t in TEAMS}
ROSTER_IDS = {t: [pid for pid, p in RATED.items() if p["team"] == t] for t in TEAMS}


def grp(pid):
    return RATED[pid]["group"]


SLOT_FAMILY = {
    "QB": ["QB"], "RB": ["RB", "WR3"], "FB": ["RB", "TE", "WR3"], "WR": ["WR3", "WR2", "WR1"], "TE": ["TE", "WR3"],
    "OT": ["LT", "RT"], "IOL": ["LG", "RG", "C"], "LS": ["C"],
    "EDGE": ["LEDGE", "REDGE", "LDT"], "IDL": ["LDT", "RDT"], "LB": ["MLB", "WLB"],
    "CB": ["NB", "RCB", "LCB"], "S": ["SS", "FS", "NB"], "K": [], "P": [],
}


def first(t, slot, used, n=0):
    for pid in DEPTH[t].get(slot, [])[n:]:
        if pid not in used:
            return pid
    return None


def fill_must(t, L, must, used):
    for pid in must:
        if pid in used or pid not in RATED or RATED[pid]["team"] != t:
            continue
        fam = SLOT_FAMILY.get(grp(pid), [])
        protected = set(must)
        slot = next((s for s in fam if L.get(s) not in protected), None)
        if slot is None:
            slot = next((s for s in L if L[s] not in protected and s not in ("QB", "LT", "RT", "C")), None)
        if slot:
            used.discard(L.get(slot))
            L[slot] = pid
            used.add(pid)


def offense_lineup(t, must, heavy=False):
    used, L = set(), {}
    for slot, key in (("LT", "lt"), ("LG", "lg"), ("C", "c"), ("RG", "rg"), ("RT", "rt"), ("QB", "qb"), ("RB", "rb"), ("TE", "te")):
        pid = first(t, key, used)
        if pid:
            L[slot] = pid
            used.add(pid)
    wrs = [p for p in DEPTH[t]["wr"] if p not in used]
    for i, slot in enumerate(("WR1", "WR2", "WR3")):
        if i < len(wrs):
            L[slot] = wrs[i]
            used.add(wrs[i])
    if heavy:
        pid = first(t, "te", used) or first(t, "fb", used)
        if pid:
            used.discard(L.get("WR3"))
            L["WR3"] = pid
            used.add(pid)
    fill_must(t, L, must, used)
    return L


def defense_lineup(t, must, goal_line=False):
    used, L = set(), {}
    order = [("LEDGE", "wlb"), ("LDT", "lde"), ("RDT", "rde"), ("REDGE", "slb"), ("MLB", "lilb"), ("WLB", "rilb"),
             ("LCB", "lcb"), ("RCB", "rcb"), ("SS", "ss"), ("FS", "fs"), ("NB", "nb")]
    if goal_line:
        order[-1] = ("NB", "nt")
    for slot, key in order:
        pid = first(t, key, used)
        if pid:
            L[slot] = pid
            used.add(pid)
    fill_must(t, L, must, used)
    return L


ST_PRIORITY = ("LB", "S", "CB", "TE", "FB", "RB", "WR", "EDGE")


def special_unit(t, core, must, size=11):
    starters_off = set(DEPTH[t]["qb"][:1] + sum((DEPTH[t][k][:1] for k in ("lt", "lg", "c", "rg", "rt")), []))
    chosen = [p for p in core if p] + [p for p in must if p in ROSTER_IDS[t] and p not in core]
    pool_ = sorted((p for p in ROSTER_IDS[t] if p not in chosen and p not in starters_off and grp(p) in ST_PRIORITY),
                   key=lambda p: (ST_PRIORITY.index(grp(p)), -RATED[p]["ratings"]["SPD"]))
    starters = {ids[0] for ids in DEPTH[t].values() if ids}
    pool_.sort(key=lambda p: p in starters)
    for p in pool_:
        if len(chosen) >= size:
            break
        chosen.append(p)
    return chosen[:size]


# ------------------------------------------------------------------ field
def attack_dir(t, q):
    home_plus = q in (1, 3, 5)
    return 1 if (t == HOME) == home_plus else -1


SPOT = r"((?:%s) \d{1,2}|50)" % "|".join(TEAMS)


def spot_x(text_spot, q):
    """'SEA 29' -> absolute x: the yard line from that team's own goal."""
    if text_spot.strip() == "50":
        return 50.0
    abbr, yl = text_spot.split()
    yl = float(yl)
    return yl if attack_dir(abbr, q) > 0 else 100 - yl


def find_spot(text, before, q):
    m = re.search(before + r"\s+" + SPOT, text)
    return spot_x(m.group(1), q) if m else None


def num(s, d=None):
    try:
        return float(s)
    except (TypeError, ValueError):
        return d


def by_jersey(t, text, label):
    m = re.search(label + r"-(\d+)-", text)
    if not m:
        return None
    return next((pid for pid in ROSTER_IDS[t] if str(RATED[pid].get("jersey")) == m.group(1)), None)


def ids(r, *cols):
    return [r[c] for c in cols if r.get(c) and r[c] in RATED]


def build_play(r, drive_idx):
    text = r["desc"]
    q = int(r["qtr"])
    off = r["posteam"] or None
    deff = r["defteam"] or None
    ytg = num(r["yardline_100"])
    clock = (r["time"] or "")[:5]
    play = {
        "id": f"{GAME_ID}:{r['play_id']}", "drive": drive_idx, "q": q, "clock": clock, "type": r["play_type"],
        "text": text, "off": off, "def": deff, "down": num(r["down"]), "dist": num(r["ydstogo"]),
        "downText": "", "posText": r["yrdln"], "score": [int(num(r["total_away_score"], 0)), int(num(r["total_home_score"], 0))],
        "scoring": r["touchdown"] == "1" or r["field_goal_result"] == "made" or r["extra_point_result"] == "good",
        "dir": attack_dir(off, q) if off else 1, "homeWp": num(r["home_wp"]), "endText": r["end_yard_line"],
    }
    pt = r["play_type"]
    if not off or ytg is None or pt in ("", "NA") or r["two_point_attempt"] == "1":
        play["kind"] = "admin"
        return play
    los = 100 - ytg if play["dir"] > 0 else ytg
    play["los"] = los
    d = play["dir"]
    flag = r["penalty"] == "1"
    no_play = pt == "no_play"
    if flag:
        play["penalty"] = {"text": text[text.find("PENALTY"):] if "PENALTY" in text else text, "team": r["penalty_team"],
                           "type": r["penalty_type"], "yards": num(r["penalty_yards"]), "noPlay": no_play,
                           "player": r["penalty_player_id"] or None}
    tacklers = ids(r, "solo_tackle_1_player_id", "tackle_with_assist_1_player_id", "solo_tackle_2_player_id",
                   "tackle_with_assist_2_player_id", "assist_tackle_1_player_id", "assist_tackle_2_player_id",
                   "assist_tackle_3_player_id", "assist_tackle_4_player_id")
    gained = num(r["yards_gained"], 0.0)
    fumbler = ids(r, "fumbled_1_player_id")
    forced = ids(r, "forced_fumble_player_1_player_id")
    one = lambda *c: (ids(r, *c) or [None])[0]

    if pt == "kickoff":
        kd = num(r["kick_distance"], 65)
        returner = one("kickoff_returner_player_id")
        land = los + d * kd
        catch_x = find_spot(text, r"kicks \d+ yards from \w+ \d+ to", q)
        if catch_x is not None:
            land = catch_x
        m = re.search(r"(?:ob at|to) " + SPOT + " for", text)
        end = spot_x(m.group(1), q) if m else None
        tb = r["touchback"] == "1"
        play.update(kind="kickoff", kicker=one("kicker_player_id"), returner=returner, land=land, touchback=tb,
                    oob="out of bounds" in text and not returner,
                    end=(los + d * 65 if tb else end if end is not None else land),
                    tacklers=tacklers, retOob="ob at" in text, fumble=bool(fumbler), forcedBy=(forced or [None])[0])
        play["units"] = {off: special_unit(off, [play["kicker"]], tacklers + forced),
                         deff: special_unit(deff, [returner], fumbler)}
        return play

    if pt == "punt":
        kd = num(r["kick_distance"], 45)
        returner = one("punt_returner_player_id")
        land = los + d * kd
        m = re.search(r"punts \d+ yards to " + SPOT, text)
        if m:
            land = spot_x(m.group(1), q)
        m = re.search(r"(?:ob at|to) " + SPOT + " for", text)
        end = spot_x(m.group(1), q) if m else land
        punter = one("punter_player_id")
        play.update(kind="punt", punter=punter, returner=returner, land=land, end=end,
                    fairCatch=r["punt_fair_catch"] == "1", oob=r["punt_out_of_bounds"] == "1",
                    downed=r["punt_downed"] == "1", touchback=r["touchback"] == "1", tacklers=tacklers,
                    retOob="ob at" in text)
        ls = (DEPTH[off]["ls"] or [None])[0]
        play["units"] = {off: special_unit(off, [punter, ls], tacklers), deff: special_unit(deff, [returner], [])}
        play["longSnapper"] = ls
        return play

    if pt in ("field_goal", "extra_point"):
        is_xp = pt == "extra_point"
        dist = num(r["kick_distance"]) or 33
        good = (r["extra_point_result"] == "good") if is_xp else (r["field_goal_result"] == "made")
        low = text.lower()
        miss = next((k for k in ("wide left", "wide right", "short", "blocked") if k in low), None)
        holder = by_jersey(off, text, "Holder") or (DEPTH[off]["h"] or [None])[0]
        snapper = by_jersey(off, text, "Center") or (DEPTH[off]["ls"] or [None])[0]
        play.update(kind="xp" if is_xp else "fg", kicker=one("kicker_player_id"), holder=holder, snapper=snapper,
                    distance=dist, good=good, miss=miss, spotX=los - d * 7)
        ol = [first(off, k, set()) for k in ("lt", "lg", "c", "rg", "rt")]
        unit = [play["kicker"], holder, snapper] + [p for p in ol if p and p != snapper][:4] + special_unit(off, [], [], 4)
        play["units"] = {off: list(dict.fromkeys(p for p in unit if p))[:11],
                         deff: list(defense_lineup(deff, [], goal_line=True).values())}
        return play

    passer = one("passer_player_id")
    rusher = one("rusher_player_id")
    receiver = one("receiver_player_id")
    sackers = ids(r, "sack_player_id", "half_sack_1_player_id", "half_sack_2_player_id")
    must_off = [p for p in (passer, rusher, receiver, *fumbler, (play.get("penalty") or {}).get("player")) if p]
    must_def = tacklers + sackers + ids(r, "pass_defense_1_player_id", "pass_defense_2_player_id") + forced \
        + ids(r, "fumble_recovery_1_player_id", "interception_player_id")
    goal_line = ytg <= 3
    oob = "ob at" in text or "pushed ob" in text
    play.update(shotgun=r["shotgun"] == "1", noHuddle=r["no_huddle"] == "1", tacklers=tacklers)
    loc = lambda k: r[k] or "middle"
    td = r["touchdown"] == "1" and (r["rush_touchdown"] == "1" or r["pass_touchdown"] == "1")

    if no_play and not (passer or rusher):
        play["kind"] = "presnap"
    elif pt == "qb_kneel":
        play.update(kind="kneel", qb=passer or rusher, gain=gained)
    elif pt == "qb_spike":
        play.update(kind="spike", qb=passer)
    elif r["sack"] == "1":
        play.update(kind="sack", qb=passer or rusher, sackers=sackers, gain=gained, oob="sacked ob" in text)
    elif r["qb_scramble"] == "1":
        play.update(kind="scramble", carrier=rusher or passer, gain=gained, oob=oob, loc=loc("run_location"))
    elif rusher and pt == "run":
        play.update(kind="run", carrier=rusher, gain=gained, loc=loc("run_location"),
                    gap=r["run_gap"] or ("end" if " end " in text else "guard" if "guard" in text else "middle"),
                    oob=oob, td=td)
    elif passer and pt == "pass":
        air = num(r["air_yards"], None)
        if air is None:
            air = 22.0 if "deep" in text else 6.0
        base = dict(qb=passer, target=receiver, loc=loc("pass_location"), air=air)
        if r["interception"] == "1":
            ix = find_spot(text, r"INTERCEPTED by [\w.'\- ]+? at", q)
            m = re.search(r"(?:ob at|to) " + SPOT + " for", text)
            play.update(kind="int", **base, interceptor=one("interception_player_id"), catchX=ix,
                        end=spot_x(m.group(1), q) if m else ix, retOob="ob at" in text)
        elif r["incomplete_pass"] == "1":
            play.update(kind="incomplete", **base, defender=one("pass_defense_1_player_id"), thrownAway=receiver is None)
        else:
            yac = num(r["yards_after_catch"], None)
            if yac is None:
                yac = max(0.0, gained - air)
            play.update(kind="complete", **base, gain=gained, yac=yac, oob=oob, td=td)
    else:
        play["kind"] = "presnap" if flag else "admin"

    if r["fumble"] == "1" and fumbler:
        play["fumble"] = {"by": fumbler[0], "forcedBy": (forced or [None])[0],
                          "recoveredBy": one("fumble_recovery_1_player_id"), "lost": r["fumble_lost"] == "1"}
    heavy = goal_line
    play["lineup"] = {off: offense_lineup(off, must_off, heavy=heavy), deff: defense_lineup(deff, must_def, goal_line=goal_line)}
    return play


plays, drives = [], []
drive_of = {}
for r in rows:
    if r.get("play_deleted") == "1" or r.get("aborted_play") == "1" and r["play_type"] in ("", "NA"):
        continue
    key = r["fixed_drive"] or ""
    if key and key not in drive_of:
        drive_of[key] = len(drives)
        drives.append({"idx": len(drives), "team": r["posteam"], "desc": None, "result": r["fixed_drive_result"],
                       "start": r["drive_start_yard_line"], "end": r["drive_end_yard_line"], "q": int(num(r["qtr"], 1)),
                       "first": len(plays)})
    di = drive_of.get(key, max(0, len(drives) - 1))
    plays.append(build_play(r, di))
    if drives:
        drives[di]["last"] = len(plays) - 1

on_field = set()
for p in plays:
    for side in (p.get("lineup") or {}).values():
        on_field |= set(side.values())
    for side in (p.get("units") or {}).values():
        on_field |= set(x for x in side if x)
keep = ("id", "team", "name", "short", "jersey", "pos", "group", "height_in", "weight_lb", "age", "experience",
        "college", "headshot", "ovr", "ratings", "physics", "measurables", "imputed_drills")
game = {
    "event": GAME_ID, "date": rows[0].get("game_date"), "venue": rows[0].get("stadium"), "home": HOME, "away": AWAY,
    "teams": {t: {"id": t, "abbr": t, "name": t, "short": t, "homeAway": "home" if t == HOME else "away",
                  "color": "#333333", "alt": "#ffffff", "logo": None, "score": None, "record": None} for t in TEAMS},
    "players": {pid: {k: RATED[pid].get(k) for k in keep} for pid in sorted(on_field)},
    "drives": drives, "plays": plays,
    "sources": {"nflverse_pbp": PBP.split("/")[-1], "roster": ROSTER.split("/")[-1],
                "note": "Built by pipeline/build_game_nflverse.py; lineups beyond named participants are depth estimates."},
}
with open(OUT, "w") as f:
    json.dump(game, f, separators=(",", ":"))
named_missing = sorted(pid for pid in NAMED if pid not in RATED)
print(f"wrote {OUT}: {len(plays)} plays, {len(drives)} drives, {len(game['players'])} players")
print(Counter(p["kind"] for p in plays))
bad = [p["id"] for p in plays if p.get("lineup") and any(len(v) != 11 for v in p["lineup"].values())]
print("plays with != 11 per side:", len(bad), "named ids without ratings:", len(named_missing))
