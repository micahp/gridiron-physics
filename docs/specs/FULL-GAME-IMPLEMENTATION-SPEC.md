# Gridiron Physics Consumer Football Game — Implementation Contract and Asset Acquisition Manifest

This specification is for **the original consumer `play.html` football game only**: repository `micahp/gridiron-physics`, consumer branch `feat/playable-full-game`, draft PR #38, using the original `play.html` experience from commit `b7d750b` as the presentation/product foundation and the current shared Gridiron Physics executors as the authoritative football engine. It explicitly excludes `saturday.html`/Gridiron Saturday/PR #37, excludes treating `playable.html` as the product, excludes `autonomous.html` as the product, and leaves Film Room intact as a separate execution mode. The project handoff makes the same distinction and defines the overriding acceptance criterion as whether a user can launch the game on a phone, play an entire game, win or lose, and play again. (source: project handoff supplied with the research; no public link)

Research date: **December 13, 2026**. PR #38 remains a draft and describes itself as restoring the original `play.html` presentation over the shared engine, with no random CPU-drive scoring and no independent tackling simulation. The PR also explicitly says not to merge until integrated and physical-phone acceptance is demonstrated; it lists simplified rules, absent direct special-teams return/coverage control, unintegrated paired-contact presentation, and unverified mobile performance as known limitations. ([1](<https://github.com/micahp/gridiron-physics/pull/38>), [2](<https://github.com/micahp/gridiron-physics/pull/38/files>))

## Product contract, verified baseline, and architectural boundaries

### Product objective

**REQ-PROD-001 — Product.** Ship a complete offline, single-player exhibition American-football game in `play.html`. The player selects a fictional team, plays a CPU opponent, controls offense and defense, handles special teams, experiences four quarters and overtime when required, receives full audiovisual football presentation, sees a final result and statistics, and can immediately rematch or return to the menu.

