/* Unit tests for the activity trail event builder (pure; no Cosmos/Azure calls). */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const mod = require('../functions/activity/index.js');
const { buildEvent, sanitizeActor, sanitizeSnapshot, readBody } = mod._test;
function assert(c, m) { if (!c) { console.error('FAIL:', m); process.exit(1); } }
const snap = (o = {}) => sanitizeSnapshot(Object.assign({ fileName: '51-aisle-lights.jpg', caption: 'Demo', status: 'published', width: 2400, height: 3600, sizeBytes: 2508008, contentType: 'image/jpeg' }, o));
const actor = sanitizeActor({ id: 'B01089121', name: 'Da Liu' });
assert(actor.claimed === true, 'actor is marked claimed');

// upload: before null -> after snapshot; changes list; server-owned fields absent
let r = buildEvent({ assetID: '11111111-1111-1111-1111-111111111111', eventID: 'evt-cw2-demo', action: 'upload', before: null, after: snap(), actor });
assert(r.ok && r.doc.action === 'upload', 'upload builds');
assert(r.doc.changes.some((c) => c.field === 'fileName' && c.before === null && c.after === '51-aisle-lights.jpg'), 'upload changes fileName with before null');
assert(r.doc.actorClaimed === true && r.doc.snapshotSource === 'client-claimed', 'claimed markers present');
assert(r.doc.at && !('version' in r.doc) && !('id' in r.doc), 'server sets id/version/at later');

// edit: caption + fileName diff -> edit; status-only -> status; no diff -> skipped
r = buildEvent({ assetID: 'a1', eventID: 'evt-cw2-demo', action: 'edit', before: snap(), after: snap({ caption: 'New caption' }), actor });
assert(r.ok && r.doc.action === 'edit', 'caption change -> edit');
assert(r.doc.changes.length === 1 && r.doc.changes[0].field === 'caption' && r.doc.changes[0].after === 'New caption', 'one caption change recorded');
r = buildEvent({ assetID: 'a1', eventID: 'evt-cw2-demo', action: 'edit', before: snap(), after: snap({ status: 'draft' }), actor });
assert(r.ok && r.doc.action === 'status', 'status-only change classified as status');
assert(r.doc.changes.length === 1 && r.doc.changes[0].field === 'status' && r.doc.changes[0].before === 'published' && r.doc.changes[0].after === 'draft', 'status before/after');
r = buildEvent({ assetID: 'a1', eventID: 'evt-cw2-demo', action: 'edit', before: snap(), after: snap(), actor });
assert(r.ok && r.skipped === true, 'no diff skipped');

// inspect: only dimensions may change
r = buildEvent({ assetID: 'a1', eventID: 'evt-cw2-demo', action: 'inspect', before: snap({ width: 0, height: 0, sizeBytes: 0, contentType: '' }), after: snap(), actor });
assert(r.ok && r.doc.action === 'inspect', 'inspect builds');
assert(r.doc.changes.some((c) => c.field === 'width' && c.before === 0 && c.after === 2400), 'inspect width diff');
r = buildEvent({ assetID: 'a1', eventID: 'evt-cw2-demo', action: 'inspect', before: snap(), after: snap({ caption: 'changed' }), actor });
assert(!r.ok && r.status === 400, 'inspect rejects caption change');

// delete: before snapshot -> after null; delete never creates a 'version' change
r = buildEvent({ assetID: 'a1', eventID: 'evt-cw2-demo', action: 'delete', before: snap(), after: null, actor });
assert(r.ok && r.doc.action === 'delete' && r.doc.after === null, 'delete builds');
assert(r.doc.changes.some((c) => c.field === 'fileName' && c.before === '51-aisle-lights.jpg' && c.after === null), 'delete change after null');

// validation guards
assert(!buildEvent({ assetID: '', eventID: 'e', action: 'upload', before: null, after: snap(), actor }).ok, 'empty assetID rejected');
assert(!buildEvent({ assetID: 'a1', eventID: 'e', action: 'hack', before: null, after: snap(), actor }).ok, 'unknown action rejected');
assert(!buildEvent({ assetID: 'a1', eventID: 'e', action: 'upload', before: snap(), after: snap(), actor }).ok, 'upload before must be null');
assert(!buildEvent({ assetID: '../x', eventID: 'e', action: 'upload', before: null, after: snap(), actor }).ok, 'unsafe id rejected');
assert(readBody({ body: '{bad json' }).error, 'invalid JSON rejected');
assert(readBody({ body: { a: 1 } }).body.a === 1, 'object body accepted');

// snapshot clamping / allowlist
const s = sanitizeSnapshot({ fileName: 'x'.repeat(300), caption: 'c', status: 'EVIL', width: -5, height: 99999999, sizeBytes: 999999999999, contentType: 'image/jpeg', admin: true, _etag: 'secret' });
assert(s.fileName.length === 180 && s.status === '' && s.width === 0 && s.height === 100000 && s.sizeBytes === 200000000, 'snapshot clamped');
assert(!('admin' in s) && !('_etag' in s), 'snapshot allowlist excludes unknown fields');

console.log('PASS activity event builder (validation, diff, claimed actor, versionless doc)');
