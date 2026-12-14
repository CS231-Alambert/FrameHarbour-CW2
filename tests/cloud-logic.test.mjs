/* Cloud smoke test against the five deployed Logic Apps.
 * Loads js/config.js locally; run only while testing the real deployment.
 */
import fs from 'node:fs';
import vm from 'node:vm';

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../js/config.js', import.meta.url), 'utf8'), context);
const CFG = context.window.FRAMEHARBOUR_CONFIG;
const eventID = CFG.event.id;
const headers = { 'X-Event-ID': eventID, Accept: 'application/json' };

async function json(res) {
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function upload(name, caption) {
  const jpeg = fs.readFileSync(new URL('./fixtures/test.jpg', import.meta.url));
  const form = new FormData();
  form.append('File', new Blob([jpeg], { type: 'image/jpeg' }), name);
  for (const [k, v] of Object.entries({
    fileName: name,
    eventID,
    eventName: CFG.event.name,
    eventDate: CFG.event.date,
    userID: CFG.user.id,
    userName: CFG.user.name,
    contentType: 'image/jpeg',
    sizeBytes: String(jpeg.length),
    caption
  })) form.append(k, v);
  const response = await fetch(CFG.endpoints.create, { method: 'POST', body: form });
  return { response, body: await json(response) };
}

const listUrl = CFG.endpoints.list + (CFG.endpoints.list.includes('?') ? '&' : '?') + 'eventID=' + encodeURIComponent(eventID);
let asset;
const listRes = await fetch(listUrl, { headers });
let list = await json(listRes);
console.log('RAI', listRes.status, Array.isArray(list) ? list.length : list);
if (!Array.isArray(list)) throw new Error('RAI did not return an array');

let firstUpload;
if (!list.length) {
  firstUpload = await upload('LOGIC_SEED.JPG', 'seed for cloud test');
  console.log('IUPS seed', firstUpload.response.status, firstUpload.body && firstUpload.body.id);
  if (firstUpload.response.status !== 201) throw new Error('IUPS seed failed');
  asset = firstUpload.body;
} else {
  asset = list[0];
}

const getUrl = CFG.endpoints.get.replace('{id}', encodeURIComponent(asset.id));
const getRes = await fetch(getUrl, { headers });
const one = await json(getRes);
console.log('RIPS', getRes.status, one && one.id);
if (getRes.status !== 200 || !one || one.id !== asset.id) throw new Error('RIPS failed');

const updateUrl = CFG.endpoints.update.replace('{id}', encodeURIComponent(asset.id));
const updateRes = await fetch(updateUrl, {
  method: 'PUT',
  headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
  body: JSON.stringify({ fileName: asset.fileName, caption: asset.caption + ' / logic test', status: 'published' })
});
const updated = await json(updateRes);
console.log('UIPS', updateRes.status, updated && updated.caption);
if (updateRes.status !== 200) throw new Error('UIPS failed');

const createdUpload = await upload('LOGIC_TEST.JPG', 'logic upload');
console.log('IUPS', createdUpload.response.status, createdUpload.body && createdUpload.body.id);
if (createdUpload.response.status !== 201 || !createdUpload.body || !createdUpload.body.id) throw new Error('IUPS failed');

for (const toDelete of [createdUpload.body, firstUpload && firstUpload.body].filter(Boolean)) {
  const deleteUrl = CFG.endpoints.delete.replace('{id}', encodeURIComponent(toDelete.id));
  const deleteRes = await fetch(deleteUrl, { method: 'DELETE', headers });
  console.log('DIPS', toDelete.id, deleteRes.status);
  if (deleteRes.status !== 204) throw new Error('DIPS failed');
}
console.log('CLOUD LOGIC APPS PASS');
