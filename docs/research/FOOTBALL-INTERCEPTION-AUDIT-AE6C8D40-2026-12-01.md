# Interception audit: ae6c8d40 (LV at CLE, seed 300025)

Scope: every interception play in the QB-change engine run `ae6c8d40`, with the full play detail and player movement. Each play was rerun through engine `ae6c8d40` (pin `ae6c8d40`, research LP admission commit `40f3b257`) with its restored stored call. Every rerun result matched the stored result exactly. Full frames and events for each play are in `interceptions/ae6c8d40/play-seqNNN.json`.

Team codes: the record uses A and B. Final score in this run: LV 97 (away), CLE 20 (home). Points by code: {"A": 20, "B": 97}. Code B is LV, code A is CLE.

## Counts across runs

| Run | Engine | Interceptions | Interception returns for TD |
|---|---|---|---|
| ctrl-2e8b5a5c | 2e8b5a5c | 14 | 0 |
| 80f0f545 | 80f0f545 | 0 | 0 |
| ae6c8d40 | ae6c8d40 | 10 | 6 |
| 86a4b220 | 86a4b220 | 7 | 2 |
| 2e4a8aca | 2e4a8aca | 7 | 2 |
| 992b2ace | 992b2ace | 7 | 2 |
| 8e5e02b8 | 8e5e02b8 | 7 | 2 |

2e4a8aca, 992b2ace and 8e5e02b8 have the same game records as 86a4b220 apart from provenance and timing fields, so their counts are the same.

## Summary of the ae6c8d40 interceptions

Ten interceptions. Six were returned for touchdowns.

| Seq | Drive | Qtr, clock | Down and distance | LOS (yards from goal) | Passer | Interceptor | Returner | Return yards | Return TD |
|---|---|---|---|---|---|---|---|---|---|
| 11 | 2 | Q1 799s | 3 & 10 | 36 | 00-0041562 | 00-0036974 | 00-0036974 | 25 | no |
| 96 | 21 | Q2 434s | 3 & 10 | 63 | 00-0033537 | 00-0034376 | 00-0034376 | 37 | yes |
| 99 | 22 | Q2 376s | 3 & 8 | 50 | 00-0033537 | 00-0034376 | 00-0034376 | 34 | no |
| 111 | 26 | Q2 120s | 3 & 9 | 69 | 00-0033537 | 00-0034376 | 00-0034376 | 32 | yes |
| 129 | 31 | Q3 891s | 2 & 10 | 27 | 00-0033537 | 00-0034376 | 00-0034376 | 27 | yes |
| 134 | 33 | Q3 792s | 1 & 10 | 36 | 00-0041562 | 00-0036974 | 00-0036974 | 27 | no |
| 147 | 37 | Q3 672s | 1 & 10 | 95 | 00-0041562 | 00-0036974 | 00-0036974 | 7 | yes |
| 204 | 52 | Q4 847s | 1 & 10 | 21 | 00-0041562 | 00-0036974 | 00-0036974 | 24 | yes |
| 207 | 53 | Q4 831s | 3 & 10 | 25 | 00-0041562 | 00-0036974 | 00-0036974 | 27 | yes |
| 281 | 71 | Q4 13s | 3 & 9 | 31 | 00-0033537 | 00-0034376 | 00-0034376 | 34 | no |

