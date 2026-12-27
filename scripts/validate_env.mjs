#!/usr/bin/env node
/* Validate FrameHarbour environment files against the CW2 constraints.
 *
 *   node scripts/validate_env.mjs --mode local
 *   node scripts/validate_env.mjs --mode azure
 *   node scripts/validate_env.mjs --mode template
 *
 * Checks:
 *  - runtime config structure / endpoint uniqueness / id placeholders
 *  - local vs Azure URL rules and no placeholder values in a real config
 *  - media base and read-only SAS shape
 *  - infra variable names, allowed regions, Function Node runtime
 *  - .gitignore and Azure pipeline secret-config step
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const modeArg = args.includes('--mode') ? args[args.indexOf('--mode') + 1] : 'auto';
const configArg = args.includes('--config') ? args[args.indexOf('--config') + 1] : 'js/config.js';
const errors = [];
const warnings = [];

function fail(message) { errors.push(message); }
function warn(message) { warnings.push(message); }
function check(condition, message) { if (!condition) fail(message); }

function loadConfig(file) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) { fail(`Missing config file: ${file}`); return null; }
  const sandbox = { window: {} };
  try {
    vm.runInNewContext(fs.readFileSync(full, 'utf8'), sandbox, { timeout: 1000 });
  } catch (error) {
    fail(`Config is not valid JavaScript: ${error.message}`);
    return null;
  }
  const cfg = sandbox.window.FRAMEHARBOUR_CONFIG;
  if (!cfg || typeof cfg !== 'object') { fail('window.FRAMEHARBOUR_CONFIG is missing'); return null; }
  return cfg;
}

function isLocal(url) { return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(url); }
function isHttps(url) { return /^https:\/\//i.test(url); }
function hasPlaceholder(value) { return /REPLACE|example\.com|YOUR-|xxxx/i.test(String(value || '')); }

function validateConfig(cfg, mode) {
  if (!cfg) return;
  const endpoints = cfg.endpoints || {};
  for (const key of ['create', 'list', 'get', 'update', 'delete']) {
    check(typeof endpoints[key] === 'string' && endpoints[key].length > 0, `endpoints.${key} is missing`);
  }
  if (mode === 'azure') {
    const values = Object.values(endpoints).filter((v) => typeof v === 'string');
    check(new Set(values).size === values.length, 'the five Logic App endpoints must be distinct (one trigger URL each)');
  }

  if (mode === 'local') {
    for (const [key, value] of Object.entries(endpoints)) {
      check(isLocal(value), `endpoints.${key} must be localhost in local mode`);
    }
    check(cfg.mediaBase === 'http://localhost:7071', 'mediaBase must be http://localhost:7071 in local mode');
    check(!cfg.mediaSas, 'mediaSas must be empty in local mode');
    check(isLocal(cfg.inspectUrl || ''), 'inspectUrl must be localhost in local mode');
  }

  if (mode === 'azure') {
    for (const [key, value] of Object.entries(endpoints)) {
      check(isHttps(value), `endpoints.${key} must be HTTPS in Azure mode`);
      check(!isLocal(value), `endpoints.${key} still points at localhost`);
      check(!hasPlaceholder(value), `endpoints.${key} still contains a placeholder`);
    }
    for (const key of ['get', 'update', 'delete']) {
      check(String(endpoints[key]).includes('{id}'), `endpoints.${key} must include {id}`);
    }
    check(/^https:\/\/[a-z0-9]+\.blob\.core\.windows\.net\/?$/i.test(String(cfg.mediaBase || '')), 'mediaBase must be the Blob account root');
    check(cfg.event && !hasPlaceholder(cfg.event.id), 'event.id is missing/placeholder');
    check(cfg.user && !hasPlaceholder(cfg.user.id), 'user.id is missing/placeholder');
    check(isHttps(cfg.inspectUrl || '') && !isLocal(cfg.inspectUrl), 'inspectUrl must be a deployed HTTPS Function URL');
    check(isHttps(cfg.translateUrl || '') && !isLocal(cfg.translateUrl), 'translateUrl must be a deployed HTTPS Function URL');
    if (cfg.mediaSas) {
      check(/[?&]?se=/.test(cfg.mediaSas), 'mediaSas is missing an expiry (se=)');
      check(/[?&]?sp=r(&|$)/.test(cfg.mediaSas), 'mediaSas must be read-only (sp=r)');
      check(!/[?&]?sp=[^&]*(w|d|c|a)/i.test(cfg.mediaSas), 'mediaSas must not grant write/delete/create/add');
    } else {
      warn('mediaSas is empty; the private media container will not load in the browser');
    }
  }

  if (mode === 'template') {
    check(cfg.event && cfg.event.id, 'template must include event.id');
    check(cfg.endpoints && Object.keys(cfg.endpoints).length === 5, 'template must have five endpoints');
  }

  check(Number(cfg.pageSize) > 0, 'pageSize must be a positive number');
  check(Number(cfg.requestTimeoutMs) >= 5000, 'requestTimeoutMs must be at least 5000');
}

function readText(file) {
  const full = path.join(ROOT, file);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

function validateInfra() {
  const varsExample = readText('infra/00-variables.example.ps1');
  check(varsExample.includes('00-variables.ps1 is gitignored'), 'variables template must document the gitignored local file');
  check(varsExample.includes('eastasia') && varsExample.includes('japaneast'), 'variables template must document allowed regions');

  const vars = readText('infra/00-variables.ps1');
  if (!vars) {
    warn('infra/00-variables.ps1 is absent; copy the example before deploying');
  } else {
    const allowed = ['eastasia', 'japaneast', 'malaysiawest', 'indiasouthcentral', 'indonesiacentral'];
    const location = (/\$Location\s*=\s*"([^"]+)"/.exec(vars) || [])[1];
    const cosmosLocation = (/\$CosmosLocation\s*=\s*"([^"]+)"/.exec(vars) || [])[1];
    check(allowed.includes(location), `Location "${location}" is outside the subscription's allowed-region policy`);
    check(allowed.includes(cosmosLocation), `CosmosLocation "${cosmosLocation}" is outside the allowed-region policy`);
    check(!/\$StorageAccount\s*=\s*"REPLACE/i.test(vars), 'StorageAccount is still a placeholder');
    check(!/\$CosmosAccount\s*=\s*"REPLACE/i.test(vars), 'CosmosAccount is still a placeholder');
  }

  const functionsScript = readText('infra/04-functions.ps1');
  const runtime = (/--runtime-version\s+(\d+)/.exec(functionsScript) || [])[1];
  check(runtime === '22' || runtime === '26', `Function runtime is ${runtime || 'missing'}; use Node 22 or 26 (Node 20 is EOL)`);

  const ignore = readText('.gitignore');
  check(ignore.includes('js/config.js'), '.gitignore must ignore js/config.js');
  check(ignore.includes('infra/00-variables.ps1'), '.gitignore must ignore infra/00-variables.ps1');
  check(ignore.includes('dist/'), '.gitignore must ignore local build artifacts');

  const pipeline = readText('azure-pipelines.yml');
  // The Azure DevOps pipeline is build-only and secret-free: it uses the
  // committed example config and ci_build.py, while GitHub Actions handles
  // live deployment with FRAMEHARBOUR_CONFIG. Accept either documented design.
  const buildOnly = pipeline.includes('js/config.example.js') && pipeline.includes('ci_build.py');
  check(pipeline.includes('FRAMEHARBOUR_CONFIG') || buildOnly,
    'azure-pipelines.yml must either materialise config from FRAMEHARBOUR_CONFIG or use js/config.example.js for a build-only pipeline');
  check(pipeline.includes('ArchiveFiles@2') || pipeline.includes('ci_build.py'), 'azure-pipelines.yml must build an archive');
  check(pipeline.includes('PublishPipelineArtifact@1'), 'azure-pipelines.yml must publish an artifact');
}

const cfg = loadConfig(configArg);
const mode = modeArg !== 'auto' ? modeArg : (() => {
  const urls = cfg ? Object.values(cfg.endpoints || {}) : [];
  if (urls.some((u) => /localhost|127\.0\.0\.1/.test(String(u)))) return 'local';
  if (urls.some((u) => /REPLACE|example\.com/i.test(String(u)))) return 'template';
  return 'azure';
})();
validateConfig(cfg, mode);
validateInfra();

console.log(`FrameHarbour environment validation (mode=${mode}, config=${configArg})`);
if (warnings.length) warnings.forEach((w) => console.log('WARN', w));
if (errors.length) {
  errors.forEach((e) => console.log('FAIL', e));
  console.log(`${errors.length} error(s)`);
  process.exit(1);
}
console.log('PASS environment files');
