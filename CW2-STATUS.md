# CW2 status and next actions

As of **2026-12-25**. Deadline: **Wednesday 6 January 2027, 12:00 noon**
(Blackboard Ultra; strict) — **about 12 days**. Only the ≤5 minute video is
submitted; no code, PPT or documentation.

## Where the evidence lives

- Requirements + highest-mark rubric: `HIGHEST-MARKS-ASSESSMENT.md`
- Launch-readiness assessment/roadmap: `PRODUCTION-READINESS.md`
- Every-control interaction spec: `INTERACTION-SPEC.md`
- Requirement → implementation matrix: `REQUIREMENTS-MATRIX.md`
- Gaps/limitations: `GAP-REGISTER.md`
- Native connector operations: `NATIVE-CONNECTORS.md`
- Evidence log: `EVIDENCE.md`
- Video: `VIDEO-PLAN.md`, `VIDEO-SCRIPT.md`, `CODE-WALKTHROUGH.md`
- REST URIs: `URI-TABLE.md`

## Authority (corrected 2026-12-28)

1. `CourseHandbook-Requirement/Coursework 2.docx` + Handbook CW2 section/rubric + FTUG Module Guide p.12–13 (formal)
2. CW1 final deck + CW1 brief (design baseline)
3. `guidance/cw2-detailed-guidance.txt` — lecturer's spoken follow-up **subtitles** (clarification only, not formal brief/rubric text; do not treat as overriding #1)
4. `guidance/cw2-briefing-subtitles.txt` (earlier; adds face + brief code explanation)
5. CW1 feedback from Dec 22 (strengths; improve concluding reflection)
6. Practical Labs 6/8/7/10/11/12

CI/CD (updated 2026-12-28): formal brief names **Azure DevOps Pipelines**; a
build-only Azure DevOps pipeline now exists (org `frameharbour-cw2`, project
`FrameHarbour-CW2`, latest green Run 20261227.4, artifact 90,796 B) and is
connected to GitHub via the SHA-1 mirror `FrameHarbour-CW2-azure-pipelines`
(primary repo is SHA-256; Azure DevOps checkout/queue cannot read it; actual build
clones primary with agent git). No Azure creds/deploy in ADO; queued manually.
**GitHub Actions** remains auto-deploy + E2E/health/reconcile; latest green #98.
Backend Functions manual zip (tenant blocks OIDC/Kudu). See
`AZURE-DEVOPS-PIPELINE.md`. Do not claim full auto-CD/Azure DevOps deploy.
7. `cw1-build/*` internal synthesis; low-authority sample/prototype

## Media scope — resolved

- App media = **high-resolution JPEG** (CW1 slide 1). Blob holds the JPEG images;
  Cosmos holds metadata.
- The **video** is the CW2 submission recording (Blackboard), **not app media**
  and doesn't need to be in Azure.
- No in-app video upload is required by the CW2 brief, the two subtitles, or
  CW1; no dual-media scope change made.
- **Gallery now has 51 licensed Unsplash demo JPEGs** (staged in
  `../demo-assets/photos/` with `SOURCES.md` + `DATA-MANIFEST.csv`; 4×1400 px +
  47×2400 px; captions marked `Demo · ...`; demo venue `Belfast`; event name
  `FrameHarbour Demo Event`).
  Prefer replacing with own 2–4 JPEGs + real event name/date/venue; if retaining,
  disclose licensed demo photos in the video. Read SAS renewed to
  **2027-01-21T08:27Z** (the earlier SAS expired 2026-12-20; fixed).

## Wave 1 native workflow hardening (2026-12-25)

All five Logic Apps iterated and redeployed without changing URIs:
- IUPS: required/safe field guard (400) + failure compensation (deletes written blobs) + 201 Location/ETag.
- RAI: missing eventID → 400 + 502 error branch; server pagination still Wave 2.
- RIPS: missing header → 400; ETag/no-store; 404 only for NotFound, other Get failures 502.
- UIPS: allowlist body (protected fields rejected 400) + status/fileName/caption validation + If-Match → 412/409 + new ETag + server `updatedAt`.
- DIPS: both blob deletes skip missing files; failure codes; retries converge; original-missing path tested 204.
- Client: `_etag` preserved from RIPS; Save/Inspect send `If-Match`; on 409/412 the UI reloads latest and shows a toast.
- Tests: `tests/cloud-logic.test.mjs` expanded and passing live; browser conflict reload + inspect + delete passed; 51 docs/102 blobs restored. Generator `infra/build_native_workflows.py`; contracts `NATIVE-CONNECTORS.md` / `URI-TABLE.md`; evidence `EVIDENCE.md`.
- Temporary probe/test workflows (`frameharbour-probe-expr`, `frameharbour-native-iups-test`) deleted; only the five production workflows remain.

