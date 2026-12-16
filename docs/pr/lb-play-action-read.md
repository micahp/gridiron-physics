# Linebackers read the guards and backfield on play-action

**Not ready to merge.** This was taken out of PR #38 (reverted there in
a36b0a5a) because a review found the five problems below. They are written
down here so they get fixed on this branch before anything lands.

Before: linebackers in a zone job dropped at the snap and never reacted to a
play-action fake. On PA Cross, the fake gained less than the same call with
no fake.

After: on play-action the line fires out to show run, and zone linebackers
read the guard in front of them, then the backfield, then the ball. On the
small sample that was run (6 seeds), the fake gained more than the no-fake
call on both PA plays. The bigger review sample below does not back that up.

## What the change does

- `engine/autonomous/passing.js:1952-1967` `paFireOut`: on play-action,
  linemen with a block job fire out toward the defender in front, aiming no
  more than 0.6 yd past the line.
- `engine/autonomous/passing.js:2302` `linebackerKeys`, called from the zone
  branch at line 2461: a guard firing out reads run unless the back is seen
  setting back. With the guard hidden behind bodies, the back meshing with
  the quarterback toward the line reads run. A guard or back setting back,
  or the quarterback dropping away from the back, reads pass. After a run
  read, the first pass cue he sees (including the throw) sends him back to
  his pass job after his recognition delay. All from his own delayed,
  occludable observations.
- `test/play-action-linebacker-read.mjs` (added to `test:mode:playable`).

## Review findings (must fix)

Measured against the commit before this change: play.html, 40 seeds, all 12
defenses, every play, plus the autonomous page's plays.

### 1. It changes every zone pass play, not just play-action
`passing.js:2461` (the call), `passing.js:2329` (pass cues), `passing.js:2339`
(read-step hold).

Every zone linebacker takes the read step on every pass. A pass-setting
guard backs up too slowly to trip the guard-set cue, so about half of the
linebackers on drop-backs hold until the timer (`KEY_WINDOW_S` plus his
delay, about 1 s) runs out. At 1 s they are about 1 yd shallower than
before, and their drops stop and start.

- 8,160 drop-backs: completions 60.2% to 57.8%, interceptions 1.7% to 2.2%.
- The 59% to 66% completion jump reported earlier came from 108 snaps and
  does not hold up.
- autonomous.html: 15% to 38% of results changed on every pass play.

Fix: don't hold a linebacker on a timer when he can't see a key, and measure
drop-backs with the read on and off.

### 2. It does nothing under the unified executor, and still changes unified runs
`passing.js:2351`.

Under unified, the coverage throw cue (`p.ai.throwCueAt`) is set by the snap
at about 0.25 s, so every run read is cancelled on the same tick and
linebackers never bite on unified play-action. Unified inside-zone runs
still changed: 12 of 32 results, average 3.5 down to 1.9 yd. "Runs
unchanged" is only true under split.

Fix: use the real throw, not the coverage cue, as the ball check.

### 3. Linemen get more than a yard downfield on play-action, unflagged
`passing.js:1952-1967`.

The 0.6 yd cap only limits where an unengaged lineman aims. Once engaged he
keeps driving past it. At the throw, 60 of 96 play-action passes had a
lineman more than 1 yd past the line (22 before; median 1.25 yd). Nothing
records it as an illegal man downfield.

Fix: stop the drive at the cap, and record linemen beyond one yard at the
throw the way RPO plays already do at `passing.js:1060`.

### 4. Linebackers still bite on plays with no fake
`passing.js:2318`.

The middle linebacker reads a guard stepping up to block as a run: 12 times
on play.html's no-fake comparison plays, and 16 times on four verticals on
the autonomous page. The test never counts this, because it only checks
four drop-back plays and never the no-fake comparison
(`test/play-action-linebacker-read.mjs:58-61`).

Fix: count fills on the no-fake control and on all pass plays, and tighten
what counts as a fired guard.

### 5. On the bigger sample the fake doesn't reliably beat no fake
- PA Flat: 8.93 to 8.25 yd with the fake, against 9.01 with no fake.
- PA Cross: 8.88 to 9.71 yd with the fake, against 9.11 with no fake.

Both gaps are within noise, so neither play shows yet that the fake works.

Fix: after 1 to 4 are fixed, rerun the big sample and judge fake against no
fake on several stats together (yards, completions, sacks, interceptions),
without tuning to a target.

### The test leaves out what broke
It doesn't check linebacker depth on drop-backs, bites on the no-fake
control, or unified play. Add all three.

### Smaller points
- The read step turns the linebacker toward the guard's true position, not
  where he last saw him (`passing.js:2342`).
- The recognition-delay formula (`passing.js:2311`) is copied from the
  coverage read instead of shared.

## Checked and fine
- Nothing carries over between plays; players are rebuilt each snap.
- Left/right handling is right.
- Split-executor runs are identical: all 5,280 play.html runs matched.
- Nothing crashes when there's no back.
- No constant is set to hit a yardage.
- The autonomous and playable test suites pass.
- `test/autonomous-play-action.mjs` fails before and after this change
  (the split executor no longer rejects play-action); that is from earlier
  work, not this change.

## Follow-up candidate (not yet accepted)

The draft now continues the assigned zone drop while keys are missing or ambiguous, requires corroborated observed backfield motion rather than a lone stepping guard, and uses the existing possession recognizer's observed forward-flight evidence (not the coverage wake-up) for recovery. The unified coverage cue also requires forward-flight evidence, so a backward snap cannot trigger it. Raw delivered samples and the existing rated memory delay are reused; no additional hold timer or live guard-position read is added. The line's run-show drive now ends when its forward stopping distance reaches the authored cap and returns to the normal pass set; actual contact can still move a player. Play-action release facts are recorded for throws and throwaways, not yet adjudicated by the rules consumer. Native split and unified witness checks were added to the existing autonomous suite. The draft branch is temporarily included in the existing mode workflow to permit testing without merging into PR #38.

No full runtime execution or result acceptance is claimed for this follow-up. The original review results above remain the baseline; retain all failures and compare ordinary drop-backs, true runs, matched fake/no-fake calls and the existing witnesses before any merge. A positive fake outcome is not a gate. An actual legal forward pass with a lineman beyond the limit needs separate rules adjudication, not a position clamp. This branch predates current dev recovery; integration against the current unified engine remains separate.
