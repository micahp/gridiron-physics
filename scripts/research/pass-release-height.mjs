// Why passes hit the line: matched counterfactual on the unified engine.
// Each arm is a temporary copy of the engine with one changed line. The
// checked-out engine is never changed. Same calls and same seeds in every arm.
// The arm values are test values. They are not proposals.
// Usage: node scripts/research/pass-release-height.mjs
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname;
const ARMS = {
  current: null,
  'release at 2.0 m': ['engine/autonomous/passing.js', 'releasePoint??{ x: W.ball.x, y: W.ball.y, z: 1.45 }', 'releasePoint??{ x: W.ball.x, y: W.ball.y, z: 2.0 }'],
  'bodies 25 cm lower': ['engine/autonomous/contact-attempts.js', 'player.info?.height ?? 1.85) + .11', 'player.info?.height ?? 1.85) - .25 + .11'],
};
const CONCEPTS = { mesh: 'tight end', four_verticals: 'tight end', stick: 'tight end', slant_flat: 'wide', curls: 'wide' };
for (const [arm, change] of Object.entries(ARMS)) {
  const dir = mkdtempSync(join(tmpdir(), 'release-height-'));
  try {
    for (const part of ['engine', 'web', 'data', 'package.json']) cpSync(join(ROOT, part), join(dir, part), { recursive: true });
    if (change) {
      const [file, from, to] = change, text = readFileSync(join(dir, file), 'utf8');
      if (text.split(from).length !== 2) throw Error(`${arm}: the engine line moved`);
      writeFileSync(join(dir, file), text.replace(from, to));
    }
    const { buildViewerCall } = await import(join(dir, 'web/autonomous-playbook.js'));
    const { simulateAutonomousPlay } = await import(join(dir, 'engine/autonomous/simulator.js'));
    const groups = {};
    for (const [concept, group] of Object.entries(CONCEPTS)) for (const shell of ['man', 'zone']) for (const side of ['left', 'right'])
      for (const direction of [1, -1]) for (let seed = 1; seed <= 6; seed++) {
        const g = groups[group] ??= { throws: 0, hit_at_line: 0, by_offense: 0, by_defense: 0, caught: 0, intercepted: 0, failed: 0, targets: {} };
        const record = simulateAutonomousPlay(buildViewerCall({ concept, shell, side, direction, seed: String(seed), front: 'nickel_over' }));
        if (record.status !== 'complete') { g.failed++; continue; }
        const thrown = record.events.find((e) => e.type === 'throw');
        if (!thrown) continue;
        g.throws++; g.targets[thrown.target_id] = (g.targets[thrown.target_id] ?? 0) + 1;
        const tip = record.events.find((e) => e.type === 'pass_body_tip');
        if (tip && tip.t - thrown.t < .35) { g.hit_at_line++; g[tip.player_id.startsWith('O.') ? 'by_offense' : 'by_defense']++; }
        g.caught += record.events.some((e) => e.type === 'catch');
        g.intercepted += record.events.some((e) => e.type === 'interception');
      }
    console.log(JSON.stringify({ arm, groups }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
