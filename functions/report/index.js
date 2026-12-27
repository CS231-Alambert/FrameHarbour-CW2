/* FrameHarbour server-side photo report (PDF) - ADDITIVE "report export".
 *
 * GET /api/report?assetID=<id>&eventID=<eventId>[&lang=ga|fr|es|cy]
 *
 * Serious version:
 *   1. RIPS canonical read (id + eventID must match; browser metadata not trusted)
 *   2. Original image read from the private Azure Blob (JPEG ONLY; validated FF D8)
 *   3. Real Azure AI Translator output for the caption (optional; failure shown, never faked)
 *   4. Real Azure AI Language key phrases + sentiment (optional; failure shown, never faked)
 *   5. 2-page PDF built server-side with pdf-lib: photo, metadata, translation, insights,
 *      provenance/boundaries. No admin/audit/activity data; client-safe.
 *
 * It does NOT replace the original JPEG download and does NOT accept PNG/HEIC/PDF
 * uploads. It does not call QnA or invent an AI summary. Required settings:
 *   RIPS_GET_URL          Key Vault ref (existing)
 *   MEDIA_READ_SAS        Key Vault ref (media-read-sas; read-only Blob SAS)
 *   MEDIA_BASE            fallback https://<storage>.blob.core.windows.net
 *   TRANSLATOR_ENDPOINT / TRANSLATOR_REGION / TRANSLATOR_KEY  (existing KV refs)
 *   LANGUAGE_ENDPOINT / LANGUAGE_KEY                          (existing KV refs)
 *   REPORT_DEFAULT_LANG   ga (default)
 *   CORS_ORIGIN           static website origin
 *
 * Dependencies: pdf-lib (functions/report/node_modules; packed by scripts/pack_functions.py).
 */
'use strict';

const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const PAPER = rgb(1, 1, 1);
const INK = rgb(0.043, 0.165, 0.290);
const INK_SOFT = rgb(0.122, 0.227, 0.373);
const BODY = rgb(0.10, 0.10, 0.10);
const MUTED = rgb(0.36, 0.40, 0.45);
const RULE = rgb(0.85, 0.85, 0.82);
const SOFT = rgb(0.95, 0.95, 0.93);
const AMBER = rgb(0.706, 0.325, 0.035);
const AMBER_SOFT = rgb(0.98, 0.95, 0.90);
const GREEN = rgb(0.09, 0.36, 0.23);

const A4 = [595.28, 841.89];
const M = 48;
const W = A4[0];
const CONTENT_W = W - M * 2;
const LANGS = {
  ga: 'Irish', fr: 'French', es: 'Spanish', cy: 'Welsh'
};

class ReportError extends Error {
  constructor(status, message) { super(message); this.status = status; this.expose = true; }
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Accept',
    'Access-Control-Expose-Headers': 'Content-Disposition,Content-Length',
    'Cache-Control': 'no-store'
  };
}

function isId(value, max = 80) {
  const s = String(value === undefined || value === null ? '' : value);
  return s.length > 0 && s.length <= max && /^[A-Za-z0-9_.:-]+$/.test(s);
}

