# CW2 evidence log

## Current deployment — native connector migration (2026-12-14)

| Resource | Actual name |
|---|---|
| Resource group | `frameharbour-cw2-rg` |
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` |
| Storage | `frameharbour20261120` (East Asia), `$web` + private `media` |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` (Japan East), `frameharbour/assets`, `/eventID` |
| API connections | `frameharbour-blob-conn`, `frameharbour-cosmos-conn` — Connected |
| Native Logic Apps | `frameharbour-native-iups`, `-native-rai`, `-native-rips`, `-native-uips`, `-native-dips` |
| Function App | `frameharbour-inspect-20261120` — `inspect` + `translate` only |
| Translator | `frameharbour-translator-20261120` (F0) |

The earlier `frameharbour-iups`… proxy workflows were deleted; `functions/crud`
was removed from source and deployment. Verified Function routes now list only
`inspect` and `translate`.

### Native cloud CRUD test

Using `tests/cloud-logic.test.mjs` against the native workflows:

```text
RAI 200 0
IUPS seed 201 c55b7867-...
RIPS 200 c55b7867-...
UIPS 200 seed for cloud test / logic test
IUPS 201 4942bf96-...
DIPS 4942bf96-... 204
DIPS c55b7867-... 204
CLOUD LOGIC APPS PASS
```

IUPS action trace: Compose `guid()` → Create blob (V2) → Create or update
document (V3) → 201. RAI action: Get all documents (V3), partition-scoped.
RIPS: Get a document (V2). UIPS: Get document (V2) → Replace document (V2).
DIPS: Get document (V2) → Delete blob (V2) → Delete document (V2) → 204.

Native browser test on the live site (Edge/CDP):
upload `NATIVE_BROWSER.JPG` → `Uploaded NATIVE_BROWSER.JPG. Refreshing gallery.`
→ detail → caption save `Saved.` → inspect `Inspected and saved metadata.` →
translate caption → delete `Deleted.` and gallery count 0.

Blob V2 `FileLocator` was connector-encoded, so the workflow builds the stored
`fileLocator` from the storage account endpoint + returned `Path`; native DIPS
uses `filePath` for Delete blob (V2), confirmed by the 204 above.

### GitHub Actions

Repository: `https://github.com/CS231-Alambert/FrameHarbour-CW2`.

- Successful run 49291840896 used the real `FRAMEHARBOUR_CONFIG` secret.
- Successful run 49292078696 followed docs changes.
- Successful run 49294273709 followed CRUD/security hardening docs.
- Workflow: `.github/workflows/build.yml`; `actions/checkout@v7` (required for
  the SHA-256 remote); Node 22; tests; build; artifact `frameharbour-web`.
- Native migration commit `0c0de0d` triggered run `49304677815` — success.
- Latest docs/native snapshot run `49304806247` — success.
  The local repo is SHA-1 while the GitHub repo is SHA-256, so pushes were
  done through a SHA-256 mirror clone.

## Earlier adapter architecture (superseded 2026-12-14)

The earlier deployed design used five proxy Logic Apps calling a Function
`/api/crud` adapter that implemented raw Cosmos REST HMAC and Blob write-SAS
access. It passed the same CRUD tests, but was replaced because the handbook/Lab
6/8 expect native Blob/Cosmos connector actions. Its code and evidence remain in
git history, not in the active data path.

### Earlier hardening (still useful concepts)

The adapter added eventID/asset-id/JPEG magic-byte/size validation, partition-
scoped RAI, ETag checks and orphan cleanup. Native connector resources validate
through the connector; native workflows enforce the five-endpoint contract,
DIPS ordering and CORS. Current limitations are static read SAS/no identity and
Functions inspect/translate remaining HTTP endpoints.

## Security

`js/config.js` (Logic App trigger signatures + read SAS) and
`infra/00-variables.ps1` are gitignored. Blob/Cosmos connection keys live in
`Microsoft.Web/connections`; Translator key is a Function App setting. No key is
in the browser.

## Thumbnail/preview closure + SAS renewal (2026-12-22)

- Browser `makeThumbnail` creates a client-side JPEG preview (max edge 720 px);
  IUPS now writes original + preview via two native `Create blob (V2)` actions,
  then the Cosmos document; fields `filePath`/`fileLocator` point to original and
  `thumbPath`/`thumbFilePath` point to `/media/thumbs/...`.
- Native DIPS now deletes original → preview (`SkipDeleteIfFileNotFoundOnServer`)
  → Cosmos document. Verified: after test deletes, `media` container listing was
  empty.
- Browser test after deploy: upload `THUMB_TEST.JPG` → card image URL
  `/media/thumbs/evt-cw2-demo/...jpg`, natural width 320, detail same preview,
  Inspect `Inspected and saved metadata.`, Translate Welsh success, Delete
  `Deleted.` and gallery 0. Before SAS renewal the card fell back to original and
  Inspect returned Bad Request; root cause was the 30-day read SAS expiry
  (2026-12-20), not the inspector.
- Read SAS renewed to **2027-01-21T08:27Z** and static site redeployed; verified
  gallery image loads and inspector succeeds after renewal.
- Cloud CRUD test with `Thumb` field passed IUPS/THUMB; one transient Node fetch
  timeout on DIPS was handled by retrying/curl; all test assets were cleaned.

## Demo gallery populated + inspected (2026-12-22)

- 4 licensed Unsplash wedding/event JPEGs uploaded through the live UI:
  `01-bouquet-portrait.jpg` (1400×933, 119,999 B), `02-balloon-release.jpg`
  (1400×935, 205,387 B), `03-reception-table.jpg` (1400×933, 172,989 B),
  `04-holding-hands.jpg` (1400×933, 107,744 B).
- Original bytes: 606,119 B. Browser-generated preview objects in `thumbs/`:
  4 objects, 165,335 B total; displayed width 720 px (e.g. 720×480).
- Cosmos documents: 4; all inspected via Function + UIPS with real width/height.
  Captions `Demo · ...`; event metadata `FrameHarbour Demo Event`, `2026-11-20`,
  venue `Belfast` (demo only; venue not stored per asset, comes from config).
- Source/licence manifest: `../demo-assets/photos/SOURCES.md` (Unsplash License;
  not client photos; disclose if retained in video).
- Read SAS renewed to 2027-01-21T08:27Z; all 4 thumbnails loaded (720 px) and
  Inspect/Translate/Delete tested after renewal.

## CW1 parity details (2026-12-22 evening)

- Event theme: wedding/event photography (`FrameHarbour Demo Event`, `2026-11-20`,
  demo venue `Belfast`). Venue comes from `js/config.js`; there is no fabricated
  real-client claim. Final CW1 deck removed the earlier `The Glasshouse, Belfast`
  example; current venue is labelled as part of the demo gallery only.
- Tabs were changed from the old fictitious wedding-scene labels
  (`Ceremony/Portraits/Reception/Details`, removed from final CW1 in QA) to
  objective status filters `All / Published / Draft / Archived`, wired to the
  document `status` field (UIPS-editable).
- Gallery screenshot: `../demo-assets/gallery-preview.png`; sources:
  `../demo-assets/photos/SOURCES.md`.

## Dataset expanded to 12 high-resolution demo photos (2026-12-22)

- Added 8 more licensed Unsplash wedding/event photographs at 2400 px (originals
  168,435 B–1,684,350 B; portrait 2400×3600; others 2400×1551–1602). Original 4
  remain 1400 px; all are labelled `Demo · ...`.
- Live Cosmos: **12 documents**, all inspected via Function + UIPS with real
  dimensions (1400×933, 1400×935, 1400×933, 1400×933; 2400×1600, 2400×1600,
  2400×1602, 2400×1551, 2400×1600, 2400×1600, 2400×3600, 2400×1600).
- Blob `media`: **12 originals = 6,301,799 B; 12 previews = 632,524 B; 24 objects
  total = 6,934,323 B**. Previews are max 720 px (portrait 480×720); reduction
  ≈90% vs originals (632,524 / 6,301,799 ≈ 10%).
- Pagination/filter verified in browser: initial `Showing 6 of 12`;
  Load more → `Showing 12 of 12` and button hidden; Published tab → 6 of 12
  (first page) / 12 total; Draft → `0 of 0` with empty-state message.
- Manifest: `../demo-assets/photos/DATA-MANIFEST.csv` (12 rows, actual bytes,
  dimensions, source URL, captions, license, accessed date, modification note);
  `SOURCES.md` updated. Updated screenshot: `../demo-assets/gallery-preview.png`.
- Sources are still stock (Unsplash License), not the student's own event; if
  retained, disclose in video; own photos remain preferable.

## VS Code workspace configured (2026-12-22)

- `.vscode/` settings, extensions, tasks and launch configs added; root
  `frameharbour.code-workspace` links project + demo assets + requirements +
  guidance + labs. Installed PowerShell, REST Client, Prettier and GitHub
  Actions extensions (Azure/Python/storage/cosmos extensions already present).
- `npm run test:local` added (`scripts/test-with-mock.mjs`): starts mock, runs
  validation + JPEG parser + Translator guard + mock smoke, stops mock — pass.
- `tests/cloud-logic.test.mjs` made non-destructive: creates/deletes only its
  own temporary asset and asserts existing IDs unchanged. Live check passed:
  `RAI 200 12` → `IUPS 201` → `THUMB` → `RIPS 200` → `UIPS 200` → `DIPS 204`
  → `RAI after delete 200 12`, `CLOUD LOGIC APPS PASS`.

## Interaction audit and fixes (2026-12-22)

- Added `INTERACTION-SPEC.md`: full control/behaviour/verification inventory.
- Fixed **Select mode**: checkboxes now hidden until Select; Done clears
  selection; Clear works; Download selected fetches real originals via SAS and
  saves 2 files (1,684,350 B + 444,703 B) in browser test.
- Fixed **card Save**: now a `<button>` using fetched Blob download; verified
  `12-golden-rings.jpg` 444,703 B downloaded; fallback opens original in tab.
- Fixed **toast visibility**: custom toast used Bootstrap `.toast` (hidden
  without `.show`); renamed `.fh-toast`; `Saved 12-golden-rings.jpg` toast now
  visible (computed display block, dark background).
- Fixed **fake Access/social controls**: `Email the photographer` and footer
  `Contact` are hidden when `contactEmail` is empty (no config-toast placeholder);
  when configured they become real `mailto:` links. Footer `Privacy & access`
  links to access panel. Access text remains out-of-band per CW1.
- Added accessible hidden gallery heading, corrected tabs aria-label
  "Filter by status", per-checkbox labels (`Select <file>`), and nav active state.
- Tested live: tabs All/Published/Draft/Archived; status change saved draft
  (`Showing 1 of 1`) then restored published; sort oldest/name/newest; search
  `rings` → 2 of 2; Grid/List; Load more 6→12; Refresh; nav anchors; invalid
  upload rejected; Save no-change `Saved.`; all 51 thumbnails loaded.
- Local `npm run test:local`: PASS. Gallery restored to 12 published assets.

## Production-readiness hardening (2026-12-22)

- Added `PRODUCTION-READINESS.md` (launch strengths, real blockers, 14-day
  roadmap) and linked it from README/URI table/GAP register.
- Native RIPS/UIPS/DIPS now have `runAfter: Failed` responses: missing asset
  returns **404** `{"error":"asset not found"}` instead of the previous 502
  gateway error; UIPS replace failure returns 409. Verified with curl and in
  `tests/cloud-logic.test.mjs` (`404 contract RIPS/UIPS/DIPS PASS`).
- Cloud regression is non-destructive and preserves all 51 existing asset IDs;
  output: `RAI 200 12` → `IUPS 201` → `THUMB` → `RIPS 200` → `UIPS 200` →
  `DIPS 204` → `RAI after delete 200 12` → 404 contract PASS.
- Server-side multipart content-type validation was prototyped but reverted:
  Logic Apps nested-condition evaluation against multipart Compose output was
  unreliable and broke valid uploads; the working upload path was restored and
  retested. Front-end validation and input contract remain; server validation is
  listed as a launch gap (L3), not claimed as implemented.

## Dataset expanded to 51 high-resolution photos + batch upload + auto-inspect (2026-12-22)

- Added 39 more licensed Unsplash wedding/event photographs at 2400 px
  (2400×1591–2400×4265; 249,544 B–2,625,958 B each), authored by named Unsplash
  photographers. Combined with the previous 12 → **51 originals**.
- Live Cosmos: **51 documents**, every one inspected through the Function and
  saved via UIPS with real width/height (no `0×0` left).
- Live Blob `media`: **51 originals = 46,005,453 B; 51 previews = 3,002,431 B;
  102 objects total = 49,007,884 B**. Local `previews/` contains 51 JPEG
  derivatives (3,038,951 B) for reproduction.
- `DATA-MANIFEST.csv` now has 51 rows with actual width/height/bytes, CDN source
  URLs, author/author profile URLs where resolved (honest unresolved entries
  for old set), license, access date, caption and modification note.
- Gallery `pageSize` changed 6 → **12**. Browser-verified pagination:
  `Showing 12 of 51` → 24 → 36 → 48 → 51 (Load more hides at 51); search `rings`
  → 3 of 3; hero shows `51 photos · 43.9 MB originals`; 51/51 docs inspected.
- **Bulk upload + drag-and-drop** implemented: file input `multiple`, up to 50
  files per batch, per-file sequential progress, single-file custom name/caption
  retained, bulk uses own filenames + empty captions. Tested via browser: 2 files
  → `Uploaded 2 assets · auto-inspected 2`; drag-drop via DataTransfer → 1 asset,
  `auto-inspected 1`; all test assets deleted; gallery restored to 51.
- **Auto-inspect integrated into upload**: each successful native IUPS asset is
  immediately sent to the Function inspector and updated through UIPS with
  actual width/height/size/contentType; if inspection fails, upload still
  succeeds and UI says to use the manual Inspect button. Bulk/drop tests:
  320×200 written without manual clicks.
- Test assets `bulk-a.jpg`, `bulk-b.jpg`, `drag-test.jpg` deleted via DIPS (204);
  RAI 51 after cleanup, 0 uninspected.

## Third advanced feature: Azure AI Language caption insights (2026-12-22)

- Created Azure AI Language (TextAnalytics, F0) resource
  `frameharbour-language-20261222` in East Asia (RG `frameharbour-cw2-rg`).
