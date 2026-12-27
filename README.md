# FrameHarbour — CW2 implementation

Private event-gallery delivery for independent wedding/event photographers.

This project is the CW2 implementation baseline, built from the official
**Lab 9 Multimedia Sharing App** (Bootstrap 5 + jQuery) and tailored to the
CW1 FrameHarbour design. It is **not** the Lab 9 sample submitted as-is.

## Workspace usage

Read `../WORKSPACE-USAGE.md` before using the surrounding course files.
The lecturer's two guidance subtitle files are copied to `../guidance/`.
CW1 is the product outline; the Labs are techniques; `eventlens-*` is
low-authority reference only.

## Authority order

1. `CourseHandbook-Requirement/Coursework 2.docx` + FTUG (CW2 brief)
2. CW1 FrameHarbour design deck
3. Lab 9 sample apps (`Multimedia Sharing App`, `Asset Tracker App`)
4. `eventlens-web` / earlier self-designed prototype (visual reference only)

The selected resources and endpoint contract follow CW1:

- Storage account: static website `$web` + Blob container `media`
- Cosmos DB serverless: database `frameharbour`, container `assets`, partition key `/eventID`
- Five Logic Apps (Consumption) workflows:
  - IUPS `POST /assets`
  - RAI `GET /assets?eventID={eventID}`
  - RIPS `GET /assets/{id}` + `X-Event-ID`
  - UIPS `PUT /assets/{id}` + `X-Event-ID`
  - DIPS `DELETE /assets/{id}` + `X-Event-ID`
- DIPS order: **Blob first, document last**

## Activity trail (Option A, 2026-12-27)

In addition to the 4 advanced features, the admin asset detail now has a
read-only **History** panel: server-assigned version/time/diff in Cosmos
`activity` (`/assetID`), written by the 5th Function `/api/activity`. A 6th Function `/api/report` builds the PDF export. Events:
upload → inspector → edit/status → delete. Actor and snapshots are **claimed**
(no login/RBAC); admin-only UI, client view hides it (UI-only); no restore.
See `ACTIVITY-TRAIL.md`. E2E is now **31 checks**. Extra live API edge tests: **`npm run test:edge`** (60 checks; temp asset cleaned; see `CODE-QUALITY-REVIEW.md      code quality review, fixes and remaining risks
AZURE-DEVOPS-PIPELINE.md   Azure DevOps build-only pipeline, SHA-1 mirror, green runs
EDGE-LIVE-TESTS.md`).

**PDF photo report (additive, 2026-12-27):** the same detail has **Download PDF report** (admin + client, published only): server-side `/api/report` reads **RIPS canonical + original JPEG**, includes real Irish Translator + Language insights, and returns a 2-page PDF (photo, metadata, translation, insights, provenance). JPEG-only; client-safe; original download unchanged; not AI/audit. See `PDF-REPORT.md`.

## Current state

Live deployment rebuilt on 2026-11-20:

`https://frameharbour20261120.z7.web.core.windows.net/`

The previous resource group was deleted on 2026-11-11 to stop billing; this is
the current deployment after the rebuild.

See `ARCHITECTURE.md` and `NATIVE-CONNECTORS.md` for the live resource inventory
and the native Blob/Cosmos connector workflow design.

