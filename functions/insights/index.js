/* FrameHarbour advanced feature: Azure AI Language caption insights.
 *
 * GET /api/insights?text=...&language=en
 *
 * Calls Azure AI Language (Text Analytics) server-side so the key never reaches
 * the browser. Returns key phrases + sentiment for the caption; the UI shows
 * chips that search the gallery. Required Function App settings:
 *   LANGUAGE_ENDPOINT  e.g. https://<resource>.cognitiveservices.azure.com/
 *   LANGUAGE_KEY
 *   CORS_ORIGIN        static website origin
 */
'use strict';

const API_VERSION = '2023-04-01';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Accept'
  };
}

async function analyze(kind, text, language, endpoint, key) {
  const response = await fetch(endpoint + '/language/:analyze-text?api-version=' + API_VERSION, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      kind: kind,
      analysisInput: { documents: [{ id: 'caption', text: text, language: language }] }
    })
  });
  const body = await response.text();
  if (!response.ok) throw new Error('Language ' + kind + ' HTTP ' + response.status + ': ' + body.slice(0, 180));
  const data = JSON.parse(body);
  const doc = data && data.results && data.results.documents && data.results.documents[0];
  if (!doc) throw new Error('Language ' + kind + ' returned no document');
  return doc;
}

module.exports = async function (context, req) {
  const headers = corsHeaders();
  if (req.method === 'OPTIONS') {
    context.res = { status: 204, headers };
    return;
  }
  try {
    const text = String((req.query && req.query.text) || (req.body && req.body.text) || '').trim();
    const language = String((req.query && req.query.language) || 'en').trim();
    if (!text) throw new Error('Missing caption text');
    if (text.length > 500) throw new Error('Caption is too long for analysis');
    if (!/^[a-z]{2}$/.test(language)) throw new Error('Invalid language');

    const endpoint = String(process.env.LANGUAGE_ENDPOINT || '').replace(/\/+$/, '');
    const key = process.env.LANGUAGE_KEY;
    if (!endpoint || !key) throw new Error('Azure AI Language is not configured');

    const [keyPhrasesDoc, sentimentDoc] = await Promise.all([
      analyze('KeyPhraseExtraction', text, language, endpoint, key),
      analyze('SentimentAnalysis', text, language, endpoint, key)
    ]);
    context.res = {
      status: 200,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: {
        text,
        language,
        keyPhrases: Array.isArray(keyPhrasesDoc.keyPhrases) ? keyPhrasesDoc.keyPhrases : [],
        sentiment: sentimentDoc.sentiment || 'neutral',
        confidenceScores: sentimentDoc.confidenceScores || {}
      }
    };
  } catch (error) {
    if (typeof context.log.error === 'function') context.log.error('FrameHarbour insights error', error);
    else context.log('FrameHarbour insights error: ' + error.message);
    context.res = {
      status: 400,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: { error: error.message }
    };
  }
};