- Function `functions/insights/` at `/api/insights?text=...&language=en` calls
  Azure AI Language `KeyPhraseExtraction` + `SentimentAnalysis`
  (`2023-04-01`) server-side; key/endpoint are Function App settings
  (`LANGUAGE_ENDPOINT`, `LANGUAGE_KEY`), not in the browser.
- Live API test: "joyful wedding ceremony" → `keyPhrases:["joyful wedding ceremony"]`,
  `sentiment:positive`, confidence positive 1.0; HTTP 200 after settings applied.
- Live browser UI: opened `51-aisle-lights.jpg`, `Analyze caption` →
  `Analyzed. Click a key phrase to search the gallery.`, sentiment `neutral`
  (caption "Demo · aisle lights"), chips `["aisle lights","Demo"]`; clicking
  `aisle lights` set search and filtered gallery to `Showing 1 of 1 matching assets`.
- Added `tests/insights.test.mjs`: no-config guard (400) + mocked key-phrase and
  sentiment parsing + CORS; included in `npm test`, `npm run test:local` and
  GitHub Actions; local suite passes.
- Advanced features now: (1) Azure Functions JPEG inspector (auto after upload +
  manual), (2) Azure AI Translator, (3) Azure AI Language caption insights.
  At that point QnA/Lab 11 was not implemented; it was subsequently added as the fourth advanced feature — see the Custom QnA section below.

## Dataset 51 + bulk upload + auto-inspect details

- 51 licensed Unsplash demo JPEGs; 39 new (2400px; 2400×1591–2400×4265,
  249,544–2,625,958 B), all authors recorded where resolved; manifest 51 rows.
- Live: 51 Cosmos docs all inspected; 51 original + 51 preview Blob objects;
  46,005,453 B originals + 3,002,431 B previews = 49,007,884 B / 102 objects.
- pageSize 12; pagination 12→24→36→48→51; search `rings` 3/3; screenshot
  `../demo-assets/gallery-preview.png` updated.
- Bulk upload (2 files) + DataTransfer drag-drop (1 file) tested; auto-inspect
  wrote 320×200 for each; test assets deleted; gallery back to 51 docs, 0 uninspected.

## Fourth advanced feature: Custom QnA + auto/manual inspect sync (2026-12-22)

- Created free Azure AI Search `frameharbour-search-20261222` (East Asia) and
  linked it to the existing Language resource `frameharbour-language-20261222`
  (F0; one free TextAnalytics per subscription, so no second paid resource).
- Custom QnA project `frameharbour` created with FAQ default answer; 14 curated
  QnA pairs from `faq/frameharbour-faq.json` added via authoring API
  `2021-10-01`; job succeeded; project deployed to `production`; deployment list
  shows `production`, `lastDeployedDateTime 2026-12-22T12:17:54Z`.
- Runtime test (before Function): "How do I download my photos?" score 1.0 id 1;
  "When does my gallery access expire?" 1.0 id 2; "What does Inspect image do?"
  1.0 id 9; "Who can see my gallery?" 1.0 id 12; "What is the weather today?"
  score 0 id -1 default answer.
- Function `functions/qna/` at `/api/qna?question=...` calls runtime server-side;
  Function App settings `QNA_ENDPOINT`, `QNA_KEY`, `QNA_PROJECT=frameharbour`,
  `QNA_DEPLOYMENT=production`. HTTP 200 verified through Function.
- UI: nav `Help` + `Gallery help` panel with input, Ask, example chips, answer,
  `FAQ match · confidence 100% · FrameHarbour FAQ`; unknown question shows
  `No strong match; contact the photographer for help.` + default answer.
- `tests/qna.test.mjs` added (no-config guard + mocked parsing/URL/confidence/
  default/CORS); included in `npm test`, `npm run test:local`, GitHub Actions.
- `QNA-SETUP.md` documents resources, authoring/deploy/query steps, settings,
  UI integration, verification and limits. Docs updated to **four advanced
  features**: inspector, Translator, Azure AI Language insights, Custom QnA.
- **Auto/manual inspect sync:** manual `Inspect image` now calls the same
  `inspectAndPersist` helper as auto-inspect after upload, writing the same
  Function-derived width/height/size/contentType via UIPS. Browser test:
  upload → auto `320×200`, meta `2.7 KB · image/jpeg · 320×200 · published`;
  manual Inspect → `Inspected and saved metadata.`, meta still `320×200`; test
  asset deleted, gallery restored to 51. Manual inspect now preserves unsaved
  caption/fileName/status drafts in the form (does not silently discard them or
  persist them until Save).

## Layout v2 — gallery-first + modal workspaces (2026-12-22 evening)

- Removed the narrow 360px side rail; gallery is now full-width (4 columns at
  ＞1100px; 3 at 1100, 2 at 860, 1 at 560), with the hero and toolbar across the
  full container.
- Detail is a full-size lightbox (`#detailModal`): large 4:3 image left, edit and
  AI controls right; hash-addressable `#asset=<id>`; closes on X, backdrop or
  Escape; closing clears the asset hash and body scroll lock. Clicking a card
  image or title opens it via RIPS. Verified live: image click → lightbox,
  natural preview 480px portrait, `2.4 MB · image/jpeg · 2400×3600`, hash set,
  Escape clears hash and `modal-open`; deep-link reload opens the same asset.
- Upload is a spacious modal (`#uploadModal`): dropzone, single/batch guidance,
  name/caption fields side-by-side, max 50, progress, auto-inspect; closes on
  success and opens the detail lightbox for a single upload. Verified via hero
  `Upload photos` → modal, file upload → `Uploaded 1 asset · auto-inspected 1`,
  auto meta `320×200`, delete → gallery back to 51.
- **Access & privacy** and **Gallery help (QnA)** are now dedicated two-column
  sections below the gallery (access 378px tall / help 339px tall): link type,
  actual read-SAS expiry parsed from `se` (`Expires 21 Jan 2027`; hero
  `Read-only link · expires 21 Jan 2027`), clients can browse/download, privacy
  note, out-of-band contact, honest no-login photographer-controls limitation;
  QnA form/examples/answer/confidence already live.
- Fixed a Bootstrap class collision: our backdrop reused `.modal-backdrop`
  (Bootstrap z-index 1050), which dimmed the modal card; renamed to
  `.modal-shade`, modal card now renders white and above the backdrop
  (`cardBg rgb(255,255,255)`, shadeZ auto).
- Auto/manual inspect sync re-verified inside the modal: auto `320×200`; manual
  `Inspected and saved metadata.`, same `320×200`; draft caption "Draft stays"
  preserved in the form; delete closes lightbox and restores 51.
- Screenshots: `../demo-assets/gallery-preview.png` (gallery-first),
  `detail-modal-preview.png`, `upload-modal-preview.png`, `access-help-preview.png`.
- Rationale: no separate detail page/router — keeps CW1's one-page gallery IA
  and all five operations while giving Detail/Upload room and promoting Access
  to a trust section; hash deep link gives detail-page-like shareability.

## Wave 1 — five native Logic Apps hardened (2026-12-25)

Scope: kept the five routes, native Blob/Cosmos connectors and 51 assets; no
new Azure resources. Backups: `dev/tmp/wave1-backup/` (live definitions,
generator, app.js, cloud test); scratch workflows created for verification were
deleted; only `frameharbour-native-{iups,rai,rips,uips,dips}` remain.

### Implemented (generator `infra/build_native_workflows.py` → `infra/workflows-native/*.json`, all deployed)

- **RIPS** — `Check_event_id` 400 guard; 200 + `ETag` + `Cache-Control: no-store`;
  `Check_get_failure` classifies Cosmos `NotFound` → 404, other Get failures → 502.
- **UIPS** — explicit allowlist body (immutable paths/IDs copied from stored doc;
  fields accepted: `fileName`, `caption`, `status`, `width`, `height`, `sizeBytes`,
  `contentType`); protected/system request fields → 400 `invalid_update`; enum/
  length validation; optional `If-Match` → stale 412 `stale_etag` before Replace;
  Replace also sends `If-Match`; 409 generic; new `ETag` + `updatedAt` on success.
- **DIPS** — original blob delete now also `SkipDeleteIfFileNotFoundOnServer`;
  explicit 502 codes for original/preview/metadata failure; 400 guard; 404 only
  for NotFound. Retrying after partial delete now converges.
- **IUPS** — `Validate_upload` Compose guard: required `eventID`/`fileName`/`File`/
  `Thumb`; eventID ≤64 with no `/`, `\`, `..`; fileName ≤120 → 400 before writes.
  Preview failure deletes original; document failure deletes thumb then original;
  502 JSON codes. 201 adds `Location` (SPA `#asset=` deep link) + `ETag`.
- **RAI** — missing eventID → 400 `missing_event_id`; connector failure → 502 JSON.
- Shared: CORS allows `If-Match`, exposes `ETag, Location`; JSON error bodies;
  `Cache-Control: no-store`; existing 404 bodies preserved.

### Native expression probe (temporary workflow, deleted afterwards)

`triggerFormDataValue('field')` returns an **object** `{$content-type, $content}`
inside expressions: raw `length`/`contains` fail/return null/false. With
`string(...)`: `length(string(...))` = 12 for `evt-cw2-demo`,
`contains(string('../evil'), '/')` = true, `empty(string(''))` = true. IUPS
therefore evaluates the guard in a Compose action and branches on its boolean.
Probe workflow `frameharbour-probe-expr` deleted.

### Live verification (real deployment, temp assets only)

- **RIPS**: 200 `ETag: "0100ac13-..."` matching `_etag`; `Cache-Control:
  no-store`; expose `ETag, Location`; missing `X-Event-ID` → 400
  `missing_event_id` + CORS; unknown id → 404 `{"error":"asset not found"}`;
  bogus partition key → 502 `asset_lookup_failed` + CORS (not 404).
- **RAI**: 200 51 docs + CORS; missing eventID → 400 `missing_event_id` + CORS.
- **UIPS** (temp asset): protected `filePath` attempt → 400, document filePath/
  caption/ETag unchanged; invalid status, empty fileName, 181-char caption,
  121-char fileName → 400; valid conditional update → 200, rotated ETag,
  `updatedAt` written, immutable fields (filePath/eventID/uploadedAt) unchanged;
  caption-only update without fileName → 200; legacy no-If-Match → 200; stale
  `If-Match` → 412 `stale_etag` and no overwrite; 200 ETag header matches body.
- **DIPS**: missing header → 400; unknown id → 404; normal delete → 204;
  original-deleted-first test (temporary asset original removed with Storage
  key): `DELETE` → **204**, RIPS → 404, thumbnail prefix empty, document gone;
  gallery back to 51.
- **IUPS**: 400 for missing eventID, `../evil`, `a/b`, 65-char eventID, empty/
  missing/121-char fileName, missing File, missing Thumb, missing fileName;
  valid upload → 201, `Location ...#asset=<id>`, `ETag`, CORS. No temp asset was
  created by any rejected request.
- **IUPS compensation**: temporary test workflow `frameharbour-native-iups-test`
  (same graph, Cosmos collection set to a non-existent name) → 502
  `metadata_create_failed`; media Blob objects **102 before → 102 after**;
  originals 51→51, thumbs 51→51; test workflow deleted.
- **Cloud contract test** (`node tests/cloud-logic.test.mjs`): PASS — RAI 200/51,
  RAI 400, 8 IUPS guards 400, IUPS 201 headers, RIPS ETag + 400, UIPS protected/
  invalid 400s, valid 200 + rotated ETag, stale 412, legacy 200, DIPS 400/204,
  RAI back to 51, 404 contract RIPS/UIPS/DIPS.
- **Browser (Edge/CDP, live site)**: upload → auto-inspect 320×200; normal save
  (`Saved.`); external concurrent PUT made the modal ETag stale; stale browser
  Save → `Asset changed elsewhere — reloaded latest version` toast, caption
  auto-reloaded to `external concurrent update wins`, API unchanged; manual
  Inspect then succeeded; Delete → modal closed, gallery back to 51.
- **Baseline**: RAI 51 docs; media originals 51, thumbs 51, total Blob objects
  102; no leftover probe/test assets or scratch workflows.
- **Local suite**: `npm run test:local` PASS (all 4 Functions + mock native CRUD).

### Honest remaining limits (not claimed as fixed)

- UIPS rejects client-stale ETags before Replace (verified 412). Replace sends
  `If-Match`; a follow-up probe verified the Cosmos connector enforces it
  (stale header → `PreconditionFailed`, ETag unchanged) — see ETag probe below.
  A full scripted concurrent race was not run; Blob+Cosmos remain
  non-transactional, no reconciliation job/idempotency key yet.
- No JPEG magic-byte/binary validation or malware scan in native IUPS; required
  fields/path safety are validated, MIME/size remain browser-side.
- No identity/roles: trigger URLs remain capabilities; ETag is concurrency
  control, not authorisation.
- RAI still reads all docs per event; server continuation pagination is Wave 2.

## Auto-deploy, static smoke and read-only cloud health (2026-12-25)

- `.github/workflows/build.yml`: added `deploy` job after `build`, main only.
  Artifact `frameharbour-web` → `$web` via `AZURE_WEB_DEPLOY_SAS` secret
  (`rwlc`, https-only, expires 2027-06-30) → static markers smoke → read-only
  cloud health. No account key in workflow. `FRAMEHARBOUR_CONFIG` secret synced
  to current 2103-byte live config (including qnaUrl/insightsUrl/2016-06-01).
- OIDC attempt: `az ad app create --display-name frameharbour-github-deploy`
  failed with "Directory permission is needed for the current user to register
  the application... Insufficient privileges"; no app/SP created. Fallback
  `$web` container SAS; runbook `AUTO-DEPLOY.md`.
- Local test: built `dist/frameharbour-web.zip` (100,553 bytes), extracted,
  uploaded with SAS via `az storage blob upload-batch` → exit 0; live config
  sha256 matched local exactly.
- Run `51801687484` (`b8e338c`): build success; deploy job success (Upload,
  static smoke). Run `51801869069` (`11d0532`): static upload + smoke success,
  health failed because checkout after extraction cleaned `deploy-site`
  (ENOENT config); fixed by moving checkout/setup-node before download/extract.
  Run `51802029840` (`e89a1df`): build success; deploy success including
  `Cloud API health (read-only, no temp assets)`.
- Live `index.html` contains marker
  `<meta name="frameharbour-build" content="wave2-ci-auto-deploy">`, proving
  CI-deployed bytes, not the manual upload.
