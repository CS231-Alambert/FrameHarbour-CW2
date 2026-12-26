> **Legacy note (2026-12-26):** Translator live config is the v3 global endpoint `https://api.cognitive.microsofttranslator.com` with region `eastasia` and Key Vault key ref — see `TRANSLATOR-SETUP.md`; placeholders below are legacy.
>
>  historical function setup notes; current secrets are Key Vault refs (`translator-key`, `language-key`, `qna-key`, `rips-url`) — see `MONITORING.md` / `CW2-SUBMISSION.md`.

> Status (updated 2026-12-25): Function App `frameharbour-inspect-20261120` hosts **four** advanced-feature endpoints: `inspect`, `translate`, `insights`, `qna`. The CRUD Function adapter was removed in the native connector migration; see `../NATIVE-CONNECTORS.md`. Current resource group is `frameharbour-cw2-rg` (East Asia); old `frameharbour-rg`/UK South references below are historical.

# Functions and advanced features runbook

Four advanced-feature handlers are implemented in `functions/` (the list below may predate insights/qna; see `QNA-SETUP.md` and `../EVIDENCE.md`):

1. **JPEG inspector** — `GET /api/inspect?url=<blob-url>`
   - HEAD for size/content-type
   - ranged GET and JPEG SOF parsing for width/height
   - encoded image is never re-uploaded through the API
2. **Caption translator** — `GET /api/translate?text=...&to=cy`
   - calls Azure AI Translator server-side
   - the subscription key stays in Function App settings

These are the CW2 advanced features (brief body says at least two; the heading
says one, so deliver two).

## Create the Function App

In `frameharbour-rg`, create a **Function App** (Consumption, Node.js 20 or 18,
UK South). Then deploy the `functions/` folder from VS Code or Core Tools:

```powershell
cd functions
func azure functionapp publish <function-app-name>
```

Add app settings:

| Setting | Value |
|---|---|
| `ALLOWED_MEDIA_HOST` | `<storage-account>.blob.core.windows.net` |
| `TRANSLATOR_ENDPOINT` | `https://api.cognitive.microsofttranslator.com` |
| `TRANSLATOR_KEY` | Translator key |
| `TRANSLATOR_REGION` | Translator region, if regional |
| `CORS_ORIGIN` | static website origin |

Configure Function App **CORS** to allow the static website origin and the
headers `Content-Type` (GET requests are simple, but OPTIONS must work).

## Wire the front end

Edit `js/config.js`:

```js
inspectUrl: 'https://<function-app>.azurewebsites.net/api/inspect',
translateUrl: 'https://<function-app>.azurewebsites.net/api/translate',
```

Then:

- **Inspect image** in the detail panel calls the inspector and persists
  `sizeBytes`, `contentType`, `width`, `height` through UIPS.
- **Translate** reads the caption, calls Translator, puts the translation in the
  caption field; the user still presses **Save** to persist it through UIPS.

This keeps the main CRUD path on Logic Apps and uses Functions only for
supplementary processing.

## Translator resource

Create an **Azure AI Translator** resource (free F0 if available), copy one key
and the region into the Function App settings. Do not put the key in
`js/config.js`.

## Video evidence

Show:

1. `GET /api/inspect?...` returning `sizeBytes`, `contentType`, `width`, `height`.
2. The same values in the Cosmos document after UIPS.
3. A caption translated to Welsh/French and saved.
4. The Function App's function list and the two function names.
