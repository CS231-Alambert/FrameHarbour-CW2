/* Direct Cosmos REST smoke test for the dependency-free Functions adapter.
 * Run with COSMOS_ENDPOINT and COSMOS_KEY in the environment. No secrets here.
 */
const crypto = require('node:crypto');
const endpoint = process.env.COSMOS_ENDPOINT.replace(/\/+$/, '');
const key = Buffer.from(process.env.COSMOS_KEY, 'base64');
const DB = 'frameharbour';
const COLL = 'assets';

function auth(verb, resourceType, resourceLink, date) {
  const text = [verb.toLowerCase(), resourceType.toLowerCase(), resourceLink.toLowerCase(), date.toLowerCase(), ''].join('\n') + '\n';
  return encodeURIComponent('type=master&ver=1.0&sig=' + crypto.createHmac('sha256', key).update(text).digest('base64'));
}

async function call(verb, resourceLink, { partitionKey, query, body, authType, authLink } = {}) {
  const resourceType = authType || 'docs';
  const date = new Date().toUTCString();
  const headers = {
    'x-ms-date': date,
    'x-ms-version': '2018-12-31',
    Authorization: auth(verb, resourceType, authLink || resourceLink, date),
    'Content-Type': 'application/json',
    Accept: 'application/json'
  };
  if (partitionKey) headers['x-ms-documentdb-partitionkey'] = JSON.stringify([partitionKey]);
  if (query) {
    headers['Content-Type'] = 'application/query+json';
    headers['x-ms-documentdb-isquery'] = 'True';
    headers['x-ms-documentdb-query-enablecrosspartition'] = 'True';
  }
  const response = await fetch(endpoint + '/' + ( (authType === 'colls') ? resourceLink : resourceLink ), {
    method: verb,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(verb + ' ' + response.status + ': ' + text);
  return data;
}

(async () => {
  const id = 'smoke-' + Date.now();
  const eventID = 'evt-smoke-cloud';
  const doc = { id, eventID, fileName: 'SMOKE.JPG', caption: 'cloud rest smoke' };
  console.log('create', (await call('POST', `dbs/${DB}/colls/${COLL}/docs`, { partitionKey: eventID, body: doc, authType: 'docs', authLink: `dbs/${DB}/colls/${COLL}` })).id);
  const list = await call('POST', `dbs/${DB}/colls/${COLL}/docs`, {
    authType: 'docs',
    authLink: `dbs/${DB}/colls/${COLL}`,
    query: true,
    body: { query: 'SELECT * FROM c WHERE c.eventID = @e', parameters: [{ name: '@e', value: eventID }] }
  });
  console.log('list', list.Documents.length);
  console.log('get', (await call('GET', `dbs/${DB}/colls/${COLL}/docs/${id}`, { partitionKey: eventID })).id);
  console.log('delete', (await call('DELETE', `dbs/${DB}/colls/${COLL}/docs/${id}`, { partitionKey: eventID })).id);
  console.log('COSMOS REST PASS');
})().catch((error) => { console.error(error.message); process.exit(1); });
