/* FrameHarbour advanced feature: Custom Question Answering (Lab 11 style).
 *
 * GET /api/qna?question=...
 *
 * Calls the deployed Azure AI Language custom question answering project
 * `frameharbour` (deployment `production`) server-side so the key never reaches
 * the browser. Returns the best FAQ answer + confidence. Required Function App
 * settings:
 *   QNA_ENDPOINT    e.g. https://<language-resource>.cognitiveservices.azure.com/
 *   QNA_KEY         Language resource key
 *   QNA_PROJECT     default: frameharbour
 *   QNA_DEPLOYMENT  default: production
 *   CORS_ORIGIN     static website origin
 */
'use strict';

const API_VERSION = '2021-10-01';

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
    context.res = {
      status: 200,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: {
        question,
        answer: String(best.answer || ''),
        confidenceScore: confidence,
        matched,
        id: best.id === undefined ? -1 : best.id,
        source: best.source || 'FrameHarbour FAQ',
        questions: Array.isArray(best.questions) ? best.questions : []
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
