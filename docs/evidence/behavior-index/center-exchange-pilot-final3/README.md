# Center exchange behavioral comparison pilot

This is a fixed-corpus differential replay of the December center-exchange change, commit `618bf4743c4563626b553faf21954522c3247a85`. It records what the same configurations do on the two pinned revisions. It never searches for or replaces test seeds.

## Revisions and corpus

- Before: `ed9b6728bb9cbd643c00f016989a84a1f65e7dd9`
- After: `e4aacf92717bcf2e1ff29c975c019633a1db767b`
- Runtime: Node `v26.7.0`, Linux x64
- Autonomous: seeds 5 and 18 × two run gaps, 8 executions across revisions
- Saturday Playable: seeds 29 and 49, 4 executions across revisions
- Film Room: direct-snap play `4018729951469`, 2 executions; negative control

The Autonomous corpus preserves complete built calls. Each execution records the 22-player tick state, events, decisions, event and trajectory hashes, and every observed output from the existing `engine/rng.js` generator. Detailed records are compressed; `behavioral-index.json` and `mode-index.json` contain queryable summaries. `corpus-configs.json` deduplicates complete scenario inputs by hash.

## Observed behavior

Seed 5 exercised the open-field transition before the change and did not exercise it afterward. Seed 18 exercised it on both revisions. Within this two-seed historical corpus, eligibility was 2/2 before and 1/2 after. That is a condition-frequency observation for these selected witnesses, not a population estimate. The unchanged `autonomous-runner-state` test passes on both revisions with its respective seed.

The first observed Autonomous tick differs at index 0: the QB's initial x position changes from 39.45636 m to 40.14216 m, and the snap event gains the center-exchange fields. Later motion, contacts, event counts and random draws diverge downstream. The index preserves the first tick, first event difference, first RNG-stream difference, and full traces separately.

The Saturday Playable traces changed for both fixed seeds. The Film Room direct-snap control had identical event and trajectory fingerprints on both revisions. `test/saturday-athletes.mjs` and `test/film-room-acceptance.mjs` passed on both revisions.

## Existing regression-suite replay

The repository's existing `test:recovered` batch was run on both pinned revisions without changing its tests. It completed successfully before the center-exchange change. After the change, it stopped at `test/goal-line-momentum-execution.mjs`: the existing condition `fumble/unified/direction=1/depth=-2/speed=1`, basis `possession_gained_in_end_zone`, had no live witness in its configured search. The complete unmodified failure output is in `failures/goal-line-after.log`; the corresponding pre-change search output is in `failures/goal-line-before.log`.

The remaining tests after that short-circuit were run individually on the after revision and passed: run-contact regression, local possession recognition, autonomous play action, autonomous run-possession transition, cognition clock, runner state, autonomous order, assignments, Power O viewer regression and role/special-rating regression. The run-contact regression passed on both revisions. This records suite behavior; it does not classify a missing witness as a migrated seed or replace it.

The complete existing `npm test` command then passed on both pinned revisions (exit code 0). Raw output is preserved in `full-suite-before.log` and `full-suite-after.log`, with exit statuses beside them. This exercises the repository's full configured physics, strict validation, prototype and Autonomous test commands; the test command is still not a per-test behavioral trace.

Several existing suite summaries also changed while their tests passed. For example, catch-recognition's 80-play sample changed from 30 catches / 50 incompletions to 46 / 34; run-contact and run-transition event totals also changed. The test output is evidence of changed aggregate behavior, not a population estimate. The per-execution behavioral traces in this pilot are limited to the explicit Autonomous and Saturday/Film Room corpora above.

## Reproduction and limits

`portable-pilot.tar.gz` contains the two minimal source snapshots, corpus definition, runner, and RNG observer. It runs without Git, network access, or a development server:

```bash
tar -xzf portable-pilot.tar.gz -C /tmp/gridiron-pilot
/tmp/gridiron-pilot/run.sh /path/to/new-output
```

An offline packaged replay on this same machine reproduced both compressed trace files byte for byte. Cross-machine parity has **not** been verified; a second machine with the pinned runtime is not available in this execution context.

The generated [`test-inventory.json`](test-inventory.json) and [`test-inventory.md`](test-inventory.md) classify 152 test code files: 62 likely seed dependent, 15 requiring review and 75 with no seed reference; 91 appear in package test command text, while 61 are helpers or otherwise unlisted. [`static-impact.json`](static-impact.json) records static dependency candidates for the historical change. These are static candidate counts, not behavioral coverage. This pilot does not yet give every test a behavioral adapter or cover all mechanisms. The RNG observer records calls to the shared `engine/rng.js`; randomness outside that function is not covered. No engine files, existing test seeds, or assertions were changed.
