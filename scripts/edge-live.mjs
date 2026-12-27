#!/usr/bin/env node
/* FrameHarbour live edge-case checks (manual `npm run test:edge`).
 *
 * Exercises the real live Azure Functions / Logic Apps / Cosmos / Blob with
 * negative + boundary cases: API validation, Translator 4 languages, Insights
 * guards, QnA prototype answer, PDF multi-language/published-only/no-Demo,
 * temp asset CRUD + stale ETag + UIPS field allowlist + Inspector + no-op
 * activity skip + DIPS cleanup. Temp asset is TEST-EDGE-<ts>.jpg and is always
 * removed in finally. No seeded asset is edited/deleted; no activity for the
 * temp asset is created (no-op probe only). Not part of CI E2E; safe to rerun.
 *
 * Usage: node --dns-result-order=ipv4first scripts/edge-live.mjs --config js/config.js
 */
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) { out[argv[i].slice(2)] = argv[i + 1]; i += 1; }
  }
  return out;
}
const args = parseArgs(process.argv.slice(2));
const cfgPath = args.config || 'js/config.js';
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(cfgPath, 'utf8'), sandbox);
const C = sandbox.window.FRAMEHARBOUR_CONFIG;
const base = (u) => String(u).replace(/\/+$/, '');
const ev = C.event || C.events[0];
const ev2 = (C.events || []).find(e => e.id !== ev.id);
const fixture = fs.readFileSync('tests/fixtures/test.jpg');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let passCount = 0;
const failures = [];
function pass(name, detail = '') { passCount += 1; console.log('PASS ' + name + (detail ? ' - ' + detail : '')); }
function check(name, cond, detail = '') { if (cond) pass(name); else { failures.push(name + (detail ? ': ' + detail : '')); console.log('FAIL ' + name + (detail ? ' - ' + detail : '')); } }
function assert(name, cond, detail = '') { check(name, cond, detail); if (!cond) throw new Error('ASSERT: ' + name + ' - ' + detail); }

