/* CRUD smoke test for the local mock API.
 *
 *   node dev/mock-server.mjs            # terminal 1
 *   node tests/smoke.mjs                # terminal 2
 *
 * Uses tests/fixtures/test.jpg and a unique event ID. It does not touch Azure
 * and must not be presented as CW2 evidence.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE_URL || 'http://localhost:7071';
const JPEG = process.env.TEST_JPEG || path.join(__dirname, 'fixtures', 'test.jpg');
const EVENT = 'evt-smoke-' + Date.now();

if (!fs.existsSync(JPEG)) {
  console.error('Missing test JPEG:', JPEG);
  console.error('Create one or set TEST_JPEG to a real .jpg file.');
  process.exit(1);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(response) {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function main() {
  const jpeg = fs.readFileSync(JPEG);
  const form = new FormData();
  form.append('File', new Blob([jpeg], { type: 'image/jpeg' }), 'SMOKE_001.JPG');
  form.append('fileName', 'SMOKE_001.JPG');
  form.append('eventID', EVENT);
  form.append('eventName', 'FrameHarbour smoke event');
  form.append('eventDate', '2026-01-01');
  form.append('userID', 'smoke-user');
  form.append('userName', 'Smoke user');
  form.append('contentType', 'image/jpeg');
  form.append('sizeBytes', String(jpeg.length));
  form.append('caption', 'smoke upload');

  const createdResponse = await fetch(BASE + '/api/assets', {
    method: 'POST',
    body: form,
    headers: { 'X-Event-ID': EVENT }
  });
  assert(createdResponse.status === 201, 'IUPS expected 201, got ' + createdResponse.status);
  const created = await readJson(createdResponse);
  assert(created.id, 'IUPS returned no id');
  assert(created.eventID === EVENT, 'IUPS wrong eventID');
  console.log('PASS IUPS 201', created.id);

  const listResponse = await fetch(BASE + '/api/assets?eventID=' + encodeURIComponent(EVENT));
  assert(listResponse.status === 200, 'RAI expected 200, got ' + listResponse.status);
  const list = await readJson(listResponse);
  assert(Array.isArray(list) && list.some((a) => a.id === created.id), 'RAI did not return the new asset');
  console.log('PASS RAI 200', list.length, 'asset(s)');

  const oneResponse = await fetch(BASE + '/api/assets/' + encodeURIComponent(created.id), {
    headers: { 'X-Event-ID': EVENT }
  });
  assert(oneResponse.status === 200, 'RIPS expected 200, got ' + oneResponse.status);
  const one = await readJson(oneResponse);
  assert(one.id === created.id, 'RIPS returned the wrong document');
  console.log('PASS RIPS 200', one.fileName);

  const updateResponse = await fetch(BASE + '/api/assets/' + encodeURIComponent(created.id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Event-ID': EVENT },
    body: JSON.stringify({ fileName: 'SMOKE_001.JPG', caption: 'smoke updated', status: 'published' })
  });
  assert(updateResponse.status === 200, 'UIPS expected 200, got ' + updateResponse.status);
  const updated = await readJson(updateResponse);
  assert(updated.caption === 'smoke updated', 'UIPS did not update caption');
  console.log('PASS UIPS 200');

  const deleteResponse = await fetch(BASE + '/api/assets/' + encodeURIComponent(created.id), {
    method: 'DELETE',
    headers: { 'X-Event-ID': EVENT }
  });
  assert(deleteResponse.status === 204, 'DIPS expected 204, got ' + deleteResponse.status);
  console.log('PASS DIPS 204');

  const missingResponse = await fetch(BASE + '/api/assets/' + encodeURIComponent(created.id), {
    headers: { 'X-Event-ID': EVENT }
  });
  assert(missingResponse.status === 404, 'RIPS after delete expected 404, got ' + missingResponse.status);
  console.log('PASS RIPS after delete 404');
  console.log('ALL MOCK CRUD CHECKS PASSED');
}

main().catch((error) => {
  console.error('SMOKE FAILED:', error.message);
  process.exit(1);
});
