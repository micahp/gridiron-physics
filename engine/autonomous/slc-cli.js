// JSON stdin/stdout wrapper around the existing autonomous contract.
import { simulateAutonomousPlay } from './simulator.js';
import { registryForExperiment } from './qb-decision-attributes.js';

let text = '';
for await (const chunk of process.stdin) text += chunk;
try {
  const result = simulateAutonomousPlay(JSON.parse(text),{qbRegistry:registryForExperiment(process.env.GRIDIRON_QB_ATTRIBUTES)});
  process.stdout.write(JSON.stringify(result, (_key, value) => ArrayBuffer.isView(value) ? Array.from(value) : value));
} catch (error) {
  process.stderr.write(`${error.name}: ${error.message}\n`);
  process.exitCode = 1;
}
