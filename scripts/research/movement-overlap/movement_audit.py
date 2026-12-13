#!/usr/bin/env python3
"""Full movement audit over the recorded playbook executions.

Reads coverage.json and the per-execution replays written by runner.mjs, and checks every
completed execution against each engine's own physical model (engine/world.js, engine/ball.js):

  speed        recorded speed above the player's own v_max (archetype x SPD rating)
  displacement frame-to-frame movement not explained by the recorded velocity (teleport, snap)
  acceleration self-propelled acceleration above the traction cap (MU*G) with nobody in reach
  heading      heading change faster than the engine's 9 rad/s turn limit
  overlap      body discs overlapping by more than half their combined radius (clipping)
  contact      contact events (hit, block, tackle, shed, fumble) between players who are apart
  engagement   an engaged block pair held apart beyond arm length
  ball         more than one carrier, ball away from its carrier, ball below ground,
               ball flight not explained by gravity plus drag, ball jumps
  possession   carrier changes without a matching event, or handoffs over a distance
  recovery     a downed player who speeds up with nobody in contact

Thresholds are the engine's own limits plus a stated tolerance, not NFL norms. Outcomes are
copied for reference only and never used to grade movement. Nothing here changes the engines.
"""
from __future__ import annotations

import collections
import gzip
import json
import math
import sys
from pathlib import Path

import numpy as np

# The run folder written by runner.mjs (coverage.json and replays/). Default: this folder.
ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent
OUT = ROOT / "audit"
YD = 0.9144
HZ_DEFAULT = 30
MU_G = 0.95 * 9.81          # traction circle, engine/world.js
TURN_RATE = 9.0             # rad/s heading limit, engine/world.js
G = 9.81
K_DRAG_MAX = 0.5 * 0.98 * 0.32 * (math.pi * 0.085 * 0.14) / 0.415   # tumble, engine/ball.js
ARM = 1.0                   # metres of arm extension allowed between body edges in contact

ARCH = {  # engine/autonomous-run.js, identical radius and v_max in all three engines
    "QB": (0.315, 8.55, 7.25), "RB": (0.306, 9.30, 8.65), "FB": (0.326, 8.25, 7.1),
    "OL": (0.350, 7.55, 5.95), "TE": (0.326, 8.72, 7.15), "WR": (0.302, 9.48, 8.35),
    "DL": (0.346, 8.06, 6.05), "LB": (0.322, 9.02, 7.45), "DB": (0.303, 9.55, 8.30),
}
SLOT_ARCH = {
    "QB": "QB", "RB": "RB", "FB": "FB", "TE": "TE", "LT": "OL", "LG": "OL", "C": "OL", "RG": "OL", "RT": "OL",
    "WR1": "WR", "WR2": "WR", "WR3": "WR",
    "LDE": "DL", "RDE": "DL", "LDT": "DL", "RDT": "DL", "NT": "DL", "LEDGE": "DL", "REDGE": "DL",
    "MIKE": "LB", "MLB": "LB", "WILL": "LB", "WLB": "LB", "SAM": "LB", "SLB": "LB",
    "LCB": "DB", "RCB": "DB", "NB": "DB", "SS": "DB", "FS": "DB",
}
POSE_DOWN = 3

# Hard defects fail the execution. Soft ones need a person to look at the replay.
HARD = {"speed_over_vmax", "displacement_without_velocity", "acceleration_without_contact",
        "body_clipping", "collision_at_distance", "contact_event_at_distance",
        "block_held_at_distance", "multiple_carriers", "ball_away_from_carrier", "ball_below_ground",
        "ball_flight_not_ballistic", "ball_jump", "unexplained_possession_change", "possession_change_at_distance",
        "spot_beyond_forward_progress",
        "downed_player_self_propels"}
SOFT = {"heading_snap", "overlap_with_downed_player", "block_gap_brief", "instant_recovery_at_speed",
        "acquisition_beyond_reach"}

