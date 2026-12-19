# Week 14 engine comparison, partial report (2026-12-16)

## Result first

- No engine is close to real football yet. All are far worse than the betting market.
- The run game gives far too many yards in all engines except 2e8b5a5.
- 2e8b5a5 is the opposite case. Its passing does not work (2.9 completions of 71.4 tries).
- There are no sacks in any engine. The quarterback throws about 1 second after the snap.
- Eight engines give only five different results.

## What is in this report

- 605 of 1,200 games were done at grading time.
- The comparison uses only the games and seeds that all 8 engines finished: 38 seeds. These are ATL at CLE, BUF at GB, CHI at MIA (10 seeds each) and DEN at NYJ (8 seeds).
- 4 games are too few to rank prediction skill. Football numbers are already clear.

## Engines that are twins

| Twins | Same plays |
|---|---|
| 469ff1d and c7c2005 | 75 of 75 seeds |
| 79af483 and 523823a | 90 of 90 seeds |
| 9eb885f and bc8b58a | 38 of 39 seeds |

"Same plays" means the same play types, yards, downs and field positions. All other engine pairs matched in 0 seeds. They differ from the first play.

bc8b58a ran with a runner fix for its field position bug. Without the fix it cannot finish a game.

## 1. Prediction (same 4 games)

| Measure | 9eb885f + bc8b58a | 79af483 + 523823a | 447572e | 469ff1d + c7c2005 | 2e8b5a5 |
|---|---|---|---|---|---|
| Winners right | 2 of 4 | 3 of 4 | 0 of 4 | 1 of 4 | 1 of 3 |
| Win Brier (lower is better) | 0.510 | 0.260 | 0.840 | 0.790 | 0.348 |
| Margin error, points | 29.3 | 77.8 | 35.5 | 38.4 | 11.4 |
| Total error, points | 52.1 | 124.2 | 64.9 | 77.1 | 24.1 |
| Spread side right | 2 of 4 | 3 of 4 | 2 of 4 | 2 of 4 | 2 of 4 |
| Over/under side right | 4 of 4 | 4 of 4 | 4 of 4 | 4 of 4 | 0 of 4 |
| Player prop side right | 45.0% | 46.6% | 50.2% | 53.9% | 40.2% |
| Player prop Brier | 0.510 | 0.512 | 0.443 | 0.433 | 0.583 |

References on the same 4 games:

| Reference | Winners right | Win Brier | Margin error | Total error |
|---|---|---|---|---|
| Betting market | 4 of 4 | 0.117 | 5.6 | 10.8 |
| Model run of 12-13 | 3 of 4 | 0.202 | 4.4 | 15.5 |

Market player prop Brier: 0.244.

## 2. Football production (per team per game, same 4 games)

| Measure | Real Week 14 | 9eb885f + bc8b58a | 79af483 + 523823a | 447572e | 469ff1d + c7c2005 | 2e8b5a5 |
|---|---|---|---|---|---|---|
| Points | 26.9 | 53.4 | 89.3 | 59.6 | 65.6 | 14.8 |
| Pass attempts | 36.0 | 55.3 | 55.4 | 49.4 | 50.4 | 71.4 |
| Completions | 23.4 | 15.2 | 15.8 | 19.7 | 20.1 | 2.9 |
| Passing yards | 255.6 | 230.6 | 229.2 | 286.5 | 285.2 | 42.2 |
| Interceptions thrown | 0.4 | 2.3 | 2.3 | 1.6 | 1.6 | 4.8 |
| Rush attempts | 26.5 | 40.4 | 42.2 | 37.2 | 36.8 | 46.3 |
| Rushing yards | 110.8 | 326.2 | 608.2 | 331.9 | 325.9 | 19.0 |
| Offensive touchdowns | 3.0 | 6.1 | 11.4 | 7.4 | 7.7 | 0.9 |
| Field goal tries | 2.5 | 3.9 | 2.9 | 2.8 | 3.2 | 7.2 |
| Field goals made | 2.1 | 1.4 | 1.0 | 0.9 | 2.4 | 0.8 |
| Plays | n/a | 95.7 | 97.7 | 86.6 | 87.2 | 117.8 |
| Drives | n/a | 23.5 | 25.9 | 21.5 | 22.2 | 36.2 |
| Punts | n/a | 5.8 | 5.0 | 5.1 | 5.1 | 13.6 |
| Turnovers on downs | n/a | 4.2 | 3.3 | 3.6 | 3.6 | 11.9 |
| Fumbles | n/a | 5.1 | 6.2 | 5.1 | 5.4 | 6.3 |
| Kickoff returns | n/a | 5.5 | 8.3 | 5.9 | 6.7 | 2.3 |
| Punt returns | n/a | 2.2 | 2.0 | 1.8 | 2.0 | 6.0 |
| Block engagements | n/a | 562.1 | 627.4 | 537.9 | 537.1 | 877.2 |
| Block sheds | n/a | 176.5 | 209.1 | 176.8 | 176.5 | 280.7 |
| Broken tackles | n/a | 42.2 | 43.2 | 38.6 | 38.8 | 44.7 |
| Tackles | n/a | 58.3 | 54.4 | 56.0 | 56.2 | 51.9 |
| Pass deflections | n/a | 46.9 | 46.6 | 46.1 | 47.8 | 64.3 |
| Sacks | 1.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |

## 3. Engine behavior (same 4 games)

| Measure | 9eb885f + bc8b58a | 79af483 + 523823a | 447572e | 469ff1d + c7c2005 | 2e8b5a5 |
|---|---|---|---|---|---|
| Seeds that passed the score check | 14 of 38 | 0 of 38 | 5 of 38 | 1 of 38 | 38 of 38 |
| Pass share of run and pass | 58% | 57% | 57% | 58% | 61% |
| Goes for it on 4th down | 37% | 38% | 38% | 37% | 31% |
| 4th downs per game | 30.4 | 25.1 | 25.4 | 26.1 | 60.3 |
| Drives per game | 47.0 | 51.9 | 43.1 | 44.3 | 72.3 |
| Penalty flags per game | 0.0 | 0.0 | 0.0 | 0.0 | 4.1 |
| Total points per game | 106.8 | 178.6 | 119.2 | 131.3 | 29.7 |

The score check only rejects scores that are too high. So 2e8b5a5 passes it, but it is not good football.

Capabilities, from the first seed of each game:

- Field goals work only in 469ff1d and c7c2005 (77% made, real 85%). All other engines make 36% or less.
- Penalties show only in 2e8b5a5 (it has pass interference). The box score still does not count them.
- 2e8b5a5 does not have: assisted tackles, fair catch signal, kick contact, pass body tip.
- The engine's own physics warning list is empty on all 7,152 plays checked. This is not a separate physics test.

## Why there are no sacks

- I replayed 3 games on c7c2005: 288 pass plays.
- The ball left the quarterback 1.03 seconds after the snap (middle value). The slowest was 1.05 seconds.
- In the NFL the normal time is about 2.5 to 3 seconds.
- A blocker was beaten before the throw on 141 of those plays. The rusher did not get there in time.
- The quarterback never reported pressure.
- Cause: `engine/autonomous/passing.js:1163`. The quarterback waits 0.75 seconds after he gets the snap, then reads and throws. The code comment says this is a game timing, not an NFL timing.

## Current engine (c7c2005), all 12 games it has done

| Measure | c7c2005 | Market |
|---|---|---|
| Winners right | 5 of 12 | 8 of 12 |
| Win Brier | 0.451 | 0.180 |
| Margin error | 25.3 | 11.7 |
| Total error | 76.3 | 12.9 |
| Spread side right | 7 of 12 | n/a |
| Over/under side right | 8 of 12 | n/a |
| Prop side right | 51.5% | n/a |
| Prop Brier | 0.440 | 0.243 |

The over/under record is not a skill. The engine totals are so high that it always picks over.

| Game | Seeds | Average score (away to home) | Home win |
|---|---|---|---|
| ATL at CLE | 10 | 74 to 83 | 60% |
| BUF at GB | 10 | 58 to 94 | 100% |
| CHI at MIA | 10 | 27 to 66 | 100% |
| DEN at NYJ | 10 | 29 to 94 | 100% |
| HOU at WAS | 10 | 46 to 63 | 90% |
| IND at PHI | 10 | 46 to 69 | 90% |
| KC at CIN | 10 | 48 to 68 | 90% |
| LAC at LV | 10 | 88 to 66 | 10% |
| LA at SF | 10 | 46 to 35 | 30% |
| MIN at NE | 10 | 50 to 62 | 70% |
| NO at CAR | 10 | 42 to 66 | 80% |
| NYG at SEA | 8 | 91 to 91 | 38% |

Player props by market:

| Market | Graded | Side right | Brier | Market Brier |
|---|---|---|---|---|
| receiving yards | 4689 | 47% | 0.492 | 0.246 |
| rushing yards | 2543 | 55% | 0.405 | 0.245 |
| passing yards | 1954 | 57% | 0.391 | 0.238 |
| rushing receiving yards | 1134 | 59% | 0.350 | 0.250 |
| receptions | 1066 | 43% | 0.546 | 0.233 |
| passing rushing yards | 782 | 54% | 0.426 | 0.250 |
| rush attempts | 412 | 44% | 0.453 | 0.243 |
| pass attempts | 232 | 58% | 0.331 | 0.250 |
| pass completions | 195 | 56% | 0.380 | 0.248 |
| passing touchdowns | 172 | 55% | 0.388 | 0.214 |
| interceptions thrown | 147 | 50% | 0.305 | 0.244 |

## How to read this

- Brier: 0 is perfect. 0.25 is the same as a coin flip.
- Props use the same lines as the 12-13 grade, with one row for each book.
- PIT at JAX has no prop lines in that file.
- Files are in `/root/runs/week-14/engine-compare-20261216/report/`.
