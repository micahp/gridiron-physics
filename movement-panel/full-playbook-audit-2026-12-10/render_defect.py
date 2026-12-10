#!/usr/bin/env python3
"""Draw the frames around one finding (bodies to scale, ball, carrier) for visual inspection."""
import gzip, json, os, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle
from movement_audit import physique, YD

def render(replay, frames, focus, out, title):
    d = json.load(open(replay) if os.path.exists(replay) else gzip.open(replay if replay.endswith(".gz") else replay + ".gz", "rt"))
    t = d["result"]["trajectory"]; fr = np.array(t["frames"]); ro = t["roster"]
    prof = d["input"].get("player_profiles") or {}
    fig, axes = plt.subplots(1, len(frames), figsize=(4.2 * len(frames), 4.4))
    ids = [i for i, p in enumerate(ro) if p["slot"] in focus]
    if ids:
        cx = np.mean([fr[frames[0], 6 * i] for i in ids]); cy = np.mean([fr[frames[0], 6 * i + 1] for i in ids])
    else:  # ball findings: centre on the ball
        cx, cy = fr[frames[1], 132], fr[frames[1], 133]
    for ax, f in zip(np.atleast_1d(axes), frames):
        for i, p in enumerate(ro):
            r = physique(p["slot"], prof.get(p["id"], {}))[0] / YD
            x, y = fr[f, 6 * i], fr[f, 6 * i + 1]
            col = "#2862b2" if p["team"] == "O" else "#ba4335"
            ax.add_patch(Circle((x, y), r, color=col, alpha=0.45 if p["slot"] not in focus else 0.8, lw=0))
            if abs(x - cx) < 4 and abs(y - cy) < 4:
                ax.text(x, y + r + 0.05, p["slot"], fontsize=7, ha="center")
            if fr[f, 6 * i + 5] > 0.5:
                ax.add_patch(Circle((x, y), r * 1.25, fill=False, color="black", lw=1))
        ax.plot(fr[f, 132], fr[f, 133], "o", color="#9b5e08", ms=5)
        ax.set_xlim(cx - 4, cx + 4); ax.set_ylim(cy - 4, cy + 4); ax.set_aspect("equal")
        ax.set_title(f"frame {f}  t={f / 30:.2f}s  ball z={fr[f, 134]:.2f}", fontsize=8)
    fig.suptitle(title, fontsize=9); fig.tight_layout(); fig.savefig(out, dpi=90); plt.close(fig)

if __name__ == "__main__":
    spec = json.loads(sys.argv[1])
    render(spec["replay"], spec["frames"], spec["focus"], spec["out"], spec["title"])