## Auto-deploy + cloud health (2026-12-25)

- GitHub Actions `build.yml` now has a `deploy` job after `build` for `main`:
  artifact `frameharbour-web` → `$web` via `AZURE_WEB_DEPLOY_SAS` (container
  `rwlc`, https-only, expires 2027-06-30; no account key) → static marker smoke
  → `scripts/cloud-health.mjs` read-only RAI/RIPS/guards.
- OIDC attempted first but blocked by student tenant (`az ad app create` →
  Insufficient privileges); no app/SP created. Fallback documented in
  `AUTO-DEPLOY.md`; `FRAMEHARBOUR_CONFIG` secret synced to current config.
- Runs: `51801687484` build+deploy success; `51801869069` exposed checkout-after-
  extract cleanup bug and fixed; `51802029840` full success incl health. Live
  `index.html` carries `<meta name="frameharbour-build" content="wave2-ci-auto-deploy">`
  proving CI-deployed bytes; live config sha256 matched local after deploy.
- Added `npm run test:health` (read-only; no temp assets) and `package.json`.
- Remaining: no staging/rollback; SAS rotation/removal after deadline; no
  delete permission so stale `$web` files are not pruned.

## Monitoring / alerts (2026-12-25)

- Action group `frameharbour-alerts` (short name `fh-alerts`), email receiver
  `owner` → `Liu-D5@ulster.ac.uk`.
- Five enabled Azure Monitor metric alerts (`frameharbour-<w>-failed-runs`) on
  Logic Apps `RunsFailed`: >4 failed runs in 15m, evaluated 5m, severity 2,
  each scoped to one workflow + linked to the action group.
- Multi-resource alert rejected for `Microsoft.Logic/workflows`, hence 5 rules.
- Handled 400/404/412 still count as failed runs → threshold is a failure-spike
  alert, not 5xx-only; no test email sent. Runbook/limits `MONITORING.md`.
- `scripts/cloud-health.mjs` / `npm run test:health` adds read-only post-deploy
  API verification (RAI/RIPS/guards; no temp assets).

## UI polish (2026-12-25)

- Tab counts (All 51 / Published 51 / Draft 0 / Archived 0) from RAI state;
  hero inspected completeness `51/51 inspected`; lazy + async gallery images;
  `Copy gallery link` button in Access with toast and fallback.
- Edge/CDP verified counts/filters/lazy attrs/copy-link (clipboard permission
  granted → exact URL); screenshot `../demo-assets/gallery-preview.png` updated.
- Auto-deploy run `51802854776` deployed the UI; screenshot shows dynamic
  expiry badge (`27d`) and copy toast.

## RAI Wave 2 pagination (2026-12-25)

- RAI now accepts optional `limit` (1..100) + `continuation` and exposes
  `X-Continuation-Token` / `X-Page-Count`; default no-limit requests up to 1000
  docs, so the current 51-item UI and client-side search/filter/sort are
  unchanged. Probe confirmed continuation is in action output headers.
- Live: default 51 docs/`X-Page-Count: 51`; `limit=12` → 12+12+12+12+3 = 51
  unique, every header count matches, final token empty; `limit=5` → 5 + token;
  missing eventID still 400. `scripts/cloud-health.mjs` now validates this
  read-only on every deploy.
- Not yet: UI server paging for >1000-event events; server-side search/filter.

## Caption enrichment + mojibake fix (2026-12-25)

- All 51 captions enriched (≤57 chars, `Demo · ` prefix) via 51 ETag-safe UIPS
  updates (51/51 200, 0 failed); fixed `01-bouquet-portrait.jpg` mojibake
  `Demo 路 ...` → `Demo · sunlit bouquet portrait with soft ivory roses`.
- `rings` search still 3/3; `51-aisle-lights.jpg` → `Demo · golden aisle lights
  glowing at dusk`; AI insights now returns `["golden aisle lights","Demo","dusk"]`.
