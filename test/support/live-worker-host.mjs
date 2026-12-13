// Runs the real play.html worker (web/play/live.js) in a Node worker thread.
// The browser globals it uses are mapped onto worker_threads; nothing else is
// changed. workerData.mutate optionally loads the Gate A mutation hooks first.
import { parentPort, workerData } from 'node:worker_threads';
import { register } from 'node:module';
if (workerData?.mutate) register(new URL('./executor-mutation-hooks.mjs', import.meta.url), { data: { mutate: workerData.mutate } });
globalThis.self = globalThis;
// Optional test clock: the worker paces engine stepping by performance.now().
if (workerData?.timeScale > 1) {
  const now = performance.now.bind(performance), t0 = now(), k = workerData.timeScale;
  globalThis.performance.now = () => t0 + (now() - t0) * k;
}
globalThis.onmessage = null;
globalThis.postMessage = message => parentPort.postMessage(message);
await import('../../web/play/live.js');
parentPort.on('message', data => globalThis.onmessage({ data }));
parentPort.postMessage({ type: 'host-ready' });