function clamp(value, max) {
  return String(value === undefined || value === null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function formatBytes(value) {
  const n = Number(value) || 0;
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}

function formatDateOnly(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  // Event dates are date-only values (e.g. "2026-11-20"). Never append a fake
  // 00:00 time; render the calendar date as UTC so it cannot shift by timezone.
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
}

/* pdf-lib StandardFonts use WinAnsi; keep readable text, map a few common
 * non-Latin-1 letters (Welsh ŵ/ŷ, French œ) and strip anything unsupported
 * rather than throwing mid-PDF. Text is clearly a report rendering; the live UI
 * keeps original Unicode. */
function pdfText(value, max = 1800) {
  let s = String(value === undefined || value === null ? '' : value)
    .replace(/\r\n?/g, '\n')
    .replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
    .replace(/[\u2013\u2014]/g, '-').replace(/…/g, '...')
    .replace(/\u00a0/g, ' ')
    .replace(/[ŵŷŴŶ]/g, (m) => ({ 'ŵ': 'w', 'ŷ': 'y', 'Ŵ': 'W', 'Ŷ': 'Y' }[m] || m))
    .replace(/[œŒ]/g, (m) => (m === 'œ' ? 'oe' : 'OE'));
  s = s.replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, (ch) => {
    const n = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    return /^[\x20-\x7E]+$/.test(n) ? n : '?';
  });
  return s.slice(0, max).trim();
}

function fitText(text, font, size, maxWidth) {
  let s = pdfText(text, 400);
  if (font.widthOfTextAtSize(s, size) <= maxWidth) return s;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (font.widthOfTextAtSize(s.slice(0, mid) + '…', size) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, Math.max(0, lo)).replace(/\s+$/, '') + '…';
}

function wrapLines(text, font, size, maxWidth, maxLines) {
  const out = [];
  for (const para of pdfText(text, 4000).split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (let word of words) {
      let candidate = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) { out.push(line); line = ''; }
      while (font.widthOfTextAtSize(word, size) > maxWidth && word.length > 1 && out.length < maxLines) {
        let n = 1;
        while (n < word.length && font.widthOfTextAtSize(word.slice(0, n + 1), size) <= maxWidth) n += 1;
        out.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
      if (out.length >= maxLines) break;
    }
    if (line && out.length < maxLines) out.push(line);
    if (out.length >= maxLines) break;
  }
  const result = out.slice(0, maxLines);
  if (!result.length) return ['-'];
  if (result.length === maxLines && pdfText(text, 4000).length > result.join(' ').length + 3) {
    result[result.length - 1] = fitText(result[result.length - 1] + ' ... more', font, size, maxWidth);
  }
  return result;
}

function fitImage(imgW, imgH, maxW, maxH) {
  const scale = Math.min(maxW / imgW, maxH / imgH);
  return { width: imgW * scale, height: imgH * scale };
}

async function readCanonical(assetID, eventID) {
  let base = String(process.env.RIPS_GET_URL || '').trim();
  if (!base) throw new ReportError(503, 'Report service is not configured (RIPS).');
  const url = base.replace('{id}', encodeURIComponent(assetID)).replace('{eventID}', encodeURIComponent(eventID));
  let response;
  try {
    response = await fetch(url, { headers: { Accept: 'application/json', 'X-Event-ID': eventID }, signal: AbortSignal.timeout(12000) });
  } catch (error) {
    throw new ReportError(502, 'RIPS is unavailable; no report was generated.');
  }
  if (response.status === 404) throw new ReportError(404, 'Asset was not found in RIPS.');
  if (!response.ok) throw new ReportError(502, 'RIPS returned HTTP ' + response.status + '; no report was generated.');
  let doc;
  try { doc = await response.json(); } catch (error) { throw new ReportError(502, 'RIPS returned an unreadable document.'); }
  if (!doc || String(doc.id) !== String(assetID) || String(doc.eventID) !== String(eventID)) {
    throw new ReportError(502, 'RIPS canonical identity did not match the request.');
  }
  return doc;
}

async function readOriginalJpeg(doc) {
  const sas = String(process.env.MEDIA_READ_SAS || '').trim();
  if (!sas) throw new ReportError(503, 'Report service is not configured (media read).');
  let raw = String(doc.fileLocator || doc.filePath || '').trim();
  if (!raw) throw new ReportError(502, 'Canonical asset has no original media path.');
  if (!/^https?:\/\//i.test(raw)) {
    const base = String(process.env.MEDIA_BASE || '').trim().replace(/\/+$/, '');
    if (!base) throw new ReportError(503, 'MEDIA_BASE is not configured for the report service.');
    raw = base + '/' + raw.replace(/^\/+/, '');
  }
  let url;
  try { url = new URL(raw); } catch (error) { throw new ReportError(502, 'Canonical media URL is invalid.'); }
  if (!/\.blob\.core\.windows\.net$/i.test(url.hostname) || !/\/media\/originals\//i.test(url.pathname)) {
    throw new ReportError(502, 'Canonical media URL is outside the approved media container.');
  }
  if (sas && !url.search) url.search = sas.replace(/^\?/, '');
  let response;
  try {
    response = await fetch(url.href, { headers: { Accept: 'image/jpeg' }, signal: AbortSignal.timeout(20000) });
  } catch (error) {
    throw new ReportError(502, 'Original JPEG could not be read from Blob; no report was generated.');
  }
  if (!response.ok) throw new ReportError(502, 'Blob returned HTTP ' + response.status + '; no report was generated.');
  const declared = Number(response.headers.get('content-length') || 0);
  if (declared > 20 * 1024 * 1024) throw new ReportError(413, 'Original JPEG is larger than the report limit (20 MB).');
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 20 * 1024 * 1024) throw new ReportError(413, 'Original JPEG is larger than the report limit (20 MB).');
  if (bytes.length < 4 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) {
    throw new ReportError(415, 'Only JPEG originals are supported for the PDF report.');
  }
  return bytes;
}