- `DATA-MANIFEST.csv` + `SOURCES.md` captions synced; gallery screenshot refreshed.
- Still demo stock photos; captions remain honestly prefixed `Demo ·`.

## Contextual Photo help — QnA tied to core tasks (2026-12-25)

- QnA project extended from 14 → **20 pairs**: IDs 15–20 answer questions about the
  selected photo using `{{fileName}}`, `{{caption}}`, `{{dimensions}}`, `{{size}}`,
  `{{status}}`, `{{contentType}}`; runtime tests score 1.0 for all six.
- Function `/api/qna` accepts optional `context` JSON (selected asset snapshot),
  fills placeholders server-side, returns `contextual` + context summary; falls
  back to generic wording without context; local test covers 2400×3600 / 2.3 MB /
  published and no raw `{{}}` leakage.
- Detail lightbox now has **Photo help** (`#assetFaqForm`, chips for Download this
  photo / Edit caption / Translate caption / Inspect details / Delete impact)
  with context chip `51-aisle-lights.jpg · 2400×3600 px · 2.4 MB · published`.
- Action buttons mapped to real tasks: Download original (toast `Download started
  for …`), Edit caption (focus/select `editCaption`), Translate caption (calls
  Translator path), Inspect image now (calls inspector + UIPS), Review delete
  (focus + attention outline + toast `Review the Delete button — nothing was
  deleted`; no automatic delete), Analyze caption now; Gallery help maps to
  Browse gallery / Open upload / Open Access & privacy.
- Browser verified all above; main Gallery help `Deleting a photo` → answer +
  `Browse gallery` action. 20-pair FAQ synced in `QNA-SETUP.md`; docs updated.

## Orphan audit (2026-12-25/26)

- **Data:** 51 docs ↔ 102 blobs closed graph; 0 unreferenced blobs, 0 missing,
  sizes/paths/manifest/local all match; only `evt-cw2-demo` partition; QnA 20
  deployed = local; only `production` deployment.
- **Resources:** no orphan user workloads; 5 workflows, 4 Functions, 2
  connections, 1 QnA project, 5 alerts/1 action group, App Insights linked via
  Function setting; all 5 live workflow definitions now equal local generator
  (fixed CORS `Access-Control-Expose-Headers` drift on IUPS/RIPS/UIPS/DIPS).
- **Static:** removed unused `js/bootstrap.bundle.min.js` (was loaded, no
  Bootstrap JS usage) + two example configs from `$web`/artifact; `$web` now
  exactly 6 build files; artifact 6 files / 78,888 B.
- **Code/temp:** removed unused `escapeHtml`, `.asset-actions`, `.side-rail`,
  stale `evidence/` screenshots; cleaned `dev/tmp` logs/backups/local key copies
  (kept `dev/tmp/remote-check` push mirror); updated stale run IDs/runbooks.
- **Remote/mirror:** also removed stale files still present in GitHub remote
  (old `functions/crud/`, proxy `infra/workflows/`, old `evidence/`, `LICENSE`,
  `tests/cosmos-rest.cjs`, `bootstrap.bundle.min.js`) that the archive-based
  mirror sync never deleted; pushed `2e8c141`; clean CI run `51814607711`;
  `$web` stayed 6. Post-cleanup browser smoke: 0 broken resources, 0 exceptions.
- Full report: `ORPHAN-AUDIT.md`.

## Client view — read-only presentation mode (2026-12-26)

- Access now has `Copy client link` (admin only; copies `?view=client`) and
  `Preview client view`; default URL remains photographer/admin view.
- `?view=client` hides Upload, Draft/Archived tabs, copy/preview admin controls,
  the whole detail edit form, admin Photo-help chips, and upload actions; clients
  see read-only File name/Caption/Status, large preview, Download original,
  Select/Download selected, read-only Photo help (`Download this photo`,
  `Preview vs original`) and Gallery help (`Downloading photos`, `Link expiry`,
  `Privacy`); RAI list is client-filtered to published.
- QnA client view offers only Download original / Access actions; mutating
  questions get italic note `Read-only client view: this action is available to
  the photographer.`; no Edit/Delete buttons.
- Honest: UI presentation mode only, not server-side auth; API trigger URLs
  still allow writes if called directly; Access says so; identity/roles remain
  roadmap. 0 JS exceptions; browser verified admin ↔ client; screenshots
  `../demo-assets/client-view-preview.png` and refreshed `gallery-preview.png`.

