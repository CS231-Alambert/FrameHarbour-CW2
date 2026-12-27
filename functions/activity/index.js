/* FrameHarbour activity trail (Option A) - append-only history for an asset.
 *
 * GET  /api/activity?assetID=<id>&eventID=<eventId>
 * POST /api/activity  { assetID, eventID, action, before, after, actor }
 *
 * This is an *activity trail*, not a security audit:
 *  - actor is claimed by the browser (no Entra login / RBAC in CW1-CW2);
 *  - before/after snapshots are claimed by the browser;
 *  - the Function is anonymous (same capability boundary as the other handlers);
 *  - the timeline is shown only in the admin detail UI; client view hides it
 *    (UI-only visibility, not server authorisation).
 *
 * What IS server-authoritative: assetID/eventID validation, action
 * normalisation, field allowlist, before/after diff, server timestamp,
 * per-asset version number, and append-only event IDs. There is no update/delete
 * API for events; no restore/undo.
 *
 * Storage: Cosmos DB `frameharbour/activity`, partition `/assetID`.
 * Required Function App settings:
 *   COSMOS_ENDPOINT             https://<account>.documents.azure.com:443/
 *   COSMOS_KEY                  Key Vault reference (cosmos-key)
 *   COSMOS_DATABASE             frameharbour
 *   COSMOS_ACTIVITY_CONTAINER   activity
 *   CORS_ORIGIN                 static website origin
 */
'use strict';

const crypto = require('node:crypto');

const SNAPSHOT_FIELDS = ['fileName', 'caption', 'status', 'width', 'height', 'sizeBytes', 'contentType'];
const EDITABLE_FIELDS = ['fileName', 'caption', 'status'];
const INSPECT_FIELDS = ['width', 'height', 'sizeBytes', 'contentType'];
const STATUSES = new Set(['draft', 'published', 'archived']);
const ACTIONS = new Set(['upload', 'inspect', 'edit', 'status', 'delete']);
const MAX_BODY_BYTES = 32768;
const MAX_EVENTS = 200;

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store'
  };
}

function clamp(value, max) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function clampInt(value, min, max) {
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

function isId(value, max = 80) {
  const s = String(value === undefined || value === null ? '' : value);
  return s.length > 0 && s.length <= max && /^[A-Za-z0-9_.:-]+$/.test(s);
}

function sanitizeActor(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    id: clamp(src.id || src.userID || src.userId, 80) || 'unknown',
    name: clamp(src.name || src.userName, 80) || 'Unknown',
    claimed: true
  };
}

function sanitizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  for (const field of SNAPSHOT_FIELDS) {
    if (field === 'width' || field === 'height') out[field] = clampInt(raw[field], 0, 100000);
    else if (field === 'sizeBytes') out[field] = clampInt(raw[field], 0, 200000000);
    else if (field === 'status') {
      const s = clamp(raw[field], 24).toLowerCase();
      out[field] = STATUSES.has(s) ? s : '';
    } else out[field] = clamp(raw[field], field === 'fileName' ? 180 : field === 'contentType' ? 60 : 180);
  }
  return out;
}

function isBlank(value) {
  return value === '' || value === 0 || value === null || value === undefined;
}

function makeChange(field, before, after, action) {
  return {
    field,
    before: action === 'upload' ? null : before,
    after: action === 'delete' ? null : after
  };
}

/**
 * Validate + normalise one event. Pure (unit-testable). Returns:
 *   { ok:false, status, error } or { ok:true, skipped:true, reason } or
 *   { ok:true, doc } (without id/version/at, which the handler sets).
 */
