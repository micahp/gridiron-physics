// Mobile release evaluation phone probe (2026-12-12): the autonomous playbook viewer on phone viewports.
// Same layout checks as test/week7-mobile.browser.mjs, plus main-thread blocking at
// snap, page errors and screenshots per camera. Headless desktop Chromium with
// software GL: frame rate here is not phone frame rate.
import { chromium, devices } from '/root/legendarypicks/node_modules/playwright/index.mjs';
// Usage: node phone-probe.mjs BASE_URL OUT_DIR (serve the repo root, e.g. python3 -m http.server). Playwright from /root/legendarypicks.
import fs from 'node:fs';
const [base, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const CASES = [
  ['iphone13', devices['iPhone 13']],
  ['iphoneSE', devices['iPhone SE']],
  ['landscape', { viewport: { width: 750, height: 342 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
];
const PLAYS = [['inside_zone', '11'], ['four_verticals', '11']];
const browser = await chromium.launch({ headless: true });
const report = [];
for (const [name, device] of CASES) {
  const context = await browser.newContext({ ...device });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__long = [];
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push({ start: e.startTime, ms: e.duration }); }).observe({ type: 'longtask', buffered: true });
  });
  await page.goto(`${base}/autonomous.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(6000);
  const measure = () => page.evaluate(() => {
    const r = document.querySelector('#field').getBoundingClientRect();
    const vis = sel => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b ? { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), inView: b.top >= 0 && b.bottom <= innerHeight && b.height > 0 } : null; };
    return { scrollY: Math.round(scrollY), docH: document.documentElement.scrollHeight, winH: innerHeight, winW: innerWidth,
      canvas: { top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width) },
      snap: vis('#snap'), toggle: vis('#toggle'), scrub: vis('#scrub'), cams: vis('.cams'), playCall: vis('#play-call'),
      tapTargets: [...document.querySelectorAll('.cams button, #toggle, #snap')].map(b => { const x = b.getBoundingClientRect(); return [b.textContent.trim(), Math.round(x.width), Math.round(x.height)]; }) };
  });
  const row = { name, load: await measure(), plays: [] };
  for (const [concept, personnel] of PLAYS) {
    await page.selectOption('#play-call', concept);
    await page.selectOption('#personnel', personnel);
    await page.evaluate(() => { window.__long = []; });
    const t0 = Date.now();
    await page.locator('#snap').click();
    await page.waitForFunction(() => !document.querySelector('#toggle').disabled, null, { timeout: 60000 });
    const wait = Date.now() - t0;
    await page.waitForTimeout(2500);
    const long = await page.evaluate(() => window.__long.map(x => Math.round(x.ms)).sort((a, b) => b - a).slice(0, 3));
    const label = await page.locator('#stage-label').textContent();
    const result = await page.locator('#result-main').textContent();
    const after = await measure();
    const shots = [];
    for (const cam of ['broadcast', 'all22', 'follow']) {
      await page.locator(`[data-cam=${cam}]`).click();
      await page.waitForTimeout(1500);
      const f = `${out}/${name}-${concept}-${cam}.png`;
      await page.screenshot({ path: f });
      shots.push(f);
    }
    row.plays.push({ concept, snap_to_ready_ms: wait, longest_tasks_ms: long, label, result, after_scrollY: after.scrollY, canvasTop: after.canvas.top, shots });
  }
  row.errors = errors.slice(0, 5);
  report.push(row);
  await context.close();
}
await browser.close();
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
