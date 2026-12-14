# CW2 evidence log

Rebuilt deployment: 2026-11-20 (the earlier resource group was deleted on
2026-11-11 to stop billing; this is the current live deployment).

## Deployment

- Resource group: `frameharbour-cw2-rg`
- Static site: `https://frameharbour20261120.z7.web.core.windows.net/`
- Storage: `frameharbour20261120` (East Asia) — `$web` + private `media`
- Cosmos DB: `frameharbour-cosmos-jp-20261120` (Japan East) —
  `frameharbour/assets`, partition key `/eventID`
- Logic Apps: `frameharbour-iups`, `-rai`, `-rips`, `-uips`, `-dips`
- Function App: `frameharbour-inspect-20261120` (`crud`, `inspect`, `translate`)
- Translator: `frameharbour-translator-20261120` (F0, East Asia)

Region note: the subscription policy rejected UK South/West Europe/East US. The
allowed list included East Asia and Japan East. East Asia Cosmos was temporarily
unavailable, so Cosmos is in Japan East.

## Revalidation — 2026-12-14

```text
site GET / → 200
translate hello → Helo (cy)
RAI 200 0
IUPS seed 201
RIPS 200
UIPS 200
IUPS 201
DIPS 204
CLOUD LOGIC APPS PASS
```

## Five endpoint test (new deployment)

```text
IUPS 201
RIPS 200
UIPS 200
DIPS 204
RAI 200 (0 remaining after cleanup)
CURL CLOUD CRUD PASS
```

The test created a JPEG through IUPS, read it with RIPS, updated it with UIPS,
deleted it with DIPS, and verified RAI returned an empty array afterward.

## Blob / SAS / inspector

```text
Blob GET with read SAS: 200 image/jpeg
JPEG: 320x200, decode OK
Inspector: 200, width=320, height=200, contentType=image/jpeg
UIPS persisted width/height: 200
```

## Translator

```json
{"translatedText":"Helo","to":"cy"}
```

## Static site

```text
GET / → 200
```

Live browser test (Edge/CDP) on the deployed site:

- file input upload -> `Uploaded LIVE_UI.JPG. Refreshing gallery.`
- RIPS detail opened;
- UIPS save -> `Saved.`;
- Inspect image -> `Inspected and saved metadata.`;
- Translator -> Welsh caption;
- DIPS delete -> `Deleted.`, gallery count 0.

A real 320×200 JPEG was also rendered in the live gallery (screenshot
`evidence/live-gallery-card.png`). Verification images were then deleted; the
final video should use real photos.

## Local build

```text
PASS build artifact: dist/frameharbour-web.zip
```

## Remaining

- CI/CD has not been connected to GitHub/Azure DevOps.
- The 5-minute video has not been recorded.
- The test image should be replaced with real photos.

## Security

`js/config.js` and `infra/00-variables.ps1` are gitignored. The write SAS, Cosmos
key and Translator key live only in Function App settings. Do not put keys or SAS
values in the video.
