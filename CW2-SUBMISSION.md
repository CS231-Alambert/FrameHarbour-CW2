# CW2 submission summary — FrameHarbour

Student: **Da Liu · B01089121**  
Module: **COM682 Cloud Native Development**  
Project: `D:\CourseWork\CloudNativeDevelopment\cw2-frameharbour`

## Authority hierarchy used

1. Detailed guidance subtitles (`guidance/cw2-detailed-guidance.txt`)
2. CW2 brief / FTUG / Module Handbook
3. CW1 FrameHarbour design deck
4. Lab 6/8 connector patterns + Lab 7/11/12/Azure AI Language advanced features
5. Lab 9 sample apps (pattern only); `eventlens-*` low-authority reference

## Implemented

- Front end adapted from the official Lab 9 Bootstrap 5 + jQuery sample:
  gallery, upload, tabs, search, sort, grid/list, selection, detail, edit,
  delete, cover, Load more.
- Five REST operations implemented in `js/app.js`:
  IUPS / RAI / RIPS / UIPS / DIPS.
- `X-Event-ID` for RIPS/UIPS/DIPS.
- JPEG-only validation, Logic Apps response normalisation.
- Real Azure deployment was completed and tested:
  Storage `$web` + private `media`, Cosmos DB serverless `frameharbour/assets`
  with `/eventID`, five native Logic Apps Blob/Cosmos connector workflows, API connections, and Translator.
- Four advanced features deployed and tested:
  JPEG inspector (`width/height/size/contentType`, auto after upload + manual),
  caption translator, Azure AI Language caption insights (key phrases + sentiment),
  and Custom QnA (Gallery help + contextual Photo help inside the asset lightbox; 20 FAQ pairs (14 platform + 6 contextual Photo help), confidence/default answer). **Multi-event galleries** (2 real event partitions, hero switcher) and **client view** (`?event=…&view=client`) with real `contactEmail` mailto.
- CI/CD: GitHub Actions workflow `.github/workflows/build.yml`; build + test + artifact, then **auto-deploy to `$web` + static smoke + per-event read-only cloud health + 12-check Chrome-CDP browser E2E** on `main` (latest green `51936874857`; OIDC blocked → scoped `$web` SAS fallback). See `AUTO-DEPLOY.md`.
- Evidence: `EVIDENCE.md`, `ARCHITECTURE.md`, `NATIVE-CONNECTORS.md`, `REQUIREMENTS-MATRIX.md`, `TRACEABILITY.md`, `VIDEO-PLAN.md`.

## Verified on the live deployment

```text
RAI 200
RIPS 200
UIPS 200
IUPS 201
DIPS 204
CLOUD LOGIC APPS PASS
```

Browser on the deployed static site: upload, RIPS detail, UIPS save, inspect
(320×200), translator (Welsh), DIPS delete all worked.

Final local regression:

```text
PASS JPEG parser 320x200
PASS Translator no-key guard
PASS IUPS 201
PASS RAI 200
PASS RIPS 200
PASS UIPS 200
PASS DIPS 204
PASS RIPS after delete 404
ALL MOCK CRUD CHECKS PASSED
```

## Architecture

The five public endpoints are native Logic Apps workflows using Azure Blob and
Cosmos DB connector actions: IUPS `Create blob (V2)` + `Create or update document
(V3)`; RAI `Get all documents (V3)`; RIPS `Get a document (V2)`; UIPS Get +
`Replace a document (V2)`; DIPS Get + `Delete blob (V2)` + `Delete a document
(V2)`. API connections hold the Blob/Cosmos keys. The earlier Function CRUD
adapter was removed. See `NATIVE-CONNECTORS.md`.

## Azure status

Live deployment rebuilt on 2026-11-20:

`https://frameharbour20261120.z7.web.core.windows.net/`

Resource names and fresh trigger URLs are in the gitignored `js/config.js`.
The earlier `frameharbour-rg` was deleted on 2026-11-11 to stop billing.

## Remaining manual steps

1. **Video**: follow `VIDEO-PLAN.md`, use real photos, show the five native Logic Apps,
   Blob + Cosmos, Functions/Translator and the successful pipeline run.

## Security

Never commit `js/config.js`; it contains trigger signatures and a read SAS.
Blob/Cosmos keys live in the two API connection resources; the Translator key
is a Function App setting. `inspect`/`translate` Functions remain advanced
feature HTTP endpoints; no CRUD Function remains.