## Multi-event, status distribution, contact email and CI browser E2E (2026-12-26)

> Supersedes single-event/51-published counts in the dated sections above for the
> **current** live state.

- **Two events** in `js/config.js` → `events[]`:
  - `evt-cw2-demo` — FrameHarbour Demo Event, 20 Nov 2026, Belfast, **51** photos.
  - `evt-cw2-conference` — FrameHarbour Demo Conference, 15 Oct 2026, Belfast, **8** photos (8 licensed Unsplash conference/venue images, downloaded 2026-12-26, manifest + SOURCES + local previews).
- Hero **event switcher** (`#eventSelect`, admin only): changing it updates `state.eventId`, `?event=<id>`, RAI list eventID, RIPS/UIPS/DIPS `X-Event-ID`, IUPS `eventID/eventName/eventDate`, hero title/meta/counts, cover, tabs, footer; `loadAssets` sequence guard prevents stale responses. `?event=evt-cw2-conference` deep links to the second event; old links default to first event.
- **Status distribution** applied via ETag-safe UIPS:
  - first event: **48 published / 2 draft** (`04-holding-hands.jpg`, `20-confetti-dance.jpg`) **/ 1 archived** (`42-hall-gathering.jpg`);
  - second event: **7 published / 1 draft** (`conf-08-conference-dinner.jpg`);
  - totals: **59 docs = 55 published / 3 draft / 1 archived**; admin tabs All 51 / Published 48 / Draft 2 / Archived 1 (and 8 / 7 / 1 / 0 for conference); client view filters to published (48 / 7).
- **Real contact**: `contactEmail` = `2455943464@qq.com` in live `js/config.js` (gitignored; not in repo/GitHub source). `Email the photographer` + footer `Contact` now visible with `mailto:…?subject=FrameHarbour%20access%20request`; available in admin + client views.
- **Data re-audit**: 59 Cosmos docs in 2 partitions (`evt-cw2-demo` 51, `evt-cw2-conference` 8); 118 media blobs (59 originals + 59 thumbs; 0 unreferenced, 0 missing); originals/doc sum **48,597,286 B**, live thumbs **3,559,722 B**; manifest 59 rows / local 59 JPGs + 59 previews exact; all inspected, captions non-empty, paths/sizes match; status counts 55/3/1.
- **Cloud health** now loops both events: per-event RAI list, RAI continuation pagination (51 = 5 pages; 8 = 1 page), RIPS 200+ETag, 404, missing-header 400; RAI guard once.
- **Automated browser E2E** `scripts/e2e-live.mjs` (zero npm deps; headless Chrome/Edge via CDP; `npm run test:e2e`): **24 checks** — admin initial 51/tabs 48/2/1/2 events/contact mailto, search rings 3, status tabs (draft 2, archived 1), multi-event switch + back, contextual Photo help + Edit-caption focus, client view read-only (48 published, hidden controls, read-only Photo help, no edit action), copy client link (clipboard or explicit fallback), UI temp upload → auto-inspect 320×200 → UIPS edited caption persists → DIPS delete → RIPS 404 → gallery restored 51, browser hygiene (0 JS exceptions/0 failed resources/0 console errors), guaranteed E2E temp cleanup.
- **CI**: deploy job now runs build → auto-deploy → smoke → per-event health → **browser E2E** → failure-screenshot artifact. Latest green run **`51971034303`** on `82f34e1` (earlier failures were YAML quoting of the step name and headless Linux clipboard expectation; fixed). Local E2E also PASS 24 checks; Chrome path auto-detected on ubuntu-latest.
- **Screenshots**: `../demo-assets/gallery-preview.png`, `conference-preview.png`, `client-view-preview.png` updated; `../demo-assets/photos/SOURCES.md` + `DATA-MANIFEST.csv` include second event; `../demo-assets/photos/DATA-MANIFEST.csv` now has `status` column.
- **UX fix (from screenshot review)**: the `mediaSas is set in config.js` developer warning toast used to show on the live site. It is now limited to `localhost`/`127.0.0.1`; after redeploy toasts on live initial load are empty; E2E asserts no boot toast. Screenshots refreshed fresh.
- **Video coverage (2026-12-26)**: `AZURE-EVIDENCE-MAP.md` maps B1–B11 and every 80+ descriptor to timestamp/on-screen proof/spoken phrase; `VIDEO-SCRIPT.md` rewritten as 4:50 master plan (668 spoken words), `VIDEO-RUNBOOK.md` and `VIDEO-PLAN.md` aligned; no recording yet.
- **Docs**: `INTERACTION-SPEC.md` (event switch + client link event param), `ARCHITECTURE.md`, `HIGHEST-MARKS-ASSESSMENT.md`, `PRODUCTION-READINESS.md` (L9 resolved, L10 resolved, L4 multi-event but still no events entity), `AUTO-DEPLOY.md`, `CI-CD-SETUP.md`, `ORPHAN-AUDIT.md` (post-multi-event re-audit), `EVIDENCE.md`, `VIDEO-RUNBOOK.md`/`VIDEO-SCRIPT.md` updated.

