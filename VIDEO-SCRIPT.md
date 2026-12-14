# CW2 video script — FrameHarbour

Based on the detailed CW2 briefing: only a 5-minute-or-less video is submitted;
no PPT, documentation or code. The video must show the face, the working
product, resources, URIs and briefly the code. Target **4:40**. A video under
5 minutes is not penalised; over 5 minutes loses 10–20%.

> Prerequisites before recording: the live Azure deployment is already rebuilt
> and GitHub Actions has a successful run with the real secret. Upload real
> photos and record; if you change event values, update `js/config.js` and
> redeploy the static site first.

## 0:00–0:20 — Opening (face visible)

> "Hello, I'm Da Liu, B01089121. This is FrameHarbour, my CW2 implementation of
> the event-photography sharing design from CW1. CW2 is a five-minute
> demonstration of the deployed Azure solution, not a replay of the CW1 slides."

Screen: face + title card with **FrameHarbour · COM682 CW2**.

## 0:20–0:45 — What was built and where

> "CW1 proposed private event galleries for independent photographers: JPEG
> originals, metadata in Cosmos DB, binaries in Blob Storage, and five REST
> endpoints hosted by Logic Apps. I implemented that design in Azure."

Show the resource group/resource list:

- Storage account: `$web` static website + private `media`
- Cosmos DB: `frameharbour/assets`, partition key `/eventID`
- Logic Apps: IUPS, RAI, RIPS, UIPS, DIPS
- Function App: JPEG inspector and translator (advanced features only)
- Azure AI Translator

Mention the region change and reason:

> "The student subscription policy only allowed East Asia/Japan East, so the
> resources use those regions; East Asia Cosmos was temporarily unavailable, so
> Cosmos is in Japan East. This is a justified deployment change."

## 0:45–1:20 — Code and architecture

> "The front end is adapted from the official Lab 9 Bootstrap/jQuery sample,
> then reworked for FrameHarbour. `js/app.js` keeps the five endpoint URLs
> separate because each Consumption Logic App has its own trigger URL. It sends
> `X-Event-ID` for RIPS, UIPS and DIPS because `{id}` alone cannot identify a
> Cosmos partition. Deletion follows the CW1 order: delete the Blob first, then
> the Cosmos document."

Show `js/app.js` functions:

- `apiRequest` (`js/app.js:252`) → five endpoint URLs, `X-Event-ID`, response wrapper
- `unwrap` / `normalizeAsset` (`:105`, `:157`) → Logic Apps body/base64 normalisation
- `mediaUrl` (`:206`) → read-only Blob SAS
- `uploadAsset` (`:542`) → multipart IUPS
- `loadAssets` / `selectAsset` / `saveAsset` / `removeAsset` → RAI/RIPS/UIPS/DIPS
- `infra/workflows-native/*.json` → native Blob/Cosmos connector actions
- `functions/inspect/index.js:41` `jpegSize`; `functions/translate/index.js:22` handler

Keep this to one sentence per function; full details and exact line references
are in `CODE-WALKTHROUGH.md`. Do not read line-by-line.

State the native implementation:

> "The public endpoints are Logic Apps, and each one uses the native Azure Blob
> and Azure Cosmos DB connector actions from Labs 6/8. IUPS uses Create blob
> (V2) then Create or update document (V3); RAI uses Get all documents (V3);
> RIPS uses Get a document (V2); UIPS uses Get then Replace; DIPS uses Get then
> Delete blob (V2) then Delete a document (V2)."

## 1:20–2:55 — Live CRUD demonstration (show the URI table)

Use real photos (no seed data). Keep the five URIs visible.

1. **IUPS**: upload a JPEG; show `POST /assets`, `201`, new card appears.
2. **RAI**: refresh/show `GET /assets?eventID=...`, returned array, card count.
3. **RIPS**: open the card; show `GET /assets/{id}` with `X-Event-ID`.
4. **UIPS**: edit the caption; show `PUT /assets/{id}` with `X-Event-ID`, `200`, updated card.
5. **DIPS**: delete; show `DELETE /assets/{id}` with `X-Event-ID`, `204`; card disappears.
6. Show the same asset in Cosmos DB and its Blob object; after delete show both gone.

## 2:55–3:35 — Advanced features

**JPEG inspector** (Function):

> "After upload, the inspector reads the JPEG header and returns size,
> content-type, width and height. The UI saves those values through UIPS."

Show the inspect response: `width: 320`, `height: 200`, `image/jpeg`.

**Translator** (Azure AI Translator, called by the Function):

> "The caption can be translated server-side; the key never reaches the browser."

Show translation (e.g. Welsh) and saving it through UIPS.

## 3:35–4:10 — CI/CD

Show the GitHub repository + GitHub Actions run `49291840896` (successful, real secret) + published `frameharbour-web` artifact. Explain:

> "The GitHub Actions workflow validates the static front end, materialises the
> runtime config from the FRAMEHARBOUR_CONFIG secret, archives the site and
> uploads the artifact. `js/config.js` is not committed because it contains
> trigger signatures and a read SAS."

Do not say the workflow is unrun: it has a successful run using the real secret.

## 4:10–4:40 — Changes from CW1 and limitations

- Regions changed because of the student subscription policy.
- Native Logic Apps connector actions own the public REST path; no Function CRUD adapter remains.
- Private media uses a read-only 30-day SAS; no identity service is in the CW1
  Labs 1–6 scope, so access is a time-limited capability, not authentication.
- DIPS Blob-first order is preserved; a failed document delete remains retryable.

## 4:40–4:55 — Close (face visible)

> "All five operations were tested against the deployed Azure resources, and
> the two advanced features are deployed. FrameHarbour is a working CW2
> implementation of the CW1 design, with the deployment changes explained.
> Thank you."

## Recording checklist

- [ ] Face visible at start and end.
- [ ] 4:30–5:30 total; stop before 5:30.
- [ ] Real photos; no mock, no seed gallery.
- [ ] Five Logic Apps URIs readable.
- [ ] Blob object + Cosmos document for the same asset.
- [ ] Two advanced features shown.
- [ ] CI/CD shown only if actually connected/run.
- [ ] No keys, SAS, trigger signatures, or passwords on screen.
- [ ] No CW1 slide replay.
