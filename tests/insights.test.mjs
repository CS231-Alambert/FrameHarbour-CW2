/* Unit tests for the Azure AI Language caption-insights function.
 * Part 1: clear guard when not configured.
 * Part 2: mocked Language responses prove key-phrase + sentiment parsing and
 *         CORS headers without calling Azure or needing a key in the repo.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const insights = require('../functions/insights/index.js');

const quiet = { log: () => {} };
let context = { res: null, log: quiet.log };
delete process.env.LANGUAGE_ENDPOINT;
delete process.env.LANGUAGE_KEY;
await insights(context, { method: 'GET', query: { text: 'A joyful wedding', language: 'en' }, body: null });
if (!context.res || context.res.status !== 400 || !/not configured/i.test(context.res.body.error || '')) {
  console.error('Expected 400 not-configured guard, got', context.res);
  process.exit(1);
}
console.log('PASS insights no-config guard');

process.env.LANGUAGE_ENDPOINT = 'https://example.cognitiveservices.azure.com/';
process.env.LANGUAGE_KEY = 'test-key';
process.env.CORS_ORIGIN = 'https://frameharbour.example';
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (!String(url).includes('/language/:analyze-text')) throw new Error('unexpected URL ' + url);
  if (options.headers['Ocp-Apim-Subscription-Key'] !== 'test-key') throw new Error('missing server key');
  const payload = JSON.parse(options.body);
  const kind = payload.kind;
  const doc = kind === 'KeyPhraseExtraction'
    ? { id: 'caption', keyPhrases: ['joyful wedding', 'family', 'garden'], warnings: [] }
    : { id: 'caption', sentiment: 'positive', confidenceScores: { positive: 1, neutral: 0, negative: 0 }, warnings: [] };
  return new Response(JSON.stringify({ kind: kind + 'Results', results: { documents: [doc], errors: [] } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};
context = { res: null, log: quiet.log };
await insights(context, { method: 'GET', query: { text: 'A joyful wedding with family in the garden', language: 'en' }, body: null });
globalThis.fetch = originalFetch;
if (!context.res || context.res.status !== 200) {
  console.error('Expected 200 with mocked Language, got', context.res);
  process.exit(1);
}
const body = context.res.body;
if (!Array.isArray(body.keyPhrases) || body.keyPhrases.length !== 3 || body.sentiment !== 'positive') {
  console.error('Unexpected insights payload', body);
  process.exit(1);
}
if (context.res.headers['Access-Control-Allow-Origin'] !== 'https://frameharbour.example') {
  console.error('Missing CORS origin', context.res.headers);
  process.exit(1);
}
console.log('PASS insights key-phrase + sentiment parsing + CORS');
