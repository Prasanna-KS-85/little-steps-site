// Dev-only check of the "Meet the companion" clips, through headless Google Chrome and the DevTools
// protocol. No npm packages.
//
//   node tools/serve.mjs &
//   WIDTHS=1440 node --experimental-websocket tools/companion-check.mjs http://127.0.0.1:8766/ docs/screens
//
// One Chrome per width (set SHOTS=0 to skip the screenshot). For the width it:
//  1. loads the page and records every request (URL, status, bytes) before any scrolling, console problems,
//     horizontal scroll and the card layout (columns, rows, frame size, gaps);
//  2. scrolls to the section and records the requests again, and which clips are playing;
//  3. Tabs from the top with real key events, presses Enter on each Pause button (the clip must pause and
//     the name must change to "Play ..."), then Space (it must play again), and records the focus ring;
//  4. clicks each Pause button with the mouse path (element.click) and checks pause and play;
//  5. reloads with prefers-reduced-motion: reduce and scrolls to the section (no clip may be requested);
//  6. reloads with JavaScript off and scrolls to the section (posters visible, no clip requested).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [, , url = 'http://127.0.0.1:8766/', outDir = 'docs/screens'] = process.argv;
const width = Number(process.env.WIDTHS || 1440);
const shots = process.env.SHOTS !== '0';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = mkdtempSync(path.join(tmpdir(), 'ls-companion-'));
const port = 9600 + (width % 100);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--disable-background-networking', '--disable-component-update',
  '--disable-sync', '--disable-extensions', '--hide-scrollbars', '--mute-audio', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
const listeners = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else if (msg.method) listeners.forEach((l) => l(msg));
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
const key = async (k, code, vk, text) => {
  await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
};

// DevTools sees every non-media request; its hosts back up the resource-timing list below.
const hosts = new Set();
const problems = [];
const byId = new Map();
const onMsg = (m) => {
  const p = m.params;
  if (m.method === 'Network.requestWillBeSent') {
    byId.set(p.requestId, p.request.url);
    hosts.add(new URL(p.request.url).origin);
  }
  if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') problems.push('console.error: ' + (p.args[0]?.value ?? ''));
  if (m.method === 'Log.entryAdded' && p.entry.level === 'error') problems.push('log: ' + p.entry.text + ' ' + (p.entry.url ?? ''));
  if (m.method === 'Network.loadingFailed') problems.push('failed: ' + p.errorText + ' ' + (byId.get(p.requestId) ?? ''));
};
listeners.push(onMsg);
// Chrome's DevTools network log does not list <video> range requests, so the list comes from the page's own
// resource timing (every fetch the page made, media included; the cache is disabled). Sizes are body bytes.
const snapshot = async (origin) => {
  const entries = await evalJs(`[...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].map((e) => ({ n: e.name, b: e.encodedBodySize }))`);
  const list = entries.map((e) => ({ path: e.n.startsWith(origin) ? e.n.slice(origin.length) : e.n, bytes: e.b }));
  const sum = (f) => list.filter(f).reduce((a, r) => a + r.bytes, 0);
  const kb = (n) => Math.round((n / 1024) * 10) / 10;
  return {
    count: list.length,
    foreign: list.filter((r) => !r.path.startsWith('/')).map((r) => r.path),
    totalKB: kb(sum(() => true)),
    htmlCssJsFontKB: kb(sum((r) => /(^\/$|\.css|\.js|\.woff2)/.test(r.path))),
    imageKB: kb(sum((r) => /\.(webp|png|jpg)$/.test(r.path))),
    videoKB: kb(sum((r) => /\.mp4$/.test(r.path))),
    companionImages: list.filter((r) => /companion-.*poster/.test(r.path)).map((r) => r.path.replace('/assets/img/', '')),
    companionVideos: list.filter((r) => /companion-.*\.mp4$/.test(r.path)).map((r) => `${r.path.replace('/assets/video/', '')} (${kb(r.bytes)} KB)`),
    otherVideos: list.filter((r) => /\/(hero|film)-.*\.mp4$/.test(r.path)).map((r) => `${r.path.replace('/assets/video/', '')} (${kb(r.bytes)} KB)`),
    all: list.map((r) => r.path).sort(),
  };
};

const rect = `(e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left * 10) / 10, t: Math.round((b.top + scrollY) * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 }; }`;
const layout = `(() => { const r = ${rect};
  const lis = [...document.querySelectorAll('.loops > li')]; const fr = lis.map((li) => r(li.querySelector('.loop-frame')));
  const cells = lis.map(r); const cols = [...new Set(cells.map((c) => c.l))].length; const rows = [...new Set(cells.map((c) => c.t))].length;
  const gapX = cols > 1 ? Math.round((cells[1].l - (cells[0].l + cells[0].w)) * 10) / 10 : null;
  const gapY = rows > 1 ? Math.round((cells[cols].t - (cells[0].t + cells[0].h)) * 10) / 10 : null;
  return { cards: lis.length, cols, rows, frame: fr[0].w + ' x ' + fr[0].h, gapX, gapY,
    titles: lis.map((li) => li.querySelector('strong').textContent), captions: lis.map((li) => li.querySelector('figcaption span').textContent) }; })()`;
