/* Unit test for the Translator function's no-configuration guard.
 * It does not call Azure; it verifies the function fails clearly rather than
 * exposing a key or crashing when TRANSLATOR_KEY is absent.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const translate = require('../functions/translate/index.js');

delete process.env.TRANSLATOR_KEY;

const context = { res: null, log: () => {} };
await translate(context, { method: 'GET', query: { text: 'hello', to: 'cy' }, body: null });

if (!context.res || context.res.status !== 400) {
  console.error('Expected 400 without TRANSLATOR_KEY, got', context.res);
  process.exit(1);
}
if (!context.res.body || !/not configured/i.test(context.res.body.error || '')) {
  console.error('Expected a clear not-configured error, got', context.res.body);
  process.exit(1);
}
console.log('PASS Translator no-key guard');
