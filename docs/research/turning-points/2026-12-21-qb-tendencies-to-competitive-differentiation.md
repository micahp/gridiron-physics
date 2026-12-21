# QB tendencies → competitive differentiation across all 22 players

**Turning point:** 2026-12-21 · **Recorded:** 2026-12-21 · **Status:** owner design decision and research hypotheses; not a validated gameplay change.

[All turning points](README.md) · [QB optimization → all-22 priorities](2026-12-11-01-qb-optimization-to-system-priority.md) · [Full-game regression quarantine](2026-12-01-component-passes-to-full-game-quarantine.md)

**Before:** Fixing the left-edge pass-protection assignment exposed a clean-pocket QB who could keep reading until the simulation cap. A natural next step was to define scramble versus throwaway decisions and how defenses respond to mobile quarterbacks.

**After:** The objective is not to make every player or coordinator behave like an elite one. Universal football capabilities and sound engine mechanics must coexist with distinct coaching quality, collective execution, individual skills, player tendencies, opponent counterplay and situational opportunities. Improving one position must not erase competitive differences across the whole game.

![Illustrative aggressive pass rush compared with containment and a quarterback spy](2026-12-21-qb-containment-and-counterplay.svg)

## What changed our understanding

The Dec 19 Texas Tech–Miami CFP pregame discussion contrasted Thomas Castellanos and Will Hammond. Miami coach Mario Cristobal discussed disciplined rush lanes, preventing edge rushers from overshooting the pocket, maintaining coverage during extended plays, and the tradeoff between a QB spy and an extra coverage defender. He acknowledged both quarterback-specific offensive tendencies and the need to prepare for tendency breakers. This is an illustrative coaching case, not proof that Miami executed any particular call or that other teams would make identical adjustments.

Pregame reporting described Castellanos with 1,565 passing yards, 20 passing TDs, three interceptions and 500 rushing yards; Hammond with 1,570, six, six and 110 respectively. Different opportunities, opponents, designed runs, sacks and game contexts mean these totals do not identify individual scramble tendencies. The discussion motivates a hypothesis: switching the quarterback can alter the offensive play menu, defensive calls, pass-rush responsibilities, coverage allocation and receiver opportunities even before a throw or scramble occurs.

