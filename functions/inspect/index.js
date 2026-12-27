/* FrameHarbour advanced feature: JPEG metadata inspector.
 *
 * GET /api/inspect?url=<blob-url>
 * Returns sizeBytes, contentType, width and height for a Blob-hosted JPEG.
 * This is the Azure Functions (Lab 7) advanced feature used after IUPS to
 * fill fields the Logic App cannot derive without image decoding.
 */
'use strict';

const https = require('https');
const http = require('http');

const MAX_HEADER_BYTES = 65536;

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
}

function request(url, options) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.request(url, options, (res) => {
      const chunks = [];
      let size = 0;
      res.on('data', (chunk) => {
        size += chunk.length;
        if (size <= MAX_HEADER_BYTES) chunks.push(chunk);
      });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.setTimeout(15000, () => req.destroy(new Error('Upstream request timed out')));
    req.end();
  });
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

function allowHost(hostname) {
  const allow = process.env.ALLOWED_MEDIA_HOST || '';
  // Fail closed: only the configured storage host(s) are allowed. The setting is
  // set on the Function App to frameharbour20261120.blob.core.windows.net.
  if (!allow) return false;
  return allow.split(',').map((s) => s.trim()).filter(Boolean).some((suffix) => hostname === suffix || hostname.endsWith('.' + suffix));
}

module.exports = async function (context, req) {
  const headers = corsHeaders();
  if (req.method === 'OPTIONS') {
    context.res = { status: 204, headers };
    return;
  }

  try {
    const raw = req.query.url || (req.body && req.body.url);
    if (!raw) throw new Error('Missing url query parameter');
    const url = new URL(raw);
    if (!/^https?:$/.test(url.protocol)) throw new Error('Only http(s) URLs are allowed');
    if (!allowHost(url.hostname)) throw new Error('URL host is not an allowed media host');

    const head = await request(url.href, { method: 'HEAD' });
    if (head.status < 200 || head.status >= 300) throw new Error('HEAD returned HTTP ' + head.status);

    const range = await request(url.href, { method: 'GET', headers: { Range: 'bytes=0-65535' } });
    if (range.status < 200 || range.status >= 300) throw new Error('GET returned HTTP ' + range.status);

    const dims = jpegSize(range.body);
    context.res = {
      status: 200,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: {
        sizeBytes: Number(head.headers['content-length'] || 0),
        contentType: String(head.headers['content-type'] || ''),
        width: dims ? dims.width : null,
        height: dims ? dims.height : null,
        inspectedUrl: url.href
      }
    };
  } catch (error) {
    context.res = {
      status: 400,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: { error: error.message }
    };
  }
};

module.exports.jpegSize = jpegSize;
