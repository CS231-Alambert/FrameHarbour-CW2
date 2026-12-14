/* FrameHarbour data layer for the five Logic Apps endpoints.
 *
 * Deliberately dependency-free: the student Function App cannot install npm
 * packages from this network, so this adapter uses the Cosmos DB REST API with
 * a master-key HMAC and a write-scoped Blob SAS. The Logic Apps workflows own
 * the public REST contract; this Function never exposes either secret.
 *
 * Route: /api/crud?op=create|list|get|update|delete
 */
'use strict';

const crypto = require('node:crypto');

const DB = process.env.COSMOS_DB || 'frameharbour';
const COLL = process.env.COSMOS_CONTAINER || 'assets';
const MEDIA = process.env.MEDIA_CONTAINER || 'media';
const MAX_BYTES = 20 * 1024 * 1024;

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Accept,X-Event-ID',
    'Access-Control-Max-Age': '600'
  };
}

function reply(context, status, body) {
  context.res = {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, corsHeaders()),
    body: body === undefined ? '' : body
  };
}

function rawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (req.rawBody) return Buffer.isBuffer(req.rawBody) ? req.rawBody : Buffer.from(req.rawBody);
  if (typeof req.body === 'string') return Buffer.from(req.body);
  if (req.body && typeof req.body === 'object') return Buffer.from(JSON.stringify(req.body));
  return Buffer.alloc(0);
}

function parseJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = rawBody(req);
  return raw.length ? JSON.parse(raw.toString('utf8')) : {};
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  if (!match) throw new Error('Missing multipart boundary');
  const boundary = Buffer.from('--' + (match[1] || match[2]).trim());
  const fields = {};
  const files = {};
  let cursor = buffer.indexOf(boundary);
  while (cursor !== -1) {
    let start = cursor + boundary.length;
    if (buffer.slice(start, start + 2).toString() === '--') break;
    if (buffer.slice(start, start + 2).toString() === '\r\n') start += 2;
    const next = buffer.indexOf(boundary, start);
    if (next === -1) break;
    let part = buffer.slice(start, next);
    if (part.slice(-2).toString() === '\r\n') part = part.slice(0, -2);
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const rawHeaders = part.slice(0, headerEnd).toString('utf8');
      const payload = part.slice(headerEnd + 4);
      const nameMatch = /name="([^"]+)"/i.exec(rawHeaders);
      const fileMatch = /filename="([^"]*)"/i.exec(rawHeaders);
      const name = nameMatch ? nameMatch[1] : '';
      if (name) {
        if (fileMatch) files[name] = { filename: fileMatch[1] || 'upload.jpg', data: payload };
        else fields[name] = payload.toString('utf8');
      }
    }
    cursor = buffer.indexOf(boundary, next);
  }
  return { fields, files };
}

function eventID(req) {
  return String((req.headers && (req.headers['x-event-id'] || req.headers['X-Event-ID'])) ||
    (req.query && (req.query.eventID || req.query.eventId)) || '').trim();
}