const clips = `(() => [...document.querySelectorAll('.loops video')].map((v, i) => ({ i, src: v.currentSrc.split('/').pop() || '(none)', paused: v.paused, t: Math.round(v.currentTime * 10) / 10,
  poster: v.getAttribute('poster').split('/').pop(), preload: v.getAttribute('preload'), controls: v.hasAttribute('controls'),
  button: (() => { const b = v.parentElement.querySelector('button'); return { text: b.textContent, name: b.getAttribute('aria-label'), shown: getComputedStyle(b).display !== 'none' }; })() })))()`;
// The page has scroll-behavior: smooth, which a script-driven scroll would only start; jump instead.
const jump = (expr, offset = 0) => `(() => { const b = (${expr}).getBoundingClientRect(); window.scrollTo({ top: b.top + scrollY - ${offset}, behavior: 'instant' }); })()`;
const scrollToSection = jump(`document.getElementById('companion')`, -40);

const report = { width };
try {
  await send('Page.enable');
  await send('Network.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
  const origin = new URL(url).origin;

  // 1. Load.
  await send('Page.navigate', { url });
  await sleep(3000);
  report.onLoad = await snapshot(origin);
  report.horizontalScroll = await evalJs('document.documentElement.scrollWidth > document.documentElement.clientWidth');
  report.layout = await evalJs(layout);
  report.problemsOnLoad = [...problems];

  // 2. Scroll to the section.
  await evalJs(scrollToSection);
  await sleep(2500);
  report.afterScroll = await snapshot(origin);
  report.scrollProbe = await evalJs(`({ y: Math.round(scrollY), top: Math.round(document.getElementById('companion').getBoundingClientRect().top), vis: document.visibilityState, focus: document.hasFocus() })`);
  report.clipsAfterScroll = await evalJs(clips);
  if (shots) {
    const s = await evalJs(`(${rect})(document.getElementById('companion'))`);
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: s.t, width, height: s.h, scale: 1 } });
    const file = `companion-${width}.png`;
    writeFileSync(path.join(outDir, file), Buffer.from(r.data, 'base64'));
    report.shot = file;
  }

  // 3. Keyboard: Tab from the top, Enter then Space on each Pause button.
  await evalJs("window.scrollTo({ top: 0, behavior: 'instant' }); document.activeElement && document.activeElement.blur()");
  await sleep(500);
  report.keyboard = [];
  for (let i = 0; i < 80 && report.keyboard.length < (report.layout.cards || 0); i++) {
    await key('Tab', 'Tab', 9);
    const f = await evalJs(`(() => { const e = document.activeElement; if (!e || !e.closest('.loops')) return null; const s = getComputedStyle(e);
      return { name: e.getAttribute('aria-label'), focusVisible: e.matches(':focus-visible'), outline: s.outlineWidth + ' ' + s.outlineStyle + ' ' + s.outlineColor, offset: s.outlineOffset }; })()`);
    if (!f) continue;
    await sleep(900); // the clip scrolls into view and starts
    const state = () => evalJs(`(() => { const e = document.activeElement; const v = e.parentElement.querySelector('video'); return { paused: v.paused, text: e.textContent, name: e.getAttribute('aria-label') }; })()`);
    const before = await state();
    await key('Enter', 'Enter', 13, '\r');
    await sleep(300);
    const afterEnter = await state();
    await key(' ', 'Space', 32, ' ');
    await sleep(500);
    const afterSpace = await state();
    report.keyboard.push({ ...f, before, afterEnter, afterSpace,
      ok: !before.paused && afterEnter.paused && afterEnter.name.startsWith('Play ') && !afterSpace.paused && afterSpace.name.startsWith('Pause ') });
  }

  // 4. Mouse path: element.click on each button after bringing its clip into view.
  report.click = [];
  for (let i = 0; i < report.layout.cards; i++) {
    await evalJs(jump(`document.querySelectorAll('.loops video')[${i}]`, 280));
    await sleep(900);
    const read = () => evalJs(`(() => { const v = document.querySelectorAll('.loops video')[${i}]; const b = v.parentElement.querySelector('button'); return { paused: v.paused, name: b.getAttribute('aria-label') }; })()`);
    const a = await read();
    await evalJs(`document.querySelectorAll('.loops button')[${i}].click()`);
    await sleep(300);
    const b = await read();
    await evalJs(`document.querySelectorAll('.loops button')[${i}].click()`);
    await sleep(500);
    const c = await read();
    report.click.push({ playing: !a.paused, thenPaused: b.paused, thenPlaying: !c.paused, names: [a.name, b.name, c.name], ok: !a.paused && b.paused && !c.paused });
  }
  report.pauseNames = report.click.map((c) => c.names[0]);
  report.namesDistinct = new Set(report.pauseNames).size === report.pauseNames.length;
  report.problemsAll = [...problems];
  report.hostsContacted = [...hosts];

  // 5. Reduced motion.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url });
  await sleep(2500);
  await evalJs(scrollToSection);
  await sleep(2500);
  report.reduced = { ...(await snapshot(origin)), clips: await evalJs(clips) };
  delete report.reduced.all;
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  // 6. JavaScript off.
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await send('Page.navigate', { url });
  await sleep(2500);
  await evalJs(scrollToSection);
  await sleep(2500);
  report.noJs = { ...(await snapshot(origin)), clips: await evalJs(clips),
    postersShown: await evalJs(`[...document.querySelectorAll('.loops video')].map((v) => { const b = v.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !!v.getAttribute('poster'); })`) };
  delete report.noJs.all;
} finally {
  ws.close();
  chrome.kill('SIGTERM');
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
}
console.log(JSON.stringify(report));