**REQ-PROD-002 — Product entry point.** `play.html` is the only consumer-game entry point for this contract. `playable.html` remains a diagnostic/integration test; `autonomous.html` remains an autonomous simulation mode; Film Room remains a reconstruction mode. The repository’s architecture document explicitly defines Film Room, Autonomous and Playable as permanent separate modes sharing mechanics rather than controllers. ([3](<https://github.com/micahp/gridiron-physics/blob/main/AGENTS.md>), [4](<https://github.com/micahp/gridiron-physics/blob/main/docs/research/EXECUTION-MODES-ARCHITECTURE-2026-12-12.md>))

**REQ-PROD-003 — No second football simulation.** Every run, pass, sack, catch, interception, tackle, fumble, recovery, punt, kickoff, return, field goal and try must be decided by the shared Gridiron Physics engine. The consumer game may choose plays, supply human control intent, keep game state and present results; it must not use random tackle rolls, preselected scores, fabricated CPU drives or alternate kinematic collision logic. PR #38 already moves in this direction: its live adapter steps shared run/pass executors and the special-teams engine, while `visual.js` is presentation-only. ([2](<https://github.com/micahp/gridiron-physics/pull/38/files>), [5](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/football.js>), [6](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/visual.js>))

**REQ-PROD-004 — Preserve engine repairs.** The carrier-latch repair already merged into the shared engine must survive integration. The repair changed carrier persistence/invalidation and sharply reduced defenders dropping into coverage during live runs in its 40-play evaluation. ([7](<https://github.com/micahp/gridiron-physics/commit/1fd5568>)) The user reports the stationary-carrier repair exists on `fix/stalled-carrier-fit` but is not yet on main; this research session could not independently retrieve that branch from the public GitHub interface, so that exact branch revision must be integrated only after a normal code review and CI on its final commit. No consumer-game code may reimplement its pursuit rule.

**REQ-PROD-005 — No Legendary Picks changes.** Do not repin, replace or otherwise modify Legendary Picks production simulation dependencies. The repository’s agent guidance treats those production pins and validation gates as separate constraints. ([3](<https://github.com/micahp/gridiron-physics/blob/main/AGENTS.md>))

### What is actually present now

The current consumer branch contains six offensive concepts — Inside Zone, Power Right, Slants, Curls, Verticals and Mesh — and four defensive calls — Man, Zone, Man Blitz and Zone Blitz. The branch includes team selection, a game controller, game state, a live worker adapter, rules, special teams, procedural visual assets and browser/headless tests. ([2](<https://github.com/micahp/gridiron-physics/pull/38/files>), [8](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/game.js>)) Human movement is passed into the engine as desired velocity; the shared engine still owns contact, possession, traction and terminal outcomes. ([5](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/football.js>))

The branch’s rules remain intentionally simplified. Its own implementation record says CPU timeout decisions, direct user kick returns/coverage, full NFL rules and authoritative paired-contact animation integration are absent. ([2](<https://github.com/micahp/gridiron-physics/pull/38/files>)) The current rules source also contains a simplified timed overtime and other approximations that are not sufficient for the product defined here. ([9](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/rules.js>))

The original `b7d750b` prototype is still valuable for **product experience**, not football truth. It had the richer consumer loop, touch controls, game progression, passing, animation and persistent match presentation, but its football outcome loop was independent and included probabilistic tackling. The later project summary says the product-quality direction had already moved away from a downloaded football player toward an internally authored smooth skinned mesh, with football-specific actions and phone-oriented lower-resolution geometry. ([10](<https://github.com/micahp/gridiron-physics/blob/main/docs/research/CONTEXT-SUMMARY-PLAYABLE-GAME-2026-11-18.md>), [11](<https://raw.githubusercontent.com/micahp/gridiron-physics/b7d750b/web/play/game.js>))

### Benchmark interpretation

The benchmark is not “match Madden 26 graphics.” It is “deliver the basic completeness and sensory language that has made football videogames legible for decades.” Madden 64 already combined play calling, player control, commentary, crowd ambience, multiple cameras, instant replay, difficulty levels and contextual football actions despite crude 1997-era visuals; contemporary reviews specifically noted that atmosphere and presentation mattered even when core gameplay was strong. ([12](<https://gamefabrique.com/games/madden-football-64/>), [13](<https://www.gamespot.com/reviews/madden-football-64-review/1900-2544696/>)) NCAA Football 06 added a pregame-show structure specifically to strengthen game-day presentation. ([14](<https://www.gamespot.com/reviews/ncaa-football-06-review/1900-6128857/>), [15](<https://www.gamevortex.com/gamevortex/soft_rev.php/2667>)) Madden 2005 reviews likewise treated menus, stat presentation, replays, cutscenes and commentary as part of the football product rather than decoration. ([16](<https://www.gamespot.com/articles/head-to-head-madden-nfl-2005-vs-espn-nfl-2k5/1100-6104789/>), [17](<https://www.gamespot.com/reviews/madden-nfl-2005-review/1900-6104310/>))

For mobile, the lesson is simplification without removing agency. Apple’s Retro Bowl editorial specifically praises simple drag/swipe controls paired with meaningful football decisions, while EA’s current Madden Mobile onboarding explicitly teaches passing, running, kicking and defending and exposes both simplified and more manual control styles. ([18](<https://apps.apple.com/us/story/id1658601130>), [19](<https://www.ea.com/games/madden-nfl/madden-nfl-mobile/news/madden-nfl-26-mobile-how-to-play>))

### Source-access disclosure

The following were independently inspected through GitHub/web retrieval: `AGENTS.md`, `ROADMAP.md`, execution-modes architecture, Film Room correctness document, playable-game context summary, PR #38 and its changed-file inventory, current consumer `play.html` branch sources including `game.js`, `input.js`, `rules.js`, `football.js`, `visual.js`, `clubs.js`, and the original `b7d750b` sources. ([3](<https://github.com/micahp/gridiron-physics/blob/main/AGENTS.md>), [20](<https://github.com/micahp/gridiron-physics/blob/main/ROADMAP.md>), [10](<https://github.com/micahp/gridiron-physics/blob/main/docs/research/CONTEXT-SUMMARY-PLAYABLE-GAME-2026-11-18.md>), [4](<https://github.com/micahp/gridiron-physics/blob/main/docs/research/EXECUTION-MODES-ARCHITECTURE-2026-12-12.md>), [21](<https://github.com/micahp/gridiron-physics/blob/main/docs/research/FILM-ROOM-PHYSICS-CORRECTNESS-2026-11-30.md>), [2](<https://github.com/micahp/gridiron-physics/pull/38/files>))

`CLAUDE.md`, `SYSTEM-CAPABILITY-AND-INTEGRATION-AUDIT-2026-12-11.md`, and `MOBILE-RELEASE-EVALUATION-2026-12-12.md` were referenced by the project handoff but could not be retrieved successfully through the public web interface in this research session. The same applies to the current contents of `fix/stalled-carrier-fit`. No physical-phone run, local checkout or new test execution was performed in this research task. Therefore this report is a specification and research contract, not a claim that the game currently meets it.

## Complete player experience and presentation specification

### Screen and game-state flow

The consumer state machine is fixed as follows:

`BOOT → TITLE → QUICK_PLAY_TEAM → QUICK_PLAY_OPTIONS → MATCHUP → PREGAME → COIN_TOSS → OPENING_KICK → PLAY_CALL → PRESNAP → LIVE_PLAY → DEAD_BALL → [PLAY_CALL | SCORE_SEQUENCE | CHANGE_POSSESSION | PERIOD_END] → HALFTIME → THIRD_QUARTER_KICK → … → OVERTIME_IF_NEEDED → POSTGAME → [REMATCH | TITLE]`.

No presentation scene is allowed to create or alter football outcome state. A scene may pause input and presentation time, but the game clock and play clock only change through the rules controller.

**REQ-UX-001 — Boot.** Maximum duration 2.0 s after cached first launch and 4.0 s cold launch on the low-end acceptance device. Show black background, centered Gridiron Physics mark, then fade to title. If asset loading exceeds 1.0 s, show `LOADING 37%` beneath the mark; never display a blank canvas.

**REQ-UX-002 — Title.** Copy is exactly:

`GRIDIRON PHYSICS`  
`FOOTBALL, PLAYED FOR REAL.`

Primary button: `QUICK PLAY`. Secondary buttons: `HOW TO PLAY`, `SETTINGS`, `CREDITS`. No franchise, online or career buttons in the launch build.

**REQ-UX-003 — Team selection.** Four fictional clubs ship at launch, using the current club identities: Ridgeline State, Coastal Tech, Tulsa Voltage and Oakland Oaks. The repository already defines these clubs and their visual/rating profiles. ([22](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/clubs.js>)) Present two horizontal cards: `YOUR TEAM` and `OPPONENT`. Each card shows monogram, full team name, abbreviation, offense/defense/special-teams ratings, home/away uniform preview and `CHANGE`. Prevent same-team matchup only by default; an `Allow mirror matchup` toggle in Settings can enable it.

**REQ-UX-004 — Match options.** Defaults:

| Setting | Default | Available values |
|---|---:|---|
| Quarter length | 4 min | 2, 4, 6, 8, 15 min |
| Difficulty | Pro | Rookie, Pro, Veteran |
| Presentation | Broadcast | Quick, Broadcast |
| Weather | Clear | Clear, Overcast, Rain |
| Time | 1:00 PM | 1:00 PM, 4:25 PM, 8:20 PM |
| Accelerated clock | Off | Off, On |
| Commentary | On | On, Off |
| Vibration | On | On, Off |
| Control help | On | On, Off |

Weather affects only visuals, ball-flight parameters already represented by engine configuration where physically supported, and footing if an engine-owned traction parameter exists. If weather cannot be fed authoritatively into the engine, rain remains **visual/audio only and is labeled cosmetic in Settings**; it must not secretly alter outcomes.

**REQ-UX-005 — Matchup screen.** Duration 2.5 s minimum, skippable after 0.8 s. Copy:

`RIDGELINE STATE vs COASTAL TECH`  
`GRIDIRON FIELD • CLEAR • 72°F`  
`4 MIN QUARTERS • PRO`

Show three matchup comparisons: `OFFENSE`, `DEFENSE`, `SPECIAL TEAMS`.

### Pregame through kickoff

The pregame sequence is deliberately short enough for mobile but complete enough to establish “game day.” NCAA Football 06’s move from warm-up shots to a structured pregame show illustrates why these transitions matter to perceived completeness. ([14](<https://www.gamespot.com/reviews/ncaa-football-06-review/1900-6128857/>), [15](<https://www.gamevortex.com/gamevortex/soft_rev.php/2667>))

| Trigger | Exact timeline | Camera / animation | Overlay | Audio | Input / skip / fallback | Acceptance |
|---|---|---|---|---|---|---|
| `MATCH_START` | 0.0–2.0 s | Stadium aerial, 35° downward, slow 12 yd/s dolly toward midfield | matchup lower-third | crowd bed at -24 LUFS; menu music crossfade out; PBP: `Welcome to Gridiron Field. {away} and {home}, coming up next.` | Skip enabled at 0.8 s; skipping lands at next semantic segment, never mid-voice | Camera renders field and both end zones; crowd audible before any snap |
| segment 2 | 2.0–4.5 | sideline low-angle pan across away warmups; use `warmup_bounce`, `throw_warmup`, `catch_warmup` procedural clips | `AWAY • {record omitted}` | PA introduces away team; light crowd | same | no T-pose or frozen players |
| segment 3 | 4.5–7.0 | tunnel-facing camera; home team jogs toward field in two files | `HOME • {team}` | original team sting + crowd swell | same | at least 12 visible players move continuously |
| segment 4 | 7.0–9.5 | split-screen key-player comparison: QB vs QB, then RB/MLB | player number, generated fictional name, OVR, two key attributes | color: `The matchup starts with the quarterbacks…` | same | data matches actual roster used by engine |
| segment 5 | 9.5–12.0 | midfield coin-toss tableau, captains + referee | `CALL THE TOSS` / `HEADS` / `TAILS` | crowd ducks 5 dB; ref voice prompt | user input required; 10 s timeout auto-selects Heads | result generated from match seed and saved to replay log |
| segment 6 | 12.0–15.5 | coin toss closeup, then captains | winning side chooses `RECEIVE`, `KICK`, `DEFER`, or direction as rules permit | ref call | if CPU wins it uses deterministic policy: defer when allowed | winner and second-half entitlement persisted |
| segment 7 | 15.5–19.0 | dissolve to kickoff formation; gameplay camera settles behind receiving team | scorebug appears, `Q1 4:00`, possession indicator, kick meter | PBP: `And we're ready to go.` crowd rises | Skip disabled once kick meter becomes active | kickoff begins from authoritative special-teams executor |

### Between-play language

**REQ-PRES-001 — Huddle.** A normal scrimmage play starts with a 1.2 s huddle/break presentation while the play-call panel is visible. Eleven players are not required to form a perfect huddle before each snap; instead, the chosen play triggers a 0.8 s “break” animation and players proceed to engine-authoritative alignment. The animation never moves the authoritative physics bodies; it blends visuals toward the engine’s pre-snap positions.

**REQ-PRES-002 — Alignment.** Once the play is chosen, show the offense at the engine-provided legal alignment. For 1.5 s, display route/run art when `Control Help = On`. Route art fades to 20% alpha after 1.5 s and disappears at snap.

**REQ-PRES-003 — Cadence.** Pressing and holding `SNAP` starts a 0.6–1.4 s seeded cadence: one of `Blue eighty!`, `Set hut!`, `Ready! Go!`, or `Green nineteen! Set!`. Cadence is flavor only. Releasing/tapping Snap after the minimum 0.25 s requests the authoritative snap. No artificial “perfect snap” bonus.

**REQ-PRES-004 — Whistle and recovery.** Every terminal play emits one whistle within 100 ms of the authoritative dead-ball event. Players receive a 0.25–0.5 s momentum-respecting visual settle, then `get_up`/`reset` procedural clips. They do not instantly teleport to the next formation.

### Football-event presentation contract

| Event | Trigger and timeline | Camera | Animation | Overlay | Audio | Input / interruption / return | Acceptance |
|---|---|---|---|---|---|---|---|
| Snap | authoritative `SNAP` | gameplay camera unchanged | center/QB handoff from engine pose | play clock disappears | snap SFX + cadence tail + crowd | all live controls active immediately | audio ≤100 ms after event |
| Handoff | `HANDOFF_CONFIRMED` | slight 3% zoom if camera has room | existing handoff/ball-transfer pose | none | cloth/pad light impact | ball-carrier controls switch exactly at possession event | no early player control |
| Pass release | `PASS_RELEASE` | camera target moves from QB toward ball/receiver corridor over 250 ms | throw follow-through | receiver labels remain 0.4 s | grunt + ball whoosh | QB movement ends; target receiver/ball controls per catch mode | replay shows same trajectory |
| Catch | `POSSESSION_GAINED` from pass | 8% punch-in for 250 ms, then follow carrier | catch blend based on ball height | `COMPLETE` only if stats setting is verbose | catch/pad + localized cheer | ball-carrier control transfers ≤100 ms | no catch animation on incompletion |
| Incomplete | terminal incomplete | hold landing point 0.7 s | receiver/defender reaction | `2ND & 7` etc after 0.5 s | whistle, crowd reaction, PBP | controls disabled after whistle | game clock stop matches rules |
| Tackle | authoritative tackle | follow carrier; optional 150 ms impact shake capped at 1.5° | visual contact clip selected from contact geometry, never outcome-authored | result strip `+4 YDS • TACKLED BY #52` | heavy pad impact + grunt + whistle | dead-ball transition | no visual tackle begins before engine contact |
| First down | authoritative new series | 1.0 s sideline-style push toward spot | carrier rise / official point | gold `FIRST DOWN` ribbon 1.2 s | crowd + PA + short sting | skippable after 0.4 s | chain/down reset correct |
| Third down | next down = 3 | normal camera | no forced cutscene | scorebug accent `3RD & 6` | crowd intensity +8%; PA `Third down.` | live play call unaffected | crowd ramps before huddle, not after snap |
| Sack | terminal sack | 0.6 s tighter camera on QB/tackler | sack celebration selected by defender | `SACK • #xx` | heavy impact, whistle, crowd polarity | 1.8 s max, skippable | sack stats and loss spot authoritative |
| Interception | possession changes in live pass | camera rotates/follows return direction over ≤350 ms, never hard cuts backward | catch→return transition | `INTERCEPTED` 1.2 s | crowd polarity reversal + PBP | human controls interceptor if human team; return remains live | no dead-ball until engine says so |
| Fumble | loose-ball state | camera centers loose ball with 15% wider FOV | scramble poses | `FUMBLE` | crowd gasp + ball bounce | human control nearest eligible defender/ball carrier according to control policy | recovery team from engine only |
| Punt | punt selected | behind-punter pre-kick; then ball-follow | punt action | `PUNT` + wind indicator if applicable | kick SFX + crowd | return control when receiving player gains possession | landing/return cannot be precomputed by UI |
| Kickoff | kickoff state | behind kicker → elevated follow | kickoff clip | kick meter then return HUD | kick SFX, opening/score transition crowd | receiving returner user-controlled when human team | no automatic fabricated return |
| FG/PAT | kick attempt | behind holder/kicker, goalposts centered | snap/hold/kick | power/accuracy meter; distance | snap, foot strike, crowd swell | meter input before kick; after strike no steering | good/miss strictly from engine |
| Penalty | authoritative flag event | normal follow until dead; then 1.5 s referee medium shot | `ref_flag`, `ref_signal_{penalty}` | yellow `FLAG`; then `HOLDING • OFFENSE • 10 YDS` | whistle + ref voice | accept/decline panel only where rules allow; 10 s auto policy | enforcement spot and down verified |
| Timeout | user/CPU timeout accepted | 2.0 s sideline/wide | players walk to sideline cluster | `TIMEOUT • RSU • 2 REMAIN` | whistle, PA, short commentary | user may skip after 0.8 s | clocks frozen immediately |
| End quarter | game clock reaches zero after legal end of down | field-wide pullback 2.5 s | teams switch direction/reset | `END OF 1ST • RSU 7 CTU 3` | horn + crowd + commentary | skippable after 1.0 s | field direction swaps correctly |
| Halftime | end Q2 | 8.0–12.0 s package | three replay clips from first half | `HALFTIME`; score, team stats, top performers | halftime music + two commentary lines | `SKIP` after 2 s; no play input | third-quarter receiver follows coin-toss entitlement |
| Two-minute warning | first legal dead ball at/below 2:00 in Q2/Q4 under NFL timing rule | 2 s wide shot | sideline idle | `TWO-MINUTE WARNING` | sting + commentary | skip 0.8 s | timeout semantics correct |
| Touchdown | authoritative TD | detailed sequence below | detailed below | detailed below | detailed below | detailed below | detailed below |
| Safety | authoritative safety | end-zone wide → scoring defense | defender celebration | `SAFETY • +2` | crowd polarity, ref call | 3 s, then free-kick setup | score and free kick correct |
| Game-winning FG/TD | score creates final result | preserve live result, then 4 s celebration | team celebration | `FINAL` after rules confirm no remaining play | largest crowd swell + commentary | no skip for first 1.5 s | cannot show win before game is legally final |
| Postgame | final state | handshake/field-wide + replay montage | walk-off/idles | final score, stats, `REMATCH`, `MAIN MENU` | postgame music + final commentary | menu active after 3 s | rematch starts clean match state |

### Touchdown sequence

This sequence is a launch blocker because scoring must feel materially different from an ordinary first down.

**0.00–0.35 s:** Engine emits `TOUCHDOWN`; score is not yet visually incremented until the next animation beat, but authoritative match state already contains the six points. Whistle/referee signal triggers.

**0.35–1.50 s:** Broadcast camera moves to the scorer at chest-height 3/4 angle, 6–10 yd distance. Scorer uses one of four deterministic celebration clips selected by `hash(playId) % 4`: `celebrate_point`, `celebrate_spike`, `celebrate_flex`, `celebrate_teammates`. No taunting toward opponents.

**0.55–1.20 s:** Scorebug animates old score → `+6` pulse → new score. Center banner reads exactly `TOUCHDOWN RIDGELINE STATE` or corresponding team.

**0.40–2.50 s:** Crowd home/away polarity rises by 10–14 dB relative to ambient; touchdown sting plays. PBP chooses one scoring call. PA announces: `Touchdown, {team}. Number {number}, {playerName}.`

**1.50–3.80 s:** One replay begins automatically in Broadcast presentation: start 1.5 s before decisive event, continue 1.2 s after goal-line crossing, playback 0.80× speed from a sideline camera. `SKIP` appears immediately; Quick presentation omits automatic replay.

**3.80–5.80 s:** Drive card: `{plays} PLAYS • {yards} YARDS • {driveTime}` and scorer line `{name} • {stat relevant to play}`. Color commentary runs only if it does not collide with PBP.

**5.80 s onward:** Present `EXTRA POINT` as default highlighted selection and `GO FOR 2` as secondary. After 8 s with no input, choose PAT unless score/time strategy strongly calls for two. Return state is `TRY_PLAY_CALL`, not normal scrimmage.

Acceptance: score rises by exactly six before try; touchdown replay is recorded frames, not re-simulated; scoring player identity matches authoritative event; skip cannot bypass the try; no ordinary kickoff occurs until try resolution.

### Postgame and highlights

Postgame starts only after the rules controller marks `FINAL`. Sequence: 0–1.5 s final horn and live field reaction; 1.5–4.0 s winning-team celebration or neutral handshake on tie; 4–10 s three highlight replays chosen by deterministic importance score; from 4.0 s the final-stat screen can be entered.

Highlight score:

`100 touchdown + 80 turnover + 60 sack + 50 >30-yard gain + 40 field goal + abs(EPA-like swing proxy)`.

No model is needed; the last term is a deterministic game-state swing proxy based on score/time/field-position delta. Store only events actually observed.

Final screen shows: final score, total yards, rushing, passing, turnovers, sacks, third-down conversions, red-zone TDs, possession time, penalties/yards, individual passing/rushing/receiving/defense/kicking leaders. Buttons: `REMATCH`, `CHANGE TEAMS`, `MAIN MENU`.

## Gameplay, rules, controls, teams, and CPU behavior

### Rules choice

**REQ-RULE-001 — Ruleset.** Use the **2026 NFL rulebook as the rules baseline**, but with fictional teams and explicitly documented mobile-exhibition deviations. The NFL’s 2026 rulebook includes game timing, scrimmage, passing, kicks, fair catches, scoring, penalties and overtime as separate rule domains. ([23](<https://operations.nfl.com/rules-officiating/2026-nfl-rulebook>)) The league’s current featured-rules page states the dynamic kickoff is permanent, places certain end-zone touchbacks at the 35, allows a trailing team to declare an onside kick at any point, and guarantees both teams an overtime possession subject to the regular-season 10-minute OT period. ([24](<https://operations.nfl.com/rules-officiating/featured-rules>))

**Explicit deviations from NFL rules, and only these launch deviations:**

1. Quarter length is user-selectable, default 4:00 instead of 15:00. All timing rules operate normally within that shorter period.
2. No coach’s challenge or officiating replay reversal. Instant replay is purely presentation. Officials’ engine rulings are final.
3. No roster-substitution, inactive-list, equipment, bench-conduct or ejection simulation.
4. Injuries are **disabled in the launch rules build** until the shared engine emits an authoritative injury event. No random “injury” presentation may remove a player. The full injury presentation is specified as a post-launch enhancement below.
5. Fictional active rosters are 28 players rather than NFL 53-man rosters because the launch product has no roster-management mode.
6. The game permits ties under regular-season-style overtime. Exhibition does not invent a shootout.
7. Weather can be cosmetic if the shared engine cannot consume it; that status must be explicit in Settings.

Everything else that materially occurs in an exhibition game — downs, first downs, scoring, tries, possession, kickoffs, punts, fair catches, touchbacks, safeties, turnovers, clock rules, play clock, timeouts, overtime, core live-ball penalties and accepted/declined enforcement — is launch scope.

### Timing

**REQ-RULE-002 — Game clock.** Four regulation quarters. Default 4:00 each. Clock display is always visible during gameplay and play-call states except cinematic replay, where a small frozen scorebug remains visible.

**REQ-RULE-003 — Play clock.** 40 seconds after ordinary plays; 25 seconds after administrative stoppages where the NFL uses a 25-second reset. Delay of game is five yards. NFL rules index delay of game as a five-yard penalty. ([23](<https://operations.nfl.com/rules-officiating/2026-nfl-rulebook>))

**REQ-RULE-004 — Clock stop/start matrix.**

| Outcome | Clock at whistle | Next start |
|---|---|---|
| Incomplete forward pass | stop | snap |
| Runner out of bounds | stop | snap where NFL timing requires; otherwise ready-for-play outside late-game window |
| Score | stop | next free kick/try |
| Change of possession | stop | next snap |
| Timeout | stop | snap |
| Penalty | stop during administration | per enforced rule |
| First down in bounds | continue unless another NFL stop applies | n/a |
| Tackle in bounds | continue | n/a |
| Sack in bounds | continue | n/a |
| End quarter | stop | next period |
| Two-minute warning | stop | next snap |
| Fair catch | stop | next snap |
| Touchback | stop | next snap |

The rules controller, not animation duration, owns these transitions.

**REQ-RULE-005 — Timeouts.** Three per team per half. User timeout button is available during play-call and presnap, not once the ball is live. CPU timeout logic: in Q2/Q4 below 1:50, trailing CPU calls timeout after an in-bounds play when expected remaining possessions improve and it has >0 timeouts; winning CPU below 1:30 does not voluntarily stop the clock except to avoid delay of game. Before a last-second FG, CPU calls timeout at 0:03–0:05 if the clock is running and field-goal probability is viable.

**REQ-RULE-006 — Two-minute warning.** Apply at 2:00 in Q2 and Q4 according to the NFL timing rule. The rulebook explicitly defines the two-minute warning within its timing sections. ([23](<https://operations.nfl.com/rules-officiating/2026-nfl-rulebook>))

**REQ-RULE-007 — Overtime.** One 10:00 regular-season-style period. Both teams receive an opportunity to possess under the current NFL overtime framework, subject to the rule’s exceptions; if still tied when the period expires, the exhibition ends tied. The current NFL change explicitly guarantees both teams an opportunity to possess and retains a 10-minute regular-season overtime. ([24](<https://operations.nfl.com/rules-officiating/featured-rules>))

### Downs, scoring and field position

Touchdown 6; field goal 3; safety 2; PAT kick 1; two-point try 2. A new series is four downs to gain 10 yards. Goal-to-go replaces distance when line to gain crosses the goal line. Field position is persistent; no drive reset except rule-mandated touchbacks/kicks/period transitions.

2026 dynamic-kickoff placement and touchback outcomes must be encoded in the special-teams rules adapter, not approximated by “start at the 25.” The NFL specifically changed the end-zone touchback spot to the 35 in the described dynamic-kickoff case. ([24](<https://operations.nfl.com/rules-officiating/featured-rules>))

### Penalty scope

Launch must detect and enforce penalties that can emerge from the represented gameplay. The 2026 rulebook’s penalty table includes delay of game, false start, holding, illegal contact, formations, motion/shift, offside, pass interference, roughing/running into the kicker, blocks in the back and other live football fouls. ([23](<https://operations.nfl.com/rules-officiating/2026-nfl-rulebook>))

Required launch penalties: delay of game; false start; neutral-zone infraction; offside; offensive holding; defensive holding; illegal contact; offensive and defensive pass interference; illegal forward pass; intentional grounding; ineligible receiver downfield; illegal formation; illegal motion/shift; block in the back on returns; fair-catch interference; kickoff out of bounds; running into kicker; roughing kicker; roughing passer.

The engine must emit penalty candidates from actual geometry/state. The rules controller determines enforcement. **Random penalty dice independent of play behavior are prohibited.** Where an engine detector does not yet exist, that penalty must remain disabled and its absence logged as a launch blocker rather than fabricated.

### Playbooks

The six currently wired offensive concepts and four defensive calls are insufficient as a consumer playbook. ([8](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/game.js>)) Launch playbook is fixed to the following **24 offensive calls and 12 defensive calls**, each implemented as assignments fed into shared executors rather than separate simulations.

| Formation | Runs | Passes |
|---|---|---|
| Singleback Ace | Inside Zone, Outside Zone R, Power L, Counter R | Slants, Curls, Four Verticals, PA Cross |
| Shotgun Trips | Inside Zone, Draw | Mesh, Stick, Flood R, Verticals |
| Shotgun Doubles | Inside Zone, Read Option if shared RPO executor supports it | Spacing, Dagger, Drive, Smash |
| I-Form | Iso, Power R, Stretch L | PA Boot, TE Corner |
| Goal Line | Dive, Power | PA Flat, Fade |

If an assignment concept cannot be represented through the existing shared executor, it does **not** get a consumer button until the executor accepts the assignment. The release gate requires at least 16 of the 24 calls, including at least six runs, eight passes and two play-action calls, to be real engine-backed plays; the remaining eight may be cut from launch rather than faked.

Defense:

`4-3 Cover 1`, `4-3 Cover 2`, `4-3 Cover 3`, `4-3 Tampa 2`, `4-3 Sam Blitz`, `4-3 Mike Blitz`; `Nickel Man`, `Nickel Cover 2`, `Nickel Cover 3`, `Nickel Cover 4`, `Nickel Slot Blitz`, `Nickel Double A Gap`.

Play-call UI tabs: `COACH PICKS`, `FORMATION`, `RUN`, `PASS` on offense and `COACH PICKS`, `FORMATION`, `MAN`, `ZONE`, `BLITZ` on defense. Each card shows play name, miniature assignment diagram and a one-line description. CPU never sees the human play choice directly.

### Pre-snap adjustments

Launch adjustments are intentionally small and authoritative:

| Adjustment | Touch | Keyboard | Controller | Engine effect |
|---|---|---|---|---|
| Flip play | `FLIP` button | F | Y/Triangle during presnap | mirror all legal assignments before executor begins |
| Audible | `AUDIBLE` | A | X/Square | show 3 same-personnel alternatives |
| Show play art | hold `ART` | Space hold before snap | LT/L2 | presentation only |
| Hot route | tap eligible receiver then `HOT ROUTE` | H then 1–4 | RB/R1 + receiver button | choose Slant, Go, Curl or Out; changes route assignment fed to pass executor |
| Defensive audible | `AUDIBLE` | A | X/Square | cycle Man/Zone/Blitz same personnel |
| Defensive shade | `SHADE` | Z | LT/L2 | inside/outside alignment intent if supported by assignment system |

No fake “hot route” line is allowed if the executor continues running the original route.

### Touch, keyboard and controller controls

Touch layout uses landscape as the gameplay orientation. The left virtual stick is 116 CSS px diameter with a 44 px minimum thumb target and is anchored 24 px + safe-area inset from the lower-left. Primary right-side buttons are 64 px diameter, minimum 52 px separation; secondary buttons are 48 px. These dimensions exceed the common 44 px touch-target baseline and provide room for thumbs on phones.

**Offense, pre-snap:** left stick unused; `SNAP` 72 px primary; `AUDIBLE`, `FLIP`, `ART`, `TIMEOUT` secondary.

**Quarterback:** left stick moves QB. Four receiver buttons appear near the right edge as `A`, `B`, `X`, `Y` and also float small matching labels above eligible receivers. Tap receiver = normal throw; hold 300–650 ms = bullet intent; swipe upward from button ≥36 px within 250 ms = lob intent. If the current pass executor cannot consume trajectory-type intent authoritatively, launch falls back to **normal throw only**, labels the other gestures unavailable in Control Help, and does not fake trajectory differences.

**Ball carrier:** stick moves. `JUKE`, `STIFF`, `DIVE`. Sprint is automatic above stick magnitude 0.88. Juke/stiff/dive must be authoritative action intents consumed by the shared engine; no button appears until each is integrated.

**Defense:** stick moves selected defender. `SWITCH` selects nearest eligible defender to the ball or projected catch point using information allowed to the human controller, not hidden engine truth unavailable on screen. `TACKLE` requests wrap/tackle intent; `DIVE` requests dive tackle; `PLAY BALL` requests catch/deflection behavior in a pass contest. Automatic contact remains engine-owned.

**Kick return/punt return:** stick controls returner. `FAIR CATCH` appears while legal and before possession. `KNEEL` appears in end zone where a touchback can be taken. After possession, carrier controls replace return controls.

**Kicking:** first tap starts meter, second tap locks power, third tap locks lateral accuracy. Meter period is 1.2 s Rookie, 1.0 s Pro, 0.82 s Veteran. The chosen values are passed to the special-teams engine; UI never computes make/miss independently.

Keyboard: WASD/arrows movement; Space snap/primary action; 1–4 receivers; Shift+1–4 bullet, Alt+1–4 lob; Q switch; E tackle; R play ball; J juke; K stiff arm; L dive; T timeout; Esc pause.

Controller: left stick movement; A/Cross snap/context; face buttons receivers while QB; B/Circle juke; X/Square stiff arm; Y/Triangle dive; RB/R1 switch defender; A/Cross tackle; Y/Triangle play ball; Menu/Options pause; D-pad play-art/audible shortcuts. Receiver labeling follows the physical platform glyph set but text labels remain available for accessibility.

### Tutorial

First launch offers `PLAY 3-MINUTE TUTORIAL` and `SKIP FOR NOW`. Tutorial has four deterministic drills using the same live engine: move/run to highlighted gate; snap and complete a pass; switch defender and make/assist a tackle; kick a 30-yard field goal. Each drill ends only when the real engine terminal event satisfies the condition. After two failures it displays instruction but does not secretly force success. Madden Mobile similarly treats passing, running, kicking and defending as foundational onboarding. ([19](<https://www.ea.com/games/madden-nfl/madden-nfl-mobile/news/madden-nfl-26-mobile-how-to-play>))

### Difficulty

Difficulty modifies **CPU observation/reaction and decision quality, never human physics or hidden player ratings**.

| Parameter | Rookie | Pro | Veteran |
|---|---:|---:|---:|
| CPU decision latency floor | 0.38 s | 0.26 s | 0.18 s |
| Route/runner estimate noise σ | 1.25 yd | 0.70 yd | 0.35 yd |
| Blitz disguise recognition | 50% | 70% | 88% |
| Clock-strategy aggressiveness | simple | situational | situational + timeout conservation |
| Play-repeat memory | last 3 calls | last 6 | last 10 |
| Human pass-target highlight | full | full | after 0.8 s only |

Madden 64’s older design already used multiple skill levels and CPU adaptation to repetitive play; the important principle here is that difficulty should change decision quality rather than violate the simulation. ([12](<https://gamefabrique.com/games/madden-football-64/>), [13](<https://www.gamespot.com/reviews/madden-football-64-review/1900-2544696/>))

### CPU play calling

CPU uses a deterministic situational policy keyed by down, distance, score, clock, field position, personnel and recent calls. It may randomize among eligible weighted choices using match seed, but it may not inspect the player’s selected defensive/offensive call.

Examples are explicit:

`1st & 10`: 45% run / 50% normal pass / 5% shot, modified by team tendency.  
`2nd & 1–3`: 45 run / 30 normal pass / 25 shot/play-action.  
`2nd & 7+`: 25 run / 65 pass / 10 screen/draw.  
`3rd & <=2`: 55 run / 40 quick pass / 5 shot.  
`3rd & 3–6`: 15 run / 70 sticks-distance pass / 15 pressure-beater.  
`3rd & 7+`: 5 run/draw / 85 pass / 10 screen.  
`4th down`: punt unless go-for-it policy or FG threshold applies.

Go-for-it policy: own side of field defaults punt; opponent territory with ≤2 yards and trailing in second half may go; inside opponent 5 with late-game score need may go. Kicking range is based on actual kicker power and environment, not a fixed yard line.

Defensive CPU uses offensive personnel, down/distance and tendencies; it cannot read the chosen play. Repeated concepts increase the probability of concept-appropriate shells after they have actually been observed.

### Teams, uniforms and launch roster

Use the four already-defined fictional clubs. ([22](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/clubs.js>)) Do **not** import NFL, NCAA or EA logos, names, uniforms, audio or artwork.

Each club has 28 active players:

`QB1 QB2; RB1 RB2; WR1 WR2 WR3 WR4; TE1 TE2; LT LG C RG RT; DE1 DT1 DT2 DE2; LB1 LB2 LB3; CB1 CB2 CB3; S1 S2; K; P`.

That is 29 if all listed; therefore launch roster is fixed to **29**, not 28. This correction is intentional: do not silently drop a specialist. Injury/substitution rules remain disabled, so backups exist for formation/depth flexibility rather than injury replacement.

Static roster names are generated **once at build time and committed**, not randomized each game. Use this exact deterministic naming rule to avoid requiring an agent to invent names:

First names array: `Marcus, Devin, Andre, Caleb, Jordan, Malik, Darius, Tyler, Evan, Isaiah, Noah, Jalen, Cameron, Xavier, Miles, Trey, Cole, Nate, Avery, Roman, Dante, Elijah, Bryce, Kaden, Jamal, Theo, Micah, Desmond, Keon, Grant, Jay, Amir`.

Last names array: `Carter, Brooks, Reed, Hayes, Coleman, Turner, Price, Bennett, Foster, Grant, Parker, Mitchell, Davis, Harris, Warren, Ellis, Morgan, Sutton, Rhodes, Walker, Bryant, Jefferson, Fields, Lawson, McCall, Daniels, Porter, Vaughn, Crawford, Wallace, Bishop, Franklin`.

For team index `t=0..3` and roster slot `p=0..28`:
`first = firstNames[(p*7 + t*11) % 32]`;  
`last = lastNames[(p*13 + t*5 + floor(p/8)) % 32]`.  
If a full-name collision appears, advance last-name index by one until unique. Numbers use NFL-style positional ranges but avoid duplicate numbers within a club.

Ratings are not invented in UI. Player cards display the same attributes actually loaded into the engine. Team OVR is the rounded weighted mean of starting personnel; if the current club profiles are aggregate-only, the roster-generation script distributes those aggregates across position archetypes deterministically and commits the resulting JSON so tests can freeze it.

## Event architecture, replay, audio, commentary, and broadcast systems

### Source-of-truth event contract

Introduce one normalized **consumer event stream** between shared football executors and presentation. This is an adapter, not a simulation.

```text
GameEventV1 {
  schema: "gridiron.game-event.v1",
  id: string,
  matchId: string,
  playId: string,
  engineTime: number,
  quarter: 1|2|3|4|5,
  gameClockMs: integer,
  type: enum,
  team: clubId|null,
  actorId: playerId|null,
  secondaryActorId: playerId|null,
  spot: {x:number,y:number}|null,
  data: object
}
```

Required event types:

`PLAY_SELECTED, HUDDLE_BREAK, READY_FOR_SNAP, SNAP, HANDOFF, PITCH, PASS_RELEASE, PASS_TARGET, PASS_TIPPED, CATCH, DROP, TACKLE_CONTACT, TACKLE_COMPLETE, SACK, FUMBLE, RECOVERY, INTERCEPTION, OUT_OF_BOUNDS, WHISTLE, FIRST_DOWN, TOUCHDOWN, FIELD_GOAL_GOOD, FIELD_GOAL_MISS, PAT_GOOD, PAT_MISS, TWO_POINT_GOOD, TWO_POINT_FAIL, SAFETY, FAIR_CATCH, TOUCHBACK, PENALTY_FLAG, PENALTY_ENFORCED, POSSESSION_CHANGE, TIMEOUT, TWO_MINUTE_WARNING, QUARTER_END, HALFTIME, FINAL`.

**REQ-ARCH-001.** Engine/world state emits or exposes facts; `football.js` normalizes them; `rules.js` updates match state; `game.js` schedules presentation; `visual.js` renders only. This preserves the existing branch’s intended separation, where `visual.js` consumes authoritative frames and does not decide possession/contact. ([2](<https://github.com/micahp/gridiron-physics/pull/38/files>), [6](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/visual.js>))

**REQ-ARCH-002.** There is no presentation callback that can mutate engine player position, ball position, possession or terminal result.

**REQ-ARCH-003.** Every consumer-visible stat is derived from GameEvents and terminal results. There is one stat book, not separate UI approximations.

### Replay buffer

Store the actual rendered authoritative frames from each play, never re-simulate.

Sampling: 30 Hz. Store 15.0 s maximum per play. For each of 22 players + ball: xyz position, heading quaternion or compact yaw/pitch as applicable, pose code, possession/ball state. Record event markers alongside frames.

Ring buffer retains last four plays plus every scoring play/turnover until game end, subject to a 12 MB hard cap. When cap is reached, discard oldest non-highlight play first.

Replay camera can interpolate between recorded frames but cannot change them. Automatic replay start/end is selected from event markers:

`TD`: event −1.5 s to +1.2 s.  
`INT`: catch −1.0 s to return terminal +0.8 s, capped 7 s.  
`SACK`: contact −1.2 s to terminal +0.8 s.  
`>30 yd gain`: snap or last 5 s, whichever later, through terminal.

Acceptance: same frame checksum and terminal spot appear in live and replay; replay does not call run/pass executor.

### Audio mixer

Current consumer source only instantiates a tiny set of snap/whistle/cheer/stadium sounds, confirming that the audio system is presently far below this product requirement. ([8](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/game.js>))

Create six Web Audio buses:

| Bus | Default | User setting | Duck rules |
|---|---:|---|---|
| Master | 0 dB | 0–100% | none |
| Crowd | -16 dB | Crowd 0–100 | -4 dB under commentary |
| Field | -10 dB | SFX 0–100 | none |
| Commentary | -8 dB | Commentary 0–100 | ducks crowd 4 dB, music 6 dB |
| PA/Ref | -9 dB | Commentary 0–100 | ducks crowd 3 dB |
| Music/UI | -18 dB music, -12 UI | Music/UI independently | music ducks 8 dB under speech |

Peak limiter ceiling: -1 dBFS. Target integrated loudness: commentary -16 LUFS, music -18 LUFS, field hero impacts -14 LUFS short-term, crowd bed -24 to -18 LUFS depending state.

Crowd system uses three conceptual layers: `bed`, `reaction`, `chant`. Intensity variable 0–1 is updated at 10 Hz from home/away possession, down, field position, score margin and clock. Third down at home defense adds +0.20; red zone +0.12; final two minutes within 8 points +0.18; home TD reaction +0.45; away TD home crowd temporarily falls -0.30 then recovers.

Use stereo ambience non-spatially. Pad impacts, whistles, ball contacts and player grunts use spatial panners from field positions. Commentary, PA and UI remain non-spatial.

Browsers may block Web Audio until user activation; Apple also documents that audio-containing media requires a user gesture. ([25](<https://developer.apple.com/documentation/webkit/wkaudiovisualmediatypes/audio>), [26](<https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay>)) Therefore the first `QUICK PLAY`, `HOW TO PLAY` or settings interaction must call `AudioContext.resume()`. If resume fails, display a single unobtrusive `TAP FOR SOUND` button. Never silently play a full game muted because audio failed to unlock.

### Exact commentary phrase bank

Commentary uses two generic synthetic voices, never a clone or imitation of a real announcer. PBP has priority 80; referee 100; PA 70; color 50. New line may interrupt lower priority only if its semantic event invalidates the earlier line. PBP cooldown 1.2 s; color cooldown 5.0 s; no identical template repeats within eight plays. If two calls qualify, seed selection by `hash(matchId, playId, eventType)` for reproducibility.

**Pregame PBP**
`Welcome to Gridiron Field. {away} and {home}, coming up next.`  
`It's {away} against {home}. We're ready for football.`

**Kickoff**
`The kick is away, and this game is underway.`  
`Here we go from Gridiron Field.`

**Run**
`{runner} takes it for {yards} yards.`  
`{runner} finds room and picks up {yards}.`  
`Stopped after a gain of {yards}.`  
`Nothing there. {runner} is dropped for a loss of {absYards}.`

**First down**
`That moves the chains for {team}.`  
`A gain of {yards}, and that's a first down.`

**Pass complete**
`{qb} completes it to {receiver} for {yards}.`  
`Caught by {receiver}. Gain of {yards}.`  
`{receiver} makes the catch at the {yardLine}.`

**Incomplete**
`Incomplete. {receiver} couldn't bring it in.`  
`The pass falls incomplete.`  
`Pressure gets there and the throw misses its target.` only when pressure event qualifies.

**Sack**
`{defender} gets home for the sack.`  
`The quarterback goes down. Loss of {yards}.`

**Interception**
`Intercepted by {defender}!`  
`Picked off! {defender} takes it the other way.`

**Fumble**
`The ball is out!`  
`Fumble — and {team} recovers.` when recovery occurs.

**Touchdown**
`Touchdown, {team}! {scorer} finishes the drive.`  
`Into the end zone — touchdown {team}!`  
`{scorer} scores, and {team} puts six on the board.`

**Field goal**
`The kick is up… and it's good from {distance} yards.`  
`No good. The kick misses {direction}.`

**PAT**
`The extra point is good.`  
`The extra point is no good.`

**Two-point**
`The try is good for two.`  
`They don't get it. The two-point try fails.`

**Safety**
`Safety! Two points for {team}.`

**Penalty**
`There's a flag on the play.` followed by referee audio, not another PBP explanation.

**End quarter**
`That's the end of the {ordinal} quarter. {leaderText}.`

**Halftime**
`We've reached halftime. {home} {homeScore}, {away} {awayScore}.`  
Color follow-up: `{leader} has controlled {statName}, {statValue} so far.`

**Late game**
`Under two minutes, and every snap matters now.`  
`{team} needs {pointsNeeded} to tie with {clock} remaining.`  
`{team} can run this clock down if they keep the ball in bounds.`

**Final**
`That's it. {winner} wins it, {winnerScore} to {loserScore}.`  
Tie: `The overtime clock expires. This one ends tied at {score}.`

**Color templates**
`They got exactly what they wanted there: {conceptSummary}.`  
`On third down, the defense forced the ball out quickly.`  
`That run works because the first defender never gets clean leverage.`  
`The quarterback had time, and the coverage couldn't hold.`  
`The pressure changed that play before the throw developed.`  
`Field position matters here. A stop gives {team} a short field.`  
`Watch the clock now. Staying in bounds is almost as important as the yards.`  
`They've called {concept} {count} times, and the defense is starting to adjust.` only if actual call history qualifies.

The system must never announce an unobserved block, route read or defensive assignment as fact. Commentary about causal football details requires the corresponding event/assignment evidence; otherwise use neutral result language.

### Referee and PA lines

Referee voice is short and procedural:

`False start. Offense, number {number}. Five-yard penalty. {downText}.`  
`Offside. Defense, number {number}. Five-yard penalty.`  
`Holding. Offense, number {number}. Ten-yard penalty.`  
`Defensive pass interference. Ball will be placed at the spot of the foul. Automatic first down.`  
`Roughing the passer. Defense, number {number}. Fifteen-yard penalty. Automatic first down.`  
`Delay of game. Offense. Five-yard penalty.`  
`The ruling on the field is a touchdown.`

PA:
`First down, {team}.`  
`Third down.`  
`Touchdown, {team}. Number {number}, {name}.`  
`Field goal by number {number}, {name}.`  
`Timeout, {team}.`  
`Attendance` is omitted; there is no fabricated attendance number.

Captions mirror every spoken line in a bottom-center caption box when `Captions = On`; captions default on when commentary volume is zero and user has not explicitly disabled them.

### Injury presentation — specified but post-launch

Because there is no verified authoritative injury model in the shared engine, launch must not invent injuries. Once an engine event exists, sequence is fixed: injury event → clock stop → 2.5 s sideline camera → `INJURY TIMEOUT • #xx {name}` → crowd drops 6 dB → commentary neutral line `Play has stopped for an injured player.` → substitution from depth chart → injury summary after next play. Severity and availability must come from the engine/system, not a random presentation roll. Until that exists, this sequence is disabled and is **not a launch blocker for the first exhibition release**.

## Mobile UX, performance, persistence, accessibility, and packaging

### Orientation and responsive layout

Gameplay is **landscape-only**. Menus support portrait and landscape; starting a match in portrait displays a full-screen rotate prompt: `ROTATE YOUR PHONE TO PLAY`. Do not force OS orientation in browser mode; in Capacitor native packaging, lock gameplay to landscape and unlock for menus only if switching is reliable.

CSS uses `env(safe-area-inset-top/right/bottom/left)`. No control, clock or receiver button may enter the safe-area region.

Reference viewport classes:

| Class | CSS width × height | Behavior |
|---|---|---|
| small phone landscape | 667×375 | compact scorebug, abbreviated team names, 2-column play cards |
| standard | 844×390 | default |
| large | 932×430+ | 3-column play cards, wider stats |
| tablet | ≥1024×600 | max gameplay UI width 1024, field remains full viewport |

### Scorebug

Top center, 54 px high standard; safe-area aware. Layout:

`RSU 7 | Q2 1:38 | CTU 10`  
second row: `3RD & 6 • RSU 42`  
right microcell: `:24` play clock.

Possession is a 6 px football/triangle indicator next to team abbreviation. Play clock turns amber at 10, red at 5. Color is never the only indicator; digits and optional vibration communicate urgency.

### Play-call interface

Bottom sheet occupies 46% landscape height. Cards are at least 148×82 px. Swipe vertically or tap tabs; never require precision horizontal scrolling. Top row remains scorebug. Play card includes concept diagram, play name, formation and coach recommendation badge. `COACH PICKS` shows six context-appropriate plays, not arbitrary random calls.

The current branch’s reported browser failure around play-selection tapping makes this interface a specific acceptance target: every visible play card must be hit-testable through the actual mobile pointer/touch path, with no overlay intercepting clicks.

### Pause and lifecycle

Pause button top-left, 48 px. Pause freezes engine stepping, game clock, play clock and presentation timers. Menu options: `RESUME`, `CONTROLS`, `SETTINGS`, `RESTART GAME`, `QUIT TO MENU`.

On browser/app `visibilitychange`, native pause, interruption or app background, pause automatically before the next engine step. On resume, display pause menu rather than immediately resuming a live snap.

### Persistence

Use IndexedDB or versioned local storage for:

`settings.v1`, `tutorialComplete`, `lastTeams`, `activeExhibition.v1`.

Active game save occurs only at safe dead-ball boundaries, not mid-physics tick. Snapshot contains match seed, quarter, clocks, score, possession, down/distance, field spot, timeouts, coin-toss entitlement, team/roster IDs, accumulated stats and play history. On reload, offer:

`RESUME GAME — Q3 2:14, RSU 14 CTU 10`  
`START NEW GAME`.

Do not attempt to reconstruct a half-play after process death.

### Accessibility

Required launch options: captions; commentary toggle; crowd/music/SFX sliders; high-contrast play art; reduce camera shake; reduce motion/replays; left-handed touch layout; virtual-stick size `Small/Medium/Large`; button opacity 50–100%; haptic toggle; receiver labels as letters + player number; color-independent team identification using abbreviations and uniform contrast.

All menu buttons have accessible names and keyboard focus. Canvas-only information that is essential to play must also exist in DOM overlays or accessible descriptions.

### Performance gates

Acceptance hardware is intentionally older/midrange, not a 2026 flagship.

Google documents the Pixel 6a as a 60 Hz, 6 GB RAM device. ([27](<https://support.google.com/pixelphone/answer/7158570?hl=en-CA>)) Apple’s iPhone SE 3 uses an A15 but has a small 4.7-inch 1334×750 screen, making it a useful layout and thermal test. ([28](<https://support.apple.com/en-us/111866>)) The iPhone 13 provides a common 6.1-inch A15 reference, while the Moto G Power 5G 2024 represents a lower-cost Android class with 8 GB RAM and a 2400×1080 display. ([29](<https://support.apple.com/en-us/111872>), [30](<https://www.verizon.com/smartphones/motorola-moto-g-power-5g-2024-prepaid/?sku=sku6012260>))

Hard budgets:

| Metric | Pixel 6a | Moto G Power 5G 2024 | iPhone SE 3 | iPhone 13 |
|---|---:|---:|---:|---:|
| Gameplay FPS median | ≥55 | ≥50 | ≥55 | ≥58 |
| 1% low | ≥42 | ≥38 | ≥45 | ≥48 |
| Main-thread long tasks | <2 >50ms/min | same | same | same |
| Input-to-visible response | ≤100 ms p95 | ≤120 ms | ≤100 ms | ≤90 ms |
| Warm game load | ≤2.5 s | ≤3.0 s | ≤2.5 s | ≤2.0 s |
| Cold cached load | ≤4.0 s | ≤5.0 s | ≤4.0 s | ≤3.5 s |
| Peak JS heap target | ≤220 MB | ≤220 MB | ≤180 MB | ≤220 MB |
| WebGL render scale | adaptive 0.8–1.25 DPR | 0.75–1.1 | 0.8–1.15 | 1.0–1.25 |

The current visual adapter already caps pixel ratio at approximately 1.25, which is directionally appropriate but not evidence these performance gates are met. ([6](<https://raw.githubusercontent.com/micahp/gridiron-physics/feat/playable-full-game/web/play/visual.js>))

Dynamic quality controller may lower render pixel ratio and crowd/stadium prop density after five consecutive seconds below 48 fps; it may not lower physics tick fidelity or alter football results.

### Download and memory budget

Installed web payload target: **≤45 MB compressed**, hard ceiling 65 MB. Initial critical download to title: ≤8 MB. Commentary/audio may lazy-load during team selection and pregame, but all assets required to finish a game must be cached before kickoff.

Approximate allocation contract: engine/app code ≤4 MB compressed; three.js/vendor ≤1.5 MB; fonts ≤0.5 MB; meshes/procedural data ≤5 MB; gameplay SFX ≤4 MB; crowd ≤4 MB; commentary ≤14 MB; music ≤5 MB; reserve ≤11 MB.

### Offline behavior

The game must complete a full exhibition after installation/caching with airplane mode enabled. An installable PWA requires a web app manifest, and service workers are the normal mechanism for caching offline resources. ([31](<https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable>), [32](<https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation>)) Cache strategy: precache hashed application shell and mandatory game assets; version cache by build hash; network-first only for non-game documentation. No football play requires network access.

Manifest:
`name: "Gridiron Physics"`  
`short_name: "Gridiron"`  
`start_url: "/play.html"`  
`display: "standalone"`  
`orientation: "landscape"` for installed gameplay shell  
icons: 192, 512 and maskable 512.

### Native packaging

Use **Capacitor 9**, not an older major. Capacitor 9 was released in late November 2026, and 9.2.0 was released December 11, 2026; official docs currently identify v9 as the current line. ([33](<https://capacitorjs.com/docs>), [34](<https://github.com/ionic-team/capacitor/releases?after=2.4.7>), [35](<https://ionic.io/blog/capacitor-9-now-generally-available>)) Capacitor 9’s migration guidance requires iOS 16+ and current Android SDK/API 37 values. ([36](<https://capacitorjs.com/docs/updating/9-0>))

Packaging commands after the browser product passes:

```text
npm install @capacitor/core@9.2.0 @capacitor/cli@9.2.0
npm install @capacitor/ios@9.2.0 @capacitor/android@9.2.0
npx cap init "Gridiron Physics" "com.gridironphysics.game"
npx cap add ios
npx cap add android
npx cap sync
```

No analytics, ads, login, remote roster service or account system is required for launch.

### Physical-device matrix

A release candidate must be played through **at least two complete games per device**, one win and one loss/tie path where practical, on: Pixel 6a, Moto G Power 5G 2024, iPhone SE 3 and iPhone 13. One game per platform must include: touchdown + PAT, two-point attempt, field goal, punt, kickoff return, turnover, timeout, two-minute warning, halftime, fourth-quarter finish and rematch. One matrix run must force overtime.

Browser automation does not substitute for this.

## Asset acquisition manifest and event coverage

The guiding rule is to **reuse owned procedural football art wherever it is already product-suitable**, because the repository’s own playable-game history says the smooth mesh and football action system were authored internally after a downloaded model proved unsuitable. ([10](<https://github.com/micahp/gridiron-physics/blob/main/docs/research/CONTEXT-SUMMARY-PLAYABLE-GAME-2026-11-18.md>)) External assets are limited to permissively licensed fonts and generic sound effects. There are no EA/NFL/NCAA logos, team marks, music, announcer recordings or ripped game assets.

### Visual assets

| Asset | Selected source / exact link | License / cost | Repo destination and import | Usage |
|---|---|---|---|---|
| Player body mesh | Existing `web/mesh/body-mesh.js` on consumer branch: `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/mesh/body-mesh.js` | repository-authored; no external download | keep JS procedural geometry; phone LOD target ~15k triangles/player as prior project direction | all players |
| Rig/skeleton | `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/stack/skeleton.js` | repository-authored | preserve bone names; no FBX/GLTF conversion | all animation |
| Game mesh adapter | `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/mesh/game-meshes.js` | repository-authored | presentation only | animation/render binding |
| Tackle/contact visuals | `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/mesh/tackles.js` and `/web/mesh/contact.js` | repository-authored | integrate from authoritative `TACKLE_CONTACT` events only | tackles/sacks |
| Football actions | `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/stack/actions.js` | repository-authored | extend action enum rather than import mocap | run/pass/catch/celebrations |
| Field | `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/play/field.js` | repository-authored | procedural geometry/material; no external texture | gameplay field |
| Stadium | `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/nfl-dome.js` | repository-authored | rename consumer-facing identifiers if any imply licensed NFL venue; retain procedural geometry | stadium |
| Visual kits | `https://github.com/micahp/gridiron-physics/blob/feat/playable-full-game/web/play/visual-kits.js` | repository-authored | four fictional club palettes | uniforms |
| Team logos | **Create procedurally; no download** | project-owned | `web/assets/teams/{club}.svg`, 512×512 viewBox | menu, field, scorebug |
| App icon | **Create procedurally; no download** | project-owned | SVG master + 192/512 PNG + maskable 512 | PWA/native |
| Jumbotron | **Create procedurally** from box meshes + CanvasTexture | project-owned | generated at runtime; max 1024×512 canvas | TD, replay, score |
| Sideline props | **Create procedurally**: benches, coolers, chain crew, pylons using box/cylinder meshes | project-owned | geometry merged per static material | stadium dressing |
| Referee | reuse player rig with referee kit and dedicated pose set | project-owned | `visual-kits.js`; black/white stripe procedural material | penalties/TD signals |

The source context states the internally developed smooth mesh displaced the earlier third-party American-football model and was built from the project’s own skeleton/action system, making it the correct licensing and integration baseline. ([10](<https://github.com/micahp/gridiron-physics/blob/main/docs/research/CONTEXT-SUMMARY-PLAYABLE-GAME-2026-11-18.md>))

**Team logo recipes, exactly:**

`RSU`: navy rounded shield, white mountain chevron, red `R`; colors `#13233F`, `#F7F8FA`, `#D94444`.  
`CTU`: teal circle, white wave formed by two cubic Bézier strokes, gold `C`; `#087F8C`, `#F3C969`, `#FFFFFF`.  
`TUL`: charcoal hexagon, electric-yellow three-segment lightning bolt, white `T`; `#1B1F24`, `#F4D35E`, `#FFFFFF`.  
`OAK`: forest-green circle, tan five-lobed geometric oak leaf, cream `O`; `#1F5D42`, `#C9A46C`, `#F6F1E5`.

No mascot illustration is required.

### Fonts

Use **Saira Condensed** for scorebug/headings and **Inter** for body/UI. Google Fonts distributes both under SIL OFL 1.1; the license permits embedding and redistribution with software provided the font license/copyright is included. ([37](<https://fontsource.org/fonts/saira-condensed/about>), [38](<https://github.com/google/fonts/blob/main/ofl/inter/METADATA.pb>), [39](<https://github.com/google/fonts/blob/main/ofl/saira/OFL.txt>), [40](<https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt>))

**Saira Condensed**

Official source:  
`https://github.com/google/fonts/tree/main/ofl/sairacondensed`

Direct files:
`https://raw.githubusercontent.com/google/fonts/main/ofl/sairacondensed/SairaCondensed-SemiBold.ttf`  
`https://raw.githubusercontent.com/google/fonts/main/ofl/sairacondensed/SairaCondensed-Bold.ttf`  
`https://raw.githubusercontent.com/google/fonts/main/ofl/sairacondensed/SairaCondensed-ExtraBold.ttf`  
`https://raw.githubusercontent.com/google/fonts/main/ofl/sairacondensed/OFL.txt`

Destination:
`web/assets/fonts/SairaCondensed-SemiBold.ttf`  
`web/assets/fonts/SairaCondensed-Bold.ttf`  
`web/assets/fonts/SairaCondensed-ExtraBold.ttf`

**Inter**

Official metadata:  
`https://github.com/google/fonts/tree/main/ofl/inter`

Official upstream archive identified by Google Fonts metadata:  
`https://github.com/rsms/inter/files/15438431/Inter-4.1-GoogleFonts.zip` ([41](<https://github.com/google/fonts/blob/main/ofl/inter/upstream_info.md>))

Direct Google Fonts variable file:
`https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz,wght%5D.ttf`

License:
`https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt`

Destination:
`web/assets/fonts/Inter-Variable.ttf`

Do not use remote Google Fonts CSS at runtime; self-host for offline play.

### UI and field sound effects

Primary source is Kenney because the asset pages are CC0 and Kenney explicitly allows commercial use without attribution. ([42](<https://kenney.nl/assets/interface-sounds>), [43](<https://kenney.nl/support>))

**Interface Sounds pack**

Official page:  
`https://kenney.nl/assets/interface-sounds`

Verified direct ZIP:  
`https://kenney.nl/media/pages/assets/interface-sounds/fa43c1dd4d-1677589452/kenney_interface-sounds.zip` ([44](<https://github.com/Mcamento8/open-game-sfx-index/blob/main/SOURCES.md>))

License: CC0 1.0  
`https://creativecommons.org/publicdomain/zero/1.0/`

Selected exact archive files, whose names are verified against the pack index: `Audio/click_001.ogg`, `Audio/confirmation_001.ogg`, `Audio/back_001.ogg`, `Audio/error_001.ogg`, `Audio/close_001.ogg`. ([45](<https://cc0-sounds.exi.software/collection/kenney_interfacesounds/>), [46](<https://cc0-sounds.exi.software/download/kenney_interfacesounds/>))

Destination and use:

| Source file | Destination | Event |
|---|---|---|
| `click_001.ogg` | `web/assets/audio/ui/click.ogg` | focus/tab/card tap |
| `confirmation_001.ogg` | `.../ui/confirm.ogg` | team/play/setting confirm |
| `back_001.ogg` | `.../ui/back.ogg` | back/cancel |
| `error_001.ogg` | `.../ui/error.ogg` | illegal action / unavailable button |
| `close_001.ogg` | `.../ui/pause-close.ogg` | pause dismissal |

No attribution is legally required, but Credits will still say `Interface and impact sound effects: Kenney — CC0 1.0.`

**Impact Sounds pack**

Official page:  
`https://kenney.nl/assets/impact-sounds`

Verified direct ZIP:  
`https://kenney.nl/media/pages/assets/impact-sounds/87b4ddecda-1677589768/kenney_impact-sounds.zip` ([44](<https://github.com/Mcamento8/open-game-sfx-index/blob/main/SOURCES.md>), [47](<https://github.com/tapiwamakandigona/emberdelve/blob/main/PROVENANCE.md>))

License: CC0 1.0.

Verified exact filenames include `Audio/impactPunch_heavy_000.ogg` and variants, `Audio/impactPunch_medium_000.ogg`, `Audio/impactMetal_heavy_000.ogg`, and `Audio/footstep_grass_000.ogg` through at least `_004`. ([48](<https://github.com/iamameme/kenney-data/blob/main/kit_contents/impact-sounds.plan-cache.json>), [49](<https://playlanelords.com/credits>), [50](<https://steamdb.info/depot/4435781/>))

Use:

| Exact source | Destination | Usage |
|---|---|---|
| `impactPunch_heavy_000..004.ogg` | `audio/field/pad-heavy-{0..4}.ogg` | tackles/sacks; seeded variant |
| `impactPunch_medium_000..004.ogg` | `audio/field/pad-medium-{0..4}.ogg` | blocks, lighter contact |
| `footstep_grass_000..004.ogg` | `audio/field/step-grass-{0..4}.ogg` | selected nearby-player footsteps |
| `impactMetal_heavy_000.ogg` | `audio/field/upright-hit.ogg` | ball striking goalpost only |

Processing: retain OGG; normalize hero impacts to -14 LUFS short-term, footsteps -24 LUFS, upright -18 LUFS; no pitch shift >±4% to avoid cartoon artifacts.

### Crowd

Primary crowd bed:

Official source page:  
`https://freesound.org/people/BeeProductive/sounds/395592/`

File: `Football stadium.wav`, 42.162 s, 48 kHz, 24-bit stereo, CC0. Freesound’s page identifies those properties and the CC0 dedication. ([51](<https://freesound.org/people/BeeProductive/sounds/395592/>))

Freesound requires login for direct original download, so it is **not** acceptable as an unattended build dependency. Acquire it once manually and commit the transformed derivative. This is not unresolved asset research; the exact asset and license are fixed.

Destination: `web/assets/audio/crowd/stadium-bed.ogg`.  
Conversion: trim obvious non-stadium transients only if audible; crossfade loop 500 ms; high-pass 70 Hz; target -24 LUFS; encode 48 kHz stereo OGG Vorbis q4.

Primary cheer:

`https://freesound.org/people/BeeProductive/sounds/430046/`  
File `Crowd cheer.wav`, 15.953 s, 48 kHz, 24-bit stereo, CC0. ([52](<https://freesound.org/people/BeeProductive/sounds/430046/>))  
Destination `audio/crowd/cheer-large.ogg`, target -18 LUFS.

**Legally safe no-login fallback** if Freesound acquisition is operationally blocked:

OpenGameArt `Crowd Shouting/Speaking Ambience`, file `crowd_shouting.ogg`, 335.5 KB, CC0.  
Source: `https://opengameart.org/content/crowd-shoutingspeaking-ambience` ([53](<https://opengameart.org/content/crowd-shoutingspeaking-ambience>))  
Use for both bed and derived reactions by cutting three sections at different gain envelopes. Do not claim it is a real stadium recording; it is a mixed crowd ambience.

### Snap, ball, whistle and player voice effects

Rather than search for dozens of inconsistently licensed football recordings, create these assets internally.

**Snap:** synthesize a 60 ms transient: filtered noise burst, 800–4,500 Hz, exponential decay 35 ms, plus 120 Hz sine click decay 50 ms. Render 48 kHz mono WAV. Destination `audio/field/snap.wav`.

**Ball whoosh:** 180 ms pink-noise burst, band-pass center sweeping 1.2 kHz→2.8 kHz, gain -22→-15→-28 dB. `ball-whoosh.wav`.

**Ball bounce:** combine 110 Hz decaying sine 90 ms + narrow noise click 1.7 kHz 40 ms. Produce three seeded pitch variants and commit each file.

**Whistle:** synthesize dual sine 3.55 kHz + 3.92 kHz with ±20 Hz vibrato at 17 Hz, 420 ms duration, 8 ms attack, 70 ms release. Export three variants at 0.35/0.45/0.55 s. This avoids licensing or identity issues.

**Grunts/cadence:** generate with the selected synthetic voice model below; never sample real NFL broadcasts.

All generated assets are project-owned outputs. The creation script must be committed as `scripts/assets/generate-field-audio.py`; fixed seeds ensure byte-identical output on the supported toolchain.

### Commentary, PA and referee voice assets

Primary shipping solution: **Kokoro-82M v1.0, local build-time generation only**. The official model card identifies the model weights as Apache-2.0 and describes the weights as deployable in production; it says the training data is permissive/non-copyrighted. ([54](<https://huggingface.co/hexgrad/Kokoro-82M/blob/ad865fa460b4ca202b7e460cb0a514acfd2dcfaf/README.md>), [55](<https://huggingface.co/hexgrad/Kokoro-82M/blob/main/README.md>)) No real commentator voice is cloned.

Model page:  
`https://huggingface.co/hexgrad/Kokoro-82M`

Model weights direct:  
`https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/kokoro-v1_0.pth`

Config direct:  
`https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/config.json` ([56](<https://huggingface.co/hexgrad/Kokoro-82M/blob/main/config.json>))

PBP voice: `am_michael`  
Direct: `https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/voices/am_michael.pt`  
SHA-256: `9a443b79a4b22489a5b0ab7c651a0bcd1a30bef675c28333f06971abbd47bd37`. ([57](<https://huggingface.co/hexgrad/Kokoro-82M/blob/main/voices/am_michael.pt>))

Color voice: `af_heart`  
Direct: `https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/voices/af_heart.pt`  
SHA-256: `0ab5709b8ffab19bfd849cd11d98f75b60af7733253ad0d67b12382a102cb4ff`. ([58](<https://huggingface.co/hexgrad/Kokoro-82M/blob/main/voices/af_heart.pt>))

The official voice inventory gives `af_heart` its highest listed overall grade and lists `am_michael` as an American-English male voice. ([59](<https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md>))

Referee: `am_michael`, speed 0.92, EQ telephone/PA presence boost at 2.5 kHz.  
PA: `af_heart`, speed 0.96, low-pass 6.5 kHz + stadium convolution/echo.  
PBP: `am_michael`, speed 1.03, dry.  
Color: `af_heart`, speed 1.00, dry.

Generation command contract:

```text
python -m venv .asset-venv
.asset-venv/bin/pip install "kokoro>=0.3.1" soundfile
python scripts/assets/render-commentary.py \
  --manifest web/assets/audio/commentary/lines.json \
  --output web/assets/audio/commentary/rendered \
  --sample-rate 24000
```

Each template gets a stable ID such as `pbp.touchdown.01`. Variables with high combinatorial range — player names, scores, yard lines — are assembled from separately generated number/name/token clips **only if splice quality passes listening tests**. Preferred production approach is pre-render complete lines for the fixed four-team launch roster, which is tractable and sounds better.

Include upstream `LICENSE-KOKORO.txt` containing Apache 2.0 terms and a Credits entry `Synthetic commentary generated with Kokoro-82M (Apache-2.0 weights).`

If a future legal review rejects synthetic voice provenance, the fully specified fallback is to record the identical script bank with two non-celebrity voice actors under a signed worldwide perpetual work-for-hire/assignment permitting games, advertising, edits and redistribution. That is a licensing fallback, not an invitation for the coding agent to select another TTS system.

### Music and fictional fight songs

Do **not** license NCAA fight songs or use recognizable broadcast themes. Create original instrumental music procedurally and commit rendered files.

**Menu theme `gridiron-drive.wav`:** 112 BPM, 4/4, D minor, 8-bar loop. Chords one bar each: `Dm | Bb | F | C | Dm | Bb | C | C`. Melody scale degrees over D natural minor:
`5-5-b7-1' | 6-5-4-3 | 3-4-5-1' | b7-6-5-4 | 5-5-b7-1' | 6-5-4-3 | 2-4-5-b7 | 6-5-4-2`.
Use additive brass voices: fundamentals plus harmonics at 2× -10 dB, 3× -17 dB; kick is sine 75→45 Hz; snare is filtered noise. 31.4 s loop, 48 kHz stereo, -18 LUFS.

**RSU touchdown sting:** 132 BPM, Bb major, 4 bars, scale-degree fanfare `1-3-5-1' | 5-6-5-3 | 4-2-5-5 | 1' hold`.

**CTU sting:** 128 BPM, Eb major, `1-5-6-3 | 4-5-2-5 | 6-5-3-2 | 1 hold`.

**TUL sting:** 136 BPM, E major, syncopated `1-1-5-6 | 3-5-6-7 | 1'-7-6-5 | 1' hold`.

**OAK sting:** 124 BPM, G major, `1-3-4-5 | 6-5-3-2 | 4-2-5-5 | 1 hold`.

**Halftime/postgame music:** derivative arrangement of the menu harmony with no melody reuse from known songs; halftime 96 BPM, postgame 104 BPM.

Generation script: `scripts/assets/generate-music.py`, Python + NumPy standard synthesis; fixed sample rate 48 kHz; output PCM WAV. This guarantees original ownership and avoids music-clearance risk.

### Icons and UI graphics

No icon library is required. Build SVG primitives internally:

`play.svg`: filled triangle.  
`pause.svg`: two rectangles.  
`settings.svg`: 8-tooth geometric gear.  
`speaker.svg`: trapezoid + arcs.  
`timeout.svg`: `T` inside circle.  
`football.svg`: ellipse with four laces.  
`flag.svg`: triangular pennant.  
`replay.svg`: circular arrow.  
`chevron.svg`: 8 px round-cap stroke.  
`controller.svg`: simplified gamepad outline.

All use `viewBox="0 0 24 24"`, currentColor, stroke width 2, rounded joins. Destination `web/assets/icons/`. Because these are project-authored primitive vectors, there is no third-party attribution requirement.

### Animation manifest

Existing procedural actions remain primary. Add the following clip IDs to the project’s existing action/pose system rather than importing external mocap:

| Clip | Duration | Procedural recipe | Event |
|---|---:|---|---|
| `warmup_bounce` | 1.4 s loop | knee flex ±12°, heel lift alternating, shoulder sway | pregame |
| `throw_warmup` | 1.8 | existing throw action at 70% amplitude, no ball physics | pregame |
| `catch_warmup` | 1.8 | catch-high → tuck → idle | pregame |
| `break_huddle` | 0.8 | torso rise, first two locomotion strides | play selected |
| `ref_td` | 1.0 | both arms vertical 170° | touchdown |
| `ref_first_down` | 0.8 | right arm point 90° | first down |
| `ref_flag` | 0.6 | right hand throw gesture | penalty |
| `celebrate_point` | 1.6 | one-arm sky point, two-step decel | TD |
| `celebrate_spike` | 1.5 | ball hand downstroke; **visual ball duplicate only after authoritative TD and dead ball** | TD |
| `celebrate_flex` | 1.5 | both elbows 90°, chest rise | TD/sack |
| `celebrate_teammates` | 2.0 | scorer + nearest two teammates converge visually without moving authoritative bodies | TD |
| `defense_sack` | 1.4 | two-arm sweep + turn | sack |
| `interception_point` | 1.2 | point downfield after return ends | INT |
| `get_up_front` | 1.0 | prone → knee → stand | post-contact |
| `get_up_back` | 1.0 | supine → roll → knee → stand | post-contact |
| `sideline_idle` | 2.5 loop | small weight shift | timeout/halftime |

Acceptance: no clip causes visible foot sliding >0.35 m during grounded phases; no body snaps >25° in one render frame; authoritative position remains unchanged by celebration logic.

### Asset-to-event coverage matrix

| Event | Visual | Field SFX | Crowd | Voice | Music/UI |
|---|---|---|---|---|---|
| Title/menu | owned SVG/UI | Kenney UI | none | none | original menu theme |
| Pregame | stadium, warmups, tunnel | footsteps | stadium bed | PBP + PA | menu → stadium crossfade |
| Coin toss | referee/player rigs | whistle optional | bed low | referee | none |
| Huddle/presnap | player rig/play art | footsteps/cadence | situational bed | cadence | UI click |
| Snap | engine-bound rig | generated snap | bed | cadence tail | none |
| Block/tackle | contact clips | Kenney medium/heavy impacts | reaction | PBP when terminal | none |
| Pass | throw/catch clips | whoosh/catch impact | reaction | PBP | none |
| First down | ref point/banner | whistle | cheer | PA/PBP | 0.6 s original sting |
| Third down | scorebug accent | whistle from prior play | intensified bed/chant | PA | none |
| Sack | contact + defender celebration | heavy impact | polarity cheer | PBP/color | none |
| Turnover | return + celebration | catch/impact | polarity reversal | PBP | 0.8 s sting |
| Penalty | ref clip/banner | whistle | subdued | referee | none |
| Timeout | sideline | whistle | low bed | PBP/PA | low original bumper |
| End quarter | wide field | generated horn | bed | PBP | bumper |
| Halftime | recorded replays/stats | none | low | PBP/color | halftime original |
| TD | ref + celebration + replay | impact/whistle | maximum reaction | PBP/PA/color | team-original sting |
| FG/PAT | kick rig/posts | kick + optional upright | reaction | PBP/PA | short sting if good |
| Safety | ref/defense celebration | whistle | reaction | PBP/ref | defense sting |
| Postgame | celebration/replays/stats | horn | victory/away polarity | final PBP | postgame theme |

### Attribution manifest

Ship `THIRD_PARTY_ASSETS.md` with exactly:

`Kenney — Interface Sounds and Impact Sounds — CC0 1.0 — https://kenney.nl`  
`BeeProductive — "Football stadium.wav" and "Crowd cheer.wav" — CC0 1.0 — https://freesound.org/people/BeeProductive/`  
`Saira Condensed — The Saira Project Authors — SIL Open Font License 1.1 — https://github.com/Omnibus-Type/Saira`  
`Inter — The Inter Project Authors — SIL Open Font License 1.1 — https://github.com/rsms/inter`  
`Kokoro-82M — hexgrad — Apache License 2.0 — https://huggingface.co/hexgrad/Kokoro-82M`

Also include each upstream license text in `web/assets/licenses/`. Kenney and CC0 assets do not require credit, but documenting provenance is still required for internal audit. Kenney explicitly says attribution is not required and commercial use is allowed. ([43](<https://kenney.nl/support>))

## Dependency-ordered implementation packages and release gates

The sequence below is deliberately product-first. Work stops at a failed gate; additional AI sophistication, animation research or simulation expansion is not justified until the blocked consumer path works.

### Work package A — establish the real baseline

**A-001.** Merge the reviewed stationary-carrier repair into current main after CI on its exact final commit.  
**A-002.** Rebase `feat/playable-full-game` onto that main. Resolve engine conflicts by preserving shared repairs and reapplying only consumer live-input hooks.  
**A-003.** Remove or correct stale `web/play` comments that refer to the separate Saturday implementation so future agents cannot confuse products.  
**A-004.** Prove `play.html` launches and one run, one pass and one CPU possession use the shared engine.

**Stopping gate A:** instrument every play with `executorId`; no scrimmage or special-teams terminal result may originate outside a shared executor. Mutation test that replaces an executor result with an exception must make the consumer game visibly fail rather than silently fall back to random/simple football.

### Work package B — complete game rules and lifecycle

Implement authoritative game/clock state machine, four quarters, coin toss, halftime entitlement, timeout logic, two-minute warning, scoring, tries, safeties, dynamic kickoffs, punts, field goals and overtime.

**Stopping gate B:** 100 seeded complete games run headlessly from kickoff to final with zero invalid states: no negative clock, no fifth down, no possessionless live snap, no score without corresponding event, no impossible line-to-gain, no unended game. At least 10 games include OT through forced setup.

### Work package C — complete human control surface

Implement QB movement/targeting, ball-carrier action intents, defensive selection/action, kick meter, human returns and fair catches. Preserve shared engine outcome authority.

**Stopping gate C:** scripted browser inputs reach the same input functions used on phone; 100% of scripted snaps terminate. The stationary-carrier regression is explicitly included. Every gameplay phase has at least one meaningful human action, and a no-input path remains deterministic.

### Work package D — playbook and CPU

Implement required launch concepts that the engine can genuinely execute; no placeholder cards. Add situational CPU calls, timeouts and 4th-down decisions.

**Stopping gate D:** each exposed play produces its intended assignment set; mutate one assignment and its dedicated test fails. CPU cannot access opponent play choice. A 200-game seeded batch shows no single offensive call >35% of neutral 1st-and-10 choices unless team tendency explicitly demands it.

### Work package E — football presentation

Implement event stream, cameras, between-play behavior, TD/sack/turnover/quarter/halftime/postgame sequences and exact replay system.

**Stopping gate E:** automated event fixtures verify every presentation state enters and exits; presentation skipping leaves identical match state and frame checksum; replays never invoke physics. Visual error console is empty across two full browser games.

### Work package F — audio

Acquire/generate the fixed manifest assets, add mixer, crowd logic, commentary, PA/ref, captions and audio unlock.

**Stopping gate F:** every event in the coverage matrix produces the expected bus event; muted buses truly mute; commentary never overlaps referee; no two identical PBP templates within eight plays; a full game can be understood with eyes closed well enough to identify snap, tackle/dead ball, first down, scoring, turnover, timeout, quarter change and final.

### Work package G — mobile productization

Implement responsive UI, safe areas, left-handed controls, pause/background behavior, persistence, PWA caching and Capacitor 9 wrapper.

**Stopping gate G:** offline full game after install; background/resume at play-call, presnap and halftime; restart and rematch work; no touch target is obscured or intercepted on the four acceptance devices.

### Work package H — release acceptance

A build is **not complete** because unit tests, headless games or CI pass. It is complete only when all of these gates pass:

| Gate | Required evidence |
|---|---|
| Consumer entry | `play.html`, not another page, is the tested product |
| Full game | kickoff → both teams’ possessions → halftime → fourth quarter → final |
| Human agency | run, pass, QB movement, ball-carrier movement, defense, returns, kicks |
| Shared engine | no fabricated scrimmage, tackle, score, kick or CPU-drive outcome |
| Clock | visible game clock + play clock; stoppages, timeouts and period transitions verified |
| Scoring | TD, PAT, 2PT, FG, safety correctly change score and next state |
| Special teams | kickoff/return, punt/return, FG, PAT; touchback/fair catch |
| Turnovers | interception/fumble/recovery preserve live return and possession |
| Rules | core penalty enforcement and overtime |
| Stationary carrier | stalled human carrier is resolved by shared pursuit repair; no hanging snap |
| Presentation | pregame, huddle, cadence, whistles, TD celebration, turnover, halftime, final |
| Audio | crowd, field sounds, commentary, referee/PA, music, captions |
| Replay | exact recorded authoritative frames; no re-sim |
| Browser stability | zero uncaught exceptions, unhandled rejections or WebGL fatal errors through three complete games |
| Performance | device budgets above |
| Offline | airplane-mode game after install |
| Persistence | suspend/quit at safe boundary and resume correctly |
| Rematch | second complete game starts without stale score/clock/events |
| Licensing | every shipped external asset appears in manifest with source/license |
| Physical phone | complete games played on the four named acceptance devices |

The launch claim must use evidence wording such as: `Full consumer game completed on Pixel 6a, iPhone SE 3, Moto G Power 5G 2024 and iPhone 13; build <hash>; automated suites <run links>; zero known launch-blocking defects.` Until those statements are true, the product remains an implementation candidate.

The correct stopping condition for engine research is equally explicit: **do not begin new open-ended work on QB intelligence, collision fidelity, player differentiation or animation sophistication unless a reproducible defect encountered in the consumer game blocks one of these acceptance gates.** The repository’s own roadmap says the current priority is a coherent playable game, and its agent guidance says to share mechanics while avoiding another game loop. ([3](<https://github.com/micahp/gridiron-physics/blob/main/AGENTS.md>), [20](<https://github.com/micahp/gridiron-physics/blob/main/ROADMAP.md>))

The intended result is not merely that a football simulation can execute snaps. It is that a person can open Gridiron Physics on a phone and immediately recognize the complete rhythm of a football videogame: matchup, stadium, crowd, coin toss, kickoff, huddle, cadence, play call, snap, contact, whistle, scorebug, replay, touchdown celebration, halftime, clock pressure, fourth-quarter decision-making, final whistle and rematch — with every football outcome still coming from the shared engine rather than presentation code.