- `scripts/cloud-health.mjs` local run: RAI 200/51, RIPS 200+ETag, RIPS 404,
  RIPS missing-header 400, RAI guard 400, PASS. `npm run test:health` added.
- Remaining: OIDC blocked, SAS must be rotated/removed after deadline, no
  staging/rollback/approval, no stale-file pruning, health is read-only (not a
  substitute for `npm run test:cloud`).

## Monitoring and alerting (2026-12-25)

- Azure Monitor action group `frameharbour-alerts` (short `fh-alerts`) created
  with email receiver `owner` → `Liu-D5@ulster.ac.uk`.
- Logic Apps metric definitions confirmed (`RunsFailed`, `RunFailurePercentage`,
  `RunLatency`, `RunThrottledEvents`, `ActionsFailed`, ...).
- Initial one-alert multi-scope attempt rejected: "Alerts are currently not
  supported with multi resource level for Microsoft.Logic/workflows". Created
  five per-workflow metric alerts `frameharbour-{iups,rai,rips,uips,dips}-failed-runs`:
  condition `total RunsFailed > 4`, window 15m, evaluation 5m, severity 2,
  action group `frameharbour-alerts`, description explains handled-4xx noise.
- Verified via `az monitor metrics alert list`: 5 enabled alerts, threshold 4.0,
  window PT15M; action group exists with the email receiver. No test email sent.
- Why threshold: RIPS run inspection showed a handled 404 run is still overall
  `Failed` (Get_document Failed NotFound, Response_not_found Succeeded,
  Check_event_id Failed ActionFailed); alerting at >0 would fire on every 404/
  health check. >4/15m is a spike indicator. Runbook/limits: `MONITORING.md`.
- Not covered: Functions/QnA/Language/Translator, static availability, storage/
  Cosmos thresholds/cost, dashboards/SLO/on-call; future log-based KQL alert.

## UI polish (2026-12-25)

- Tabs now show real counts: `All 51`, `Published 51`, `Draft 0`, `Archived 0`
  (computed from `state.assets`; updated on upload/save/delete). Filtering Draft:
  0 cards, empty state `No matching photos`, status `Showing 0 of 0 matching assets`;
  All restores 12 cards / `Showing 12 of 51 matching assets`.
- Hero: `51 photos · 43.9 MB originals · 51/51 inspected` (inspected = width>0 &&
  height>0); updates after upload/auto-inspect.
- Gallery card `<img>` has `loading="lazy"` and `decoding="async"`; cover is
  eager. Verified first 3 card images attributes.
- Access `Copy gallery link` button: copies origin+pathname (no `#asset`), toast
  `Gallery link copied`; falls back to textarea copy; explicit failure toast.
  CDP browser-level clipboard grant (`clipboardReadWrite`,
  `clipboardSanitizedWrite`) → readText returned
  `https://frameharbour20261120.z7.web.core.windows.net/`. Without permission,
  headless test showed fallback error toast (expected; real secure browser
  Clipboard API used).
- Screenshot `../demo-assets/gallery-preview.png` refreshed (live UI from the
  auto-deployed artifact; includes `27d` dynamic expiry and copy toast).
- Auto-deploy run `51802854776` (`a067704`) succeeded through build + deploy +
  static smoke + read-only cloud health, so the UI change reached `$web` via CI.

## RAI Wave 2 — optional continuation pagination (2026-12-25)

- Probe workflow `frameharbour-probe-rai` (deleted afterwards): adding
  `x-ms-max-item-count: 5` returned 5 docs; continuation token is in
  `outputs('Get_all_documents')?['headers']?['x-ms-continuation']` (not in the
  body). 3 pages × 5 = 15 unique docs. Relative path had to be `probe_rai`
  (hyphen rejected in Request trigger `relativePath`).
- Implemented in RAI: optional query `limit` (1..100) → `x-ms-max-item-count`;
  absent → 1000 (connector max; current 51 in one page); optional `continuation`
  → `x-ms-continuation` (empty when absent); response headers
  `X-Continuation-Token`, `X-Page-Count`; CORS expose `ETag, Location,
  X-Continuation-Token, X-Page-Count`; 400/502 branches preserved.
- Live test: default 200 / 51 docs / `X-Page-Count: 51` / empty token; pages
  `limit=12` = 12,12,12,12,3 (5 pages) = 51 unique (all equal to default IDs);
  `limit=5` = 5 docs + token; missing eventID = 400 `missing_event_id`.
- `scripts/cloud-health.mjs` now also reads all pages with `limit=12` and
  asserts unique count equals default list (51) and X-Page-Count matches each
  page; local run PASS: `PASS health RAI pagination 5 pages, 51 unique docs`.
- UI unchanged: default no-limit list still returns 51 (≤1000); client-side
  search/filter/sort remains; server-paged UI for >1000 docs is future work.
- Docs updated: `NATIVE-CONNECTORS.md`, `URI-TABLE.md`, `PRODUCTION-READINESS.md`,
  `GAP-REGISTER.md`, `HIGHEST-MARKS-ASSESSMENT.md`, `CW2-STATUS.md`.

## Caption enrichment and mojibake fix (2026-12-25)

- All 51 docs had terse captions (`Demo · aisle lights`); `01-bouquet-portrait.jpg`
  also showed mojibake `Demo 路 bouquet portrait` (stored from an early upload).
- Replaced all 51 captions through UIPS with ETag + `If-Match` (51/51 200, 0
  failed; no forced writes/412 retries needed): natural, honest descriptions
  beginning `Demo · `, lengths ≤57 chars. Kept 3 `rings` captions for search;
  fixed 01 to `Demo · sunlit bouquet portrait with soft ivory roses`.
- Live verification: RAI 51 docs; 0 captions containing `路`; search `rings` →
  `Showing 3 of 3 matching assets`; `51-aisle-lights.jpg` caption
  `Demo · golden aisle lights glowing at dusk`; AI Language insights returned
  key phrases `["golden aisle lights","Demo","dusk"]` (sentiment neutral 0.93;
  key phrases now meaningful, not just `aisle lights`/`Demo`).
- `../demo-assets/photos/DATA-MANIFEST.csv` and `SOURCES.md` captions updated
  for all 51 rows; gallery screenshot refreshed.
- Still licensed Unsplash demo photos, not client work; `Demo ·` prefix kept.

## ETag connector enforcement probe (2026-12-25)

- Temporary workflow `frameharbour-probe-etag` (deleted afterwards): GET temp
  asset, then Replace with deliberately stale `If-Match: "00000000-..."`.
- Probe response: `500 {"replace":"failed","status":"Failed","code":"PreconditionFailed"}`.
  RIPS ETag before = after (`"02007c0d-..."` unchanged); temp asset then DIPS-deleted
  (204). This proves the Cosmos connector enforces If-Match on Replace, not just
  UIPS's precheck. Combined with UIPS's precheck, both stale-client and
  Get→Replace race are guarded by real optimistic concurrency.
- Only five production workflows remain; probe workflow deleted.

## Final live regression after all changes (2026-12-25)

