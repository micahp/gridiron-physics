import { resolveGameplayProfile } from './gameplay-config.js';
// JSON stdin/stdout wrapper around the existing autonomous contract.
import { simulateAutonomousPlay } from './simulator.js';

let text = '';
for await (const chunk of process.stdin) text += chunk;
try {
  const gameplayProfile=process.env.GRIDIRON_GAMEPLAY_PROFILE??null;
  if(gameplayProfile!==null)resolveGameplayProfile(gameplayProfile);
  const result = simulateAutonomousPlay(JSON.parse(text),{gameplayProfile});
  process.stdout.write(JSON.stringify(result, (_key, value) => ArrayBuffer.isView(value) ? Array.from(value) : value));
} catch (error) {
  process.stderr.write(`${error.name}: ${error.message}\n`);
  process.exitCode = 1;
}