async function translateCaption(caption, lang) {
  const endpoint = String(process.env.TRANSLATOR_ENDPOINT || '').trim().replace(/\/+$/, '');
  const key = String(process.env.TRANSLATOR_KEY || '').trim();
  if (!caption || !endpoint || !key) return { ok: false, error: 'Translation not configured / caption empty.' };
  try {
    const response = await fetch(endpoint + '/translate?api-version=3.0&to=' + encodeURIComponent(lang), {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Ocp-Apim-Subscription-Region': String(process.env.TRANSLATOR_REGION || ''),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([{ Text: caption }]),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) return { ok: false, error: 'Translation service returned HTTP ' + response.status + '.' };
    const data = await response.json();
    const text = data && data[0] && data[0].translations && data[0].translations[0] && data[0].translations[0].text;
    if (!text) return { ok: false, error: 'Translation service returned no text.' };
    return { ok: true, text: String(text), lang };
  } catch (error) {
    return { ok: false, error: 'Translation service was unavailable.' };
  }
}

async function analyzeCaption(caption) {
  const endpoint = String(process.env.LANGUAGE_ENDPOINT || '').trim().replace(/\/+$/, '');
  const key = String(process.env.LANGUAGE_KEY || '').trim();
  if (!caption || !endpoint || !key) return { ok: false, error: 'Insights not configured / caption empty.' };
  const call = async (kind) => {
    const response = await fetch(endpoint + '/language/:analyze-text?api-version=2023-04-01', {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, analysisInput: { documents: [{ id: 'caption', text: caption, language: 'en' }] } }),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    const doc = data && data.results && data.results.documents && data.results.documents[0];
    if (!doc) throw new Error('no document');
    return doc;
  };
  try {
    const [phrases, sentiment] = await Promise.all([call('KeyPhraseExtraction'), call('SentimentAnalysis')]);
    return {
      ok: true,
      keyPhrases: Array.isArray(phrases.keyPhrases) ? phrases.keyPhrases.slice(0, 12) : [],
      sentiment: sentiment.sentiment || 'neutral',
      confidenceScores: sentiment.confidenceScores || {}
    };
  } catch (error) {
    return { ok: false, error: 'Insights service was unavailable.' };
  }
}

function addFooter(page, fonts, pageNumber, totalPages) {
  const { regular, small } = fonts;
  page.drawLine({ start: { x: M, y: 46 }, end: { x: W - M, y: 46 }, thickness: 0.6, color: RULE });
  page.drawText('FrameHarbour · Event photo report', { x: M, y: 32, size: 8.5, font: regular, color: MUTED });
  page.drawText('Page ' + pageNumber + ' of ' + totalPages, { x: W - M - 54, y: 32, size: 8.5, font: regular, color: MUTED });
}

function drawLabel(page, text, x, y, font) {
  page.drawText(pdfText(text, 80).toUpperCase(), { x, y, size: 7.5, font, color: MUTED });
}

function drawMetaCard(page, fonts, x, y, w, label, value) {
  const { regular, bold } = fonts;
  page.drawRectangle({ x, y, width: w, height: 46, color: SOFT, borderColor: RULE, borderWidth: 0.5 });
  page.drawText(pdfText(label, 40).toUpperCase(), { x: x + 10, y: y + 30, size: 7, font: bold, color: MUTED });
  page.drawText(fitText(value, regular, 9.5, w - 20), { x: x + 10, y: y + 13, size: 9.5, font: regular, color: INK });
}

async function buildPdf({ doc, jpeg, translation, insights, lang }) {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fonts = { regular: fontRegular, bold: fontBold, small: fontRegular };
  const image = await pdfDoc.embedJpg(new Uint8Array(jpeg));
  pdfDoc.setTitle('FrameHarbour photo report - ' + fileNameSafe(doc.fileName));
  pdfDoc.setAuthor('FrameHarbour');
  pdfDoc.setSubject('Event photo report: canonical metadata, original JPEG, translation and caption insights');
  pdfDoc.setCreator('FrameHarbour /api/report');
  pdfDoc.setCreationDate(new Date());

  const langLabel = LANGS[lang] || lang;
  const generated = new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' }) + ' UTC';
  const eventName = pdfText(doc.eventName || 'FrameHarbour event', 120);
  const eventDate = formatDateOnly(doc.eventDate || doc.uploadedAt);
  const fileName = pdfText(doc.fileName || doc.id, 120);
  const caption = pdfText(doc.caption || '', 1800);
  const hasInsights = insights && insights.ok;
  const hasTranslation = translation && translation.ok;

  // ---------------------------------------------------------------- page 1
  const p1 = pdfDoc.addPage(A4);
  p1.drawRectangle({ x: 0, y: 0, width: W, height: A4[1], color: PAPER });
  p1.drawRectangle({ x: 0, y: A4[1] - 92, width: W, height: 92, color: INK });
  p1.drawRectangle({ x: 0, y: A4[1] - 96, width: W, height: 4, color: AMBER });
  p1.drawText('FrameHarbour', { x: M, y: A4[1] - 46, size: 24, font: fontBold, color: rgb(1, 1, 1) });
  p1.drawText('EVENT PHOTO REPORT', { x: M, y: A4[1] - 63, size: 8, font: fontRegular, color: rgb(0.80, 0.88, 0.94) });
  const generatedShort = 'Generated ' + new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
  p1.drawText(generatedShort, { x: W - M - fontRegular.widthOfTextAtSize(generatedShort, 8.5), y: A4[1] - 46, size: 8.5, font: fontRegular, color: rgb(0.86, 0.92, 0.96) });

  let y = A4[1] - 128;
  p1.drawText(fitText(eventName, fontBold, 20, CONTENT_W), { x: M, y, size: 20, font: fontBold, color: INK });
  y -= 18;
  p1.drawText(fitText(pdfText(eventDate, 80) + '  ·  ' + fileName, fontRegular, 10, CONTENT_W), { x: M, y, size: 10, font: fontRegular, color: MUTED });
  y -= 22;

  drawLabel(p1, 'Caption', M, y, fontBold);
  y -= 14;
  const capLines = wrapLines(caption || 'No caption', fontRegular, 11.5, CONTENT_W, 4);
  for (const line of capLines) { p1.drawText(line, { x: M, y, size: 11.5, font: fontRegular, color: BODY }); y -= 15.5; }
  y -= 8;

  // Photo: fit inside a framed card. Prefer RIPS dimensions only for display
  // labels; actual embed dimensions come from the JPEG bytes.
  const maxImgW = CONTENT_W - 32;
  const maxImgH = Math.min(300, Math.max(150, y - 185));
  const fit = fitImage(image.width || 1, image.height || 1, maxImgW, maxImgH);
  const frameW = fit.width + 24;
  const frameH = fit.height + 24;
  const frameX = M + (CONTENT_W - frameW) / 2;
  const frameY = y - frameH;
  p1.drawRectangle({ x: frameX, y: frameY, width: frameW, height: frameH, color: SOFT, borderColor: RULE, borderWidth: 0.6 });
  p1.drawImage(image, { x: frameX + 12, y: frameY + 12, width: fit.width, height: fit.height });
  y = frameY - 18;

  const dims = (Number(doc.width) > 0 && Number(doc.height) > 0) ? doc.width + ' × ' + doc.height + ' px' : (image.width + ' × ' + image.height + ' px');
  const cardW = (CONTENT_W - 10) / 2;
  drawMetaCard(p1, fonts, M, y - 46, cardW, 'Original file', fileName);
  drawMetaCard(p1, fonts, M + cardW + 10, y - 46, cardW, 'Dimensions', dims);
  y -= 56;
  drawMetaCard(p1, fonts, M, y - 46, cardW, 'Original size', formatBytes(doc.sizeBytes));
  drawMetaCard(p1, fonts, M + cardW + 10, y - 46, cardW, 'MIME type', doc.contentType || 'image/jpeg');
  y -= 56;
  drawMetaCard(p1, fonts, M, y - 46, cardW, 'Status', doc.status || 'published');
  drawMetaCard(p1, fonts, M + cardW + 10, y - 46, cardW, 'Uploaded', doc.uploadedAt ? formatDateTime(doc.uploadedAt) : '-');

  addFooter(p1, fonts, 1, 2);

  // ---------------------------------------------------------------- page 2
  const p2 = pdfDoc.addPage(A4);
  p2.drawRectangle({ x: 0, y: 0, width: W, height: A4[1], color: PAPER });
  p2.drawRectangle({ x: 0, y: A4[1] - 64, width: W, height: 64, color: INK });
  p2.drawRectangle({ x: 0, y: A4[1] - 67, width: W, height: 3, color: AMBER });
  p2.drawText('Photo report - caption, translation & insights', { x: M, y: A4[1] - 39, size: 15, font: fontBold, color: rgb(1, 1, 1) });

  let y2 = A4[1] - 104;
  const section = (title) => {
    p2.drawText(pdfText(title, 100), { x: M, y: y2, size: 12.5, font: fontBold, color: INK });
    y2 -= 7;
    p2.drawLine({ start: { x: M, y: y2 }, end: { x: W - M, y: y2 }, thickness: 0.7, color: RULE });
    y2 -= 17;
  };

  section('Original caption');
  for (const line of wrapLines(caption || 'No caption', fontRegular, 11.5, CONTENT_W, 8)) {
    p2.drawText(line, { x: M, y: y2, size: 11.5, font: fontRegular, color: BODY }); y2 -= 15.5;
  }
  y2 -= 12;

  section(langLabel + ' translation · Azure AI Translator');
  if (hasTranslation) {
    for (const line of wrapLines(translation.text, fontRegular, 11.5, CONTENT_W, 8)) {
      p2.drawText(line, { x: M, y: y2, size: 11.5, font: fontRegular, color: BODY }); y2 -= 15.5;
    }
  } else {
    p2.drawText(pdfText('Translation unavailable for this report - ' + (translation && translation.error ? translation.error : 'not configured'), 180), { x: M, y: y2, size: 10, font: fontRegular, color: MUTED });
    y2 -= 15;
  }
  y2 -= 14;

  section('Language insights · Azure AI Language');
  if (hasInsights) {
    const phrases = (insights.keyPhrases || []).slice(0, 8);
    if (phrases.length) {
      let chipX = M;
      let chipY = y2;
      for (const phrase of phrases) {
        const label = pdfText(phrase, 40);
        const chipW = Math.min(CONTENT_W, fontBold.widthOfTextAtSize(label, 9.5) + 18);
        if (chipX + chipW > W - M) { chipX = M; chipY -= 26; }
        p2.drawRectangle({ x: chipX, y: chipY - 9, width: chipW, height: 21, color: SOFT, borderColor: RULE, borderWidth: 0.6 });
        p2.drawText(label, { x: chipX + 9, y: chipY - 2, size: 9.5, font: fontBold, color: INK_SOFT });
        chipX += chipW + 6;
      }
      y2 = chipY - 26;
    }
    const conf = insights.confidenceScores || {};
    const sent = String(insights.sentiment || 'neutral');
    const line = 'Sentiment: ' + sent + '  ·  positive ' + Math.round((Number(conf.positive) || 0) * 100) + '% / neutral ' + Math.round((Number(conf.neutral) || 0) * 100) + '% / negative ' + Math.round((Number(conf.negative) || 0) * 100) + '%';
    p2.drawText(pdfText(line, 180), { x: M, y: y2, size: 9.5, font: fontRegular, color: BODY });
    y2 -= 15;
  } else {
    p2.drawText(pdfText('Insights unavailable for this report - ' + (insights && insights.error ? insights.error : 'not configured'), 180), { x: M, y: y2, size: 10, font: fontRegular, color: MUTED });
    y2 -= 15;
  }
  y2 -= 18;

  section('Provenance & boundaries');
  const notes = [
    'Canonical metadata read through RIPS with id + eventID check; browser values are not trusted.',
    'Original image read from the private Azure Blob: JPEG only (magic bytes checked). No PNG/HEIC conversion.',
    'Translation and Insights are live service outputs when available; unavailable services are shown as such - no fabricated AI summary.',
    'Client-safe photo report: no admin/audit/activity data. It does not replace Download original and does not add restore/undo.',
    'Prototype report - licensed Unsplash photograph; event names are fictional; not client work.',
    'Generated by FrameHarbour /api/report using pdf-lib; ' + generated + '.'
  ];
  for (const note of notes) {
    p2.drawRectangle({ x: M, y: y2 - 4, width: 4, height: 4, color: AMBER });
    for (const line of wrapLines(note, fontRegular, 9.5, CONTENT_W - 14, 4)) {
      p2.drawText(line, { x: M + 12, y: y2, size: 9.5, font: fontRegular, color: MUTED }); y2 -= 13;
    }
    y2 -= 5;
  }

  addFooter(p2, fonts, 2, 2);

  const bytes = await pdfDoc.save({ useObjectStreams: false });
  return Buffer.from(bytes);
}

function fileNameSafe(name) {
  const s = String(name || 'photo').replace(/\.jpe?g$/i, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return s || 'photo';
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
  if (method !== 'GET') {
    json(context, 405, { error: 'Method not allowed' });
    return;
  }
  try {
    const assetID = String((req.query && req.query.assetID) || '').trim();
    const eventID = String((req.query && req.query.eventID) || '').trim();
    if (!isId(assetID) || !isId(eventID)) throw new ReportError(400, 'assetID and eventID query parameters are required.');
    const requestedLang = String((req.query && req.query.lang) || process.env.REPORT_DEFAULT_LANG || 'ga').trim().toLowerCase();
    if (!LANGS[requestedLang]) throw new ReportError(400, 'lang must be one of ga, fr, es, cy.');
    if (!/^https?:\/\//i.test(String(process.env.RIPS_GET_URL || ''))) throw new ReportError(503, 'Report service is not configured (RIPS).');
    if (!String(process.env.MEDIA_READ_SAS || '').trim()) throw new ReportError(503, 'Report service is not configured (media read).');

    const doc = await readCanonical(assetID, eventID);
    // Client-safe report: only published photos. Drafts/archived are not
    // reportable (no auth/RBAC exists; do not widen non-published exposure).
    if (String(doc.status || 'published') !== 'published') {
      throw new ReportError(403, 'PDF report is available for published photos only.');
    }
    const jpeg = await readOriginalJpeg(doc);
    const caption = String(doc.caption || '');
    const [translation, insights] = await Promise.all([
      translateCaption(caption, requestedLang),
      analyzeCaption(caption)
    ]);
    let pdf;
    try {
      pdf = await buildPdf({ doc, jpeg, translation, insights, lang: requestedLang });
    } catch (error) {
      context.log.error('report PDF build failed: ' + (error && error.message ? error.message : 'unknown'));
      throw new ReportError(500, 'Could not build the PDF report.');
    }
    const safe = fileNameSafe(doc.fileName);
    context.res = {
      status: 200,
      headers: Object.assign({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="FrameHarbour-' + safe + '-report.pdf"',
        'Content-Length': String(pdf.length)
      }, corsHeaders()),
      body: pdf,
      isRaw: true
    };
  } catch (error) {
    const status = error instanceof ReportError && error.status ? error.status : 502;
    const message = error instanceof ReportError && error.expose ? error.message : 'Report generation failed; no report was produced.';
    if (!(error instanceof ReportError)) context.log.error('report handler failed: ' + (error && error.message ? error.message : 'unknown'));
    json(context, status, { error: message });
  }
};

module.exports._test = { pdfText, wrapLines, fitText, fileNameSafe, formatBytes, fitImage, buildPdf, LANGS };
