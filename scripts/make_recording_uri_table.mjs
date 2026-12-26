#!/usr/bin/env node
/* Build a local-only, recording-safe URI table from the live js/config.js.
 *
 * Output: dev/tmp/recording-uri-table.md (gitignored).
 * Shows actual Logic App names, trigger hosts + paths; omits query strings,
 * signatures, SAS and all keys. Never commit the output; never show the raw config.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const configPath = path.join(root, 'js/config.js');
if (!fs.existsSync(configPath)) {
  console.error('FAIL: js/config.js missing (gitignored live config; not in repo).');
  process.exit(1);
}
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(configPath, 'utf8'), sandbox);
const cfg = sandbox.window.FRAMEHARBOUR_CONFIG || {};
const rows = [
  ['IUPS', 'create', 'POST', 'frameharbour-native-iups', 'multipart/form-data; REST path /assets'],
  ['RAI', 'list', 'GET', 'frameharbour-native-rai', 'eventID query; REST path /assets'],
  ['RIPS', 'get', 'GET', 'frameharbour-native-rips', 'X-Event-ID header; REST path /assets/{id}'],
  ['UIPS', 'update', 'PUT', 'frameharbour-native-uips', 'X-Event-ID + optional If-Match; REST path /assets/{id}'],
  ['DIPS', 'delete', 'DELETE', 'frameharbour-native-dips', 'X-Event-ID header; REST path /assets/{id}']
];
const out = [
  '# Recording-safe URI table (LOCAL ONLY — gitignored; do not commit)',
  '',
  'Generated from live `js/config.js` on ' + new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }) + '.',
  '**Query strings/signatures are omitted.** These are actual Logic App trigger hosts + paths, not placeholders.',
  'The omitted query is a signed capability URL: never show it. Live calls prove the signed URL works.',
  '',
  '| Operation | Method | Logic App resource (actual) | Trigger host + path (signed query omitted) | Notes |',
  '|---|---|---|---|---|'
];
for (const [op, key, method, la, note] of rows) {
  const raw = cfg.endpoints && cfg.endpoints[key];
  if (!raw) { console.error('FAIL: missing live endpoint ' + key); process.exit(1); }
  const u = new URL(raw);
  const p = decodeURIComponent(u.pathname);
  out.push(`| **${op}** | \`${method}\` | \`${la}\` | \`https://${u.host}${p}\` | ${note} |`);
}
out.push('', '## Function endpoints (real, no capability query)', '',
  '| Function | Method | URL |', '|---|---|---|');
for (const [name, key, method] of [
  ['Inspector', 'inspectUrl', 'GET'],
  ['Translator', 'translateUrl', 'GET/POST'],
  ['Insights', 'insightsUrl', 'GET/POST'],
  ['QnA', 'qnaUrl', 'GET/POST']
]) {
  if (!cfg[key]) { console.error('FAIL: missing live Function URL ' + key); process.exit(1); }
  const u = new URL(cfg[key]);
  out.push(`| ${name} | \`${method}\` | \`https://${u.host}${u.pathname}\` |`);
}
out.push('', '## What to say on camera', '',
  '- “These are the real Logic Apps and trigger hosts/paths. The query string is a signed capability URL, so I omitted it deliberately — not a placeholder; the live calls prove it works.”',
  '- RAI sends `eventID`; RIPS/UIPS/DIPS send the Cosmos partition key in `X-Event-ID`; DIPS deletes original + preview Blob, then the Cosmos document.',
  '- Never show `js/config.js`, full query strings, signatures, or any key. Never open the Translator base URL as a web page (404 expected).');
const target = path.join(root, 'dev/tmp/recording-uri-table.md');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, out.join('\n') + '\n');
console.log('OK: wrote dev/tmp/recording-uri-table.md (' + (rows.length + 4) + ' rows; query/signatures omitted)');