- [x] Front end: gallery, upload, tabs/search/sort, select/grid/list, detail, edit, delete
- [x] Five API calls implemented against configurable Logic App URLs
- [x] Local mock API for CRUD development (not a submission backend)
- [x] `tests/smoke.mjs` passes IUPS/RAI/RIPS/UIPS/DIPS
- [x] JPEG-only upload validation and X-Event-ID header
- [x] Cover from first RAI asset, Load more pagination
- [x] Advanced feature UI: Inspect image + Translate caption (Functions endpoints)
- [x] Functions JPEG parser unit test and local inspect endpoint
- [x] Translator no-key guard test
- [x] CW1 → CW2 traceability matrix
- [x] Response normalisation for Logic Apps `body`/base64 shapes
- [x] Azure Storage, Cosmos DB, five Logic Apps, Function App and Translator are deployed and tested
- [x] Five Logic Apps tested end-to-end (`tests/cloud-logic.test.mjs` / curl); evidence in `EVIDENCE.md`
- [x] Storage CORS + Logic Apps CORS/preflight verified in the browser
- [x] Functions/Translator deployed and tested (JPEG metadata, Welsh translation)
- [x] Deployed UI upload/detail/update/inspect/delete tested
- [x] Native Blob/Cosmos connector Logic Apps migrated and verified; latest auto-deploy/health runs tracked in `AUTO-DEPLOY.md` / `EVIDENCE.md`
- [x] GitHub Actions connected and successful (artifact `frameharbour-web`)
- [x] **Auto-deploy to Azure `$web` on main push** (scoped container SAS secret) + post-deploy static smoke + read-only cloud health (2026-12-25; run `51802029840`)
- [x] Read-only health check `npm run test:health` (RAI pagination, RIPS guards/ETag)
- [x] **59 licensed Unsplash photographs across 2 events**: 51 wedding (`evt-cw2-demo`) + 8 conference (`evt-cw2-conference`); all licensed, inspected and captioned (`Demo · ...`); 59 originals/59 previews/118 Blobs/59 Cosmos docs; ring search still 3
- [x] **Multi-event switcher**: event selector in hero; RAI `eventID`, RIPS/UIPS/DIPS `X-Event-ID`, IUPS `eventID/eventName/eventDate` all follow the selected event; `?event=...` URL; 51 vs 8 photos, per-event tabs
- [x] **Status distribution**: first event 48 published / 2 draft (`04-holding-hands.jpg`, `20-confetti-dance.jpg`) / 1 archived (`42-hall-gathering.jpg`); second event 7 published / 1 draft (`conf-08-conference-dinner.jpg`); total 55/3/1; tabs and client filtering exercised
- [x] **Real Access contact**: `contactEmail=2455943464@qq.com` (config only, not committed); `Email the photographer` and footer contact now live mailto with access-request subject
- [x] **Automated browser E2E in CI**: zero-dependency Chrome-CDP `scripts/e2e-live.mjs` (24 checks) runs in the deploy job after health: admin/status/search, multi-event switch, contextual Photo help + action, client view, copy client link, temporary UI upload → auto-inspect → edit → delete, cleanup, 0 JS exceptions; latest green run `51971034303`
- [x] RAI optional continuation pagination (`limit`, `continuation`, `X-Continuation-Token`, `X-Page-Count`); UI remains full-list for 51
- [x] Orphan audit: data graph closed (now 59 docs ↔ 118 blobs), 0 unreferenced Blobs, 0 workflow drift; removed unused Bootstrap JS/example configs from `$web`, dead CSS/JS, stale evidence/temp files — `ORPHAN-AUDIT.md`
- [x] Azure Monitor action group + five failure-spike alerts (`RunsFailed > 4 / 15m`) + **Function App `Http5xx > 2 / 15m` alert** (8 alerts) + **monthly cost budget** (80% Actual / 100% Forecast); see `MONITORING.md`
- [x] **Key Vault + system-assigned Managed Identity**: Function secrets `translator-key`, `language-key`, `qna-key`, `rips-url`, `cosmos-key`, `media-read-sas` are Key Vault references (6 refs) (`frameharbour-kv-20261226`); translate/insights/qna verified 200; raw keys removed from app settings; **QnA server-verifies selected asset via RIPS** (forged browser context ignored)
- [x] Production-roadmap matrix (`PRODUCTION-ROADMAP.md`): done vs partial vs tenant-blocked (Entra/OIDC, dynamic SAS, APIM, binary validation, reconciliation, staging, retention) — no faked identity
- [x] Wave 1 workflow hardening (2026-12-25): IUPS validation + compensation; UIPS allowlist + ETag/412; DIPS skip-missing retries; RAI/RIPS 400/502 JSON+CORS; cloud contract test + browser conflict reload verified
- [x] **B-round production hardening (2026-12-26)**: 8 alerts (5 Logic Apps + Function 5xx + Function latency + KQL Function errors), Log Analytics workspace + Function diagnostics, monthly budget, GitHub scheduled uptime probe, read-only CI reconciliation (docs ↔ blobs), axe WCAG A/AA in E2E (24 checks), manual host-first Function zip deploy; load probe finding documented; identity/backend CI/server-side binary validation/events/retention/staging remain blocked or not done — see `PRODUCTION-ROADMAP.md`
- [x] **Advanced depth upgrade (2026-12-26)**: QnA Function re-reads selected asset via RIPS, canonical metadata; forged context ignored; RIPS URL in Key Vault `rips-url` / `RIPS_GET_URL`; E2E adds Translator, Language insights, forged-context verification → **24 checks**
- [x] **Ask/UI refinement round (2026-12-26)**: Translate languages **Welsh/Irish/French/Spanish** (FAQ pairs 4/17 updated, QnA 20 pairs redeployed); detail letter-spacing tightened (2px → 0.6px); Ask related questions + no-match suggestions/contact/loading/a11y; `Review delete` safety E2E; **no Chinese prompts/logs** enforced by `tests/ui-language.test.mjs` + E2E; **E2E 24 checks**
- [x] **Contact fallback**: `Email the photographer`/footer contact open a visible contact dialog (email, Copy, real mailto, Close) instead of relying on a silent `mailto:`; prefilled from QnA question; E2E verifies copy feedback/close; keeps 24 checks
- [x] **Download feedback fix**: `How do I download?` question chip renamed; toast z-index raised above modal; persistent download cards with streamed bytes/progress, manual `Download file` blob fallback, failure `Open original`; real-mouse CDP verified `51-aisle-lights.jpg` saved (2,508,008 B); E2E 24 checks
- [x] **System review (2026-12-26)**: `SYSTEM-REVIEW.md`; modal keyboard focus trap added (E2E 24 checks); manual axe on detail/QnA/download/contact 0 violations; Review delete added to main video flow (3:19–3:46); finding: video is the P0 submission risk
- [x] **Post-review polish (2026-12-26)**: **single Delete entry → Review delete dialog** (Cancel keeps photo; only Delete permanently calls DIPS; QnA Review opens same dialog); modal background `inert` + focus trap; CI axe detail + Review dialog; insights pill `neutral · 93% confidence`; mobile nav visible at ≤860px; **E2E 24 checks**
- [x] **Full live walkthrough (2026-12-26)**: real Edge/CDP + real mouse/upload/download; 23 checks across gallery/select/download/upload/edit/inspect/translate/insights/QnA/contact/Review dialog/Cancel/Delete/client view/conference; 12 screenshots; temp `WALK-*` cleaned; baseline 51/8; health PASS. See `WALKTHROUGH-REPORT.md`
- [x] **Screenshot visual review (2026-12-26)**: reviewed 12 walkthrough + mobile screenshots; fixed localized Chinese native file button → custom English `Choose JPEG files`; capped/deduped/cleared toasts; cleared stale translate/insights status copy; E2E 24 (adds picker assertion); report `VISUAL-REVIEW.md`
- [x] **Final highest-band audit (2026-12-26)**: `FINAL-AUDIT.md`; files traversed, stale current docs refreshed; verdict: Implementation/Advanced strong, Azure 70–79 (not "flawless"), **Video absent → not yet 80+ / not submittable**; calibrated 78–84 with clean video
- [x] **Runtime & Translator code audit (2026-12-27)**: deployed `$web` only 6 runtime objects; dev/mock/tests/example configs 404; build excludes them; live config 5 valid endpoints 0 placeholders; Functions make real Azure calls (no canned); `TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com`, region `eastasia`, Key Vault key ref; live Irish 200; see `CODE-AUDIT.md` / `TRANSLATOR-SETUP.md`
- [x] **Expert/teachable talk guide (2026-12-27)**: `EXPERT-TEACHABLE.md`; Advanced QnA + integration lines now state the design rule (never trust browser context → RIPS re-read, verified only on id+event match), deterministic/testable curated help, one-asset-journey value, reusable rule; script 4:55 maintained
- [ ] Real-data video recording — follow `VIDEO-RUNBOOK.md` (now 59 docs across 2 events, statuses 55/3/1, four advanced features, client view, auto-deploy + browser E2E, monitoring, cut list)