CATEGORY = {  # the requested audit categories
    "speed_over_vmax": "acceleration and deceleration",
    "acceleration_without_contact": "acceleration and deceleration",
    "heading_snap": "directional changes and momentum",
    "body_clipping": "penetration, overlap and clipping",
    "overlap_with_downed_player": "penetration, overlap and clipping",
    "collision_at_distance": "physical contact distance",
    "contact_event_at_distance": "physical contact distance",
    "block_held_at_distance": "blocking engagement and separation",
    "block_gap_brief": "blocking engagement and separation",
    "multiple_carriers": "possession transfers",
    "unexplained_possession_change": "possession transfers",
    "possession_change_at_distance": "possession transfers",
    "acquisition_beyond_reach": "ball acquisition",
    "ball_away_from_carrier": "ball trajectory and acquisition",
    "ball_below_ground": "ball trajectory and acquisition",
    "ball_flight_not_ballistic": "ball trajectory and acquisition",
    "ball_jump": "ball trajectory and acquisition",
    "spot_beyond_forward_progress": "ball trajectory and acquisition",
    "downed_player_self_propels": "recovery and transitions",
    "instant_recovery_at_speed": "recovery and transitions",
    "displacement_without_velocity": "teleportation and discontinuities",
}
CONTACT_EVENTS = {  # event type -> (first id field, second id field, allowed edge gap in metres)
    "hit": ("a", "b", 0.10),
    "block_engage": ("blocker_id", "defender_id", ARM),
    "contact": ("player_id", "opponent_id", ARM),
    "shed": ("by", "from", ARM),
    "tackle": ("by", "on", ARM),
    "tackle_contact": ("defender_id", "carrier_id", ARM),
    "broken_tackle": ("defender_id", "carrier_id", ARM),
    "fumble": ("fumbler_id", "forced_by_id", ARM),
}
ACQUIRE = {"catch", "interception", "snap_receive", "fumble_recovery", "pitch_acquisition", "handoff",
           "backward_pass_catch_attempt", "loose_ball_recovery_attempt"}
RELEASE = {"snap", "throw", "fumble", "pitch_release", "handoff", "throw_away", "whistle", "pass_deflected",
           "pass_body_tip", "tackle", "sack", "touchdown", "incomplete"}


def physique(slot: str, profile: dict) -> tuple[float, float]:
    arch = SLOT_ARCH.get(slot) or SLOT_ARCH.get(profile.get("personnel_position", ""), "DB")
    radius, vmax, _ = ARCH[arch]
    spd = (profile.get("ratings") or {}).get("SPD", 60)
    physics = profile.get("physics") or {}
    return physics.get("radius", radius), physics.get("vmax", vmax * (0.84 + 0.0032 * spd))


def actor_id(event: dict, field: str, aliases: dict) -> int | None:
    value = event.get(field)
    return aliases.get(value) if isinstance(value, str) else None


