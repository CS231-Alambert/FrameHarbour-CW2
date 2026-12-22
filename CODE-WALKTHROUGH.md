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
- UIPS: `Get a document (V2)` -> `Replace a document (V2)` with
  `@union(body('Get_document'), triggerBody())`.
- DIPS: `Get a document (V2)` -> `Delete blob (V2)` original -> `Delete blob (V2)` preview -> `Delete a document (V2)`.

Say:

> "DIPS follows CW1's order: delete the original Blob and its preview first,
> then delete the Cosmos document. RAI and point reads pass the eventID
> partition key. The five workflows answer OPTIONS with CORS."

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
