# Translator — API base, code path and how to present it

Status: **2026-12-27** (verified live). Advanced feature #2. This note exists
because the Translator endpoint is an **API base, not a website** — presenting
the base URL alone can look like a placeholder or an incomplete chain.

## 1. Actual live configuration (verified 2026-12-27)

| Item | Value |
|---|---|
| Azure resource | `frameharbour-translator-20261120` (kind `TextTranslation`, location **eastasia**) |
| Resource endpoint (Portal → Keys and Endpoint) | `https://api.cognitive.microsofttranslator.com/` |
| Function setting `TRANSLATOR_ENDPOINT` | `https://api.cognitive.microsofttranslator.com` |
| Function setting `TRANSLATOR_REGION` | `eastasia` |
| Function setting `TRANSLATOR_KEY` | `@Microsoft.KeyVault(SecretUri=https://frameharbour-kv-20261226.vault.azure.net/secrets/translator-key/)` |
| Function endpoint | `translations` handled by Function App `frameharbour-inspect-20261120` `/api/translate` |
| Live call used | `POST {TRANSLATOR_ENDPOINT}/translate?api-version=3.0&to=ga` |
| Headers | `Ocp-Apim-Subscription-Key: <Key Vault secret>`, `Ocp-Apim-Subscription-Region: eastasia`, `Content-Type: application/json` |
| Body | `[{"Text":"Demo · golden aisle lights glowing at dusk"}]` |
| Live response (HTTP 200) | `{"translatedText":"Taispeántas · Soilse an aisle órga ag lonrú ag luí na gréine","to":"ga"}` |

**Why the base URL is not a fake/placeholder:** `https://api.cognitive.microsofttranslator.com`
is the official **Azure AI Translator v3 global endpoint**; the Azure resource
itself reports that exact endpoint. It is a REST API base, so opening `/` in a
browser returns **HTTP 404** (expected) and the Language-style blank root is not
applicable here. The working route is `/translate?api-version=3.0&to=...`, which
requires the key + region — without them it is not a usable endpoint.

Do **not** use `infra/functions-runbook.md` as presentation evidence: it is
marked legacy and contains generic placeholders (`<function-app>`, etc.). The
authoritative live values are in Function App settings (above) and
`js/config.js` (`translateUrl` points at the Function, not at the Translator
resource).

## 2. Code path (no canned translations, no local fallback)

`functions/translate/index.js`:

1. `GET /api/translate?text=...&to=...`; validates non-empty text, max 180 chars,
   target language regex `^[a-z]{2}(-[A-Za-z]{2,})?$`.
2. Reads `TRANSLATOR_ENDPOINT`, `TRANSLATOR_KEY`, `TRANSLATOR_REGION`;
   **if key missing → 400 `Translator is not configured`** (no fake result).
3. Real `fetch(endpoint + '/translate?api-version=3.0&to=' + to, {POST, headers, body})`.
4. Non-2xx → 400 with real Azure error; no substituted text.
5. Returns `{ translatedText, to }` from `data[0].translations[0].text`.
6. Browser `js/app.js translateCaption()` fills the caption input only; user must
   click **Save** → UIPS with ETag. E2E asserts Irish output + Save-to-persist.

Runtime live checks: E2E Translator Irish PASS; walkthrough Translator Irish +
Save PASS; live 200 for `cy`, `ga`, `fr`, `es`; unit test mocks only the test
double (not runtime). No mock or placeholder path is reachable in the deployed
static build (`$web` has only index/css/js; `/dev/mock-server.mjs`,
`/tests/*`, `/js/config.example.js`, `/js/config.local.example.js` → 404).

## 3. How to present it in the video / defence

**Show the real resource + settings + live call, never the base URL alone.**

1. Optional 2–3s: Azure Portal → resource group `frameharbour-cw2-rg` →
   **`frameharbour-translator-20261120`** → Overview/Keys and Endpoint: show
   Kind **TextTranslation**, Location **East Asia**, Endpoint
   `https://api.cognitive.microsofttranslator.com/`.
   (Never show a key value.)
2. Optional 2–3s: Function App → Configuration → `TRANSLATOR_ENDPOINT`
   (`https://api.cognitive.microsofttranslator.com`), `TRANSLATOR_REGION`
   (`eastasia`), `TRANSLATOR_KEY` = Key Vault reference (not raw).
   This is the proof the base is not a placeholder and the key is not in the browser.
3. Cut to the app: detail → Irish selected → **Translate** → Irish result
   (`Taispeántas · Soilse an aisle órga…`) → **Save** → persisted. This is the
   score-bearing proof (Advanced #2).
4. One sentence: *“Azure AI Translator v3 global endpoint in East Asia;
   server-side Function with the key in Key Vault via managed identity; no key
   reaches the browser.”*
5. **Do not** open `https://api.cognitive.microsofttranslator.com/` in the
   browser and call it an app — it returns 404 by design; it is an API base.
   Do not show legacy runbook placeholders or invented endpoint names.

## 4. Practical do/don't

- ✅ Show resource name + kind/location + endpoint, Function settings, live Irish result.
- ✅ Say “server-side / Key Vault / managed identity / region eastasia”.
- ❌ Don't claim `https://api.cognitive.microsofttranslator.com/` is a web page or “blank page failure”.
- ❌ Don't show `<function-app>` / `e.g.` comments or `infra/functions-runbook.md` as current evidence.
- ❌ Don't claim batch translation or >4 languages; current: Welsh/Irish/French/Spanish, per caption, Save persists.
- ❌ Don't show the key, KV secret value, or signed Function URL.

## 5. Related files

- Code: `functions/translate/index.js` (header comment now records live config).
- Setup: `ADVANCED-FEATURES.md`, `ENVIRONMENT.md`, `MONITORING.md`.
- Video: `VIDEO-SCRIPT.md` Translator block; `VIDEO-RUNBOOK.md` Translator presentation note.
- E2E: `scripts/e2e-live.mjs` (Translator Irish); evidence: `EVIDENCE.md`,
  `WALKTHROUGH-REPORT.md`.
