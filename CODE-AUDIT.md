# Code audit — real chain vs mocks/placeholders

Date: **2026-12-27**. Scope: **runtime code and deployed static/Function/Logic
Apps paths**, not Markdown. Question: could the functional chain look complete
because of placeholders, local mocks or canned responses? And how is the
Translator API base actually wired/presented?

## 1. Runtime verdict

**No mock/placeholder/canned-data path is reachable in the deployed system.**

| Layer | Code / live check | Verdict |
|---|---|---|
| Deployed static site | `$web` objects: `index.html`, `css/bootstrap.min.css`, `css/styles.css`, `js/app.js`, `js/config.js`, `js/jquery-3.6.0.min.js` (6). `/dev/mock-server.mjs` → 404, `/tests/fixtures/test.jpg` → 404, `/js/config.example.js` → 404, `/js/config.local.example.js` → 404, `/faq/frameharbour-faq.json` → 404 | only runtime front-end; no mock/dev/tests exposed |
| Build | `scripts/ci_build.py:18` `INCLUDE = ["index.html","css","js"]`; `:30` excludes all config example/local files; `infra/03-static-site.ps1:24-47` copies only index/css/js, removes example configs/bootstrap JS | mock/dev/tests never in artifact |
| Config | Live `js/config.js` loaded programmatically: 5 endpoints, 0 bad (`REPLACE`, localhost, example.com, non-HTTPS), `mediaBase` HTTPS, `mediaSas` present, 2 events. `js/app.js:1866-1877` `configProblems()` rejects placeholder endpoints and localhost on a deployed hostname (`:1869-1874`); `apiRequest` rejects `REPLACE` templates (`:258-260`) | no placeholder chain can silently run live |
| `dev/mock-server.mjs` | Header `:1-8`: *“Local mock … development harness only. It is NOT the CW2 submission backend: the graded video must use the deployed Azure Blob + Cosmos + Logic Apps.”* Used only by `npm run dev` / `npm test` local; not imported by app/build | honest local harness, not live |
| `tests/*` | Unit tests mock Azure HTTP responses to test parsing/CORS/guards (`tests/qna.test.mjs`, `translator.test.mjs`, `insights.test.mjs`, `functions.test.mjs`); tests only, never bundled/served | test doubles isolated |
| E2E / walkthrough | `scripts/e2e-live.mjs` targets live base + live APIs; creates real temp upload, inspects, edits, deletes, checks RIPS 404; 30 checks. `WALKTHROUGH-REPORT.md` real browser/mouse/download; temp cleaned; baseline 51/8 | real-chain evidence |
| Gallery data | 59 **licensed real JPEGs** (`../demo-assets/photos`), 59 docs, 118 blobs; counts computed from loaded state in `js/app.js renderEventHeader()` (`:446-460`), not hardcoded. `tests/fixtures/test.jpg` is only used for E2E/walkthrough temp asset, then DIPS-deleted; not in gallery | no synthetic/fake assets in gallery |

## 2. Function-by-function: real network calls, no fake fallback

