#!/usr/bin/env node
/* Read-only burst/latency probe for FrameHarbour (no writes).
 *
 * Samples RAI (list) and RIPS (get) against the live Logic Apps with bounded
 * concurrency. This is a small synthetic probe, not a full soak/load test:
 * it documents current cold/warm latency and error rate for the read paths.
 *
 * Usage:
 *   node scripts/load-test.mjs --config js/config.js --requests 60 --concurrency 6
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const args = parseArgs(process.argv.slice(2));
const configPath = path.resolve(args.config || process.env.E2E_CONFIG || 'js/config.js');
const total = Math.max(8, Number(args.requests) || 60);
const concurrency = Math.max(1, Math.min(20, Number(args.concurrency) || 6));
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(configPath, 'utf8'), sandbox, { filename: configPath });
const CFG = sandbox.window.FRAMEHARBOUR_CONFIG;
const events = Array.isArray(CFG.events) && CFG.events.length ? CFG.events : [CFG.event];
const event = events[0];
const headers = { Accept: 'application/json', 'X-Event-ID': event.id };
const add = (url, key, value) => url + (url.includes('?') ? '&' : '?') + encodeURIComponent(key) + '=' + encodeURIComponent(value);

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith('--')) continue;
    const key = argv[i].slice(2);
    if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
    else out[key] = true;
  }
  return out;
}

const listUrl = add(CFG.endpoints.list, 'eventID', event.id);
const initial = await fetch(listUrl, { headers, signal: AbortSignal.timeout(45000) });
if (!initial.ok) throw new Error('Initial RAI HTTP ' + initial.status);
const assets = await initial.json();
if (!Array.isArray(assets) || !assets.length) throw new Error('No assets from RAI');
const getUrl = CFG.endpoints.get.replace('{id}', encodeURIComponent(assets[0].id));

const tasks = [];
for (let i = 0; i < total; i += 1) {
  const kind = i % 10 < 7 ? 'RAI' : 'RIPS';
  tasks.push({ index: i, kind, url: kind === 'RAI' ? listUrl : getUrl });
}

const results = [];
let cursor = 0;
async function worker() {
  while (cursor < tasks.length) {
    const task = tasks[cursor++];
    const started = performance.now();
    let status = 0;
    try {
      const res = await fetch(task.url, { headers, signal: AbortSignal.timeout(45000) });
      status = res.status;
      await res.arrayBuffer();
    } catch (error) {
      status = 0;
    }
    const ms = performance.now() - started;
    results.push({ kind: task.kind, status, ms });
  }
}
const benchStart = performance.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const elapsed = (performance.now() - benchStart) / 1000;

function pct(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}
const ok = results.filter((r) => r.status >= 200 && r.status < 300);
const bad = results.filter((r) => r.status < 200 || r.status >= 300);
for (const kind of ['RAI', 'RIPS']) {
  const times = results.filter((r) => r.kind === kind).map((r) => r.ms);
  console.log(`PASS load ${kind} n=${times.length} p50=${pct(times, 50).toFixed(0)}ms p95=${pct(times, 95).toFixed(0)}ms max=${Math.max(...times, 0).toFixed(0)}ms errors=${bad.filter((r) => r.kind === kind).length}`);
}
console.log(`SUMMARY read-only load: requests=${total} concurrency=${concurrency} elapsed=${elapsed.toFixed(2)}s throughput=${(total / elapsed).toFixed(1)} req/s success=${ok.length}/${results.length} p50=${pct(results.map((r) => r.ms), 50).toFixed(0)}ms p95=${pct(results.map((r) => r.ms), 95).toFixed(0)}ms`);
if (bad.length) {
  console.error('LOAD FAIL — non-2xx: ' + JSON.stringify(bad.slice(0, 5)));
  process.exit(1);
}
console.log('LOAD PASS (read-only synthetic probe; not a capacity certification)');