The [LP pass-protection audit at ed4dd1ab](https://github.com/micahp/legendarypicks/blob/ed4dd1ab92d5b36f44f801cc5f098427bb482f40/docs/evidence/week14-admitted-arms-2026-12-19/pass-protection/README.md) reported that nearly every unblocked rusher in its fixed-front cohort was LEDGE. The subsequent agent report described a local candidate (3e1ce88) that changed blocker priority and exposed a clean-pocket time-cap failure; that candidate and its reported five-play result were not independently reproduced at this decision. The baseline source at [52497a45](https://github.com/micahp/gridiron-physics/blob/52497a455d962cfee9dd17c206b2f26b01ac0521/engine/autonomous/passing.js#L695-L704) ranks assigned threats by proximity in overlapping protection areas. The [QB branch](https://github.com/micahp/gridiron-physics/blob/52497a455d962cfee9dd17c206b2f26b01ac0521/engine/autonomous/passing.js#L1278-L1293) returns without an alternative decision when pressure is absent. Repairing those paths is a correctness question, not permission to guarantee successful blocks, elite QB decisions, sacks or defensive stops.

## Decision and consequence

**Every position needs the fundamental capabilities of that position. The ability to recognize, select, coordinate and execute those capabilities differentiates the best from the worst.** Apply this to offensive and defensive players, coordinators and special teams.

| Level | Owns | Legitimate variation |
|---|---|---|
| Coaching | Pre-snap matchup, personnel, play menu, assignments, risk policy, in-game adjustments | Scouting quality, situational strategy, tendency recognition, counterpunches |
| Collective execution | complementary lanes, protection exchanges, coverage handoffs and support | assignment mastery, communication, discipline, recovery from a teammate's mistake |
| Individual decision | delivered observations, local options, timing and choice | recognition, awareness, personal tendencies and situational judgment |
| Individual execution | feasible movement, technique, contact, release and acquisition | athletic and football ratings, fatigue or other already-supported state, opponent matchup |
| Rules and physics | neutral physical and legal resolution | no team-specific outcome bonuses or artificial handicaps |

Strong coaching with weak personnel can produce correct assignments and lost matchups; weak coaching with strong personnel can produce a poor call rescued by exceptional execution. Strong coaching and strong players can still lose to effective counterplay. Weak teams can make good decisions. No combination guarantees an outcome.

**QB example:** distinguish a designed run, pressure escape while retaining passing intent, a true commitment to run, a scramble-drill pass, a legal throwaway and a sack. A clean pocket does not imply that any safe passing window remains; evaluate route development, delivered coverage information, available escape lanes, QB capabilities, down/distance, score/clock and legal options. Coaching shapes instructions and risk priorities; player tendencies shape choices; ratings and physics determine what can be achieved. Do not universally force a three-second throwaway, force a scramble, make a rating an outcome probability, or let the QB know unseen defender positions. The existing time cap is an engine failure detector, not a football decision.

**Defensive example:** a mobile quarterback may motivate contain, a spy or different pressure/coverage rules; each has opportunity costs. A spy consumes a real player who would otherwise have another assignment. Players can fail to recognize, maintain or execute lanes, and superior opposing players may defeat good assignments. Preserve legitimate free rushers, stunts, help blocks, overloads and missed tackles; fix accidental assignment duplication without forcing one-to-one coverage or zero free rushers.

**Competition level:** share the core football capabilities, causal interactions and applicable rules. Test differences in college and NFL personnel/rating distributions, scheme variety, coaching, experience, assignment consistency, roster depth and matchup disparities rather than introducing an arbitrary league-wide skill multiplier. These are hypotheses about distributions, not measured parameters or proof that every college team is weaker. Do not create separate mechanics merely to reproduce different aggregate rates.

## Research and anti-regression plan

Observe choices conditional on opportunities, not merely raw output frequencies. Contrast clean versus pressured pockets, interior versus edge pressure, man versus zone, short versus long yardage, red-zone versus open field, clock/score, escape lane and spy availability, and outside-pocket pass-versus-run decisions. Account for called protection/route, designed run, opposing personnel and QB/coach changes. Distinguish reported pressure labels from what the actor could perceive at decision time.

Public nflverse PBP and FTN charting provide dropback/scramble, throwaway, outside-pocket, read thrown, blitz/rusher count, QB-fault sack and game context; join existing BDB tracking by verified IDs where available. Scramble-drill throws are not statistical rushing scrambles. Track feasible opportunities and missingness, and use only pre-decision inputs. Fit a simple situation-only baseline before testing QB-specific, coaching or interaction effects, with held-out games/seasons, uncertainty and controls for scheme, teammates, opponents and role selection. Do not interpret observational associations as causal player/coach effects; small samples need pooling or abstention. No new parameter or trait without meaningful held-out benefit.

For a focused repair, reuse the existing role and full-game regression gates; select the smallest relevant matched panel, not a new mandatory large suite:

| Controlled contrast | Check before and after |
|---|---|
| Same call, different blocking/rushing or QB ratings | Legitimate physical/recognition advantages remain; trace opportunity, contact, shed and feasible escape |
| Same players, alternate contain/rush/spy assignments | Real resource tradeoff and plausible counterplay; no extra invisible defender |
| Same personnel, different coaching policies | Different legal calls or assignments in response to live matchup and game state; no direct outcome adjustment |
| Clean versus pressure; mobile versus less-mobile QB | Delivered options and legal decisions differ where warranted; neither arm is scripted to succeed |
| Balanced versus overloaded protection, stunts and help | Preserve valid assignment exchanges, unblocked threats and teammate coordination |
| Mirrored plays and opponent substitutions | No unexplained side bias; both sides adapt via supported responsibilities |
| Contrasting roster/league populations, if data support them | Preserve rating and coaching differentiation; evaluate contextual outcomes without league-specific bonuses |

Freeze actual call bytes, roster/ratings, seed, engine configuration and rules for paired controls; trace first divergence through decision, movement/contact, legal event and LP result. Grade controllable role responsibilities separately from contested execution and downstream outcomes. Review real full-play and applicable playable/headless paths; preserve original changed-behavior witnesses. Stop when the specific defect is corrected with no material loss of legitimate variability or existing gate failures. Wider research and promotion require separate justification and existing admission gates. No new model, forced outcome, production repin or broad QB work is authorized here.

## Reusable lesson

Fix broken capabilities, not imperfect players. Do not treat elite tactical knowledge as a universal policy or raw success rates as target coefficients. Make the opponent change the actual opportunities and costs through legal assignments, decisions and physical interactions. A QB substitution should change how a game can be played, not merely the efficiency of executing the same plan.

## Evidence limits and sources

- [College GameDay pregame segment, Dec 19](https://www.youtube.com/watch?v=4kUn6CZjgmk) — identified segment, full spoken transcript not verified.
- [Miami's official pregame preview](https://miamihurricanes.com/news/2026/12/19/no-7-miami-set-to-host-texas-tech-in-college-football-playoff-opener) and [Cristobal's Dec 8 comments on rush lanes and spying](https://www.on3.com/sites/red-raider-sports/news/miamis-mario-cristobal-on-thomas-castellanos-joey-mcguire-and-hosting-texas-tech-in-the-college-football-playoff/) — documented preparation, not measured coaching coefficients.
- [Pregame QB statistics, Dec 19](https://www.newstribune.com/news/2026/dec/19/heavy-drama-hovers-as-no-10-texas-tech-no-7-miami-prepare-for-cfp-opener/) — descriptive only.
- [PFF scrambling study](https://www.pff.com/news/nfl-data-study-components-quarterback-play-scrambling) and [2022 pressure versus clean-pocket analysis](https://www.theringer.com/2022/10/25/nfl/indianapolis-colts-sam-ehlinger-matt-ryan-scrambling) — historical samples and different scramble definitions; reported clean-pocket scrambling 2.8% vs pressure 7.7%, throwaway 1.3% vs 9.7%, not universal targets.
- [nflverse PBP](https://nflreadr.nflverse.com/articles/dictionary_pbp.html), [FTN charting dictionary](https://nflreadr.nflverse.com/articles/dictionary_ftn_charting.html) and [FTN data access/license](https://nflreadr.nflverse.com/reference/load_ftn_charting.html). Attribute FTN data via nflverse if used.
- [Existing mechanism-first evaluation](../FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md#mechanism-first-situation-conditioned-evaluation--2026-12-20). This case documents design reasoning, not newly executed tests, validated tendencies, or the completion of a repair. Research cost is unmeasured.
