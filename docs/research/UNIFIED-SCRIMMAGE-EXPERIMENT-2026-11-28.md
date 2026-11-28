# Unified scrimmage experiment v0 — 2026-11-28

Objective: test whether a single live 22-player kernel can execute designed
inside-zone handoffs, slant-flat dropbacks and RPO give/pass decisions. Preserve
the split baseline at 2eb603552341868af78b2ce839d63b0c365fe8d1. No LP repin,
promotion, between-play learning, new playbook breadth or calibration.

## Implementation

`simulateUnifiedScrimmage(input)` validates the unchanged original play
contract and executes the existing passing kernel generalized to accept run
assignments. It does not call the rushing executor. The latter still owns the
default rushing control; the default passing path is also preserved. The
candidate uses a shared World, native 22-player callback scheduler, snap
reception, mesh/exchange, route/coverage logic, contact arbitration, carrier
pursuit and terminal processing. Under-center alignment is taken from the
existing inside-zone geometry. Zone tracks and named blocks use the same
controller before/after the exchange; RPO can transition from track blocking to
pass protection after a pull. Designed gives use the authored aiming gap;
RPO uses the playside A-gap as its initial aiming landmark. This is an authored
policy choice, not an inferred NFL distribution. No actual outcome is supplied.
Return and loose-ball handling use existing code; unresolved cases fail closed.

This is an incremental candidate, not a claim that the legacy split source
has been removed. Mesh duration and authored alignment differ by snap type;
the existing RPO key read and unseen-key give control remain. We have not
demonstrated identical run and RPO blocking geometry, genuine read-option
recognition by defenders, or a general defender phase machine. Existing
perception, body contact, tackle/ball control and officiating proxies remain.
Only 11 personnel, nickel, exact placement and shared-snapshot calls supported.
Combination blocks and screen release are rejected on this path.

## Preregistered test and stopping rule

Run `node scripts/compare-unified-scrimmage.mjs audit-output/unified-scrimmage --strict`.
Fixed 192 paired pre-snap calls: three concepts × four shells × two field
directions × two play sides × four fixed seeds (0,5,19,1042). Compare the same
call bytes, not a normalized RPO substituted for the run control. Keep every
attempt, failure, phase time, result, replay hash, and fixed-seed event trace.
Repeat candidate first seed in every cell. This is a diagnostic panel, not an
independent holdout and not a statistical rate estimate.

Acceptance requires one World, all 22 callbacks per tick, no input mutation,
reproducibility, valid ordering, reconciliation and all attempts complete;
at least one observed intended mechanism in each cell, and both RPO branches
globally. A legal failed gain or incompletion is not a mechanism failure.
Report positive yards and completion distributions separately; do not tune
probabilities to pass. Any structural failure stops promotion. If the
candidate cannot match baseline structural reliability, diagnose earliest
failure before adding new concepts. Before adoption, run frozen regression
parity, independent held-out seeds, named-player and LP reducer integration,
rating perturbations, and matched NFL distribution evaluation. Current
research scope deliberately does not adjudicate comprehensive penalties,
under-center articulated exchanges or all missed-snap recoveries.

## Initial fixed-panel result and independent control verification

