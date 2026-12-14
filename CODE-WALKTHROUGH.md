# Code walkthrough for the CW2 video

The guidance subtitles require the video to show the working solution, the
backend resources and a **brief code explanation**; they do not require
submitting code. Use this as a 60–90 second code segment inside the 5-minute
recording. Do not read files line-by-line.

## Where the code is

```text
cw2-frameharbour/
  index.html                 page shell (Lab 9 Bootstrap/jQuery adapted)
  js/app.js                  front end: five REST calls, upload, detail, SAS
  functions/crud/index.js    Blob + Cosmos data adapter
  functions/inspect/index.js JPEG metadata
  functions/translate/index.js Azure Translator proxy
  infra/workflows/*.json     five Logic Apps workflow definitions
  infra/build_workflows.py   generates trigger/action definitions
```

## Segment A — front end: five endpoints and response handling

**Show:** `js/app.js` lines 252–315 (`apiRequest`), 105–205 (`unwrap`,
`asArray`, `asDocument`, `normalizeAsset`), 206–225 (`mediaUrl`).

**Say:**

> "Each Logic App has its own trigger URL, so `config.js` keeps five separate
> endpoint values. `apiRequest` attaches `X-Event-ID` for RIPS, UIPS and DIPS
> because the Cosmos partition key is `/eventID`. Logic Apps wrap responses in a
> `body`, sometimes as a string/base64, so `unwrap` and `normalizeAsset` make the
> UI independent of the wrapper. `mediaUrl` appends the read-only SAS to private
> Blob URLs."

**Logic points:**

- five separate endpoints, not one `apiBase`;
- `X-Event-ID` header;
- response unwrapping and field normalisation;
- read-only SAS for Blob media.

## Segment B — front end: multipart upload

**Show:** `js/app.js` lines 542–583 (`uploadAsset`).

**Say:**

> "Upload builds a `FormData` with the JPEG file plus event/user/caption fields.
> It checks JPEG type before sending. The request goes to IUPS; the response is
> normalised, then RAI refreshes the gallery."

## Segment C — backend: Blob first, Cosmos last

**Show:** `functions/crud/index.js` lines 244–273 (`updateAsset`/`deleteAsset`),
92–147 (`cosmosAuth`/`cosmosRequest`), 149–170 (`putBlob`/`deleteBlob`).

**Say:**

> "The Function is the storage adapter because a Logic App cannot compute the
> Cosmos master-key HMAC. `cosmosAuth` signs the REST request; `cosmosRequest`
> performs it. Deletion follows CW1's order: delete the Blob, then delete the
> Cosmos document. That makes a failed document delete retryable."

**Logic points:**

- why Function adapter (key/signature stays out of workflow definition);
- Cosmos partition key;
- DIPS Blob-first order.

## Segment D — backend: multipart binary

**Show:** `functions/crud/function.json` and `index.js` lines 50–90
(`parseMultipart`) and 172–216 (`createAsset`).

**Say:**

> "The Function trigger uses `dataType: binary`, so the JPEG bytes arrive as a
> Buffer; the multipart parser extracts `File`, event fields and caption. The
> Blob write uses the write SAS; the Cosmos write uses the master-key signature."

Mention a real bug found and fixed: without `dataType: binary`, the JPEG was
decoded as UTF-8 and corrupted; the browser showed "preview unavailable". This is
good evidence of testing and debugging.

## Segment E — advanced features

**Show:** `functions/inspect/index.js` lines 41–62 (`jpegSize`) and
`functions/translate/index.js` lines 22–85.

**Say:**

> "The inspector reads the JPEG SOF marker to get width and height without an
> image library. The translator calls Azure AI Translator on the server; the key
> is in Function App settings and never reaches the browser."

## Segment F — Logic Apps workflow

**Show:** `infra/workflows/frameharbour-iups.json` and `-dips.json`; in the
portal show the five Logic Apps and one run history.

**Say:**

> "Each Logic App is the public REST trigger. A condition answers CORS
> preflight; otherwise an HTTP action calls the Function adapter and a Response
> action returns its status and CORS headers. This is the architectural
> difference from CW1: Logic Apps own the API contract, while the Function holds
> the storage credentials."

## What not to do

- Do not show or read SAS/signature values on screen.
- Do not claim the Function adapter is the same as native Logic Apps
  Blob/Cosmos connector actions.
- Do not read every line; show one function, state its purpose and one edge case
  (X-Event-ID, multipart binary or Blob-first).
- Keep this segment under ~90 seconds; the demo is more important.
