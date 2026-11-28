# Unified scrimmage: shared rushing-policy migration

Parent: `4dc96f799ec5457b2713325b4772431991397e67`. The earlier 1,536-pair
server panel is frozen at `09afcbfc`. This is a research candidate, not an
engine repin or an NFL calibration result.

## First controlled change: RB post-exchange decisions

Extract the existing runner lane scoring, observed gap centres, commitment
and cutback guards, and open-field behavior from the split run executor.
Both executors call the same module. The unified executor uses it only for
a physically held initial designed handoff or RPO give. Keep pass catches,
interceptions, fumbles, snap, exchange, physics, officiating, and LP state
unchanged. No coefficients changed; the RPO's existing default aiming gap
remains play-side A. Existing role memory, callback cadence and World are
injected, not recreated.

## Gates (not yet executed at this candidate)

- New focused test: actual live dispatch in both executors; authored first
  read, delayed role-memory gap centres, six finite scored gaps, post-handoff
  ordering, both RPO choices, no shared runner reads on pass-only paths.
- Existing paired 192-call initial and disjoint holdout panels: all attempts
  complete/reconcile, no contradictory exchange or throw, all 22 callbacks
  once per tick, deterministic replay; frozen split control hashes unchanged.
- Persistent server smoke and full autonomous regression suite. Do not tune
  to these panels. If structural or frozen-control parity fails, stop and
  correct the extraction before migrating more mechanisms.
- Repeat the fixed 1,536-pair panel after the remaining defensive migration;
  preserve pre-migration unified results as a distinct comparison arm.
  Evaluate run gains, stops, turnovers, role decisions, and eligible NFL
  reference distributions, not just mean yards or test completion.

## Outstanding

Defensive recognition, gap-fit and force/alley/top-down pursuit migration;
blocking policy parity; isolated QB awareness/accuracy reversal; additional
personnel and concept breadth; officiating and possession scope; LP reducer
and full-game integration. Do not interpret the RB extraction as closure of
any of these. No between-play adaptation or new difficulty policy.
