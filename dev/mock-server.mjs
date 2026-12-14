/* Local mock of the five CW1 endpoints.
 *
 * This is a development harness only. It is NOT the CW2 submission backend:
 * the graded video must use the deployed Azure Blob + Cosmos + Logic Apps.
 *
 *   node dev/mock-server.mjs
 *   open http://localhost:7071
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 7071);
const MAX_BYTES = 12 * 1024 * 1024;

const assets = new Map();
const blobs = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Accept,X-Event-ID');
  res.setHeader('Access-Control-Max-Age', '600');
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  cors(res);
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'no-store');
  const data = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  res.setHeader('Content-Length', data.length);
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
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
        if (fileMatch) {
          files[name] = { filename: fileMatch[1] || 'upload.jpg', data: payload };
        } else {
          fields[name] = payload.toString('utf8');
        }
      }
    }
    cursor = buffer.indexOf(boundary, next);
  }
  return { fields, files };
}


function jpegSize(buffer) {
  if (!buffer || buffer.length < 4 || buffer[0] !== 0xFF || buffer[1] !== 0xD8) return null;
  let i = 2;
  while (i + 9 < buffer.length) {
    if (buffer[i] !== 0xFF) { i += 1; continue; }
    const marker = buffer[i + 1];
    i += 2;
    if (marker === 0xD8 || marker === 0xD9) continue;
    if (marker === 0xDA) break;
    if (i + 2 > buffer.length) break;
    const length = buffer.readUInt16BE(i);
    if (length < 2 || i + length > buffer.length) break;
    const isSof = [0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF].indexOf(marker) !== -1;
    if (isSof) {
      const height = buffer.readUInt16BE(i + 3);
      const width = buffer.readUInt16BE(i + 5);
      if (width > 0 && height > 0) return { width, height };
    }
    i += length;
  }
  return null;
}

function jsonAsset(asset) {
  return { ...asset };
}

async function handleApi(req, res, pathname) {
  if (pathname === '/api/inspect' && req.method === 'GET') {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const target = url.searchParams.get('url') || '';
    const match = /\/media\/([^/]+)/.exec(target);
    const blob = match ? blobs.get(decodeURIComponent(match[1])) : null;
    if (!blob) return send(res, 400, { error: 'No local mock blob for this URL' });
    const dims = jpegSize(blob.data);
    return send(res, 200, { sizeBytes: blob.data.length, contentType: blob.contentType, width: dims ? dims.width : null, height: dims ? dims.height : null });
  }

  if (pathname === '/api/assets' && req.method === 'POST') {
    const raw = await readBody(req);
    const { fields, files } = parseMultipart(raw, req.headers['content-type'] || '');
    const file = files.File || files.file;
    if (!file || !file.data.length) {
      return send(res, 400, { error: 'multipart field File is required' });
    }
    const id = crypto.randomUUID();
    const eventID = fields.eventID || 'evt-local-001';
    const fileName = fields.fileName || file.filename || 'upload.jpg';
    const contentType = fields.contentType || 'image/jpeg';
    const fileLocator = `http://localhost:${PORT}/media/${id}/${encodeURIComponent(fileName)}`;
    const asset = {
      id,
      eventID,
      eventName: fields.eventName || '',
      eventDate: fields.eventDate || '',
      fileName,
      fileLocator,
      filePath: `media/originals/${eventID}/${fileName}`,
      thumbPath: fileLocator,
      sizeBytes: Number(fields.sizeBytes) || file.data.length,
      contentType,
      width: 0,
      height: 0,
      userID: fields.userID || '',
      userName: fields.userName || '',
      uploadedAt: new Date().toISOString(),
      caption: fields.caption || '',
      status: 'published'
    };
    assets.set(id, asset);
    blobs.set(id, { data: file.data, contentType });
    return send(res, 201, jsonAsset(asset));
  }

  if (pathname === '/api/assets' && req.method === 'GET') {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const eventID = url.searchParams.get('eventID');
    const list = [...assets.values()].filter((a) => !eventID || a.eventID === eventID);
    return send(res, 200, list);
  }

  const match = /^\/api\/assets\/([^/]+)$/.exec(pathname);
  if (match) {
    const id = decodeURIComponent(match[1]);
    const asset = assets.get(id);
    if (!asset) return send(res, 404, { error: 'asset not found', id });

    if (req.method === 'GET') return send(res, 200, jsonAsset(asset));

    if (req.method === 'PUT') {
      const raw = await readBody(req);
      let body = {};
      try { body = raw.length ? JSON.parse(raw.toString('utf8')) : {}; } catch (e) {
        return send(res, 400, { error: 'invalid JSON' });
      }
      for (const key of ['caption', 'status', 'fileName', 'sizeBytes', 'contentType', 'width', 'height']) {
        if (body[key] !== undefined) asset[key] = String(body[key]);
      }
      assets.set(id, asset);
      return send(res, 200, jsonAsset(asset));
    }

    if (req.method === 'DELETE') {
      assets.delete(id);
      blobs.delete(id);
      return send(res, 204, '');
    }
  }

  return send(res, 404, { error: 'not found' });
}

function serveStatic(req, res, pathname) {
  let relative = pathname === '/' ? '/index.html' : pathname;
  relative = decodeURIComponent(relative);
  const file = path.resolve(ROOT, '.' + relative);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) {
    return send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
  }
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    cors(res);
    res.statusCode = 200;
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Length', data.length);
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      cors(res);
      res.statusCode = 204;
      return res.end();
    }
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = url.pathname;

    if (pathname === '/health') return send(res, 200, { ok: true, assets: assets.size });
    if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname);

    const media = /^\/media\/([^/]+)(?:\/[^/]*)?$/.exec(pathname);
    if (media && req.method === 'GET') {
      const blob = blobs.get(decodeURIComponent(media[1]));
      if (!blob) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
      return send(res, 200, blob.data, blob.contentType);
    }

    return serveStatic(req, res, pathname);
  } catch (error) {
    return send(res, 500, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`FrameHarbour mock API + static site: http://localhost:${PORT}`);
  console.log('POST/GET /api/assets, GET/PUT/DELETE /api/assets/{id}, GET /media/{id}/...');
});
