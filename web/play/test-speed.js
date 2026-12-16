// Test-only speed setting for play.html. ?testSpeed=N (from 1 to 16) runs
// live plays and both clocks N times faster so browser tests finish sooner.
// Without the parameter, or with any other value, the game runs in real time.
// The kick meter, the pause screen and input timing stay on wall time.
export function testSpeed(search) {
  const raw = new URLSearchParams(search).get('testSpeed');
  if (raw === null) return 1;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 && n <= 16 ? n : 1;
}
