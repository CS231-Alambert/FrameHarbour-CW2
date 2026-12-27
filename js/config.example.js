/* FrameHarbour runtime configuration - example/template.
 *
 * Copy this file to js/config.js, then replace:
 *   - the five Logic App trigger URLs (each has its own URL and signature);
 *   - the storage account media base;
 *   - the read-only media SAS;
 *   - the event and uploader values;
 *   - the Function URLs for inspect/translate.
 *
 * Never commit js/config.js with real signatures, SAS tokens or keys.
 */
window.FRAMEHARBOUR_CONFIG = {
  endpoints: {
    create: 'https://REPLACE-IUPS-TRIGGER/assets',
    list:   'https://REPLACE-RAI-TRIGGER/assets',
    get:    'https://REPLACE-RIPS-TRIGGER/assets/{id}',
    update: 'https://REPLACE-UIPS-TRIGGER/assets/{id}',
    delete: 'https://REPLACE-DIPS-TRIGGER/assets/{id}'
  },

  // Blob account root. filePath/fileLocator are joined or used directly.
  mediaBase: 'https://<storage-account>.blob.core.windows.net',

  // Read-only container SAS query string (30 days in the CW1 design).
  // Do not put a write SAS here.
  mediaSas: '',

  event: {
    id: 'REPLACE-EVENT-ID',
    name: 'REPLACE EVENT NAME',
    date: 'YYYY-MM-DD',
    venue: ''
  },

  // Multi-event switcher. `event` above is kept as the default/fallback; the
  // first entry here is the default event. Add more event objects to switch.
  events: [
    { id: 'REPLACE-EVENT-ID', name: 'REPLACE EVENT NAME', date: 'YYYY-MM-DD', venue: '' }
  ],

  user: {
    id: 'REPLACE-USER-ID',
    name: 'REPLACE USER NAME'
  },

  inspectUrl: 'https://<function-app>.azurewebsites.net/api/inspect',
  translateUrl: 'https://<function-app>.azurewebsites.net/api/translate',
  insightsUrl: 'https://<function-app>.azurewebsites.net/api/insights',
  qnaUrl: 'https://<function-app>.azurewebsites.net/api/qna',
  // Optional: read-only activity trail (defaults to inspectUrl with /inspect → /activity).
  activityUrl: 'https://<function-app>.azurewebsites.net/api/activity',

  pageSize: 12,
  contactEmail: '',
  requestTimeoutMs: 30000
};
