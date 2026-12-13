# Component progress → full-game regression

**Turning point:** 2026-12-01 · **Recorded retrospectively:** 2026-12-11 · **Status:** historical reasoning record, not new authorization.

[All turning points](README.md) · [Previous: NFL replication → coherent football game](2026-11-29-nfl-replica-to-football-game.md) · [Next: QB optimization → all-22 priorities](2026-12-11-01-qb-optimization-to-system-priority.md)

**Before:** New passing, contact and exact-placement capabilities looked promising in scoped checks.

**After:** A legal reconciled game can still be unacceptable; actual game behavior governs admission.

## What changed our understanding

Archived exact engine reported TEN–JAX score tails of 365–83, 355–85 and 338–53; rejected main reported LV 97–CLE 6, seed 300025. These are rejection witnesses, not proof of which mechanism caused them.

## Decision and consequence

Restore ordinary 2e8b5a5c on main at 729c6f92, preserve rejected configurations, and isolate score-producing plays with immutable LP inputs before promotion. No clipping, rerolling or repin.

## Reusable lesson

Local improvements must not silently outrank end-to-end failure. Roll back when necessary and preserve evidence for a later controlled diagnosis.

## Evidence limits

Original LV trace remains on the run host according to the isolation report. Root cause and full-game qualification are unresolved. No elapsed effort is inferred from dates or commit counts.

## Sources and related work

- [Scoring quarantine](../FOOTBALL-FULL-GAME-SCORING-REGRESSION-2026-12-01.md)
- [Current agent directive](../../../AGENTS.md)