## Open in VS Code

Open `D:\CourseWork\CloudNativeDevelopment\frameharbour.code-workspace` in VS
Code (or open this folder). Project settings, recommended extensions, tasks and
debug configurations are in `.vscode/`; instructions are in
[`.vscode/README.md`](.vscode/README.md).

Key tasks (`Terminal → Run Task…`):

- **FH: Validate environment**
- **FH: Run local tests (auto mock)** — starts/stops the mock for you
- **FH: Build web artifact**
- **FH: Cloud CRUD smoke (temporary asset only)** — creates/deletes its own
  test asset; leaves existing gallery unchanged; do not run while recording
- **FH: Cloud health (read-only)** — RAI/RIPS/guards only; no temp assets
- **FH: Deploy static site to Azure**
- **FH: Open live site in browser**

Pushing to `main` triggers the automatic build → deploy → static smoke →
read-only cloud health (both events) → browser E2E pipeline; see `AUTO-DEPLOY.md`.

The `test:cloud` script now verifies the existing gallery is unchanged by ID:
it creates one temporary asset, runs RIPS/UIPS/thumbnail checks, DIPS-deletes
only that asset and confirms the original IDs remain. It is safe for the demo
gallery (but adds/removes a temporary asset briefly). Since Wave 1 it also
asserts 400 guards, UIPS allowlist/validation, ETag/412, 201 Location/ETag and
404 contracts; the live suite restores the gallery to its baseline (currently 59 docs / 118 media Blob objects, 2 events).

