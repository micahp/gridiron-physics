// Full-game opening. A fixed camera script over the live Saturday scene: no
// recording, clock or possession is touched, and every shot can be skipped.
// Units are renderer yards: x goal line to goal line, y up, z across the field.
const W = 160 / 3;
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Each shot moves the camera from `from` to `to` while looking from `look` to
// `lookTo`. `ball` shots are placed relative to the lineup at the ball.
export const SHOTS = [
  {id: 'crowd', dur: 3.4, fov: [48, 44], from: [26, 2.2, -3.2], to: [44, 3.6, -3.2], look: [40, 13, W + 30], lookTo: [60, 15, W + 30],
    caption: home => ['Hill Country Field', home[0] + ' · Saturday night']},
  {id: 'home', dur: 3.2, fov: [50, 46], from: [9, 2.6, 15], to: [6, 4.2, 33], look: [-12, 6, W / 2], lookTo: [-14, 10, W / 2],
    caption: home => [home[0] + ' ' + home[1], 'Home']},
  {id: 'away', dur: 3.2, fov: [50, 46], from: [91, 2.6, 38], to: [94, 4.2, 20], look: [112, 6, W / 2], lookTo: [114, 10, W / 2],
    caption: (home, away) => [away[0] + ' ' + away[1], 'Visitors']},
  {id: 'line', dur: 3.2, fov: [40, 36], ball: true, from: [-5, 1.3, 8], to: [5, 1.6, 8], look: [-1, 1, 0], lookTo: [1, 1, 0],
    caption: (home, away) => [home[2] + ' vs ' + away[2], 'Four quarters · overtime if tied']},
  {id: 'crane', dur: 3.6, fov: [55, 62], from: [50, 5, -7], to: [50, 34, -24], look: [50, 1, W / 2], lookTo: [50, 0, W / 2],
    caption: () => ['Gridiron Saturday', 'Kickoff']}
];
export const INTRO_SECONDS = SHOTS.reduce((s, shot) => s + shot.dur, 0);
const FADE = .3;

// Camera, caption and fade for time t. `ball` is the lineup's ball {x, y}
// in field coordinates (y across the field); `dir` is the offense direction.
export function introShot(t, home, away, ball = {x: 50, y: W / 2}, dir = 1) {
  if (!(t >= 0)) t = 0;
  if (t >= INTRO_SECONDS) return {done: true, index: SHOTS.length, fade: 1};
  let start = 0, index = 0;
  while (t >= start + SHOTS[index].dur) start += SHOTS[index++].dur;
  const shot = SHOTS[index], local = t - start, k = ease(local / shot.dur);
  const place = p => shot.ball ? [ball.x + p[0] * dir, p[1], ball.y + p[2]] : p;
  const fadeIn = index ? Math.max(0, 1 - local / FADE) : Math.max(0, 1 - local / (2 * FADE));
  const fadeOut = Math.max(0, 1 - (shot.dur - local) / FADE);
  const [title, sub] = shot.caption(home, away);
  return {
    done: false, index, id: shot.id,
    position: mix(place(shot.from), place(shot.to), k),
    look: mix(place(shot.look), place(shot.lookTo), k),
    fov: shot.fov[0] + (shot.fov[1] - shot.fov[0]) * k,
    fade: Math.max(fadeIn, fadeOut),
    title, sub,
    // Captions settle in after the cut and leave before the next one.
    caption: Math.min(1, Math.max(0, (local - .35) / .4), Math.max(0, (shot.dur - local - .2) / .4))
  };
}
