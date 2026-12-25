/* Cloud smoke + Wave 1 contract test against the five deployed Logic Apps.
 * Loads js/config.js locally; run only while testing the real deployment.
 *
 * The test never edits or deletes an existing gallery asset. It creates its
 * own temporary asset, exercises the hardened CRUD/validation/ETag contracts,
 * then deletes only that asset.
 */
import fs from 'node:fs';
import vm from 'node:vm';

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../js/config.js', import.meta.url), 'utf8'), context);
const CFG = context.window.FRAMEHARBOUR_CONFIG;
const eventID = CFG.event.id;
const headers = { 'X-Event-ID': eventID, Accept: 'application/json' };
const missingId = '00000000-0000-4000-8000-000000000000';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function fetchRetry(url, options = {}, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fetch(url, Object.assign({ signal: AbortSignal.timeout(30000) }, options));
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        console.log('RETRY', attempt, url.split('/workflows/')[1]?.slice(0, 36) || url, error.cause?.code || error.message);
        await sleep(1500);
      }
    }
  }
  throw lastError;
}

async function json(res) {
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function upload(name, caption, options = {}) {
  const jpeg = fs.readFileSync(new URL('./fixtures/test.jpg', import.meta.url));
  const form = new FormData();
  if (!options.omitFile) form.append('File', new Blob([jpeg], { type: 'image/jpeg' }), name || 'preview.jpg');
  if (!options.omitThumb) form.append('Thumb', new Blob([jpeg], { type: 'image/jpeg' }), 'preview.jpg');
  const fields = {
    fileName: name,
    eventID: options.omitEventID ? undefined : (options.eventID === undefined ? eventID : options.eventID),
    eventName: CFG.event.name,
    eventDate: CFG.event.date,
    userID: CFG.user.id,
    userName: CFG.user.name,
    contentType: 'image/jpeg',
    sizeBytes: String(jpeg.length),
    caption,
  };
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined && v !== null) form.append(k, v);
  }
  const response = await fetchRetry(CFG.endpoints.create, { method: 'POST', body: form });
  return { response, body: await json(response) };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// A missing X-Event-ID guard is evaluated before any connector call. The
// platform occasionally returns a transient non-JSON 400 at the trigger edge;
// retry only when the body is not our explicit missing_event_id contract.
async function assertMissingHeader(url, options, label, allowCodes = ['missing_event_id']) {
  let last = null;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = await fetchRetry(url, options);
    const body = await json(res);
    last = { res, body };
    if (res.status === 400 && body && allowCodes.includes(body.code)) {
      assert(!!res.headers.get('access-control-allow-origin'), label + ' 400 missing CORS');
      return last;
    }
    console.log('RETRY', label, 'edge status', res.status, JSON.stringify(body).slice(0, 120));
    await sleep(1500);
  }
  throw new Error(label + ' expected explicit 400 JSON guard, last=' + JSON.stringify(last && last.body).slice(0, 220));
}

const listUrl = CFG.endpoints.list + (CFG.endpoints.list.includes('?') ? '&' : '?') + 'eventID=' + encodeURIComponent(eventID);
const listRes = await fetchRetry(listUrl, { headers });
const list = await json(listRes);
console.log('RAI', listRes.status, Array.isArray(list) ? list.length : list);
assert(Array.isArray(list), 'RAI did not return an array');
const existingIds = new Set(list.map((item) => item.id));

// --- RAI guard: missing eventID must be 400 JSON/CORS, not 200 [] or 502.
{
  const res = await fetchRetry(CFG.endpoints.list, { headers: { Accept: 'application/json' } });
  const body = await json(res);
  console.log('RAI missing eventID', res.status, body && body.code);
  assert(res.status === 400 && body && body.code === 'missing_event_id', 'RAI missing eventID expected 400 missing_event_id, got ' + res.status);
  assert(res.headers.get('access-control-allow-origin') === CFG.event.origin || !!res.headers.get('access-control-allow-origin'), 'RAI 400 missing CORS');
  assert((res.headers.get('cache-control') || '').includes('no-store'), 'RAI 400 missing no-store');
}

// --- IUPS guard: missing/traversal eventID, empty/overlong fileName, missing fields.
{
  const bad = [
    ['missing eventID', await upload('BAD_MISSING_EVENT.JPG', 'bad', { omitEventID: true }), 400],
    ['traversal eventID', await upload('BAD_TRAVERSAL.JPG', 'bad', { eventID: '../evil' }), 400],
    ['slash eventID', await upload('BAD_SLASH.JPG', 'bad', { eventID: 'a/b' }), 400],
    ['overlong eventID', await upload('BAD_LONG_EVENT.JPG', 'bad', { eventID: 'x'.repeat(65) }), 400],
    ['empty fileName', await upload('', 'bad'), 400],
    ['overlong fileName', await upload('x'.repeat(121), 'bad'), 400],
    ['missing File', await upload('BAD_NO_FILE.JPG', 'bad', { omitFile: true }), 400],
    ['missing Thumb', await upload('BAD_NO_THUMB.JPG', 'bad', { omitThumb: true }), 400],
  ];
  for (const [label, result, expected] of bad) {
    const body = result.body || {};
    console.log('IUPS guard', label, result.response.status, body.code || (body.error || '').slice(0, 70));
    assert(result.response.status === expected, 'IUPS ' + label + ' expected ' + expected + ', got ' + result.response.status);
    assert(body.code === 'invalid_upload', 'IUPS ' + label + ' expected invalid_upload code');
    assert(!!result.response.headers.get('access-control-allow-origin'), 'IUPS ' + label + ' missing CORS');
  }
  // The invalid attempts must not have created any documents in the partition.
  const afterBad = await json(await fetchRetry(listUrl, { headers }));
  assert(Array.isArray(afterBad) && afterBad.length === list.length, 'IUPS invalid uploads changed the gallery count');
}

