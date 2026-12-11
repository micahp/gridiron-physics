# Player AI — visual inventory

Current autonomous candidate, 2026-12-11, `75e45fe`; the tackle, block, gap-fit and pursuit cells of ten diagrams (C, OT, OG, TE, WR, edge, DT/NT, LB, CB/NB, S) were updated at `ed2301c` after the G5 grader corrections and pursuit recheck. Cells for OT, OG, C, TE, edge, DT/NT, WR, RB, CB/NB and LB also show the [obstruction inventory](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md#obstruction-inventory-2026-12-11-g5) finding (players keep pushing into bodies they are not blocking). At `90b1619`, cells for OG, C, OT, DT/NT, edge, LB and S also show the [whole-play zone-blitz findings](WHOLE-PLAY-AUDIT-DESIGN-2026-12-11.md#7-play-understanding-versus-ball-tracking-zone-blitz-seed-7-2026-12-11): line players keep pass rules after a catch they did not see, and LB and S revert to zone when the ball is hidden. At `968679b` (R1 candidate, not promoted) the LB and S cells show that a seen carrier is kept while his body is in view; the other cells are unchanged by R1. The [interaction layers](../diagrams/interaction-layers.svg) diagram separates target selection, path feasibility, physical engagement and recovery across roles; the mechanism A patches are not implemented, so no cell changes. What each role does now, not a proposed feature list. Shared-role controllers are grouped, with position-specific duties called out. Source-based assessment and existing evidence only; no new runtime qualification. Assigned behavior is described by default; legacy or admission differences appear when material. See the [technical audit](SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md), [QB cognition](QB-COGNITION-INVENTORY-2026-12-10.md), [QB experiments](QB-AIM-EXPERIMENTS-2026-12-10.md), [Liquid AI sweep](LIQUID-AI-REMAINING-COMPONENT-SWEEP-2026-11-28.md), and G5 evidence ([first pass](../evidence/position-eval-2026-12-11/inventory-6c57c2b.json), [after corrections](../evidence/position-eval-2026-12-11/inventory-ed2301c.json)) for source references, scope and test gaps.

**Offense:** [Quarterback](#qb) · [Running back](#rb) · [Fullback](#fb) · [Wide receiver](#wr) · [Tight end](#te) · [Offensive tackle](#ot) · [Offensive guard](#og) · [Center](#c)

**Defense:** [Edge defender](#edge) · [Defensive tackle / nose tackle](#dt-nt) · [Linebacker](#lb) · [Cornerback / nickelback](#cb-nb) · [Safety](#s)

**Special teams:** [Kicker / punter](#kp) · [Long snapper / holder](#ls-holder) · [Kick returner / punt returner](#kr-pr) · [Special-teams coverage / blockers](#st-units)

## Offense

<a id="qb"></a>

![Quarterback AI current capabilities](../diagrams/player-ai/qb.svg)

[Open SVG](../diagrams/player-ai/qb.svg)

<a id="rb"></a>

![Running back AI current capabilities](../diagrams/player-ai/rb.svg)

[Open SVG](../diagrams/player-ai/rb.svg)

<a id="fb"></a>

![Fullback AI current capabilities](../diagrams/player-ai/fb.svg)

[Open SVG](../diagrams/player-ai/fb.svg)

<a id="wr"></a>

![Wide receiver AI current capabilities](../diagrams/player-ai/wr.svg)

[Open SVG](../diagrams/player-ai/wr.svg)

<a id="te"></a>

![Tight end AI current capabilities](../diagrams/player-ai/te.svg)

[Open SVG](../diagrams/player-ai/te.svg)

<a id="ot"></a>

![Offensive tackle AI current capabilities](../diagrams/player-ai/ot.svg)

[Open SVG](../diagrams/player-ai/ot.svg)

<a id="og"></a>

![Offensive guard AI current capabilities](../diagrams/player-ai/og.svg)

[Open SVG](../diagrams/player-ai/og.svg)

<a id="c"></a>

![Center AI current capabilities](../diagrams/player-ai/c.svg)

[Open SVG](../diagrams/player-ai/c.svg)

## Defense

<a id="edge"></a>

![Edge defender AI current capabilities](../diagrams/player-ai/edge.svg)

[Open SVG](../diagrams/player-ai/edge.svg)

<a id="dt-nt"></a>

![Defensive tackle / nose tackle AI current capabilities](../diagrams/player-ai/dt-nt.svg)

[Open SVG](../diagrams/player-ai/dt-nt.svg)

<a id="lb"></a>

![Linebacker AI current capabilities](../diagrams/player-ai/lb.svg)

[Open SVG](../diagrams/player-ai/lb.svg)

<a id="cb-nb"></a>

![Cornerback / nickelback AI current capabilities](../diagrams/player-ai/cb-nb.svg)

[Open SVG](../diagrams/player-ai/cb-nb.svg)

<a id="s"></a>

![Safety AI current capabilities](../diagrams/player-ai/s.svg)

[Open SVG](../diagrams/player-ai/s.svg)

## Special teams

<a id="kp"></a>

![Kicker / punter AI current capabilities](../diagrams/player-ai/kp.svg)

[Open SVG](../diagrams/player-ai/kp.svg)

<a id="ls-holder"></a>

![Long snapper / holder AI current capabilities](../diagrams/player-ai/ls-holder.svg)

[Open SVG](../diagrams/player-ai/ls-holder.svg)

<a id="kr-pr"></a>

![Kick returner / punt returner AI current capabilities](../diagrams/player-ai/kr-pr.svg)

[Open SVG](../diagrams/player-ai/kr-pr.svg)

<a id="st-units"></a>

![Special-teams coverage / blockers AI current capabilities](../diagrams/player-ai/st-units.svg)

[Open SVG](../diagrams/player-ai/st-units.svg)