## Production hardening round (2026-12-26, after feature additions)

- **Key Vault + MI**: `frameharbour-kv-20261226` stores `translator-key`,
  `language-key`, `qna-key`; Function App system-assigned MI
  `de9b04ca-3ce3-410f-b79c-69446d9040ff` has Key Vault get/list; app settings
  `TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY` are `@Microsoft.KeyVault(…)`
  references; raw keys removed; translate/insights/qna all HTTP 200 after change.
- **Monitoring**: added `frameharbour-fn-5xx` (Function App `Http5xx > 2` / 15m,
  5m eval, severity 2 → `frameharbour-alerts`); now **8 metric alerts**.
  Created via ARM REST because CLI rejected App Service scope.
- **Budget**: `frameharbour-monthly-budget` amount 20, monthly, 2026-12-01 →
  2027-12-31, 80% Actual + 100% Forecasted notifications → owner email +
  action group; verified via ARM GET.
- **Regression**: health PASS both events; local E2E PASS 24 checks after
  hardening; no seeded data changed; no E2E leftovers.
- **Not done / blocked**: Entra identity/roles (tenant blocked app registration),
  dynamic short-lived SAS, APIM, server-side binary/malware validation,
  reconciliation/idempotency, staging/rollback, events entity/retention,
  log-based 5xx/availability/SLO. See `PRODUCTION-ROADMAP.md`.
- **Full status:** `PRODUCTION-ROADMAP.md` (matrix with evidence and boundaries).

## B-round production hardening (2026-12-26, later)

- **Alerts 8 total**: 5 Logic Apps + `frameharbour-fn-5xx` + `frameharbour-fn-latency` (avg >8000ms/15m) + KQL `frameharbour-fn-errors-log` (`FunctionAppLogs Level=Error` on workspace `frameharbour-logs-20261226`); Log Analytics workspace + Function diagnostic setting `frameharbour-fn-logs`; budget `frameharbour-monthly-budget` (20, 80% actual/100% forecast); test notification blocked by Free subscription.
- **Uptime**: `.github/workflows/uptime.yml` scheduled every 30m + manual: static homepage + per-event health.
- **Reconciliation**: `scripts/reconcile.mjs` + CI step using read+list `MEDIA_AUDIT_SAS` secret; 59 docs ↔ 118 blobs; 0 missing/unreferenced; no writes.
- **Load probe**: warmed c3/36 → 36/36, 5.4 req/s, p50 510ms, p95 753ms; cold c6/60 → 58/60, 2 RAI timeouts (10.6s, 45s) → real finding, not capacity certification; no 3,000-asset soak.
- **Backend deploy**: CI Functions action failed (Kudu 401 / publish creds REDACTED); job/secret removed. Manual `infra/deploy-functions.ps1` + `scripts/pack_functions.py` (host-first zip) works and verified all handlers 200; Compress-Archive folder-first zip caused host-no-functions; fixed/documented. Logic Apps/Key Vault/MI/alerts/budget remain manual.
- **A11y**: axe-core 4.10.2 in E2E (admin + client) → 0 WCAG A/AA violations after `.tab-count` contrast fix; **E2E 24 checks**.
- **Not done/blocked**: Entra/RBAC/owner (tenant refused), server-side binary validation (native probe 502, deleted), events/retention/consent, staging/rollback, CDN/DR, KQL strict 5xx/availability/SLO. See `PRODUCTION-ROADMAP.md` B-round.
- **Final CI**: post-B-round run in `EVIDENCE` / latest Actions; `51938795698` was pre-B-round.

