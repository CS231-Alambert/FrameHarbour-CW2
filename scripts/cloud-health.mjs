#!/usr/bin/env node
/* Read-only cloud health check for the live FrameHarbour deployment.
 *
 * Usage:
 *   node scripts/cloud-health.mjs [--config path/to/config.js]
 *
 * Checks only read/guard paths: RAI list, RIPS existing/unknown/missing-header,
 * RAI missing eventID. Creates no assets and changes no data. Safe to run in
 * the deploy job after the static site upload and locally before recording.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const argIndex = process.argv.indexOf('--config');
const configPath = path.resolve(root, argIndex >= 0 && process.argv[argIndex + 1] ? process.argv[argIndex + 1] : 'js/config.js');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(configPath, 'utf8'), context);
const CFG = context.window.FRAMEHARBOUR_CONFIG;
const events = Array.isArray(CFG.events) && CFG.events.length ? CFG.events : [CFG.event];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchRetry(url, options = {}, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fetch(url, Object.assign({ signal: AbortSignal.timeout(20000) }, options));
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(1500);
    }
  }
  throw lastError;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function bodyOf(res) {
  const text = await res.text();
  try { return text ? JSON.parse(text) : null; } catch { return text; }
}

const add = (url, key, value) => url + (url.includes('?') ? '&' : '?') + key + '=' + encodeURIComponent(value);

for (const event of events) {
  const eventID = event.id;
  const headers = { 'X-Event-ID': eventID, Accept: 'application/json' };
  const listUrl = add(CFG.endpoints.list, 'eventID', eventID);
  const listRes = await fetchRetry(listUrl, { headers });
  const list = await bodyOf(listRes);
  assert(listRes.status === 200 && Array.isArray(list) && list.length > 0, 'RAI health failed for ' + eventID + ': expected 200 non-empty array, got ' + listRes.status);
  assert(!!list[0].id, 'RAI health (' + eventID + '): first document has no id');
  console.log('PASS health RAI', eventID, listRes.status, list.length, 'docs');

  // Wave 2: read-only continuation pagination (12 per page) must reproduce the
  // same full set with no duplicates and matching X-Page-Count headers.
  let token = '';
  let pages = 0;
  const paged = [];
  do {
    let pageUrl = add(add(CFG.endpoints.list, 'eventID', eventID), 'limit', '12');
    if (token) pageUrl = add(pageUrl, 'continuation', token);
    const pageRes = await fetchRetry(pageUrl, { headers });
    const page = await bodyOf(pageRes);
    assert(pageRes.status === 200 && Array.isArray(page), 'RAI page health failed for ' + eventID + ': status ' + pageRes.status);
    const headerCount = pageRes.headers.get('x-page-count');
    assert(headerCount === String(page.length), 'RAI page health (' + eventID + '): X-Page-Count ' + headerCount + ' != docs ' + page.length);
    paged.push(...page);
    pages += 1;
    token = pageRes.headers.get('x-continuation-token') || '';
    assert(pages < 20, 'RAI page health (' + eventID + '): too many pages / runaway continuation');
  } while (token);
  const unique = new Set(paged.map((item) => item.id));
  assert(paged.length === list.length && unique.size === list.length, 'RAI page health (' + eventID + '): pages did not reproduce the full set (' + paged.length + ' vs ' + list.length + ')');
  console.log('PASS health RAI pagination', eventID, pages, 'pages,', paged.length, 'unique docs');

  const first = list[0];
  const getUrl = CFG.endpoints.get.replace('{id}', encodeURIComponent(first.id));
  const getRes = await fetchRetry(getUrl, { headers });
  const one = await bodyOf(getRes);
  assert(getRes.status === 200 && one && one.id === first.id, 'RIPS health failed for ' + eventID + ': expected 200 matching doc, got ' + getRes.status);
  assert(!!one._etag && getRes.headers.get('etag') === one._etag, 'RIPS health failed (' + eventID + '): ETag header/body mismatch');
  console.log('PASS health RIPS 200 + ETag', eventID);

  const missingRes = await fetchRetry(CFG.endpoints.get.replace('{id}', '00000000-0000-4000-8000-000000000000'), { headers });
  const missing = await bodyOf(missingRes);
  assert(missingRes.status === 404 && missing && missing.error === 'asset not found', 'RIPS health (' + eventID + '): unknown id expected 404 asset not found, got ' + missingRes.status);
  console.log('PASS health RIPS 404', eventID);

  const noHeaderRes = await fetchRetry(getUrl, { headers: { Accept: 'application/json' } });
  const noHeader = await bodyOf(noHeaderRes);
  assert(noHeaderRes.status === 400 && noHeader && noHeader.code === 'missing_event_id', 'RIPS health (' + eventID + '): missing header expected 400 missing_event_id, got ' + noHeaderRes.status);
  console.log('PASS health RIPS missing-header 400', eventID);
}

const raiNoEvent = await fetchRetry(CFG.endpoints.list, { headers: { Accept: 'application/json' } });
const raiNoEventBody = await bodyOf(raiNoEvent);
assert(raiNoEvent.status === 400 && raiNoEventBody && raiNoEventBody.code === 'missing_event_id', 'RAI health: missing eventID expected 400 missing_event_id, got ' + raiNoEvent.status);
console.log('PASS health RAI guard 400');
console.log('CLOUD HEALTH PASS (read-only)');
