// Playable worker: paces the engine's own step() against wall time so the
// page's main thread only draws. No simulation of its own.
import { startPlayableSnap, recordingInput, REC_HZ } from './session.js';

let snap = null, rec = null, stick = null, sent = 0, start = 0, timer = null;
const BUDGET_MS = 12;

onmessage = ({ data }) => {
  if (data.type === 'stick') stick = data.stick;
  else if (data.type === 'snap') begin(data.setup, data.stick ?? null);
};

function begin(setup, held) {
  clearTimeout(timer);
  stick = held;
  rec = recordingInput(() => stick);
  try { snap = startPlayableSnap(setup, rec.input); }
  catch (error) { postMessage({ type: 'error', message: error.message }); return; }
  sent = 0;
  const p = snap.play;
  postMessage({ type: 'start', roster: p.roster, rosterInfo: snap.rosterInfo, hz: REC_HZ, setup, kernel: snap.kernel, call_id: snap.call.play_id,
    direction: snap.call.situation.offense_direction, line_of_scrimmage: p.frames[0][p.roster.length * 6] });
  start = performance.now();
  pump();
}

function pump() {
  const p = snap.play, target = (performance.now() - start) / 1000, t0 = performance.now();
  let live = p.live();
  while (live && p.time < target && performance.now() - t0 < BUDGET_MS) live = p.step();
  const result = live ? null : p.result();
  if (p.frames.length > sent) {
    postMessage({ type: 'frames', frames: p.frames.slice(sent), lag: target - p.time });
    sent = p.frames.length;
  }
  if (result) {
    const { terminal, failure, human_control, carrier_id, line_of_scrimmage, direction } = result;
    postMessage({ type: 'end', terminal, failure, human_control, carrier_id, line_of_scrimmage, direction,
      events: result.events.filter((e) => ['handoff', 'human_control', 'tackle', 'broken_tackle', 'fumble', 'fumble_recovery', 'touchdown', 'whistle'].includes(e.type)),
      input_log: rec.log });
    return;
  }
  timer = setTimeout(pump, 8);
}