def audit(row: dict) -> list[dict]:
    path = ROOT / row["path"]
    data = json.loads(path.read_text() if path.exists() else gzip.open(str(path) + ".gz", "rt").read())
    result = data["result"]
    traj = result["trajectory"]
    hz = traj.get("hz") or HZ_DEFAULT
    roster = traj["roster"]
    n = len(roster)
    frames = np.array([[f[str(k)] for k in range(len(f))] if isinstance(f, dict) else f
                       for f in traj["frames"]], dtype=float)
    T = len(frames)
    profiles = data["input"].get("player_profiles") or {}
    radius = np.zeros(n)
    vmax = np.zeros(n)
    for j, p in enumerate(roster):
        radius[j], vmax[j] = physique(p["slot"], profiles.get(p["id"], {}))
    aliases = {}
    for j, p in enumerate(roster):
        aliases[p["id"]] = j
        aliases[p["roleKey"]] = j
    pos = np.stack([frames[:, 6 * np.arange(n)], frames[:, 6 * np.arange(n) + 1]], axis=2) * YD  # metres
    heading = frames[:, 6 * np.arange(n) + 2]
    speed = frames[:, 6 * np.arange(n) + 3]
    pose = frames[:, 6 * np.arange(n) + 4]
    has_ball = frames[:, 6 * np.arange(n) + 5] > 0.5
    ball = np.stack([frames[:, 6 * n] * YD, frames[:, 6 * n + 1] * YD, frames[:, 6 * n + 2]], axis=1)
    down = pose == POSE_DOWN
    events = result.get("events") or []
    # Frames are on the 30 Hz grid except the last, which the engines record at the whistle from
    # the world state at an untracked later time. The trajectory carries no frame timestamps, so
    # rates (speed, acceleration, heading, ball motion) are measured over grid frames only.
    times = np.arange(T) / hz
    dts = np.diff(times)
    G_T = T - 1                    # frames usable for rates

    # Pre-snap motion (jet sweep) starts the frames before the snap, while events count from the
    # snap and the trajectory still says t0 = 0. Shift event times onto the frame clock.
    shift = max(0.0, -min((e["t"] for e in events if isinstance(e.get("t"), (int, float))), default=0.0))
    for e in events:
        if isinstance(e.get("t"), (int, float)):
            e["t"] = e["t"] + shift

    def frame_at(t):
        return int(min(T - 1, max(0, np.abs(times - t).argmin())))

    findings: list[dict] = []

    def add(kind, frame, players, measured, limit, unit, **extra):
        findings.append({"defect": kind, "category": CATEGORY[kind], "severity": "hard" if kind in HARD else "soft",
                         "frame": int(frame), "time_s": round(float(times[int(frame)]), 4),
                         "players": [roster[j]["id"] for j in players],
                         "slots": [roster[j]["slot"] for j in players],
                         "measured": round(float(measured), 4), "limit": round(float(limit), 4), "unit": unit, **extra})

    # pairwise centre distances and edge gaps, per frame
    diff = pos[:, :, None, :] - pos[:, None, :, :]
    dist = np.sqrt((diff ** 2).sum(-1))
    gap = dist - (radius[:, None] + radius[None, :])
    idx = np.arange(n)
    gap[:, idx, idx] = np.inf
    in_reach = (gap <= ARM).any(axis=2)      # anyone within arm extension
    near = np.zeros_like(in_reach)
    near[1:-1] = in_reach[:-2] | in_reach[1:-1] | in_reach[2:]
    near[0], near[-1] = in_reach[0] | in_reach[min(1, T - 1)], in_reach[-1] | in_reach[max(T - 2, 0)]

    # speed against the player's own v_max (2% tolerance for float32 storage)
    for j in range(n):
        over = np.nonzero(speed[:G_T, j] > vmax[j] * 1.02)[0]
        if len(over):
            f = over[np.argmax(speed[over, j])]
            add("speed_over_vmax", f, [j], speed[f, j], vmax[j], "m/s", frames_affected=int(len(over)))

    # displacement against recorded velocity, and accelerations
    if G_T >= 3:
        pos_g, speed_g, down_g, near_g, heading_g, dts_g = (pos[:G_T], speed[:G_T], down[:G_T], near[:G_T],
                                                            heading[:G_T], dts[:G_T - 1])
        step = np.linalg.norm(pos_g[1:] - pos_g[:-1], axis=2) / dts_g[:, None]   # m/s over each step
        expected = (speed_g[1:] + speed_g[:-1]) / 2
        excess = step - expected
        # Alone, velocity changes by at most MU*G*dt (0.31 m/s) inside one frame, so 0.5 m/s is the
        # tolerance. In contact, impulses can change velocity inside a frame; only 3 m/s counts there.
        tolerance = np.where(near_g[1:] | near_g[:-1], 3.0, 0.5)
        bad = (excess > tolerance) & (step > 1.3 * expected)
        for f, j in zip(*np.nonzero(bad)):
            add("displacement_without_velocity", f + 1, [j], step[f, j], expected[f, j] + tolerance[f, j], "m/s",
                step_yards=round(float(step[f, j] * dts_g[f] / YD), 4))
        v = (pos_g[1:] - pos_g[:-1]) / dts_g[:, None, None]
        acc = np.linalg.norm(v[1:] - v[:-1], axis=2) / ((dts_g[1:] + dts_g[:-1]) / 2)[:, None]
        cap = MU_G * 1.25
        free = ~near_g[1:-1] & ~down_g[1:-1] & ~down_g[:-2] & ~down_g[2:]
        for f, j in zip(*np.nonzero((acc > cap) & free)):
            add("acceleration_without_contact", f + 1, [j], acc[f, j], cap, "m/s^2")
        # downed players slide and slow down; speeding up needs an outside force
        rise = speed_g[1:] - speed_g[:-1]
        selfprop = down_g[1:] & down_g[:-1] & (rise > 1.0) & ~near_g[1:]
        for f, j in zip(*np.nonzero(selfprop)):
            add("downed_player_self_propels", f + 1, [j], rise[f, j], 1.0, "m/s per frame")
        dh = np.abs((heading_g[1:] - heading_g[:-1] + np.pi) % (2 * np.pi) - np.pi)
        hlimit = TURN_RATE * dts_g[:, None] * 1.5
        for f, j in zip(*np.nonzero(dh > hlimit)):
            add("heading_snap", f + 1, [j], dh[f, j], hlimit[f, 0], "rad per frame")
        recover = down_g[:-1] & ~down_g[1:] & (speed_g[1:] > 3.0)
        for f, j in zip(*np.nonzero(recover)):
            add("instant_recovery_at_speed", f + 1, [j], speed[f + 1, j], 3.0, "m/s")

    # body overlap: deeper than half the combined radius is clipping
    half = 0.5 * (radius[:, None] + radius[None, :])
    for f, j, k in zip(*np.nonzero((-gap > half[None]) & (idx[:, None] > idx[None, :])[None])):
        kind = "overlap_with_downed_player" if (down[f, j] or down[f, k]) else "body_clipping"
        add(kind, f, [j, k], -gap[f, j, k], half[j, k], "m penetration")

    # contact events between players who are apart
    for e in events:
        spec = CONTACT_EVENTS.get(e.get("type"))
        if not spec:
            continue
        a, b = actor_id(e, spec[0], aliases), actor_id(e, spec[1], aliases)
        if a is None or b is None or a == b:
            continue
        f = frame_at(e["t"])
        g = min(gap[max(0, f - 1):f + 2, a, b])
        if g > spec[2]:
            kind = "collision_at_distance" if e["type"] == "hit" else "contact_event_at_distance"
            add(kind, f, [a, b], g, spec[2], "m edge gap", event=e["type"])

    # engaged blocks held apart
    engaged = {}
    for e in sorted(events, key=lambda e: e.get("t", 0)):
        if e.get("type") in ("block_engage", "block_release"):
            a, b = actor_id(e, "blocker_id", aliases), actor_id(e, "defender_id", aliases)
            if a is None or b is None:
                continue
            f = frame_at(e["t"])
            if e["type"] == "block_engage":
                engaged[(a, b)] = f
            elif (a, b) in engaged:
                start = engaged.pop((a, b))
                _held_apart(gap[start:f + 1, a, b], start, a, b, hz, add)
    for (a, b), start in engaged.items():
        _held_apart(gap[start:, a, b], start, a, b, hz, add)

    # ball
    carriers = has_ball.sum(axis=1)
    for f in np.nonzero(carriers > 1)[0]:
        add("multiple_carriers", f, list(np.nonzero(has_ball[f])[0]), carriers[f], 1, "carriers")
    for f in np.nonzero(carriers[:G_T] == 1)[0]:   # the last frame is the dead-ball spot
        j = int(np.argmax(has_ball[f]))
        off = np.linalg.norm(ball[f, :2] - pos[f, j])
        if off > 1.0:
            add("ball_away_from_carrier", f, [j], off, 1.0, "m")
    for f in np.nonzero(ball[:, 2] < -0.05)[0]:
        add("ball_below_ground", f, [], ball[f, 2], -0.05, "m")
    if G_T >= 3:
        ball_g = ball[:G_T]
        bstep = np.linalg.norm(ball_g[1:] - ball_g[:-1], axis=1) / dts[:G_T - 1]
        for f in np.nonzero(bstep > 40)[0]:
            add("ball_jump", f + 1, [], bstep[f], 40, "m/s")
        event_frames = set()
        for e in events:
            if e.get("type") in ACQUIRE | RELEASE | {"pass_deflected", "pass_body_tip", "catch_contest"}:
                f0 = frame_at(e["t"])
                event_frames.update(range(f0 - 2, f0 + 3))
        bv = (ball_g[1:] - ball_g[:-1]) / dts[:G_T - 1, None]
        vel = (bv[1:] + bv[:-1]) / 2
        bdt = dts[:G_T - 1]
        acc = (bv[1:] - bv[:-1]) / ((bdt[1:] + bdt[:-1]) / 2)[:, None]
        for i in range(len(acc)):
            f = i + 1
            if carriers[f - 1] or carriers[f] or carriers[f + 1] or f in event_frames:
                continue
            if min(ball_g[f - 1, 2], ball_g[f, 2], ball_g[f + 1, 2]) < 0.25:
                continue
            v = np.linalg.norm(vel[i])
            residual = acc[i] + np.array([0, 0, G])
            bound = K_DRAG_MAX * v * v * 1.3 + 2.0
            if np.linalg.norm(residual) > bound:
                add("ball_flight_not_ballistic", f, [], np.linalg.norm(residual), bound, "m/s^2 non-gravity")

    # the dead-ball spot must be a point the carried ball actually reached (forward progress)
    direction = (data["input"].get("situation") or {}).get("offense_direction") or 1
    whistle = [e for e in events if e.get("type") == "whistle" and isinstance(e.get("ball_spot"), dict)]
    if whistle and G_T >= 1 and carriers[G_T - 1] == 1:
        spot = whistle[-1]["ball_spot"]
        carried = np.nonzero(carriers[:G_T] == 1)[0]
        reached = max(direction * frames[f, 6 * n] for f in carried)
        beyond = direction * spot["x"] - reached
        if beyond > 0.5:
            add("spot_beyond_forward_progress", G_T - 1, [int(np.argmax(has_ball[G_T - 1]))], beyond, 0.5,
                "yards past the furthest ball position", reason=whistle[-1].get("reason"))

    # possession changes
    by_frame = collections.defaultdict(list)
    for e in events:
        if "t" in e:
            by_frame[frame_at(e["t"])].append(e)

    def nearby(f, kinds, span=3):
        return [e for g in range(f - span, f + span + 1) for e in by_frame.get(g, []) if e.get("type") in kinds]

    holder = [int(np.argmax(has_ball[f])) if carriers[f] == 1 else None for f in range(T)]
    for f in range(1, T):
        a, b = holder[f - 1], holder[f]
        if a == b or carriers[f] > 1 or carriers[f - 1] > 1:
            continue
        if b is not None:
            acquired = nearby(f, ACQUIRE)
            if not acquired:
                add("unexplained_possession_change", f, [j for j in (a, b) if j is not None], 0, 1, "matching events",
                    change=f"{roster[a]['id'] if a is not None else 'none'} -> {roster[b]['id']}")
            if a is not None:
                d = np.linalg.norm(pos[f, a] - pos[f, b]) - radius[a] - radius[b]
                if d > ARM:
                    add("possession_change_at_distance", f, [a, b], d, ARM, "m edge gap")
            else:
                reach = np.linalg.norm(ball[f - 1, :2] - pos[f, b])
                if reach > 2.0:
                    add("acquisition_beyond_reach", f, [b], reach, 2.0, "m ball to body")
        elif a is not None and not nearby(f, RELEASE):
            add("unexplained_possession_change", f, [a], 0, 1, "matching events", change=f"{roster[a]['id']} -> none")
    formats = [{"issue": "final frame recorded at the whistle; frames carry no timestamps", "frames": T}]
    if shift:
        formats.append({"issue": "event clock starts at the snap, frames start at pre-snap motion; trajectory t0 is 0",
                        "offset_s": round(shift, 4)})
    return episodes(findings, hz), formats


