# Code walkthrough for the CW2 video (native connector version)

The detailed guidance asks for a brief code explanation; source code is not
submitted. Use 60–90 seconds. The public CRUD path is now **native Logic Apps
connector actions**; explain the workflow definitions and the connector choices,
not a Function adapter.

## Where the code is

```text
js/app.js                       front end: five REST calls, upload, detail, SAS
infra/build_native_workflows.py generator for the five native workflow definitions
infra/workflows-native/*.json   native Logic Apps definitions (Blob + Cosmos)
functions/inspect/index.js      JPEG metadata advanced feature
functions/translate/index.js    Azure AI Translator advanced feature
tests/                           unit, contract and mock smoke tests
```

## Segment A — front end (js/app.js)

- `apiRequest` (`js/app.js:252`): five separate Logic App trigger URLs; adds
  `X-Event-ID` for RIPS/UIPS/DIPS; unwraps Logic Apps responses.
- `unwrap` / `normalizeAsset` (`:105`, `:157`): handles `body`/base64 wrappers
  and normalises document fields.
- `mediaUrl` (`:206`): appends the read-only SAS to the private Blob URL.
- `uploadAsset` (`:542`): validates JPEG; calls `makeThumbnail` (canvas, max 720 px); sends `File` + `Thumb` + event/user/caption.

Say:

> "Each Consumption Logic App has its own trigger URL, so config keeps five
> endpoints. RIPS/UIPS/DIPS send X-Event-ID because the Cosmos partition key is
> /eventID. Responses are normalised before the UI renders them."

## Segment B — native IUPS workflow

Show `infra/workflows-native/frameharbour-native-iups.json`.

Actions in order:

```text
Compose: Asset_id = guid()
Create_blob (V2)          -> /media/originals/{eventID}/{guid}.jpg
Create_thumb_blob (V2)    -> /media/thumbs/{eventID}/{guid}.jpg
Create_or_update_document (V3) -> document with filePath/fileLocator/thumbPath/thumbFilePath
Response 201
```

Say:

> "IUPS uses native Azure Blob Create blob (V2) twice: the original File and a
> browser-generated 720-pixel preview Thumb. Then native Cosmos Create or update
> document (V3) stores both paths, URLs and the original metadata."

## Segment C — RAI/RIPS/UIPS/DIPS native actions

Show the corresponding `*.json` definitions:

- RAI: `Get all documents (V3)`, partition key = quoted `eventID`, response body
  is `.Documents`.
- RIPS: `Get a document (V2)` with the `{id}` path and partition key header.
- UIPS: guard → `Get a document (V2)` → `Validate_payload` If → `Check_etag` If →
  `Replace a document (V2)` with an **explicit allowlist body** (immutable
  fields copied from the stored doc; only fileName/caption/status/width/height/
  sizeBytes/contentType coalesced from the trigger) and `If-Match`; 400/412/409
  branches. Generator: `infra/build_native_workflows.py` → `uips_actions()`.
- IUPS: `Validate_upload` Compose guard (400 before writes) then Create original →
  Create thumb → Create document → 201 Location/ETag; failure branches delete
  already-written blobs (compensation). `iups_actions()` in the generator.
- DIPS: guard → `Get a document (V2)` -> `Delete blob (V2)` original (skip missing) -> `Delete blob (V2)` preview (skip missing) -> `Delete a document (V2)` → 204; explicit 502 partial-failure branches.
- RIPS/RAI: event guards; RIPS ETag; 404 only for Cosmos NotFound, other Get failures 502.

Say:

> "DIPS follows CW1's order: delete the original Blob and its preview first,
> then delete the Cosmos document, skipping already-missing blobs so a retry
> converges. UIPS only accepts an allowlist and rejects stale ETags. IUPS
> compensates by deleting written blobs if the next step fails. The five
> workflows answer OPTIONS with CORS and share a JSON error contract."

## Segment D — advanced functions

- `functions/inspect/index.js`: reads JPEG SOF marker to return width/height
  without an image library; now also auto-invoked after upload.
- `functions/translate/index.js`: calls Azure AI Translator server-side; key
  stays in Function App settings.
- `functions/insights/index.js`: calls Azure AI Language KeyPhraseExtraction +
  SentimentAnalysis server-side; UI shows sentiment + clickable key-phrase chips
  that filter the gallery.
- `functions/qna/index.js`: calls the deployed Custom QnA project `frameharbour`
  (`production`); Gallery help shows answer + confidence/default-answer.

Say:

> "These are the four advanced features; they are not the CRUD data path."

## What not to say

- Do not claim native workflows call a Function CRUD adapter; that adapter was
  removed after the migration.
- Do not show SAS/signature/connection keys.
- Do not say the Blob `FileLocator` field is used directly: Blob V2 returns an
  encoded value, so the workflow builds the URL from the account endpoint + Path.

## Multi-event and client view (2026-12-26)

- `eventList()` / `currentEvent()` / `initEvent()` read `CFG.events[]` and `?event=`; `clientViewHref()` / `clientGalleryUrl()` build `?event=<id>&view=client`. `switchEvent()` closes detail, sets `state.eventId`, updates URL, resets state, renders and loads RAI. `loadSeq` guards stale RAI responses.
- `apiRequest` uses `currentEvent().id` for RAI eventID and RIPS/UIPS/DIPS `X-Event-ID`; `uploadFiles` uses current event name/date/ID; `renderEventHeader` uses current event config for title/meta/cover/upload label/preview href; client view filters RAI to published.
- Client view: `applyViewMode()` toggles `body.client-view`, CSS hides `.admin-only` and shows `.client-only`; detail edit form is admin-only, read-only client fields are populated in `renderDetail`; `qnaActionFor` limits client actions to Download original / Access; mutating questions show the italic read-only note; event switch and copy/preview hidden.
- `scripts/e2e-live.mjs`: zero-dependency CDP harness (headless Chrome/Edge, free port, temp profile); helpers `Cdp`, `navigate`, `connectBrowser`, `cleanupE2E`; 24 checks incl. temporary UI upload→inspect→edit→delete; cleanup in `finally`; runs in deploy job after health. `scripts/cloud-health.mjs` loops both events for RAI/pagination/RIPS checks.
- Data: 59 docs/118 blobs, statuses 55/3/1; manifest status column; second event sources/previews; see `EVIDENCE.md`, `ORPHAN-AUDIT.md §10`.