| Function | Real code path | Failure behaviour | Fake/canned fallback? |
|---|---|---|---|
| **Inspector** `functions/inspect/index.js` | HEAD + Range GET of the Blob (`:84, :87`); JPEG magic check `FF D8` (`:42`); SOF width/height `readUInt16BE` (`:51-56`); returns `width/height/sizeBytes/contentType` | non-2xx → 400 error; non-JPEG bytes → 200 with `width:null,height:null` (no fabricated dims) | **No** hardcoded dimensions; 320×200 E2E is the real fixture, 2400×3600 live is real asset |
| **Translator** `functions/translate/index.js` | real `fetch(endpoint + '/translate?api-version=3.0&to=…')` (`:44`); key + region headers; response parsed from `data[0].translations[0].text`; requires `TRANSLATOR_KEY` (`:35-36`) | missing key → 400 `Translator is not configured`; non-2xx → 400 with Azure error; no text → 400 | **No** canned translation; live Irish 200 verified (see `TRANSLATOR-SETUP.md`) |
| **Insights** `functions/insights/index.js` | two real `fetch` calls to Azure AI Language `/language/:analyze-text?api-version=2023-04-01` (`:25, :62-63`): KeyPhraseExtraction + SentimentAnalysis | missing endpoint/key → 400; Azure errors → 400 | **No** hardcoded key phrases/sentiment; live neutral 0.93 verified |
| **QnA** `functions/qna/index.js` | real `fetch` to Azure AI Language QnA runtime (`:147`); 20-pair project; `verifyContext()` fetches RIPS (`:71`) and only uses canonical metadata if id+eventID match (`:63-95`); `verified:true/false`, `verifiedAgainst` (`:176`) | RIPS unavailable/mismatch → falls back to sanitised browser snapshot with **`verified:false`**; UI only appends `asset verified via RIPS` when true; missing QnA config → 400; no match → Azure default answer | **No** canned answers beyond the deployed 20 curated FAQ pairs (QnA service); no fake “verified” flag; fallback is explicit and E2E forged-context test rejects spoofed fields |
| **Activity** `functions/activity/index.js` | real Cosmos REST query/create into `frameharbour/activity` with Key Vault-ref `COSMOS_KEY` (`:...`); 8-attempt auth/rate retry; server version/time/diff; actor + snapshots marked claimed; GET/POST only, no update/delete event API | missing config → 503; Cosmos unavailable → 502 after retries, core CRUD unaffected; no-op diff → skipped; unsafe IDs/body → 400; invalid JSON → 400 | **No canned history**; claimed actor/snapshot disclosed; E2E 30 checks + unit; admin-only UI, client hidden |
| **PDF report** `functions/report/index.js` | real RIPS canonical read (id+eventID verified), real Blob original JPEG read (FF D8; published-only), real Translator + Language calls, server-side `pdf-lib` 2-page PDF; GET binary `application/pdf`; pdf-lib in report/node_modules | missing config → 503; RIPS/Blob unavailable → 502; non-published → 403; non-JPEG → 415; >20MB → 413; optional Translator/Insights failure shown as unavailable (never faked); draft 403; no QnA/admin/audit data | **No canned PDF/data**; live 2,513,978-byte PDF, 2 pages, `/DCTDecode`, real Irish + insights text; E2E 30 checks; client-safe published-only; JPEG-only |
| **Logic Apps** `infra/workflows-native/*.json` | 5 native workflows: Blob/Cosmos connector actions; actual trigger URLs in live `js/config.js`; health/E2E verify 201/200/200/200/204 + 404 | native connector errors / documented guards | no mock backend; `dev/mock-server` is separate and never deployed |

## 3. Translator API base — what it is and how to present it

Full note: **`TRANSLATOR-SETUP.md`**.

- Live resource: `frameharbour-translator-20261120`, kind `TextTranslation`,
  location `eastasia`, endpoint **`https://api.cognitive.microsofttranslator.com/`**.
- Function settings: `TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com`,
  `TRANSLATOR_REGION=eastasia`, `TRANSLATOR_KEY=@Microsoft.KeyVault(.../translator-key/)`.
- This is the **official Azure AI Translator v3 global endpoint**, and the Azure
  resource reports the same endpoint. It is **not a placeholder** and not a
  webpage: `GET /` returns **404** by design; the working route is
  `POST /translate?api-version=3.0&to=ga` with key + region.
- Live 200 proof (2026-12-27): `{"translatedText":"Taispeántas · Soilse an aisle órga ag lonrú ag luí na gréine","to":"ga"}`.
- `functions/translate/index.js` header comment now records the live config and
  warns the base is an API (not a webpage). Legacy `infra/functions-runbook.md`
  generic placeholders are marked legacy and must not be used as evidence.

### Presentation in the video / defence

