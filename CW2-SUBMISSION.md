# CW2 submission summary — FrameHarbour

Student: **Da Liu · B01089121**  
Module: **COM682 Cloud Native Development**  
Project: `D:\CourseWork\CloudNativeDevelopment\cw2-frameharbour`

## Authority hierarchy used

1. CW2 brief / FTUG
2. CW1 FrameHarbour design deck
3. Lab 9 `Multimedia Sharing App` / `Asset Tracker App`
4. `eventlens-web` — visual reference only; not the CW2 baseline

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
  with `/eventID`, five Logic Apps, Function App data adapter, Translator.
- Two advanced features deployed and tested:
  JPEG inspector (`width/height/size/contentType`) and caption translator.
- CI/CD definition: `azure-pipelines.yml`, secret config materialisation,
  local build script `scripts/ci_build.py`.
- Evidence: `EVIDENCE.md`, `ARCHITECTURE.md`, `TRACEABILITY.md`, `VIDEO-PLAN.md`.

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

## Important architecture difference

The five public endpoints are Logic Apps. Their actions call a Function storage
adapter because Logic Apps cannot compute the Cosmos DB master-key HMAC without
placing the key in a workflow definition. Blob and Cosmos are still the real
storage layer. Explain this in the video.

## Azure status

Live deployment rebuilt on 2026-11-20:

`https://frameharbour20261120.z7.web.core.windows.net/`

Resource names and fresh trigger URLs are in the gitignored `js/config.js`.
The earlier `frameharbour-rg` was deleted on 2026-11-11 to stop billing.

## Remaining manual steps

1. **CI/CD**: create GitHub repository, push, connect Azure DevOps pipeline
   `azure-pipelines.yml`, set `FRAMEHARBOUR_CONFIG` secret, run it.
2. **Video**: follow `VIDEO-PLAN.md`, use real photos, show the five Logic Apps,
   Blob + Cosmos, Functions/Translator and the successful pipeline run.

## Security

Never commit `js/config.js`; it contains trigger signatures and a read SAS.
The write SAS, Cosmos key and Translator key belong only in Function App
settings.
