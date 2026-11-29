// Dev-only check of the Vercel Web Analytics snippet, through headless Google Chrome and the DevTools
// protocol. No npm packages.
//
//   node --experimental-websocket tools/analytics-check.mjs <page url> [vercel share url]
//
// Preview deployments sit behind Vercel's sign-in. Pass the share URL as the second argument: it is opened
// once to receive Vercel's own access cookie, which is listed as the baseline and left out of the diff.
// Never commit a share URL.
//
// Three runs, each in a fresh profile:
//   plain      headless Chrome as it is. The analytics script ignores headless browsers on purpose
//              (navigator.webdriver, "Headless" in the user agent), so no beacon is expected.
//   disguised  the same, with navigator.webdriver false and a user agent without "Headless", so the
//              script behaves as in a normal browser. This is the run that shows the beacon.
//   nojs       JavaScript switched off: the page text must still be there.
// For each: every request (status, content type), Set-Cookie headers, cookies, document.cookie,
// localStorage and sessionStorage keys before and after load, console problems, hero and film state.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [, , pageUrl, shareUrl] = process.argv;
if (!pageUrl) throw new Error('usage: analytics-check.mjs <page url> [share url]');
const origin = new URL(pageUrl).origin;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run(mode) {
  const profile = mkdtempSync(path.join(tmpdir(), 'ls-analytics-'));
  const port = 9700 + Math.floor(Math.random() * 90);
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  try {
    let wsUrl;
    for (let i = 0; i < 50 && !wsUrl; i++) {
      try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {}
      if (!wsUrl) await sleep(200);
    }
    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let id = 0; const pending = new Map(); const listeners = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
      else if (m.method) listeners.forEach((l) => l(m));
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
    const evalJs = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value;
    await send('Page.enable'); await send('Network.enable'); await send('Runtime.enable'); await send('Log.enable');

    // Baseline: open the share URL once so Vercel sets its own access cookie, then list what is there.
    if (shareUrl) { await send('Page.navigate', { url: shareUrl }); await sleep(4000); }
    const baseline = (await send('Network.getAllCookies')).cookies.map((c) => `${c.name} (${c.domain}, httpOnly=${c.httpOnly})`);
    const storageNow = `(() => ({ cookie: document.cookie, local: Object.keys(localStorage), session: Object.keys(sessionStorage) }))()`;
    const before = await evalJs(storageNow);

    if (mode === 'disguised') {
      const ua = (await evalJs('navigator.userAgent')).replace('HeadlessChrome', 'Chrome');
      await send('Network.setUserAgentOverride', { userAgent: ua });
      await send('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(navigator,'webdriver',{get:()=>false})" });
    }
    if (mode === 'nojs') await send('Emulation.setScriptExecutionDisabled', { value: true });

    const reqs = new Map(); const setCookies = []; const problems = [];
    listeners.push((m) => {
      const p = m.params;
      if (m.method === 'Network.requestWillBeSent') reqs.set(p.requestId, { method: p.request.method, url: p.request.url, type: p.type, body: p.request.postData });
      if (m.method === 'Network.responseReceived' && reqs.has(p.requestId)) Object.assign(reqs.get(p.requestId), { status: p.response.status, ct: p.response.headers['content-type'] || p.response.headers['Content-Type'] });
      if (m.method === 'Network.responseReceivedExtraInfo') { const h = p.headers; const sc = h['set-cookie'] || h['Set-Cookie']; if (sc) setCookies.push(sc.split('\n')[0].split('=')[0]); }
      if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) problems.push(`console.${p.type}: ` + (p.args[0]?.value ?? ''));
      if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) problems.push('log: ' + p.entry.text + ' ' + (p.entry.url ?? ''));
    });
    await send('Page.navigate', { url: pageUrl });
    await sleep(3000);
    if (mode !== 'nojs') { await evalJs('window.scrollTo(0, document.body.scrollHeight)'); await sleep(2500); }

    const after = await evalJs(storageNow).catch(() => null) ?? (mode === 'nojs' ? { cookie: '(js off)', local: '(js off)', session: '(js off)' } : null);
    const cookies = (await send('Network.getAllCookies')).cookies.map((c) => `${c.name} (${c.domain}, httpOnly=${c.httpOnly})`);
    const page = await evalJs(`(() => ({ h1: document.querySelector('h1')?.textContent.trim(), faq: document.querySelectorAll('.faq dt').length,
      download: !!document.querySelector('a[href*="releases"]'), videos: document.querySelectorAll('video').length,
      va: typeof window.va, vaq: window.vaq ? window.vaq.length : null, scripts: [...document.scripts].map((s) => s.src || '(inline)') }))()`);
    return { mode, baseline, before, after, cookies, newCookies: cookies.filter((c) => !baseline.includes(c)), setCookies, page, problems,
      requests: [...reqs.values()].map((r) => `${r.method} ${r.url.replace(origin, '')}  ${r.status ?? '-'}  ${r.ct ?? ''}${r.method === 'POST' ? '  body=' + r.body : ''}`) };
  } finally { chrome.kill(); await sleep(300); rmSync(profile, { recursive: true, force: true }); }
}

for (const mode of ['plain', 'disguised', 'nojs']) console.log(JSON.stringify(await run(mode), null, 2));