const createdUpload = await upload('LOGIC_TEST.JPG', 'logic upload');
console.log('IUPS', createdUpload.response.status, createdUpload.body && createdUpload.body.id);
assert(createdUpload.response.status === 201 && createdUpload.body && createdUpload.body.id, 'IUPS failed');
const asset = createdUpload.body;
assert(asset.thumbPath && asset.thumbPath.includes('/media/thumbs/'), 'IUPS did not store a separate thumbs/ preview');
assert(asset.thumbFilePath && asset.thumbFilePath.startsWith('/media/thumbs/'), 'IUPS did not record thumbFilePath');
assert(asset._etag, 'IUPS 201 did not return _etag');
const location = createdUpload.response.headers.get('location') || '';
assert(location.includes('#asset=' + encodeURIComponent(asset.id)), 'IUPS 201 Location missing deep link, got ' + location);
console.log('THUMB', asset.thumbFilePath);

const getUrl = CFG.endpoints.get.replace('{id}', encodeURIComponent(asset.id));
const updateUrl = CFG.endpoints.update.replace('{id}', encodeURIComponent(asset.id));
const deleteUrl = CFG.endpoints.delete.replace('{id}', encodeURIComponent(asset.id));

// --- RIPS: 200 + ETag + no-store; 400 when header missing; 404 unknown; 502 classification.
{
  const getRes = await fetchRetry(getUrl, { headers });
  const one = await json(getRes);
  console.log('RIPS', getRes.status, one && one.id, 'etag', getRes.headers.get('etag'));
  assert(getRes.status === 200 && one && one.id === asset.id, 'RIPS failed');
  assert(one._etag && getRes.headers.get('etag') === one._etag, 'RIPS ETag header/body mismatch');
  assert((getRes.headers.get('cache-control') || '').includes('no-store'), 'RIPS missing no-store');
  assert((getRes.headers.get('access-control-expose-headers') || '').toLowerCase().includes('etag'), 'RIPS missing expose ETag');

  const noHeader = await assertMissingHeader(getUrl, { headers: { Accept: 'application/json' } }, 'RIPS missing X-Event-ID');
  console.log('RIPS missing X-Event-ID', noHeader.res.status, noHeader.body && noHeader.body.code);
}

// --- UIPS: allowlist + validation + ETag preconditions.
let current = await json(await fetchRetry(getUrl, { headers }));
const originalEtag = current._etag;

// Protected fields are rejected and never written.
{
  const res = await fetchRetry(updateUrl, {
    method: 'PUT',
    headers: Object.assign({ 'Content-Type': 'application/json', 'If-Match': originalEtag }, headers),
    body: JSON.stringify({ caption: 'tampered', filePath: '/media/originals/evt-cw2-demo/another-asset.jpg' }),
  });
  const body = await json(res);
  console.log('UIPS protected field', res.status, body && body.code);
  assert(res.status === 400 && body && body.code === 'invalid_update', 'UIPS protected field expected 400 invalid_update, got ' + res.status);
  assert(!!res.headers.get('access-control-allow-origin'), 'UIPS 400 missing CORS');
  const after = await json(await fetchRetry(getUrl, { headers }));
  assert(after.filePath === asset.filePath, 'UIPS protected field changed filePath');
  assert(after.caption === asset.caption, 'UIPS protected-field attempt changed caption');
  assert(after._etag === originalEtag, 'UIPS protected-field attempt changed ETag');
}

// Invalid values are rejected.
{
  for (const [label, payload] of [
    ['invalid status', { status: 'deleted' }],
    ['empty fileName', { fileName: '' }],
    ['overlong caption', { caption: 'x'.repeat(181) }],
    ['overlong fileName', { fileName: 'x'.repeat(121) }],
  ]) {
    const res = await fetchRetry(updateUrl, {
      method: 'PUT',
      headers: Object.assign({ 'Content-Type': 'application/json', 'If-Match': originalEtag }, headers),
      body: JSON.stringify(payload),
    });
    const body = await json(res);
    console.log('UIPS invalid', label, res.status, body && body.code);
    assert(res.status === 400 && body && body.code === 'invalid_update', 'UIPS invalid ' + label + ' expected 400');
  }
}