First candidate a0f4ce0360f2690aaf607a9597fc5ae87a05e940: [CI 46195778196](https://github.com/micahp/gridiron-physics/actions/runs/46195778196) ran all 192 pairs. Candidate and default control each completed and reconciled 192/192. No mechanism cells missing, 48 gives and 16 pass-branch releases for RPO. Inside-zone mean gain 15.675 control vs 12.011 candidate, slant-flat 4.825 both, RPO 4.446 vs 3.052. These are diagnostic outcomes, not estimates of NFL fidelity; pass release includes throwaway and does not imply completion. Initial panel compared current default entrypoint, not a separately checked-out frozen executable. This follow-up runs the actual parent in a clean detached worktree, compares exact result/event hashes against the current default, and fails on any drift. It also preregisters a disjoint four-seed holdout panel (7,23,67,311) with no candidate tuning between panels. No new engine behavior changes in this follow-up.

## Default research dispatch decision

Unified is the default through `simulateAutonomousPlay` and persistent NDJSON `lab_play` for the tested 11-personnel nickel, shared-snapshot, exact-placement, retro inside-zone/slant-flat/RPO diagrams. Admission uses the pre-snap assignments and coverage, never an outcome. Outside that scope, existing research calls remain executable but explicitly report `scrimmage_kernel: split-compatibility` plus a reason; no failed unified execution is retried. The ordinary `play` operation still rejects research calls, and existing game pins are unchanged. `simulateSplitScrimmage` / `lab_play_split` are explicit controls. Broad Playbook Lab and personnel suites retain their original split control via explicit imports.

Server test (clean Node 22 checkout):

```sh
node scripts/verify-unified-server.mjs audit-output/unified-server-smoke 2
/usr/bin/time -v node scripts/verify-unified-server.mjs audit-output/unified-server-1536 32
````

The latter exercises 1,536 matched calls, 3,072 measured server executions, plus boundary/replay warmups. Fixed disjoint seeds 10000–10031; retain all failures and first-seed event traces. Track structural reconciliation, mechanism coverage, both branches, yards, completions, turnovers, p50/p95/p99 engine latency, and Linux process peak RSS. No render, no DB or historical outcomes. This is not a full-game or realism acceptance gate; do not tune to these seeds or compare means alone.


## Persistent server and rating comparisons

At `09afcbfce38d4e905db7c47bd16ba302d2836fba`, Node 22 completed 1,536 matched play pairs with zero structural failures. Unified inside-zone gained 9.39 yards on average with 512/512 positive gains; slant-flat had 127 catches on 512 throws; RPO gave on 384/512 plays. Server peak RSS was 186,012 KiB and elapsed time was 128.16 seconds. These are synthetic play results, not NFL calibration or full-game evidence.

A separate 512-pair sensitivity experiment changed ratings for one position group at a time, keeping calls and seeds matched. Stronger offensive line and running back ratings raised mean run gains (5.81 to 17.59 yards and 2.01 to 11.08 yards). Stronger quarterback ratings yielded 0 catches on 128 throws versus 48 for weaker ratings; this requires investigation. Quarterback awareness and accuracy changed together, so the cause is not isolated. Stronger defensive ratings reduced catches from 34 to zero. Each group contains 128 pairs.

Manifests, summaries and all compact paired attempts are in `data/research/unified-scrimmage-server-09afcbfc/`. Representative server traces and full logs remain on the fast host under `/root/runs/week-12/unified-football-state-09afcbfc/`. The rating comparison can be reproduced using `node scripts/verify-unified-rating-perturb.mjs <new-output-directory>`.


## Runner policy migration: persistent server

At `cedea53e6226901ad37b83f64b8a375c46e11c15`, the Node 22 persistent server completed 1,536 matched pairs with no structural failures or missing cells. Unified inside-zone averaged 9.65 yards, with 489 positive plays, 23 losses and 11 turnovers in 512 attempts. The previous unified panel at `09afcbfc` averaged 9.39 yards with 512 positive plays and six turnovers. Slant-flat had 127 catches on 512 throws; RPO gave 384 times in 512 plays. The run took 131.86 seconds and peak server RSS was 204,480 KiB. These are synthetic play results and do not establish full-game validity or NFL calibration.

The manifest, summary and all paired attempts are in `data/research/unified-scrimmage-server-cedea53/`. Representative traces remain on the fast host in `audit-output/post-rb-migration-server` under the experiment checkout.


## Preliminary role-state audit

A research-only instrumented persistent server audited 192 paired calls on base `fde5b2608cf6af64fb64e263daf906322ba15839`. All 22 player callbacks were observed in each unified call, with no callback coverage errors or structural failures. All 192 unified and 192 split replay hashes matched the uninstrumented `cedea53` baseline. The autonomous regression suite passed; the separate split-executor playbook lab completed 864 structurally clean plays but lacked 165 mechanism witnesses.

The hooks do not expose all state transitions, triggers or observation ages; privileged-information checks and individual rating isolation remain unevaluated. Callback coverage is not proof of correct decisions. Unsupported situations are recorded explicitly. The tool and compact results are under `scripts/liquid-state-*.mjs` and `data/research/liquid-state-lab-192/`; decision-hook records are compressed. This preliminary lab does not constitute the requested complete state-machine or NFL realism audit.