async function fetchRetry(url, options = {}, tries = 4) {
  let last;
  for (let i = 0; i < tries; i += 1) {
    try { const r = await fetch(url, options); if (r.status === 401 || r.status === 429 || r.status >= 500) { last = r; await sleep(700 * (i + 1)); continue; } return r; }
    catch (e) { last = e; await sleep(700 * (i + 1)); }
  }
  if (last && last.status) return last;
  throw last;
}
const raiUrl = C.endpoints.list + (C.endpoints.list.includes('?') ? '&' : '?') + 'eventID=' + encodeURIComponent(ev.id);
async function rai(eventID = ev.id) {
  const u = C.endpoints.list + (C.endpoints.list.includes('?') ? '&' : '?') + 'eventID=' + encodeURIComponent(eventID);
  const r = await fetchRetry(u, { headers: { Accept: 'application/json', 'X-Event-ID': eventID }, signal: AbortSignal.timeout(30000) });
  const j = await r.json(); return Array.isArray(j) ? j : (j.documents || []);
}
async function rips(id, eventID = ev.id) {
  const r = await fetchRetry(C.endpoints.get.replace('{id}', encodeURIComponent(id)), { headers: { Accept: 'application/json', 'X-Event-ID': eventID }, signal: AbortSignal.timeout(30000) });
  let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch {}
  return { status: r.status, doc: j };
}
function mediaUrl(path) {
  let u = String(path || '');
  if (!/^https?:\/\//i.test(u)) u = base(C.mediaBase) + '/' + u.replace(/^\/+/, '');
  if (C.mediaSas && u.indexOf('?') === -1) u += '?' + String(C.mediaSas).replace(/^\?/, '');
  return u;
}
const activityBase = String(C.activityUrl || C.inspectUrl).replace(/\/inspect\/?(\?.*)?$/i, '/activity');
const reportBase = String(C.reportUrl || C.inspectUrl).replace(/\/inspect\/?(\?.*)?$/i, '/report');
async function activityGet(assetID, eventID = ev.id) {
  const r = await fetchRetry(activityBase + '?assetID=' + encodeURIComponent(assetID) + '&eventID=' + encodeURIComponent(eventID), { signal: AbortSignal.timeout(45000) });
  let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch {}
  return { status: r.status, json: j, text: t };
}
async function activityPost(body) {
  return fetchRetry(activityBase, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
}
async function report(assetID, eventID = ev.id, lang = 'ga') {
  const r = await fetchRetry(reportBase + '?assetID=' + encodeURIComponent(assetID) + '&eventID=' + encodeURIComponent(eventID) + '&lang=' + encodeURIComponent(lang), { headers: { Accept: 'application/pdf' }, signal: AbortSignal.timeout(120000) }, 2);
  const buf = Buffer.from(await r.arrayBuffer());
  let text = '';
  const raw = buf.toString('latin1'); let i = 0;
  while ((i = raw.indexOf('stream', i)) >= 0) {
    const s = raw.indexOf('\n', i); const e = raw.indexOf('endstream', s); if (s < 0 || e < 0) break;
    let ch = buf.subarray(s + 1, e);
    if (ch[ch.length - 1] === 10) ch = ch.subarray(0, ch.length - 1);
    if (ch[ch.length - 1] === 13) ch = ch.subarray(0, ch.length - 1);
    try { text += zlib.inflateSync(ch).toString('latin1').replace(/<([0-9A-Fa-f]{2,})>/g, (m, h) => Buffer.from(h, 'hex').toString('latin1')); } catch {}
    i = e + 9;
  }
  return { status: r.status, type: r.headers.get('content-type') || '', buf, text };
}
function snapshot(doc) {
  const o = {}; for (const f of ['fileName', 'caption', 'status', 'width', 'height', 'sizeBytes', 'contentType']) if (doc && doc[f] !== undefined) o[f] = doc[f]; return o;
}

// ====================================================================== start
try {
  const start = await rai();
  const startConf = await rai(ev2.id);
  console.log('start counts', ev.id, start.length, ev2.id, startConf.length);
  assert('baseline 51 demo assets', start.length === 51, 'got ' + start.length);
  assert('baseline 8 conference assets', startConf.length === 8, 'got ' + startConf.length);
  assert('baseline 51 inspected', start.filter(a => a.width && a.height).length === 51, 'got ' + start.filter(a => a.width && a.height).length);
  assert('baseline statuses 48/2/1', JSON.stringify([start.filter(a => a.status === 'published').length, start.filter(a => a.status === 'draft').length, start.filter(a => a.status === 'archived').length]) === JSON.stringify([48, 2, 1]), 'got ' + JSON.stringify(start.map(a => a.status)));
  assert('no Demo in captions/eventNames', start.every(a => !/Demo/.test(a.caption || '') && !/Demo/.test(a.eventName || '')), 'found Demo');
  const a51 = start.find(a => a.fileName === '51-aisle-lights.jpg');
  const draft = start.find(a => a.fileName === '04-holding-hands.jpg');
  assert('51-aisle and draft present', !!(a51 && draft));

  // ---- RIPS / RAI boundary
  const missing = await rips('00000000-0000-4000-8000-000000000000');
  check('RIPS missing id → 404', missing.status === 404, 'got ' + missing.status);
  const wrongEvent = await rips(a51.id, ev2.id);
  check('RIPS wrong X-Event-ID → 404', wrongEvent.status === 404, 'got ' + wrongEvent.status);
  const r51 = await rips(a51.id);
  check('RIPS 51 canonical 2400×3600', r51.status === 200 && r51.doc.width === 2400 && r51.doc.height === 3600, 'status ' + r51.status);

  // ---- Inspector boundaries
  async function inspectUrl(url) {
    try { const r = await fetchRetry(C.inspectUrl + '?url=' + encodeURIComponent(url), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(45000) }); return { status: r.status, json: await r.json() }; }
    catch (e) { return { status: 0, error: String(e) }; }
  }
  const insMissing = await inspectUrl('');
  check('Inspector missing url → 400', insMissing.status === 400, 'got ' + insMissing.status);
  const insBadHost = await inspectUrl('https://example.com/not-allowed.jpg');
  check('Inspector disallowed non-blob host → 400', insBadHost.status === 400, 'got ' + insBadHost.status);
  const insOtherBlob = await inspectUrl('https://some-other-account.blob.core.windows.net/media/originals/x.jpg');
  check('Inspector other blob account rejected when ALLOWED_MEDIA_HOST set → 400', insOtherBlob.status === 400, 'got ' + insOtherBlob.status);
  const insGood = await inspectUrl(mediaUrl(r51.doc.fileLocator || r51.doc.filePath));
  check('Inspector real JPEG SOF → 2400×3600', insGood.status === 200 && insGood.json.width === 2400 && insGood.json.height === 3600 && /image\/jpeg/.test(insGood.json.contentType || ''), JSON.stringify(insGood.json).slice(0, 120));

  // ---- PDF report boundaries + multi-language
  const repMissing = await fetchRetry(reportBase, { signal: AbortSignal.timeout(30000) });
  check('Report missing params → 400', repMissing.status === 400, 'got ' + repMissing.status);
  const repBadLang = await report(a51.id, ev.id, 'xx');
  check('Report invalid lang → 400', repBadLang.status === 400, 'got ' + repBadLang.status);
  const repDraft = await report(draft.id);
  check('Report draft → 403 no PDF', repDraft.status === 403 && !repDraft.buf.slice(0, 5).toString().startsWith('%PDF'), 'got ' + repDraft.status + ' ' + repDraft.buf.length);
  const rep404 = await report('00000000-0000-4000-8000-000000000000');
  check('Report missing asset → 404', rep404.status === 404, 'got ' + rep404.status);
  const repGa = await report(a51.id, ev.id, 'ga');
  assert('Report ga → 200 PDF 2 pages /DCTDecode', repGa.status === 200 && repGa.type.includes('application/pdf') && repGa.buf.slice(0, 5).toString() === '%PDF-' && repGa.buf.includes(Buffer.from('/DCTDecode')) && repGa.buf.includes(Buffer.from('/Count 2')), 'status ' + repGa.status + ' bytes ' + repGa.buf.length);
  assert('Report ga real Irish + insights', /soilse órga/i.test(repGa.text) && /ag lonrú/i.test(repGa.text) && repGa.text.includes('golden aisle lights') && repGa.text.includes('Sentiment: neutral'), 'missing Irish/insights');
  assert('Report has no Demo / no 00:00 / correct clean event', !repGa.text.includes('Demo') && !repGa.text.includes('00:00') && repGa.text.includes('Harbour Wedding') && repGa.text.includes('20 Nov 2026'), 'unexpected wording');
  assert('Report prototype provenance', repGa.text.includes('Prototype report') && repGa.text.includes('licensed Unsplash') && repGa.text.includes('not client work'), 'missing provenance');
  for (const [lang, label] of [['fr', 'French'], ['es', 'Spanish'], ['cy', 'Welsh']]) {
    const r = await report(a51.id, ev.id, lang);
    check('Report ' + lang + ' → 200 PDF + ' + label + ' section', r.status === 200 && r.buf.includes(Buffer.from('%PDF-')) && r.text.includes(label) && !/Translation unavailable/.test(r.text), 'status ' + r.status + ' bytes ' + r.buf.length);
  }
  const rep41 = await report(start.find(a => a.fileName === '41-sunset-kiss.jpg').id, ev.id, 'ga');
  check('Report re-seeded 41 → 200 clean caption no Demo', rep41.status === 200 && /sunset kiss by the trees/i.test(rep41.text) && !/Demo/.test(rep41.text) && rep41.text.includes('Harbour Wedding'), 'status ' + rep41.status);

  // ---- Activity validation (no writes)
  const actMissing = await activityGet('', '');
  check('Activity missing params → 400', actMissing.status === 400, 'got ' + actMissing.status);
  const actBadId = await activityGet('../evil', ev.id);
  check('Activity unsafe assetID → 400', actBadId.status === 400, 'got ' + actBadId.status);
  const opt = await fetchRetry(activityBase, { method: 'OPTIONS' });
  check('Activity OPTIONS → 204', opt.status === 204, 'got ' + opt.status);
  const postBadAction = await activityPost({ assetID: 'activity-validation-only', eventID: ev.id, action: 'hack', before: null, after: null, actor: { id: 'x', name: 'x' } });
  check('Activity invalid action → 400', postBadAction.status === 400, 'got ' + postBadAction.status);
  const huge = await activityPost({ assetID: 'activity-validation-only', eventID: ev.id, action: 'upload', before: null, after: { caption: 'x'.repeat(40000) }, actor: { id: 'x', name: 'x' } });
  check('Activity oversized body → 413/400', huge.status === 413 || huge.status === 400, 'got ' + huge.status);

  // ---- Translator (4 languages + guards)
  async function translate(text, to) {
    const u = base(C.translateUrl) + '?text=' + encodeURIComponent(text) + '&to=' + encodeURIComponent(to);
    const r = await fetchRetry(u, { signal: AbortSignal.timeout(45000) });
    let j = null; try { j = await r.json(); } catch {}
    return { status: r.status, json: j };
  }
  for (const [lang, sample] of [['ga', 'golden aisle lights glowing at dusk'], ['fr', 'golden aisle lights glowing at dusk'], ['es', 'golden aisle lights glowing at dusk'], ['cy', 'golden aisle lights glowing at dusk']]) {
    const t = await translate(sample, lang);
    check('Translator ' + lang + ' → 200 non-empty', t.status === 200 && t.json && typeof (t.json.translatedText || t.json.translation || t.json.text) === 'string' && (t.json.translatedText || t.json.translation || t.json.text).length > 3, 'status ' + t.status + ' ' + JSON.stringify(t.json).slice(0, 100));
  }
  const trEmpty = await translate('', 'ga');
  check('Translator empty text → 400', trEmpty.status === 400, 'got ' + trEmpty.status);
  const trLong = await translate('a'.repeat(181), 'ga');
  check('Translator >180 chars → 400', trLong.status === 400, 'got ' + trLong.status);

  // ---- Insights guards
  async function insights(text) {
    const u = base(C.insightsUrl) + '?text=' + encodeURIComponent(text) + '&language=en';
    const r = await fetchRetry(u, { signal: AbortSignal.timeout(45000) });
    let j = null; try { j = await r.json(); } catch {}
    return { status: r.status, json: j };
  }
  const inGood = await insights(a51.caption || 'golden aisle lights glowing at dusk');
  check('Insights real caption → key phrases + neutral', inGood.status === 200 && Array.isArray(inGood.json.keyPhrases) && inGood.json.keyPhrases.length >= 1 && inGood.json.sentiment === 'neutral', JSON.stringify(inGood.json).slice(0, 140));
  const inEmpty = await insights('');
  check('Insights empty text → 400', inEmpty.status === 400, 'got ' + inEmpty.status);
  const inLong = await insights('x'.repeat(501));
  check('Insights >500 chars → 400', inLong.status === 400, 'got ' + inLong.status);

  // ---- QnA prototype answer (pair 14) + guard
  const q14 = await fetchRetry(base(C.qnaUrl) + '?question=' + encodeURIComponent('Are these real client photos?'), { signal: AbortSignal.timeout(45000) });
  const q14j = await q14.json();
  check('QnA pair 14 → prototype/Unsplash answer', q14.status === 200 && /prototype gallery/i.test(q14j.answer || '') && /licensed Unsplash/i.test(q14j.answer || '') && !/marked Demo/i.test(q14j.answer || ''), JSON.stringify(q14j).slice(0, 160));
  const qEmpty = await fetchRetry(base(C.qnaUrl) + '?question=' + encodeURIComponent(''), { signal: AbortSignal.timeout(30000) });
  check('QnA empty question → 400', qEmpty.status === 400, 'got ' + qEmpty.status);

  // ---- Temp asset CRUD / stale ETag / allowlist / Inspector / no-op activity / cleanup
  const ts = Date.now();
  const tempName = 'TEST-EDGE-' + ts + '.jpg';
  let tempId = null;
  let tempDoc = null;
  try {
    const fd = new FormData();
    fd.append('File', new Blob([fixture], { type: 'image/jpeg' }), tempName);
    fd.append('Thumb', new Blob([fixture], { type: 'image/jpeg' }), 'preview.jpg');
    fd.append('fileName', tempName);
    fd.append('eventID', ev.id);
    fd.append('eventName', 'Harbour Wedding - Belfast');
    fd.append('eventDate', ev.date || '2026-11-20');
    fd.append('userID', (C.user && C.user.id) || 'B01089121');
    fd.append('userName', (C.user && C.user.name) || 'Da Liu');
    fd.append('contentType', 'image/jpeg');
    fd.append('sizeBytes', String(fixture.length));
    fd.append('caption', 'Edge test temp asset - safe to delete');
    const up = await fetch(C.endpoints.create, { method: 'POST', headers: { Accept: 'application/json' }, body: fd, signal: AbortSignal.timeout(60000) });
    check('IUPS creates temp asset → 201', [200, 201, 202].includes(up.status), 'got ' + up.status);
    for (let i = 0; i < 15 && !tempId; i += 1) {
      const arr = await rai();
      const found = arr.find(a => a.fileName === tempName);
      if (found) tempId = String(found.id);
      else await sleep(1000);
    }
    assert('temp asset appears via RAI', !!tempId, tempName);
    let r = await rips(tempId);
    assert('temp asset readable via RIPS (width 0 before inspect)', r.status === 200 && Number(r.doc.width || 0) === 0, 'status ' + r.status + ' width ' + (r.doc && r.doc.width));
    tempDoc = r.doc;
    const etag0 = tempDoc._etag || tempDoc.etag;
    assert('temp canonical has ETag', !!etag0);

    // Inspector direct on temp
    const insT = await inspectUrl(mediaUrl(tempDoc.fileLocator || tempDoc.filePath));
    assert('Inspector parses temp fixture → 320×200', insT.status === 200 && insT.json.width === 320 && insT.json.height === 200, JSON.stringify(insT.json).slice(0, 120));

    // UIPS valid inspect metadata update using etag0
    async function uips(values, etag) {
      const r2 = await fetchRetry(C.endpoints.update.replace('{id}', encodeURIComponent(tempId)), { method: 'PUT', headers: { Accept: 'application/json', 'Content-Type': 'application/json; charset=utf-8', 'X-Event-ID': ev.id, ...(etag ? { 'If-Match': etag } : {}) }, body: JSON.stringify(values), signal: AbortSignal.timeout(45000) });
      let j = null; const t = await r2.text(); try { j = JSON.parse(t); } catch {}
      return { status: r2.status, json: j, text: t };
    }
    const u1 = await uips({ width: 320, height: 200, sizeBytes: fixture.length, contentType: 'image/jpeg' }, etag0);
    check('UIPS inspect metadata → 200', u1.status === 200 || u1.status === 204, 'got ' + u1.status + ' ' + u1.text.slice(0, 100));
    r = await rips(tempId); tempDoc = r.doc;
    check('temp is now 320×200 inspected', tempDoc.width === 320 && tempDoc.height === 200, 'got ' + tempDoc.width + 'x' + tempDoc.height);
    const etag1 = tempDoc._etag || tempDoc.etag;

    // stale ETag: use etag0 again -> 412
    const stale = await uips({ caption: 'stale ETag must fail' }, etag0);
    check('UIPS stale ETag → 412', stale.status === 412, 'got ' + stale.status + ' ' + stale.text.slice(0, 100));
    r = await rips(tempId); tempDoc = r.doc;
    check('stale ETag did not overwrite caption', tempDoc.caption === 'Edge test temp asset - safe to delete', 'caption=' + tempDoc.caption);

    // forbidden fields: allowlist should reject/ignore filePath/eventID/userID
    const curEtag = tempDoc._etag || tempDoc.etag;
    const forbidden = await uips({ filePath: '/media/originals/evil.jpg', eventID: ev2.id, userID: 'attacker', status: 'published', caption: 'allowlist test caption' }, curEtag);
    r = await rips(tempId); tempDoc = r.doc;
    check('UIPS forbidden path/eventID/userID not applied', tempDoc.eventID === ev.id && tempDoc.filePath !== '/media/originals/evil.jpg' && tempDoc.userID !== 'attacker', 'status ' + forbidden.status + ' eventID=' + tempDoc.eventID + ' filePath=' + tempDoc.filePath + ' userID=' + tempDoc.userID);
    check('UIPS forbidden request rejected or only allowlisted caption applied', [200, 204, 400].includes(forbidden.status), 'got ' + forbidden.status + ' ' + forbidden.text.slice(0, 100));

    // no-op activity probe: identical before/after inspect must skip (no fake event)
    const beforeAct = await activityGet(tempId);
    const noopBody = { assetID: tempId, eventID: ev.id, action: 'inspect', before: snapshot(tempDoc), after: snapshot(tempDoc), actor: { id: 'edge-test', name: 'Edge Test' } };
    const noop = await activityPost(noopBody);
    const noopJ = await noop.json().catch(() => null);
    check('Activity no-op inspect → saved:false skipped', noop.status === 200 && noopJ && noopJ.saved === false && noopJ.skipped === true, 'status ' + noop.status + ' ' + JSON.stringify(noopJ).slice(0, 120));
    const afterAct = await activityGet(tempId);
    check('no-op activity did not add a History version', beforeAct.json.count === 0 && afterAct.json.count === 0, 'before ' + beforeAct.json.count + ' after ' + afterAct.json.count);

    // cleanup through DIPS
    const del = await fetchRetry(C.endpoints.delete.replace('{id}', encodeURIComponent(tempId)), { method: 'DELETE', headers: { Accept: 'application/json', 'X-Event-ID': ev.id }, signal: AbortSignal.timeout(60000) });
    check('DIPS deletes temp → 204', del.status === 204 || del.status === 200, 'got ' + del.status);
    const gone = await rips(tempId);
    check('temp RIPS after delete → 404', gone.status === 404, 'got ' + gone.status);
    const arrAfter = await rai();
    check('RAI after delete back to 51 / no TEST-EDGE', arrAfter.length === 51 && !arrAfter.some(a => /^TEST-EDGE-/.test(a.fileName || '')), 'count ' + arrAfter.length);
    const blobAfter = await fetch(mediaUrl(tempDoc.fileLocator), { method: 'HEAD', signal: AbortSignal.timeout(20000) }).catch(() => ({ status: 0 }));
    check('temp original blob removed', blobAfter.status === 404, 'HEAD ' + blobAfter.status);
    const thumbAfter = await fetch(mediaUrl(tempDoc.thumbPath || tempDoc.thumbFilePath), { method: 'HEAD', signal: AbortSignal.timeout(20000) }).catch(() => ({ status: 0 }));
    check('temp preview blob removed', thumbAfter.status === 404, 'HEAD ' + thumbAfter.status);
  } finally {
    if (tempId) {
      try {
        const arr = await rai();
        if (arr.some(a => a.id === tempId)) {
          await fetch(C.endpoints.delete.replace('{id}', encodeURIComponent(tempId)), { method: 'DELETE', headers: { 'X-Event-ID': ev.id, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
          console.log('finally DIPS cleaned', tempName);
        }
      } catch (e) { console.log('finally cleanup error', String(e)); }
    }
  }

  // final baseline
  const end = await rai();
  const endConf = await rai(ev2.id);
  check('final baseline 51 + 8, 51 inspected, no TEST-EDGE', end.length === 51 && endConf.length === 8 && end.filter(a => a.width && a.height).length === 51 && !end.some(a => /^TEST-EDGE-/.test(a.fileName || '')), 'end ' + end.length + '/' + endConf.length);
} catch (e) {
  failures.push('ABORT: ' + (e && e.message ? e.message : String(e)));
  console.error('EDGE TEST ABORT:', e && e.stack ? e.stack : e);
}

console.log('\nEDGE SUMMARY: ' + passCount + ' passed, ' + failures.length + ' failed');
if (failures.length) { console.log('FAILURES:\n' + failures.map(x => ' - ' + x).join('\n')); process.exitCode = 1; }
else console.log('EDGE LIVE PASS');
