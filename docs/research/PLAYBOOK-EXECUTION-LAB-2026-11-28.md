# Main playbook execution lab — 2026-11-28

Research only; do not repin LP or production, fit probabilities, or claim NFL
play distribution accuracy. The previously accepted research pin remains
9044efc1; this candidate must pass the fixture and frozen-control regression
before adoption. See [autonomous baseline](../AUTONOMOUS-STAGE-ONE-SPEC-v1.md)
and [state/spatial contract](FOOTBALL-SPATIAL-FACTS-AND-REDUCER-2026-11-28.md).

## What changed

The fixture enumerates 15 authored concepts: slant-flat, flat-first, curls,
four verticals, RB screen, flood, smash, mesh, stick, dagger, shotgun RPO,
inside zone, Power O, jet sweep, and backward pitch. It uses the same World,
shared movement/contact, assigned player controllers and existing pass/run
result record. All inputs are pre-snap; no target, gain, historical play result,
or player ratings are chosen to make the fixture succeed.

* Screen: distinct RB backfield route and two specified OL release landmarks
  behind LOS; existing perception/ball flight and post-acquisition support.
  A clean screen witness must include the RB forward-pass catch behind LOS,
  an actual release and post-catch block contact. No guarantee of lead-block
  geometry or screen success; backward forward-pass interpretation fails closed.
* Power O: named line blocking responsibilities, backside guard physical
  three-waypoint pull and assigned edge engagement, aiming gap and normal
  handoff. Guard cannot start named contact before completing the pull.
  The current one-to-one engagement model is not a complete double-team/down-
  block technique model. A pull without a block is not a positive witness.
* Jet sweep: WR3 moves laterally in the SAME World before snap; the snap
  happens at a declared motion window, QB must physically reach the receiver,
  actual WR3 receives the handoff, perimeter then turn-upfield. Replay time
  starts before the snap and live result time begins at snap. Defense motion
  adjustments and detailed alignment legality are not implemented.
* Pitch: QB uses a delivered runner estimate, releases a backward airborne
  ball, intended acquisition requires a swept body contact and ball observation.
  Deflected/missed backward toss is a LIVE loose ball and an explicit failed
  adjudication; never a forward incompletion. Recovery and official attribution
  must be completed before full-game admission. Articulated hands and dedicated
  transfer recognition/error are still approximations.
* RPO: QB and RB mesh in one passing World. A delivered defender estimate
  controls give versus pull; unseen key uses a labeled conservative give
  control. On give actual possession transfers to the runner; on pull QB uses
  existing autonomous pass progression. Authored mesh timing and simple
  initial line tracks are NOT a complete zone-block/read-option model; same
  executor does not yet implement a general shared scrimmage kernel. The wire
  label is assigned/pass: do not use in LP until actual branch and actor are
  carried to the authoritative reducer and official statistics. Both branches
  require positive evidence. Full ineligible-man-downfield and motion/shift
  legality are open.
* Pass pressure: man/zone with four rushers, plus separate man-blitz and zone-
  blitz five-rusher variants. The extra safety/linebacker actually gets rush
  responsibility. Run defense uses initial man/zone/rush responsibilities
  and a local observation-driven transition to existing run fits. Contact on
  QB before exchange is a named blocker, not an invented handoff or tackle.
  These are authored coverage examples, not every NFL coverage or blitz.
* Synthetic packages: 11 (1 RB, 1 TE, 3 WR), 12 (1 RB, 2 TE, 2 WR),
  21 (2 backs including FB, 1 TE, 2 WR). In the existing contract WR3 is
  explicitly an **alignment slot** for the second TE/FB in alternate packages;
  the fixture uses distinct IDs, actual TE/FB archetype and different initial
  positions, emits personnel_position, and uses package-appropriate diagrams.
  This is not named NFL roster support. 10, 20, 22 and defensive base/dime
  packages still need real role/lineup/profile mappings, not flexing a WR into
  a fake FB. Unsupported concept/package combinations are reported.

## How to run and inspect

From a clean Gridiron checkout (Node 22; no dependencies installed):

```sh
node scripts/verify-playbook-lab.mjs /tmp/playbook-lab-smoke
node scripts/verify-playbook-lab.mjs /tmp/playbook-lab-rpo --play=rpo --extended
node scripts/verify-playbook-lab.mjs /tmp/playbook-lab-full --extended
```

Fixed manifest: `test/fixtures/playbook-lab-v1.json`. Default two seeds
(0, 5); extended 0–31 per supported cell; both physical field directions and
left/right calls, all four defensive shells. No seed replacement. Run
one bounded cell/batch at a time on the host; check memory and disk before
extended runs. Optional filters `--play=`, `--package=`, `--coverage=`;
every attempt included. Optional `--require-structural` and
`--require-witnesses` turn diagnostic blockers into nonzero exit; the
diagnostic CI does not convert missing evidence into success.

Outputs: immutable manifest and engine hash, all attempts JSONL, summary JSON,
per-cell Markdown report, fixed first replay, first additional successful
witness and first failure per cell when available. Full frames only for
retained replay (not all batch attempts). Actual native World.step callback
coverage and audit phase counts, assignment hashes, raw result, exact
geometry, event/reconciliation status, air yards/YAC, mechanism-specific
evidence. Replay records use arrays, event timeline, roster and stride.
Instrumentation is compared with the same uninstrumented call per cell.
Render through the existing autonomous viewer/adapter or inspect raw frames;
no new browser UI is claimed here.

## Acceptance and work order

1. Run CI smoke, retain every exception/blocker. Frozen baseline regression
   remains separate. Do not hide failed cells or broaden contact/tackle
   probabilities to produce positive results.
2. Use fixed extended cells and diagnose earliest missing phase: alignment,
   motion, snap/receive, protection/blocking, routes or mesh/defensive read,
   transfer/flight, acquisition, pursuit/tackle, rule terminal/attribution.
   On the same seed compare the actual evidence of coverage and extra rush,
   play-side geometry and package roles; report first broken mechanism.
3. Require all supported cells to have reconciled executions and at least
   one positive mechanism witness; RPO both actual branches, screen actual
   lead contact, guard pull then block, motion then WR3 handoff, pitch actual
   backward acquisition and separate loose-ball adjudication. A successful
   individual play does not prove a credible rate. Independent legality
   check and named-roster package mapping are additional gates.
4. Fix physics/control or rules at first failing mechanism, repeat identical
   calls, compare original controls and candidate. No play frequency tuning
   or full-game promotion until passing gates. Run Phase B0 and Gate A/B
   before Gate C on the exact named inputs.

## 2026-11-30 — Autonomous viewer integration

The old two-concept standalone UI has been replaced with the existing playbook call interface in `web/autonomous-playbook.js`. All 15 manifest concepts plus play action, the fixture's compatible 11/12/21 packages, both field directions, both concept sides, the four authored shells and schema-compatible physical front choices are exposed. Dime run and non-nickel play action are withheld; 10/20/22 package admission is not expanded. The viewer uses the real `simulateAutonomousPlay` routing and an optional post-execution inspection callback, never reruns a failed call or changes the result contract. The UI identifies unified vs split compatibility. Replay timing includes pre-snap jet motion. Ratings remain authored group controls and QB accuracy, not validated named rosters. The focused viewer suite exercises each concept and representative package/front variants, checks roster/frame/event parity and reports failures without forcing favorable outcomes. Browser visual acceptance, every cross-product cell, full-game admission and LP repin remain separate. 