1. Show **Portal resource** `frameharbour-translator-20261120` (Kind TextTranslation,
   East Asia, Endpoint `https://api.cognitive.microsofttranslator.com/`) — key
   values never on screen; **or** Function Configuration with
   `TRANSLATOR_ENDPOINT`, `TRANSLATOR_REGION`, `TRANSLATOR_KEY` = Key Vault ref.
2. Cut to the app: Irish → Translate → real Irish caption → Save.
3. Say: *“Azure AI Translator v3 global endpoint, region East Asia, server-side
   Function, key in Key Vault via managed identity — no key in the browser.”*
4. **Do not** open the base URL as a webpage; do not show legacy placeholders;
   do not claim batch translation or >4 languages.

## 4. Things that could look like fake/placeholder — and why they are not

| Appearance | Reality |
|---|---|
| `TRANSLATOR_ENDPOINT e.g. …` in old code comments / `functions-runbook.md` | Live setting is exact global endpoint; comment updated; legacy runbook marked legacy |
| `https://api.cognitive.microsofttranslator.com/` root 404 | API base, not website; `/translate?api-version=3.0` works with key/region; resource reports same endpoint |
| `dev/mock-server.mjs` in repo | local-only harness; not built/served; `/dev/...` 404 on live; header explicitly says not CW2 backend |
| `tests/fixtures/test.jpg` | only E2E/walkthrough temp upload; real Blob/Cosmos roundtrip; DIPS-deleted; baseline 51/8 |
| `faq/frameharbour-faq.json` | curated FAQ source (20 pairs) deployed to real QnA project; not generative; not served as static file |
| QnA `verified:false` fallback | only when RIPS unavailable/mismatch; UI lacks `asset verified via RIPS`; forged context ignored when verified; E2E covers both |
| Live `/js/config.js` is public | contains capability URLs + read-only SAS (needed by browser); contains **no** Translator/Language/QnA keys; AI keys are Key Vault refs; `.gitignore` keeps it out of repo |
| `dev/tmp`, `dist/` local | gitignored; not in `$web` (6 objects) or repo |

## 5. Residual checks / honest limits

- Static `$web` uses a read-only 30-day SAS in browser config — capability access,
  not authentication; no identity/RBAC (CW1 boundary).
- QnA curated 20 pairs, non-generative; RIPS fallback unverified if RIPS down.
- Translator 4 languages, no batch; Insights English-leaning; Functions anonymous
  capability URLs (key only in Key Vault/MI for AI services).
- PDF report (additive): server-side Azure Function, published-only, JPEG-only, client-safe; **not AI/audit/security report**; no QnA/restore/WORM; media read SAS in Key Vault (expires 2027-01-21); anonymous capability endpoint; E2E 30; see `PDF-REPORT.md`.
- Activity trail (Option A): **not a security audit** — actor/before/after are
  client-claimed, no login/RBAC, UI-only client hiding, read-only/no restore,
  no WORM; activity Function anonymous; `cosmos-key` in Key Vault (data-plane key;
  production would use MI/RBAC). E2E 30 checks; see `ACTIVITY-TRAIL.md` and `PDF-REPORT.md`.
- No server-side binary/malware validation; browser validates type/size; Inspector
  parses JPEG after upload (not antivirus).
- No video recorded yet — only submission missing.

## 6. Reproduction commands

```text
node scripts/e2e-live.mjs --base https://frameharbour20261120.z7.web.core.windows.net/ --config js/config.js   # 30 checks live
node dev/tmp/walkthrough.mjs   # full real-browser chain (local dev script; 23 checks)
curl -s -X POST "<live translateUrl>&text=...&to=ga"   # real Function; URL in gitignored js/config.js
az functionapp config appsettings list -n frameharbour-inspect-20261120 -g frameharbour-cw2-rg   # live endpoint/region/KV refs
az cognitiveservices account show -n frameharbour-translator-20261120 -g frameharbour-cw2-rg    # TextTranslation / eastasia / global endpoint
```