## Seq 11, drive 2
- Quarter 1, clock 799 s, 3 and 10, LOS 36 yards from goal.
- Offense team code B. Points scored on this drive: None (team None).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0041562. Interceptor 00-0036974. Returner 00-0036974. Return yards 25. Return TD no. Interception at t=1.92 s, ball spot (33.1, 41.4).
- Rerun equal to stored result: True. Frames: 170 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0041562", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040122", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040871", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039349", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0034365", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037093", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0037291", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038563", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0041562"}
- t=0.00 decision {"t": 0, "player_id": "00-0040122", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0041562", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.42 contact {"t": 0.41666666666666713, "player_id": "00-0034365", "opponent_id": "00-0039852"}
- t=0.42 block_engage {"t": 0.41666666666666713, "blocker_id": "00-0034365", "defender_id": "00-0039852"}
- t=0.47 hit {"t": 0.4666666666666673, "a": "00-0037825", "b": "00-0033131", "closing": 3.8998459299402177, "impulse": 304.52605680911154}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037825", "opponent_id": "00-0033131"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037825", "defender_id": "00-0033131"}
- t=0.52 contact {"t": 0.5166666666666673, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=0.52 block_engage {"t": 0.5166666666666673, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0034365", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.56 hit {"t": 0.5583333333333338, "a": "00-0034759", "b": "00-0038574", "closing": 3.8282292352596987, "impulse": 286.12706341245087}
- t=0.57 contact {"t": 0.5666666666666671, "player_id": "00-0034759", "opponent_id": "00-0038574"}
- t=0.57 block_engage {"t": 0.5666666666666671, "blocker_id": "00-0034759", "defender_id": "00-0038574"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.63 decision {"t": 0.6333333333333335, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.67 route_break {"t": 0.6666666666666667, "player_id": "00-0037291", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.72 hit {"t": 0.7249999999999999, "a": "00-0039349", "b": "00-0033131", "closing": 3.867567620024496, "impulse": 314.4683336769889}
- t=0.75 route_break {"t": 0.7499999999999998, "player_id": "00-0038563", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.92 hit {"t": 0.9166666666666659, "a": "00-0037093", "b": "00-0034856", "closing": 12.456824385798129, "impulse": 650.625005302734}
- t=0.94 hit {"t": 0.9416666666666658, "a": "00-0037291", "b": "00-0036974", "closing": 7.673774325967496, "impulse": 375.3052825676545}
- t=1.04 throw {"t": 1.0416666666666654, "quarterback_id": "00-0041562", "target_id": "00-0038563", "accuracy_rating": 75, "accuracy_sigma_yards": 0.6926763167552282, "separation_yards": 2.6626134096007616, "lane_risk": 0, "pressure_ya
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0041562", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.7 yd separation"}
- t=1.05 decision {"t": 1.0499999999999987, "player_id": "00-0041562", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=1.17 protection_release {"t": 1.166666666666665, "player_id": "00-0040122", "role": "O.RB"}
- t=1.27 hit {"t": 1.2666666666666646, "a": "00-0037093", "b": "00-0034856", "closing": 2.7468073993028965, "impulse": 143.466867910134}
- t=1.28 decision {"t": 1.2833333333333312, "player_id": "00-0040122", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.30 decision {"t": 1.2999999999999978, "player_id": "00-0037291", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.32 decision {"t": 1.3166666666666644, "player_id": "00-0037093", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.35 decision {"t": 1.3499999999999976, "player_id": "00-0036974", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.40 decision {"t": 1.3999999999999975, "player_id": "00-0038563", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.55 block_release {"t": 1.549999999999997, "blocker_id": "00-0034365", "defender_id": "00-0039852", "by": "00-0039852"}
- t=1.55 shed {"t": 1.549999999999997, "by": "00-0039852", "from": "00-0034365"}
- t=1.63 block_release {"t": 1.63333333333333, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": "00-0040685"}
- t=1.63 shed {"t": 1.63333333333333, "by": "00-0040685", "from": "00-0037829"}
- t=1.73 hit {"t": 1.7333333333333296, "a": "00-0040122", "b": "00-0040685", "closing": 2.7989484260856723, "impulse": 178.0910750966967}
- t=1.85 decision {"t": 1.8499999999999959, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=1.90 hit {"t": 1.8999999999999957, "a": "00-0039349", "b": "00-0039852", "closing": 3.2336035172552418, "impulse": 239.1467562488906}
- t=1.92 interception {"t": 1.9249999999999956, "player_id": "00-0036974", "at": {"x": 33.14071497471746, "y": 41.419343437286535}, "time": 1.9249999999999956}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0036974", "role": "D.RCB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0036974", "role": "D.RCB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0033131", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0036282", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0038715", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040261", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040579", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040685", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0034365", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0037093", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0037291", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0037829", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0038563", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0039349", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040122", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040871", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0041562", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0034759", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0037825", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.14 decision {"t": 2.1416666666666617, "player_id": "00-0040579", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.16 decision {"t": 2.1583333333333283, "player_id": "00-0036282", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.16 decision {"t": 2.1583333333333283, "player_id": "00-0038563", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0038715", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0039417", "role": "D.NB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0039349", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0041562", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.21 decision {"t": 2.208333333333328, "player_id": "00-0040261", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.30 decision {"t": 2.2999999999999945, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.47 decision {"t": 2.4666666666666606, "player_id": "00-0034856", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.55 contact {"t": 2.5499999999999936, "player_id": "00-0034365", "opponent_id": "00-0039852"}
- t=2.55 block_engage {"t": 2.5499999999999936, "blocker_id": "00-0034365", "defender_id": "00-0039852"}
- t=2.62 decision {"t": 2.6249999999999933, "player_id": "00-0040122", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.67 decision {"t": 2.674999999999993, "player_id": "00-0037291", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.67 decision {"t": 2.674999999999993, "player_id": "00-0034365", "role": "O.TE", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.92 block_release {"t": 2.9249999999999923, "blocker_id": "00-0034759", "defender_id": "00-0038574", "by": "00-0034759"}
- t=2.92 shed {"t": 2.9249999999999923, "by": "00-0034759", "from": "00-0038574"}
- t=3.02 decision {"t": 3.024999999999992, "player_id": "00-0034759", "role": "O.LT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=3.12 decision {"t": 3.1249999999999916, "player_id": "00-0037093", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.36 block_release {"t": 3.358333333333324, "blocker_id": "00-0034365", "defender_id": "00-0039852", "by": null}
- t=3.42 decision {"t": 3.4249999999999905, "player_id": "00-0034365", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.42 decision {"t": 3.4249999999999905, "player_id": "00-0040871", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.56 decision {"t": 3.5583333333333234, "player_id": "00-0037829", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.80 decision {"t": 3.799999999999989, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=3.84 hit {"t": 3.8416666666666557, "a": "00-0039349", "b": "00-0040579", "closing": 5.366331197812631, "impulse": 381.1292220156566}
- t=3.87 decision {"t": 3.874999999999989, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=3.87 contact {"t": 3.874999999999989, "player_id": "00-0039349", "opponent_id": "00-0040579"}
- t=3.87 block_engage {"t": 3.874999999999989, "blocker_id": "00-0039349", "defender_id": "00-0040579"}
- t=3.92 decision {"t": 3.9249999999999887, "player_id": "00-0034759", "role": "O.LT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.92 decision {"t": 3.9249999999999887, "player_id": "00-0039349", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=3.97 hit {"t": 3.9749999999999885, "a": "00-0039349", "b": "00-0036282", "closing": 5.100102710266334, "impulse": 330.81723576885486}
- t=4.02 decision {"t": 4.02499999999999, "player_id": "00-0040685", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.05 decision {"t": 4.049999999999991, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.27 hit {"t": 4.266666666666668, "a": "00-0037291", "b": "00-0039852", "closing": 4.604878328479154, "impulse": 256.8113704916175}
- t=4.30 contact {"t": 4.300000000000003, "player_id": "00-0034759", "opponent_id": "00-0038574"}
- t=4.30 block_engage {"t": 4.300000000000003, "blocker_id": "00-0034759", "defender_id": "00-0038574"}
- t=4.30 contact {"t": 4.300000000000003, "player_id": "00-0037291", "opponent_id": "00-0039852"}
- t=4.30 block_engage {"t": 4.300000000000003, "blocker_id": "00-0037291", "defender_id": "00-0039852"}
- t=4.33 decision {"t": 4.325000000000005, "player_id": "00-0034759", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.43 decision {"t": 4.42500000000001, "player_id": "00-0037291", "role": "O.WR2", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.46 decision {"t": 4.458333333333345, "player_id": "00-0037093", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=4.64 hit {"t": 4.641666666666687, "a": "00-0034365", "b": "00-0036282", "closing": 2.974385076999279, "impulse": 172.47047686639146}
- t=4.96 decision {"t": 4.9583333333333695, "player_id": "00-0037829", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=5.07 decision {"t": 5.066666666666708, "player_id": "00-0040579", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.08 decision {"t": 5.075000000000042, "player_id": "00-0037829", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.13 tackle {"t": 5.125000000000044, "by": "00-0040122", "on": "00-0036974", "closing": 3.059754678408846, "energy": 213.70859611431842}
- t=5.13 decision {"t": 5.125000000000044, "player_id": "00-0040122", "role": "O.RB", "assignment": "finish the tackle", "decision": "wrap and drive through the carrier"}
- t=5.13 decision {"t": 5.125000000000044, "player_id": "00-0036974", "role": "D.RCB", "assignment": "protect the football", "decision": "fight for forward progress"}
- t=5.13 tackle_attempt {"t": 5.125000000000044, "defender_id": "00-0040122", "carrier_id": "00-0036974", "carrier_spot": {"x": 54.33102858664859, "y": 33.831777973488805}, "closing_speed": 3.35, "chance": 0.538}
- t=5.13 decision {"t": 5.125000000000044, "player_id": "00-0036974", "role": "D.RCB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=5.13 decision {"t": 5.125000000000044, "player_id": "00-0040122", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.18 hit {"t": 5.183333333333381, "a": "00-0040122", "b": "00-0036974", "closing": 3.03380781645421, "impulse": 155.12609519323067}
- t=5.33 block_release {"t": 5.325000000000054, "blocker_id": "00-0034759", "defender_id": "00-0038574", "by": "00-0034759"}
- t=5.33 shed {"t": 5.325000000000054, "by": "00-0034759", "from": "00-0038574"}
- t=5.36 decision {"t": 5.358333333333389, "player_id": "00-0036282", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.43 decision {"t": 5.425000000000059, "player_id": "00-0034759", "role": "O.LT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.61 block_release {"t": 5.608333333333402, "blocker_id": "00-0037825", "defender_id": "00-0033131", "by": null}
- t=5.61 block_release {"t": 5.608333333333402, "blocker_id": "00-0039349", "defender_id": "00-0040579", "by": null}
- t=5.61 block_release {"t": 5.608333333333402, "blocker_id": "00-0037291", "defender_id": "00-0039852", "by": null}
- t=5.61 whistle {"t": 5.608333333333402, "reason": "tackle", "ball_spot": {"x": 57.645089286850734, "y": 32.8222155782983}, "time": 5.608333333333402}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0041562 | O | QB | (41.2, 26.7) | (44.3, 26.7) | (54.2, 35.7) | 25.3 | 8.39 |
| 00-0040122 | O | RB | (41.6, 25.2) | (39.1, 26.7) | (58.4, 32.9) | 30.3 | 9.67 |
| 00-0034759 | O | LT | (36.3, 24.4) | (38.3, 25.2) | (41.5, 26.1) | 8.3 | 3.47 |
| 00-0037829 | O | LG | (36.3, 25.5) | (38.0, 25.9) | (44.1, 31.2) | 10.6 | 6.17 |
| 00-0037825 | O | C | (36.3, 26.7) | (38.7, 27.3) | (35.3, 25.9) | 6.5 | 1.95 |
| 00-0040871 | O | RG | (36.3, 27.8) | (37.8, 27.7) | (48.5, 32.0) | 13.9 | 7.06 |
| 00-0039349 | O | RT | (36.3, 28.9) | (37.0, 27.9) | (44.2, 35.2) | 15.5 | 6.18 |
| 00-0034365 | O | TE | (36.3, 30.3) | (38.1, 28.9) | (50.3, 33.6) | 20.4 | 7.81 |
| 00-0037093 | O | WR1 | (36.7, 9.7) | (31.4, 11.4) | (36.5, 22.8) | 19.3 | 7.98 |
| 00-0037291 | O | WR2 | (36.7, 43.7) | (30.3, 38.3) | (50.8, 34.1) | 31.0 | 9.16 |
| 00-0038563 | O | WR3 | (36.7, 33.3) | (33.7, 43.6) | (57.0, 33.2) | 38.9 | 10.34 |
| 00-0038574 | D | LEDGE | (35.3, 23.1) | (38.3, 24.3) | (43.5, 27.0) | 11.4 | 5.49 |
| 00-0040685 | D | LDT | (35.6, 25.5) | (38.4, 26.6) | (46.4, 30.5) | 12.8 | 6.87 |
| 00-0033131 | D | RDT | (35.6, 27.8) | (37.7, 27.0) | (34.6, 25.6) | 6.7 | 2.73 |
| 00-0039852 | D | REDGE | (35.3, 30.3) | (37.4, 28.5) | (51.0, 33.2) | 23.0 | 7.74 |
| 00-0040261 | D | WLB | (31.8, 23.5) | (29.3, 13.2) | (40.4, 27.9) | 34.5 | 8.13 |
| 00-0040579 | D | MLB | (31.6, 26.7) | (31.6, 25.1) | (44.3, 34.5) | 21.3 | 8.02 |
| 00-0034856 | D | LCB | (29.4, 9.7) | (30.5, 10.0) | (32.2, 23.7) | 18.4 | 8.84 |
| 00-0036974 | D | RCB | (29.4, 43.7) | (32.9, 42.7) | (57.8, 33.0) | 32.9 | 8.46 |
| 00-0039417 | D | NB | (30.6, 33.3) | (35.8, 42.1) | (33.5, 41.1) | 23.1 | 9.07 |
| 00-0036282 | D | SS | (27.6, 24.2) | (28.7, 30.8) | (48.2, 34.2) | 29.0 | 8.72 |
| 00-0038715 | D | FS | (22.8, 28.2) | (13.6, 26.4) | (39.4, 32.3) | 36.5 | 8.76 |

Ball: start (36.0, 26.7), end (57.6, 32.8).

## Seq 96, drive 21
- Quarter 2, clock 434 s, 3 and 10, LOS 63 yards from goal.
- Offense team code A. Points scored on this drive: 7 (team B).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0033537. Interceptor 00-0034376. Returner 00-0034376. Return yards 37. Return TD yes. Interception at t=1.58 s, ball spot (63.2, 37.4).
- Rerun equal to stored result: True. Frames: 224 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0033537", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040162", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0041049", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035234", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0036407", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0039920", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0041547", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0033537"}
- t=0.00 decision {"t": 0, "player_id": "00-0040162", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0033537", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.30 decision {"t": 0.3000000000000001, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.40 contact {"t": 0.4000000000000004, "player_id": "00-0040663", "opponent_id": "00-0036479"}
- t=0.40 block_engage {"t": 0.4000000000000004, "blocker_id": "00-0040663", "defender_id": "00-0036479"}
- t=0.47 contact {"t": 0.4666666666666673, "player_id": "00-0035526", "opponent_id": "00-0037262"}
- t=0.47 block_engage {"t": 0.4666666666666673, "blocker_id": "00-0035526", "defender_id": "00-0037262"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037818", "opponent_id": "00-0040199"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037818", "defender_id": "00-0040199"}
- t=0.52 decision {"t": 0.5166666666666673, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.57 decision {"t": 0.5666666666666671, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.68 hit {"t": 0.675, "a": "00-0041030", "b": "00-0034275", "closing": 4.158850216262069, "impulse": 334.3147965421642}
- t=0.70 route_break {"t": 0.7, "player_id": "00-0039920", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.73 contact {"t": 0.7333333333333332, "player_id": "00-0041030", "opponent_id": "00-0034275"}
- t=0.73 block_engage {"t": 0.7333333333333332, "blocker_id": "00-0041030", "defender_id": "00-0034275"}
- t=0.79 route_break {"t": 0.7916666666666663, "player_id": "00-0041547", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.87 decision {"t": 0.8749999999999993, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0036407", "b": "00-0036901", "closing": 12.568576227176738, "impulse": 621.1340524426217}
- t=0.92 throw {"t": 0.9249999999999992, "quarterback_id": "00-0033537", "target_id": "00-0041547", "accuracy_rating": 76, "accuracy_sigma_yards": 0.6519359958570167, "separation_yards": 2.9462227683316344, "lane_risk": 0, "pressure_ya
- t=0.92 decision {"t": 0.9249999999999992, "player_id": "00-0033537", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.9 yd separation"}
- t=0.93 decision {"t": 0.9333333333333325, "player_id": "00-0033537", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0041049", "b": "00-0037262", "closing": 3.0237378214375297, "impulse": 238.19331475253097}
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0036407", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.04 hit {"t": 1.0416666666666654, "a": "00-0039920", "b": "00-0041563", "closing": 2.529970212457765, "impulse": 130.6695425947781}
- t=1.20 decision {"t": 1.1999999999999982, "player_id": "00-0039920", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.20 protection_release {"t": 1.1999999999999982, "player_id": "00-0040162", "role": "O.RB"}
- t=1.31 decision {"t": 1.3083333333333311, "player_id": "00-0041547", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.40 decision {"t": 1.3999999999999975, "player_id": "00-0034376", "role": "D.NB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0040162", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0041563", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.58 interception {"t": 1.5833333333333302, "player_id": "00-0034376", "at": {"x": 63.20887069663583, "y": 37.3668966943246}, "time": 1.5833333333333302}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034376", "role": "D.NB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034376", "role": "D.NB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0037262", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041563", "role": "D.RCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0033537", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0035234", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036407", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0039920", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0040162", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041049", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041547", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0035526", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0037818", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0040663", "role": "O.TE", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041030", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.78 decision {"t": 1.7833333333333294, "player_id": "00-0034973", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.80 decision {"t": 1.799999999999996, "player_id": "00-0036293", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.80 decision {"t": 1.799999999999996, "player_id": "00-0037074", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.80 decision {"t": 1.799999999999996, "player_id": "00-0033537", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.82 decision {"t": 1.8166666666666627, "player_id": "00-0036901", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.82 hit {"t": 1.824999999999996, "a": "00-0041547", "b": "00-0041563", "closing": 3.3131241432902083, "impulse": 161.12808009705452}
- t=1.83 decision {"t": 1.8333333333333293, "player_id": "00-0040868", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.98 decision {"t": 1.9833333333333287, "player_id": "00-0035234", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.12 decision {"t": 2.116666666666662, "player_id": "00-0041563", "role": "D.RCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.12 decision {"t": 2.116666666666662, "player_id": "00-0039920", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.25 decision {"t": 2.2499999999999947, "player_id": "00-0040162", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.56 decision {"t": 2.558333333333327, "player_id": "00-0036407", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.72 decision {"t": 2.7166666666666597, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.96 decision {"t": 2.9583333333333255, "player_id": "00-0041547", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.22 decision {"t": 3.216666666666658, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=3.23 decision {"t": 3.2333333333333245, "player_id": "00-0041049", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.33 decision {"t": 3.333333333333324, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.13 decision {"t": 4.133333333333328, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.42 block_release {"t": 4.416666666666676, "blocker_id": "00-0041030", "defender_id": "00-0034275", "by": "00-0041030"}
- t=4.42 shed {"t": 4.416666666666676, "by": "00-0041030", "from": "00-0034275"}
- t=4.53 hit {"t": 4.525000000000015, "a": "00-0040162", "b": "00-0041563", "closing": 5.6456932533173765, "impulse": 282.36680481728814}
- t=4.56 decision {"t": 4.55833333333335, "player_id": "00-0041030", "role": "O.LT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=4.62 decision {"t": 4.616666666666686, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.91 hit {"t": 4.908333333333367, "a": "00-0039920", "b": "00-0041563", "closing": 2.5668573917511903, "impulse": 132.5747155577439}
- t=5.05 block_release {"t": 5.050000000000041, "blocker_id": "00-0037818", "defender_id": "00-0040199", "by": "00-0037818"}
- t=5.05 shed {"t": 5.050000000000041, "by": "00-0037818", "from": "00-0040199"}
- t=5.05 contact {"t": 5.050000000000041, "player_id": "00-0041547", "opponent_id": "00-0037074"}
- t=5.05 block_engage {"t": 5.050000000000041, "blocker_id": "00-0041547", "defender_id": "00-0037074"}
- t=5.08 decision {"t": 5.083333333333376, "player_id": "00-0041547", "role": "O.WR3", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=5.13 decision {"t": 5.125000000000044, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.13 decision {"t": 5.125000000000044, "player_id": "00-0041030", "role": "O.LT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.16 decision {"t": 5.158333333333379, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.16 decision {"t": 5.158333333333379, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.16 decision {"t": 5.158333333333379, "player_id": "00-0037818", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.18 contact {"t": 5.183333333333381, "player_id": "00-0039920", "opponent_id": "00-0041563"}
- t=5.18 block_engage {"t": 5.183333333333381, "blocker_id": "00-0039920", "defender_id": "00-0041563"}
- t=5.32 decision {"t": 5.316666666666721, "player_id": "00-0039920", "role": "O.WR2", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=5.46 decision {"t": 5.458333333333394, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.58 decision {"t": 5.5833333333334005, "player_id": "00-0035234", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=5.58 block_release {"t": 5.5833333333334005, "blocker_id": "00-0041547", "defender_id": "00-0037074", "by": "00-0041547"}
- t=5.58 shed {"t": 5.5833333333334005, "by": "00-0041547", "from": "00-0037074"}
- t=5.70 hit {"t": 5.700000000000073, "a": "00-0040663", "b": "00-0040868", "closing": 4.1683493007352235, "impulse": 231.4086458674572}
- t=5.71 decision {"t": 5.708333333333407, "player_id": "00-0041547", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.83 decision {"t": 5.833333333333413, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.83 decision {"t": 5.833333333333413, "player_id": "00-0041547", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.02 block_release {"t": 6.016666666666755, "blocker_id": "00-0040663", "defender_id": "00-0036479", "by": "00-0040663"}
- t=6.02 shed {"t": 6.016666666666755, "by": "00-0040663", "from": "00-0036479"}
- t=6.13 decision {"t": 6.133333333333428, "player_id": "00-0040663", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.24 decision {"t": 6.241666666666767, "player_id": "00-0037818", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.52 decision {"t": 6.51666666666678, "player_id": "00-0040162", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.54 broken_tackle {"t": 6.5416666666667815, "defender_id": "00-0033537", "carrier_id": "00-0034376", "carrier_spot": {"x": 93.6959573277523, "y": 34.08321648349487}, "closing_speed": 2.77}
- t=6.54 decision {"t": 6.5416666666667815, "player_id": "00-0033537", "role": "O.QB", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=6.57 decision {"t": 6.566666666666783, "player_id": "00-0033537", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=6.78 decision {"t": 6.78333333333346, "player_id": "00-0041563", "role": "D.RCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.95 decision {"t": 6.950000000000135, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.97 decision {"t": 6.966666666666803, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=7.13 decision {"t": 7.133333333333478, "player_id": "00-0041049", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=7.28 decision {"t": 7.283333333333485, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=7.43 touchdown {"t": 7.425000000000159, "carrier_id": "00-0034376", "spot": {"x": 100, "y": 33.06664792171871}}
- t=7.43 block_release {"t": 7.425000000000159, "blocker_id": "00-0035526", "defender_id": "00-0037262", "by": null}
- t=7.43 block_release {"t": 7.425000000000159, "blocker_id": "00-0039920", "defender_id": "00-0041563", "by": null}
- t=7.43 whistle {"t": 7.425000000000159, "reason": "touchdown", "ball_spot": {"x": 100, "y": 33.06664792171871}, "time": 7.425000000000159}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0033537 | O | QB | (68.2, 26.7) | (71.3, 26.7) | (99.4, 33.0) | 45.4 | 9.13 |
| 00-0040162 | O | RB | (68.6, 25.2) | (65.8, 25.6) | (89.8, 34.9) | 34.6 | 9.52 |
| 00-0041030 | O | LT | (63.3, 24.4) | (65.2, 25.2) | (77.1, 26.7) | 19.0 | 7.48 |
| 00-0037818 | O | LG | (63.3, 25.5) | (64.6, 25.7) | (72.5, 33.9) | 15.6 | 5.76 |
| 00-0035526 | O | C | (63.3, 26.7) | (65.1, 27.1) | (61.4, 22.9) | 8.5 | 1.84 |
| 00-0041049 | O | RG | (63.3, 27.8) | (63.8, 27.4) | (89.0, 34.3) | 29.5 | 7.73 |
| 00-0035234 | O | RT | (63.3, 28.9) | (63.5, 29.0) | (84.5, 37.1) | 28.2 | 7.65 |
| 00-0040663 | O | TE | (63.3, 30.3) | (64.8, 29.0) | (74.2, 35.5) | 19.4 | 6.34 |
| 00-0036407 | O | WR1 | (63.7, 9.7) | (59.0, 11.0) | (95.3, 34.2) | 53.2 | 10.51 |
| 00-0039920 | O | WR2 | (63.7, 43.7) | (57.5, 40.3) | (92.3, 32.5) | 45.7 | 10.06 |
| 00-0041547 | O | WR3 | (63.7, 33.3) | (61.6, 41.3) | (79.4, 38.2) | 29.4 | 9.85 |
| 00-0034275 | D | LEDGE | (62.3, 23.1) | (65.1, 24.3) | (74.7, 25.4) | 17.2 | 6.69 |
| 00-0040199 | D | LDT | (62.6, 25.5) | (64.9, 26.4) | (79.3, 33.8) | 22.7 | 6.88 |
| 00-0037262 | D | RDT | (62.6, 27.8) | (64.3, 26.9) | (61.0, 22.3) | 8.8 | 2.78 |
| 00-0036479 | D | REDGE | (62.3, 30.3) | (64.3, 28.5) | (82.8, 34.4) | 28.3 | 7.41 |
| 00-0034973 | D | WLB | (58.8, 23.5) | (56.9, 15.7) | (86.1, 33.5) | 50.9 | 8.15 |
| 00-0037074 | D | MLB | (58.6, 26.7) | (58.6, 25.2) | (78.7, 37.6) | 29.4 | 8.29 |
| 00-0036901 | D | LCB | (56.4, 9.7) | (57.0, 9.8) | (65.6, 33.2) | 30.5 | 9.01 |
| 00-0041563 | D | RCB | (56.4, 43.7) | (60.9, 43.5) | (91.7, 32.1) | 38.3 | 8.59 |
| 00-0034376 | D | NB | (57.6, 33.3) | (62.5, 38.5) | (100.1, 32.9) | 48.6 | 7.98 |
| 00-0036293 | D | SS | (54.6, 24.2) | (55.7, 31.0) | (76.1, 36.8) | 30.7 | 8.85 |
| 00-0040868 | D | FS | (49.8, 28.2) | (41.6, 26.6) | (72.7, 35.8) | 43.7 | 8.98 |

Ball: start (63.0, 26.7), end (100.0, 33.1).

## Seq 99, drive 22
- Quarter 2, clock 376 s, 3 and 8, LOS 50 yards from goal.
- Offense team code A. Points scored on this drive: None (team None).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0033537. Interceptor 00-0034376. Returner 00-0034376. Return yards 34. Return TD no. Interception at t=1.58 s, ball spot (49.1, 37.2).
- Rerun equal to stored result: True. Frames: 204 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0033537", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0038794", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0041049", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035234", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0036407", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0039920", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0041547", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0033537"}
- t=0.00 decision {"t": 0, "player_id": "00-0038794", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0033537", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.30 decision {"t": 0.3000000000000001, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.40 contact {"t": 0.4000000000000004, "player_id": "00-0040663", "opponent_id": "00-0036479"}
- t=0.40 block_engage {"t": 0.4000000000000004, "blocker_id": "00-0040663", "defender_id": "00-0036479"}
- t=0.47 contact {"t": 0.4666666666666673, "player_id": "00-0035526", "opponent_id": "00-0037262"}
- t=0.47 block_engage {"t": 0.4666666666666673, "blocker_id": "00-0035526", "defender_id": "00-0037262"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037818", "opponent_id": "00-0040199"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037818", "defender_id": "00-0040199"}
- t=0.52 decision {"t": 0.5166666666666673, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.57 decision {"t": 0.5666666666666671, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.68 hit {"t": 0.675, "a": "00-0041030", "b": "00-0034275", "closing": 4.158850216262067, "impulse": 334.31479654216406}
- t=0.70 route_break {"t": 0.7, "player_id": "00-0039920", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.73 contact {"t": 0.7333333333333332, "player_id": "00-0041030", "opponent_id": "00-0034275"}
- t=0.73 block_engage {"t": 0.7333333333333332, "blocker_id": "00-0041030", "defender_id": "00-0034275"}
- t=0.79 route_break {"t": 0.7916666666666663, "player_id": "00-0041547", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.87 decision {"t": 0.8749999999999993, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0036407", "b": "00-0036901", "closing": 12.568576227176738, "impulse": 621.1340524426217}
- t=0.92 throw {"t": 0.9249999999999992, "quarterback_id": "00-0033537", "target_id": "00-0041547", "accuracy_rating": 76, "accuracy_sigma_yards": 0.6519359958570167, "separation_yards": 2.9462227683316344, "lane_risk": 0, "pressure_ya
- t=0.92 decision {"t": 0.9249999999999992, "player_id": "00-0033537", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.9 yd separation"}
- t=0.93 decision {"t": 0.9333333333333325, "player_id": "00-0033537", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0041049", "b": "00-0037262", "closing": 3.0237378214375408, "impulse": 238.19331475253185}
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0036407", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.04 hit {"t": 1.0416666666666654, "a": "00-0039920", "b": "00-0041563", "closing": 2.5299702124576515, "impulse": 130.66954259477222}
- t=1.07 protection_release {"t": 1.0749999999999986, "player_id": "00-0038794", "role": "O.RB"}
- t=1.20 decision {"t": 1.1999999999999982, "player_id": "00-0039920", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.31 decision {"t": 1.3083333333333311, "player_id": "00-0041547", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.36 decision {"t": 1.358333333333331, "player_id": "00-0038794", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.40 decision {"t": 1.3999999999999975, "player_id": "00-0034376", "role": "D.NB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0041563", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.58 interception {"t": 1.5833333333333302, "player_id": "00-0034376", "at": {"x": 49.061227406122065, "y": 37.17732628022449}, "time": 1.5833333333333302}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034376", "role": "D.NB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034376", "role": "D.NB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0037262", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041563", "role": "D.RCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0033537", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0035234", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0036407", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0038794", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0039920", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041049", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041547", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0035526", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0037818", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0040663", "role": "O.TE", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.58 decision {"t": 1.5833333333333302, "player_id": "00-0041030", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.78 decision {"t": 1.7833333333333294, "player_id": "00-0034973", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.80 decision {"t": 1.799999999999996, "player_id": "00-0036293", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.80 decision {"t": 1.799999999999996, "player_id": "00-0037074", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.80 decision {"t": 1.799999999999996, "player_id": "00-0033537", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.82 decision {"t": 1.8166666666666627, "player_id": "00-0036901", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.82 hit {"t": 1.824999999999996, "a": "00-0041547", "b": "00-0041563", "closing": 3.3499692604018363, "impulse": 162.91997883805732}
- t=1.83 decision {"t": 1.8333333333333293, "player_id": "00-0040868", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.98 decision {"t": 1.9833333333333287, "player_id": "00-0035234", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.12 decision {"t": 2.116666666666662, "player_id": "00-0041563", "role": "D.RCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.12 decision {"t": 2.116666666666662, "player_id": "00-0039920", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.29 decision {"t": 2.291666666666661, "player_id": "00-0038794", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.56 decision {"t": 2.558333333333327, "player_id": "00-0036407", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.72 decision {"t": 2.7166666666666597, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=3.08 decision {"t": 3.083333333333325, "player_id": "00-0041547", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.22 decision {"t": 3.216666666666658, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=3.23 decision {"t": 3.2333333333333245, "player_id": "00-0041049", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.12 contact {"t": 4.116666666666661, "player_id": "00-0035234", "opponent_id": "00-0041563"}
- t=4.12 block_engage {"t": 4.116666666666661, "blocker_id": "00-0035234", "defender_id": "00-0041563"}
- t=4.13 decision {"t": 4.133333333333328, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.18 decision {"t": 4.183333333333331, "player_id": "00-0035234", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.50 decision {"t": 4.500000000000013, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.73 decision {"t": 4.733333333333358, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.05 decision {"t": 5.050000000000041, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.13 decision {"t": 5.125000000000044, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.16 decision {"t": 5.158333333333379, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.18 block_release {"t": 5.183333333333381, "blocker_id": "00-0035234", "defender_id": "00-0041563", "by": "00-0035234"}
- t=5.18 shed {"t": 5.183333333333381, "by": "00-0035234", "from": "00-0041563"}
- t=5.26 broken_tackle {"t": 5.258333333333384, "defender_id": "00-0038794", "carrier_id": "00-0034376", "carrier_spot": {"x": 71.855790207053, "y": 35.428909401637505}, "closing_speed": 3.94}
- t=5.26 decision {"t": 5.258333333333384, "player_id": "00-0038794", "role": "O.RB", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=5.27 decision {"t": 5.266666666666718, "player_id": "00-0038794", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.28 decision {"t": 5.283333333333386, "player_id": "00-0035234", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.29 hit {"t": 5.291666666666719, "a": "00-0038794", "b": "00-0034376", "closing": 3.2316060148751875, "impulse": 153.8255102112737}
- t=5.38 block_release {"t": 5.383333333333391, "blocker_id": "00-0040663", "defender_id": "00-0036479", "by": null}
- t=5.43 decision {"t": 5.433333333333393, "player_id": "00-0040663", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.46 decision {"t": 5.458333333333394, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.58 decision {"t": 5.5833333333334005, "player_id": "00-0035234", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=5.66 hit {"t": 5.658333333333404, "a": "00-0040663", "b": "00-0036901", "closing": 3.4335537948587067, "impulse": 187.47252447503934}
- t=5.74 broken_tackle {"t": 5.741666666666742, "defender_id": "00-0039920", "carrier_id": "00-0034376", "carrier_spot": {"x": 75.3299751150518, "y": 34.2749175465442}, "closing_speed": 2.72}
- t=5.74 decision {"t": 5.741666666666742, "player_id": "00-0039920", "role": "O.WR2", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=5.78 decision {"t": 5.7833333333334105, "player_id": "00-0036901", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.85 decision {"t": 5.8500000000000805, "player_id": "00-0039920", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.96 decision {"t": 5.958333333333419, "player_id": "00-0037262", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=6.08 decision {"t": 6.083333333333425, "player_id": "00-0041547", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.21 decision {"t": 6.208333333333432, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.26 tackle {"t": 6.258333333333434, "by": "00-0038794", "on": "00-0034376", "closing": 3.2840901633337976, "energy": 229.18810940272942}
- t=6.26 decision {"t": 6.258333333333434, "player_id": "00-0038794", "role": "O.RB", "assignment": "finish the tackle", "decision": "wrap and drive through the carrier"}
- t=6.26 decision {"t": 6.258333333333434, "player_id": "00-0034376", "role": "D.NB", "assignment": "protect the football", "decision": "fight for forward progress"}
- t=6.26 tackle_attempt {"t": 6.258333333333434, "defender_id": "00-0038794", "carrier_id": "00-0034376", "carrier_spot": {"x": 79.08669775077686, "y": 33.21400090957088}, "closing_speed": 3.59, "chance": 0.521}
- t=6.26 decision {"t": 6.258333333333434, "player_id": "00-0034376", "role": "D.NB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=6.26 decision {"t": 6.258333333333434, "player_id": "00-0038794", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=6.29 hit {"t": 6.291666666666769, "a": "00-0037818", "b": "00-0036901", "closing": 2.9377432673248443, "impulse": 179.3845733768526}
- t=6.48 decision {"t": 6.4750000000001116, "player_id": "00-0033537", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.56 decision {"t": 6.558333333333449, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.73 decision {"t": 6.725000000000124, "player_id": "00-0040663", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.74 block_release {"t": 6.7416666666667915, "blocker_id": "00-0035526", "defender_id": "00-0037262", "by": null}
- t=6.74 block_release {"t": 6.7416666666667915, "blocker_id": "00-0037818", "defender_id": "00-0040199", "by": null}
- t=6.74 block_release {"t": 6.7416666666667915, "blocker_id": "00-0041030", "defender_id": "00-0034275", "by": null}
- t=6.74 whistle {"t": 6.7416666666667915, "reason": "tackle", "ball_spot": {"x": 82.63855308936078, "y": 32.55434615479986}, "time": 6.7416666666667915}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0033537 | O | QB | (55.2, 26.7) | (58.3, 26.7) | (77.0, 33.1) | 35.8 | 8.78 |
| 00-0038794 | O | RB | (55.6, 25.2) | (53.1, 25.4) | (82.7, 31.8) | 41.1 | 10.09 |
| 00-0041030 | O | LT | (50.3, 24.4) | (52.3, 25.2) | (53.9, 20.2) | 9.1 | 2.66 |
| 00-0037818 | O | LG | (50.3, 25.5) | (51.6, 25.7) | (56.8, 33.1) | 12.6 | 3.92 |
| 00-0035526 | O | C | (50.3, 26.7) | (52.1, 27.1) | (49.5, 23.3) | 7.7 | 1.84 |
| 00-0041049 | O | RG | (50.3, 27.8) | (50.8, 27.4) | (71.4, 33.1) | 24.4 | 7.71 |
| 00-0035234 | O | RT | (50.3, 28.9) | (50.5, 29.0) | (68.0, 35.3) | 24.5 | 7.21 |
| 00-0040663 | O | TE | (50.3, 30.3) | (51.8, 29.0) | (58.5, 34.0) | 17.2 | 7.72 |
| 00-0036407 | O | WR1 | (50.7, 9.7) | (45.9, 11.0) | (75.9, 32.5) | 46.2 | 10.51 |
| 00-0039920 | O | WR2 | (50.7, 43.7) | (44.5, 40.3) | (82.1, 32.4) | 47.9 | 10.39 |
| 00-0041547 | O | WR3 | (50.7, 33.3) | (48.6, 41.3) | (75.4, 34.3) | 38.8 | 10.32 |
| 00-0034275 | D | LEDGE | (49.3, 23.1) | (52.1, 24.4) | (54.9, 20.5) | 10.9 | 4.23 |
| 00-0040199 | D | LDT | (49.6, 25.5) | (51.9, 26.4) | (57.8, 33.1) | 14.4 | 4.11 |
| 00-0037262 | D | RDT | (49.6, 27.8) | (51.3, 26.9) | (50.0, 22.6) | 8.4 | 2.78 |
| 00-0036479 | D | REDGE | (49.3, 30.3) | (51.3, 28.5) | (62.7, 33.5) | 22.1 | 7.46 |
| 00-0034973 | D | WLB | (45.8, 23.5) | (43.9, 15.7) | (66.9, 33.6) | 44.6 | 8.15 |
| 00-0037074 | D | MLB | (45.6, 26.7) | (45.6, 25.2) | (62.4, 37.5) | 25.6 | 8.29 |
| 00-0036901 | D | LCB | (43.4, 9.7) | (44.0, 9.8) | (56.1, 33.0) | 34.2 | 9.01 |
| 00-0041563 | D | RCB | (43.4, 43.7) | (47.9, 43.5) | (73.6, 33.5) | 32.9 | 8.63 |
| 00-0034376 | D | NB | (44.6, 33.3) | (49.5, 38.4) | (82.8, 32.4) | 43.8 | 7.98 |
| 00-0036293 | D | SS | (41.6, 24.2) | (42.7, 31.0) | (63.2, 35.9) | 30.4 | 8.85 |
| 00-0040868 | D | FS | (36.8, 28.2) | (28.6, 26.6) | (61.5, 34.5) | 45.2 | 8.98 |

Ball: start (50.0, 26.7), end (82.6, 32.6).

## Seq 111, drive 26
- Quarter 2, clock 120 s, 3 and 9, LOS 69 yards from goal.
- Offense team code A. Points scored on this drive: 6 (team B).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0033537. Interceptor 00-0034376. Returner 00-0034376. Return yards 32. Return TD yes. Interception at t=1.62 s, ball spot (68.0, 37.4).
- Rerun equal to stored result: True. Frames: 199 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0033537", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040162", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0041049", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035234", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0038710", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0036407", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0039920", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0041547", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0033537"}
- t=0.00 decision {"t": 0, "player_id": "00-0040162", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0033537", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.30 decision {"t": 0.3000000000000001, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.47 contact {"t": 0.4666666666666673, "player_id": "00-0035526", "opponent_id": "00-0037262"}
- t=0.47 block_engage {"t": 0.4666666666666673, "blocker_id": "00-0035526", "defender_id": "00-0037262"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037818", "opponent_id": "00-0040199"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037818", "defender_id": "00-0040199"}
- t=0.53 hit {"t": 0.5333333333333339, "a": "00-0038710", "b": "00-0036479", "closing": 2.8644938961574664, "impulse": 187.20205316666411}
- t=0.57 decision {"t": 0.5666666666666671, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.57 contact {"t": 0.5666666666666671, "player_id": "00-0035234", "opponent_id": "00-0036479"}
- t=0.57 block_engage {"t": 0.5666666666666671, "blocker_id": "00-0035234", "defender_id": "00-0036479"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0035234", "role": "O.RT", "assignment": "pass set RT", "decision": "anchor against REDGE and keep the pocket"}
- t=0.68 hit {"t": 0.675, "a": "00-0041030", "b": "00-0034275", "closing": 4.158850216262051, "impulse": 334.3147965421628}
- t=0.70 route_break {"t": 0.7, "player_id": "00-0039920", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.73 contact {"t": 0.7333333333333332, "player_id": "00-0041030", "opponent_id": "00-0034275"}
- t=0.73 block_engage {"t": 0.7333333333333332, "blocker_id": "00-0041030", "defender_id": "00-0034275"}
- t=0.75 block_release {"t": 0.7499999999999998, "blocker_id": "00-0035234", "defender_id": "00-0036479", "by": "00-0036479"}
- t=0.75 shed {"t": 0.7499999999999998, "by": "00-0036479", "from": "00-0035234"}
- t=0.79 route_break {"t": 0.7916666666666663, "player_id": "00-0041547", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.87 decision {"t": 0.8749999999999993, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0036407", "b": "00-0036901", "closing": 12.568576227176738, "impulse": 621.1340524426217}
- t=0.92 throw {"t": 0.9249999999999992, "quarterback_id": "00-0033537", "target_id": "00-0041547", "accuracy_rating": 76, "accuracy_sigma_yards": 0.6519359958570159, "separation_yards": 2.946222768331639, "lane_risk": 0, "pressure_yar
- t=0.92 decision {"t": 0.9249999999999992, "player_id": "00-0033537", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.9 yd separation"}
- t=0.93 decision {"t": 0.9333333333333325, "player_id": "00-0033537", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0036407", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.04 hit {"t": 1.0416666666666654, "a": "00-0039920", "b": "00-0041563", "closing": 2.529970212457765, "impulse": 130.6695425947781}
- t=1.18 block_release {"t": 1.1833333333333316, "blocker_id": "00-0035526", "defender_id": "00-0037262", "by": "00-0037262"}
- t=1.18 shed {"t": 1.1833333333333316, "by": "00-0037262", "from": "00-0035526"}
- t=1.20 decision {"t": 1.1999999999999982, "player_id": "00-0039920", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.20 protection_release {"t": 1.1999999999999982, "player_id": "00-0040162", "role": "O.RB"}
- t=1.31 decision {"t": 1.3083333333333311, "player_id": "00-0041547", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.40 decision {"t": 1.3999999999999975, "player_id": "00-0034376", "role": "D.NB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0040162", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0041563", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.53 contact {"t": 1.5333333333333303, "player_id": "00-0041049", "opponent_id": "00-0037262"}
- t=1.53 block_engage {"t": 1.5333333333333303, "blocker_id": "00-0041049", "defender_id": "00-0037262"}
- t=1.53 contact {"t": 1.5333333333333303, "player_id": "00-0035234", "opponent_id": "00-0036479"}
- t=1.53 block_engage {"t": 1.5333333333333303, "blocker_id": "00-0035234", "defender_id": "00-0036479"}
- t=1.60 decision {"t": 1.5999999999999968, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=1.62 interception {"t": 1.6166666666666634, "player_id": "00-0034376", "at": {"x": 67.98604434453529, "y": 37.43377608388328}, "time": 1.6166666666666634}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0034376", "role": "D.NB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0034376", "role": "D.NB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0037262", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0041563", "role": "D.RCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0033537", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0035526", "role": "O.C", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0036407", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0038710", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0039920", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0040162", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0041547", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0035234", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0037818", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0041030", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0041049", "role": "O.RG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.81 hit {"t": 1.8083333333333294, "a": "00-0041547", "b": "00-0041563", "closing": 3.527615637892, "impulse": 171.55950410280062}
- t=1.82 decision {"t": 1.8166666666666627, "player_id": "00-0034973", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.83 decision {"t": 1.8333333333333293, "player_id": "00-0036293", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.83 decision {"t": 1.8333333333333293, "player_id": "00-0037074", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.83 decision {"t": 1.8333333333333293, "player_id": "00-0033537", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.85 decision {"t": 1.8499999999999959, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.85 decision {"t": 1.8499999999999959, "player_id": "00-0036901", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.87 decision {"t": 1.8666666666666625, "player_id": "00-0040868", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.15 decision {"t": 2.149999999999995, "player_id": "00-0041563", "role": "D.RCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.15 decision {"t": 2.149999999999995, "player_id": "00-0039920", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.22 decision {"t": 2.2166666666666615, "player_id": "00-0035526", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.28 decision {"t": 2.283333333333328, "player_id": "00-0040162", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.59 decision {"t": 2.59166666666666, "player_id": "00-0036407", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.61 decision {"t": 2.6083333333333267, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.68 decision {"t": 2.6833333333333265, "player_id": "00-0038710", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.97 block_release {"t": 2.966666666666659, "blocker_id": "00-0041049", "defender_id": "00-0037262", "by": "00-0041049"}
- t=2.97 shed {"t": 2.966666666666659, "by": "00-0041049", "from": "00-0037262"}
- t=2.99 decision {"t": 2.9916666666666587, "player_id": "00-0041547", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.12 decision {"t": 3.1166666666666583, "player_id": "00-0041049", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=3.24 block_release {"t": 3.241666666666658, "blocker_id": "00-0035234", "defender_id": "00-0036479", "by": null}
- t=3.32 decision {"t": 3.3166666666666575, "player_id": "00-0035234", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.99 decision {"t": 3.991666666666655, "player_id": "00-0037262", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.17 decision {"t": 4.166666666666663, "player_id": "00-0041049", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.22 block_release {"t": 4.216666666666666, "blocker_id": "00-0037818", "defender_id": "00-0040199", "by": "00-0037818"}
- t=4.22 shed {"t": 4.216666666666666, "by": "00-0037818", "from": "00-0040199"}
- t=4.24 contact {"t": 4.241666666666667, "player_id": "00-0041049", "opponent_id": "00-0037262"}
- t=4.24 block_engage {"t": 4.241666666666667, "blocker_id": "00-0041049", "defender_id": "00-0037262"}
- t=4.28 contact {"t": 4.283333333333336, "player_id": "00-0040162", "opponent_id": "00-0041563"}
- t=4.28 block_engage {"t": 4.283333333333336, "blocker_id": "00-0040162", "defender_id": "00-0041563"}
- t=4.32 decision {"t": 4.316666666666671, "player_id": "00-0041049", "role": "O.RG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.33 decision {"t": 4.325000000000005, "player_id": "00-0037818", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.42 decision {"t": 4.416666666666676, "player_id": "00-0040162", "role": "O.RB", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.58 hit {"t": 4.575000000000017, "a": "00-0035234", "b": "00-0040199", "closing": 3.9337741709763954, "impulse": 322.156184239541}
- t=4.59 contact {"t": 4.5916666666666845, "player_id": "00-0035234", "opponent_id": "00-0040199"}
- t=4.59 block_engage {"t": 4.5916666666666845, "blocker_id": "00-0035234", "defender_id": "00-0040199"}
- t=4.62 decision {"t": 4.616666666666686, "player_id": "00-0035234", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.73 decision {"t": 4.733333333333358, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.00 contact {"t": 5.000000000000038, "player_id": "00-0037818", "opponent_id": "00-0036901"}
- t=5.00 block_engage {"t": 5.000000000000038, "blocker_id": "00-0037818", "defender_id": "00-0036901"}
- t=5.08 decision {"t": 5.083333333333376, "player_id": "00-0037818", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=5.08 hit {"t": 5.083333333333376, "a": "00-0038710", "b": "00-0036293", "closing": 6.106867529717594, "impulse": 363.0721337485664}
- t=5.12 block_release {"t": 5.116666666666711, "blocker_id": "00-0035234", "defender_id": "00-0040199", "by": "00-0035234"}
- t=5.12 shed {"t": 5.116666666666711, "by": "00-0035234", "from": "00-0040199"}
- t=5.19 decision {"t": 5.191666666666714, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.22 decision {"t": 5.216666666666716, "player_id": "00-0035234", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.52 decision {"t": 5.516666666666731, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.70 decision {"t": 5.700000000000073, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.74 decision {"t": 5.741666666666742, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.88 decision {"t": 5.8833333333334155, "player_id": "00-0041563", "role": "D.RCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.99 decision {"t": 5.991666666666754, "player_id": "00-0041547", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.22 decision {"t": 6.216666666666765, "player_id": "00-0035526", "role": "O.C", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.38 broken_tackle {"t": 6.375000000000107, "defender_id": "00-0039920", "carrier_id": "00-0034376", "carrier_spot": {"x": 98.47763522818454, "y": 33.80154571902623}, "closing_speed": 3.49}
- t=6.38 decision {"t": 6.375000000000107, "player_id": "00-0039920", "role": "O.WR2", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=6.41 hit {"t": 6.408333333333442, "a": "00-0039920", "b": "00-0034376", "closing": 3.184384351144072, "impulse": 164.0720399064119}
- t=6.42 decision {"t": 6.416666666666775, "player_id": "00-0039920", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=6.55 decision {"t": 6.550000000000115, "player_id": "00-0038710", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.59 touchdown {"t": 6.591666666666784, "carrier_id": "00-0034376", "spot": {"x": 100, "y": 33.60411464954115}}
- t=6.59 block_release {"t": 6.591666666666784, "blocker_id": "00-0041030", "defender_id": "00-0034275", "by": null}
- t=6.59 block_release {"t": 6.591666666666784, "blocker_id": "00-0041049", "defender_id": "00-0037262", "by": null}
- t=6.59 block_release {"t": 6.591666666666784, "blocker_id": "00-0040162", "defender_id": "00-0041563", "by": null}
- t=6.59 block_release {"t": 6.591666666666784, "blocker_id": "00-0037818", "defender_id": "00-0036901", "by": null}
- t=6.59 whistle {"t": 6.591666666666784, "reason": "touchdown", "ball_spot": {"x": 100, "y": 33.60411464954115}, "time": 6.591666666666784}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0033537 | O | QB | (74.2, 26.7) | (77.3, 26.7) | (98.9, 33.7) | 38.2 | 8.85 |
| 00-0040162 | O | RB | (74.6, 25.2) | (71.9, 25.6) | (93.3, 33.4) | 32.6 | 9.46 |
| 00-0041030 | O | LT | (69.3, 24.4) | (71.2, 25.2) | (70.9, 20.2) | 8.1 | 2.64 |
| 00-0037818 | O | LG | (69.3, 25.5) | (70.6, 25.7) | (82.5, 33.0) | 17.8 | 6.85 |
| 00-0035526 | O | C | (69.3, 26.7) | (70.9, 27.2) | (95.1, 34.7) | 30.7 | 7.56 |
| 00-0041049 | O | RG | (69.3, 27.8) | (69.7, 27.6) | (75.4, 28.3) | 10.0 | 2.65 |
| 00-0035234 | O | RT | (69.3, 28.9) | (68.0, 27.1) | (81.8, 33.9) | 23.3 | 6.54 |
| 00-0038710 | O | TE | (69.3, 30.3) | (68.2, 27.8) | (93.8, 34.9) | 33.5 | 9.03 |
| 00-0036407 | O | WR1 | (69.7, 9.7) | (64.9, 11.1) | (91.1, 32.5) | 42.7 | 10.50 |
| 00-0039920 | O | WR2 | (69.7, 43.7) | (63.5, 40.2) | (99.5, 33.5) | 46.0 | 10.09 |
| 00-0041547 | O | WR3 | (69.7, 33.3) | (67.5, 41.5) | (94.5, 35.0) | 38.9 | 10.25 |
| 00-0034275 | D | LEDGE | (68.3, 23.1) | (71.1, 24.3) | (70.5, 19.5) | 8.9 | 4.23 |
| 00-0040199 | D | LDT | (68.6, 25.5) | (70.8, 26.4) | (76.6, 34.7) | 14.0 | 5.82 |
| 00-0037262 | D | RDT | (68.6, 27.8) | (69.9, 26.8) | (76.5, 28.6) | 11.2 | 3.14 |
| 00-0036479 | D | REDGE | (68.3, 30.3) | (67.3, 27.4) | (85.1, 35.5) | 27.9 | 7.41 |
| 00-0034973 | D | WLB | (64.8, 23.5) | (62.9, 15.5) | (85.1, 32.0) | 43.6 | 8.15 |
| 00-0037074 | D | MLB | (64.6, 26.7) | (64.6, 25.2) | (84.9, 36.3) | 30.2 | 8.28 |
| 00-0036901 | D | LCB | (62.4, 9.7) | (62.9, 9.8) | (83.4, 33.1) | 39.4 | 9.01 |
| 00-0041563 | D | RCB | (62.4, 43.7) | (66.9, 43.4) | (92.6, 33.4) | 32.9 | 8.53 |
| 00-0034376 | D | NB | (63.6, 33.3) | (68.6, 38.7) | (100.2, 33.5) | 42.1 | 7.98 |
| 00-0036293 | D | SS | (60.6, 24.2) | (61.7, 31.0) | (83.2, 37.4) | 31.6 | 8.85 |
| 00-0040868 | D | FS | (55.8, 28.2) | (47.4, 26.6) | (75.9, 34.9) | 40.6 | 8.98 |

Ball: start (69.0, 26.7), end (100.0, 33.6).

## Seq 129, drive 31
- Quarter 3, clock 891 s, 2 and 10, LOS 27 yards from goal.
- Offense team code A. Points scored on this drive: 7 (team B).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0033537. Interceptor 00-0034376. Returner 00-0034376. Return yards 27. Return TD yes. Interception at t=1.52 s, ball spot (26.8, 16.4).
- Rerun equal to stored result: True. Frames: 178 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0033537", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040162", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0041049", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035234", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0036407", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0036630", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0041037", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0033537"}
- t=0.00 decision {"t": 0, "player_id": "00-0040162", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0033537", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.30 decision {"t": 0.3000000000000001, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.40 contact {"t": 0.4000000000000004, "player_id": "00-0040663", "opponent_id": "00-0036479"}
- t=0.40 block_engage {"t": 0.4000000000000004, "blocker_id": "00-0040663", "defender_id": "00-0036479"}
- t=0.47 contact {"t": 0.4666666666666673, "player_id": "00-0035526", "opponent_id": "00-0037262"}
- t=0.47 block_engage {"t": 0.4666666666666673, "blocker_id": "00-0035526", "defender_id": "00-0037262"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037818", "opponent_id": "00-0040199"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037818", "defender_id": "00-0040199"}
- t=0.52 decision {"t": 0.5166666666666673, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.57 decision {"t": 0.5666666666666671, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.67 route_break {"t": 0.6666666666666667, "player_id": "00-0036630", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.68 hit {"t": 0.675, "a": "00-0041030", "b": "00-0034275", "closing": 3.6613716247572623, "impulse": 294.32430747557464}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.75 block_release {"t": 0.7499999999999998, "blocker_id": "00-0040663", "defender_id": "00-0036479", "by": "00-0036479"}
- t=0.75 shed {"t": 0.7499999999999998, "by": "00-0036479", "from": "00-0040663"}
- t=0.79 route_break {"t": 0.7916666666666663, "player_id": "00-0041037", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0036407", "b": "00-0036901", "closing": 12.568576227176738, "impulse": 621.1340524426217}
- t=0.92 throw {"t": 0.9249999999999992, "quarterback_id": "00-0033537", "target_id": "00-0041037", "accuracy_rating": 76, "accuracy_sigma_yards": 0.6496091855935716, "separation_yards": 2.9148181345260147, "lane_risk": 0, "pressure_ya
- t=0.92 decision {"t": 0.9249999999999992, "player_id": "00-0033537", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.9 yd separation"}
- t=0.93 decision {"t": 0.9333333333333325, "player_id": "00-0033537", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0041049", "b": "00-0037262", "closing": 3.1338929803080107, "impulse": 246.87072793380258}
- t=1.00 hit {"t": 0.9999999999999989, "a": "00-0040162", "b": "00-0034275", "closing": 3.4748252552347036, "impulse": 217.42257364296523}
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0036407", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.13 contact {"t": 1.1333333333333317, "player_id": "00-0035234", "opponent_id": "00-0036479"}
- t=1.13 block_engage {"t": 1.1333333333333317, "blocker_id": "00-0035234", "defender_id": "00-0036479"}
- t=1.18 decision {"t": 1.1833333333333316, "player_id": "00-0036630", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.20 protection_release {"t": 1.1999999999999982, "player_id": "00-0040162", "role": "O.RB"}
- t=1.22 block_release {"t": 1.2166666666666648, "blocker_id": "00-0037818", "defender_id": "00-0040199", "by": "00-0040199"}
- t=1.22 shed {"t": 1.2166666666666648, "by": "00-0040199", "from": "00-0037818"}
- t=1.23 decision {"t": 1.2333333333333314, "player_id": "00-0035234", "role": "O.RT", "assignment": "pass set RT", "decision": "anchor against REDGE and keep the pocket"}
- t=1.31 decision {"t": 1.3083333333333311, "player_id": "00-0041037", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.40 decision {"t": 1.3999999999999975, "player_id": "00-0034376", "role": "D.NB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0040162", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0041563", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.52 interception {"t": 1.5166666666666637, "player_id": "00-0034376", "at": {"x": 26.782670668462995, "y": 16.409319086061796}, "time": 1.5166666666666637}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0034376", "role": "D.NB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0034376", "role": "D.NB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0037262", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0041563", "role": "D.RCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0033537", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0036407", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0036630", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0037818", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0040162", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0040663", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0041030", "role": "O.LT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0041037", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0041049", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0035234", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.52 decision {"t": 1.5166666666666637, "player_id": "00-0035526", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.52 block_release {"t": 1.5166666666666637, "blocker_id": "00-0035234", "defender_id": "00-0036479", "by": "00-0035234"}
- t=1.52 shed {"t": 1.5166666666666637, "by": "00-0035234", "from": "00-0036479"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0035234", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.72 decision {"t": 1.716666666666663, "player_id": "00-0034973", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.73 decision {"t": 1.7333333333333296, "player_id": "00-0036293", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.73 decision {"t": 1.7333333333333296, "player_id": "00-0037074", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.73 decision {"t": 1.7333333333333296, "player_id": "00-0033537", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.75 decision {"t": 1.7499999999999962, "player_id": "00-0036901", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.75 decision {"t": 1.7499999999999962, "player_id": "00-0040663", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.77 decision {"t": 1.7666666666666628, "player_id": "00-0040868", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.77 decision {"t": 1.7666666666666628, "player_id": "00-0036630", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.79 hit {"t": 1.7916666666666627, "a": "00-0041037", "b": "00-0041563", "closing": 3.631453304122601, "impulse": 187.55965578860247}
- t=1.87 decision {"t": 1.8666666666666625, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.10 contact {"t": 2.099999999999995, "player_id": "00-0040663", "opponent_id": "00-0036479"}
- t=2.10 block_engage {"t": 2.099999999999995, "blocker_id": "00-0040663", "defender_id": "00-0036479"}
- t=2.22 decision {"t": 2.2166666666666615, "player_id": "00-0040663", "role": "O.TE", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.42 block_release {"t": 2.4166666666666607, "blocker_id": "00-0035526", "defender_id": "00-0037262", "by": "00-0035526"}
- t=2.42 shed {"t": 2.4166666666666607, "by": "00-0035526", "from": "00-0037262"}
- t=2.49 decision {"t": 2.4916666666666605, "player_id": "00-0036407", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.52 decision {"t": 2.5166666666666604, "player_id": "00-0035526", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.64 decision {"t": 2.64166666666666, "player_id": "00-0037262", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.64 decision {"t": 2.64166666666666, "player_id": "00-0041037", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.89 contact {"t": 2.891666666666659, "player_id": "00-0041049", "opponent_id": "00-0037262"}
- t=2.89 block_engage {"t": 2.891666666666659, "blocker_id": "00-0041049", "defender_id": "00-0037262"}
- t=3.02 decision {"t": 3.0166666666666586, "player_id": "00-0035234", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.02 decision {"t": 3.0166666666666586, "player_id": "00-0041049", "role": "O.RG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=3.54 hit {"t": 3.5416666666666567, "a": "00-0040663", "b": "00-0037074", "closing": 4.257047479695897, "impulse": 260.08769877858816}
- t=3.89 decision {"t": 3.8916666666666555, "player_id": "00-0037262", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=3.90 contact {"t": 3.899999999999989, "player_id": "00-0041037", "opponent_id": "00-0036293"}
- t=3.90 block_engage {"t": 3.899999999999989, "blocker_id": "00-0041037", "defender_id": "00-0036293"}
- t=3.92 decision {"t": 3.9166666666666554, "player_id": "00-0040162", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.92 decision {"t": 3.9249999999999887, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.02 decision {"t": 4.016666666666656, "player_id": "00-0041037", "role": "O.WR3", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.27 block_release {"t": 4.266666666666668, "blocker_id": "00-0041037", "defender_id": "00-0036293", "by": "00-0041037"}
- t=4.27 shed {"t": 4.266666666666668, "by": "00-0041037", "from": "00-0036293"}
- t=4.39 decision {"t": 4.391666666666675, "player_id": "00-0041037", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.43 hit {"t": 4.433333333333343, "a": "00-0036407", "b": "00-0034275", "closing": 6.186157667242886, "impulse": 379.9716153773098}
- t=4.55 decision {"t": 4.550000000000016, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.63 contact {"t": 4.633333333333353, "player_id": "00-0040162", "opponent_id": "00-0040199"}
- t=4.63 block_engage {"t": 4.633333333333353, "blocker_id": "00-0040162", "defender_id": "00-0040199"}
- t=4.66 decision {"t": 4.6583333333333545, "player_id": "00-0037818", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.72 decision {"t": 4.716666666666691, "player_id": "00-0040162", "role": "O.RB", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.89 hit {"t": 4.8916666666666995, "a": "00-0041049", "b": "00-0034973", "closing": 6.886441550323067, "impulse": 496.4849322601996}
- t=4.98 contact {"t": 4.983333333333371, "player_id": "00-0041037", "opponent_id": "00-0036293"}
- t=4.98 block_engage {"t": 4.983333333333371, "blocker_id": "00-0041037", "defender_id": "00-0036293"}
- t=5.02 decision {"t": 5.016666666666706, "player_id": "00-0037262", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.02 decision {"t": 5.016666666666706, "player_id": "00-0041037", "role": "O.WR3", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=5.39 decision {"t": 5.391666666666724, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.46 broken_tackle {"t": 5.458333333333394, "defender_id": "00-0036630", "carrier_id": "00-0034376", "carrier_spot": {"x": 3.282094152476505, "y": 17.64464195114841}, "closing_speed": 4.21}
- t=5.46 decision {"t": 5.458333333333394, "player_id": "00-0036630", "role": "O.WR2", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=5.48 decision {"t": 5.483333333333396, "player_id": "00-0041030", "role": "O.LT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.48 hit {"t": 5.483333333333396, "a": "00-0036630", "b": "00-0034376", "closing": 3.8416837042655496, "impulse": 191.17597488621556}
- t=5.52 decision {"t": 5.516666666666731, "player_id": "00-0036630", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.60 decision {"t": 5.600000000000068, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.83 block_release {"t": 5.833333333333413, "blocker_id": "00-0041049", "defender_id": "00-0037262", "by": null}
- t=5.87 decision {"t": 5.866666666666748, "player_id": "00-0041049", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.90 touchdown {"t": 5.900000000000083, "carrier_id": "00-0034376", "spot": {"x": 0, "y": 18.242640148740673}}
- t=5.90 block_release {"t": 5.900000000000083, "blocker_id": "00-0040663", "defender_id": "00-0036479", "by": null}
- t=5.90 block_release {"t": 5.900000000000083, "blocker_id": "00-0040162", "defender_id": "00-0040199", "by": null}
- t=5.90 block_release {"t": 5.900000000000083, "blocker_id": "00-0041037", "defender_id": "00-0036293", "by": null}
- t=5.90 whistle {"t": 5.900000000000083, "reason": "touchdown", "ball_spot": {"x": 0, "y": 18.242640148740673}, "time": 5.900000000000083}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0033537 | O | QB | (21.8, 26.7) | (18.7, 26.7) | (2.3, 17.4) | 33.1 | 8.86 |
| 00-0040162 | O | RB | (21.4, 28.2) | (25.2, 27.9) | (17.3, 21.8) | 14.2 | 6.21 |
| 00-0041030 | O | LT | (26.7, 28.9) | (26.5, 28.0) | (26.5, 27.6) | 3.9 | 3.02 |
| 00-0037818 | O | LG | (26.7, 27.8) | (26.2, 27.0) | (21.9, 24.9) | 7.1 | 5.90 |
| 00-0035526 | O | C | (26.7, 26.7) | (25.0, 26.3) | (6.3, 17.9) | 25.0 | 7.56 |
| 00-0041049 | O | RG | (26.7, 25.5) | (26.3, 25.7) | (22.6, 21.4) | 8.3 | 4.22 |
| 00-0035234 | O | RT | (26.7, 24.4) | (27.0, 25.3) | (11.2, 18.4) | 20.1 | 7.59 |
| 00-0040663 | O | TE | (26.6, 23.1) | (25.9, 24.7) | (11.2, 15.3) | 24.9 | 6.56 |
| 00-0036407 | O | WR1 | (26.4, 43.7) | (31.0, 42.7) | (12.2, 22.6) | 35.3 | 10.24 |
| 00-0036630 | O | WR2 | (26.4, 9.7) | (33.0, 12.4) | (0.7, 18.3) | 42.9 | 10.47 |
| 00-0041037 | O | WR3 | (26.4, 20.1) | (28.2, 12.6) | (7.0, 16.6) | 32.0 | 8.41 |
| 00-0034275 | D | LEDGE | (27.7, 30.3) | (25.3, 28.6) | (24.7, 27.2) | 5.7 | 4.23 |
| 00-0040199 | D | LDT | (27.4, 27.8) | (25.5, 27.0) | (16.5, 21.3) | 13.5 | 6.54 |
| 00-0037262 | D | RDT | (27.4, 25.5) | (25.9, 26.3) | (20.9, 20.7) | 11.3 | 5.08 |
| 00-0036479 | D | REDGE | (27.7, 23.1) | (26.6, 24.5) | (10.2, 15.5) | 25.5 | 6.54 |
| 00-0034973 | D | WLB | (31.2, 29.9) | (33.0, 37.2) | (21.6, 20.4) | 33.7 | 8.15 |
| 00-0037074 | D | MLB | (31.4, 26.7) | (31.4, 28.0) | (18.1, 11.0) | 25.1 | 8.27 |
| 00-0036901 | D | LCB | (33.6, 43.7) | (32.9, 43.6) | (16.2, 16.3) | 39.3 | 9.01 |
| 00-0041563 | D | RCB | (33.6, 9.7) | (29.4, 10.3) | (29.3, 10.5) | 5.1 | 5.47 |
| 00-0034376 | D | NB | (32.4, 20.1) | (27.6, 15.4) | (-0.1, 18.4) | 38.0 | 8.43 |
| 00-0036293 | D | SS | (35.4, 29.2) | (34.3, 22.5) | (6.3, 16.4) | 39.2 | 8.83 |
| 00-0040868 | D | FS | (40.2, 25.2) | (48.1, 26.7) | (19.5, 17.4) | 41.9 | 8.98 |

Ball: start (27.0, 26.7), end (0.0, 18.2).

## Seq 134, drive 33
- Quarter 3, clock 792 s, 1 and 10, LOS 36 yards from goal.
- Offense team code B. Points scored on this drive: None (team None).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0041562. Interceptor 00-0036974. Returner 00-0036974. Return yards 27. Return TD no. Interception at t=2.11 s, ball spot (34.1, 41.5).
- Rerun equal to stored result: True. Frames: 196 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0041562", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0037304", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040871", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039349", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039338", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037291", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038563", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0040729", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0041562"}
- t=0.00 decision {"t": 0, "player_id": "00-0037304", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0041562", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.47 contact {"t": 0.4666666666666673, "player_id": "00-0039338", "opponent_id": "00-0039852"}
- t=0.47 block_engage {"t": 0.4666666666666673, "blocker_id": "00-0039338", "defender_id": "00-0039852"}
- t=0.47 hit {"t": 0.4666666666666673, "a": "00-0037825", "b": "00-0033131", "closing": 3.8998459299402177, "impulse": 304.52605680911154}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037825", "opponent_id": "00-0033131"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037825", "defender_id": "00-0033131"}
- t=0.52 contact {"t": 0.5166666666666673, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=0.52 block_engage {"t": 0.5166666666666673, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.56 hit {"t": 0.5583333333333338, "a": "00-0034759", "b": "00-0038574", "closing": 3.8282292352596987, "impulse": 286.12706341245087}
- t=0.57 decision {"t": 0.5666666666666671, "player_id": "00-0039338", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.57 contact {"t": 0.5666666666666671, "player_id": "00-0034759", "opponent_id": "00-0038574"}
- t=0.57 block_engage {"t": 0.5666666666666671, "blocker_id": "00-0034759", "defender_id": "00-0038574"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.63 decision {"t": 0.6333333333333335, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.63 route_break {"t": 0.6333333333333335, "player_id": "00-0038563", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.72 hit {"t": 0.7166666666666666, "a": "00-0039349", "b": "00-0033131", "closing": 4.10036043716994, "impulse": 333.3965015830062}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.83 route_break {"t": 0.8333333333333328, "player_id": "00-0040729", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.87 block_release {"t": 0.866666666666666, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": "00-0040685"}
- t=0.87 shed {"t": 0.866666666666666, "by": "00-0040685", "from": "00-0037829"}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0037291", "b": "00-0034856", "closing": 12.553063254358221, "impulse": 605.9614694143802}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0038563", "b": "00-0036974", "closing": 7.40465587683851, "impulse": 354.3204436955608}
- t=1.04 block_release {"t": 1.0416666666666654, "blocker_id": "00-0039338", "defender_id": "00-0039852", "by": "00-0039852"}
- t=1.04 shed {"t": 1.0416666666666654, "by": "00-0039852", "from": "00-0039338"}
- t=1.04 throw {"t": 1.0416666666666654, "quarterback_id": "00-0041562", "target_id": "00-0040729", "accuracy_rating": 75, "accuracy_sigma_yards": 0.6760087583293697, "separation_yards": 2.419853268598526, "lane_risk": 0, "pressure_yar
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0041562", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.4 yd separation"}
- t=1.05 decision {"t": 1.0499999999999987, "player_id": "00-0041562", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=1.17 protection_release {"t": 1.1749999999999983, "player_id": "00-0037304", "role": "O.RB"}
- t=1.25 hit {"t": 1.249999999999998, "a": "00-0037291", "b": "00-0034856", "closing": 2.6874074094770135, "impulse": 129.7265304702744}
- t=1.28 decision {"t": 1.2833333333333312, "player_id": "00-0038563", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.30 decision {"t": 1.2999999999999978, "player_id": "00-0037291", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.35 decision {"t": 1.3499999999999976, "player_id": "00-0036974", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.45 decision {"t": 1.4499999999999973, "player_id": "00-0040729", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.55 decision {"t": 1.549999999999997, "player_id": "00-0037304", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.55 decision {"t": 1.549999999999997, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=1.63 contact {"t": 1.63333333333333, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=1.63 block_engage {"t": 1.63333333333333, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=1.67 contact {"t": 1.6749999999999965, "player_id": "00-0039349", "opponent_id": "00-0039852"}
- t=1.67 block_engage {"t": 1.6749999999999965, "blocker_id": "00-0039349", "defender_id": "00-0039852"}
- t=1.80 decision {"t": 1.799999999999996, "player_id": "00-0039349", "role": "O.RT", "assignment": "pass set RT", "decision": "anchor against REDGE and keep the pocket"}
- t=1.92 block_release {"t": 1.9249999999999956, "blocker_id": "00-0039349", "defender_id": "00-0039852", "by": "00-0039852"}
- t=1.92 shed {"t": 1.9249999999999956, "by": "00-0039852", "from": "00-0039349"}
- t=2.04 hit {"t": 2.041666666666662, "a": "00-0040729", "b": "00-0039417", "closing": 6.377067138940786, "impulse": 330.6918873180325}
- t=2.11 interception {"t": 2.1083333333333285, "player_id": "00-0036974", "at": {"x": 34.09121674205844, "y": 41.45964776161641}, "time": 2.1083333333333285}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0036974", "role": "D.RCB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0036974", "role": "D.RCB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0033131", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0036282", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0038715", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0040261", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0040579", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0040685", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0037291", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0037304", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0038563", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0039338", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0039349", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0040729", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0040871", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0041562", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0034759", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0037825", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.11 decision {"t": 2.1083333333333285, "player_id": "00-0037829", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.32 decision {"t": 2.3249999999999944, "player_id": "00-0040579", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.34 decision {"t": 2.341666666666661, "player_id": "00-0036282", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.36 decision {"t": 2.3583333333333276, "player_id": "00-0038715", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.36 decision {"t": 2.3583333333333276, "player_id": "00-0039349", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.36 decision {"t": 2.3583333333333276, "player_id": "00-0041562", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.37 decision {"t": 2.3749999999999942, "player_id": "00-0040729", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.39 decision {"t": 2.391666666666661, "player_id": "00-0040261", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.61 decision {"t": 2.6083333333333267, "player_id": "00-0039417", "role": "D.NB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.81 decision {"t": 2.808333333333326, "player_id": "00-0039338", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.87 block_release {"t": 2.866666666666659, "blocker_id": "00-0037825", "defender_id": "00-0033131", "by": "00-0037825"}
- t=2.87 shed {"t": 2.866666666666659, "by": "00-0037825", "from": "00-0033131"}
- t=2.97 decision {"t": 2.974999999999992, "player_id": "00-0037825", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.01 decision {"t": 3.0083333333333253, "player_id": "00-0040871", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.04 decision {"t": 3.0416666666666585, "player_id": "00-0038563", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.23 decision {"t": 3.2333333333333245, "player_id": "00-0037291", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.62 block_release {"t": 3.62499999999999, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": "00-0037829"}
- t=3.62 shed {"t": 3.62499999999999, "by": "00-0037829", "from": "00-0040685"}
- t=3.74 decision {"t": 3.741666666666656, "player_id": "00-0037829", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=3.97 decision {"t": 3.9749999999999885, "player_id": "00-0037829", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.09 decision {"t": 4.09166666666666, "player_id": "00-0040685", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.09 contact {"t": 4.09166666666666, "player_id": "00-0038563", "opponent_id": "00-0036282"}
- t=4.09 block_engage {"t": 4.09166666666666, "blocker_id": "00-0038563", "defender_id": "00-0036282"}
- t=4.17 decision {"t": 4.166666666666663, "player_id": "00-0037825", "role": "O.C", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=4.21 decision {"t": 4.208333333333332, "player_id": "00-0033131", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.21 decision {"t": 4.208333333333332, "player_id": "00-0038563", "role": "O.WR2", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.23 decision {"t": 4.233333333333333, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.33 contact {"t": 4.325000000000005, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=4.33 block_engage {"t": 4.325000000000005, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=4.38 decision {"t": 4.383333333333341, "player_id": "00-0034856", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.44 decision {"t": 4.441666666666677, "player_id": "00-0037829", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.48 decision {"t": 4.483333333333346, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.48 decision {"t": 4.483333333333346, "player_id": "00-0037304", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.68 hit {"t": 4.675000000000022, "a": "00-0039338", "b": "00-0039417", "closing": 6.412404602886826, "impulse": 347.2818975693796}
- t=4.73 contact {"t": 4.733333333333358, "player_id": "00-0039338", "opponent_id": "00-0039417"}
- t=4.73 block_engage {"t": 4.733333333333358, "blocker_id": "00-0039338", "defender_id": "00-0039417"}
- t=4.81 decision {"t": 4.808333333333362, "player_id": "00-0039338", "role": "O.TE", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.98 decision {"t": 4.983333333333371, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.11 block_release {"t": 5.108333333333377, "blocker_id": "00-0039338", "defender_id": "00-0039417", "by": "00-0039338"}
- t=5.11 shed {"t": 5.108333333333377, "by": "00-0039338", "from": "00-0039417"}
- t=5.14 decision {"t": 5.141666666666712, "player_id": "00-0037825", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.21 decision {"t": 5.208333333333382, "player_id": "00-0039338", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.31 decision {"t": 5.308333333333387, "player_id": "00-0039338", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=5.38 block_release {"t": 5.375000000000057, "blocker_id": "00-0038563", "defender_id": "00-0036282", "by": "00-0038563"}
- t=5.38 shed {"t": 5.375000000000057, "by": "00-0038563", "from": "00-0036282"}
- t=5.42 block_release {"t": 5.416666666666726, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": null}
- t=5.48 contact {"t": 5.483333333333396, "player_id": "00-0037825", "opponent_id": "00-0038715"}
- t=5.48 block_engage {"t": 5.483333333333396, "blocker_id": "00-0037825", "defender_id": "00-0038715"}
- t=5.49 decision {"t": 5.491666666666729, "player_id": "00-0033131", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.49 decision {"t": 5.491666666666729, "player_id": "00-0037829", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.49 decision {"t": 5.491666666666729, "player_id": "00-0038563", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.58 decision {"t": 5.575000000000067, "player_id": "00-0040579", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.58 decision {"t": 5.575000000000067, "player_id": "00-0037825", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=5.61 decision {"t": 5.608333333333402, "player_id": "00-0033131", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.68 decision {"t": 5.6833333333334055, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.73 decision {"t": 5.725000000000074, "player_id": "00-0038563", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=5.86 contact {"t": 5.858333333333414, "player_id": "00-0037829", "opponent_id": "00-0039852"}
- t=5.86 block_engage {"t": 5.858333333333414, "blocker_id": "00-0037829", "defender_id": "00-0039852"}
- t=5.96 decision {"t": 5.958333333333419, "player_id": "00-0037829", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=6.00 tackle {"t": 6.000000000000088, "by": "00-0040729", "on": "00-0036974", "closing": 3.626278954573241, "energy": 304.42264293144035}
- t=6.00 decision {"t": 6.000000000000088, "player_id": "00-0040729", "role": "O.WR3", "assignment": "finish the tackle", "decision": "wrap and drive through the carrier"}
- t=6.00 decision {"t": 6.000000000000088, "player_id": "00-0036974", "role": "D.RCB", "assignment": "protect the football", "decision": "fight for forward progress"}
- t=6.00 tackle_attempt {"t": 6.000000000000088, "defender_id": "00-0040729", "carrier_id": "00-0036974", "carrier_spot": {"x": 57.349509531781045, "y": 31.9634623836964}, "closing_speed": 3.97, "chance": 0.555}
- t=6.00 decision {"t": 6.000000000000088, "player_id": "00-0036974", "role": "D.RCB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=6.00 decision {"t": 6.000000000000088, "player_id": "00-0040729", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=6.05 hit {"t": 6.05000000000009, "a": "00-0040729", "b": "00-0036974", "closing": 2.894441674740172, "impulse": 150.09539013741312}
- t=6.13 decision {"t": 6.125000000000094, "player_id": "00-0039349", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.48 block_release {"t": 6.483333333333445, "blocker_id": "00-0034759", "defender_id": "00-0038574", "by": null}
- t=6.48 block_release {"t": 6.483333333333445, "blocker_id": "00-0037825", "defender_id": "00-0038715", "by": null}
- t=6.48 block_release {"t": 6.483333333333445, "blocker_id": "00-0037829", "defender_id": "00-0039852", "by": null}
- t=6.48 whistle {"t": 6.483333333333445, "reason": "tackle", "ball_spot": {"x": 61.170747951818015, "y": 31.259387988968353}, "time": 6.483333333333445}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0041562 | O | QB | (41.2, 26.7) | (44.3, 26.7) | (54.5, 32.8) | 30.0 | 8.59 |
| 00-0037304 | O | RB | (41.6, 25.2) | (39.4, 24.9) | (52.0, 29.9) | 19.7 | 9.07 |
| 00-0034759 | O | LT | (36.3, 24.4) | (38.5, 25.2) | (43.1, 23.7) | 10.2 | 3.01 |
| 00-0037829 | O | LG | (36.3, 25.5) | (38.7, 25.9) | (46.0, 31.0) | 13.3 | 5.59 |
| 00-0037825 | O | C | (36.3, 26.7) | (38.9, 27.3) | (41.3, 32.5) | 14.6 | 4.83 |
| 00-0040871 | O | RG | (36.3, 27.8) | (37.6, 27.9) | (55.2, 32.9) | 25.0 | 7.76 |
| 00-0039349 | O | RT | (36.3, 28.9) | (36.4, 26.6) | (53.7, 32.3) | 27.7 | 7.43 |
| 00-0039338 | O | TE | (36.3, 30.3) | (35.6, 27.4) | (43.0, 35.2) | 19.3 | 8.06 |
| 00-0037291 | O | WR1 | (36.7, 9.7) | (31.8, 12.5) | (52.9, 30.7) | 38.5 | 10.45 |
| 00-0038563 | O | WR2 | (36.7, 43.7) | (30.1, 37.4) | (50.5, 32.9) | 31.5 | 8.27 |
| 00-0040729 | O | WR3 | (36.7, 33.3) | (35.2, 43.9) | (60.6, 31.5) | 45.2 | 10.37 |
| 00-0038574 | D | LEDGE | (35.3, 23.1) | (38.6, 24.4) | (44.2, 24.3) | 12.5 | 4.13 |
| 00-0040685 | D | LDT | (35.6, 25.5) | (38.5, 26.7) | (49.8, 30.9) | 17.6 | 6.89 |
| 00-0033131 | D | RDT | (35.6, 27.8) | (37.9, 27.2) | (46.9, 33.5) | 16.0 | 6.63 |
| 00-0039852 | D | REDGE | (35.3, 30.3) | (35.5, 26.3) | (46.8, 31.6) | 18.9 | 7.15 |
| 00-0040261 | D | WLB | (31.8, 23.5) | (29.1, 12.1) | (43.3, 29.4) | 41.5 | 8.13 |
| 00-0040579 | D | MLB | (31.6, 26.7) | (31.6, 25.3) | (45.3, 32.3) | 25.3 | 7.46 |
| 00-0034856 | D | LCB | (29.4, 9.7) | (31.4, 10.8) | (36.7, 20.2) | 15.8 | 6.77 |
| 00-0036974 | D | RCB | (29.4, 43.7) | (32.7, 41.5) | (61.3, 31.4) | 39.3 | 8.47 |
| 00-0039417 | D | NB | (30.6, 33.3) | (35.8, 43.6) | (42.6, 34.3) | 31.8 | 9.25 |
| 00-0036282 | D | SS | (27.6, 24.2) | (28.6, 30.2) | (53.4, 31.1) | 36.9 | 8.52 |
| 00-0038715 | D | FS | (22.8, 28.2) | (13.6, 26.4) | (42.2, 32.4) | 39.2 | 8.76 |

Ball: start (36.0, 26.7), end (61.2, 31.3).

## Seq 147, drive 37
- Quarter 3, clock 672 s, 1 and 10, LOS 95 yards from goal.
- Offense team code B. Points scored on this drive: 6 (team A).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0041562. Interceptor 00-0036974. Returner 00-0036974. Return yards 7. Return TD yes. Interception at t=1.92 s, ball spot (92.8, 41.1).
- Rerun equal to stored result: True. Frames: 98 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0041562", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040122", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040871", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039349", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039066", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037291", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038563", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0040729", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0041562"}
- t=0.00 decision {"t": 0, "player_id": "00-0040122", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0041562", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.47 hit {"t": 0.4666666666666673, "a": "00-0037825", "b": "00-0033131", "closing": 3.899845929940268, "impulse": 304.5260568091155}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037825", "opponent_id": "00-0033131"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037825", "defender_id": "00-0033131"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0039066", "opponent_id": "00-0039852"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0039066", "defender_id": "00-0039852"}
- t=0.52 contact {"t": 0.5166666666666673, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=0.52 block_engage {"t": 0.5166666666666673, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.56 hit {"t": 0.5583333333333338, "a": "00-0034759", "b": "00-0038574", "closing": 3.8282292352596787, "impulse": 286.1270634124494}
- t=0.57 contact {"t": 0.5666666666666671, "player_id": "00-0034759", "opponent_id": "00-0038574"}
- t=0.57 block_engage {"t": 0.5666666666666671, "blocker_id": "00-0034759", "defender_id": "00-0038574"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0039066", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.63 decision {"t": 0.6333333333333335, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.63 route_break {"t": 0.6333333333333335, "player_id": "00-0038563", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.72 hit {"t": 0.7166666666666666, "a": "00-0039349", "b": "00-0033131", "closing": 4.127497146478521, "impulse": 335.60296223118297}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.83 route_break {"t": 0.8333333333333328, "player_id": "00-0040729", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.87 block_release {"t": 0.866666666666666, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": "00-0040685"}
- t=0.87 shed {"t": 0.866666666666666, "by": "00-0040685", "from": "00-0037829"}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0037291", "b": "00-0034856", "closing": 12.553063254358397, "impulse": 605.9614694143886}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0038563", "b": "00-0036974", "closing": 7.404655876838589, "impulse": 354.3204436955646}
- t=1.04 throw {"t": 1.0416666666666654, "quarterback_id": "00-0041562", "target_id": "00-0040729", "accuracy_rating": 75, "accuracy_sigma_yards": 0.6760087583293692, "separation_yards": 2.4198532685985663, "lane_risk": 0, "pressure_ya
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0041562", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.4 yd separation"}
- t=1.05 decision {"t": 1.0499999999999987, "player_id": "00-0041562", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=1.17 protection_release {"t": 1.166666666666665, "player_id": "00-0040122", "role": "O.RB"}
- t=1.25 hit {"t": 1.249999999999998, "a": "00-0037291", "b": "00-0034856", "closing": 2.687407409476993, "impulse": 129.72653047027342}
- t=1.28 decision {"t": 1.2833333333333312, "player_id": "00-0038563", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.28 decision {"t": 1.2833333333333312, "player_id": "00-0040122", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.30 decision {"t": 1.2999999999999978, "player_id": "00-0037291", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.35 decision {"t": 1.3499999999999976, "player_id": "00-0036974", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.40 block_release {"t": 1.3999999999999975, "blocker_id": "00-0037825", "defender_id": "00-0033131", "by": "00-0033131"}
- t=1.40 shed {"t": 1.3999999999999975, "by": "00-0033131", "from": "00-0037825"}
- t=1.42 block_release {"t": 1.4249999999999974, "blocker_id": "00-0039066", "defender_id": "00-0039852", "by": "00-0039852"}
- t=1.42 shed {"t": 1.4249999999999974, "by": "00-0039852", "from": "00-0039066"}
- t=1.45 decision {"t": 1.4499999999999973, "player_id": "00-0040729", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.63 contact {"t": 1.63333333333333, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=1.63 block_engage {"t": 1.63333333333333, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=1.80 contact {"t": 1.799999999999996, "player_id": "00-0040871", "opponent_id": "00-0033131"}
- t=1.80 block_engage {"t": 1.799999999999996, "blocker_id": "00-0040871", "defender_id": "00-0033131"}
- t=1.85 decision {"t": 1.8499999999999959, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=1.92 interception {"t": 1.9249999999999956, "player_id": "00-0036974", "at": {"x": 92.78019825795913, "y": 41.06249725591375}, "time": 1.9249999999999956}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0036974", "role": "D.RCB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0036974", "role": "D.RCB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0033131", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0036282", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0038715", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040261", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040579", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040685", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0037291", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0037825", "role": "O.C", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0038563", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0039066", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0039349", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040122", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040729", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0041562", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0034759", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0037829", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0040871", "role": "O.RG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.06 hit {"t": 2.0583333333333287, "a": "00-0040122", "b": "00-0039852", "closing": 2.5549987978234276, "impulse": 149.9301035925795}
- t=2.14 decision {"t": 2.1416666666666617, "player_id": "00-0040579", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.16 decision {"t": 2.1583333333333283, "player_id": "00-0036282", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0038715", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0039417", "role": "D.NB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0039349", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.17 decision {"t": 2.174999999999995, "player_id": "00-0041562", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.21 decision {"t": 2.208333333333328, "player_id": "00-0040261", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.32 block_release {"t": 2.3249999999999944, "blocker_id": "00-0034759", "defender_id": "00-0038574", "by": "00-0034759"}
- t=2.32 shed {"t": 2.3249999999999944, "by": "00-0034759", "from": "00-0038574"}
- t=2.39 decision {"t": 2.391666666666661, "player_id": "00-0033131", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.39 block_release {"t": 2.391666666666661, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": "00-0037829"}
- t=2.39 shed {"t": 2.391666666666661, "by": "00-0037829", "from": "00-0040685"}
- t=2.42 decision {"t": 2.424999999999994, "player_id": "00-0034759", "role": "O.LT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.51 decision {"t": 2.508333333333327, "player_id": "00-0037829", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.57 decision {"t": 2.5749999999999935, "player_id": "00-0039066", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.62 decision {"t": 2.6249999999999933, "player_id": "00-0040122", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.74 decision {"t": 2.7416666666666596, "player_id": "00-0038563", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.90 decision {"t": 2.8999999999999924, "player_id": "00-0037825", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.22 touchdown {"t": 3.216666666666658, "carrier_id": "00-0036974", "spot": {"x": 100, "y": 36.8393265244487}}
- t=3.22 block_release {"t": 3.216666666666658, "blocker_id": "00-0040871", "defender_id": "00-0033131", "by": null}
- t=3.22 whistle {"t": 3.216666666666658, "reason": "touchdown", "ball_spot": {"x": 100, "y": 36.8393265244487}, "time": 3.216666666666658}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0041562 | O | QB | (100.2, 26.7) | (103.3, 26.7) | (101.6, 30.7) | 7.6 | 6.53 |
| 00-0040122 | O | RB | (100.6, 25.2) | (97.5, 27.0) | (98.3, 29.5) | 8.7 | 5.10 |
| 00-0034759 | O | LT | (95.3, 24.4) | (97.3, 25.4) | (97.9, 24.8) | 3.6 | 3.01 |
| 00-0037829 | O | LG | (95.3, 25.5) | (96.6, 26.0) | (96.1, 26.1) | 2.9 | 1.98 |
| 00-0037825 | O | C | (95.3, 26.7) | (96.6, 26.8) | (96.5, 27.2) | 3.4 | 2.44 |
| 00-0040871 | O | RG | (95.3, 27.8) | (96.0, 27.2) | (94.2, 27.1) | 4.1 | 2.26 |
| 00-0039349 | O | RT | (95.3, 28.9) | (95.3, 27.7) | (96.6, 31.4) | 6.4 | 5.43 |
| 00-0039066 | O | TE | (95.3, 30.3) | (96.7, 28.8) | (97.5, 30.3) | 5.1 | 4.87 |
| 00-0037291 | O | WR1 | (95.7, 9.7) | (90.5, 11.5) | (90.7, 13.2) | 8.4 | 7.01 |
| 00-0038563 | O | WR2 | (95.7, 43.7) | (89.0, 37.8) | (90.2, 37.0) | 12.0 | 7.58 |
| 00-0040729 | O | WR3 | (95.7, 33.3) | (92.9, 43.1) | (92.3, 44.0) | 11.4 | 7.47 |
| 00-0038574 | D | LEDGE | (94.3, 23.1) | (97.3, 24.4) | (97.7, 24.1) | 4.6 | 4.13 |
| 00-0040685 | D | LDT | (94.6, 25.5) | (95.8, 26.2) | (95.3, 26.1) | 3.3 | 3.01 |
| 00-0033131 | D | RDT | (94.6, 27.8) | (95.3, 26.8) | (93.8, 28.0) | 5.2 | 2.86 |
| 00-0039852 | D | REDGE | (94.3, 30.3) | (97.0, 28.1) | (97.0, 27.8) | 4.5 | 4.06 |
| 00-0040261 | D | WLB | (90.8, 23.5) | (88.3, 13.2) | (87.5, 12.8) | 14.7 | 6.15 |
| 00-0040579 | D | MLB | (90.6, 26.7) | (90.6, 25.1) | (92.3, 30.0) | 8.2 | 7.16 |
| 00-0034856 | D | LCB | (88.4, 9.7) | (90.2, 10.2) | (90.3, 10.8) | 4.9 | 5.65 |
| 00-0036974 | D | RCB | (88.4, 43.7) | (92.4, 42.4) | (100.2, 37.0) | 15.3 | 8.32 |
| 00-0039417 | D | NB | (89.6, 33.3) | (94.9, 42.0) | (93.1, 46.6) | 17.3 | 9.05 |
| 00-0036282 | D | SS | (86.6, 24.2) | (87.7, 30.8) | (90.7, 33.2) | 11.8 | 6.93 |
| 00-0038715 | D | FS | (81.8, 28.2) | (72.6, 26.4) | (76.5, 28.4) | 14.0 | 7.13 |

Ball: start (95.0, 26.7), end (100.0, 36.8).

## Seq 204, drive 52
- Quarter 4, clock 847 s, 1 and 10, LOS 21 yards from goal.
- Offense team code B. Points scored on this drive: 7 (team A).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0041562. Interceptor 00-0036974. Returner 00-0036974. Return yards 24. Return TD yes. Interception at t=1.93 s, ball spot (24.1, 12.4).
- Rerun equal to stored result: True. Frames: 168 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0041562", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040878", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040871", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039349", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039066", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037291", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038563", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0040729", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0041562"}
- t=0.00 decision {"t": 0, "player_id": "00-0040878", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0041562", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.47 hit {"t": 0.4666666666666673, "a": "00-0037825", "b": "00-0033131", "closing": 3.901443606352857, "impulse": 304.65081407048507}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037825", "opponent_id": "00-0033131"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037825", "defender_id": "00-0033131"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0039066", "opponent_id": "00-0039852"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0039066", "defender_id": "00-0039852"}
- t=0.52 contact {"t": 0.5166666666666673, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=0.52 block_engage {"t": 0.5166666666666673, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.56 hit {"t": 0.5583333333333338, "a": "00-0034759", "b": "00-0038574", "closing": 3.806048950649103, "impulse": 284.4692787524234}
- t=0.57 contact {"t": 0.5666666666666671, "player_id": "00-0034759", "opponent_id": "00-0038574"}
- t=0.57 block_engage {"t": 0.5666666666666671, "blocker_id": "00-0034759", "defender_id": "00-0038574"}
- t=0.57 hit {"t": 0.5666666666666671, "a": "00-0039349", "b": "00-0039852", "closing": 3.161026298896385, "impulse": 233.7791821924334}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0039066", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.63 decision {"t": 0.6333333333333335, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.63 route_break {"t": 0.6333333333333335, "player_id": "00-0038563", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.79 block_release {"t": 0.7916666666666663, "blocker_id": "00-0039066", "defender_id": "00-0039852", "by": "00-0039852"}
- t=0.79 shed {"t": 0.7916666666666663, "by": "00-0039852", "from": "00-0039066"}
- t=0.83 route_break {"t": 0.8333333333333328, "player_id": "00-0040729", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0037291", "b": "00-0034856", "closing": 12.553063254358252, "impulse": 605.9614694143816}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0038563", "b": "00-0036974", "closing": 7.4046558768389925, "impulse": 354.3204436955839}
- t=1.04 throw {"t": 1.0416666666666654, "quarterback_id": "00-0041562", "target_id": "00-0040729", "accuracy_rating": 75, "accuracy_sigma_yards": 0.6760087583293692, "separation_yards": 2.419853268598558, "lane_risk": 0, "pressure_yar
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0041562", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.4 yd separation"}
- t=1.05 decision {"t": 1.0499999999999987, "player_id": "00-0041562", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=1.05 block_release {"t": 1.0499999999999987, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": "00-0040685"}
- t=1.05 shed {"t": 1.0499999999999987, "by": "00-0040685", "from": "00-0037829"}
- t=1.17 block_release {"t": 1.166666666666665, "blocker_id": "00-0037825", "defender_id": "00-0033131", "by": "00-0033131"}
- t=1.17 shed {"t": 1.166666666666665, "by": "00-0033131", "from": "00-0037825"}
- t=1.17 block_release {"t": 1.1749999999999983, "blocker_id": "00-0034759", "defender_id": "00-0038574", "by": "00-0038574"}
- t=1.17 shed {"t": 1.1749999999999983, "by": "00-0038574", "from": "00-0034759"}
- t=1.17 contact {"t": 1.1749999999999983, "player_id": "00-0039349", "opponent_id": "00-0039852"}
- t=1.17 block_engage {"t": 1.1749999999999983, "blocker_id": "00-0039349", "defender_id": "00-0039852"}
- t=1.19 protection_release {"t": 1.1916666666666649, "player_id": "00-0040878", "role": "O.RB"}
- t=1.25 hit {"t": 1.249999999999998, "a": "00-0037291", "b": "00-0034856", "closing": 2.6874074094770126, "impulse": 129.72653047027438}
- t=1.28 decision {"t": 1.2833333333333312, "player_id": "00-0038563", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.30 decision {"t": 1.2999999999999978, "player_id": "00-0037291", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.30 decision {"t": 1.2999999999999978, "player_id": "00-0039349", "role": "O.RT", "assignment": "pass set RT", "decision": "anchor against REDGE and keep the pocket"}
- t=1.35 decision {"t": 1.3499999999999976, "player_id": "00-0036974", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.45 decision {"t": 1.4499999999999973, "player_id": "00-0040729", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.50 contact {"t": 1.4999999999999971, "player_id": "00-0040871", "opponent_id": "00-0040685"}
- t=1.50 block_engage {"t": 1.4999999999999971, "blocker_id": "00-0040871", "defender_id": "00-0040685"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0040878", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.65 decision {"t": 1.6499999999999966, "player_id": "00-0040871", "role": "O.RG", "assignment": "pass set RG", "decision": "anchor against LDT and keep the pocket"}
- t=1.85 decision {"t": 1.8499999999999959, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=1.93 interception {"t": 1.933333333333329, "player_id": "00-0036974", "at": {"x": 24.10187554879497, "y": 12.358977971128908}, "time": 1.933333333333329}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036974", "role": "D.RCB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036974", "role": "D.RCB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0033131", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036282", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0038715", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040261", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040579", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040685", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0034759", "role": "O.LT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0037291", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0037825", "role": "O.C", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0037829", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0038563", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039066", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040729", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040878", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0041562", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039349", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040871", "role": "O.RG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.15 decision {"t": 2.149999999999995, "player_id": "00-0040579", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.17 decision {"t": 2.1666666666666616, "player_id": "00-0036282", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.18 decision {"t": 2.1833333333333282, "player_id": "00-0038715", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.18 decision {"t": 2.1833333333333282, "player_id": "00-0039417", "role": "D.NB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.18 decision {"t": 2.1833333333333282, "player_id": "00-0041562", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.22 decision {"t": 2.2166666666666615, "player_id": "00-0040261", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.28 decision {"t": 2.283333333333328, "player_id": "00-0033131", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.31 decision {"t": 2.308333333333328, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.47 decision {"t": 2.474999999999994, "player_id": "00-0039066", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.56 block_release {"t": 2.558333333333327, "blocker_id": "00-0039349", "defender_id": "00-0039852", "by": "00-0039349"}
- t=2.56 shed {"t": 2.558333333333327, "by": "00-0039349", "from": "00-0039852"}
- t=2.64 decision {"t": 2.64166666666666, "player_id": "00-0040878", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.68 decision {"t": 2.6833333333333265, "player_id": "00-0039349", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.75 decision {"t": 2.749999999999993, "player_id": "00-0038563", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.80 decision {"t": 2.7999999999999927, "player_id": "00-0037825", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.13 decision {"t": 3.133333333333325, "player_id": "00-0034759", "role": "O.LT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.18 decision {"t": 3.1833333333333247, "player_id": "00-0039349", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.53 decision {"t": 3.5333333333333234, "player_id": "00-0040729", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.68 contact {"t": 3.683333333333323, "player_id": "00-0040729", "opponent_id": "00-0039417"}
- t=3.68 block_engage {"t": 3.683333333333323, "blocker_id": "00-0040729", "defender_id": "00-0039417"}
- t=3.80 decision {"t": 3.799999999999989, "player_id": "00-0040729", "role": "O.WR3", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=3.80 contact {"t": 3.799999999999989, "player_id": "00-0038563", "opponent_id": "00-0036282"}
- t=3.80 block_engage {"t": 3.799999999999989, "blocker_id": "00-0038563", "defender_id": "00-0036282"}
- t=3.88 block_release {"t": 3.883333333333322, "blocker_id": "00-0040871", "defender_id": "00-0040685", "by": "00-0040871"}
- t=3.88 shed {"t": 3.883333333333322, "by": "00-0040871", "from": "00-0040685"}
- t=3.92 decision {"t": 3.9166666666666554, "player_id": "00-0038563", "role": "O.WR2", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=3.93 decision {"t": 3.933333333333322, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.03 decision {"t": 4.0333333333333234, "player_id": "00-0040871", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=4.17 hit {"t": 4.174999999999997, "a": "00-0038563", "b": "00-0040579", "closing": 3.4450290654665707, "impulse": 181.8813766824734}
- t=4.63 decision {"t": 4.633333333333353, "player_id": "00-0040871", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.81 decision {"t": 4.808333333333362, "player_id": "00-0039417", "role": "D.NB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.81 decision {"t": 4.808333333333362, "player_id": "00-0037291", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.85 decision {"t": 4.850000000000031, "player_id": "00-0037829", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=4.97 decision {"t": 4.966666666666703, "player_id": "00-0034856", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.05 decision {"t": 5.050000000000041, "player_id": "00-0040261", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.20 block_release {"t": 5.200000000000048, "blocker_id": "00-0038563", "defender_id": "00-0036282", "by": "00-0038563"}
- t=5.20 shed {"t": 5.200000000000048, "by": "00-0038563", "from": "00-0036282"}
- t=5.21 broken_tackle {"t": 5.208333333333382, "defender_id": "00-0039066", "carrier_id": "00-0036974", "carrier_spot": {"x": 2.616247378659447, "y": 19.95197546595718}, "closing_speed": 2.96}
- t=5.21 decision {"t": 5.208333333333382, "player_id": "00-0039066", "role": "O.TE", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=5.24 hit {"t": 5.241666666666717, "a": "00-0039066", "b": "00-0036974", "closing": 2.7050351932597136, "impulse": 152.1460926594346}
- t=5.29 decision {"t": 5.291666666666719, "player_id": "00-0039066", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.32 decision {"t": 5.316666666666721, "player_id": "00-0038563", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.33 decision {"t": 5.333333333333388, "player_id": "00-0040261", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.56 decision {"t": 5.558333333333399, "player_id": "00-0038715", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.57 touchdown {"t": 5.566666666666733, "carrier_id": "00-0036974", "spot": {"x": 0, "y": 20.668979942177227}}
- t=5.57 block_release {"t": 5.566666666666733, "blocker_id": "00-0040729", "defender_id": "00-0039417", "by": null}
- t=5.57 whistle {"t": 5.566666666666733, "reason": "touchdown", "ball_spot": {"x": 0, "y": 20.668979942177227}, "time": 5.566666666666733}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0041562 | O | QB | (15.8, 26.7) | (12.7, 26.7) | (4.8, 18.3) | 23.8 | 8.15 |
| 00-0040878 | O | RB | (15.4, 28.2) | (17.6, 29.1) | (1.3, 20.3) | 27.9 | 9.32 |
| 00-0034759 | O | LT | (20.7, 28.9) | (20.2, 28.4) | (10.3, 22.6) | 14.6 | 7.24 |
| 00-0037829 | O | LG | (20.7, 27.8) | (18.9, 27.2) | (16.7, 26.5) | 4.9 | 4.47 |
| 00-0037825 | O | C | (20.7, 26.7) | (19.1, 26.3) | (5.0, 20.3) | 19.0 | 7.46 |
| 00-0040871 | O | RG | (20.7, 25.5) | (19.9, 26.1) | (16.0, 27.1) | 7.5 | 5.00 |
| 00-0039349 | O | RT | (20.7, 24.4) | (21.0, 26.0) | (9.7, 20.6) | 16.8 | 7.20 |
| 00-0039066 | O | TE | (20.6, 23.1) | (20.9, 25.3) | (0.5, 20.3) | 26.5 | 9.62 |
| 00-0037291 | O | WR1 | (20.4, 43.7) | (25.5, 41.8) | (23.2, 38.3) | 11.4 | 7.01 |
| 00-0038563 | O | WR2 | (20.4, 9.7) | (27.0, 15.5) | (7.1, 17.1) | 30.8 | 8.27 |
| 00-0040729 | O | WR3 | (20.4, 20.1) | (23.1, 10.3) | (21.1, 12.1) | 15.6 | 7.47 |
| 00-0038574 | D | LEDGE | (21.7, 30.3) | (20.5, 29.1) | (21.0, 29.2) | 3.8 | 4.13 |
| 00-0040685 | D | LDT | (21.4, 27.8) | (19.6, 26.9) | (19.1, 29.1) | 5.1 | 3.01 |
| 00-0033131 | D | RDT | (21.4, 25.5) | (21.7, 26.7) | (7.9, 18.5) | 25.1 | 6.99 |
| 00-0039852 | D | REDGE | (21.7, 23.1) | (21.7, 25.4) | (8.5, 17.3) | 24.2 | 7.36 |
| 00-0040261 | D | WLB | (25.2, 29.9) | (27.7, 40.2) | (19.2, 24.6) | 33.4 | 8.13 |
| 00-0040579 | D | MLB | (25.4, 26.7) | (25.4, 28.2) | (8.4, 18.0) | 26.6 | 8.06 |
| 00-0034856 | D | LCB | (27.6, 43.7) | (25.8, 43.2) | (24.5, 41.1) | 6.8 | 5.65 |
| 00-0036974 | D | RCB | (27.6, 9.7) | (23.9, 11.1) | (-0.1, 20.5) | 32.5 | 8.30 |
| 00-0039417 | D | NB | (26.4, 20.1) | (21.1, 11.3) | (20.4, 12.4) | 24.4 | 9.05 |
| 00-0036282 | D | SS | (29.4, 29.2) | (28.3, 22.6) | (7.0, 18.0) | 31.3 | 8.64 |
| 00-0038715 | D | FS | (34.2, 25.2) | (43.4, 26.9) | (18.4, 19.2) | 36.1 | 8.76 |

Ball: start (21.0, 26.7), end (0.0, 20.7).

## Seq 207, drive 53
- Quarter 4, clock 831 s, 3 and 10, LOS 25 yards from goal.
- Offense team code B. Points scored on this drive: 7 (team A).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0041562. Interceptor 00-0036974. Returner 00-0036974. Return yards 27. Return TD yes. Interception at t=1.93 s, ball spot (27.2, 12.3).
- Rerun equal to stored result: True. Frames: 183 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0041562", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040878", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040871", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039349", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0039066", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037291", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038563", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0040729", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040685", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0033131", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0041562"}
- t=0.00 decision {"t": 0, "player_id": "00-0040878", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0036282", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0038715", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040261", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040579", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0041562", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034856", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0039417", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.29 decision {"t": 0.29166666666666674, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.42 decision {"t": 0.41666666666666713, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.47 hit {"t": 0.4666666666666673, "a": "00-0037825", "b": "00-0033131", "closing": 3.901443606352857, "impulse": 304.65081407048507}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037825", "opponent_id": "00-0033131"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037825", "defender_id": "00-0033131"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0039066", "opponent_id": "00-0039852"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0039066", "defender_id": "00-0039852"}
- t=0.52 contact {"t": 0.5166666666666673, "player_id": "00-0037829", "opponent_id": "00-0040685"}
- t=0.52 block_engage {"t": 0.5166666666666673, "blocker_id": "00-0037829", "defender_id": "00-0040685"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.54 decision {"t": 0.5416666666666672, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.56 hit {"t": 0.5583333333333338, "a": "00-0034759", "b": "00-0038574", "closing": 3.806048950649103, "impulse": 284.4692787524234}
- t=0.57 contact {"t": 0.5666666666666671, "player_id": "00-0034759", "opponent_id": "00-0038574"}
- t=0.57 block_engage {"t": 0.5666666666666671, "blocker_id": "00-0034759", "defender_id": "00-0038574"}
- t=0.57 hit {"t": 0.5666666666666671, "a": "00-0039349", "b": "00-0039852", "closing": 3.161026298896385, "impulse": 233.7791821924334}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037825", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0039066", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.63 decision {"t": 0.6333333333333335, "player_id": "00-0037829", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.63 route_break {"t": 0.6333333333333335, "player_id": "00-0038563", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.67 decision {"t": 0.6666666666666667, "player_id": "00-0034759", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.79 decision {"t": 0.7916666666666663, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.83 route_break {"t": 0.8333333333333328, "player_id": "00-0040729", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0037291", "b": "00-0034856", "closing": 12.553063254358257, "impulse": 605.9614694143818}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.92 decision {"t": 0.9166666666666659, "player_id": "00-0041562", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0038563", "b": "00-0036974", "closing": 7.404655876838966, "impulse": 354.32044369558264}
- t=1.04 throw {"t": 1.0416666666666654, "quarterback_id": "00-0041562", "target_id": "00-0040729", "accuracy_rating": 75, "accuracy_sigma_yards": 0.6760087583293695, "separation_yards": 2.4198532685985525, "lane_risk": 0, "pressure_ya
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0041562", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.4 yd separation"}
- t=1.05 decision {"t": 1.0499999999999987, "player_id": "00-0041562", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=1.19 protection_release {"t": 1.1916666666666649, "player_id": "00-0040878", "role": "O.RB"}
- t=1.25 hit {"t": 1.249999999999998, "a": "00-0037291", "b": "00-0034856", "closing": 2.6874074094770135, "impulse": 129.7265304702744}
- t=1.28 decision {"t": 1.2833333333333312, "player_id": "00-0038563", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.30 decision {"t": 1.2999999999999978, "player_id": "00-0037291", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.30 block_release {"t": 1.2999999999999978, "blocker_id": "00-0034759", "defender_id": "00-0038574", "by": "00-0038574"}
- t=1.30 shed {"t": 1.2999999999999978, "by": "00-0038574", "from": "00-0034759"}
- t=1.35 decision {"t": 1.3499999999999976, "player_id": "00-0036974", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.40 block_release {"t": 1.3999999999999975, "blocker_id": "00-0037829", "defender_id": "00-0040685", "by": "00-0040685"}
- t=1.40 shed {"t": 1.3999999999999975, "by": "00-0040685", "from": "00-0037829"}
- t=1.45 decision {"t": 1.4499999999999973, "player_id": "00-0040729", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.62 decision {"t": 1.6166666666666634, "player_id": "00-0040878", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.75 decision {"t": 1.7499999999999962, "player_id": "00-0036974", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=1.93 interception {"t": 1.933333333333329, "player_id": "00-0036974", "at": {"x": 27.20344808415007, "y": 12.273207584408006}, "time": 1.933333333333329}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036974", "role": "D.RCB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036974", "role": "D.RCB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0033131", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0036282", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0038715", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040261", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040579", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040685", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0034759", "role": "O.LT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0037291", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0037829", "role": "O.LG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0038563", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039349", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040729", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040871", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0040878", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0041562", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0037825", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.93 decision {"t": 1.933333333333329, "player_id": "00-0039066", "role": "O.TE", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=2.15 decision {"t": 2.149999999999995, "player_id": "00-0040579", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.15 block_release {"t": 2.149999999999995, "blocker_id": "00-0037825", "defender_id": "00-0033131", "by": "00-0037825"}
- t=2.15 shed {"t": 2.149999999999995, "by": "00-0037825", "from": "00-0033131"}
- t=2.17 decision {"t": 2.1666666666666616, "player_id": "00-0036282", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.18 decision {"t": 2.1833333333333282, "player_id": "00-0038715", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.18 decision {"t": 2.1833333333333282, "player_id": "00-0039417", "role": "D.NB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.18 decision {"t": 2.1833333333333282, "player_id": "00-0041562", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.22 decision {"t": 2.2166666666666615, "player_id": "00-0040261", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.26 decision {"t": 2.258333333333328, "player_id": "00-0037825", "role": "O.C", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=2.31 decision {"t": 2.308333333333328, "player_id": "00-0039852", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.31 decision {"t": 2.308333333333328, "player_id": "00-0039349", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.58 block_release {"t": 2.583333333333327, "blocker_id": "00-0039066", "defender_id": "00-0039852", "by": "00-0039066"}
- t=2.58 shed {"t": 2.583333333333327, "by": "00-0039066", "from": "00-0039852"}
- t=2.69 decision {"t": 2.6916666666666598, "player_id": "00-0039066", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.75 decision {"t": 2.749999999999993, "player_id": "00-0038563", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.92 decision {"t": 2.9249999999999923, "player_id": "00-0040878", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.93 contact {"t": 2.9333333333333256, "player_id": "00-0039349", "opponent_id": "00-0039852"}
- t=2.93 block_engage {"t": 2.9333333333333256, "blocker_id": "00-0039349", "defender_id": "00-0039852"}
- t=3.06 decision {"t": 3.058333333333325, "player_id": "00-0037291", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.06 decision {"t": 3.058333333333325, "player_id": "00-0039349", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=3.28 decision {"t": 3.2833333333333243, "player_id": "00-0040871", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.34 decision {"t": 3.3416666666666575, "player_id": "00-0037825", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.53 decision {"t": 3.5333333333333234, "player_id": "00-0040729", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.67 hit {"t": 3.6666666666666563, "a": "00-0040729", "b": "00-0039417", "closing": 5.02571265466343, "impulse": 260.61547835057235}
- t=3.68 contact {"t": 3.683333333333323, "player_id": "00-0040729", "opponent_id": "00-0039417"}
- t=3.68 block_engage {"t": 3.683333333333323, "blocker_id": "00-0040729", "defender_id": "00-0039417"}
- t=3.80 decision {"t": 3.799999999999989, "player_id": "00-0040729", "role": "O.WR3", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=3.81 decision {"t": 3.8083333333333225, "player_id": "00-0039417", "role": "D.NB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=3.92 contact {"t": 3.9166666666666554, "player_id": "00-0038563", "opponent_id": "00-0036282"}
- t=3.92 block_engage {"t": 3.9166666666666554, "blocker_id": "00-0038563", "defender_id": "00-0036282"}
- t=3.96 hit {"t": 3.958333333333322, "a": "00-0039349", "b": "00-0036282", "closing": 7.321657913518276, "impulse": 474.91801043920367}
- t=3.97 hit {"t": 3.9666666666666552, "a": "00-0038563", "b": "00-0039852", "closing": 3.1796671996785433, "impulse": 172.97333743665027}
- t=3.99 decision {"t": 3.991666666666655, "player_id": "00-0034856", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.03 decision {"t": 4.0333333333333234, "player_id": "00-0033131", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.03 decision {"t": 4.0333333333333234, "player_id": "00-0038563", "role": "O.WR2", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.43 decision {"t": 4.433333333333343, "player_id": "00-0039417", "role": "D.NB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.81 decision {"t": 4.808333333333362, "player_id": "00-0038574", "role": "D.LEDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.91 decision {"t": 4.908333333333367, "player_id": "00-0040261", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.97 decision {"t": 4.966666666666703, "player_id": "00-0037829", "role": "O.LG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.06 contact {"t": 5.058333333333374, "player_id": "00-0034759", "opponent_id": "00-0038574"}
- t=5.06 block_engage {"t": 5.058333333333374, "blocker_id": "00-0034759", "defender_id": "00-0038574"}
- t=5.13 decision {"t": 5.133333333333378, "player_id": "00-0034759", "role": "O.LT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=5.29 decision {"t": 5.291666666666719, "player_id": "00-0034856", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.67 decision {"t": 5.666666666666738, "player_id": "00-0033131", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.68 block_release {"t": 5.6833333333334055, "blocker_id": "00-0039349", "defender_id": "00-0039852", "by": "00-0039349"}
- t=5.68 shed {"t": 5.6833333333334055, "by": "00-0039349", "from": "00-0039852"}
- t=5.70 broken_tackle {"t": 5.700000000000073, "defender_id": "00-0040878", "carrier_id": "00-0036974", "carrier_spot": {"x": 2.6092910862806566, "y": 20.49739205891158}, "closing_speed": 3.78}
- t=5.70 decision {"t": 5.700000000000073, "player_id": "00-0040878", "role": "O.RB", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=5.73 hit {"t": 5.725000000000074, "a": "00-0040878", "b": "00-0036974", "closing": 3.452668791138549, "impulse": 184.40036509499384}
- t=5.76 decision {"t": 5.758333333333409, "player_id": "00-0040878", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.81 decision {"t": 5.808333333333412, "player_id": "00-0039349", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=5.98 decision {"t": 5.98333333333342, "player_id": "00-0040871", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.05 touchdown {"t": 6.05000000000009, "carrier_id": "00-0036974", "spot": {"x": 0, "y": 21.09096978481631}}
- t=6.05 block_release {"t": 6.05000000000009, "blocker_id": "00-0040729", "defender_id": "00-0039417", "by": null}
- t=6.05 block_release {"t": 6.05000000000009, "blocker_id": "00-0038563", "defender_id": "00-0036282", "by": null}
- t=6.05 block_release {"t": 6.05000000000009, "blocker_id": "00-0034759", "defender_id": "00-0038574", "by": null}
- t=6.05 whistle {"t": 6.05000000000009, "reason": "touchdown", "ball_spot": {"x": 0, "y": 21.09096978481631}, "time": 6.05000000000009}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0041562 | O | QB | (19.8, 26.7) | (16.7, 26.7) | (3.1, 19.9) | 29.3 | 8.95 |
| 00-0040878 | O | RB | (19.4, 28.2) | (21.5, 29.1) | (0.6, 20.8) | 31.1 | 10.19 |
| 00-0034759 | O | LT | (24.7, 28.9) | (23.9, 28.1) | (22.0, 27.3) | 4.2 | 3.02 |
| 00-0037829 | O | LG | (24.7, 27.8) | (23.0, 27.3) | (19.3, 25.9) | 7.0 | 5.64 |
| 00-0037825 | O | C | (24.7, 26.7) | (22.4, 26.3) | (7.6, 21.2) | 19.6 | 7.55 |
| 00-0040871 | O | RG | (24.7, 25.5) | (23.4, 25.6) | (8.8, 20.2) | 17.6 | 7.20 |
| 00-0039349 | O | RT | (24.7, 24.4) | (25.0, 24.7) | (16.5, 16.5) | 17.2 | 5.15 |
| 00-0039066 | O | TE | (24.6, 23.1) | (23.2, 24.6) | (3.8, 19.8) | 29.7 | 8.97 |
| 00-0037291 | O | WR1 | (24.4, 43.7) | (29.5, 41.8) | (10.5, 24.4) | 33.9 | 10.42 |
| 00-0038563 | O | WR2 | (24.4, 9.7) | (31.0, 15.5) | (18.0, 16.5) | 24.1 | 8.20 |
| 00-0040729 | O | WR3 | (24.4, 20.1) | (27.1, 10.3) | (24.4, 11.6) | 16.4 | 7.47 |
| 00-0038574 | D | LEDGE | (25.7, 30.3) | (23.6, 28.8) | (21.0, 26.6) | 6.5 | 4.13 |
| 00-0040685 | D | LDT | (25.4, 27.8) | (23.8, 27.1) | (24.4, 27.2) | 3.7 | 3.01 |
| 00-0033131 | D | RDT | (25.4, 25.5) | (23.3, 26.3) | (15.2, 19.5) | 13.6 | 6.89 |
| 00-0039852 | D | REDGE | (25.7, 23.1) | (23.9, 24.8) | (14.2, 17.3) | 21.8 | 7.54 |
| 00-0040261 | D | WLB | (29.2, 29.9) | (31.7, 40.2) | (24.0, 25.1) | 32.5 | 8.13 |
| 00-0040579 | D | MLB | (29.4, 26.7) | (29.4, 28.2) | (6.4, 19.0) | 32.6 | 8.15 |
| 00-0034856 | D | LCB | (31.6, 43.7) | (29.8, 43.2) | (24.2, 32.3) | 16.5 | 8.57 |
| 00-0036974 | D | RCB | (31.6, 9.7) | (27.7, 11.0) | (-0.2, 20.9) | 36.2 | 8.51 |
| 00-0039417 | D | NB | (30.4, 20.1) | (25.1, 11.3) | (23.6, 11.8) | 25.0 | 9.05 |
| 00-0036282 | D | SS | (33.4, 29.2) | (32.3, 22.6) | (17.2, 16.7) | 25.1 | 8.66 |
| 00-0038715 | D | FS | (38.2, 25.2) | (47.4, 26.9) | (17.7, 19.6) | 40.7 | 8.76 |

Ball: start (25.0, 26.7), end (0.0, 21.1).

## Seq 281, drive 71
- Quarter 4, clock 13 s, 3 and 9, LOS 31 yards from goal.
- Offense team code A. Points scored on this drive: None (team None).
- Call: family pass, formation singleback_11, defense front None, coverage cover_1.
- Passer 00-0033537. Interceptor 00-0034376. Returner 00-0034376. Return yards 34. Return TD no. Interception at t=1.57 s, ball spot (31.0, 37.2).
- Rerun equal to stored result: True. Frames: 208 at 30 Hz. Stride 138.

### Key events (time-ordered, assignment setup omitted; all events are in the JSON file)

- t=0.00 decision {"t": 0, "player_id": "00-0033537", "role": "O.QB", "assignment": "take the snap and drop", "decision": "read separation and pressure after the drop"}
- t=0.00 decision {"t": 0, "player_id": "00-0040784", "role": "O.RB", "assignment": "run check route", "decision": "check protection before releasing"}
- t=0.00 decision {"t": 0, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0041049", "role": "O.RG", "assignment": "pass set RG", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0035234", "role": "O.RT", "assignment": "pass set RT", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "protect the pocket"}
- t=0.00 decision {"t": 0, "player_id": "00-0036407", "role": "O.WR1", "assignment": "run go route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0036630", "role": "O.WR2", "assignment": "run slant route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0041037", "role": "O.WR3", "assignment": "run flat route", "decision": "follow route landmarks"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "rush the passer", "decision": "win your gap and get to the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "mirror the receiver and stay over the top of the route"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "rob the intermediate middle", "decision": "read the quarterback and drive on the throw"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "play the deep middle", "decision": "stay behind every route until the ball is thrown"}
- t=0.00 decision {"t": 0, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040199", "role": "D.LDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037262", "role": "D.RDT", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "rush the passer", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "execute assigned responsibility"}
- t=0.00 snap {"t": 0, "play_call": "assigned", "concept": "assigned", "direction": "right", "front": "nickel_over", "coverage": "cover_1", "to": "00-0033537"}
- t=0.00 decision {"t": 0, "player_id": "00-0040784", "role": "O.RB", "assignment": "check protection", "decision": "hold in protection while reading the rush"}
- t=0.00 decision {"t": 0, "player_id": "00-0034973", "role": "D.WLB", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0036293", "role": "D.SS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0040868", "role": "D.FS", "assignment": "cover assigned zone", "decision": "maintain responsibility and observe the quarterback"}
- t=0.00 decision {"t": 0, "player_id": "00-0037074", "role": "D.MLB", "assignment": "cover RB man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.00 decision {"t": 0, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "hold assigned depth and reacquire from known alignment"}
- t=0.17 snap_receive {"t": 0.16666666666666666, "quarterback_id": "00-0033537", "time": 0.16666666666666666}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "contain the passer", "decision": "rush while preserving outside leverage"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0036901", "role": "D.LCB", "assignment": "cover WR1 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0034376", "role": "D.NB", "assignment": "cover WR3 man", "decision": "stay in phase from observed receiver movement"}
- t=0.17 decision {"t": 0.16666666666666666, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.28 decision {"t": 0.275, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.30 decision {"t": 0.3000000000000001, "player_id": "00-0041563", "role": "D.RCB", "assignment": "cover WR2 man", "decision": "stay in phase from observed receiver movement"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.38 decision {"t": 0.3833333333333337, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.40 contact {"t": 0.4000000000000004, "player_id": "00-0040663", "opponent_id": "00-0036479"}
- t=0.40 block_engage {"t": 0.4000000000000004, "blocker_id": "00-0040663", "defender_id": "00-0036479"}
- t=0.47 contact {"t": 0.4666666666666673, "player_id": "00-0035526", "opponent_id": "00-0037262"}
- t=0.47 block_engage {"t": 0.4666666666666673, "blocker_id": "00-0035526", "defender_id": "00-0037262"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.49 decision {"t": 0.49166666666666736, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.49 contact {"t": 0.49166666666666736, "player_id": "00-0037818", "opponent_id": "00-0040199"}
- t=0.49 block_engage {"t": 0.49166666666666736, "blocker_id": "00-0037818", "defender_id": "00-0040199"}
- t=0.52 decision {"t": 0.5166666666666673, "player_id": "00-0040663", "role": "O.TE", "assignment": "pass set TE", "decision": "anchor against REDGE and keep the pocket"}
- t=0.57 decision {"t": 0.5666666666666671, "player_id": "00-0035526", "role": "O.C", "assignment": "pass set C", "decision": "anchor against RDT and keep the pocket"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.60 decision {"t": 0.6000000000000003, "player_id": "00-0037818", "role": "O.LG", "assignment": "pass set LG", "decision": "anchor against LDT and keep the pocket"}
- t=0.67 route_break {"t": 0.6666666666666667, "player_id": "00-0036630", "role": "O.WR2", "route": "slant", "waypoint": 1}
- t=0.68 hit {"t": 0.675, "a": "00-0041030", "b": "00-0034275", "closing": 4.158850216262093, "impulse": 334.31479654216616}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.71 decision {"t": 0.7083333333333333, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.73 contact {"t": 0.7333333333333332, "player_id": "00-0041030", "opponent_id": "00-0034275"}
- t=0.73 block_engage {"t": 0.7333333333333332, "blocker_id": "00-0041030", "defender_id": "00-0034275"}
- t=0.79 route_break {"t": 0.7916666666666663, "player_id": "00-0041037", "role": "O.WR3", "route": "flat", "waypoint": 1}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "complete the drop", "decision": "get to the top of the drop before reading"}
- t=0.82 decision {"t": 0.8166666666666662, "player_id": "00-0033537", "role": "O.QB", "assignment": "drop from the gun", "decision": "set the feet and keep the eyes downfield"}
- t=0.87 decision {"t": 0.8749999999999993, "player_id": "00-0041030", "role": "O.LT", "assignment": "pass set LT", "decision": "anchor against LEDGE and keep the pocket"}
- t=0.90 hit {"t": 0.8999999999999992, "a": "00-0036407", "b": "00-0036901", "closing": 12.568576227176738, "impulse": 621.1340524426217}
- t=0.92 throw {"t": 0.9249999999999992, "quarterback_id": "00-0033537", "target_id": "00-0041037", "accuracy_rating": 76, "accuracy_sigma_yards": 0.6496091855935715, "separation_yards": 2.914818134526016, "lane_risk": 0, "pressure_yar
- t=0.92 decision {"t": 0.9249999999999992, "player_id": "00-0033537", "role": "O.QB", "assignment": "throw to the open read", "decision": "release to WR3 with 2.9 yd separation"}
- t=0.93 decision {"t": 0.9333333333333325, "player_id": "00-0033537", "role": "O.QB", "assignment": "follow the throw", "decision": "watch the ball and stay available"}
- t=0.93 hit {"t": 0.9333333333333325, "a": "00-0041049", "b": "00-0037262", "closing": 3.0237378214375377, "impulse": 238.1933147525316}
- t=1.04 decision {"t": 1.0416666666666654, "player_id": "00-0036407", "role": "O.WR1", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.17 protection_release {"t": 1.166666666666665, "player_id": "00-0040784", "role": "O.RB"}
- t=1.18 decision {"t": 1.1833333333333316, "player_id": "00-0036630", "role": "O.WR2", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.31 decision {"t": 1.3083333333333311, "player_id": "00-0041037", "role": "O.WR3", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.40 decision {"t": 1.3999999999999975, "player_id": "00-0040784", "role": "O.RB", "assignment": "adjust to observed pass", "decision": "pursue the estimated catch point from the live ball trajectory"}
- t=1.40 decision {"t": 1.3999999999999975, "player_id": "00-0034376", "role": "D.NB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.43 block_release {"t": 1.4333333333333307, "blocker_id": "00-0041030", "defender_id": "00-0034275", "by": "00-0034275"}
- t=1.43 shed {"t": 1.4333333333333307, "by": "00-0034275", "from": "00-0041030"}
- t=1.47 decision {"t": 1.466666666666664, "player_id": "00-0041563", "role": "D.RCB", "assignment": "break on the thrown ball", "decision": "attack the reachable ball from an observed trajectory"}
- t=1.57 interception {"t": 1.5749999999999968, "player_id": "00-0034376", "at": {"x": 31.021385346058526, "y": 37.16144175062525}, "time": 1.5749999999999968}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0034376", "role": "D.NB", "assignment": "return the interception", "decision": "secure the ball and find the nearest open grass"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0034376", "role": "D.NB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0037262", "role": "D.RDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0041563", "role": "D.RCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0033537", "role": "O.QB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0035234", "role": "O.RT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0036407", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0036630", "role": "O.WR2", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0040784", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0041030", "role": "O.LT", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0041037", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0041049", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0035526", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0037818", "role": "O.LG", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.57 decision {"t": 1.5749999999999968, "player_id": "00-0040663", "role": "O.TE", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=1.74 hit {"t": 1.741666666666663, "a": "00-0041037", "b": "00-0041563", "closing": 4.961791936907577, "impulse": 256.2698484170373}
- t=1.77 decision {"t": 1.7749999999999961, "player_id": "00-0034973", "role": "D.WLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.79 decision {"t": 1.7916666666666627, "player_id": "00-0036293", "role": "D.SS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.79 decision {"t": 1.7916666666666627, "player_id": "00-0037074", "role": "D.MLB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.79 decision {"t": 1.7916666666666627, "player_id": "00-0033537", "role": "O.QB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.81 decision {"t": 1.8083333333333294, "player_id": "00-0036901", "role": "D.LCB", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.82 decision {"t": 1.824999999999996, "player_id": "00-0040868", "role": "D.FS", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.82 decision {"t": 1.824999999999996, "player_id": "00-0036630", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=1.92 decision {"t": 1.9249999999999956, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=1.97 decision {"t": 1.9749999999999954, "player_id": "00-0035234", "role": "O.RT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.55 decision {"t": 2.5499999999999936, "player_id": "00-0036407", "role": "O.WR1", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=2.71 decision {"t": 2.7083333333333264, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=2.82 decision {"t": 2.8249999999999926, "player_id": "00-0041037", "role": "O.WR3", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.07 block_release {"t": 3.0749999999999917, "blocker_id": "00-0035526", "defender_id": "00-0037262", "by": "00-0035526"}
- t=3.07 shed {"t": 3.0749999999999917, "by": "00-0035526", "from": "00-0037262"}
- t=3.17 decision {"t": 3.1749999999999914, "player_id": "00-0035526", "role": "O.C", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=3.21 decision {"t": 3.2083333333333246, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=3.22 decision {"t": 3.224999999999991, "player_id": "00-0041049", "role": "O.RG", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.70 decision {"t": 3.6999999999999895, "player_id": "00-0037262", "role": "D.RDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=3.79 decision {"t": 3.791666666666656, "player_id": "00-0040784", "role": "O.RB", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=3.95 contact {"t": 3.9499999999999886, "player_id": "00-0035526", "opponent_id": "00-0037262"}
- t=3.95 block_engage {"t": 3.9499999999999886, "blocker_id": "00-0035526", "defender_id": "00-0037262"}
- t=3.97 decision {"t": 3.9749999999999885, "player_id": "00-0035526", "role": "O.C", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.07 decision {"t": 4.066666666666658, "player_id": "00-0036407", "role": "O.WR1", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=4.12 decision {"t": 4.124999999999995, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.14 decision {"t": 4.141666666666662, "player_id": "00-0036901", "role": "D.LCB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.50 contact {"t": 4.500000000000013, "player_id": "00-0035234", "opponent_id": "00-0036293"}
- t=4.50 block_engage {"t": 4.500000000000013, "blocker_id": "00-0035234", "defender_id": "00-0036293"}
- t=4.58 decision {"t": 4.575000000000017, "player_id": "00-0035234", "role": "O.RT", "assignment": "shed the block", "decision": "resolve local contact before pursuit"}
- t=4.61 decision {"t": 4.608333333333352, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=4.68 decision {"t": 4.675000000000022, "player_id": "00-0034973", "role": "D.WLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=4.88 block_release {"t": 4.875000000000032, "blocker_id": "00-0035526", "defender_id": "00-0037262", "by": "00-0035526"}
- t=4.88 shed {"t": 4.875000000000032, "by": "00-0035526", "from": "00-0037262"}
- t=4.98 decision {"t": 4.975000000000037, "player_id": "00-0035526", "role": "O.C", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.12 decision {"t": 5.116666666666711, "player_id": "00-0040199", "role": "D.LDT", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.15 decision {"t": 5.150000000000046, "player_id": "00-0037074", "role": "D.MLB", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=5.26 decision {"t": 5.258333333333384, "player_id": "00-0041030", "role": "O.LT", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.32 block_release {"t": 5.316666666666721, "blocker_id": "00-0040663", "defender_id": "00-0036479", "by": null}
- t=5.39 broken_tackle {"t": 5.391666666666724, "defender_id": "00-0036630", "carrier_id": "00-0034376", "carrier_spot": {"x": 53.837360084263736, "y": 35.49361979405142}, "closing_speed": 4.21}
- t=5.39 decision {"t": 5.391666666666724, "player_id": "00-0036630", "role": "O.WR2", "assignment": "recover the pursuit angle", "decision": "regain balance after the carrier escaped"}
- t=5.42 hit {"t": 5.416666666666726, "a": "00-0036630", "b": "00-0034376", "closing": 3.837527205662755, "impulse": 190.9691325916195}
- t=5.43 decision {"t": 5.425000000000059, "player_id": "00-0040663", "role": "O.TE", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.45 decision {"t": 5.450000000000061, "player_id": "00-0034275", "role": "D.LEDGE", "assignment": "escort the carrier", "decision": "screen the nearest pursuit player"}
- t=5.45 decision {"t": 5.450000000000061, "player_id": "00-0036630", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=5.70 decision {"t": 5.700000000000073, "player_id": "00-0041037", "role": "O.WR3", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.20 decision {"t": 6.200000000000098, "player_id": "00-0040868", "role": "D.FS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.29 hit {"t": 6.291666666666769, "a": "00-0040663", "b": "00-0040199", "closing": 2.9148034127781357, "impulse": 204.8892009851685}
- t=6.39 tackle {"t": 6.391666666666774, "by": "00-0036630", "on": "00-0034376", "closing": 0.023487979190170222, "energy": 0.01225617622185382}
- t=6.39 decision {"t": 6.391666666666774, "player_id": "00-0036630", "role": "O.WR2", "assignment": "finish the tackle", "decision": "wrap and drive through the carrier"}
- t=6.39 decision {"t": 6.391666666666774, "player_id": "00-0034376", "role": "D.NB", "assignment": "protect the football", "decision": "fight for forward progress"}
- t=6.39 tackle_attempt {"t": 6.391666666666774, "defender_id": "00-0036630", "carrier_id": "00-0034376", "carrier_spot": {"x": 61.44949225358672, "y": 33.856747963587814}, "closing_speed": 0.03, "chance": 0.419}
- t=6.39 decision {"t": 6.391666666666774, "player_id": "00-0034376", "role": "D.NB", "assignment": "advance the return", "decision": "protect the ball and attack open field ahead"}
- t=6.39 decision {"t": 6.391666666666774, "player_id": "00-0036630", "role": "O.WR2", "assignment": "pursue the returner", "decision": "close from the delayed observed carrier position"}
- t=6.61 decision {"t": 6.6083333333334515, "player_id": "00-0036293", "role": "D.SS", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.74 decision {"t": 6.7416666666667915, "player_id": "00-0036479", "role": "D.REDGE", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.74 decision {"t": 6.7416666666667915, "player_id": "00-0040663", "role": "O.TE", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.82 decision {"t": 6.816666666666795, "player_id": "00-0040199", "role": "D.LDT", "assignment": "locate teammate carrier", "decision": "find teammate possession before escorting"}
- t=6.84 decision {"t": 6.8416666666667965, "player_id": "00-0041049", "role": "O.RG", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.86 decision {"t": 6.858333333333464, "player_id": "00-0040784", "role": "O.RB", "assignment": "locate the carrier", "decision": "scan for a visible possession cue"}
- t=6.88 block_release {"t": 6.8750000000001315, "blocker_id": "00-0037818", "defender_id": "00-0040199", "by": null}
- t=6.88 block_release {"t": 6.8750000000001315, "blocker_id": "00-0035234", "defender_id": "00-0036293", "by": null}
- t=6.88 whistle {"t": 6.8750000000001315, "reason": "tackle", "ball_spot": {"x": 64.94347208053931, "y": 33.35703201852372}, "time": 6.8750000000001315}

### Player movement (positions in yards, from the rerun frames)

| Player | Team | Slot | Start (x,y) | At interception (x,y) | End (x,y) | Distance (yd) | Max speed (engine value) |
|---|---|---|---|---|---|---|---|
| 00-0033537 | O | QB | (36.2, 26.7) | (39.3, 26.7) | (61.3, 33.5) | 38.9 | 8.89 |
| 00-0040784 | O | RB | (36.6, 25.2) | (33.7, 25.6) | (57.5, 34.5) | 30.1 | 10.14 |
| 00-0041030 | O | LT | (31.3, 24.4) | (33.1, 25.1) | (40.6, 27.9) | 10.3 | 6.77 |
| 00-0037818 | O | LG | (31.3, 25.5) | (32.6, 25.7) | (37.7, 33.2) | 12.6 | 4.00 |
| 00-0035526 | O | C | (31.3, 26.7) | (33.1, 27.1) | (43.7, 30.8) | 17.2 | 7.10 |
| 00-0041049 | O | RG | (31.3, 27.8) | (31.8, 27.5) | (51.8, 33.7) | 23.9 | 7.62 |
| 00-0035234 | O | RT | (31.3, 28.9) | (31.5, 29.0) | (51.7, 34.6) | 27.6 | 7.57 |
| 00-0040663 | O | TE | (31.4, 30.3) | (32.8, 29.0) | (40.8, 34.3) | 18.5 | 7.48 |
| 00-0036407 | O | WR1 | (31.6, 9.7) | (27.0, 11.0) | (32.2, 25.7) | 21.3 | 8.98 |
| 00-0036630 | O | WR2 | (31.6, 43.7) | (24.8, 40.7) | (64.4, 33.3) | 50.1 | 10.47 |
| 00-0041037 | O | WR3 | (31.6, 33.3) | (29.7, 41.1) | (54.1, 35.0) | 35.4 | 9.95 |
| 00-0034275 | D | LEDGE | (30.3, 23.1) | (32.9, 24.3) | (39.1, 26.7) | 9.9 | 6.43 |
| 00-0040199 | D | LDT | (30.6, 25.5) | (32.9, 26.4) | (39.1, 33.2) | 14.8 | 3.73 |
| 00-0037262 | D | RDT | (30.6, 27.8) | (32.3, 26.9) | (46.8, 32.3) | 21.3 | 7.05 |
| 00-0036479 | D | REDGE | (30.3, 30.3) | (32.3, 28.5) | (45.4, 34.2) | 23.6 | 7.62 |
| 00-0034973 | D | WLB | (26.8, 23.5) | (24.9, 15.7) | (32.9, 30.2) | 29.7 | 8.15 |
| 00-0037074 | D | MLB | (26.6, 26.7) | (26.6, 25.2) | (44.2, 37.4) | 26.5 | 8.29 |
| 00-0036901 | D | LCB | (24.4, 9.7) | (25.0, 9.8) | (31.6, 31.0) | 27.6 | 9.01 |
| 00-0041563 | D | RCB | (24.4, 43.7) | (28.7, 42.9) | (28.7, 42.7) | 5.3 | 5.47 |
| 00-0034376 | D | NB | (25.6, 33.3) | (30.6, 38.4) | (65.1, 33.2) | 45.1 | 8.42 |
| 00-0036293 | D | SS | (22.6, 24.2) | (23.7, 31.0) | (52.4, 34.4) | 38.8 | 8.87 |
| 00-0040868 | D | FS | (17.8, 28.2) | (9.6, 26.6) | (43.0, 34.8) | 45.8 | 8.98 |

Ball: start (31.0, 26.7), end (64.9, 33.4).