// Valid conditional update returns the new ETag and keeps immutable fields intact.
let updated;
{
  const res = await fetchRetry(updateUrl, {
    method: 'PUT',
    headers: Object.assign({ 'Content-Type': 'application/json', 'If-Match': originalEtag }, headers),
    body: JSON.stringify({ fileName: asset.fileName, caption: asset.caption + ' / logic test', status: 'published' }),
  });
  updated = await json(res);
  console.log('UIPS', res.status, updated && updated.caption, 'etag changed', updated && updated._etag !== originalEtag);
  assert(res.status === 200, 'UIPS expected 200, got ' + res.status);
  assert(updated.caption === asset.caption + ' / logic test', 'UIPS did not update caption');
  assert(updated._etag && updated._etag !== originalEtag, 'UIPS did not rotate ETag');
  assert(res.headers.get('etag') === updated._etag, 'UIPS response ETag header mismatch');
  assert(updated.filePath === asset.filePath && updated.eventID === eventID && updated.uploadedAt === asset.uploadedAt, 'UIPS changed protected fields');
  assert(updated.updatedAt, 'UIPS did not write updatedAt');
  assert((res.headers.get('cache-control') || '').includes('no-store'), 'UIPS success missing no-store');
}

// Stale ETag -> 412 and no overwrite; generic missing If-Match still works for old clients.
{
  const staleRes = await fetchRetry(updateUrl, {
    method: 'PUT',
    headers: Object.assign({ 'Content-Type': 'application/json', 'If-Match': originalEtag }, headers),
    body: JSON.stringify({ caption: 'stale should not persist' }),
  });
  const staleBody = await json(staleRes);
  console.log('UIPS stale If-Match', staleRes.status, staleBody && staleBody.code);
  assert(staleRes.status === 412 && staleBody && staleBody.code === 'stale_etag', 'UIPS stale ETag expected 412 stale_etag, got ' + staleRes.status);
  assert(!!staleRes.headers.get('access-control-allow-origin'), 'UIPS 412 missing CORS');
  const after = await json(await fetchRetry(getUrl, { headers }));
  assert(after.caption === updated.caption && after._etag === updated._etag, 'UIPS stale update changed the document');

  const legacyRes = await fetchRetry(updateUrl, {
    method: 'PUT',
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
    body: JSON.stringify({ caption: 'legacy client no etag' }),
  });
  const legacy = await json(legacyRes);
  console.log('UIPS no If-Match (legacy client)', legacyRes.status, legacy && legacy.caption);
  assert(legacyRes.status === 200 && legacy && legacy.caption === 'legacy client no etag', 'UIPS legacy no-etag update failed');
  current = legacy;
}

// --- DIPS: missing header -> 400, missing asset -> 404, valid delete -> 204.
{
  const noHeader = await assertMissingHeader(deleteUrl, { method: 'DELETE', headers: { Accept: 'application/json' } }, 'DIPS missing X-Event-ID');
  console.log('DIPS missing X-Event-ID', noHeader.res.status, noHeader.body && noHeader.body.code);
  const stillThere = await json(await fetchRetry(getUrl, { headers }));
  assert(stillThere && stillThere.id === asset.id, 'DIPS missing-header request deleted the asset');
}

const deleteRes = await fetchRetry(deleteUrl, { method: 'DELETE', headers });
console.log('DIPS', asset.id, deleteRes.status);
assert(deleteRes.status === 204, 'DIPS failed: ' + deleteRes.status);

const afterRes = await fetchRetry(listUrl, { headers });
const after = await json(afterRes);
const remainingIds = new Set(Array.isArray(after) ? after.map((item) => item.id) : []);
assert(!remainingIds.has(asset.id), 'DIPS left the test asset in RAI');
const missingExisting = [...existingIds].filter((id) => !remainingIds.has(id));
assert(!missingExisting.length, 'Cloud test changed existing gallery assets');
console.log('RAI after delete', afterRes.status, remainingIds.size);

// Negative-path contract: a nonexistent asset must return 404, not 502.
{
  const missingGet = await fetchRetry(CFG.endpoints.get.replace('{id}', missingId), { headers });
  assert(missingGet.status === 404, 'RIPS missing asset expected 404, got ' + missingGet.status);
  const missingUpdate = await fetchRetry(CFG.endpoints.update.replace('{id}', missingId), {
    method: 'PUT',
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
    body: JSON.stringify({ caption: 'should not exist' }),
  });
  assert(missingUpdate.status === 404, 'UIPS missing asset expected 404, got ' + missingUpdate.status);
  const missingDelete = await fetchRetry(CFG.endpoints.delete.replace('{id}', missingId), { method: 'DELETE', headers });
  assert(missingDelete.status === 404, 'DIPS missing asset expected 404, got ' + missingDelete.status);
  console.log('404 contract RIPS/UIPS/DIPS PASS');
}
console.log('CLOUD LOGIC APPS PASS (Wave 1: guards, allowlist, ETag/412, 404)');
