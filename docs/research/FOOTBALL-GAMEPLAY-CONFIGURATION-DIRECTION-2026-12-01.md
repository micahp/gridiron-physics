# Football gameplay profiles

> **2026-12-01 rollback:** Main executable tree is restored to ordinary engine `2e8b5a5c`. The complete rejected candidate is preserved at `archive/rejected-main-2026-12-01` (`8e5e02b8`). Later capability claims, test commands, and proposed configuration changes below refer to archived research, not the restored runtime. No promotion until matched full games and compatibility gates pass; LV 97–CLE 6 (seed 300025) is a reported rejection witness, not a verified trace diagnosis.


**Current decision:** only ordinary `2e8b5a5c` is eligible as the active default. All other engines and proposed QB presets are quarantined research controls. Main's prior recommendation is withdrawn; full-game scoring gates take precedence over play-level improvements. [Regression isolation plan](FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md).

Our goal is accessible, readable football with meaningful player interactions. Madden '95, Madden 64 and real football are references, not destinations.

## A — Boom-or-bust passing

![Ordinary 2e8b5a5c: 0.39 rushing yards per carry, 26.7% pass completion proxy, zero sacks](../diagrams/gameplay-ordinary.svg)

**How it would feel.** Running would be frustrating. Players would likely abandon the ground game and rely on occasional explosive passes. Quarterbacks would feel unusually protected from sacks, but unreliable at delivering completions.

Its positional target distribution is relatively believable. Its underlying interactions discourage balanced football: 76% of designed runs lose yards, and WR2 receives half of all targets.

**Disposition:** retain the fast historical control, not its defective mechanics.

---

## B — Exaggerated arcade running

![Exact 0fb22006: 19.92 rushing yards per carry, 20% rushing touchdown rate, 29.5% pass completion proxy](../diagrams/gameplay-exact.svg)

**How it would feel.** Initially exciting, with frequent breakaway runs. Players would soon discover that handing off repeatedly is more rewarding than developing a passing strategy.

Defense would feel powerless against running and disproportionately effective against intermediate passing. This is an exploitable arcade game rather than balanced retro football.

**Disposition:** preserve exact-placement correctness and the pre-contact-repair control. Do not preserve weak tackling as a game setting.

---

## C — Run-first, difficult passing

![Contact repair 80f0f545: 5.94 rushing yards per carry, 29.0% pass completion proxy, 9.1% sack rate proxy](../diagrams/gameplay-contact.svg)

**How it would feel.** Tacklers prevent automatic breakaways and the running game generally produces useful gains. Passing would feel difficult, with a collapsing pocket and unreliable intermediate throws.

Players would build an offense around runs and selective deep shots. Every designed run still gains yards, so running remains too dependable.

**Disposition:** keep the contact repair in the shared engine; retain ordinal progression as a research control.

---

## D — More accessible, balanced offense

![Main 992b2ace: 5.94 rushing yards per carry, 50.9% pass completion proxy, 6.5% sack rate proxy](../diagrams/gameplay-main.svg)

**How it would feel.** Running, short passing and intermediate passing are all more viable. Sacks, interceptions and fumbles create risk. Players would have more reasons to use different offensive concepts.

The QB still favors the TE and WR3 (90.9% of targets), no designed run loses yards, and all four-verticals calls contain penalty-related events. If those flags are accepted, vertical passing could become frustrating.

**Disposition:** leading development baseline, not a finished game.

---

## Our three reference points

| Reference | What we want to learn |
|---|---|
| **Madden NFL '95** (1994) | Accessible controls, readable outcomes and uncomplicated play selection. |
| **Madden Football 64** (1997) | More developed pockets, running lanes, timing and player interactions. |
| **Real football** | Meaningful opposition, rating differences, credible statistical relationships and understandable consequences. |

**Our target:** running is rewarding without being automatic; passing rewards recognition, timing and execution; defenders can win individual battles; good players distinguish themselves through their abilities. We can simplify or accelerate play without removing meaningful counterplay.

These are qualitative reference comparisons, not measured Madden statistics or observations of human-controlled gameplay.

## Statistical comparison with real football