def episodes(findings: list[dict], hz: float) -> list[dict]:
    """Merge per-frame findings of one defect on the same players into episodes (frames within 2 of each other)."""
    findings.sort(key=lambda x: (x["defect"], x["players"], x["frame"]))
    merged: list[dict] = []
    for x in findings:
        last = merged[-1] if merged else None
        if (last and last["defect"] == x["defect"] and last["players"] == x["players"]
                and x["frame"] - last["last_frame"] <= 2 and "event" not in x):
            last["last_frame"] = x["frame"]
            last["frames_affected"] = last.get("frames_affected", 1) + 1
            if abs(x["measured"] - x["limit"]) > abs(last["measured"] - last["limit"]):
                last.update(frame=x["frame"], time_s=x["time_s"], measured=x["measured"])
            continue
        x = dict(x, first_frame=x["frame"], last_frame=x["frame"])
        merged.append(x)
    for x in merged:
        x["duration_s"] = x.get("duration_s", round((x["last_frame"] - x["first_frame"] + 1) / hz, 4))
    return merged


def _held_apart(gaps, start, a, b, hz, add):
    """Flag an engaged pair whose edge gap exceeds arm extension: brief is soft, over 0.3 s is hard."""
    run = 0
    worst = (0.0, start)
    for i, g in enumerate(list(gaps) + [-1]):
        if g > ARM:
            run += 1
            if g > worst[0]:
                worst = (g, start + i)
            continue
        if run:
            kind = "block_held_at_distance" if run / hz > 0.3 else "block_gap_brief"
            add(kind, worst[1], [a, b], worst[0], ARM, "m edge gap", duration_s=round(run / hz, 3))
        run = 0
        worst = (0.0, start)