## Advanced depth upgrade — QnA server-side RIPS verification (2026-12-26, later)

- User prioritised Advanced (20%) as the key video/scoring differentiator.
- **QnA no longer trusts browser context**: Function takes selected `id`+`eventID`, calls RIPS `GET /assets/{id}` with `X-Event-ID`; only if returned document matches both does it use canonical fileName/caption/status/width/height/sizeBytes/contentType and return `verified:true` / `verifiedAgainst:'RIPS'`; otherwise fallback to sanitised snapshot (`verified:false`).
- RIPS URL is a Key Vault secret `rips-url` + Function setting `RIPS_GET_URL=@Microsoft.KeyVault(...)`; KV secrets now `translator-key`, `language-key`, `qna-key`, `rips-url`; app settings 19 with 4 KV refs; MI get/list.
- Live spoof test: forged name/caption/status/size/type for 51-aisle-lights → canonical context `51-aisle-lights.jpg / 2400×3600 / 2.4 MB / published`; forged values ignored; `verified:true`.
- UI meta: `asset verified via RIPS`; client `qnaContextFor` sends eventID.
- **E2E now 24 checks** (adds Language insights, Translator, forged-context rejection; asserts canonical dimensions/meta); local `E2E PASS — 24 checks`; unit `qna.test.mjs` verified-context mock added; local tests PASS.
- Video map/script: advanced block is the scoring focus; QnA RIPS verification line added; CI mentions 24 checks; CW1 differences include second event, statuses, client view, contact.
- **CI-discovered race fixed**: slow RIPS response could overwrite a caption already changed by Translator/insights/user; `detailFormEdited()` keeps edited form values while still adopting RIPS metadata/ETag; static redeployed; E2E 24 PASS locally.
- **Video quality-tier focus**: Advanced block expanded to 62s (2:46–3:48) in `VIDEO-SCRIPT.md`; `ADVANCED-FEATURES.md` documents per-feature Azure service/integration/value/defense/tests/talk track; 4 features labelled Advanced #1–#4 + integration sentence; 728 spoken words / 4:55; runbook/map aligned.
- Still curated 20-pair QnA (not generative), no batch translate, English insights, anonymous Functions; RIPS fallback unverified; no user identity.

## Live deployment (checked 2026-12-22)

| Resource | Actual name |
|---|---|
| Resource group | `frameharbour-cw2-rg` |
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` (200) |
| Storage | `frameharbour20261120` (East Asia); `$web` + private `media` |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` (Japan East); `frameharbour/assets`, `/eventID` |
| API connections | `frameharbour-blob-conn`, `frameharbour-cosmos-conn` — Connected |
| Native Logic Apps | `frameharbour-native-iups/-rai/-rips/-uips/-dips` |
| Function App | `frameharbour-inspect-20261120` (`inspect`, `translate` only) |
| Application Insights | `frameharbour-inspect-20261120` |
| Translator | `frameharbour-translator-20261120` (F0) |
| Repo | https://github.com/CS231-Alambert/FrameHarbour-CW2 |

CRUD is native: IUPS Create blob (V2) → Create document (V3); RAI Get all
documents (V3); RIPS Get document (V2); UIPS Get → Replace (V2); DIPS Get →
Delete blob (V2) → Delete document (V2). The Function CRUD adapter is gone.

## Layout v2 (2026-12-22 evening)

Gallery-first full-width grid (4 cols at wide), full-size hash-addressable detail lightbox
(`#asset=<id>`, X/backdrop/Escape), upload modal with batch/drop/auto-inspect, dedicated
Access & privacy + Gallery help (QnA) sections below gallery. Old 360px side rail removed.
Screenshots: `../demo-assets/gallery-preview.png`, `detail-modal-preview.png`,
`upload-modal-preview.png`. Browser-tested detail, deep link, upload modal, auto/manual
inspect sync, delete, QnA and Access expiry. Details: `INTERACTION-SPEC.md` §F3.

## Verified

- Native five-endpoint cloud CRUD pass; native browser flow upload → RIPS →
  UIPS → inspect → translate → delete pass.
- Thumbnail closure 2026-12-22: browser generates max-720 px preview; IUPS writes
  original + preview; gallery renders `/media/thumbs/...`; DIPS removes original,
  preview and document.
