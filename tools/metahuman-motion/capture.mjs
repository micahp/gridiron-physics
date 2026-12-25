import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';

const [chrome, destination, ...args] = process.argv.slice(2);
const raw = args.includes('--raw');
const requested = args.filter(arg => arg !== '--raw');
if (!chrome || !destination) throw new Error('Usage: node tools/metahuman-motion/capture.mjs <Chromium executable> <output folder> [clip ids]');
const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const mime = { html: 'text/html', js: 'text/javascript', json: 'application/json', glb: 'model/gltf-binary' };
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  try {
    const file = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) throw new Error('Missing file');
    response.setHeader('Content-Type', mime[file.split('.').at(-1)] ?? 'application/octet-stream');
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const profile = await mkdtemp(join(tmpdir(), 'mh-animation-'));
const browser = spawn(chrome, [
  '--headless=new', '--no-first-run', '--disable-background-networking', '--enable-unsafe-swiftshader',
  '--remote-debugging-port=0', '--user-data-dir=' + profile,
  'http://127.0.0.1:' + server.address().port + '/web/experiment/animation-inspector.html?capture' + (raw ? '&raw' : '')
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
let socket;
const next = async (predicate, ms = 60000) => {
  const limit = Date.now() + ms;
  while (Date.now() < limit) {
    const result = await predicate();
    if (result) return result;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Browser did not become ready');
};

try {
  let endpoint;
  browser.stderr.setEncoding('utf8');
  browser.stderr.on('data', output => { endpoint ||= output.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1]; });
  await once(browser, 'spawn');
  const origin = new URL(await next(() => endpoint));
  const targets = await fetch('http://' + origin.host + '/json/list').then(response => response.json());
  const page = targets.find(target => target.type === 'page');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await once(socket, 'open');
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      pending.get(message.id)?.(message);
      pending.delete(message.id);
    }
  });
  async function evaluate(expression) {
    const id = ++sequence;
    const message = await new Promise(resolve => {
      pending.set(id, resolve);
      socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    });
    if (message.error || message.result.exceptionDetails) throw new Error(JSON.stringify(message));
    return message.result.result.value;
  }
  await next(async () => {
    const failure = await evaluate('window.motionError');
    if (failure) throw new Error(failure);
    return evaluate('Boolean(window.motionCapture)');
  });
  await mkdir(destination, { recursive: true });
  const defaults = [
    ['neutral-idle', 1], ['athletic-idle', 1], ['walk', 1], ['jog', 1], ['sprint', 1],
    ['accelerate', 1], ['decelerate', 1], ['backpedal', 1], ['shuffle-left', 1], ['shuffle-right', 1],
    ['cut-left-45', 1], ['cut-right-45', 1], ['cut-left-90', 1], ['cut-right-90', 1], ['reverse', 1],
    ['jump', 1], ['land', 1], ['crouch', 1], ['turn-in-place', 1],
    ['sprint', .25], ['cut-left-90', .25], ['cut-right-90', .25], ['jump', .25], ['land', .25], ['transition', 1]
  ];
  const playlist = requested.length ? requested.map(id => [id, .25]) : defaults;
  const fps = 24;
  const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps),
    '-f', 'image2pipe', '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-crf', '21',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(destination, 'metahuman-motion-review.mp4')],
  { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  const done = once(encoder, 'exit');
  encoder.stdin.on('error', error => console.error(error.message));
  try {
    for (const [id, speed] of playlist) {
      const transition = id === 'transition';
      if (transition) await evaluate('motionCapture.prepareTransition()');
      else await evaluate('motionCapture.choose(' + JSON.stringify(id) + ')');
      const duration = transition ? .85 : await evaluate('motionCapture.duration()');
      const samples = Math.ceil(duration * fps / speed);
      for (let i = 0; i <= samples; i++) {
        const t = Math.min(duration, i / fps * speed);
        const caption = speed === 1 ? '• 1×' : '• ¼× slow motion';
        const encoded = await evaluate(transition ? 'motionCapture.transition(' + t + ')' :
          'motionCapture.frame(' + t + ',' + JSON.stringify(caption) + ')');
        const frame = Buffer.from(encoded, 'base64');
        if (i === Math.floor(samples / 2)) await writeFile(join(destination, id + '-' + speed + '.jpg'), frame);
        if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain');
      }
      console.log('Rendered ' + id + ' at ' + speed + '×');
    }
  } finally {
    encoder.stdin.end();
    const [status] = await done;
    if (status !== 0) throw new Error('FFmpeg exited ' + status);
  }
} finally {
  socket?.close();
  browser.kill();
  server.close();
  server.closeAllConnections();
}
