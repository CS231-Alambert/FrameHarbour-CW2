/* FrameHarbour advanced feature: Custom Question Answering (Lab 11 style).
 *
 * GET /api/qna?question=...&context=<URL-encoded JSON>
 *
 * Calls the deployed Azure AI Language custom question answering project
 * `frameharbour` (deployment `production`) server-side so the key never reaches
 * the browser. Returns the best FAQ answer + confidence. The optional `context`
 * is the selected asset's browser-side snapshot (fileName/caption/status/width/
 * height/sizeBytes/contentType); it fills {{placeholders}} in contextual FAQ
 * answers. It is display context, not an authorisation/validation source.
 * Required Function App settings:
 *   QNA_ENDPOINT    e.g. https://<language-resource>.cognitiveservices.azure.com/
 *   QNA_KEY         Language resource key
 *   QNA_PROJECT     default: frameharbour
 *   QNA_DEPLOYMENT  default: production
 *   CORS_ORIGIN     static website origin
 */
'use strict';

const API_VERSION = '2021-10-01';

function clamp(value, max) {
  return String(value === undefined || value === null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function formatBytes(value) {
  const n = Number(value) || 0;
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}

function readContext(req) {
  let raw = (req.query && req.query.context) || (req.body && req.body.context) || null;
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'string') {
    if (raw.length > 4000) return null;
    try { raw = JSON.parse(raw); } catch (error) { return null; }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const width = Math.max(0, Math.min(100000, Number(raw.width) || 0));
  const height = Math.max(0, Math.min(100000, Number(raw.height) || 0));
  const sizeBytes = Math.max(0, Math.min(200000000, Number(raw.sizeBytes) || 0));
  const context = {
    id: clamp(raw.id, 80),
    eventID: clamp(raw.eventID, 80),
    fileName: clamp(raw.fileName, 180),
    caption: clamp(raw.caption, 180),
    status: clamp(raw.status, 24),
    width,
    height,
    sizeBytes,
    contentType: clamp(raw.contentType, 60)
  };
  const hasAny = context.fileName || context.caption || context.status || width || height || sizeBytes || context.contentType;
  return hasAny ? context : null;
}

// Server-side context verification: when the browser supplies both the selected
// asset id and eventID, re-read the asset through RIPS and use canonical stored
// metadata for the answer. If RIPS is not configured or the asset cannot be
// verified, fall back to the sanitised browser snapshot (verified: false).
async function verifyContext(ctx) {
  if (!ctx || !ctx.id || !ctx.eventID) return { ctx, verified: false };
  const base = String(process.env.RIPS_GET_URL || '').trim();
  if (!base) return { ctx, verified: false };
  try {
    const url = base
      .replace('{id}', encodeURIComponent(ctx.id))
      .replace('{eventID}', encodeURIComponent(ctx.eventID));
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'X-Event-ID': ctx.eventID },
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) return { ctx, verified: false };
    const doc = await response.json();
    if (!doc || String(doc.id) !== String(ctx.id) || String(doc.eventID) !== String(ctx.eventID)) {
      return { ctx, verified: false };
    }
    const canonical = {
      id: clamp(doc.id, 80),
      eventID: clamp(doc.eventID, 80),
      fileName: clamp(doc.fileName, 180) || ctx.fileName,
      caption: clamp(doc.caption, 180),
      status: clamp(doc.status, 24) || 'published',
      width: Math.max(0, Math.min(100000, Number(doc.width) || 0)),
      height: Math.max(0, Math.min(100000, Number(doc.height) || 0)),
      sizeBytes: Math.max(0, Math.min(200000000, Number(doc.sizeBytes) || 0)),
      contentType: clamp(doc.contentType, 60) || 'image/jpeg'
    };
    return { ctx: canonical, verified: true };
  } catch (error) {
    return { ctx, verified: false };
  }
}

function fillAnswer(template, ctx) {
  const width = ctx ? ctx.width : 0;
  const height = ctx ? ctx.height : 0;
  const values = {
    fileName: (ctx && ctx.fileName) || 'the selected photo',
    caption: (ctx && ctx.caption) || '(empty caption)',
    dimensions: (width > 0 && height > 0) ? width + '×' + height + ' px' : 'not yet inspected',
    size: (ctx && ctx.sizeBytes > 0) ? formatBytes(ctx.sizeBytes) : 'unknown size',
    status: (ctx && ctx.status) || 'unknown',
    contentType: (ctx && ctx.contentType) || 'image/jpeg'
  };
  return String(template || '').replace(/\{\{(\w+)\}\}/g, function (match, key) {
    return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match;
  });
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Accept'
  };
}

module.exports = async function (context, req) {
  const headers = corsHeaders();
  if (req.method === 'OPTIONS') {
    context.res = { status: 204, headers };
    return;
  }
  try {
    const question = String((req.query && req.query.question) || (req.body && req.body.question) || '').trim();
    if (!question) throw new Error('Missing question');
    if (question.length > 300) throw new Error('Question is too long');
    let assetContext = readContext(req);
    let verified = false;
    if (assetContext) {
      const checked = await verifyContext(assetContext);
      assetContext = checked.ctx;
      verified = checked.verified;
    }

    const endpoint = String(process.env.QNA_ENDPOINT || '').replace(/\/+$/, '');
    const key = process.env.QNA_KEY;
    const project = String(process.env.QNA_PROJECT || 'frameharbour').trim();
    const deployment = String(process.env.QNA_DEPLOYMENT || 'production').trim();
    if (!endpoint || !key) throw new Error('Custom question answering is not configured');

    const url = endpoint + '/language/:query-knowledgebases?projectName=' + encodeURIComponent(project) +
      '&api-version=' + API_VERSION + '&deploymentName=' + encodeURIComponent(deployment);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question: question, top: 3, confidenceScoreThreshold: 0.2 })
    });
    const raw = await response.text();
    if (!response.ok) throw new Error('QnA HTTP ' + response.status + ': ' + raw.slice(0, 180));
    const data = JSON.parse(raw);
    const best = data && Array.isArray(data.answers) && data.answers[0];
    if (!best) throw new Error('QnA returned no answer');
    const confidence = Number(best.confidenceScore) || 0;
    const matched = best.id !== -1 && confidence > 0;
    const rawAnswer = String(best.answer || '');
    context.res = {
      status: 200,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: {
        question,
        answer: fillAnswer(rawAnswer, assetContext),
        confidenceScore: confidence,
        matched,
        id: best.id === undefined ? -1 : best.id,
        source: best.source || 'FrameHarbour FAQ',
        questions: Array.isArray(best.questions) ? best.questions : [],
        contextual: !!assetContext && /\{\{\w+\}\}/.test(rawAnswer),
        verified: verified,
        verifiedAgainst: verified ? 'RIPS' : null,
        context: assetContext ? {
          id: assetContext.id,
          eventID: assetContext.eventID,
          fileName: assetContext.fileName,
          dimensions: assetContext.width > 0 && assetContext.height > 0 ? assetContext.width + '×' + assetContext.height : '',
          size: assetContext.sizeBytes > 0 ? formatBytes(assetContext.sizeBytes) : '',
          status: assetContext.status
        } : null
      }
    };
  } catch (error) {
    if (typeof context.log.error === 'function') context.log.error('FrameHarbour QnA error', error);
    else context.log('FrameHarbour QnA error: ' + error.message);
    context.res = {
      status: 400,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: { error: error.message }
    };
  }
};