- Gallery populated with **51 licensed demo photos** (`Demo · ...` captions): 51
  originals 46,005,453 B + 51 previews 3,002,431 B; 102 Blob objects; 51 Cosmos docs
  all inspected; 12/page Load more 12→24→36→48→51 verified; Published tab returns
  all; no claim they are the student's own event.
- Upload UX: `multiple` file input, drag & drop, batch progress, per-file naming;
  **auto-inspect** after each upload writes real width/height via UIPS. Bulk and
  drag-drop tested (test assets deleted; gallery 51, all inspected).
- GitHub Actions successful build runs: `49304677815`, `49304806247`, `49305675472`; auto-deploy/health runs: `51801687484`, `51802029840`, `51802854776`, `51803298605`, `51811835760`
  (latest); artifact `frameharbour-web`.
- API connections Connected; Functions list only inspect/translate.

## CW1 feedback (provided by student, Dec 22)

Strengths (70–79 descriptors): problem definition, technical solution,
limitations, scalability, referencing. Weakness: **“More focused reflections
could have been added”** under Concluding Comments. Implication for CW2: keep
the strong architecture/limitations narrative; add one concise, focused
reflection in the video (resource boundaries; Blob-first orphan window; static
SAS vs identity). Do not rewrite the core design.

## Highest-mark gaps / next actions

| Priority | Action |
|---|---|
| P0 | Real JPEGs + real event data; redeploy static site; record actual counts/sizes |
| P0 | Record 4:45–4:50 video (script map to 4:55 ceiling), camera on, hard stop 5:00; include code explanation, all resources, five URIs, advanced features, CI, limitations, focused reflection, AI acknowledgment |
| P0 | Edit generic AI acknowledgment to true use; include in video and Blackboard declaration |
| P1 | ✅ **Thumbnail/preview gap closed 2026-12-22**: browser-generated preview under `media/thumbs/`; delete removes both |
| P1 | Show API connections, native workflow run history, App Insights, GitHub Actions; strengthen “teachability” narrative |
| P2 | Optional auto-deploy bonus, auth/event model, batch translate, QnA follow-up prompts — only after P0/P1 secure (see `PRODUCTION-READINESS.md`) |
| — | Do **not** add in-app video upload; not required by sources; would be a CW1 change/rationale |

## Hard timeline

- Dec 22–24: real event/photos; decide G1 preview path or limitation; finalise script
- Dec 25–31: replace/confirm demo photos; rehearse; collect portal/run evidence; QnA is live; optional auto-deploy/security only if secure
- Jan 1–3: record 2 takes; trim <5:00; verify no secrets; AI acknowledgment
- Jan 4–5: submit early on Blackboard Ultra; verify receipt; buffer
- Jan 6, 12:00 noon: deadline — do not leave submission to the last hour


## UI/UX & Ask refinement (2026-12-26, later)

- **No Chinese prompts/logs**: runtime CJK scan zero; `tests/ui-language.test.mjs` in `npm test`/`test:local`; E2E `UI language hygiene` checks visible UI; no CJK in QnA answers/meta/no-match. Only planning docs/chat are Chinese.
- **Translate languages**: options now Welsh (`cy`), Irish (`ga`), French (`fr`), Spanish (`es`); Chinese removed. Live translations for cy/ga/fr/es verified; Irish: `Taispeántas · Soilse an aisle órga ag lonrú ag luí na gréine`. FAQ pairs 4/17 answers/questions updated; authoring `PATCH replace` + `PUT deployments/production`; count exactly 20 (IDs 1–20; duplicate 21/22 deleted after first malformed authoring call); runtime QnA pair 4/17 verified.
- **Detail typography**: eyebrow letter-spacing 2px → 0.6px; event-switch 0.5px; access-label 0.03em; live computed verified; v2 screenshots in `demo-assets`.
- **Ask UX**: related questions from QnA `questions`; no-match amber notice + default answer + 3 visible suggestions + `Email the photographer` mailto; `Asking…`/duplicate guard; aria-live/aria-busy; suggestions label; placeholders; Gallery help 20 pairs; Photo help RIPS-verified note. E2E: related questions, Ask no-match, Review delete, UI language; **E2E 24 checks** (`E2E PASS — 24 checks` live/local); local suite PASS.
- **Review delete**: safety preview only — focus/highlight Delete, toast `Review the Delete button — nothing was deleted`, no DIPS, modal open, 51 photos; new E2E pass; no moderation/approval workflow exists or is claimed.


