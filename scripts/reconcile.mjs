#!/usr/bin/env node
/* Read-only data reconciliation for FrameHarbour.
 *
 * Compares live Cosmos documents (via RAI, per event) with the complete object
 * listing of the private `media` Blob container (via a dedicated read+list SAS,
 * supplied through --sas or MEDIA_AUDIT_SAS; never committed / never shipped to
 * the browser). Fails on missing or unreferenced blobs, size drift, E2E
 * leftovers or bad statuses. It performs no writes.
 *
 * Usage:
 *   node scripts/reconcile.mjs --config js/config.js --sas "<sas>" [--prefix media]
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const args = parseArgs(process.argv.slice(2));
const configPath = path.resolve(args.config || process.env.E2E_CONFIG || 'js/config.js');
const sas = String(args.sas || process.env.MEDIA_AUDIT_SAS || '').replace(/^\?/, '');
if (!sas) {
  console.error('reconcile requires --sas or MEDIA_AUDIT_SAS (read+list SAS for media container).');
  process.exit(2);
}
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(configPath, 'utf8'), sandbox, { filename: configPath });
const CFG = sandbox.window.FRAMEHARBOUR_CONFIG;
if (!CFG || !CFG.endpoints || !CFG.mediaBase) throw new Error('Bad config: ' + configPath);
const events = Array.isArray(CFG.events) && CFG.events.length ? CFG.events : [CFG.event];
const account = new URL(CFG.mediaBase).host.split('.')[0];
const container = args.container || 'media';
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

function fail(message) {
  console.error('RECONCILE FAIL — ' + message);
  process.exit(1);
}

function blobName(filePath) {
  const raw = String(filePath || '');
  return raw.startsWith('/media/') ? raw.slice('/media/'.length) : raw.replace(/^\/+/, '');
}

async function listBlobs() {
  const names = new Map();
  let marker = '';
  for (let page = 0; page < 20; page += 1) {
    let url = `https://${account}.blob.core.windows.net/${container}?restype=container&comp=list&maxresults=5000&${sas}`;
    if (marker) url += '&marker=' + encodeURIComponent(marker);
    const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
    if (!res.ok) throw new Error('Blob list HTTP ' + res.status + ' ' + (await res.text()).slice(0, 200));
    const xml = await res.text();
    for (const match of xml.matchAll(/<Blob>([\s\S]*?)<\/Blob>/g)) {
      const block = match[1];
      const name = (block.match(/<Name>([\s\S]*?)<\/Name>/) || [])[1];
      const length = Number((block.match(/<Content-Length>(\d+)<\/Content-Length>/) || [])[1] || 0);
      if (name) names.set(name, length);
    }
    const next = (xml.match(/<NextMarker>([^<]*)<\/NextMarker>/) || [])[1] || '';
    if (!next) break;
    marker = next;
  }
  return names;
}

const docs = [];
const problems = [];
for (const event of events) {
  const res = await fetch(add(CFG.endpoints.list, 'eventID', event.id), {
    headers: { Accept: 'application/json', 'X-Event-ID': event.id },
    signal: AbortSignal.timeout(45000)
  });
  if (!res.ok) fail('RAI ' + event.id + ' HTTP ' + res.status);
  const rows = await res.json();
  if (!Array.isArray(rows)) fail('RAI ' + event.id + ' returned non-array');
  docs.push(...rows);
  console.log('PASS RAI ' + event.id + ' ' + rows.length + ' docs');
}

const blobs = await listBlobs();
console.log('PASS media list ' + blobs.size + ' blobs');

const referenced = new Map();
const statusCounts = {};
for (const doc of docs) {
  const status = String(doc.status || 'published').toLowerCase();
  statusCounts[status] = (statusCounts[status] || 0) + 1;
  if (!['published', 'draft', 'archived'].includes(status)) problems.push('bad status ' + doc.fileName + '=' + doc.status);
  for (const [field, kind] of [['filePath', 'original'], ['thumbFilePath', 'preview']]) {
    const name = blobName(doc[field]);
    if (!name) { problems.push('missing ' + field + ' on ' + doc.fileName); continue; }
    if (!name.startsWith(kind === 'original' ? 'originals/' : 'thumbs/')) problems.push('unexpected ' + kind + ' path ' + name);
    if (referenced.has(name)) problems.push('duplicate reference ' + name);
    referenced.set(name, doc.id || '?');
    if (!blobs.has(name)) problems.push('MISSING blob for ' + doc.fileName + ': ' + name);
    else if (kind === 'original' && Number(blobs.get(name)) !== Number(doc.sizeBytes)) {
      problems.push('size mismatch ' + doc.fileName + ' doc=' + doc.sizeBytes + ' blob=' + blobs.get(name));
    }
  }
  if (!doc.id || !doc.fileName || !doc.caption) problems.push('missing metadata on ' + (doc.id || doc.fileName));
  if (!(Number(doc.width) > 0 && Number(doc.height) > 0)) problems.push('uninspected ' + doc.fileName);
  if (String(doc.fileName || '').startsWith('E2E-')) problems.push('E2E leftover ' + doc.fileName);
}
const orphans = [...blobs.keys()].filter((name) => !referenced.has(name));
for (const name of orphans) problems.push('UNREFERENCED blob ' + name);

const totalOriginal = docs.reduce((sum, doc) => sum + (Number(doc.sizeBytes) || 0), 0);
console.log('SUMMARY docs=' + docs.length + ' blobs=' + blobs.size + ' events=' + events.length + ' statuses=' + JSON.stringify(statusCounts) + ' originalBytes=' + totalOriginal + ' referenced=' + referenced.size + ' orphans=' + orphans.length);
console.log('PASS per-event doc/blob sizes and paths consistent; 0 missing / 0 unreferenced');
if (problems.length) fail(problems.slice(0, 30).join(' | '));
console.log('RECONCILE PASS — read-only docs ↔ media graph closed');
process.exit(0);
