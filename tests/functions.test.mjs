/* Unit test for the JPEG header parser used by the inspect Function. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const inspect = require('../functions/inspect/index.js');
const fixture = process.env.TEST_JPEG || path.join(__dirname, 'fixtures', 'test.jpg');

if (!fs.existsSync(fixture)) {
  console.error('Missing test JPEG:', fixture);
  process.exit(1);
}

const dims = inspect.jpegSize(fs.readFileSync(fixture));
if (!dims || dims.width !== 320 || dims.height !== 200) {
  console.error('Unexpected JPEG dimensions:', dims);
  process.exit(1);
}
console.log('PASS JPEG parser 320x200');