## Contact fallback fix (2026-12-26, later)

- "Email the photographer" appeared unresponsive: plain `mailto:` depends on an OS default mail app; no mail app → silent no-op. Also no JS handler existed.
- Kept real mailto hrefs; added `#contactModal` contact dialog for QnA no-match, Access button and footer: selectable email, Copy (Clipboard API → fallback selects field + Ctrl+C hint + status/toast), Open email app, Close; photo-help prefills typed question + photo, Access prefills access subject; closes back to lightbox; Esc closes contact first.
- E2E within Ask no-match pass verifies dialog, email, prefilled mailto, copy feedback, close; **24 checks PASS**; screenshots `../demo-assets/contact-dialog-v2.png`, `contact-dialog-copied-v2.png`.


## Download feedback fix (2026-12-26, later)

- Real mouse CDP verified Download original actually saves `51-aisle-lights.jpg` (2,508,008 B; downloadWillBegin + progress completed). Fixes were about feedback/clarity:
  - `Download this photo` was a question chip → renamed `How do I download?`;
  - toast z-index 50 < modal 100 → raised `.toast-area` to 210;
  - persistent download cards: progress (streamed bytes), done state, manual blob `Download file` fallback, failure `Open original`, Dismiss; used by QnA actions, grid Save, Download selected;
  - `Saved`/`Downloaded` toasts changed to `Download triggered`; JS doesn't claim OS saved status.
- E2E adds `Download original feedback`, client chip label updated → **24 checks PASS**; screenshot `../demo-assets/download-card-v1.png`; docs updated.


## System review (2026-12-26, later)

- `SYSTEM-REVIEW.md`: end-to-end self-review; P0 = missing video; P1 boundaries; P2/P3 findings.
- **Review now main video flow:** 3:19–3:46 shows Delete impact → Review delete; QnA 27s, integration 3:46–3:50, CI 3:50–4:11, reflection 4:11–4:38, close 4:38–4:55; 743 words; target 4:45–4:50 (script map 4:55); runbook/caption plan aligned. Still only safety preview; no moderation/approval module.
- Fixed modal focus escape (focus trap; E2E `Modal keyboard focus trap`); manual axe on detail/QnA/download/contact: 0 violations; mobile 413px no overflow; screenshots `review-mobile-main.png`, `review-mobile-detail.png`.
- E2E **24 checks PASS**; health PASS; local tests PASS; real download 2,508,008 B. Latest CI recorded after push.


## Post-review polish (2026-12-26, later)

- First-class **Review delete** button beside Delete (admin-only) + QnA Review action; E2E both + client hidden.
- Background `inert` + top-modal focus trap; CI axe now scans detail modal; manual QnA/download/contact axe 0.
- Insights pill `Sentiment: neutral · 93% confidence`; E2E asserts.
- Mobile nav now visible at ≤860px; 390px no overflow; screenshots `review-mobile-main-v2.png`, `review-detail-v3.png`.
- **E2E 24 checks PASS**; review report updated; docs counts 23; latest CI recorded after push.


## Review delete UX correction (2026-12-26, later)

- User flagged duplicate Delete-labelled controls; removed direct `Review delete` button. Single `Delete` (and QnA `Review delete`) opens Review delete dialog: file/meta, impact list, cannot be undone, Cancel / Delete permanently; Cancel keeps photo; only Delete permanently calls DIPS; no native confirm; client hides Delete.
- E2E 24 checks PASS (Review dialog, Cancel, QnA path, temp delete via dialog, axe dialog 0); screenshot `review-delete-dialog-v1.png`; docs/video aligned; supersedes earlier first-class button.


## Screenshot visual review (2026-12-26, later)

- `VISUAL-REVIEW.md`: reviewed 12 walkthrough + mobile screenshots. Fixed: native file input Chinese “选择文件” → custom English `Choose JPEG files` + filename summary; toast dedupe/cap 2/clear on modal/QnA; stale statuses cleared on caption input/translate/save; setStatus notice fix. E2E 24 (adds picker assertion); walkthrough 23 rerun PASS; baseline 51/8; screenshots + logs refreshed.
- Observations only: QnA below fold at 1005px; 10–11px labels; lazy thumbnails after fast scroll; toast area bottom-right; client detail image large. Next: record video; wait for images/scroll settle.