function buildEvent(payload, now = new Date()) {
  const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
  const assetID = String(p.assetID || '').trim();
  const eventID = String(p.eventID || '').trim();
  if (!isId(assetID)) return { ok: false, status: 400, error: 'assetID is required and must be a safe identifier' };
  if (!isId(eventID)) return { ok: false, status: 400, error: 'eventID is required and must be a safe identifier' };
  const hint = String(p.action || '').trim().toLowerCase();
  if (!ACTIONS.has(hint)) return { ok: false, status: 400, error: 'action must be upload, inspect, edit, status or delete' };
  const before = sanitizeSnapshot(p.before);
  const after = sanitizeSnapshot(p.after);
  let action = hint;
  let changes = [];

  if (hint === 'upload') {
    if (before !== null || after === null) return { ok: false, status: 400, error: 'upload requires before=null and an after snapshot' };
    action = 'upload';
    changes = SNAPSHOT_FIELDS.filter((f) => !isBlank(after[f])).map((f) => makeChange(f, before, after[f], action));
    if (!changes.length) return { ok: false, status: 400, error: 'upload after snapshot has no files metadata' };
  } else if (hint === 'delete') {
    if (before === null || after !== null) return { ok: false, status: 400, error: 'delete requires a before snapshot and after=null' };
    action = 'delete';
    changes = SNAPSHOT_FIELDS.filter((f) => !isBlank(before[f])).map((f) => makeChange(f, before[f], after, action));
  } else if (hint === 'inspect') {
    if (before === null || after === null) return { ok: false, status: 400, error: 'inspect requires before and after snapshots' };
    for (const f of EDITABLE_FIELDS) {
      if (before[f] !== after[f]) return { ok: false, status: 400, error: 'inspect may only change width/height/sizeBytes/contentType; fileName/caption/status must not change' };
    }
    changes = INSPECT_FIELDS.filter((f) => before[f] !== after[f]).map((f) => makeChange(f, before[f], after[f], 'inspect'));
    if (!changes.length) return { ok: true, skipped: true, reason: 'no changes' };
    action = 'inspect';
  } else {
    // edit / status: only the editable fields may change; server classifies.
    if (before === null || after === null) return { ok: false, status: 400, error: 'edit requires before and after snapshots' };
    for (const f of INSPECT_FIELDS) {
      if (before[f] !== after[f]) return { ok: false, status: 400, error: 'edit/status may only change fileName/caption/status; dimensions/size/type must not change' };
    }
    changes = EDITABLE_FIELDS.filter((f) => before[f] !== after[f]).map((f) => makeChange(f, before[f], after[f], hint));
    if (!changes.length) return { ok: true, skipped: true, reason: 'no changes' };
    const changed = new Set(changes.map((c) => c.field));
    action = changed.size === 1 && changed.has('status') ? 'status' : 'edit';
  }

  return {
    ok: true,
    doc: {
      assetID,
      eventID,
      action,
      actor: sanitizeActor(p.actor),
      actorClaimed: true,
      snapshotSource: 'client-claimed',
      changes,
      before,
      after,
      at: (now instanceof Date ? now : new Date()).toISOString(),
      schemaVersion: 1
    }
  };
}

function readBody(req) {
  let body = req && req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) return { error: 'Request body is too large' };
    try { body = JSON.parse(body); } catch (error) { return { error: 'Request body is not valid JSON' }; }
  }
  if (body === undefined || body === null) body = {};
  if (typeof body !== 'object' || Array.isArray(body)) return { error: 'Request body must be a JSON object' };
  try {
    if (Buffer.byteLength(JSON.stringify(body), 'utf8') > MAX_BODY_BYTES) return { error: 'Request body is too large' };
  } catch (error) { return { error: 'Request body is not valid JSON' }; }
  return { body };
}

// --------------------------------------------------------------- Cosmos REST
function cosmosConfig() {
  return {
    endpoint: String(process.env.COSMOS_ENDPOINT || '').trim().replace(/\/+$/, ''),
    key: String(process.env.COSMOS_KEY || '').trim(),
    db: String(process.env.COSMOS_DATABASE || 'frameharbour').trim(),
    container: String(process.env.COSMOS_ACTIVITY_CONTAINER || 'activity').trim()
  };
}

function configError() {
  const cfg = cosmosConfig();
  if (!cfg.endpoint || !cfg.key) return 'Activity storage is not configured';
  if (!/^[a-z0-9_-]+$/i.test(cfg.db) || !/^[a-z0-9_-]+$/i.test(cfg.container)) return 'Activity storage settings are invalid';
  return '';
}

function cosmosHeaders(verb, resourceType, resourceLink, date, key, extra) {
  const auth = `${verb}\n${resourceType}\n${resourceLink.toLowerCase()}\n${date.toLowerCase()}\n\n`;
  const sig = crypto.createHmac('sha256', Buffer.from(key, 'base64')).update(auth).digest('base64');
  return Object.assign({
    'x-ms-date': date,
    'x-ms-version': '2018-12-31',
    Authorization: `type=master&ver=1.0&sig=${sig}`,
    Accept: 'application/json'
  }, extra || {});
}