def main() -> int:
    manifest = json.loads((ROOT / "coverage.json").read_text())
    OUT.mkdir(exist_ok=True)
    rows = []
    all_findings = []
    for row in manifest["rows"]:
        out = {k: row.get(k) for k in ("engine", "revision", "play", "family", "seed", "path", "sha256", "frames")}
        out["outcome"] = row.get("outcome")
        if "path" not in row:
            out["classification"] = row["status"]
            out["reason"] = (row.get("error") or "").splitlines()[0] if row.get("error") else None
            rows.append(out)
            continue
        out["replay"] = row["path"] + ".gz"   # the published replays are gzip-compressed
        found, formats = audit(row)
        out["replay_format_issues"] = formats
        for x in found:
            x.update(engine=row["engine"], play=row["play"], family=row["family"], seed=row["seed"],
                     replay=row["path"] + ".gz", viewer=f"viewer.html?engine={row['engine']}&play={row['play']}"
                                                 f"&seed={row['seed']}&frame={x['frame']}")
        hard = [x for x in found if x["severity"] == "hard"]
        out["classification"] = ("movement fail" if hard else "requires visual inspection" if found
                                 else "movement pass")
        out["checks"] = "automated"
        out["defects"] = dict(collections.Counter(x["defect"] for x in found))
        rows.append(out)
        all_findings.extend(found)
        print(row["engine"], row["play"], row["seed"], out["classification"], out["defects"], flush=True)
    (OUT / "coverage-matrix.json").write_text(json.dumps({
        "plays": manifest["plays"], "seeds": manifest["seeds"], "engines": manifest["engines"],
        "configuration": manifest["configuration"], "rows": rows}, indent=1))
    with open(OUT / "findings.jsonl", "w") as fh:
        for x in all_findings:
            fh.write(json.dumps(x) + "\n")
    print("rows", len(rows), "findings", len(all_findings))
    return 0


if __name__ == "__main__":
    sys.exit(main())
