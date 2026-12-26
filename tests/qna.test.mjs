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
  if (String(url).includes('rips.example')) {
    if (options.headers['X-Event-ID'] !== 'evt-cw2-demo') throw new Error('missing RIPS event header');
    return new Response(JSON.stringify({
      id: 'asset-1',
      eventID: 'evt-cw2-demo',
      fileName: '51-aisle-lights.jpg',
      caption: 'Demo · canonical stored caption',
      status: 'published',
      width: 2400,
      height: 3600,
      sizeBytes: 2400000,
      contentType: 'image/jpeg'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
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

// Server-side verification: with RIPS_GET_URL configured, a forged browser
// context (wrong name/status/size/type) is replaced by canonical RIPS metadata.
process.env.RIPS_GET_URL = 'https://rips.example/assets/{id}';
context = { res: null, log: quiet.log };
await qna(context, {
  method: 'GET',
  query: {
    question: 'How do I download this photo?',
    context: JSON.stringify({
      id: 'asset-1',
      eventID: 'evt-cw2-demo',
      fileName: 'SPOOFED.jpg',
      caption: 'SPOOFED',
      status: 'archived',
      width: 1,
      height: 1,
      sizeBytes: 1,
      contentType: 'text/plain'
    })
  },
  body: null
});
const verified = context.res && context.res.body;
if (!verified || verified.verified !== true || verified.verifiedAgainst !== 'RIPS' || !verified.context || verified.context.fileName !== '51-aisle-lights.jpg' || verified.context.status !== 'published') {
  console.error('Expected verified canonical context, got', context.res);
  process.exit(1);
}
if (!verified.answer.includes('51-aisle-lights.jpg') || !verified.answer.includes('2400×3600 px') || !verified.answer.includes('2.3 MB') || !verified.answer.includes('published') || verified.answer.includes('SPOOFED') || !verified.answer.includes('canonical stored caption')) {
  console.error('Verified answer should use canonical metadata only:', verified.answer);
  process.exit(1);
}
console.log('PASS QnA server-side RIPS context verification (forged context replaced by canonical metadata)');
globalThis.fetch = originalFetch;
console.log('PASS QnA runtime parsing, default answer, contextual placeholders, project/deployment and CORS');
