/* Local-development configuration - copy to js/config.js only when running
 * dev/mock-server.mjs. Never deploy this file.
 */
window.FRAMEHARBOUR_CONFIG = {
  endpoints: {
    create: 'http://localhost:7071/api/assets',
    list:   'http://localhost:7071/api/assets',
    get:    'http://localhost:7071/api/assets/{id}',
    update: 'http://localhost:7071/api/assets/{id}',
    delete: 'http://localhost:7071/api/assets/{id}'
  },
  mediaBase: 'http://localhost:7071',
  mediaSas: '',
  event: {
    id: 'evt-local-001',
    name: 'Local test event',
    date: '2026-11-11',
    venue: ''
  },
  events: [
    { id: 'evt-local-001', name: 'Local test event', date: '2026-11-11', venue: '' }
  ],
  user: { id: 'local-user', name: 'Local user' },
  inspectUrl: 'http://localhost:7071/api/inspect',
  translateUrl: '',
  insightsUrl: '',
  qnaUrl: '',
  activityUrl: '',
  pageSize: 12,
  contactEmail: '',
  requestTimeoutMs: 30000
};
