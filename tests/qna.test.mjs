/* Unit tests for the Custom QnA function.
 * Part 1: clear guard when not configured.
 * Part 2: mocked runtime response checks URL/project/deployment, best-answer
 *         parsing, high/low confidence flags and CORS without calling Azure.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const qna = require('../functions/qna/index.js');
const quiet = { log: () => {} };
let context = { res: null, log: quiet.log };
delete process.env.QNA_ENDPOINT;
delete process.env.QNA_KEY;
await qna(context, { method: 'GET', query: { question: 'How do I download my photos?' }, body: null });
if (!context.res || context.res.status !== 400 || !/not configured/i.test(context.res.body.error || '')) {
  console.error('Expected 400 not-configured guard, got', context.res);
  process.exit(1);
}
console.log('PASS QnA no-config guard');

process.env.QNA_ENDPOINT = 'https://example.cognitiveservices.azure.com/';
process.env.QNA_KEY = 'test-key';
process.env.QNA_PROJECT = 'frameharbour';
process.env.QNA_DEPLOYMENT = 'production';
process.env.CORS_ORIGIN = 'https://frameharbour.example';
let seenUrl = '';
let seenBody = null;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  seenUrl = String(url);
  seenBody = JSON.parse(options.body);
  if (options.headers['Ocp-Apim-Subscription-Key'] !== 'test-key') throw new Error('missing server key');
  const noMatch = seenBody.question.toLowerCase().includes('weather');
  const contextual = seenBody.question.toLowerCase().includes('this photo');
  const answers = noMatch
    ? [{ questions: [], answer: 'I could not find an answer in the FrameHarbour FAQ. Please contact the photographer.', confidenceScore: 0, id: -1, source: null }]
    : contextual
      ? [{ questions: ['How do I download this photo?'], answer: 'Download {{fileName}}: original {{dimensions}}, {{size}}, status {{status}}, caption "{{caption}}".', confidenceScore: 1, id: 15, source: 'FrameHarbour Photo Help' }]
      : [{ questions: ['How do I download my photos?'], answer: 'Open an asset and click Save.', confidenceScore: 0.97, id: 1, source: 'FrameHarbour FAQ' }];
  return new Response(JSON.stringify({ answers }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
context = { res: null, log: quiet.log };
await qna(context, { method: 'GET', query: { question: 'How do I download my photos?' }, body: null });
if (!context.res || context.res.status !== 200 || !context.res.body.matched || context.res.body.id !== 1 || context.res.body.confidenceScore !== 0.97) {
  console.error('Unexpected matched QnA result', context.res);
  process.exit(1);
}
if (!seenUrl.includes('projectName=frameharbour') || !seenUrl.includes('deploymentName=production') || seenBody.question !== 'How do I download my photos?') {
  console.error('Unexpected QnA request', seenUrl, seenBody);
  process.exit(1);
}
if (context.res.headers['Access-Control-Allow-Origin'] !== 'https://frameharbour.example') {
  console.error('Missing CORS origin', context.res.headers);
  process.exit(1);
}
context = { res: null, log: quiet.log };
await qna(context, { method: 'GET', query: { question: 'What is the weather today?' }, body: null });
if (!context.res || context.res.status !== 200 || context.res.body.matched || context.res.body.id !== -1) {
  console.error('Expected unmatched default answer, got', context.res);
  process.exit(1);
}

// Contextual photo-help answer: placeholders are filled from the browser-supplied
// selected-asset snapshot; the raw QnA template is not leaked to the user.
context = { res: null, log: quiet.log };
await qna(context, {
  method: 'GET',
  query: {
    question: 'How do I download this photo?',
    context: JSON.stringify({
      fileName: '51-aisle-lights.jpg',
      caption: 'Demo · golden aisle lights glowing at dusk',
      status: 'published',
      width: 2400,
      height: 3600,
      sizeBytes: 2450000,
      contentType: 'image/jpeg'
    })
  },
  body: null
});
if (!context.res || context.res.status !== 200 || !context.res.body.contextual || !context.res.body.context) {
  console.error('Expected contextual QnA result, got', context.res);
  process.exit(1);
}
const filled = context.res.body.answer;
if (!filled.includes('51-aisle-lights.jpg') || !filled.includes('2400×3600 px') || !filled.includes('2.3 MB') || !filled.includes('published') || filled.includes('{{')) {
  console.error('Contextual answer not filled correctly:', filled);
  process.exit(1);
}
if (context.res.body.id !== 15 || context.res.body.source !== 'FrameHarbour Photo Help') {
  console.error('Unexpected contextual QnA metadata', context.res.body);
  process.exit(1);
}
globalThis.fetch = originalFetch;
console.log('PASS QnA runtime parsing, default answer, contextual placeholders, project/deployment and CORS');
