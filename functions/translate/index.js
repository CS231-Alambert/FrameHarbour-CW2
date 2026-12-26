/* FrameHarbour advanced feature: caption translation.
 *
 * GET /api/translate?text=...&to=cy
 *
 * Calls Azure AI Translator (Lab 12) from the server so the subscription key is
 * never exposed to the browser. Live configuration:
 *   TRANSLATOR_ENDPOINT  https://api.cognitive.microsofttranslator.com
 *                        (Azure AI Translator v3 global endpoint; the
 *                        frameharbour-translator-20261120 resource reports the
 *                        same endpoint. The base URL is an API, not a webpage:
 *                        GET / returns 404; POST /translate?api-version=3.0)
 *   TRANSLATOR_KEY       Key Vault reference -> secret translator-key via MI
 *   TRANSLATOR_REGION    eastasia (required for the regional resource/key)
 *   CORS_ORIGIN          static website origin
 */
'use strict';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
}

module.exports = async function (context, req) {
  const headers = corsHeaders();
  if (req.method === 'OPTIONS') {
    context.res = { status: 204, headers };
    return;
  }

  try {
    const text = String(req.query.text || (req.body && req.body.text) || '').trim();
    const to = String(req.query.to || (req.body && req.body.to) || 'cy').trim();
    if (!text) throw new Error('Missing text');
    if (text.length > 180) throw new Error('Text is too long for a caption translation');
    if (!/^[a-z]{2}(-[A-Za-z]{2,})?$/.test(to)) throw new Error('Invalid target language');

    const endpoint = String(process.env.TRANSLATOR_ENDPOINT || 'https://api.cognitive.microsofttranslator.com').replace(/\/+$/, '');
    const key = process.env.TRANSLATOR_KEY;
    if (!key) throw new Error('Translator is not configured');

    const response = await fetch(endpoint + '/translate?api-version=3.0&to=' + encodeURIComponent(to), {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Ocp-Apim-Subscription-Region': process.env.TRANSLATOR_REGION || '',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([{ Text: text }])
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error('Translator HTTP ' + response.status + ': ' + detail.slice(0, 200));
    }
    const data = await response.json();
    const translatedText = data && data[0] && data[0].translations && data[0].translations[0] && data[0].translations[0].text;
    if (!translatedText) throw new Error('Translator returned no text');

    context.res = {
      status: 200,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: { translatedText, to }
    };
  } catch (error) {
    context.res = {
      status: 400,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: { error: error.message }
    };
  }
};