## Run locally (mock only — do not overwrite live config)

```bash
# back up js/config.js first if it currently points at the live Azure system
cp js/config.js dev/tmp/config.live.js
cp js/config.local.example.js js/config.js
npm run dev
# open http://localhost:7071

# optional: run the whole local suite with mock auto-start (no manual server)
npm run test:local
```

The mock server exposes the same five operations and serves the static front end.
It stores assets in memory only; restarting clears them. It is a development
harness, not evidence of Azure deployment. Restore the live `js/config.js`
backup when finished.

## Configure for Azure

`js/config.js` is gitignored because it contains trigger signatures and a read SAS.
Copy `js/config.example.js` to `js/config.js` for Azure, or
`js/config.local.example.js` for the local mock, then edit it:

- replace the five `endpoints.*` values with the actual Logic App trigger URLs;
- set `mediaBase` to `https://<storage-account>.blob.core.windows.net`;
- set `event.id` to the real event partition key and `events[]` to all switchable events (first = default; `event` is kept as fallback);
- set `event.name/date/venue` to the real event (or empty, then use the RAI values);
- set `inspectUrl` and `translateUrl` to the deployed Function App;
- set `user.id/user.name` to the uploader;
- set `contactEmail` for the access request (live config uses `2455943464@qq.com`; it is gitignored, not in the repo);
- leave `mediaSas` empty unless the media container is private; never commit a SAS.

Each Logic App Consumption workflow has its own trigger URL, so the config keeps
five URLs rather than one `apiBase`.

## API contract

| Operation | Verb + URI | Request | Success |
|---|---|---|---|
| IUPS | `POST /assets` | multipart: `File`, `fileName`, `eventID`, `eventName`, `eventDate`, `userID`, `userName`, `contentType`, `sizeBytes`, `caption` | 201 + document |
| RAI | `GET /assets?eventID={eventID}` | query | 200 + array |
| RIPS | `GET /assets/{id}` | `X-Event-ID` header | 200 + document |
| UIPS | `PUT /assets/{id}` | `X-Event-ID` + JSON `fileName`, `caption`, `status` | 200 + updated document |
| DIPS | `DELETE /assets/{id}` | `X-Event-ID` header | 204 |

`X-Event-ID` is required because `{id}` alone cannot identify the Cosmos
partition key. CORS must allow `X-Event-ID` for PUT/DELETE preflight.

## Repository layout

