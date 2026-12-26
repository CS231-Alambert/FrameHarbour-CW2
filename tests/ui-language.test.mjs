/* Runtime UI/copy/log language audit.
 * The video is English and the app must not show Chinese prompts or emit
 * Chinese log text. Docs may contain Chinese planning notes; runtime files,
 * Function messages, FAQ content and test logs must not.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'index.html',
  'css/styles.css',
  'js/app.js',
  'js/config.js',
  'js/config.example.js',
  'js/config.local.example.js',
  'faq/frameharbour-faq.json',
  'dev/mock-server.mjs',
  'scripts/e2e-live.mjs',
  'scripts/cloud-health.mjs',
  'scripts/reconcile.mjs',
  'scripts/load-test.mjs'
];
for (const dir of ['functions/inspect', 'functions/translate', 'functions/insights', 'functions/qna']) {
  files.push(path.join(dir, 'index.js'));
}
const cjk = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const failures = [];
for (const relative of files) {
  const full = path.join(root, relative);
  if (!fs.existsSync(full)) continue;
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    if (cjk.test(line)) failures.push(relative + ':' + (index + 1));
  });
}
if (failures.length) {
  console.error('Chinese text found in runtime copy/logs:', failures.join(', '));
  process.exit(1);
}
console.log('PASS UI/log language audit — no Chinese characters in runtime UI, Function copy, FAQ or logs');