- `node tests/cloud-logic.test.mjs` PASS: RAI 200/51; missing eventID 400; 8 IUPS
  guards 400; IUPS 201 + Location/ETag; RIPS 200 + ETag + missing-header 400;
  UIPS protected field 400, invalid values 400, valid conditional 200 + rotated
  ETag, stale 412, legacy 200; DIPS missing header 400, delete 204; RAI back to
  51; 404 contract RIPS/UIPS/DIPS PASS. (One transient DIPS connect timeout was
  retried by the test's fetchRetry.)
- `node --dns-result-order=ipv4first scripts/cloud-health.mjs` PASS: RAI 200 51;
  RAI pagination 5 pages, 51 unique; RIPS 200+ETag; RIPS 404; RIPS missing-
  header 400; RAI guard 400.
- Live captions enriched (51/51 200 via ETag-safe UIPS updates); 0 mojibake;
  `rings` search 3/3; AI insights on enriched caption returns
  `["golden aisle lights","Demo","dusk"]`; no temp assets; RAI 51 docs.
- Added `VIDEO-RUNBOOK.md` (pre-record checks, tabs, exact sequence, cut list,
  redaction, post-record); `VIDEO-SCRIPT.md`/`VIDEO-PLAN.md` refreshed for 51
  docs, four advanced features, auto-deploy, monitoring, RAI pagination and
  the enriched caption example.
- Probe workflows (`frameharbour-probe-etag`, `frameharbour-probe-rai`,
  `frameharbour-probe-expr`, `frameharbour-native-iups-test`) all deleted;
  only five production Logic Apps remain.

## Contextual Photo help — QnA tied to core user tasks (2026-12-25)

- QnA project `frameharbour` extended from 14 to **20 pairs** (IDs 15–20,
  source `FrameHarbour Photo Help`): download this photo, edit this photo's
  caption/status, translate this caption, Inspect stored metadata, delete
  impact/no-auto-delete, preview vs original. Added via authoring PATCH; job
  succeeded; `production` redeployed; runtime questions all score 1.0 with ids
  15/16/17/18/19/20. Placeholders `{{fileName}}`, `{{caption}}`,
  `{{dimensions}}`, `{{size}}`, `{{status}}`, `{{contentType}}` in answers.
- `functions/qna/index.js`: optional `context` query JSON; validates/clamps the
  selected-photo snapshot; fills placeholders (`formatBytes`, dimensions,
  fallbacks when absent/invalid); returns `contextual` bool and safe context
  summary. Live tests for `51-aisle-lights.jpg` (2400×3600, 2,450,000 B,
  published): answer `Download 51-aisle-lights.jpg … (2400×3600 px, 2.3 MB)`;
  delete answer includes no-auto-delete wording; translate answer includes
  current caption; `contextual:true`; no context → `contextual:false` and
  `Download the selected photo … (not yet inspected, unknown size)`.
- `tests/qna.test.mjs`: added contextual placeholder test (2400×3600 px, 2.3 MB,
  published, no raw `{{...}}`); PASS.
- UI: Photo help in detail lightbox (`#assetFaqForm`, `#assetFaqAnswer`,
  context chip `51-aisle-lights.jpg · 2400×3600 px · 2.4 MB · published`);
  chips Download this photo / Edit caption / Translate caption / Inspect
  details / Delete impact; client sends current editor caption/name/status plus
  stored metadata as `context`. Main Gallery help chips changed to core tasks
  (Downloading photos, Editing a caption, Translating a caption, Deleting a
  photo, Batch upload, Privacy).
- Action buttons are task-linked: Download original (same `downloadAsset` as
  card Save; toast `Download started for 51-aisle-lights.jpg`); Edit caption →
  focus/select `editCaption`; Translate caption → existing Translator path;
  Inspect image now → inspector + UIPS (`Inspected and saved metadata.`);
  Review delete → focus + attention outline + toast `Review the Delete button —
  nothing was deleted` (asset still 51); Analyze caption now; Gallery help actions
  Browse gallery / Open upload / Open Access & privacy.
- Browser (Edge/CDP) verified: opened `51-aisle-lights.jpg`; answer meta
  `Photo help · confidence 100% · FrameHarbour Photo Help · uses
  51-aisle-lights.jpg`; edit action active element `editCaption`; Inspect
  action success; Review delete focus `deleteAssetBtn`, attention class true,
  modal open, counts 51; main Gallery help `Deleting a photo` → answer +
  `Browse gallery`.
- Limits: contextual values are client-supplied display snapshots (not re-read
  from Cosmos by the Function; not authorisation); QnA remains curated FAQ, no
  generative answers; delete action is review-only.
- Screenshot: `../demo-assets/photo-help-preview.png` (Photo help inside the lightbox: context chip `51-aisle-lights.jpg · 2400×3600 px · 2.4 MB · published`, filled answer + `Photo help · confidence 100% · FrameHarbour Photo Help · uses 51-aisle-lights.jpg`, `Download original` action).

## Orphan audit + cleanup (2026-12-25/26)

- **Data graph closed:** cross-partition Cosmos query via SDK = 51 docs, all
  `evt-cw2-demo`, 51 unique ids. Storage media = 102 blobs: 51 originals + 51
  thumbs. 0 missing, 0 unreferenced, 0 other prefixes; original sizes = sum
  sizeBytes 46,005,453 B; thumbs 3,002,431 B; total 49,007,884 B. Paths,
  fileLocator/thumbPath, same-id file names, width/height>0, contentType,
  status, non-empty captions all clean (0 issues). Manifest 51 rows matches
  docs on caption/size/width/height and local 51 JPG + 51 previews.
- **QnA/Function/workflow inventory:** deployed QnA 20 pairs (ids 1–20) content
  == local FAQ, one deployment `production`; Function handlers 4 == local dirs
  (inspect/translate/insights/qna); live workflows 5 == generator. Found and
  fixed **definition drift**: IUPS/RIPS/UIPS/DIPS live still exposed only
  `ETag, Location` while generator/RAI exposed pagination headers too; only
  that header differed. Redeployed four; all five action/trigger definitions
  now equal local. Health after sync: PASS.
- **Static `$web`:** had 9 objects = local 9, no stale versions; removed 3
  unused deployed files: `js/bootstrap.bundle.min.js` (loaded but no Bootstrap
  JS API usage), `js/config.example.js`, `js/config.local.example.js` (never
  loaded). Removed bootstrap script from `index.html` and deleted bundle from
  repo; `ci_build.py` excludes example configs from artifacts. `$web` → 6
  objects; artifact 6 files / 78,888 B. 
- **Code/repo:** removed unused `escapeHtml` (JS), `.asset-actions`/`.side-rail`
  (CSS); HTML ids without JS/anchor refs are semantic headings/anchors only.
  Deleted `evidence/` stale screenshots and refs; updated `CI-CD-SETUP.md`,
  `infra/functions-runbook.md`, `architecture/README.md` (design snapshot note),
  current run IDs in README/GAP/CW2-SUBMISSION/REQUIREMENTS/CW2-STATUS.
- **Temp/credentials:** removed `dev/tmp` logs, probe reports, `cosmos-keys.json`
  (local master-key copy), config/SAS backups, wave1-backup, zip/deploy-site,
  captions temp; kept only `dev/tmp/remote-check` push mirror. GitHub secrets
  exactly two, both used. No unused app registration/SP (OIDC creation failed).
- **Non-orphans noted:** `Application Insights Smart Detection` auto action
  group (platform default, email 0); optional `azure-pipelines.yml`; historical
  EVIDENCE/BRIEFING notes; design `.puml` snapshots; old run history/artifacts
  under platform retention.
- Report: `ORPHAN-AUDIT.md`.

### Remote/mirror orphan cleanup (follow-up)

- File-list comparison found stale files still in the GitHub remote because the
  push mirror used archive extraction without pruning: `functions/crud/`,
  `infra/workflows/*` (old proxy), `infra/build_workflows.py`, `evidence/*`,
  `LICENSE`, `tests/cosmos-rest.cjs`, `js/bootstrap.bundle.min.js`.
- Removed via `git rm` in the mirror; pushed `2e8c141`; CI run `51814607711`
  green. Previous auto-deploy `51814223344` had re-uploaded the bootstrap bundle
  from the dirty remote; deleted it from `$web`; clean run kept `$web` at 6.
- Post-cleanup browser smoke (Edge/CDP): page loads with 0 broken resources and
  0 JS exceptions; Photo help `How do I download this photo?` → `Answered using
  this photo.` + `Download original`; counts 51/51 inspected.

## Client view / read-only presentation (2026-12-26)

- Added `?view=client` presentation mode, `Copy client link` (admin only; copies
  `origin+pathname?view=client`) and `Preview client view` (admin only).
- Client view hides via `.admin-only`: nav Upload, hero Upload, Draft/Archived
  tabs, Copy/Preview, full detail edit form, admin Photo-help chips, upload
  action; client RAI list filtered to published. Client sees read-only File
  name/Caption/Status in lightbox, preview, Download, Select/Download selected,
  read-only Photo help (`Download this photo`, `Preview vs original`) and
  Gallery help (`Downloading photos`, `Link expiry`, `Privacy`), Access client note.
- QnA client view: only Download original / Access actions; mutating questions
  show italic `Read-only client view: this action is available to the
  photographer.`; no Edit/Delete buttons.
- Edge/CDP verified admin view: Upload nav/hero display block, Preview block,
  Copy label `Copy client link`, toast `Client gallery link copied`. Client view:
  body.client-view; upload nav/hero none; Draft/Archived none; Copy/Preview none;
  client note block; main chips [Downloading photos, Link expiry, Privacy];
  detail edit form none; client fields grid with 51-aisle-lights.jpg/caption/
  published; Photo-help chips [Download this photo, Preview vs original];
  download answer action Download original; edit free-text actions [] + read-only
  note; back to admin restores controls; 0 JS exceptions.
- Honest boundary: UI presentation mode only; API trigger URLs still allow
  writes if called directly; not server-side authorisation. Access notes and
  PRODUCTION-READINESS L1 say so; identity/roles remain roadmap.
- Screenshots: `../demo-assets/client-view-preview.png` (read-only lightbox) and
  updated `gallery-preview.png` (`Copy client link`, new toast).

## Multi-event, status distribution, real contact email and CI browser E2E (2026-12-26)

### Second event + statuses + contact

- **Second event** `evt-cw2-conference` = **FrameHarbour Demo Conference**, 15 Oct
  2026, Belfast; **8** licensed Unsplash conference/venue images downloaded
  2026-12-26 (image URLs in `../demo-assets/photos/SOURCES.md`; authors unresolved
  locally and recorded honestly; local 720px previews generated with Pillow;
  actual captions matched to image content after contact-sheet review):
  `conf-01-keynote-audience.jpg` (1600×1067), `conf-02-stage-presenter.jpg`
  (1600×1143), `conf-03-main-hall.jpg` (1600×1068), `conf-04-workshop-table.jpg`
  (1600×1200), `conf-05-gallery-panel.jpg` (1600×1067),
  `conf-06-conference-screening.jpg` (1600×1067),
  `conf-07-evening-confetti.jpg` (1600×1068),
  `conf-08-conference-dinner.jpg` (1600×1067).
- Uploaded through live IUPS into partition `evt-cw2-conference` (8 originals +
  8 previews in `originals/evt-cw2-conference/` + `thumbs/evt-cw2-conference/`),
  Inspector Function read real dimensions, UIPS persisted them with If-Match;
  `conf-08-conference-dinner.jpg` set to `draft`.
- **Status distribution** via ETag-safe UIPS on first event: `04-holding-hands.jpg`
  and `20-confetti-dance.jpg` → draft; `42-hall-gathering.jpg` → archived; other
  48 published. Second event: 7 published + 1 draft. Total 59 docs = **55
  published / 3 draft / 1 archived**. Stored `_etag` changed on each update;
  `rings` search still 3/3.
- **Real contact**: `contactEmail` set to `2455943464@qq.com` in gitignored live
  config; Edge/CDP verified `#contactPhotographer` visible, href
  `mailto:2455943464@qq.com?subject=FrameHarbour%20access%20request`, footer
  contact visible with same mailto, and contact visible in client view.
- **Manifest/SOURCES**: `DATA-MANIFEST.csv` now 59 rows and has `status` column;
  `SOURCES.md` updated counts/totals/second-event table; local originals 59
  (48,597,286 B), local previews 59 (3,596,242 B); live previews 3,559,722 B.
- **Data re-audit (post multi-event)**: SDK cross-partition query = 59 docs / 2
  partitions (`evt-cw2-demo` 51, `evt-cw2-conference` 8), ids unique; Cosmetic
  Blob list = 118 (59 originals + 59 thumbs; no other prefixes); 0 problems
  (fields, inspected, contentType, status values, paths, sizeBytes, locator);
  0 unreferenced blobs, 0 missing; originals sum = doc sizeBytes sum = 48,597,286;
  manifest file set = docs; captions/width/height/bytes/status/eventID match
  (0 mismatches); local 59 + previews 59 = docs, no extras.

### UI / multi-event browser verification (Edge/CDP)

- Admin default: options `evt-cw2-demo`, `evt-cw2-conference`; hero
  `51 photos · 43.9 MB originals · 51/51 inspected`; tabs `All 51`, `Published 48`,
  `Draft 2`, `Archived 1`; contact visible + mailto; preview href
  `?event=evt-cw2-demo&view=client`.
- Search rings `Showing 3 of 3`; Published `Showing 12 of 48`; Draft `Showing 2 of
  2` (`04-holding-hands.jpg`, `20-confetti-dance.jpg`); Archived `Showing 1 of 1`
  (`42-hall-gathering.jpg`).
- Switch event → title `FrameHarbour Demo Conference`, meta `15 Oct 2026 · Belfast`,
  `8 photos · 2.5 MB originals · 8/8 inspected`, tabs `8/7/1/0`, 8 cards, URL
  `/?event=evt-cw2-conference`, toast `Switched to FrameHarbour Demo Conference`;
  switch back restores 51.
- Client view `?event=evt-cw2-conference&view=client`: 7 photos/7 inspected;
  event switch hidden; contact visible; client note visible; no JS exceptions.
- Contact mailto verified in admin + client; E2E verifies both.

### Automated browser E2E in CI

- Added `scripts/e2e-live.mjs` — zero npm dependencies; launches system
  Chrome/Edge with `--headless=new --remote-debugging-port=<free port>` and drives
  CDP directly; auto-detects browser path; temporary user-data dir; optional
  failure screenshot; guaranteed cleanup via DIPS in `finally`; removes stale
  `E2E-\d+.jpg` assets before starting.
- `npm run test:e2e`; deploy job step **Automated browser E2E - Chrome CDP
  admin, multi-event, QnA, client, temp CRUD** runs after per-event health;
  failure screenshot artifact `e2e-failure` uploaded if failure.
- **12 checks**: admin initial state (51, tabs 48/2/1, 2 events, contact mailto,
  preview link), search rings 3/3, status tabs (draft names 04/20; archived 42),
  multi-event switch (conference 8, tabs 7/1/0, URL/meta) + back, contextual Photo
  help (download answer filled from 51-aisle-lights.jpg; Edit caption action
  focuses `editCaption`), client view (48 published; upload/hero event switch/
  Draft/Archived/Copy/Preview hidden; read-only fields + Photo help; edit
  question actions `[]` + read-only note), copy client link, temp UI upload
  (fixture `tests/fixtures/test.jpg`, 320×200) → auto-inspect persisted 320×200 →
  UIPS caption edit persisted in Cosmos → DIPS delete → RIPS 404 → gallery back to
  51, hygiene 0 JS exceptions / 0 failed resources / 0 console errors.
- Local Edge run: **E2E PASS — 12 checks**. Clipboard branch asserted exact
  `https://…/?event=evt-cw2-demo&view=client`.
- CI history: run `51936475993` failed before jobs — YAML parser error from colon
  in step name (fixed by renaming step and validating YAML); run `51936533504`:
  build/deploy/health green, E2E 8 checks PASS then failed on headless Linux
  clipboard toast expectation (fixed E2E: accept explicit fallback toast when no
  system clipboard, and assert preview link); run `51936874857` on `9cdbc0a`:
  **success**, E2E step success (green), E2E failure artifact skipped.
- CI/CD: `.github/workflows/build.yml` deploy job now:
  upload → smoke → cloud health (both events) → browser E2E → failure artifact.
  `FRAMEHARBOUR_CONFIG` GitHub secret updated via encrypted API with the new
  `events[]` + `contactEmail` so auto-deploy artifacts carry current config
  (verified live site after deploy: 2 events, 48/2/1 tabs, contact mailto).

### Screenshots

- `../demo-assets/gallery-preview.png` — refreshed admin gallery (48/2/1 tabs,
  event selector, Copy client link); `conference-preview.png` — conference event;
  `client-view-preview.png` — read-only lightbox (pre-multi-event URL note: now
  includes `?event=...`).

### Live UX fix found while refreshing screenshots

- Fresh gallery screenshot exposed a boot toast on the **live** site:
  `mediaSas is set in config.js; keep it out of source control.` That warning is
  useful only when a developer runs with live config locally; showing it to
  gallery visitors was wrong. Moved behind `localhost`/`127.0.0.1` check.
  Re-deployed; Edge load now has `toasts=[]`; `gallery-preview.png` refreshed.
- E2E now asserts **no boot toast** on live initial load (would catch this
  regression), alongside existing hygiene checks.

## Production-hardening round (2026-12-26, after four feature additions)

- **Key Vault + Managed Identity:** created `frameharbour-kv-20261226` (East
  Asia, access-policy mode) after registering `Microsoft.KeyVault`; stored
  `translator-key`, `language-key`, `qna-key`; enabled Function App
  system-assigned identity (`principalId de9b04ca-3ce3-410f-b79c-69446d9040ff`);
  granted MI Key Vault `get/list` policy and self `get/list/set/delete`; changed
  Function app settings `TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY` to
  `@Microsoft.KeyVault(SecretUri=https://frameharbour-kv-20261226.vault.azure.net/secrets/<name>/)`;
  raw values backed up only in gitignored temp then deleted. Verified settings
  are KV references and **translate HTTP 200**, **insights HTTP 200** (key
  phrases/sentiment), **QnA HTTP 200** (context-filled 51-aisle-lights answer).
  Function App remains 18 settings; `APPLICATIONINSIGHTS_CONNECTION_STRING`
  still present; identity SystemAssigned.
- **Function 5xx alert:** `az monitor metrics alert create` rejected the
  Function App scope (`Scope must be a valid resource id`), so created via ARM
  REST `PUT microsoft.insights/metricAlerts/frameharbour-fn-5xx?api-version=2018-03-01`:
  scope Function App, `Http5xx` Total > 2 / PT15M, eval PT5M, severity 2,
  action group `frameharbour-alerts`. Verified enabled via `az monitor metrics
  alert show`; list now **6 alerts**.
- **Monthly cost budget:** ARM REST `PUT Microsoft.Consumption/budgets/
  frameharbour-monthly-budget?api-version=2023-05-01`: amount 20 (billing
  currency), monthly, 2026-12-01→2027-12-31, notifications `actual_80`
  (80% Actual) + `forecast_100` (100% Forecasted) → `Liu-D5@ulster.ac.uk` +
  `frameharbour-alerts`; verified via ARM GET. No test email/threshold breach.
- **Regression after hardening:** `npm run test:health` PASS both events;
  `npm run test:e2e` local PASS 12 checks (admin/status/search, multi-event,
  Photo help + Edit focus, client view, copy client link, temp UI upload →
  inspect 320×200 → UIPS caption → DIPS delete → RIPS 404 → 51 restored,
  hygiene, no boot toast). No data changes to seeded gallery from hardening.
- **Still blocked/not done:** Entra app registration/OIDC (tenant
  `Insufficient privileges` — no app registration exists), APIM/roles/ownership,
  dynamic short-lived SAS (needs trustworthy identity), server-side JPEG/
  malware validation, scheduled reconciliation/idempotency key, staging/
  rollback/approval, events entity/retention/consent/audit, log-based KQL 5xx/
  availability/SLO dashboard. Full matrix: `PRODUCTION-ROADMAP.md`.

## B-round production hardening (2026-12-26, later)

- **Alerting**: added `frameharbour-fn-latency` (Function `HttpResponseTime` avg > 8000ms / 15m, severity 2, action group) and `frameharbour-fn-errors-log` (scheduled query on Log Analytics `FunctionAppLogs | where Level == 'Error' | summarize Count=count()`, >0 / 15m, severity 2); total **7 metric alerts + 1 scheduled query alert = 8 alerts**. Created via ARM REST after CLI rejected Function App scope/quoting; verified enabled in Azure.
- **Log Analytics**: workspace `frameharbour-logs-20261226` (EastAsia, PerGB2018, 30d); diagnostic setting `frameharbour-fn-logs` on Function App sends `FunctionAppLogs`, `AppServiceAuditLogs`, `AppServiceIPSecAuditLogs`, `AppServiceAuthenticationLogs`, AllMetrics; verified via ARM GET.
- **Budget**: `frameharbour-monthly-budget` amount 20 (billing currency), monthly 2026-12-01→2027-12-31, actual_80 + forecast_100 → `Liu-D5@ulster.ac.uk` + `frameharbour-alerts`; verified via ARM GET.
- **Test notification**: attempted `az monitor action-group test-notifications create --alert-type metricstaticthreshold`; Azure returned `(Conflict) Free subscription not supported`; no email sent. Recorded as Azure for Students limitation.
- **Availability**: added `.github/workflows/uptime.yml` (cron every 30 min + workflow_dispatch): static homepage smoke + read-only per-event cloud-health; failure notifies via GitHub Actions; no Azure Monitor webtest/SLO.
- **Reconciliation**: `scripts/reconcile.mjs` + CI step after E2E using read+list `MEDIA_AUDIT_SAS` GitHub secret (expires 2027-06-30; never shipped to browser). Verified local: RAI 51+8 docs, media list 118 blobs, statuses 55/3/1, sizes/paths consistent, 0 missing, 0 unreferenced, original bytes 48,597,286. No writes.
- **Load probe**: `scripts/load-test.mjs` (read-only). Warmed concurrency 3 / 36 requests: 36/36 success, 5.4 req/s, RAI p50 509ms p95 699ms, RIPS p50 539ms p95 787ms. Cold burst concurrency 6 / 60 requests: 58/60, 2 RAI timeouts (10.6s and 45s), RAI p50 590ms p95 1700ms, throughput 1.2 req/s — a real cold-start/concurrency finding, not a capacity certification. No 3,000-asset/120-client soak.
- **Backend deployment attempt**: Added `deploy-functions` GitHub job using `Azure/functions-action@v1` + `AZURE_FUNCTIONAPP_PUBLISH_PROFILE`; failed Kudu 401 (`Failed to acquire app settings`, publish profile creds REDACTED); ARM `listPublishingCredentials` also returned REDACTED; removed job/secret. OIDC/app registration still blocked. Replaced with working manual script `infra/deploy-functions.ps1` + deterministic `scripts/pack_functions.py` (host.json/package.json first; `az functionapp deployment source config-zip --build-remote false`). Compress-Archive folder-first zip started host but exposed **no functions** (404); deterministic host-first zip 9316 B fixed it; qna/translate/insights 200 verified. Manual script tested end-to-end.
- **Accessibility**: vendored axe-core 4.10.2 (`tests/vendor/axe.min.js` + MPL license); E2E injects axe via Runtime.evaluate and scans admin gallery and client view (WCAG 2 A/AA tags). Found `color-contrast` serious on `.tab-count` (published count) — fixed opacity 0.7→1. Re-scan: **no WCAG A/AA violations** on both views; E2E now **14 checks** (`E2E PASS — 14 checks` local after Function fix).
- **Temporary probes**: `frameharbour-probe-form` Logic App created for multipart file-shape inspection, returned 502/no response, deleted; workflow count back to 5. B6 server-side binary validation not implemented.
- **Still missing / blocked**: identity/RBAC/owner (Entra refused), backend Functions CD in GitHub (Kudu/OIDC), server-side JPEG/malware validation, events entity/retention/consent/audit, staging/rollback/approval, idempotency/reconciliation auto-repair, CDN/DR. Full B matrix: `PRODUCTION-ROADMAP.md`.

## Advanced depth upgrade — QnA server-side RIPS verification (2026-12-26)

- User prioritised the four advanced features as the key video/scoring focus.
- `functions/qna/index.js`: reads `id` + `eventID`; when `RIPS_GET_URL` is configured,
  calls RIPS `GET /assets/{id}` with `X-Event-ID`, requires returned id/eventID to
  match, and replaces browser context with canonical stored fileName/caption/status/
  width/height/sizeBytes/contentType; returns `verified: true`, `verifiedAgainst:'RIPS'`;
  falls back to sanitised browser snapshot (`verified:false`) on missing config/error.
- Key Vault secret `rips-url` created; Function setting `RIPS_GET_URL=@Microsoft.KeyVault(...)`
  added; app settings now 19 with Key Vault refs for `TRANSLATOR_KEY`, `LANGUAGE_KEY`,
  `QNA_KEY`, `RIPS_GET_URL`; MI policy get/list; Function deployed host-first zip.
- Live spoof test: browser context `{fileName:'spoofed-name.jpg', caption:'spoofed caption',
  status:'archived', width:1, height:1, sizeBytes:1, contentType:'text/plain'}` for
  `51-aisle-lights.jpg` → QnA 200 `verified:true`, canonical `context` =
  `51-aisle-lights.jpg / 2400×3600 / 2.4 MB / published`; answer includes canonical
  dimensions, ignores spoofed values.
- Client `qnaContextFor` sends `eventID`; answer meta shows `asset verified via RIPS`.
- Unit `tests/qna.test.mjs` adds mocked verified path (forged context → canonical
  2400×3600, 2.3 MB for 2,400,000 B, canonical caption; no SPOOFED).
- E2E adds **Language insights** (`golden aisle lights`, `Demo`, `dusk`), **Translator**
  (Welsh live, form-only, 'Save to persist'), **QnA forged-context rejection** check,
  and asserts QnA meta `asset verified via RIPS` + canonical `2400×3600`; count now
  **17 checks**, local `E2E PASS — 17 checks`; all prior checks still pass.
- Video map/script updated: advanced block framed as scoring focus; QnA line includes
  RIPS re-verification; CI line says 17 checks; CW1 differences include second event,
  statuses, client view and contact.
- Still curated 20-pair QnA (not generative); no batch translate; insights English;
  Functions anonymous; fallback unverified if RIPS unavailable; no user identity.

### Late-RIPS edit race found by CI (fixed)

- CI run `51949619799`: build/tests/deploy/health passed; E2E passed insights then
  failed `Translator changed caption field, got original`. Root cause: a slow
  RIPS response can arrive after the user/AI already edited the form and
  `renderDetail(merged)` overwrote the caption. This is a real UX race, not just
  a test flake.
- Fixed in `js/app.js`: `detailFormEdited()` compares current fileName/caption/
  status against `state.currentDetail`; a late RIPS response always updates
  state/ETag, but only re-renders the form if unchanged. Edited form values
  survive. Static redeployed; local E2E `E2E PASS — 17 checks`.
- This improves the advanced demo: Translator/insights can be used immediately
  after opening a card without waiting for RIPS.

## Advanced quality-tier framing (2026-12-26, later)

- Added `ADVANCED-FEATURES.md`: per-feature Azure service/Function, integration point, value, defensive design/tests, honest limits, 62-second talk track; positions Advanced as the teacher's quality-tier lens.
- Reweighted `VIDEO-SCRIPT.md` to 4:55: **Advanced block 62s (2:46–3:48)**, labelled Advanced #1–#4, with RIPS canonical verification, QnA actions/client gating, an explicit integration sentence ("not four demos"), and a 17-check E2E line; 728 spoken words. Runbook/evidence map/plan aligned.
- No new code in this docs-only framing step; live state: 59 docs / 118 blobs / 8 alerts / E2E 17 PASS / latest green CI `51949933396` (`8384ed6`).

## UI/UX & Ask refinement round (2026-12-26)

User feedback: no Chinese prompts/log text; adjust Translate languages; tighten
letter spacing in detail words; improve Ask; explain Review.

### No Chinese prompts/log text
- Runtime CJK audit: zero Chinese in `index.html`, `js/app.js`, `css`, Functions,
  `faq/frameharbour-faq.json`, dev/scripts (only planning docs contain Chinese).
- New `tests/ui-language.test.mjs` scans runtime UI, Function copy, FAQ and
  logs for CJK; wired into `npm test` and `test:local`; PASS.
- E2E new check `UI language hygiene`: `document.body.innerText` contains no
  CJK after answers/no-match; PASS.
- QnA answer/meta/no-match all English; browser console 0 errors.

### Translate languages
- Options changed to **Welsh (cy), Irish (ga), French (fr), Spanish (es)**;
  Chinese/`zh-Hans` removed. Live Translator tested 200 for cy/ga/fr/es/de/zh
  before selecting; Irish production caption: `Taispeántas · Soilse an aisle
  órga ag lonrú ag luí na gréine`.
- FAQ pairs 4 and 17 updated to “Welsh, Irish, French or Spanish”; authoring
  `PATCH` operations (`replace`) applied; a first malformed attempt created
  duplicates IDs 21/22; deleted via authoring `PATCH op=delete`; verified count
  exactly **20 pairs IDs 1–20**; `PUT deployments/production` succeeded;
  runtime QnA pair 4/17 verified returning new language text.
- E2E Translator now selects Irish and asserts non-empty changed caption +
  Save-to-persist; PASS. Docs/script/runbook/caption plan updated.

### Detail typography
- Computed detail eyebrows were `letter-spacing: 2px` (`ASSET DETAIL`,
  `PHOTO HELP · CONTEXTUAL QNA`); changed `.eyebrow` to **0.6px**, `.event-switch`
  to 0.5px, `.access-label` to 0.03em. Live computed check shows 0.6px; screenshots
  `../demo-assets/detail-top-v2.png`, `detail-ask-v2.png`, `detail-nomatch-v2.png`,
  `help-ask-v2.png`.

### Ask UX
- Matching answers now show **Related questions** (from QnA `questions`);
  clicking fills + asks. No-match shows amber notice, default answer, 3 visible
  suggested questions and real `mailto:` contact; no task action.
- `Asking…` button state, duplicate-submit guard, aria-busy/live regions,
  input focus on empty submit, suggestion labels, better placeholders, Gallery
  help says 20 pairs, Photo help says RIPS-verified metadata.
- E2E checks: related questions present, Ask no-match UX (3 suggestions +
  contact), plus existing QnA action/client tests; E2E is now **20 checks**,
  local `E2E PASS — 20 checks`; local suite PASS (incl. UI language audit).

### Review delete
- Explained/verified: QnA `Review delete` only focuses/highlights Delete and
  toast says nothing deleted; no DIPS call; modal stays open; count 51.
- New E2E check `Review delete (safety preview)` asserts focus/attention class,
  toast, modal open, gallery still 51; PASS. There is no moderation/approval
  workflow (not implemented; not claimed).

## Contact fallback fix — "Email the photographer" (2026-12-26)

- Symptom: clicking `Email the photographer` after Ask no-match appeared to do nothing.
- Cause: anchors are `mailto:` capabilities; a Windows machine with no default mail app silently ignores them. JS had no click handler for `.qna-contact`, `#contactPhotographer` or `#footerContact`.
- Fix: keep real `mailto:` hrefs for right-click/no-JS and E2E href checks; intercept click in JS to open `#contactModal`:
  - email address in selectable readonly input, `Copy email address`, `Open email app` (mailto prefilled), `Close`, explicit no-mail-app hint;
  - QnA no-match link passes the typed question + photo filename into `subject=FrameHarbour photo help request&body=...`;
  - Access button/footer use `FrameHarbour access request`; modal closes back to open lightbox; Esc closes contact first;
  - copy: Clipboard API → legacy fallback → selects email input and tells user Ctrl+C; inline status + toast always visible (headless fallback shows explicit message, not silence);
  - `Open email app` sets status `Opening your email app…` before navigation attempt.
- E2E extended within `Ask no-match UX` (still 20 checks): opens dialog from `.qna-contact` and `#contactPhotographer`, checks email value + prefilled subjects, copy feedback, close button returns to lightbox; PASS live/local. Screenshot `../demo-assets/contact-dialog-v2.png`.
- No claim of server-side email sending: actual send still uses user's mail client or manual copy; access request remains out-of-band (documented).

## Download feedback fix (2026-12-26)

- User feedback: Download appeared to give only text feedback, no real download feedback.
- Verified with real-mouse CDP: clicking QnA **Download original** fires
  `Page.downloadWillBegin`, progress reaches 100%, saves `51-aisle-lights.jpg`
  **2,508,008 bytes** (matching server total). The browser download itself worked
  with a real user gesture; the missing feedback was:
  1. `Download this photo` is a **question chip** (not a download action) — it asks
     QnA and returns the answer + `Download original`; renamed to **`How do I download?`**.
  2. `.toast-area` z-index 50 < `.modal` z-index 100, so toast feedback inside the
     lightbox could be hidden behind the modal; raised to 210.
- Added persistent download cards (`#downloadCenter`, z-index 220):
  - streamed fetch progress (`Preparing…` → `Downloading x / total MB` → done),
    actual bytes from `Response.body.getReader()` + Content-Length/asset size;
  - automatically triggers blob anchor download with filename; blob URL retained
    120s; manual **Download file** link (guaranteed user-gesture fallback),
    **Dismiss**, failure state with **Open original** link;
  - used by QnA Download original (admin/client), grid Save and Download selected;
    toasts now say "Download triggered" not "Saved"; note JS reports fetched bytes
    and "Download triggered", cannot know OS save result.
- E2E new `Download original feedback` (card + done + manual blob link + dismiss);
  client chip assertion updated to `How do I download?`; **E2E 21 checks PASS**
  live/local. Real-mouse download test verified file bytes + download events.
  Screenshot `../demo-assets/download-card-v1.png`.
- Docs/runbook/script chip label updated; QNA-SETUP/ADVANCED-FEATURES/CW2-STATUS
  record UX + limits.

## System review & Review-in-video (2026-12-26)

- Added `SYSTEM-REVIEW.md`: method, verified flows, P0–P3 findings, rubric lens, verdict.
- **Review delete in main video plan:** QnA Advanced #4 now explicitly shows `Delete impact → Review delete` (3:19–3:46) with spoken line "nothing is deleted until you click and confirm"; timings shifted: QnA 27s (3:19–3:46), integration 3:46–3:50, CI 3:50–4:11, reflection 4:11–4:38, close 4:38–4:55; script ~740 words; runbook/caption plan/Advanced dossier aligned. `Review` remains a QnA safety preview, not a moderation/approval module.
- **Review finding fixed — modal keyboard focus:** previous Tab from last detail control went to body/footer, Shift+Tab from close went to footer Contact. Added focus trap for topmost open modal on Tab/Shift+Tab; Esc order remains contact → detail/upload. E2E new `Modal keyboard focus trap` PASS; **E2E 22 checks**.
- **Additional axe audit (manual, not CI):** admin, detail modal, detail after QnA, detail + download card, contact dialog → 0 WCAG A/AA violations; `aria-prohibited-attr` and `color-contrast` incomplete items left for manual review. Added `role=region` to download center live region.
- **Mobile review:** emulated 390×844 (~413 CSS px): no horizontal overflow; main/detail screenshots `../demo-assets/review-mobile-main.png`, `review-mobile-detail.png`; detail stacks; header nav hidden at mobile (low finding); real-device/SR testing not done.
- **Verified:** health read-only PASS; local test suite PASS; live E2E 22 PASS; real-mouse download 2,508,008 B; all advanced flows. P0 remains **no video recorded**; P1 boundaries (identity/client view UI-only, demo data, manual backend deploy, no server-side binary validation, no retention/scale/DR) documented; do not overclaim.
- Current state: E2E 22 checks; docs counts updated; `SYSTEM-REVIEW.md` added; latest code CI to be recorded in final answer.

## Post-review polish round (2026-12-26, later)

User said there is plenty of time, so the three recommended polish items + extra depth were implemented:

1. **First-class Review delete**: `<button id="reviewDeleteBtn">Review delete</button>` beside Delete in detail actions (admin-only; `.admin-only` hidden in client view), wired to the same `focusDeleteButton` safety action as QnA `Review delete` (scroll/focus/highlight Delete; toast `Review the Delete button — nothing was deleted`; no DIPS; gallery count 51). E2E tests direct button before QnA path; client view asserts hidden. Review still safety preview only (no approval/moderation/undo).
2. **Modal layers / a11y**: background `main`, `.site-header`, `.site-footer` and lower modals get `inert` while a modal is open; topmost modal traps Tab/Shift+Tab; focus restored on close; Esc order contact → detail/upload. E2E asserts inert + focus wrap + direct Review; new CI `a11yScan('detail modal')` → 0 WCAG A/AA violations. Manual axe earlier: QnA/download card/contact 0 violations (color-contrast/aria-prohibited-attr incomplete for manual review).
3. **AI insights depth**: pill displays winning label + confidence from Azure `confidenceScores`: `Sentiment: neutral · 93% confidence`; E2E asserts text; `INSIGHTS-SETUP.md` updated (was "label only").
4. **Mobile nav**: at ≤860px header wraps and shows Gallery/Upload/Access/Help row; 390×844 emulation: innerWidth/docWidth 390, no overflow, header ~151px; screenshot `review-mobile-main-v2.png`. Desktop detail screenshot `review-detail-v3.png` shows Review delete button, confidence pill, visible toast.
5. Docs updated: `SYSTEM-REVIEW.md` findings #11/#14/#15/#16 resolved or improved, E2E count 23; `ADVANCED-FEATURES.md` §7/§9; `INTERACTION-SPEC.md`; `QNA-SETUP.md`; README/HIGHEST; video script 740 words, Review button/confidence lines.
- **E2E 23 checks PASS** (local/live); health PASS; latest CI after push recorded in final answer.

## Review delete UX correction (2026-12-26, later)

- User feedback: detail page showed both `Review delete` and `Delete`; two Delete-labelled controls were confusing/unfamiliar on first use. Agreed and redesigned.
- Removed `#reviewDeleteBtn`; detail actions now `Save · Inspect image · Delete` (one Delete only).
- Clicking **Delete** or QnA **Review delete** both open `#deleteModal` "Review delete":
  - shows photo name + dimensions/size/status, lists original JPEG Blob / 720px preview Blob / Cosmos metadata record, warns `This cannot be undone. There is no undo or recycle bin.`;
  - actions `Cancel` + `Delete permanently`; Cancel/×/Esc/shade closes, toasts `Review closed — nothing was deleted`, detail remains open, count 51;
  - **only `Delete permanently` calls DIPS**; shows `Deleting…`, closes both dialogs on success, toast `Asset deleted`, reloads; error stays in dialog;
  - native `window.confirm` removed; dialog uses modal focus trap/inert layers.
- Client view: Delete button hidden (`offsetParent` null), delete dialog hidden; QnA mutating action hidden.
- E2E updated: assert single Delete entry; open review from Delete; assert impact text/actions/detail remains; axe scan `Review delete dialog` 0 violations; Cancel no-delete + toast; QnA Review opens same dialog; temp asset deleted via `Delete permanently`; **E2E 24 checks PASS** (one transient network `fetch failed` in an earlier run; immediate rerun PASS 24). Screenshot `../demo-assets/review-delete-dialog-v1.png`.
- Docs updated: ADVANCED-FEATURES §7 + correction, SYSTEM-REVIEW follow-up, QNA-SETUP, INTERACTION-SPEC, VIDEO-SCRIPT/RUNBOOK/CAPTION-PLAN, README/HIGHEST; supersedes earlier duplicate-button experiment.

## Full live walkthrough (2026-12-26, later)

- Real headless Edge over CDP at 1440×1100, real mouse `Input.dispatchMouseEvent` for primary controls (after scroll settle), real file input `tests/fixtures/test.jpg`, real download dir. One continuous run; **WALKTHROUGH PASS — 23 checks**; 0 JS exceptions/failed resources/console errors.
- Chains: gallery counts/tabs/search rings/sort/load-more 12→24; conference 8/7/1/0 + back; select 2 + Download selected cards/links; upload temp `WALK-1798297303292.jpg` → auto-inspect 320×200 → RAI; edit/Save; manual Inspect; Translator Irish → Save → restore English; insights `neutral · 93% confidence` + chips + chip→search; QnA contextual canonical 320×200 + RIPS verified + related 3; no-match 3 suggestions + contact; contact dialog copy/close; Delete impact → Review delete dialog → Cancel (no delete, 52 stays); single Delete → Review dialog → Delete permanently (RAI removed, RIPS 404, 51); client view 48, read-only, client download card, edit QnA no action; conference client 7; baseline 51/8, no WALK-*.
- Real download files: `50-floral-archway-path.jpg` 799,319 B; `51-aisle-lights.jpg` 2,508,008 B. Download-selected cards both had manual links; browser auto-download policy may save only some of multiple; files above actually saved.
- Artifacts: `WALKTHROUGH-REPORT.md`, `WALKTHROUGH-LOG.txt`, screenshots `../demo-assets/walkthrough-*.png`. Temp cleaned; baseline health PASS.
- Note: two initial real-click attempts missed off-screen `Load more`/`Preview client view` due smooth scrolling before coordinates were recomputed; not an app bug; final run uses real mouse for both.

## Screenshot visual review (2026-12-26, later)

- Reviewed all 12 walkthrough screenshots + mobile screenshots; report `VISUAL-REVIEW.md`.
- **Fixed — native file control showed Chinese “选择文件”** in upload modal (03): replaced visible native input with custom English `Choose JPEG files` label + hidden native input + filename summary; removed `required`; drag/drop retained; reset on open. E2E asserts label/1px native; upload passes; screenshot 03 refreshed (English button + test.jpg).
- **Fixed — toast stacking covered QnA** (06/07): `showToast` dedupes identical text, caps 2, 3600ms; opening any modal and submitting a new QnA clears older toasts. Screenshots refreshed; 07 has no toasts over answer.
- **Fixed — stale status copy**: editing caption clears detail/translate/insights statuses + chips; Translate clears stale `Saved.`/insights; Save clears `Save to persist`; `setStatus` now removes `notice` too. Screenshots 06/07 refreshed.
- Observed, not changed (low value/trade-off): modal QnA below fold at 1005px; small 10–11px labels; lazy thumbnails in fast-scroll screenshot 02 need wait before video; bottom-right toast area; large client detail image. Documented in `VISUAL-REVIEW.md`.
- Reran full walkthrough after fixes: **WALKTHROUGH PASS — 23 checks** (temp `WALK-1798297582578.jpg` cleaned; baseline 51/8; downloads 50/51 present); E2E **24 checks** (includes custom picker assertion); screenshots/F `WALKTHROUGH-REPORT.md`/`WALKTHROUGH-LOG.txt` refreshed.

## Final highest-band audit (2026-12-26, later)

- `FINAL-AUDIT.md`: traversed 112 tracked files/33+ docs, checked secrets (none tracked beyond public contact email in test), no video file, tests/health/E2E 24/walkthrough 23/baseline 51+8/no temp; mapped to formal rubric (`handbook_dump.txt:1091-1200`).
- Verdict: **not yet full 80+**; Implementation strong 70–79/arguable 80+; Azure broad but "flawless deployment" not met (manual Functions, no IaC/staging/rollback, alert email blocked, budget currency unverified, bounded load only); Advanced 70–79→80+ borderline/video-dependent; Video absent (only submission) = not submittable. With clean 4:55 video: calibrated ~78–84, 80+ plausible not secured; strict 72–79.
- Fixed current-facing doc drift: rewrote `CW2-SUBMISSION.md`; `REQUIREMENTS-MATRIX.md` current corrections; stale run IDs/counts/3-language/6-alert/browser-supplied/Review-highlight/key-in-settings claims across README/HIGHEST/AUTO-DEPLOY/CI-CD/GAP/ARCHITECTURE/CODE-WALKTHROUGH/AZURE-EVIDENCE-MAP/VIDEO docs/PRODUCTION-READINESS/ORPHAN; architecture diagrams marked snapshot; legacy functions runbook marked. `EVIDENCE` remains chronological.
- Latest verified CI before doc refresh: `51971034303` (`82f34e1`) green; local tests PASS; health PASS; no temp assets. Next action: record the video.

## Authority re-check: Coursework 2 + Handbook + guidance (2026-12-26, later)

- Re-read `Coursework 2.docx`, `handbook_dump.txt:978-1065,1091-1200`, `guidance/cw2-detailed-guidance.txt`, `cw2-briefing-subtitles.txt`.
- Findings: CI/CD required for **front-end** build; auto-deployment is explicitly a **bonus, not required for full marks**; detailed guidance accepts **Git or GitHub Actions**; no IaC/staging/rollback/backend CI requirements anywhere; identity not required; at least two advanced features required (we have four; guidance says multiple → higher in rubric); demo/stock photos not prohibited if disclosed.
- Corrected `FINAL-AUDIT.md` §1a/§2/§3 and added `HIGHEST-MARKS-ASSESSMENT` authority correction: previous “Azure 80+ not met because Functions manual / no IaC/staging/rollback” was over-strict production framing. Engineering is 80+ competitive on non-video criteria; **missing video remains the definitive blocker**. With clean 4:55 video calibrated ~80–85, 80+ plausible not guaranteed.
- Recommendation: do **not** spend remaining time on backend CI/IaC/staging/rollback (blocked/not required/high risk); record and polish the video. Low-risk optional only: current architecture diagrams/explanation.

## Runtime/code audit + Translator endpoint presentation (2026-12-27)

- User focused on code (not Markdown) and possible placeholder/mock/fake chain appearance; audited runtime:
  - Live `$web` = 6 objects only (index/css/js/config); `/dev/mock-server.mjs`, `/tests/fixtures/test.jpg`, `/js/config.example.js`, `/js/config.local.example.js`, `/faq/frameharbour-faq.json` all HTTP 404.
  - `scripts/ci_build.py` INCLUDE only index/css/js (config templates excluded); `infra/03-static-site.ps1` copies only index/css/js and removes example configs. `dev/mock-server.mjs` header explicitly local-only/not CW2 backend; tests mocks isolated; E2E/walkthrough target live.
  - Live `js/config.js` programmatic check: 5 endpoints, 0 placeholder/localhost/non-HTTPS; `js/app.js configProblems()` rejects placeholders/localhost on deployed host; no fake data in gallery (59 licensed real photos; counts computed from state).
  - Functions real calls: inspect HEAD+Range Blob + JPEG SOF (invalid → width/height null); translate real `/translate?api-version=3.0`; insights two real `/language/:analyze-text` calls; qna real QnA runtime + RIPS `verifyContext` (canonical only on id/eventID match; fallback verified:false); no canned translations/insights/QnA answers.
- **Translator API base corrected/clarified**: live resource `frameharbour-translator-20261120` kind TextTranslation, eastasia, endpoint `https://api.cognitive.microsofttranslator.com/`; Function `TRANSLATOR_ENDPOINT` same, `TRANSLATOR_REGION=eastasia`, `TRANSLATOR_KEY` KV ref. This is the official v3 global endpoint (not placeholder); root returns 404 expected; working route `/translate?api-version=3.0`; live 200 Irish `Taispeántas · Soilse an aisle órga ag lonrú ag luí na gréine`.
- Added `TRANSLATOR-SETUP.md`, `CODE-AUDIT.md`; updated `functions/translate/index.js` header comment (comment only; no behaviour change), `LINK-AUDIT` Translator row, `VIDEO-RUNBOOK` presentation cue, `VIDEO-SCRIPT` optional screen cue, `ADVANCED-FEATURES`/`CW2-SUBMISSION`/`PROJECT-FILES`/`README`/legacy runbook note.

## Rubric wording correction — Advanced bands (2026-12-27)

Re-read `guidance/cw2-detailed-guidance.txt:130-170` and Coursework 2 rubric table:
- 60–69: “Effective integration of multiple advanced features with good functionality…”
- 70–79: “Multiple advanced features **expertly integrated** and fully functional, significantly enhancing… synthesis with core implementation.”
- 80+: “As for 70–79, with advanced features integrated at an **expert level, adding significant value** … teachable.”
- Transcript #L163-L166: multiple advanced features → high in rubric; minimum integration/one feature → lower but not all 20% lost. No phrase “good integration” for 70–79.

Earlier chat/`HIGHEST` wording “70–79 (‘good integration’)” was inaccurate; corrected in `HIGHEST-MARKS-ASSESSMENT.md` (rubric band correction + Advanced row) and `FINAL-AUDIT.md` (Advanced position). Four isolated demos could fall to 60–69/low 70s; our integrated evidence supports strong 70–79 and a genuine 80+ case if video demonstrates expert value/teachability. Overall central estimate remains ~80 (78–84) with a clean 4:55 video; 80+ plausible, not secured.

## Advanced feature count check (2026-12-27)

Searched all workspace text for a “3–4 advanced features” count: not found in either stored transcript (`guidance/cw2-detailed-guidance.txt`, `cw2-briefing-subtitles.txt`). Actual: Coursework 2 heading “at least one” vs body “Add least [at least] two” (conflict); rubric “multiple”; guidance #L61 “feel free to add more”, #L163-L166 multiple → high, one/minimum → lower but not all 20% lost; low-authority note mentions growing plan 2→3. We have 4 live integrated features; sufficient; no fifth. Added note to `FINAL-AUDIT.md` / `HIGHEST-MARKS-ASSESSMENT.md`.


## Activity trail + version history (Option A) — 2026-12-27

Classmate feedback → user selected Option A. Implemented/live:
- Cosmos container `activity` (`/assetID`), 5th Function `/api/activity`
  (GET history / POST append); Key Vault secret `cosmos-key` + Function setting
  `COSMOS_KEY` (5 KV refs); `COSMOS_ENDPOINT/DATABASE/ACTIVITY_CONTAINER`.
- Admin detail inline `<details id="historyPanel">`, same asset detail, no new
  advanced page; versions newest-first; disclosure + claimed actor; read-only/no
  restore; client view hidden (UI-only). Not a security audit/WORM.
- Server-owned id/version/time/diff; actor + before/after snapshots claimed;
  8-attempt Cosmos auth/rate retry; core CRUD unaffected by history failure.
- Events: upload (after IUPS) → inspect (after auto/manual Inspector) → edit or
  status (server classifies) → delete (after DIPS; retained in activity).
- E2E extended to **28 checks**: History a11y 0; upload+inspect; edit+status;
  delete v5 retained; client hidden; browser hygiene 0. Unit
  `tests/activity.test.mjs` added to `npm test`, `test:local`, CI. Live E2E
  `E2E PASS — 28 checks`; manual proof temp asset produced v1..v5; baseline
  51/8; activity container contains E2E/temp history events by design (not
  gallery assets). E2E run also verified no history for baseline asset.
- Frontend deployed manually before commit; CI will deploy same. Video script
  updated with History beat: 1:12–1:25 RAI; 1:25–1:52 RIPS+UIPS+History;
  1:52–2:02 DIPS; 735 words; target 4:45–4:50, map 4:55.
- Budget read-only check: 20 CNY/month; currentSpend 1.48 CNY (~7.4%) at
  2026-12-27 03:22; no new Azure resources beyond activity container + KV secret
  + settings; cost negligible.
- Docs: `ACTIVITY-TRAIL.md`, `CLASSMATE-FEEDBACK.md`, `CW2-SUBMISSION.md`,
  `ARCHITECTURE.md`, `CODE-AUDIT.md`, video docs, etc.

- CI after Option A: **run #78, ID `52118237484`, commit `69ee0ec` — success** (activity unit test + 28-check E2E).


## PDF report export (additive report export) — 2026-12-27

User chose a serious server-side PDF report to make the video less monotonous;
**JPEG-only kept**; no PNG/HEIC/PDF upload, no original-download replacement.
Implemented/live:
- 6th Function `/api/report` (functions/report; pdf-lib bundled in Functions zip
  ~2.8 MB / 528 files); RIPS canonical read (id+eventID checked), original JPEG
  from private Blob (FF D8 checked; **published-only**; drafts/archived 403),
  real Irish Translator + real Language insights (default ga; `ga|fr|es|cy`),
  server-side 2-page PDF (photo, metadata, translation, insights, provenance),
  `application/pdf` download from detail button (admin + client; draft disabled).
- 6th KV ref `MEDIA_READ_SAS` + secret `media-read-sas` (read SAS expires
  2027-01-21); settings MEDIA_BASE, REPORT_DEFAULT_LANG=ga; **6 Functions,
  6 KV refs, 6 secrets**; no new Azure resource/container; no report archive.
- Client-safe: no admin/audit/activity data, no claimed actor, no assetID in PDF;
  **not AI/audit/security report**; QnA not included; no restore/WORM. Translation/
  Insights unavailable are shown truthfully, never faked (live services succeeded).
- Evidence: 51-aisle report **2,513,978 bytes, 2 pages, `/DCTDecode`**; inflated
  content streams contain real Irish `Taispeántas · Soilse an aisle órga ag lonrú
  ag luí na gréine`, key phrases `golden aisle lights`, `Demo`, `dusk`, sentiment
  neutral (93%); draft `04-holding-hands` → 403/no PDF; bad asset → 404.
- E2E **29 checks PASS** (PDF header/pages/size/JPEG stream, real Irish +
  insights text, draft 403, UI success, client button, axe 0, hygiene 0/0/0).
- Video: PDF beat `1:45–1:54`; timing shifts RAI `1:12–1:22`, RIPS+History
  `1:22–1:45`, DIPS `1:54–2:02`; 782 spoken words; target 4:45–4:50, map 4:55
  (tight; rehearse). CW1→CW2 rationale includes PDF report as second additive
  extension; docs: `PDF-REPORT.md`.
- Latest CI after PDF report: see `EVIDENCE.md` top/last entry (recheck Actions
  on recording day).


- Latest verified CI after PDF report: CI **#81**, run **`52122788747`**, commit **`68c7b54`** — **success** (activity unit + build/deploy/health + **29-check E2E** incl. PDF report + reconciliation).


## Sharing / Help & FAQ nav fix (2026-12-27)

User feedback: top-nav "Access" and "Help" looked purposeless. Diagnosis: they
were anchors to inline `#accessCard` / `#helpCard`; while the detail modal is
open, the background header/main are `inert` (focus trap), so clicks do nothing
until the modal is closed. When closed, smooth scroll reaches the cards, but at
the page bottom the target can sit mid-viewport without an obvious landing cue.
Fix (static UI only; no new pages/flows):
- Nav labels **Access → Sharing** (title: sharing, client link and privacy) and
  **Help → Help & FAQ** (title: Gallery help/QnA).
- `#accessCard, #helpCard { scroll-margin-top: 88px; }` +
  `:target { outline: 2px solid var(--accent); outline-offset: 3px; }`; hashchange
  syncs the active nav link.
- Purpose now visible: **Sharing** = read-only link, expiry, client permissions,
  privacy, Copy client link, Preview client view, email; **Help & FAQ** = Gallery
  help QnA form + suggested questions. While a detail modal is open, close it
  first (background is intentionally inert).
- E2E **30 checks PASS** (new `Sharing + Help & FAQ nav`: labels, jump reveals
  target in viewport, amber outline, active state, QnA reachable); axe still 0;
  browser hygiene 0/0/0. Baseline 51/8 unchanged.


- Latest verified CI after Sharing/Help nav fix: CI **#83**, run **`52125554593`**, commit **`d795a07`** — **success** (activity unit + build/deploy/health + **30-check E2E** incl. Sharing/Help nav + PDF report + reconciliation).


## IA simplification after feedback: no Sharing/Help top-nav items (2026-12-27)

User felt "Sharing" was low-importance and "Help" did nothing. The previous
label/highlight fix did not solve the underlying issue: both were top-level
anchors to cards whose real value is contextual. Superseding change:
- **Top nav is now Gallery + Upload only** (client view: Gallery; Upload hidden).
  No Sharing / Help & FAQ top-nav entries; no new page/modal.
- **Copy client link** + **Preview client view** moved into the event **hero**
  beside Browse/Upload (admin-only), where client-link sharing actually happens.
  **Ask a question** (hero, both views) scrolls to Gallery help, sets `#helpCard`,
  outlines the card and focuses `#qnaQuestion` (immediate action, not a dead
  jump). Gallery help QnA card + suggested questions remain below the gallery;
  contextual Photo help (with RIPS-verified metadata + task actions) remains
  inside detail. QnA advanced feature is unchanged.
- **Access & privacy** card remains below gallery and is linked from the footer
  ("Privacy & access"); client hero keeps **Request access** (client-only).
  It still shows link type/expiry/client permissions/privacy + honest no-RBAC /
  UI-only-client-view disclosure; admin no longer sees "Request access".
- Hero admin actions: Browse gallery · Upload photos · Copy client link ·
  Preview client view · Ask a question. Client: Browse gallery · Ask a question ·
  Request access.
- CSS target highlight + 88px scroll margin retained; hashchange active sync
  remains for Gallery.
- E2E remains **30 checks** (old nav check replaced by `Contextual sharing + Ask
  a question`: top nav Gallery/Upload; hero copy/preview visible; Request access
  hidden admin; Ask lands in viewport, outlines help card, focuses QnA input;
  footer Privacy & access link reaches Access card with honesty note).
  axe 0; browser hygiene 0/0/0; baseline 51/8.
- Recorded in this note; earlier "Sharing / Help & FAQ nav fix" note is superseded.


## Inspector visible-result fix (2026-12-27)

User asked whether manual **Inspect image** was fake because it only showed text.
It is **not fake**: `/api/inspect` (Function `functions/inspect`) does real Blob
HEAD + Range GET, validates JPEG magic, parses SOF (`FFC0/FFC2` etc), returns
real `{width,height,sizeBytes,contentType}`; `inspectAndPersist()` then writes
width/height/size/contentType via UIPS `If-Match` (same path as auto-inspect in
`scripts/e2e-live.mjs`). Direct live API proof for `51-aisle-lights.jpg`:
`200 {"width":2400,"height":3600,"sizeBytes":2508008,"contentType":"image/jpeg"}`.
The old UI only said "Inspected and saved metadata." — and because all seeded
assets are already inspected (51/51), manual re-inspect returns the same values
(no visible change; history no-op diff is skipped), so it *looked* like text-only.

Fix (UX only, same real API/UIPS):
- Added `#inspectResult` card in detail after `#detailStatus`: badge **JPEG SOF**,
  "Inspector result", client-side checked time, and parsed values
  `2400 × 3600 px · 2.4 MB · image/jpeg`; states either `updated ... and saved via
  UIPS` (if values changed, e.g. first inspect) or `matches saved metadata;
  re-saved via UIPS`; status line also names JPEG SOF and match/mismatch.
- Values are not fabricated: text comes from the `/api/inspect` response after
  UIPS persistence; no changed history event is claimed when the diff is empty.
- E2E **31 checks PASS** (new `Inspector manual re-check — real SOF result
  visible`: result card hidden initially, click, waits for result + status +
  re-enabled button, asserts 2400 × 3600 / 2.4 MB / image/jpeg / matches saved
  metadata / UIPS / JPEG SOF / Checked time; axe 0; hygiene 0/0/0). Baseline
  51/8 unchanged; manual re-inspect only re-saves same metadata (ETag changes).
- Honest note: manual re-inspect on seeded assets is a re-verification, not a
  first-time metadata creation; first-time auto-inspect is shown by E2E temp
  upload (320×200, History v2 Inspector metadata). For manual-first-inspect the
  same code path runs and the result card would show `updated width,height ...`.


## Inspector = result card + History linkage (2026-12-27)

Follow-up to "Inspect 应该是一个卡片和 audit log 的组合？": yes — Inspect now
explicitly links its **result card** to the **activity trail** rather than leaving
them disconnected.
- `#inspectResult` card now includes `#inspectHistory` (`role=status`):
  - when UIPS metadata changed / first inspect: `History: recorded as vN · Inspector metadata.`
  - when values are unchanged (seeded asset re-check): `History: no new version — values unchanged; Inspector re-checks only add a version when metadata changes.`
  - if activity write fails: `History: not recorded (Inspector still succeeded; see History status).`
- No fake no-op events: the server still skips unchanged inspect events; the card
  says so. `51-aisle-lights.jpg` keeps 0 History entries after a no-op re-check.
  On a first/changed inspect the same call writes a real version (auto-inspect
  after upload gives `v2 Inspector metadata`; History refresh shows it).
- E2E **31 checks** (same manual Inspector pass, stronger): waits for result card
  + `no new version` linkage; asserts values, badge/time, `matches saved
  metadata`, `UIPS`, `historyItems === 0` (no fabricated event); axe 0; hygiene
  0/0/0.
- If every manual re-check should be logged, a distinct `Inspector check`
  (verify/no-change) action can be added; not done because it would fill versions
  with no-op entries and baseline History from routine checks; current no-op skip
  is intentional and transparent in the card.


## PDF date/time fix (2026-12-27)

User noticed PDF time always `00:00`. Cause: eventDate is date-only
(`2026-11-20`), but `formatDate()` used a date-time locale format, appending a
fake `00:00`. Fix (`functions/report/index.js`):
- `formatDateOnly()` for event date -> `20 Nov 2026` (UTC calendar date, no time).
- `formatDateTime()` for `Uploaded` -> `22 Dec 2026, 11:44 UTC`.
- Page-1 `Generated ...` and page-2 provenance now include seconds + explicit
  **UTC**; previous page 1 lacked timezone and page 2 said GMT.
- Live PDF verified: 200; decoded text has `Generated ... UTC`, `20 Nov 2026`,
  `22 Dec 2026, 11:44 UTC`; **no `00:00`**; 2 pages; `/DCTDecode`; E2E 31 checks
  (PDF assertions added: event date date-only/no 00:00, UTC timestamps).
- Cosmetic/content only; no schema/API/advanced changes.

## Baseline incident: 41-sunset-kiss deleted, re-seeded (2026-12-27)

During live user testing, `41-sunset-kiss.jpg` was permanently deleted through
the UI at **2026-12-27T15:27:13.742Z** (23:27 local; assetID
`837be816-0be0-406b-8cbb-b455edfc0fe3`), leaving demo count 50. Activity has the
delete event (v1, actor claimed `B01089121 / Da Liu`); DIPS removed asset+blobs;
the app has **no restore**, so this was treated as a real permanent delete.
To restore the demo baseline, the licensed source original+preview
(`demo-assets/photos/41-sunset-kiss.jpg` 1,967,528 B; `previews/...` 49,623 B;
Jakob Owens, credit in SOURCES.md) were **re-uploaded through IUPS** as a NEW
asset **`b06b418b-0ae7-446b-bdbf-d768ec7dd1f0`**, inspected via real `/api/inspect`
(`2400×3595`, size 1,967,528) and persisted via UIPS; new activity events
`upload v1` + `inspect v2`. This is a **re-seed, not an app restore**; old delete
event stays; new asset has new id and new uploadedAt (newest-first, so E2E now
selects `51-aisle-lights.jpg` explicitly instead of assuming first card).
Final verified: **51 demo docs (48 published/2 draft/1 archived), 51/51
inspected; conference 8 (7/1/0), 8/8; 59 docs / 118 blobs**; original+preview
HEAD 200; E2E **31 checks PASS**. Baseline History nuance: re-seeded 41 now has
v1 upload/v2 inspect (real new events); other baseline assets remain unbackfilled.


## Baseline 51 caption edit + E2E history assertion fix + CI #88 (2026-12-27)

During user live testing, `51-aisle-lights.jpg` caption was edited at
**2026-12-27T15:25:40Z** (23:25 local) from `Demo · golden aisle lights glowing at
dusk` to `Demo · golden aisle lights glowing at dusk, not at once`; activity has
`edit v1` (actor claimed Da Liu). It is a genuine user edit (UIPS), not a bug;
baseline remains 51 docs and 51/51 inspected; History on 51 legitimately has 1
event.
CI **#88** (`148ffe0`) failed E2E because the new manual-Inspector assertion
assumed baseline History was 0 (`no-op recheck did not fabricate a History
event, got 1`); the no-op did NOT add an event — the 1 existing event was the
caption edit. Fix: E2E now waits for History to load, captures
`historyBeforeInspect`, and asserts the count is unchanged after the no-op
re-check. Local E2E `31 checks PASS` (inspector pass reports `existing 1`).
A single local run also saw a transient `/api/activity` 502 during browser
hygiene (best-effort GET; core/History checks passed); rerun was green. Hardened
`functions/activity` Cosmos retry from 8 to 10 attempts with jitter (600ms*attempt
+ 0–300ms); no schema/semantics change. Docs/E2E counts remain 31.


## UI polish: removed redundant yellow card eyebrows (2026-12-27)

User feedback: yellow eyebrow labels above the Access/Help cards repeated the
headings. Removed `<p class="eyebrow">SHARING</p>` above `Access & privacy` and
`<p class="eyebrow">SELF-SERVICE FAQ · CUSTOM QNA</p>` above `Gallery help`, plus
their now-unused CSS rule. Main headings/content remain; other `.eyebrow` uses
(hero event topline, modals, Photo help) unchanged. Deployed static site;
E2E **31 checks PASS**; axe 0; browser hygiene 0/0/0; baseline 51/8 unchanged.


## Seed presentation rebrand + UI cleanup + QnA update (2026-12-28)

**Why:** user feedback: reduce user-visible "Demo" wording (avoid teacher mistaking
the whole solution for generated/sample content; no overclaim), clean up UI
hierarchy after incremental additions. Still a prototype; licensed Unsplash
photos, fictional event names, not client work; disclosure kept in footer + PDF
provenance + docs/video.

**Seed data (presentation cleanup; not user edits / no activity backfill):**
- 59 captions stripped leading `Demo · ` via normal **UIPS** (41 already cleaned
  earlier): sample `51-aisle-lights`: `golden aisle lights glowing at dusk, not at
  once`; 0 captions contain Demo; all 51/8 counts unchanged; 51/51 inspected.
- 59 `eventName` values updated in Cosmos assets via one-off seed migration
  (UIPS rejects `eventName` as non-editable): `evt-cw2-demo` → **Harbour Wedding —
  Belfast**; `evt-cw2-conference` → **Harbour Design Summit 2026**; 51/8 docs;
  eventIDs, schema, blobs, status preserved. Old History snapshots on 51/41 still
  contain old `Demo ·` text (append-only; not rewritten); no activity was written
  for this maintenance.
- `js/config.js` + `.example` names updated; GitHub Actions secret
  `FRAMEHARBOUR_CONFIG` updated **2026-12-27T16:02:33Z** (source of CI config).
- `faq/frameharbour-faq.json` id14 answer/questions rewritten: prototype gallery,
  59 licensed Unsplash photographs, natural captions, fictional event names, no
  client data; QnA authoring PATCH + production deployment redeployed; runtime
  query verified (`confidence 1.0`, new answer). Project remains 20 pairs.

**PDF:** no `Demo` anywhere; caption/event clean; provenance adds **“Prototype
report — licensed Unsplash photograph; event names are fictional; not client
work.”**; live report **2,514,045 bytes, 2 pages, `/DCTDecode`**, real Irish
`soilse órga na pasáiste ag lonrú ag tráthnóna, ní ag an am céanna`, real key
phrases `golden aisle lights`, `dusk`, sentiment neutral (positive 4% / neutral
82% / negative 14%); E2E asserts `!reportReadable.includes('Demo')`, date-only
event date, UTC times, real Irish + insights. E2E 31 checks PASS.

**UI cleanup (no new functions/pages; CW1 palette/fonts/main structure kept):**
- Hero: admin primary is now **Upload photos** (redundant admin Browse gallery
  removed); `Copy client link` + `Preview client view` grouped in `.hero-share`
  (small outline buttons; still `.admin-only`); Ask a question remains a text
  link; client keeps Browse gallery primary + Ask + Request access.
- Detail: `Download PDF report` row is now a compact **Photo report** card
  (`report-title` + 1-line hint `2-page PDF · RIPS canonical + original JPEG ·
  translation & insights` + button), not a long debug banner; Inspector result
  card and History unchanged in behavior.
- Footer adds one provenance line: **“Prototype gallery — 59 licensed Unsplash
  photographs; event names are fictional. Not client work.”** Access privacy says
  `Prototype data contains no client PII`; QnA id14 carries the prototype
  disclosure.
- Earlier same-day UI fixes remain: no top-nav Sharing/Help; no yellow eyebrows
  above Access/Help cards.
- Live: static deployed; E2E **31 checks PASS**; axe 0; hygiene 0/0/0; local
  `npm run test:local` PASS. Baseline 51/8, 48/2/1 + 7/1/0; no E2E assets.

**Residual internal Demo strings (not user-facing):** event IDs `evt-cw2-demo` /
`evt-cw2-conference` (URLs/APIs), `demo-assets/` source folder, old History
snapshots for 51/41, historical EVIDENCE/docs, tests fixtures. User-facing UI,
PDF, QnA pair 14, footer/provenance now clean with disclosure. Word count video
script **782 spoken words**; target 4:45–4:50, map 4:55 (still tight; rehearse).


## Extra live edge-case suite (2026-12-28)

Added `scripts/edge-live.mjs` + `npm run test:edge` + `EDGE-LIVE-TESTS.md`;
**59 checks, 0 failed, EDGE LIVE PASS** against live Azure (manual/live, not in
CI; CI stays unit/mock + 31-check browser E2E + reconcile). Covers:
- baseline invariants (51+8, 48/2/1+7/1/0, 51 inspected, no Demo in captions/
  eventNames); RIPS missing id / wrong X-Event-ID → 404; canonical 51 = 2400×3600
- Inspector: missing url → 400, disallowed host → 400, real 51 → 2400×3600,
  temp fixture → 320×200
- Report: missing/invalid lang → 400, draft → 403/no PDF, missing asset → 404,
  ga → 200 2-page `/DCTDecode` with real Irish/insights/clean event/no Demo/no
  00:00/prototype provenance; fr/es/cy each → 200 + correct language section;
  re-seeded 41 → 200 clean caption
- Activity: missing/unsafe params → 400, OPTIONS 204, invalid action → 400,
  oversized → 413, no-op inspect → `saved:false skipped` + no History version
- Translator ga/fr/es/cy real translations, empty → 400, >180 → 400; Insights
  real key phrases/sentiment neutral, empty → 400, >500 → 400; QnA pair 14 new
  prototype/Unsplash answer, empty → 400
- temp CRUD: IUPS 201, RAI/RIPS, ETag, Inspector 320×200, UIPS 200; **stale ETag
  → 412 and no overwrite**; **forbidden filePath/eventID/userID → 400 and not
  applied**; no-op activity did not add a version; DIPS 204 → RIPS 404 → RAI 51,
  no TEST-EDGE → original+preview Blob HEAD 404 → final 51/8 + 51 inspected
- media blob count read-only via Azure CLI = **118**; baseline 51/8 unchanged;
  seed/History/report data untouched by edge tests (temp only; no activity for
  temp asset). Not covered: live non-JPEG 415, offline/cold-start, 20MB/50-file
  upload limits, QnA RIPS-down fallback, PDF service-failure path, full
  responsive matrix beyond E2E axe — see `EDGE-LIVE-TESTS.md`.
- Local suites after: `npm run test:local` PASS; `cloud-health` PASS; E2E 31
  PASS; latest CI before this docs commit #91 success; this commit will produce
  a new CI run.


## Code dash cleanup (2026-12-28)

Per user request ("代码里不要有非必要的破折号"): removed **all em dash (U+2014) and
en dash (U+2013) characters from source code** (19 files, 67 chars) across
`js/app.js`, `functions/report`, `functions/activity`, `scripts/e2e-live.mjs`,
`scripts/edge-live.mjs`, `scripts/reconcile.mjs`, `scripts/load-test.mjs`,
`tests/ui-language.test.mjs`, `infra/*.ps1`, `js/config*.js`, `faq*.json`,
`scripts/make_recording_uri_table.mjs`; replaced with ASCII `-` or ordinary
punctuation in comments. JS `--`, CSS `--var`, CLI flags untouched; PDF
sanitizer regex now uses Unicode escapes (`[\u2013\u2014]`, no literal dash
chars). Event display name is now ASCII **`Harbour Wedding - Belfast`** (51
Cosmos eventName + config + GitHub secret updated 16:26:07Z + docs/video);
`Harbour Design Summit 2026` unchanged. PDF report text/provenance uses ASCII
hyphens; PDF still no Demo, 2 pages, real Irish/insights; E2E 31 PASS, edge 59
PASS, local PASS; baseline 51/8 unchanged.
Residual em/en dashes exist only in Markdown prose/history and `infra/*.md`
(not code); code inventory = 0 em, 0 en dashes.


## Code quality review + fixes (2026-12-28)

Added `CODE-QUALITY-REVIEW.md` (static checks, dependency audit, DOM/secrets/
limits, strengths, fixed issues, residual risks). Checks: all JS/MJS syntax
PASS; `npm audit --prefix functions/report --omit=dev` **0 vulnerabilities**;
no hardcoded secrets; only safe `innerHTML=''` sink; caption limits aligned; no
obvious unused CSS; local PASS; E2E 31; edge now **60/0**.
Fixes from review:
1. Root `index.html`/`css/styles.css` had 15 em dashes missed by the earlier
   sweep; removed (code inventory now 0 em/en dashes; Markdown prose remains).
2. `functions/activity` inspect/edit error messages were swapped (logic was
   correct); corrected messages; added 408 to Cosmos retry list.
3. `functions/inspect` allowlist failed open without `ALLOWED_MEDIA_HOST`;
   now **fail closed** and Function App setting
   `ALLOWED_MEDIA_HOST=frameharbour20261120.blob.core.windows.net` set; edge adds
   test: other blob account → 400; real 51/temp fixture still parse; E2E 31 pass
   after change.
Remaining (documented, not blocking CW2): activity version race/no idempotency
and non-atomic best-effort trail (Medium; architectural, why not audit/job log);
report has no unit test (E2E/edge only; edge manual); E2E hardcodes 51/8 and
filenames (brittle after data changes); `js/app.js` ~2,276-line monolith, no
lint/typecheck, duplicated test helpers (Low); `recordActivity` `historyWarned`
not reset (Low); 180-char snapshot clamp for direct API (Low; UI aligned);
report any-blob-host canonical RIPS path (Low; RIPS trusted); known no-auth/
claimed/no-restore/no-CSP boundaries. Recommendation: freeze code for video;
post-submission journal/outbox + snapshots/restore, report unit/visual tests,
manifest-driven E2E.


## Source correction: detailed guidance is lecturer subtitles, not formal brief (2026-12-28)

User asked whether `guidance/cw2-detailed-guidance.txt` is official requirement
wording. **It is not.** `guidance/README.md` and `BRIEFING-NOTES.md` identify it as
a copy of the lecturer's spoken follow-up subtitles
(`CW2_Explanation_2026-11-20_19-53-24.txt`), while the formal requirements are
`Coursework 2.docx` + rubric and the FTUG Module Guide p.12–13. Formal brief
requires the **front-end CI/CD build pipeline using Azure DevOps Pipelines
connected to a GitHub repository** (auto-deploy is a bonus, not required); the
detailed-guidance subtitles say "Git or GitHub Actions". The rubric names only
"your CI/CD pipeline", not a tool.
Therefore: our **GitHub Actions** pipeline is a **deviation from the formal
brief's Azure DevOps wording**, supported by the lecturer's later spoken
clarification; it is not formally equivalent and must be disclosed/rationalized,
not claimed as "authority #1". Docs authority hierarchy in `CW2-SUBMISSION.md`,
`CW2-STATUS.md`, `FINAL-AUDIT.md`, `HIGHEST-MARKS-ASSESSMENT.md` corrected.
Video CI block now states: brief names Azure DevOps; lecturer follow-up said
Git/GitHub Actions; this is GitHub Actions. Front-end auto-deploy bonus achieved;
6 Functions remain manual host-first zip (Kudu/OIDC blocked; not a hard front-end
requirement). Also fixed stale video-script `E2E 24` → `E2E 31`/`thirty-one`,
runbook 5→6 KV refs, cockpit 29→31 browser checks; word count 786; 4:55 map.
No code/pipeline change; CI green #94 remains; latest after this docs commit TBD.
If a build-only Azure DevOps pipeline is desired to match formal brief wording,
it can be added if Azure DevOps org/sign-in is accessible (no Azure service
connection needed for build-only); full auto-deploy/backend CD still blocked by
tenant Entra/OIDC/Kudu. Not done yet; user to decide.


## Azure DevOps build-only pipeline added (2026-12-28)

Formal brief's Azure DevOps Pipelines sentence is now addressed with a real,
green build pipeline (user authorized computer control; user entered GitHub
password for sudo/OAuth; no password seen or stored):
- Org `frameharbour-cw2`; private project `FrameHarbour-CW2`; pipeline definition
  1 `FrameHarbour-CW2 build-only (GitHub SHA-1 mirror)`; see
  `AZURE-DEVOPS-PIPELINE.md`.
- Primary GitHub repo is **SHA-256**; Azure DevOps built-in checkout/queue fails
  on 64-char commit IDs (Run 1 failed honestly: "couldn't find remote ref").
  Workaround: public SHA-1 mirror `CS231-Alambert/FrameHarbour-CW2-azure-pipelines`
  is the pipeline's GitHub repo; `checkout:none` + agent git 2.56 clones the
  primary repo for the build.
- Pipeline: Node 22 → template config validation → unit/contract/mock tests →
  `ci_build.py` zip → `PublishPipelineArtifact`. **No Azure creds, no deploy**;
  build-only; queued manually (automatic Azure trigger not verified).
- Results: Run 1 failed (SHA-256 checkout); Runs **2, 3, 4 succeeded**; latest
  **#20261227.4**, buildId 4, **2026-12-27T17:25:34Z**, artifact
  **`frameharbour-web` 90,796 bytes**; clean logs after validator alignment.
- GitHub Actions CI #96/#97 transient failures were caused by `validate_env.mjs`
  still asserting the old Azure YAML (`FRAMEHARBOUR_CONFIG` + `ArchiveFiles`);
  fixed to accept the build-only design and `set -e` added; #98 (`72c04dd`)
  succeeded. This is a validator-contract issue, not a product failure.
- GitHub Actions remains auto-deploy/E2E/health/reconcile; Functions manual zip.
  Do not claim full automated CD or Azure DevOps deployment.
- Video CI block now shows both GitHub Actions and Azure DevOps Run 20261227.4;
  speech says "brief's Azure DevOps build pipeline is also green, via a SHA-1
  mirror"; word count 782; 4:55 map unchanged.
