#!/usr/bin/env node
/* Run the local (mock-backed) test suite without manually starting the mock
 * server. The mock listens on 127.0.0.1:7071; the real Azure deployment is not
 * touched. This is the same sequence used by GitHub Actions.
 */
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mock = spawn(process.execPath, ['dev/mock-server.mjs'], { cwd: root, stdio: 'ignore' });

async function waitForMock() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const response = await fetch('http://127.0.0.1:7071/health');
      if (response.ok) return;
    } catch {
      // not ready yet
    }
    await sleep(250);
  }
  throw new Error('Mock server did not become ready on http://127.0.0.1:7071');
}

function run(args) {
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) process.exitCode = result.status || 1;
  return result.status === 0;
}

try {
  await waitForMock();
  console.log('Mock server ready on http://127.0.0.1:7071');
  const steps = [
    ['scripts/validate_env.mjs', '--mode', 'auto'],
    ['tests/functions.test.mjs'],
    ['tests/translator.test.mjs'],
    ['tests/insights.test.mjs'],
    ['tests/qna.test.mjs'],
    ['tests/activity.test.mjs'],
    ['tests/ui-language.test.mjs'],
    ['tests/smoke.mjs'],
  ];
  for (const args of steps) {
    if (!run(args)) break;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  mock.kill();
}
