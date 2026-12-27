#!/usr/bin/env node
/* FrameHarbour live browser E2E (zero npm dependencies).
 *
 * Drives real headless Chrome/Edge via the Chrome DevTools Protocol against the
 * deployed static site. It covers admin view, status tabs, multi-event switching,
 * contextual Photo help, client view, copy-client-link, and one temporary upload
 * -> auto-inspect -> edit -> delete round trip. The temporary asset is prefixed
 * E2E- and is removed through DIPS in a finally block even if an assertion fails.
 *
 * Usage:
 *   node scripts/e2e-live.mjs --base https://... --config js/config.js
 *   CHROME_PATH=/usr/bin/google-chrome node scripts/e2e-live.mjs ...
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';

const args = parseArgs(process.argv.slice(2));
const base = normalizeBase(args.base || process.env.SITE_URL || 'https://frameharbour20261120.z7.web.core.windows.net/');
const configPath = path.resolve(args.config || process.env.E2E_CONFIG || 'js/config.js');
const fixturePath = path.resolve(args.fixture || 'tests/fixtures/test.jpg');
const axePath = path.resolve('tests/vendor/axe.min.js');
const screenshotDir = args['screenshot-dir'] ? path.resolve(args['screenshot-dir']) : null;
const origin = new URL(base).origin;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (typeof WebSocket === 'undefined') {
  console.error('This script needs Node 22+ (global WebSocket).');
  process.exit(2);
}

// ------------------------------------------------------------------ helpers
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (!item.startsWith('--')) continue;
    const key = item.slice(2);
    const eq = key.indexOf('=');
    if (eq !== -1) out[key.slice(0, eq)] = key.slice(eq + 1);
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
    else out[key] = true;
  }
  return out;
}

function normalizeBase(value) {
  let url = String(value || '').trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  if (!url.endsWith('/')) url += '/';
  return url;
}

function loadConfig(file) {
  const text = fs.readFileSync(file, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(text, sandbox, { filename: file });
  const cfg = sandbox.window.FRAMEHARBOUR_CONFIG;
  if (!cfg || !cfg.endpoints) throw new Error('Could not read FRAMEHARBOUR_CONFIG from ' + file);
  return cfg;
}

function addQuery(url, key, value) {
  const sep = url.includes('?') ? '&' : '?';
  return url + sep + encodeURIComponent(key) + '=' + encodeURIComponent(value);
}

function findBrowser() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) return process.env.PUPPETEER_EXECUTABLE_PATH;
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/opt/google/chrome/chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
  ];
  for (const candidate of candidates) if (fs.existsSync(candidate)) return candidate;
  return null;
}

async function freePort() {
  return await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

function assert(condition, message) {
  if (!condition) throw new Error('ASSERT: ' + message);
}

let passCount = 0;
function pass(label, detail) {
  passCount += 1;
  console.log('PASS ' + label + (detail ? ' — ' + detail : ''));
}

// ------------------------------------------------------------------ CDP client
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.exceptions = [];
    this.failedRequests = [];
    this.logErrors = [];
    ws.addEventListener('message', (event) => {
      let message;
      try { message = JSON.parse(event.data); } catch (error) { return; }
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject, timer } = this.pending.get(message.id);
        clearTimeout(timer);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message || JSON.stringify(message.error)));
        else resolve(message.result || {});
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') {
        const details = message.params.exceptionDetails || {};
        const text = details.exception && (details.exception.description || details.exception.value) || details.text || 'runtime exception';
        this.exceptions.push(String(text));
      } else if (message.method === 'Network.responseReceived') {
        const response = message.params.response || {};
        if (Number(response.status) >= 400) this.failedRequests.push(response.status + ' ' + String(response.url || '').split('?')[0]);
      } else if (message.method === 'Log.entryAdded') {
        const entry = message.params.entry || {};
        if (entry.level === 'error') this.logErrors.push(String(entry.text || '') + ' ' + String(entry.url || '').split('?')[0]);
      } else if (message.method === 'Page.javascriptDialogOpening') {
        this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      }
    });
  }

  send(method, params = {}, timeoutMs = 45000) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('CDP timeout: ' + method));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression, timeoutMs = 45000) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true
    }, timeoutMs);
    if (result.exceptionDetails) {
      const details = result.exceptionDetails;
      throw new Error('Browser evaluate failed: ' + (details.exception && (details.exception.description || details.exception.value) || details.text));
    }
    return result.result ? result.result.value : undefined;
  }

  async waitFor(expression, label, timeoutMs = 30000, intervalMs = 250) {
    const deadline = Date.now() + timeoutMs;
    let lastError = null;
    while (Date.now() < deadline) {
      try {
        if (await this.evaluate(expression)) return true;
      } catch (error) { lastError = error; }
      await sleep(intervalMs);
    }
    let snapshot = '';
    try {
      snapshot = JSON.stringify(await this.evaluate(`({
        url: location.href,
        title: document.title,
        eventTitle: (document.querySelector('#eventTitle') || {}).textContent || '',
        counts: (document.querySelector('#eventCounts') || {}).textContent || '',
        status: (document.querySelector('#galleryStatus') || {}).textContent || '',
        uploadStatus: (document.querySelector('#uploadStatus') || {}).textContent || '',
        faqStatus: (document.querySelector('#assetFaqStatus') || {}).textContent || '',
        detailStatus: (document.querySelector('#detailStatus') || {}).textContent || '',
        cards: document.querySelectorAll('.asset-card').length,
        dialogOpen: !!document.querySelector('#detailModal:not([hidden])')
      })`));
    } catch (error) { snapshot = '(snapshot failed: ' + error.message + ')'; }
    throw new Error('Timed out waiting for ' + label + ' after ' + timeoutMs + 'ms' + (lastError ? ' (' + lastError.message + ')' : '') + ' state=' + snapshot);
  }
}

async function connectBrowser() {
  const chrome = args.chrome || process.env.CHROME_PATH || findBrowser();
  if (!chrome) throw new Error('No Chrome/Edge found; set CHROME_PATH.');
  const port = await freePort();
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'frameharbour-e2e-'));
  const browserLog = path.join(userDir, 'browser.log');
  const fd = fs.openSync(browserLog, 'w');
  const browser = spawn(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--metrics-recording-only',
    '--mute-audio',
    '--remote-allow-origins=*',
    '--window-size=1440,1100',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + userDir,
    'about:blank'
  ], { stdio: ['ignore', fd, fd], windowsHide: true });

  let version = null;
  for (let i = 0; i < 80; i += 1) {
    if (browser.exitCode !== null) break;
    try {
      const response = await fetch('http://127.0.0.1:' + port + '/json/version');
      if (response.ok) { version = await response.json(); break; }
    } catch (error) { /* retry */ }
    await sleep(250);
  }
  if (!version) {
    let log = '';
    try { log = fs.readFileSync(browserLog, 'utf8').slice(-1200); } catch (error) { /* noop */ }
    try { browser.kill('SIGKILL'); } catch (error) { /* noop */ }
    throw new Error('Browser did not expose CDP on port ' + port + ' (' + chrome + '). ' + log);
  }

  let pages = [];
  for (let i = 0; i < 20; i += 1) {
    try {
      pages = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
      if (pages.some((p) => p.type === 'page')) break;
    } catch (error) { /* retry */ }
    await sleep(250);
  }
  const page = pages.find((p) => p.type === 'page');
  if (!page) {
    try { browser.kill('SIGKILL'); } catch (error) { /* noop */ }
    throw new Error('No browser page target found');
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('CDP websocket open timeout')), 15000);
    ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener('error', () => { clearTimeout(timer); reject(new Error('CDP websocket error')); }, { once: true });
  });
  const cdp = new Cdp(ws);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Network.enable');
  await cdp.send('Log.enable');
  await cdp.send('DOM.enable');
  await cdp.send('Browser.grantPermissions', {
    permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
    origin
  }).catch(() => {});

  return {
    cdp,
    browser,
    userDir,
    browserLog,
    chrome,
    async close() {
      try { ws.close(); } catch (error) { /* noop */ }
      try { browser.kill('SIGKILL'); } catch (error) { /* noop */ }
      await sleep(350);
      try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }); } catch (error) { /* noop */ }
    }
  };
}