These are diagnostic references, not targets we must match. The full comparison, source links and denominators are in the [NFL reference section of the ledger](FOOTBALL-ENGINE-CONFIGURATION-LEDGER-2026-12-01.md#external-nfl-statistical-reference-2026-12-01).

### Rushing vs. real football

![Inside-zone rushing yards per carry: NFL 3.90, ordinary 0.39, exact 19.92, contact repair 5.94, main 5.94](../diagrams/gameplay-nfl-rushing.svg)

Contact repair and main are closest on average, but neither produces a stopped run in the 250-call panel. Ordinary is too easily stopped; exact is excessively explosive. The NFL figure is concept-specific, not a gameplay quota.

### Passing vs. real football

![Passing completion rate: NFL 65.3%, ordinary 26.7%, exact 29.5%, contact repair 29.0%, main 50.9%](../diagrams/gameplay-nfl-completion.svg)

Main is closest to broad NFL completion and sack benchmarks. A mixed synthetic concept panel is not the same as NFL playcalling or accepted-play statistics.

### Player usage vs. real football

![Positional target shares: NFL 59.6% WR, 22.8% TE, 17.6% RB; ordinary 67.8% WR, 16.9% TE, 15.3% RB; exact 80.9% WR, 19.1% TE, 0% RB; contact 81.0% WR, 18.9% TE, 0.2% RB; main 58.7% WR, 36.8% TE, 4.6% RB](../diagrams/gameplay-nfl-target-share.svg)

Ordinary has the more plausible overall positional allocation; main shifts targets toward TE and away from RB. The fixed play diagrams may contribute to the difference.

**Unresolved:** main emits penalty-related events on all 250 four-verticals calls. Actual accepted penalties, official statistics and matched real-game situations remain unverified.

## Archived experiment — one engine, three proposed configurations

![Shared football engine with ordinal 75% lead, observed 75% lead, and observed 100% lead](../diagrams/gameplay-configurations.svg)

| Configuration | Purpose |
|---|---|
| `gameplay-v1-ordinal-control` | Historical contact-repaired QB read control |
| `gameplay-v1-observed-short-lead` | Isolate changes to QB reads |
| `gameplay-v1-observed-full-lead` | Rejected main-like research arm; not the active default |

The middle configuration separates improvements in QB decisions from improvements in ball placement. All three share physics, contact, rules and ratings. Broken tackling, missing sacks and incorrect officiating are defects, not configuration choices.

### Historical implementation status (not active)

The [configuration branch at 5622ce76](https://github.com/micahp/gridiron-physics/tree/5622ce766593f3e2a7733909885bb18e1779bc61) passed [32 matched parity fixtures and server/CLI tests](https://github.com/micahp/gridiron-physics/actions/runs/46673155450). The branch is not merged into main; LP has not been repinned.

```bash
GRIDIRON_GAMEPLAY_PROFILE=gameplay-v1-observed-short-lead \
node engine/autonomous/slc-server.js
```

Current work is the full-game scoring regression investigation. Do not merge or enable these presets before qualification.

## Evidence and limitations

The profiles describe **inferred autonomous game feel** from 1,000 matched calls per engine, not observed human-controlled gameplay. The panel uses four equally weighted concepts, second-and-six near midfield and fixed slot ratings. *Completion and sack rates are event-based proxies; yardage includes signed final placement, and flags are not necessarily accepted penalties.*

[Full engine comparison ledger](FOOTBALL-ENGINE-CONFIGURATION-LEDGER-2026-12-01.md) · [Evaluation methodology](FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md) · [4,000-call benchmark](https://github.com/micahp/gridiron-physics/actions/runs/46670565646)

<details>
<summary>Full original gameplay profiles, reference notes and configuration rationale</summary>

### Product objective

Build a Madden-style playable football engine with autonomous execution, not a copy of any one game or a literal NFL simulator. Madden NFL '95 (1994, Genesis) is a reference for accessible controls, readable play outcomes, and repeatable playcalling; Madden Football 64 (1997, N64) is the nearer reference for line play, pockets, holes, contact, and timing-dependent action. Real football supplies plausible relationships and statistical context. None is the intended endpoint. Faster or simpler live play may be desirable, but meaningful choices, opposition, ratings, possession, legal rules and causal interactions must survive. Do not equate wall-clock engine latency with on-field game speed.

References: [Madden '95 retrospective](https://sportsvideogamereviews.com/genesis/madden-nfl-95/), [Sega-16 series retrospective](https://www.sega-16.com/2012/01/sega-ages-john-madden-football/), [Madden 64 contemporary GameSpot review](https://www.gamespot.com/reviews/madden-football-64-review/1900-2544696/), [Madden 64 line-play retrospective](https://sportsvideogamereviews.com/n64/madden-64/). These are qualitative accounts, not measurements of EA mechanics. No emulator was executed for this document. See [engine configuration ledger](FOOTBALL-ENGINE-CONFIGURATION-LEDGER-2026-12-01.md) for measured outcomes and NFL source links, and [evaluation methodology](FOOTBALL-EVALUATION-METHODOLOGY-2026-11-29.md) for authoritative acceptance boundaries.

### Four game identities, if these exact engines were used

The descriptions below are **predicted autonomous game feel**, based on 1,000 matched calls per checkpoint (250 per concept, synthetic second-and-six near midfield, one personnel package and fixed slot ratings). They are not observations of human-controlled play, animation, full games, different teams or measured opponent AI. Raw placement gains include returns; catch events and flag events precede officiating; reported first-down gains exclude flagged plays and touchdowns. No TDs/catches are forced or desired per-play. The purpose is to expose tradeoffs, not to score a fixed weighted realism objective.

#### A — ordinary 2e8b5a5c: stalled running, boom-or-bust passing

Running feels like a trap: 190/250 inside-zone plays lose yards, 0 score and the average is 0.39 yards, so repeatedly calling the intended bread-and-butter run is punishing. A coach or player would likely abandon it, even when a schematic run advantage exists. Passing is low-reliability but occasionally explosive: 199 catches in 745 recorded throws including throwaways, 26 offensive TDs, 13 interceptions and no sacks across 745 valid called passes. Short throws often feel unrewarding while vertical gains and occasional TDs dominate memorable successes. The absence of sacks undermines the threat of a collapsing pocket, even though the QB may still feel pressure or make poor choices. Receiver usage would feel more varied across position groups than the other controls (RB 15.3%, TE 16.9%, WR 67.8%), but WR2 receives half of all targets and WR1 receives none. One offensive fumble and 14 final-possession turnovers suggest relatively rare ball-security consequences in this particular panel. Five calls fail structural checks. Execution is fast (6.41 ms/call), not evidence that on-field movement is quicker. Compared with '95, it risks encouraging a repetitive deep-ball exploit rather than approachable play selection; compared with 64, it lacks useful holes and a credible sack threat. Against real football, the run and passing efficiency are far too low and positional allocation is relatively plausible. Preserve as fast historical rollback and negative control; do not adopt its defective mechanics as a permanent style.

#### B — exact-placement 0fb22006: breakaway rushing, unreliable passing

Running would dominate: every one of 250 inside-zone attempts gains yards, averaging 19.92, and 50 score. Even when a player simply calls the same run, the defense rarely has a meaningful answer. This resembles an arcade exploit, not the satisfying simplified running of a balanced retro game. Passing feels much less reliable: 198 catches on 671 recorded throws, 79 sacks (all on curls) and a near-zero curls average; the user is incentivized to avoid intermediate concepts and simply hand off. WR2 receives 57.6% of targets, RB zero. Three offensive fumbles, two lost, and 12 final-possession turnovers offer some consequences but cannot compensate for the runaway run offense. 61 offensive TDs, five defensive TDs; 1,000 structurally clean results. Exact legal placement is a correctness capability, not the cause of the running behavior (ordinary and exact-marked matched calls reproduced the run regression). Against '95 and 64 it would be an exaggerated, easily exploited run-heavy game; against real inside-zone average 3.90 it is far too explosive. Retain exact-placement legality and the pre-contact repair control; do not make weak contact/recognition a supported game setting.

#### C — contact repair 80f0f545: grind-it-out running, difficult pocket passing

The running experience becomes closer to a conventional football game. Average inside-zone gain is 5.94 and only four touchdowns occur, so the automatic breakaways disappear; however every run still gains yards. A player may trust the running game too much because defensive stops at or behind the line are absent. Passing is punishing and predictable: 198 catches on 682 recorded throws, 68 sacks (all curls), intermediate curls average 0.38 yards, WR2 receives 57.2% of targets, RB receives one target in 663. Slant-flat and vertical throws sometimes work but failed intermediate passes would encourage a narrower playbook. Four offensive fumbles (two lost), 16 turnover plays and 18 offensive TDs create somewhat more ball-security risk than A. All 1,000 calls reconcile. Compared with '95, running is accessible but passing may feel overly brittle; compared with 64, it has better contact consequences but questionable pocket/read timing and limited counterplay. Real rushing efficiency is nearer the NFL than A/B, though no stopped runs; overall passing remains far below broad NFL context. Preserve the contact improvements as shared baseline; preserve the older ordinal-read/three-quarter-flight lead as a research control, not a recommended hard difficulty.

#### D — main 992b2ace: playable balanced offense with concentrated reads and unresolved officiating

Running is identical in aggregate to C (5.94 yards, four TDs, zero losses), so the game would have steady, reliable ground progress. Passing is much more accessible: 357 catches on 701 recorded throws, 49 sacks and 7.69 yards on curls; slant-flat catches increase from 54 in C to 126. Short/intermediate plays become credible choices rather than traps. This is closer to a game where reads and route timing can matter, although actual human control and causal counterplay are unverified. The QB may feel biased: TE and WR3 get 90.9% of targets, RB 4.6%, WR1 none; target concentration may be the result of authored diagrams, perception or read logic rather than a universally wrong policy. The defense has more turnover opportunities (21 turnover plays, 15 interception events and seven offensive fumbles lost, including overlap). Nine offensive fumbles and one defensive fumble make possession risk more visible in this panel; do not infer a universal loose-ball rate. Only 11 offensive TDs despite many more catches and gains suggests fewer automatic scoring outcomes. Every four-verticals call has an event matching the broad penalty filter, so vertical passing may feel arbitrary or frequently interrupted **if** those flags are accepted; accepted penalties and actual game feel are not verified. All 1,000 reconcile. With 11.02 ms/call it costs more wall time than A. Relative to '95, it has more plausible choice between concepts; relative to 64, it moves toward useful pockets and short/intermediate passing but needs defensive stops, varied viable routes and fair legal contact. Against broad NFL context, completion and sack rates are closer, TE usage is high, RB usage low and stopped runs absent. This is the leading development baseline, not a certified complete game.

### What we want the eventual game to feel like

A normal designed run should be a credible choice, sometimes stopped by correct gap play or losing a block, sometimes gaining useful yards and occasionally breaking away. Good line play should create a visible pocket or lane and losing it should have understandable consequences. A short pass should be a legitimate alternative to a long throw; pressure, route development, receiver skill and defensive leverage should affect it. User choice and ratings should matter even in a simplified fast game. Turnovers, tackles, deflections and penalties should follow visible causes rather than arbitrary gates. A poorly chosen read can fail; an excellent defensive decision may still lose to a better player. No requirement that our game's raw distributions exactly match NFL, Madden '95 or 64. Judge intentional pace separately from contact and strategy.

### Configuration transition, not branch proliferation

Keep one maintained engine and one rules/stat contract. Store historical A/B/C/D SHA references in the ledger for exact replay and rollback; they are not four permanently maintained game variants. Do not restore incorrect geometry, missing sacks, stale contact state, impossible legal placement, noncausal information access or broken accounting as difficulty toggles. Do not introduce an artificial speed multiplier or per-outcome probability slider. Historical split/unified research admission stays explicit; existing physical QB action stays research-only, not an implicit ordinary game switch.

First practical migration: compare C and D on the **same** contact-repaired code. The actual source diff 80f0f545...992b2ace isolates ordinary explicit-read QB readiness/order and receiver lead as distinct mechanisms: commit ae6c8d40 changes ordinal embargo/selection to observed developed windows/utility, and 86a4b220 changes lead from .75 flight to full flight. These make useful bounded alternatives:

| Named version | Ordinary explicit QB read | Receiver lead | Status |
|---|---|---|---|
| gameplay-v1-ordinal-control | Historical ordinal readiness and first usable priority | .75 flight | Research comparison with C |
| gameplay-v1-observed-short-lead | Observed developed route and legal release, utility priority | .75 flight | Isolate read change |
| gameplay-v1-observed-full-lead | Observed developed route and legal release, utility priority | Full flight | D-like candidate, existing behavior default |

Keep all contact, physics, rules, player ratings, output mode and assignments common; no outcome quotas. Use immutable named presets, not unrestricted independent switches. Pin engine commit AND profile ID at session startup; never select a profile per play by seed, outcome or matchup. No explicit profile on unified/lab calls until separately designed. Existing callers without profile preserve behavior. These initial presets are ordinary scrimmage research profiles, not validated full-game modes, and do not change special teams. Old A/B remain exact-SHA controls because the running/contact changes cannot be reproduced by these two knobs. Require actual native outcome/event parity against frozen C/D for corresponding scope, deterministic replay, an independently witnessed intermediate lead arm, no silent fallback, invalid profile rejection and preservation of default behavior. Then investigate 4V flags, run defensive stops, QB receiver opportunity vs selection and role behavior using small matched focused tests. Expand matched configurations only if the additional variation informs a decision. Compare game feel through actual headless trajectories/decision evidence and eventually playable/emulator tests; do not invent Madden measurements.

Separate held-out winner Brier and prop Brier, legal full-game reconciliation and real reference distributions from gameplay acceptance. No LP repin or approval based on this document alone.

</details>