async function cosmosRequest(verb, mode, assetID, document) {
  const cfg = cosmosConfig();
  const resourceLink = `dbs/${cfg.db}/colls/${cfg.container}`;
  const url = `${cfg.endpoint}/${resourceLink}/docs`;
  let lastError = null;
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    try {
      const date = new Date().toUTCString();
      let headers;
      let body;
      if (mode === 'query') {
        headers = cosmosHeaders(verb, 'docs', resourceLink, date, cfg.key, {
          'Content-Type': 'application/query+json',
          'x-ms-documentdb-isquery': 'true',
          'x-ms-documentdb-partitionkey': JSON.stringify([assetID])
        });
        body = JSON.stringify({ query: document.query, parameters: document.parameters || [] });
      } else {
        headers = cosmosHeaders(verb, 'docs', resourceLink, date, cfg.key, {
          'Content-Type': 'application/json',
          'x-ms-documentdb-partitionkey': JSON.stringify([assetID])
        });
        body = JSON.stringify(document);
      }
      const response = await fetch(url, {
        method: verb.toUpperCase(),
        headers,
        body,
        signal: AbortSignal.timeout(12000)
      });
      const text = await response.text();
      if (response.ok) return text ? JSON.parse(text) : {};
      lastError = new Error('Activity storage HTTP ' + response.status);
      // Transient auth/rate-limit/server errors are retried; 4xx validation is not.
      if (![401, 408, 429, 500, 502, 503, 504].includes(response.status)) break;
    } catch (error) {
      lastError = error;
    }
    // Small jitter avoids synchronised retries from parallel page calls.
    await new Promise((resolve) => setTimeout(resolve, 600 * attempt + Math.floor(Math.random() * 300)));
  }
  throw lastError || new Error('Activity storage request failed');
}

async function queryEvents(assetID, eventID) {
  return cosmosRequest('post', 'query', assetID, {
    query: 'SELECT TOP ' + MAX_EVENTS + ' * FROM c WHERE c.assetID=@id AND c.eventID=@e',
    parameters: [{ name: '@id', value: assetID }, { name: '@e', value: eventID }]
  });
}

async function nextVersion(assetID, eventID) {
  const result = await cosmosRequest('post', 'query', assetID, {
    query: 'SELECT c.version FROM c WHERE c.assetID=@id AND c.eventID=@e',
    parameters: [{ name: '@id', value: assetID }, { name: '@e', value: eventID }]
  });
  const rows = result && Array.isArray(result.Documents) ? result.Documents : [];
  const max = rows.reduce((m, row) => Math.max(m, Number(row && row.version) || 0), 0);
  return max + 1;
}

function json(context, status, payload) {
  context.res = {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, corsHeaders()),
    body: payload
  };
}

module.exports = async function (context, req) {
  const method = String((req && req.method) || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    context.res = { status: 204, headers: corsHeaders() };
    return;
  }
  if (configError()) {
    json(context, 503, { error: configError() });
    return;
  }

  try {
    if (method === 'GET') {
      const assetID = String((req && req.query && req.query.assetID) || '').trim();
      const eventID = String((req && req.query && req.query.eventID) || '').trim();
      if (!isId(assetID) || !isId(eventID)) {
        json(context, 400, { error: 'assetID and eventID query parameters are required' });
        return;
      }
      const result = await queryEvents(assetID, eventID);
      const events = (result && Array.isArray(result.Documents) ? result.Documents : [])
        .filter((e) => e && e.assetID === assetID && e.eventID === eventID && isId(e.id, 80))
        .sort((a, b) => (Number(a.version) || 0) - (Number(b.version) || 0));
      json(context, 200, {
        assetID,
        eventID,
        count: events.length,
        events,
        actorClaimed: true,
        note: 'Activity trail only. Actors and snapshots are client-claimed; no authentication or server-enforced visibility.'
      });
      return;
    }

    if (method === 'POST') {
      const parsed = readBody(req);
      if (parsed.error) {
        json(context, Buffer.byteLength(String(parsed.error), 'utf8') > 0 && /too large/i.test(parsed.error) ? 413 : 400, { error: parsed.error });
        return;
      }
      const built = buildEvent(parsed.body);
      if (!built.ok) {
        json(context, built.status || 400, { error: built.error });
        return;
      }
      if (built.skipped) {
        json(context, 200, { saved: false, skipped: true, reason: built.reason, actorClaimed: true });
        return;
      }
      const doc = built.doc;
      const version = await nextVersion(doc.assetID, doc.eventID);
      const event = Object.assign({
        id: crypto.randomUUID(),
        version
      }, doc);
      const created = await cosmosRequest('post', 'create', doc.assetID, event);
      json(context, 201, {
        saved: true,
        id: event.id,
        version: event.version,
        action: event.action,
        at: event.at,
        changes: event.changes,
        actorClaimed: true,
        document: created || event
      });
      return;
    }

    json(context, 405, { error: 'Method not allowed' });
  } catch (error) {
    // Never echo Cosmos error bodies (they can contain auth diagnostics).
    context.log.error('activity handler failed: ' + (error && error.message ? error.message : 'unknown error'));
    json(context, 502, { error: 'Activity storage is unavailable; the core action was not affected.' });
  }
};

module.exports._test = {
  SNAPSHOT_FIELDS,
  EDITABLE_FIELDS,
  INSPECT_FIELDS,
  sanitizeActor,
  sanitizeSnapshot,
  buildEvent,
  readBody,
  isId
};