function safeName(name) {
  return String(name || 'asset.jpg').replace(/[\\/:*?"<>|]/g, '_').slice(0, 180);
}

// ---------------------------------------------------------------- Cosmos REST
function cosmosAuth(verb, resourceType, resourceLink, date) {
  const key = Buffer.from(process.env.COSMOS_KEY || '', 'base64');
  const text = [
    verb.toLowerCase(),
    resourceType.toLowerCase(),
    resourceLink.toLowerCase(),
    date.toLowerCase(),
    ''
  ].join('\n') + '\n';
  const signature = crypto.createHmac('sha256', key).update(text).digest('base64');
  return encodeURIComponent('type=master&ver=1.0&sig=' + signature);
}

async function cosmosRequest(verb, resourceType, resourceLink, options) {
  options = options || {};
  const endpoint = String(process.env.COSMOS_ENDPOINT || '').replace(/\/+$/, '');
  if (!endpoint || !process.env.COSMOS_KEY) throw new Error('Cosmos settings are missing');
  const date = new Date().toUTCString();
  const headers = {
    'x-ms-date': date,
    'x-ms-version': '2018-12-31',
    Authorization: cosmosAuth(verb, options.authResourceType || resourceType, options.authResourceLink || resourceLink, date),
    'Content-Type': 'application/json',
    Accept: 'application/json'
  };
  if (options.partitionKey) headers['x-ms-documentdb-partitionkey'] = JSON.stringify([options.partitionKey]);
  if (options.query) {
    headers['Content-Type'] = 'application/query+json';
    headers['x-ms-documentdb-isquery'] = 'True';
    headers['x-ms-documentdb-query-enablecrosspartition'] = 'True';
  }
  const url = endpoint + '/' + (options.urlResourceLink || resourceLink);
  const response = await fetch(url, {
    method: verb,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) {
    const error = new Error(payload.message || 'Cosmos request failed');
    error.status = response.status;
    throw error;
  }
  return payload;
}

function docLink(id) {
  return 'dbs/' + DB + '/colls/' + COLL + '/docs/' + encodeURIComponent(id);
}

// ---------------------------------------------------------------- Blob SAS
function blobUrl(path) {
  const endpoint = String(process.env.BLOB_ENDPOINT || '').replace(/\/+$/, '');
  return endpoint + '/' + MEDIA + '/' + path.split('/').map(encodeURIComponent).join('/');
}

async function putBlob(path, data, contentType) {
  const sas = String(process.env.MEDIA_WRITE_SAS || '').replace(/^\?/, '');
  if (!sas) throw new Error('MEDIA_WRITE_SAS is missing');
  const response = await fetch(blobUrl(path) + '?' + sas, {
    method: 'PUT',
    headers: {
      'x-ms-blob-type': 'BlockBlob',
      'Content-Type': contentType || 'image/jpeg',
      'Content-Length': String(data.length)
    },
    body: data
  });
  if (!response.ok) throw new Error('Blob upload HTTP ' + response.status);
}

async function deleteBlob(path) {
  const sas = String(process.env.MEDIA_WRITE_SAS || '').replace(/^\?/, '');
  if (!sas) throw new Error('MEDIA_WRITE_SAS is missing');
  const response = await fetch(blobUrl(path) + '?' + sas, { method: 'DELETE' });
  if (!response.ok && response.status !== 404) throw new Error('Blob delete HTTP ' + response.status);
}

// ---------------------------------------------------------------- operations
async function createAsset(req) {
  const raw = rawBody(req);
  if (!raw.length) throw new Error('Empty upload body');
  if (raw.length > MAX_BYTES) throw new Error('Upload too large');
  const { fields, files } = parseMultipart(raw, req.headers['content-type'] || '');
  const file = files.File || files.file;
  if (!file || !file.data.length) throw new Error('multipart field File is required');

  const eventId = fields.eventID || eventID(req);
  if (!eventId) throw new Error('eventID is required');
  const id = crypto.randomUUID();
  const fileName = fields.fileName || file.filename || 'upload.jpg';
  const contentType = fields.contentType || 'image/jpeg';
  if (contentType !== 'image/jpeg') throw new Error('Only image/jpeg is supported');

  const blobPath = `originals/${eventId}/${id}-${safeName(fileName)}`;
  await putBlob(blobPath, file.data, contentType);

  const document = {
    id,
    eventID: eventId,
    eventName: fields.eventName || '',
    eventDate: fields.eventDate || '',
    fileName,
    filePath: blobPath,
    fileLocator: blobUrl(blobPath),
    thumbPath: blobUrl(blobPath),
    sizeBytes: Number(fields.sizeBytes) || file.data.length,
    contentType,
    width: Number(fields.width) || 0,
    height: Number(fields.height) || 0,
    userID: fields.userID || '',
    userName: fields.userName || '',
    uploadedAt: new Date().toISOString(),
    caption: fields.caption || '',
    status: 'published'
  };
  const created = await cosmosRequest('POST', 'docs', 'dbs/' + DB + '/colls/' + COLL + '/docs', {
    authResourceLink: 'dbs/' + DB + '/colls/' + COLL,
    partitionKey: eventId,
    body: document
  });
  return { status: 201, body: created };
}

async function listAssets(req) {
  const eventId = eventID(req);
  if (!eventId) throw new Error('eventID is required');
  const result = await cosmosRequest('POST', 'docs', 'dbs/' + DB + '/colls/' + COLL + '/docs', {
    authResourceLink: 'dbs/' + DB + '/colls/' + COLL,
    query: true,
    body: {
      query: 'SELECT * FROM c WHERE c.eventID = @eventID ORDER BY c.uploadedAt DESC',
      parameters: [{ name: '@eventID', value: eventId }]
    }
  });
  return { status: 200, body: result.Documents || [] };
}

async function getAsset(req) {
  const id = String((req.query && req.query.id) || '').trim();
  const eventId = eventID(req);
  if (!id || !eventId) throw new Error('id and X-Event-ID are required');
  try {
    const result = await cosmosRequest('GET', 'docs', docLink(id), { partitionKey: eventId });
    return { status: 200, body: result };
  } catch (error) {
    if (error.status === 404) return { status: 404, body: { error: 'asset not found' } };
    throw error;
  }
}

async function updateAsset(req) {
  const id = String((req.query && req.query.id) || '').trim();
  const eventId = eventID(req);
  if (!id || !eventId) throw new Error('id and X-Event-ID are required');
  const body = parseJson(req);
  const existing = await cosmosRequest('GET', 'docs', docLink(id), { partitionKey: eventId });
  const allowed = ['fileName', 'caption', 'status', 'sizeBytes', 'contentType', 'width', 'height'];
  for (const key of allowed) {
    if (body[key] !== undefined) existing[key] = body[key];
  }
  existing.updatedAt = new Date().toISOString();
  const result = await cosmosRequest('PUT', 'docs', docLink(id), { partitionKey: eventId, body: existing });
  return { status: 200, body: result };
}

async function deleteAsset(req) {
  const id = String((req.query && req.query.id) || '').trim();
  const eventId = eventID(req);
  if (!id || !eventId) throw new Error('id and X-Event-ID are required');
  const existing = await cosmosRequest('GET', 'docs', docLink(id), { partitionKey: eventId });

  // CW1 DIPS order: Blob first, document last. A failed document delete remains
  // retryable because the document still exists.
  if (existing.filePath) await deleteBlob(existing.filePath);
  await cosmosRequest('DELETE', 'docs', docLink(id), { partitionKey: eventId });
  return { status: 204, body: '' };
}

module.exports = async function (context, req) {
  try {
    if (req.method === 'OPTIONS') return reply(context, 204, '');
    const op = String((req.query && req.query.op) || '').toLowerCase();
    let result;
    if (op === 'create') result = await createAsset(req);
    else if (op === 'list') result = await listAssets(req);
    else if (op === 'get') result = await getAsset(req);
    else if (op === 'update') result = await updateAsset(req);
    else if (op === 'delete') result = await deleteAsset(req);
    else throw new Error('Unsupported op: ' + op);
    return reply(context, result.status, result.body);
  } catch (error) {
    context.log.error('FrameHarbour data error', error);
    return reply(context, error.status || 400, { error: error.message || 'request failed' });
  }
};