// ------------------------------------------------------------------ API helpers
async function apiList(cfg, eventId) {
  const response = await fetch(addQuery(cfg.endpoints.list, 'eventID', eventId), {
    headers: { Accept: 'application/json', 'X-Event-ID': eventId },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('RAI HTTP ' + response.status);
  return await response.json();
}

async function apiGet(cfg, eventId, id) {
  const response = await fetch(cfg.endpoints.get.replace('{id}', encodeURIComponent(id)), {
    headers: { Accept: 'application/json', 'X-Event-ID': eventId },
    signal: AbortSignal.timeout(30000)
  });
  return { status: response.status, json: response.ok ? await response.json() : null };
}

function activityBase(cfg) {
  const raw = String(cfg.activityUrl || cfg.inspectUrl || '');
  return raw.replace(/\/inspect\/?(\?.*)?$/i, '/activity').replace(/\/+$/, '');
}

async function apiActivity(cfg, eventId, assetId) {
  const url = addQuery(addQuery(activityBase(cfg), 'assetID', assetId), 'eventID', eventId);
  const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch (error) { /* leave null */ }
  return { status: response.status, json, raw: text };
}

function reportBase(cfg) {
  const raw = String(cfg.reportUrl || cfg.inspectUrl || '');
  return raw.replace(/\/inspect\/?(\?.*)?$/i, '/report').replace(/\/+$/, '');
}

async function apiReport(cfg, eventId, assetId, lang = 'ga') {
  let url = addQuery(reportBase(cfg), 'assetID', assetId);
  url = addQuery(url, 'eventID', eventId);
  url = addQuery(url, 'lang', lang);
  const response = await fetch(url, { headers: { Accept: 'application/pdf' }, signal: AbortSignal.timeout(120000) });
  const buf = Buffer.from(await response.arrayBuffer());
  return {
    status: response.status,
    contentType: response.headers.get('content-type') || '',
    disposition: response.headers.get('content-disposition') || '',
    buf
  };
}

function pdfReadable(buf) {
  const raw = buf.toString('latin1');
  let i = 0;
  let readable = '';
  while ((i = raw.indexOf('stream', i)) >= 0) {
    const start = raw.indexOf('\n', i);
    const end = raw.indexOf('endstream', start);
    if (start < 0 || end < 0) break;
    let chunk = buf.subarray(start + 1, end);
    if (chunk[chunk.length - 1] === 10) chunk = chunk.subarray(0, chunk.length - 1);
    if (chunk[chunk.length - 1] === 13) chunk = chunk.subarray(0, chunk.length - 1);
    try {
      const inflated = zlib.inflateSync(chunk).toString('latin1');
      readable += inflated.replace(/<([0-9A-Fa-f]{2,})>/g, (m, hex) => {
        try { return Buffer.from(hex, 'hex').toString('latin1'); } catch (error) { return ''; }
      });
    } catch (error) { /* not a Flate stream (e.g. JPEG data) */ }
    i = end + 9;
  }
  return readable;
}

async function cleanupE2E(cfg, eventId, fixtureName) {
  const removed = [];
  const failed = [];
  let assets = [];
  try { assets = await apiList(cfg, eventId); } catch (error) { return { removed, failed: [error.message], assets: [] }; }
  const temps = assets.filter((a) => /^E2E-\d+\.jpg$/.test(String(a.fileName || '')));
  for (const asset of temps) {
    try {
      const response = await fetch(cfg.endpoints.delete.replace('{id}', encodeURIComponent(asset.id)), {
        method: 'DELETE',
        headers: { Accept: 'application/json', 'X-Event-ID': eventId },
        signal: AbortSignal.timeout(30000)
      });
      if (response.ok || response.status === 404) removed.push(asset.fileName);
      else failed.push(asset.fileName + ' HTTP ' + response.status);
    } catch (error) { failed.push(asset.fileName + ': ' + error.message); }
  }
  return { removed, failed, assets };
}

// ------------------------------------------------------------------ test flow
const cfg = loadConfig(configPath);
const events = Array.isArray(cfg.events) && cfg.events.length ? cfg.events : [cfg.event];
const primary = events[0];
const secondary = events[1] || null;
assert(primary && primary.id, 'config has a primary event');
assert(primary.id === 'evt-cw2-demo', 'primary event is evt-cw2-demo');
assert(secondary && secondary.id === 'evt-cw2-conference', 'second event evt-cw2-conference is configured');
assert(cfg.contactEmail === '2455943464@qq.com', 'contactEmail is configured');
assert(fs.existsSync(fixturePath), 'E2E fixture exists at ' + fixturePath);

let browserHandle = null;
let failureScreenshot = null;
let mainError = null;

async function navigate(url) {
  await browserHandle.cdp.send('Page.navigate', { url });
  await browserHandle.cdp.waitFor(
    `document.readyState === 'complete' && !!document.querySelector('#eventCounts') && !!document.querySelector('#eventSelect')`,
    'page load ' + url,
    35000
  );
}

async function screenshot(name) {
  if (!screenshotDir) return;
  try {
    fs.mkdirSync(screenshotDir, { recursive: true });
    const shot = await browserHandle.cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    failureScreenshot = path.join(screenshotDir, name);
    fs.writeFileSync(failureScreenshot, Buffer.from(shot.data, 'base64'));
  } catch (error) { /* screenshot is best effort */ }
}

async function run() {
  // Always clear stale E2E temporary assets from previous failed runs.
  const stale = await cleanupE2E(cfg, primary.id, fixturePath);
  if (stale.removed.length) console.log('Cleaned stale E2E assets: ' + stale.removed.join(', '));
  if (stale.failed.length) throw new Error('Could not clean stale E2E assets: ' + stale.failed.join('; '));

  browserHandle = await connectBrowser();
  const { cdp } = browserHandle;

  async function a11yScan(label) {
    if (!fs.existsSync(axePath)) return;
    const axeSource = fs.readFileSync(axePath, 'utf8');
    await cdp.evaluate(axeSource + '\n;true', 90000);
    const result = await cdp.evaluate(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } }).then((r) => ({
      violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target) }))
    }))`, 90000);
    const serious = result.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    if (result.violations.length) console.log('A11Y ' + label + ' findings: ' + JSON.stringify(result.violations));
    assert(serious.length === 0, 'axe serious/critical violations on ' + label + ': ' + JSON.stringify(serious));
    pass('accessibility ' + label, result.violations.length ? ('no critical/serious; minor/moderate=' + result.violations.map((v) => v.id).join(',')) : 'no WCAG A/AA violations');
  }

  // 1. Admin initial state: 51 assets, 48 published / 2 draft / 1 archived.
  await navigate(base);
  await cdp.waitFor(
    `document.querySelector('#eventTitle').textContent === ${JSON.stringify(primary.name)} && document.querySelectorAll('.asset-card').length >= 1 && document.querySelector('#galleryStatus').textContent.includes('Showing')`,
    'primary gallery loaded',
    30000
  );
  const adminInit = await cdp.evaluate(`({
    title: document.querySelector('#eventTitle').textContent,
    meta: document.querySelector('#eventMeta').textContent,
    counts: document.querySelector('#eventCounts').textContent,
    tabs: [...document.querySelectorAll('.toolbar .tab')].map(e => e.textContent.replace(/\\s+/g, ' ').trim()),
    status: document.querySelector('#galleryStatus').textContent,
    cards: document.querySelectorAll('.asset-card').length,
    options: [...document.querySelectorAll('#eventSelect option')].map(e => e.value),
    eventSwitch: getComputedStyle(document.querySelector('.event-switch')).display,
    contactHidden: document.querySelector('#contactPhotographer').hidden,
    contactHref: document.querySelector('#contactPhotographer').getAttribute('href'),
    footerHidden: document.querySelector('#footerContactWrap').hidden,
    footerHref: document.querySelector('#footerContact').getAttribute('href'),
    previewHref: document.querySelector('#previewClientLink').getAttribute('href'),
    copyLabel: document.querySelector('#copyLinkBtn').textContent.trim(),
    bootToasts: [...document.querySelectorAll('.fh-toast')].map(e => e.textContent)
  })`);
  assert(adminInit.title === primary.name, 'admin title is primary event');
  assert(adminInit.meta.includes('20 Nov 2026') && adminInit.meta.includes('Belfast'), 'admin event meta');
  assert(adminInit.counts.includes('51 photos') && adminInit.counts.includes('51/51 inspected'), 'admin counts 51 inspected');
  assert(JSON.stringify(adminInit.tabs) === JSON.stringify(['All 51', 'Published 48', 'Draft 2', 'Archived 1']), 'status tabs 51/48/2/1, got ' + adminInit.tabs);
  assert(adminInit.cards === 12, 'first page 12 cards');
  assert(JSON.stringify(adminInit.options) === JSON.stringify([primary.id, secondary.id]), 'event selector has both events');
  assert(adminInit.eventSwitch !== 'none', 'event switch visible in admin view');
  assert(adminInit.contactHidden === false && adminInit.footerHidden === false, 'contact email button/footer visible');
  const expectedMailto = 'mailto:' + cfg.contactEmail + '?subject=FrameHarbour%20access%20request';
  assert(adminInit.contactHref === expectedMailto && adminInit.footerHref === expectedMailto, 'mailto links use the configured contact email');
  assert(adminInit.previewHref === '?event=' + primary.id + '&view=client', 'preview client link targets current event');
  assert(adminInit.copyLabel === 'Copy client link', 'copy button label is Copy client link');
  assert(adminInit.bootToasts.length === 0, 'no developer/bootstrap warning toast on live load, got ' + JSON.stringify(adminInit.bootToasts));
  pass('admin initial state', '51 photos; tabs 48/2/1; 2 events; contact mailto; 12 cards');
  await a11yScan('admin gallery');

  // 2. Status tabs + search.
  await cdp.evaluate(`(() => { const q = document.querySelector('#searchInput'); q.value = 'rings'; q.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await cdp.waitFor(`document.querySelector('#galleryStatus').textContent.includes('Showing 3 of 3 matching assets')`, 'search rings = 3 of 3');
  const ringNames = await cdp.evaluate(`[...document.querySelectorAll('.asset-title')].map(e => e.textContent).sort()`);
  assert(ringNames.length === 3, 'search rings renders 3 cards');
  pass('search rings 3 of 3', ringNames.join(', '));

  await cdp.evaluate(`(() => { const q = document.querySelector('#searchInput'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.tab[data-filter="published"]').click(); })()`);
  await cdp.waitFor(`document.querySelector('#galleryStatus').textContent.includes('Showing 12 of 48 matching assets')`, 'published tab 48');
  await cdp.evaluate(`document.querySelector('.tab[data-filter="draft"]').click()`);
  await cdp.waitFor(`document.querySelector('#galleryStatus').textContent.includes('Showing 2 of 2 matching assets')`, 'draft tab 2');
  const draftNames = await cdp.evaluate(`[...document.querySelectorAll('.asset-title')].map(e => e.textContent).sort()`);
  assert(JSON.stringify(draftNames) === JSON.stringify(['04-holding-hands.jpg', '20-confetti-dance.jpg']), 'draft assets are the two expected files, got ' + draftNames);
  await cdp.evaluate(`document.querySelector('.tab[data-filter="archived"]').click()`);
  await cdp.waitFor(`document.querySelector('#galleryStatus').textContent.includes('Showing 1 of 1 matching assets')`, 'archived tab 1');
  const archivedNames = await cdp.evaluate(`[...document.querySelectorAll('.asset-title')].map(e => e.textContent)`);
  assert(JSON.stringify(archivedNames) === JSON.stringify(['42-hall-gathering.jpg']), 'archived asset is expected, got ' + archivedNames);
  await cdp.evaluate(`document.querySelector('.tab[data-filter="all"]').click()`);
  await cdp.waitFor(`document.querySelector('#galleryStatus').textContent.includes('Showing 12 of 51 matching assets')`, 'all tab 51');
  pass('status tabs', 'published 48, draft 2 [' + draftNames.join(', ') + '], archived 1 [' + archivedNames.join(', ') + ']');

  // 3. Multi-event switch: conference 8 photos / 7 published / 1 draft, then back.
  await cdp.evaluate(`(() => { const s = document.querySelector('#eventSelect'); s.value = ${JSON.stringify(secondary.id)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await cdp.waitFor(`document.querySelector('#eventTitle').textContent === ${JSON.stringify(secondary.name)} && document.querySelector('#eventCounts').textContent.includes('8 photos') && document.querySelectorAll('.asset-card').length === 8`, 'conference gallery loaded');
  const conf = await cdp.evaluate(`({
    title: document.querySelector('#eventTitle').textContent,
    meta: document.querySelector('#eventMeta').textContent,
    counts: document.querySelector('#eventCounts').textContent,
    tabs: [...document.querySelectorAll('.toolbar .tab')].map(e => e.textContent.replace(/\\s+/g, ' ').trim()),
    cards: document.querySelectorAll('.asset-card').length,
    url: location.pathname + location.search
  })`);
  assert(conf.counts.includes('8 photos') && conf.counts.includes('8/8 inspected'), 'conference 8/8 inspected');
  assert(JSON.stringify(conf.tabs) === JSON.stringify(['All 8', 'Published 7', 'Draft 1', 'Archived 0']), 'conference tabs 8/7/1/0, got ' + conf.tabs);
  assert(conf.url.includes('event=' + secondary.id), 'event switch updates URL');
  assert(conf.meta.includes('15 Oct 2026'), 'conference event date');
  await cdp.evaluate(`document.querySelector('.tab[data-filter="draft"]').click()`);
  await cdp.waitFor(`document.querySelector('#galleryStatus').textContent.includes('Showing 1 of 1 matching assets') && document.querySelector('.asset-title').textContent === 'conf-08-conference-dinner.jpg'`, 'conference draft tab');
  await cdp.evaluate(`document.querySelector('.tab[data-filter="all"]').click()`);
  pass('multi-event switch', 'conference 8 photos; tabs 7/1/0; URL/event metadata updated');

  await cdp.evaluate(`(() => { const s = document.querySelector('#eventSelect'); s.value = ${JSON.stringify(primary.id)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await cdp.waitFor(`document.querySelector('#eventTitle').textContent === ${JSON.stringify(primary.name)} && document.querySelector('#eventCounts').textContent.includes('51 photos') && document.querySelectorAll('.asset-card').length >= 1`, 'back to primary');
  pass('multi-event switch back', 'primary event restored');

  // 4. Detail + contextual Photo help + edit-caption focus action.
  // Explicitly pick 51-aisle-lights (do not rely on newest-first ordering;
  // e.g. a re-seeded demo asset can be newer).
  await cdp.evaluate(`(() => { const t = [...document.querySelectorAll('.asset-title')].find(e => e.textContent.trim() === '51-aisle-lights.jpg'); if (t) t.click(); })()`);
  await cdp.waitFor(`!document.querySelector('#detailModal').hidden && document.querySelector('#detailName').textContent === '51-aisle-lights.jpg' && document.querySelector('#assetFaqForm')`, '51-aisle detail modal open');
  const detail = await cdp.evaluate(`({
    name: document.querySelector('#detailName').textContent,
    meta: document.querySelector('#detailMeta').textContent,
    context: document.querySelector('#assetFaqContext').textContent,
    editVisible: getComputedStyle(document.querySelector('.detail-form')).display,
    saveDisabled: document.querySelector('#saveAssetBtn').disabled
  })`);
  assert(detail.editVisible !== 'none', 'admin detail edit form visible');
  assert(detail.context.includes(detail.name) && detail.context.includes('published'), 'Photo help context matches selected asset, got ' + detail.context);

  // 4.0 Keyboard focus must stay inside the open lightbox (WCAG modal behavior).
  await cdp.evaluate(`document.querySelector('#detailClose').focus()`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
  await cdp.waitFor(`document.activeElement && document.activeElement.id === 'assetFaqBtn'`, 'Shift+Tab wraps to last modal control');
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await cdp.waitFor(`document.activeElement && document.activeElement.id === 'detailClose'`, 'Tab wraps to modal close');
  const inertOpen = await cdp.evaluate(`({
    main: document.querySelector('main').hasAttribute('inert'),
    header: document.querySelector('.site-header').hasAttribute('inert'),
    footer: document.querySelector('.site-footer').hasAttribute('inert')
  })`);
  assert(inertOpen.main && inertOpen.header && inertOpen.footer, 'open modal makes background inert, got ' + JSON.stringify(inertOpen));
  pass('Modal keyboard focus trap', 'Tab/Shift+Tab stay inside; background main/header/footer inert');
  await a11yScan('detail modal');

  // 4.0b. Manual Inspector: all seeded assets are already inspected, so a
  // re-check returns the same real JPEG SOF values. The result must be visibly
  // structured (not just a toast/one-line status) and prove what was parsed.
  // Baseline 51-aisle may legitimately have user activity (e.g. a caption edit);
  // assert a no-op Inspector re-check does not ADD an event, not that baseline is empty.
  await cdp.waitFor(`!document.querySelector('#historyStatus').textContent.includes('Loading history') && (document.querySelector('#historyList .history-item') || document.querySelector('#historyList .history-empty'))`, 'baseline history loaded before Inspector check', 30000);
  const historyBeforeInspect = await cdp.evaluate(`document.querySelectorAll('#historyList .history-item').length`);
  const inspectBefore = await cdp.evaluate(`({ hidden: document.querySelector('#inspectResult').hidden, meta: document.querySelector('#detailMeta').textContent })`);
  assert(inspectBefore.hidden && inspectBefore.meta.includes('2400×3600'), 'Inspector result initially hidden; baseline meta 2400×3600, got ' + JSON.stringify(inspectBefore));
  await cdp.evaluate(`document.querySelector('#inspectBtn').click()`);
  await cdp.waitFor(`!document.querySelector('#inspectResult').hidden && document.querySelector('#detailStatus').textContent.includes('2400×3600') && !document.querySelector('#inspectBtn').disabled && document.querySelector('#inspectHistory').textContent.includes('no new version')`, 'manual Inspector result + History linkage visible', 45000);
  const inspectUi = await cdp.evaluate(`({
    body: document.querySelector('#inspectResultBody').textContent,
    status: document.querySelector('#detailStatus').textContent,
    when: document.querySelector('#inspectWhen').textContent,
    badge: document.querySelector('.inspect-badge') ? document.querySelector('.inspect-badge').textContent : '',
    meta: document.querySelector('#detailMeta').textContent,
    historyNote: document.querySelector('#inspectHistory').textContent,
    historyItems: document.querySelectorAll('#historyList .history-item').length
  })`);
  assert(inspectUi.body.includes('2400 × 3600') && inspectUi.body.includes('2.4 MB') && inspectUi.body.includes('image/jpeg'), 'Inspector result shows real parsed values, got ' + JSON.stringify(inspectUi));
  assert(inspectUi.body.includes('matches saved metadata') && inspectUi.body.includes('UIPS'), 'Inspector result states saved metadata match + UIPS re-save, got ' + JSON.stringify(inspectUi));
  assert(inspectUi.badge === 'JPEG SOF' && /^Checked /.test(inspectUi.when), 'Inspector badge/time visible, got ' + JSON.stringify(inspectUi));
  assert(inspectUi.status.includes('JPEG SOF') && inspectUi.meta.includes('2400×3600'), 'Inspector status + metadata visible, got ' + JSON.stringify(inspectUi));
  assert(inspectUi.historyNote.includes('no new version') && inspectUi.historyNote.includes('values unchanged'), 'Inspector card links to History and honestly explains no new version, got ' + JSON.stringify(inspectUi.historyNote));
  assert(inspectUi.historyItems === historyBeforeInspect, 'no-op recheck did not add a History event; before=' + historyBeforeInspect + ' after=' + inspectUi.historyItems);
  pass('Inspector manual re-check — real SOF card + History linkage', '2400×3600 · 2.4 MB · image/jpeg; matches saved metadata; result card + "no new version — values unchanged"; UIPS re-save; no new History event (existing '+historyBeforeInspect+')');

  // 4.0a. Server-side PDF report (additive report export; JPEG-only). The
  // Function reads RIPS canonical data + the original JPEG and calls real
  // Translator/Language when available; it must not replace Download original.
  const baselineReportAsset = (await apiList(cfg, primary.id)).find((a) => a.fileName === '51-aisle-lights.jpg');
  assert(baselineReportAsset && baselineReportAsset.id, 'baseline asset present for PDF report');
  const reportResponse = await apiReport(cfg, primary.id, baselineReportAsset.id, 'ga');
  assert(reportResponse.status === 200, 'report endpoint 200, got ' + reportResponse.status);
  assert(reportResponse.contentType.includes('application/pdf'), 'report content-type PDF, got ' + reportResponse.contentType);
  assert(reportResponse.disposition.includes('FrameHarbour-51-aisle-lights-report.pdf'), 'report filename header, got ' + reportResponse.disposition);
  assert(reportResponse.buf.length > 200000, 'report contains original JPEG-sized PDF, got ' + reportResponse.buf.length + ' bytes');
  assert(reportResponse.buf.slice(0, 5).toString() === '%PDF-', 'report starts with PDF header');
  assert(reportResponse.buf.includes(Buffer.from('/DCTDecode')), 'report embeds a JPEG image stream');
  assert(reportResponse.buf.includes(Buffer.from('/Count 2')), 'report has 2 pages');
  const reportReadable = pdfReadable(reportResponse.buf);
  assert(reportReadable.includes('soilse órga') && reportReadable.includes('ag lonrú'), 'report includes real Irish Translator output');
  assert(reportReadable.includes('golden aisle lights') && reportReadable.includes('Sentiment: neutral'), 'report includes real Language key phrases + sentiment');
  assert(!reportReadable.includes('Demo'), 'PDF contains no Demo wording (clean prototype data)');
  assert(!reportReadable.includes('Translation unavailable') && !reportReadable.includes('Insights unavailable'), 'report services succeeded (no unavailable placeholder)');
  assert(reportReadable.includes('20 Nov 2026') && !reportReadable.includes('20 Nov 2026, 00:00') && !reportReadable.includes('00:00'), 'event date is date-only, no fake 00:00');
  assert(reportReadable.includes('22 Dec 2026, 11:44 UTC') && reportReadable.includes('Generated '), 'uploaded/generated timestamps labelled UTC, got date context');
  const draftReportAsset = (await apiList(cfg, primary.id)).find((a) => a.fileName === '04-holding-hands.jpg');
  const draftReport = await apiReport(cfg, primary.id, draftReportAsset.id, 'ga');
  assert(draftReport.status === 403, 'draft photo report refused (published-only), got ' + draftReport.status);
  assert(!draftReport.buf.toString('utf8').includes('%PDF'), 'refused draft report did not produce a PDF');
  const reportUi = await cdp.evaluate(`({
    button: document.querySelector('#downloadReportBtn') ? document.querySelector('#downloadReportBtn').textContent.trim() : '',
    visible: !!document.querySelector('#downloadReportBtn') && !!document.querySelector('#downloadReportBtn').offsetParent,
    hint: document.querySelector('.report-hint') ? document.querySelector('.report-hint').textContent : ''
  })`);
  assert(reportUi.visible && reportUi.button === 'Download PDF report', 'PDF report button visible in detail, got ' + JSON.stringify(reportUi));
  assert(reportUi.hint.includes('RIPS canonical') && reportUi.hint.includes('JPEG'), 'report hint discloses canonical + JPEG');
  await cdp.evaluate(`document.querySelector('#downloadReportBtn').click()`);
  await cdp.waitFor(`/PDF report generated|PDF report failed/.test(document.querySelector('#reportStatus').textContent)`, 'PDF report UI fetch completed', 120000);
  const reportStatus = await cdp.evaluate(`({ text: document.querySelector('#reportStatus').textContent, disabled: document.querySelector('#downloadReportBtn').disabled })`);
  assert(reportStatus.text.includes('PDF report generated') && !reportStatus.disabled, 'PDF report UI succeeded and re-enabled, got ' + JSON.stringify(reportStatus));
  pass('PDF report — server canonical + original JPEG', reportResponse.buf.length + ' bytes; 2 pages; /DCTDecode; real Translator/Insights best-effort');

  // 4a. Language insights (advanced feature 3) — analyze the current caption.
  await cdp.evaluate(`document.querySelector('#insightsBtn').click()`);
  await cdp.waitFor(
    `document.querySelector('#insightsStatus').textContent.includes('Analyzed') && document.querySelectorAll('#insightsResult .insight-chip').length > 0`,
    'Language insights rendered',
    45000
  );
  const insights = await cdp.evaluate(`({
    status: document.querySelector('#insightsStatus').textContent,
    chips: [...document.querySelectorAll('#insightsResult .insight-chip')].map((e) => e.textContent.trim()),
    result: document.querySelector('#insightsResult').textContent.replace(/\\s+/g, ' ').trim()
  })`);
  assert(insights.chips.length >= 2, 'Language insights returned key-phrase chips, got ' + JSON.stringify(insights.chips));
  assert(insights.chips.some((c) => /golden aisle lights|dusk/i.test(c)), 'insight chips include caption phrases, got ' + insights.chips);
  assert(insights.result.includes('Sentiment: neutral') && /% confidence/.test(insights.result), 'insights shows sentiment confidence, got ' + insights.result);
  pass('Language insights', insights.chips.join(', '));

  // 4b. Translator (advanced feature 2) — server-side Irish translation; form-only, not saved.
  const captionBefore = await cdp.evaluate(`document.querySelector('#editCaption').value`);
  await cdp.evaluate(`(() => {
    const lang = document.querySelector('#translateLang'); lang.value = 'ga'; lang.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('#translateBtn').click();
  })()`);
  await cdp.waitFor(`document.querySelector('#translateStatus').textContent.includes('Translated')`, 'Translator returned', 45000);
  const translation = await cdp.evaluate(`({
    status: document.querySelector('#translateStatus').textContent,
    value: document.querySelector('#editCaption').value
  })`);
  assert(translation.value && translation.value !== captionBefore, 'Translator changed caption field, got ' + translation.value);
  assert(translation.status.includes('Save to persist'), 'Translator tells user to Save via UIPS');
  pass('Translator', translation.value.slice(0, 60));

  await cdp.evaluate(`document.querySelector('#assetFaqExamples [data-question="How do I download this photo?"]').click()`);
  await cdp.waitFor(`document.querySelector('#assetFaqStatus').textContent.includes('Answered') && document.querySelector('#assetFaqAnswer').textContent.includes(${JSON.stringify(detail.name)})`, 'contextual download answer', 45000);
  const qDownload = await cdp.evaluate(`({
    status: document.querySelector('#assetFaqStatus').textContent,
    text: document.querySelector('#assetFaqAnswer .qna-answer-text').textContent,
    meta: document.querySelector('#assetFaqAnswer .qna-meta').textContent,
    actions: [...document.querySelectorAll('#assetFaqAnswer .qna-actions button')].map(e => e.textContent),
    related: [...document.querySelectorAll('#assetFaqAnswer .qna-related .insight-chip')].map(e => e.textContent)
  })`);
  assert(qDownload.text.includes('Download original') && qDownload.text.includes(detail.name), 'download answer filled with file name');
  assert(qDownload.text.includes('2400×3600'), 'download answer uses canonical inspected dimensions, got ' + qDownload.text.slice(0, 180));
  assert(qDownload.meta.includes('FrameHarbour Photo Help') && qDownload.meta.includes('uses ' + detail.name), 'answer meta uses selected asset');
  assert(qDownload.meta.includes('asset verified via RIPS'), 'QnA context server-verified via RIPS, meta=' + qDownload.meta);
  assert(JSON.stringify(qDownload.actions) === JSON.stringify(['Download original']), 'download action offered');
  assert(qDownload.related.length >= 1, 'related questions offered after answer, got ' + JSON.stringify(qDownload.related));

  // 4b. Real download feedback: persistent card with bytes + manual blob link.
  await cdp.evaluate(`document.querySelector('#assetFaqAnswer .qna-actions button').click()`);
  await cdp.waitFor(`document.querySelector('#downloadCenter .download-card.done a[download]') || document.querySelector('#downloadCenter .download-card.failed')`, 'download feedback card completes', 45000);
  const downloadCard = await cdp.evaluate(`({
    text: document.querySelector('#downloadCenter .download-card').textContent.replace(/\\s+/g, ' ').trim(),
    manual: [...document.querySelectorAll('#downloadCenter .download-card a[download]')].map(a => ({ name: a.getAttribute('download'), href: (a.getAttribute('href') || '').slice(0, 5) })),
    done: document.querySelector('#downloadCenter .download-card').classList.contains('done')
  })`);
  assert(downloadCard.text.includes('51-aisle-lights.jpg'), 'download card names the file');
  assert(downloadCard.done && downloadCard.manual.length === 1 && downloadCard.manual[0].name === '51-aisle-lights.jpg' && downloadCard.manual[0].href === 'blob:', 'download card has manual blob fallback, got ' + JSON.stringify(downloadCard));
  pass('Download original feedback', 'persistent card + bytes + manual blob link for ' + detail.name);
  await cdp.evaluate(`document.querySelector('#downloadCenter .download-card button[data-dismiss]').click()`);
  await cdp.waitFor(`!document.querySelector('#downloadCenter .download-card')`, 'download card dismissed');

  await cdp.evaluate(`document.querySelector('#assetFaqExamples [data-question="How do I edit this photo\\'s caption?"]').click()`);
  await cdp.waitFor(`document.querySelector('#assetFaqStatus').textContent.includes('Answered') && document.querySelector('#assetFaqAnswer').textContent.includes('Edit ')`, 'contextual edit answer', 45000);
  const qEdit = await cdp.evaluate(`({ actions: [...document.querySelectorAll('#assetFaqAnswer .qna-actions button')].map(e => e.textContent), text: document.querySelector('#assetFaqAnswer .qna-answer-text').textContent })`);
  assert(qEdit.text.includes('Current caption:') && qEdit.actions.includes('Edit caption'), 'edit answer includes current caption and Edit caption action');
  await cdp.evaluate(`document.querySelector('#assetFaqAnswer .qna-actions button').click()`);
  await cdp.waitFor(`document.activeElement && document.activeElement.id === 'editCaption'`, 'Edit caption action focuses the field');
  pass('contextual Photo help + action', detail.name + '; download answer filled; Edit caption focuses field');

  // 4c. Single Delete entry: Delete (or QnA Review delete) opens the Review
  // delete dialog; only "Delete permanently" calls DIPS.
  const detailActionLabels = await cdp.evaluate(`[...document.querySelectorAll('#detailModal .detail-actions button')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.textContent.trim())`);
  assert(JSON.stringify(detailActionLabels) === JSON.stringify(['Save', 'Inspect image', 'Delete']), 'single Delete entry in detail actions, got ' + JSON.stringify(detailActionLabels));
  await cdp.evaluate(`document.querySelector('#deleteAssetBtn').click()`);
  await cdp.waitFor(`!document.querySelector('#deleteModal').hidden && document.querySelector('#deleteReviewName').textContent.includes('51-aisle-lights.jpg')`, 'Delete opens Review delete dialog');
  const reviewDialog = await cdp.evaluate(`({
    heading: document.querySelector('#deleteReviewHeading').textContent,
    name: document.querySelector('#deleteReviewName').textContent,
    meta: document.querySelector('#deleteReviewMeta').textContent,
    text: document.querySelector('#deleteModal').textContent.replace(/\\s+/g, ' ').trim(),
    actions: [...document.querySelectorAll('#deleteModal .delete-review-actions button')].map(b => b.textContent.trim()),
    detailOpen: !document.querySelector('#detailModal').hidden,
    counts: document.querySelector('#eventCounts').textContent
  })`);
  assert(reviewDialog.heading === 'Review delete', 'review dialog heading, got ' + reviewDialog.heading);
  assert(reviewDialog.name.includes('51-aisle-lights.jpg'), 'review dialog names the photo');
  assert(/original JPEG Blob/i.test(reviewDialog.text) && /720-pixel preview/i.test(reviewDialog.text) && /Cosmos DB metadata/i.test(reviewDialog.text) && /cannot be undone/i.test(reviewDialog.text), 'review dialog lists impact + irreversibility');
  assert(JSON.stringify(reviewDialog.actions) === JSON.stringify(['Cancel', 'Delete permanently']), 'review dialog actions, got ' + JSON.stringify(reviewDialog.actions));
  assert(reviewDialog.detailOpen && reviewDialog.counts.includes('51 photos'), 'opening review does not delete or close the lightbox');
  await a11yScan('Review delete dialog');
  await cdp.evaluate(`document.querySelector('#cancelDeleteBtn').click()`);
  await cdp.waitFor(`document.querySelector('#deleteModal').hidden && !document.querySelector('#detailModal').hidden`, 'Cancel closes review, lightbox remains');
  const cancelReview = await cdp.evaluate(`({
    counts: document.querySelector('#eventCounts').textContent,
    toast: [...document.querySelectorAll('.fh-toast')].map(e => e.textContent).join(' | ')
  })`);
  assert(cancelReview.counts.includes('51 photos'), 'Cancel does not delete');
  assert(cancelReview.toast.includes('nothing was deleted'), 'Cancel toast states nothing was deleted, got ' + cancelReview.toast);

  await cdp.evaluate(`document.querySelector('#assetFaqExamples [data-question="What happens if I delete this photo?"]').click()`);
  await cdp.waitFor(`document.querySelector('#assetFaqStatus').textContent.includes('Answered') && document.querySelector('#assetFaqAnswer').textContent.includes('Review delete')`, 'delete-impact answer', 45000);
  const reviewActions = await cdp.evaluate(`[...document.querySelectorAll('#assetFaqAnswer .qna-actions button')].map(e => e.textContent)`);
  assert(JSON.stringify(reviewActions) === JSON.stringify(['Review delete']), 'delete-impact offers Review delete only, got ' + JSON.stringify(reviewActions));
  await cdp.evaluate(`document.querySelector('#assetFaqAnswer .qna-actions button').click()`);
  await cdp.waitFor(`!document.querySelector('#deleteModal').hidden && document.querySelector('#deleteReviewName').textContent.includes('51-aisle-lights.jpg')`, 'QnA Review delete opens same dialog');
  await cdp.evaluate(`document.querySelector('#cancelDeleteBtn').click()`);
  await cdp.waitFor(`document.querySelector('#deleteModal').hidden && !document.querySelector('#detailModal').hidden`, 'QnA review cancel returns to lightbox');
  const qnaReviewState = await cdp.evaluate(`({ counts: document.querySelector('#eventCounts').textContent, detailOpen: !document.querySelector('#detailModal').hidden })`);
  assert(qnaReviewState.detailOpen && qnaReviewState.counts.includes('51 photos'), 'QnA Review delete cancel does not delete');
  pass('Review delete (review dialog)', 'single Delete + QnA action open Review dialog; Cancel keeps 51; only Delete permanently calls DIPS');

  // 4d. Ask no-match UX: explicit fallback, suggested questions and real contact link.
  await cdp.evaluate(`(() => { const q = document.querySelector('#assetFaqQuestion'); q.value = 'What is the weather today?'; q.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#assetFaqForm').requestSubmit(); })()`);
  await cdp.waitFor(`document.querySelector('#assetFaqStatus').textContent.includes('No strong match')`, 'no-match answer', 45000);
  const noMatch = await cdp.evaluate(`({
    suggestions: [...document.querySelectorAll('#assetFaqAnswer .qna-suggestions .insight-chip')].map(e => e.textContent),
    contact: (document.querySelector('#assetFaqAnswer .qna-contact') || {}).getAttribute ? document.querySelector('#assetFaqAnswer .qna-contact').getAttribute('href') : '',
    actions: document.querySelectorAll('#assetFaqAnswer .qna-actions button').length
  })`);
  assert(noMatch.suggestions.length >= 2, 'no-match shows suggested questions, got ' + JSON.stringify(noMatch.suggestions));
  assert(/^mailto:/.test(noMatch.contact), 'no-match shows real contact link, got ' + noMatch.contact);
  assert(noMatch.actions === 0, 'no-match has no task action');

  // 4e. Clicking "Email the photographer" must give visible feedback even
  // when the OS has no default mail app: open contact dialog + copy address.
  await cdp.evaluate(`document.querySelector('#assetFaqAnswer .qna-contact').click()`);
  await cdp.waitFor(`!document.querySelector('#contactModal').hidden`, 'contact dialog opens from no-match link');
  const contactDialog = await cdp.evaluate(`({
    email: (document.querySelector('#contactEmailValue') || {}).value || '',
    mailto: (document.querySelector('#contactMailto') || {}).getAttribute ? document.querySelector('#contactMailto').getAttribute('href') : '',
    heading: (document.querySelector('#contactHeading') || {}).textContent || ''
  })`);
  assert(contactDialog.email === cfg.contactEmail, 'contact dialog shows configured email, got ' + contactDialog.email);
  assert(contactDialog.mailto.startsWith('mailto:' + cfg.contactEmail), 'contact dialog keeps a real mailto action, got ' + contactDialog.mailto);
  assert(contactDialog.mailto.includes('subject=FrameHarbour%20photo%20help%20request'), 'photo-help contact prefills subject, got ' + contactDialog.mailto);
  await cdp.evaluate(`document.querySelector('#copyContactEmail').click()`);
  await cdp.waitFor(`document.querySelector('#contactStatus').textContent.trim().length > 0 || [...document.querySelectorAll('.fh-toast')].length > 0`, 'copy email gives visible feedback', 10000);
  const copyFeedback = await cdp.evaluate(`({
    status: document.querySelector('#contactStatus').textContent.trim(),
    toasts: [...document.querySelectorAll('.fh-toast')].map(e => e.textContent)
  })`);
  assert(copyFeedback.status.length > 0, 'copy email shows inline feedback, got ' + JSON.stringify(copyFeedback));
  await cdp.evaluate(`document.querySelector('#contactClose').click()`);
  await cdp.waitFor(`document.querySelector('#contactModal').hidden`, 'contact dialog closes');
  assert(await cdp.evaluate(`!document.querySelector('#detailModal').hidden`), 'closing contact dialog returns to the open lightbox');

  pass('Ask no-match UX', 'default answer + ' + noMatch.suggestions.length + ' suggestions + contact dialog (copy/open) verified');

  const cjk = await cdp.evaluate(`(document.body.innerText.match(/[\\u4e00-\\u9fff]/g) || []).join('')`);
  assert(cjk === '', 'UI must not show Chinese prompts/log text; found: ' + cjk);
  pass('UI language hygiene', 'no Chinese characters in visible UI/prompts');

  await cdp.evaluate(`document.querySelector('#detailClose').click()`);
  await cdp.waitFor(`document.querySelector('#detailModal').hidden`, 'detail closed');

  // 6a. IA simplification after user feedback: top nav is Gallery + Upload only.
  // Sharing controls sit in the event hero; "Ask a question" is a contextual
  // QnA entry that lands + focuses the Gallery help input (no dead nav links).
  await cdp.evaluate(`window.scrollTo(0, 0)`);
  const heroActions = await cdp.evaluate(`({
    nav: [...document.querySelectorAll('.main-nav a')].filter(a => getComputedStyle(a).display !== 'none').map(a => a.textContent.trim()),
    copyVisible: !!document.querySelector('#copyLinkBtn') && !!document.querySelector('#copyLinkBtn').offsetParent,
    previewVisible: !!document.querySelector('#previewClientLink') && !!document.querySelector('#previewClientLink').offsetParent,
    askVisible: !!document.querySelector('#askHelpBtn') && !!document.querySelector('#askHelpBtn').offsetParent,
    accessLinkDisplay: getComputedStyle(document.querySelector('#accessLink')).display,
    copyLabel: document.querySelector('#copyLinkBtn').textContent.trim(),
    previewLabel: document.querySelector('#previewClientLink').textContent.trim(),
    askLabel: document.querySelector('#askHelpBtn').textContent.trim()
  })`);
  assert(JSON.stringify(heroActions.nav) === JSON.stringify(['Gallery', 'Upload']), 'top nav is Gallery + Upload only, got ' + JSON.stringify(heroActions.nav));
  assert(heroActions.copyVisible && heroActions.previewVisible && heroActions.copyLabel === 'Copy client link' && heroActions.previewLabel === 'Preview client view', 'sharing controls sit in the event hero, got ' + JSON.stringify(heroActions));
  assert(heroActions.askVisible && heroActions.askLabel === 'Ask a question' && heroActions.accessLinkDisplay === 'none', 'Ask entry visible; admin does not see Request access, got ' + JSON.stringify(heroActions));
  await cdp.evaluate(`document.querySelector('#askHelpBtn').click()`);
  await cdp.waitFor(`location.hash === '#helpCard' && (() => { const r = document.querySelector('#helpCard').getBoundingClientRect(); return r.top > 40 && r.top < window.innerHeight - 80; })() && document.activeElement && document.activeElement.id === 'qnaQuestion'`, 'Ask a question lands + focuses Gallery help');
  const askEntry = await cdp.evaluate(`({
    hash: location.hash,
    outline: getComputedStyle(document.querySelector('#helpCard')).outlineStyle,
    focused: document.activeElement ? document.activeElement.id : '',
    qnaVisible: !!document.querySelector('#qnaQuestion') && !!document.querySelector('#qnaQuestion').offsetParent,
    chips: document.querySelectorAll('#helpCard .faq-examples .insight-chip').length
  })`);
  assert(askEntry.hash === '#helpCard' && askEntry.outline !== 'none' && askEntry.focused === 'qnaQuestion' && askEntry.qnaVisible && askEntry.chips >= 1, 'Ask entry focuses QnA input and highlights help card, got ' + JSON.stringify(askEntry));
  // Access & privacy card remains reachable from the footer, with the honest
  // boundary copy + request-access path; no longer a top-level nav item.
  await cdp.evaluate(`document.querySelector('.site-footer a[href="#accessCard"]').click()`);
  await cdp.waitFor(`location.hash === '#accessCard' && (() => { const r = document.querySelector('#accessCard').getBoundingClientRect(); return r.top > 40 && r.top < window.innerHeight - 60; })()`, 'footer Privacy & access link lands on Access card');
  const accessEntry = await cdp.evaluate(`({ outline: getComputedStyle(document.querySelector('#accessCard')).outlineStyle, expiry: document.querySelector('#accessExpiry').textContent, note: document.querySelector('#accessCard .access-note.admin-only').textContent })`);
  assert(accessEntry.outline !== 'none' && accessEntry.expiry.includes('Expires') && accessEntry.note.includes('no server-side login'), 'Access & privacy card reachable/outlined with honesty note, got ' + JSON.stringify(accessEntry));
  pass('Contextual sharing + Ask a question', 'top nav Gallery/Upload; client link controls in hero; Ask focuses QnA + highlights help; Access card via footer');

  // Access & privacy button uses the same contact dialog (background is no longer inert).
  await cdp.evaluate(`document.querySelector('#contactPhotographer').click()`);
  await cdp.waitFor(`!document.querySelector('#contactModal').hidden`, 'contact dialog opens from Access button');
  const accessMailto = await cdp.evaluate(`document.querySelector('#contactMailto').getAttribute('href')`);
  assert(accessMailto.includes('subject=FrameHarbour%20access%20request'), 'access contact prefills access subject, got ' + accessMailto);
  await cdp.evaluate(`document.querySelector('#contactCloseBtn').click()`);
  await cdp.waitFor(`document.querySelector('#contactModal').hidden`, 'contact dialog closes from Close button');

  // 5. Client view: read-only UI, filtered to published, no admin actions.
  const clientUrl = base + '?event=' + encodeURIComponent(primary.id) + '&view=client';
  await navigate(clientUrl);
  await cdp.waitFor(`document.body.classList.contains('client-view') && document.querySelector('#eventTitle').textContent === ${JSON.stringify(primary.name)} && document.querySelector('#eventCounts').textContent.includes('48 photos') && document.querySelectorAll('.asset-card').length >= 1`, 'client view loaded');
  const client = await cdp.evaluate(`({
    body: document.body.className,
    counts: document.querySelector('#eventCounts').textContent,
    uploadNav: getComputedStyle(document.querySelector('.main-nav a[data-open-upload]')).display,
    uploadHero: getComputedStyle(document.querySelector('.hero-actions a[data-open-upload]')).display,
    draftTab: getComputedStyle(document.querySelector('.tab[data-filter="draft"]')).display,
    archivedTab: getComputedStyle(document.querySelector('.tab[data-filter="archived"]')).display,
    eventSwitch: getComputedStyle(document.querySelector('.event-switch')).display,
    copyBtn: getComputedStyle(document.querySelector('#copyLinkBtn')).display,
    previewLink: getComputedStyle(document.querySelector('#previewClientLink')).display,
    historyDisplay: getComputedStyle(document.querySelector('#historyPanel')).display,
    reportDisplay: getComputedStyle(document.querySelector('.report-row')).display,
    reportLabel: document.querySelector('#downloadReportBtn') ? document.querySelector('#downloadReportBtn').textContent.trim() : '',
    contactHidden: document.querySelector('#contactPhotographer').hidden,
    mainChips: [...document.querySelectorAll('#helpCard .faq-examples .insight-chip')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent.trim()),
    clientNote: document.querySelector('.access-note.client-only').textContent
  })`);
  assert(client.body.includes('client-view'), 'client view body class');
  assert(client.counts.includes('48 photos') && client.counts.includes('48/48 inspected'), 'client counts published only (48)');
  for (const key of ['uploadNav', 'uploadHero', 'draftTab', 'archivedTab', 'eventSwitch', 'copyBtn', 'previewLink']) {
    assert(client[key] === 'none', key + ' hidden in client view, got ' + client[key]);
  }
  assert(client.historyDisplay === 'none', 'activity history hidden in client view (UI-only), got ' + client.historyDisplay);
  assert(client.reportDisplay !== 'none' && client.reportLabel === 'Download PDF report', 'client-safe PDF report available in client view, got ' + JSON.stringify({ display: client.reportDisplay, label: client.reportLabel }));
  assert(client.contactHidden === false, 'contact email still available to client');
  assert(JSON.stringify(client.mainChips) === JSON.stringify(['Downloading photos', 'Link expiry', 'Privacy']), 'client Gallery help chips, got ' + client.mainChips);
  assert(client.clientNote.includes('not server-side authorisation'), 'client note discloses UI-only limitation');
  await a11yScan('client view');

  await cdp.evaluate(`(() => { const t = [...document.querySelectorAll('.asset-title')].find(e => e.textContent.trim() === '51-aisle-lights.jpg'); if (t) t.click(); })()`);
  await cdp.waitFor(`!document.querySelector('#detailModal').hidden && document.querySelector('#clientFileName').textContent === '51-aisle-lights.jpg' && document.querySelector('#clientCaption').textContent`, 'client detail open');
  const clientDetail = await cdp.evaluate(`({
    name: document.querySelector('#detailName').textContent,
    formDisplay: getComputedStyle(document.querySelector('.detail-form')).display,
    fieldsDisplay: getComputedStyle(document.querySelector('.client-fields')).display,
    clientFile: document.querySelector('#clientFileName').textContent,
    clientCaption: document.querySelector('#clientCaption').textContent,
    clientStatus: document.querySelector('#clientStatus').textContent,
    historyDisplay: getComputedStyle(document.querySelector('#historyPanel')).display,
    historyItems: document.querySelectorAll('#historyList .history-item').length,
    deleteVisible: !!document.querySelector('#deleteAssetBtn').offsetParent,
    deleteDialogHidden: document.querySelector('#deleteModal').hidden,
    chips: [...document.querySelectorAll('#assetFaqExamples .insight-chip')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent.trim())
  })`);
  assert(clientDetail.formDisplay === 'none', 'client detail edit form hidden');
  assert(clientDetail.fieldsDisplay === 'grid', 'client read-only fields shown');
  assert(clientDetail.clientFile === clientDetail.name && clientDetail.clientCaption && clientDetail.clientStatus === 'published', 'client read-only metadata populated');
  assert(clientDetail.historyDisplay === 'none' && clientDetail.historyItems === 0, 'client detail shows no activity history, got ' + JSON.stringify({ display: clientDetail.historyDisplay, items: clientDetail.historyItems }));
  assert(clientDetail.deleteVisible === false && clientDetail.deleteDialogHidden, 'Delete/Review delete hidden in client view');
  assert(JSON.stringify(clientDetail.chips) === JSON.stringify(['How do I download?', 'Preview vs original']), 'client Photo help chips, got ' + clientDetail.chips);
  await cdp.evaluate(`document.querySelector('#assetFaqExamples [data-question="How do I download this photo?"]').click()`);
  await cdp.waitFor(`document.querySelector('#assetFaqStatus').textContent.includes('Answered') && document.querySelectorAll('#assetFaqAnswer .qna-actions button').length === 1`, 'client download answer', 45000);
  const clientQ = await cdp.evaluate(`({
    actions: [...document.querySelectorAll('#assetFaqAnswer .qna-actions button')].map(e => e.textContent),
    answer: document.querySelector('#assetFaqAnswer .qna-answer-text').textContent
  })`);
  assert(JSON.stringify(clientQ.actions) === JSON.stringify(['Download original']), 'client only gets download action');
  await cdp.evaluate(`(() => { const q = document.querySelector('#assetFaqQuestion'); q.value = "How do I edit this photo's caption?"; q.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#assetFaqForm').requestSubmit(); })()`);
  await cdp.waitFor(`document.querySelector('#assetFaqStatus').textContent.includes('Answered') && document.querySelector('#assetFaqAnswer').textContent.includes('Current caption:')`, 'client edit answer', 45000);
  const clientEdit = await cdp.evaluate(`({
    actions: [...document.querySelectorAll('#assetFaqAnswer .qna-actions button')].map(e => e.textContent),
    note: (document.querySelector('#assetFaqAnswer .qna-readonly-note') || {}).textContent || ''
  })`);
  assert(clientEdit.actions.length === 0, 'client edit question has no mutating action');
  assert(clientEdit.note.includes('Read-only client view'), 'client read-only note shown');
  await cdp.evaluate(`document.querySelector('#detailClose').click()`);
  await cdp.waitFor(`document.querySelector('#detailModal').hidden`, 'client detail closed');
  pass('client view', '48 published; upload/edit/delete/AI controls hidden; read-only Photo help; no edit action');

  // 6. Back to admin: copy client link and preview link include event + view=client.
  await navigate(base);
  await cdp.waitFor(`document.querySelectorAll('.asset-card').length >= 1 && document.querySelector('#eventCounts').textContent.includes('51 photos')`, 'admin reloaded');
  await cdp.evaluate(`document.querySelector('#copyLinkBtn').click()`);
  await cdp.waitFor(`[...document.querySelectorAll('.fh-toast')].some(e => e.textContent.includes('Client gallery link copied') || e.textContent.includes('Could not copy client link'))`, 'copy toast (success or fallback)');
  const copyState = await cdp.evaluate(`(async () => {
    let clip = '';
    try {
      clip = await Promise.race([
        navigator.clipboard.readText(),
        new Promise((resolve) => setTimeout(() => resolve('__TIMEOUT__'), 1200))
      ]);
    } catch (error) { clip = 'ERR:' + error.message; }
    return { toast: [...document.querySelectorAll('.fh-toast')].map((e) => e.textContent), clip };
  })()`);
  const expectedClient = origin + '/?event=' + primary.id + '&view=client';
  const copySucceeded = copyState.toast.some((text) => text.includes('Client gallery link copied'));
  if (copySucceeded) {
    assert(copyState.clip === expectedClient, 'clipboard has client link for current event, got ' + copyState.clip);
    pass('copy client link (clipboard)', expectedClient);
  } else {
    // Linux headless Chrome often has no system clipboard; the app must fail
    // gracefully with the explicit fallback toast, not throw or silently fail.
    assert(copyState.toast.some((text) => text.includes('Could not copy client link')), 'copy failure uses explicit fallback toast');
    pass('copy client link fallback (headless clipboard unavailable)', copyState.toast.join(' | '));
  }
  const previewHref = await cdp.evaluate(`document.querySelector('#previewClientLink').getAttribute('href')`);
  assert(previewHref === '?event=' + primary.id + '&view=client', 'preview client href includes event');

  // 6b. QnA must not blindly trust a forged browser context: function re-reads
  // the selected asset through RIPS and uses canonical stored metadata.
  {
    const current = await apiList(cfg, primary.id);
    const asset = current.find((a) => a.fileName === '51-aisle-lights.jpg');
    assert(asset && asset.id, '51-aisle-lights present for context-verification check');
    const forged = {
      id: asset.id,
      eventID: primary.id,
      fileName: 'SPOOFED-NAME.jpg',
      caption: 'SPOOFED CAPTION',
      status: 'archived',
      width: 1,
      height: 1,
      sizeBytes: 1,
      contentType: 'text/plain'
    };
    const qnaUrl = String(cfg.qnaUrl).replace(/\/+$/, '') + '?question=' + encodeURIComponent('How do I download this photo?') + '&context=' + encodeURIComponent(JSON.stringify(forged));
    const response = await fetch(qnaUrl, { signal: AbortSignal.timeout(45000) });
    const payload = await response.json();
    assert(response.ok && payload.verified === true && payload.verifiedAgainst === 'RIPS', 'QnA context verified via RIPS, got ' + JSON.stringify({ status: response.status, verified: payload.verified, against: payload.verifiedAgainst }));
    assert(payload.context && payload.context.fileName === '51-aisle-lights.jpg' && payload.context.dimensions === '2400×3600' && payload.context.size === '2.4 MB' && payload.context.status === 'published', 'QnA uses canonical RIPS metadata, got ' + JSON.stringify(payload.context));
    assert(!String(payload.answer).includes('SPOOFED') && !JSON.stringify(payload.context).includes('SPOOFED'), 'forged client metadata must not reach answer');
    pass('QnA server-side context verification', 'forged name/caption/status/size ignored; canonical RIPS metadata used');
  }

  // 7. Full CRUD round trip through the real UI + Azure Functions/Logic Apps.
  const tempName = 'E2E-' + Date.now() + '.jpg';
  const tempCaption = 'E2E temporary upload for CI browser test';
  const editedCaption = 'E2E edited caption — safe to delete';
  await cdp.evaluate(`document.querySelector('.hero-actions a[data-open-upload]').click()`);
  await cdp.waitFor(`!document.querySelector('#uploadModal').hidden`, 'upload modal open');
  const uploadEvent = await cdp.evaluate(`document.querySelector('#uploadEventLabel').textContent`);
  assert(uploadEvent === primary.name, 'upload modal shows current event, got ' + uploadEvent);
  const picker = await cdp.evaluate(`({ label: (document.querySelector('#filePickLabel') || {}).textContent || '', nativeWidth: document.querySelector('#fileInput').getBoundingClientRect().width })`);
  assert(picker.label === 'Choose JPEG files' && picker.nativeWidth <= 1, 'custom English file picker hides the native localized control, got ' + JSON.stringify(picker));
  const doc = await cdp.send('DOM.getDocument');
  const fileInput = await cdp.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#fileInput' });
  assert(fileInput && fileInput.nodeId, 'file input found');
  await cdp.send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [fixturePath] });
  await cdp.evaluate(`(() => {
    const name = document.querySelector('#fileNameInput'); name.value = ${JSON.stringify(tempName)}; name.dispatchEvent(new Event('input', { bubbles: true }));
    const cap = document.querySelector('#uploadCaption'); cap.value = ${JSON.stringify(tempCaption)}; cap.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await cdp.evaluate(`document.querySelector('#uploadBtn').click()`);
  await cdp.waitFor(`!document.querySelector('#detailModal').hidden && document.querySelector('#detailName').textContent === ${JSON.stringify(tempName)}`, 'uploaded temp asset selected', 90000);
  const uploaded = await cdp.evaluate(`({
    name: document.querySelector('#detailName').textContent,
    meta: document.querySelector('#detailMeta').textContent,
    caption: document.querySelector('#editCaption').value,
    context: document.querySelector('#assetFaqContext').textContent,
    uploadStatus: document.querySelector('#uploadStatus').textContent
  })`);
  assert(uploaded.name === tempName, 'uploaded asset selected');
  assert(uploaded.meta.includes('320×200'), 'auto-inspect persisted 320×200, meta=' + uploaded.meta);
  assert(uploaded.caption === tempCaption, 'upload caption saved');
  assert(uploaded.context.includes(tempName) && uploaded.context.includes('published'), 'upload context uses selected asset; context=' + uploaded.context);
  pass('UI upload + auto-inspect', tempName + '; ' + uploaded.meta);

  // 7a. Activity trail: upload + auto-inspect versions are server-recorded.
  await cdp.evaluate(`(() => { const h = document.querySelector('#historyPanel'); if (h) h.open = true; })()`);
  await cdp.waitFor(`document.querySelectorAll('#historyList .history-item').length >= 2 && document.querySelector('#historyList').textContent.includes('Uploaded') && document.querySelector('#historyList').textContent.includes('Inspector metadata')`, 'history upload + inspect versions', 45000);
  const trail = await cdp.evaluate(`({
    count: document.querySelectorAll('#historyList .history-item').length,
    actions: [...document.querySelectorAll('#historyList .history-action')].map(e => e.textContent),
    versions: [...document.querySelectorAll('#historyList .history-version')].map(e => e.textContent),
    text: document.querySelector('#historyPanel').textContent,
    open: document.querySelector('#historyPanel').open,
    countLabel: document.querySelector('#historyCount').textContent
  })`);
  assert(trail.open && trail.count >= 2, 'history panel opens with versions, got ' + JSON.stringify(trail));
  assert(trail.actions.includes('Uploaded') && trail.actions.includes('Inspector metadata'), 'history labels upload + inspect, got ' + JSON.stringify(trail.actions));
  assert(trail.text.includes('Actor (claimed): Da Liu') && trail.text.includes('client-claimed'), 'history shows claimed actor and disclosure');
  assert(trail.countLabel.includes(String(trail.count)), 'history count label matches rendered items, got ' + trail.countLabel);
  await a11yScan('history panel');
  pass('Activity trail — upload + inspect', trail.versions.join(' ') + '; claimed actor; ' + trail.count + ' versions');

  await cdp.evaluate(`(() => { const c = document.querySelector('#editCaption'); c.value = ${JSON.stringify(editedCaption)}; c.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#saveAssetBtn').click(); })()`);
  await cdp.waitFor(`document.querySelector('#detailStatus').textContent.includes('Saved.')`, 'save temp caption', 45000);
  let afterSave = (await apiList(cfg, primary.id)).filter((a) => a.fileName === tempName);
  assert(afterSave.length === 1, 'temp asset appears once in RAI');
  assert(afterSave[0].caption === editedCaption, 'edited caption persisted in Cosmos');
  assert(Number(afterSave[0].width) === 320 && Number(afterSave[0].height) === 200, 'inspected width/height persisted');
  const tempId = String(afterSave[0].id);
  pass('UI edit via UIPS If-Match', 'caption persisted, id=' + tempId);

  // 7b. Activity trail: edit version + status change classified separately.
  await cdp.waitFor(`document.querySelector('#historyList').textContent.includes('Edited') && document.querySelector('#historyList').textContent.includes(${JSON.stringify(editedCaption)})`, 'history edit version', 45000);
  const editTrail = await cdp.evaluate(`({
    actions: [...document.querySelectorAll('#historyList .history-action')].map(e => e.textContent),
    text: document.querySelector('#historyList').textContent
  })`);
  assert(editTrail.actions.includes('Edited') && editTrail.text.includes('Caption:'), 'edit recorded with caption diff, got ' + JSON.stringify(editTrail.actions));
  await cdp.evaluate(`(() => { const s = document.querySelector('#editStatus'); s.value = 'draft'; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('#saveAssetBtn').click(); })()`);
  await cdp.waitFor(`document.querySelector('#historyList').textContent.includes('Status changed')`, 'history status version', 45000);
  const statusTrail = await cdp.evaluate(`({
    actions: [...document.querySelectorAll('#historyList .history-action')].map(e => e.textContent),
    text: document.querySelector('#historyList').textContent
  })`);
  assert(statusTrail.actions.includes('Status changed'), 'status change classified separately, got ' + JSON.stringify(statusTrail.actions));
  assert(statusTrail.text.includes('published') && statusTrail.text.includes('draft'), 'status before/after visible in history');
  const afterStatus = (await apiList(cfg, primary.id)).filter((a) => a.id === tempId);
  assert(afterStatus.length === 1 && afterStatus[0].status === 'draft', 'status draft persisted after status save');
  pass('Activity trail — edit + status', 'caption diff + published→draft recorded as separate versions');

  await cdp.evaluate(`document.querySelector('#deleteAssetBtn').click()`);
  await cdp.waitFor(`!document.querySelector('#deleteModal').hidden && document.querySelector('#deleteReviewName').textContent.includes(${JSON.stringify(tempName)})`, 'Review delete dialog for temp asset');
  await cdp.evaluate(`document.querySelector('#confirmDeleteBtn').click()`);
  await cdp.waitFor(`document.querySelector('#deleteModal').hidden && document.querySelector('#detailModal').hidden`, 'temp asset deleted (modals closed)', 45000);
  await sleep(800);
  const afterDeleteList = await apiList(cfg, primary.id);
  assert(!afterDeleteList.some((a) => a.fileName === tempName), 'temp asset removed from RAI');
  const gone = await apiGet(cfg, primary.id, tempId);
  assert(gone.status === 404, 'deleted temp asset RIPS returns 404, got ' + gone.status);
  await cdp.waitFor(`document.querySelector('#eventCounts').textContent.includes('51 photos') && document.querySelectorAll('.asset-card').length >= 1`, 'gallery restored after delete');
  pass('UI delete via DIPS', 'temp removed; RIPS 404; gallery restored to 51');

  // 7c. Activity trail retains a delete event for the removed asset (read-only
  // trail; no restore), and reports the claimed actor honestly.
  let deletedTrail = null;
  for (let i = 0; i < 15; i += 1) {
    const response = await apiActivity(cfg, primary.id, tempId);
    if (response.status === 200 && response.json && (response.json.events || []).some((e) => e.action === 'delete')) {
      deletedTrail = response.json;
      break;
    }
    await sleep(1000);
  }
  assert(deletedTrail && deletedTrail.count >= 5, 'activity trail includes delete event, got ' + JSON.stringify(deletedTrail && deletedTrail.count));
  const deleteEvent = deletedTrail.events[deletedTrail.events.length - 1];
  assert(deleteEvent.action === 'delete' && deleteEvent.after === null && deleteEvent.actorClaimed === true, 'delete event shape/claimed actor, got ' + JSON.stringify({ action: deleteEvent.action, after: deleteEvent.after, claimed: deleteEvent.actorClaimed }));
  assert(deletedTrail.events.some((e) => e.version === 5 && e.action === 'delete'), 'delete is version 5 after upload/inspect/edit/status');
  pass('Activity trail — delete', 'delete event retained for ' + tempName + '; claimed actor; no restore');

  // 8. Browser hygiene.
  const badFailures = cdp.failedRequests.filter((entry) => !/\/favicon\.ico\b/.test(entry));
  const badLogs = cdp.logErrors.filter((entry) => !/favicon\.ico/.test(entry));
  assert(cdp.exceptions.length === 0, 'no browser JS exceptions: ' + cdp.exceptions.join(' | '));
  assert(badFailures.length === 0, 'no failed network resources: ' + badFailures.join(' | '));
  assert(badLogs.length === 0, 'no browser console errors: ' + badLogs.join(' | '));
  pass('browser hygiene', '0 JS exceptions; 0 failed resources; 0 console errors');
}

try {
  await run();
  console.log('E2E PASS — ' + passCount + ' checks');
} catch (error) {
  mainError = error;
  console.error('E2E FAIL — ' + error.message);
  if (browserHandle) {
    await screenshot('e2e-failure.png');
    try { console.error('Browser exceptions: ' + JSON.stringify(browserHandle.cdp.exceptions)); } catch (e) { /* noop */ }
    try { console.error('Failed requests: ' + JSON.stringify(browserHandle.cdp.failedRequests)); } catch (e) { /* noop */ }
    if (failureScreenshot) console.error('Failure screenshot: ' + failureScreenshot);
  }
} finally {
  try {
    const cleanup = await cleanupE2E(cfg, primary.id, fixturePath);
    if (cleanup.removed.length) console.log('Cleanup removed: ' + cleanup.removed.join(', '));
    if (cleanup.failed.length) {
      console.error('CLEANUP FAILED: ' + cleanup.failed.join('; '));
      if (!mainError) mainError = new Error('E2E temporary assets could not be cleaned up');
    }
  } catch (error) {
    console.error('Cleanup error: ' + error.message);
    if (!mainError) mainError = error;
  }
  if (browserHandle) {
    try { await browserHandle.close(); } catch (error) { /* noop */ }
  }
}
if (mainError) process.exit(1);
process.exit(0);