```
index.html                 gallery page
css/styles.css             FrameHarbour tokens/layout
js/config.js               deployment configuration (only file to edit)
js/app.js                  UI + five REST calls
js/jquery-3.6.0.min.js     Lab 9 stack
js/jquery-3.6.0.min.js + Bootstrap CSS only (Bootstrap JS is not loaded)
dev/mock-server.mjs        local CRUD harness
infra/                     Azure CLI, native connector workflow generator and runbooks
                            01-storage.ps1, 02-cosmos.ps1, 03-static-site.ps1
                            04-functions.ps1, 05-translator.ps1
functions/inspect/         advanced feature: JPEG metadata inspector (auto + manual)
functions/translate/       advanced feature: caption translator
functions/insights/        advanced feature: Azure AI Language key phrases + sentiment
functions/qna/             advanced feature: Custom QnA FAQ (Search + Language project)
faq/frameharbour-faq.json  20 curated QnA pairs (source of truth)
infra/workflows-native/    five native Blob/Cosmos Logic Apps definitions
infra/build_native_workflows.py  generator for those definitions
NATIVE-CONNECTORS.md       source mapping + operation instructions for native connectors
REQUIREMENTS-MATRIX.md     requirement → source lines → implementation/verification
HIGHEST-MARKS-ASSESSMENT.md authority map, 80+ rubric evidence, media scope, 15-day plan
PROJECT-FILES.md            which files are runtime / rebuild / tests / evidence / demo data
PRODUCTION-READINESS.md     launch-grade strengths, real gaps, 14-day roadmap
INTERACTION-SPEC.md         every control, expected behaviour and verification status
azure-pipelines.yml        Azure DevOps build pipeline
tests/                     mock CRUD smoke test
VIDEO-PLAN.md              CW2 recording plan
RECORDING-SHEET.md     click-by-click recording/editing sheet (19 clips, ~739 spoken words)
VIDEO-SCRIPT.md            5-minute narration/action script (4:50 master plan)
ADVANCED-FEATURES.md       four advanced features quality dossier + 62s talk track
SYSTEM-REVIEW.md           end-to-end review: verified flows, findings, rubric lens, verdict
FINAL-AUDIT.md             file traversal vs CW2 80+ rubric: verdict (not yet 80+; video absent)
EXPERT-TEACHABLE.md        how to make expert-level/value/teachable concrete + ready Advanced lines
VIDEO-QUALITY-BASIS.md     sourcebook of video-quality rules/tips (CW2/FTUG/rubric/transcripts/PPTs/labs/CW1)
RECORDING-COCKPIT.md       exact files/lines + live actions + talk beats for recording; never-show list
CLASSMATE-FEEDBACK.md      v2 feedback triage: existing vs new; audit/tags/stats/PDF options
ACTIVITY-TRAIL.md          Option A implemented: read-only activity trail/versions (claimed actor, no restore; admin detail only)
LINK-AUDIT.md              file/link/artifact audit: 0 missing local Markdown links; public URLs + CI verified
CODE-AUDIT.md              runtime vs mock/placeholder/canned-data audit; real Function calls + Translator base
TRANSLATOR-SETUP.md        Translator v3 global endpoint/region/Key Vault + how to present it
WALKTHROUGH-REPORT.md      full real-browser walkthrough (23 checks) + WALKTHROUGH-LOG.txt
VISUAL-REVIEW.md           screenshot visual/UX review + fixes (file control, toasts, stale status)
INSIGHTS-SETUP.md          AI caption insights: flow, Azure AI Language calls, live response, limits
AZURE-EVIDENCE-MAP.md      B → Azure proof map + 80+ rubric coverage matrix
VIDEO-RUNBOOK.md           click/setup checklist, cut list, do-not-claim/redaction
VIDEO-CAPTION-PLAN.md      burned-in captions + Advanced #1–#4 labels/callouts + traps
ENVIRONMENT.md             env files, allowed regions, Node/runtime and secret constraints
GitHub repository         https://github.com/CS231-Alambert/FrameHarbour-CW2
GAP-REGISTER.md            missing items / implementation deviations
../LAB-DECODER.md          plain-language guide to Practical Labs 01-12
CODE-WALKTHROUGH.md        exact functions/lines to explain in the video
architecture/              C4/PlantUML diagrams (SVG/PNG) for the video
URI-TABLE.md               Week-8-style REST URI table for the video
.github/workflows/build.yml GitHub Actions CI pipeline
BRIEFING-NOTES.md          requirements from the lecturer's briefing
EVIDENCE.md                deployed test/evidence log
Hardening: eventID/JPEG/size validation, partition-scoped RAI, ETag, Blob cleanup
scripts/ci_build.py       local equivalent of the pipeline build
TRACEABILITY.md            CW1→CW2 requirement mapping
```

## Data discipline

The mock API is the only place with test data. The submission/video must use
real JPEG uploads and the deployed Azure resources: no seed gallery, no invented
photo counts, no client data. The CW1 design is JPEG-only; the UI rejects other
formats.

## CW2 video checklist

- [ ] Deployed static site URL visible
- [ ] Create / retrieve-all / retrieve-individual / update / delete all executed
- [ ] Five API URIs visible
- [ ] Blob object + Cosmos document both shown
- [ ] Five Logic Apps, Cosmos, Blob, CI/CD pipeline shown
- [x] Four advanced features live: inspector, translator, Language insights, Custom QnA
- [x] **Client view** (`?view=client`) read-only presentation mode + `Copy client link`/`Preview client view`; admin view keeps photographer tools; clearly UI-only (not server auth)
- [x] Contextual **Photo help** QnA inside the asset lightbox: metadata-filled answers + action buttons (Download original, Edit caption, Translate, Inspect, Review delete — never auto-delete); 20 FAQ pairs
- [ ] Differences from CW1 explained
- [ ] ≤5:00, on camera
