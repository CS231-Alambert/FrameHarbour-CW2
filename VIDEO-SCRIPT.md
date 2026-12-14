# CW2 video script — FrameHarbour

Based on the detailed CW2 briefing: only a 5-minute-or-less video is submitted;
no PPT, documentation or code. The video must show the face, the working
product, resources, URIs and briefly the code. Target **4:40**. A video under
5 minutes is not penalised; over 5 minutes loses 10–20%.

> Prerequisites before recording: redeploy Azure from `infra/`, rebuild
> `js/config.js` from the new trigger URLs, upload real photos, and connect the
> GitHub Actions pipeline (`.github/workflows/build.yml`). If the pipeline is not
> connected, say so; do not claim it ran.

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
- Function App: data adapter, JPEG inspector, translator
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
- `functions/crud/index.js` → `cosmosAuth`, `putBlob`, `deleteAsset` (Blob-first)
- `functions/inspect/index.js:41` `jpegSize`; `functions/translate/index.js:22` handler

Keep this to one sentence per function; full details and exact line references
are in `CODE-WALKTHROUGH.md`. Do not read line-by-line.

State the CW1 deviation:

> "A deliberate difference from CW1: the public endpoints are Logic Apps, but
> their HTTP actions call a Function storage adapter. This avoids putting the
> Cosmos master key inside a workflow definition and avoids connector
> dependencies; Blob and Cosmos are still the real persistence layer. I explain
> this as the required rationale for the design change."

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

Show the GitHub repository + GitHub Actions run (or `azure-pipelines.yml` as the
optional alternative) + published `frameharbour-web` artifact. Explain:

> "The GitHub Actions workflow validates the static front end, materialises the
> runtime config from the FRAMEHARBOUR_CONFIG secret, archives the site and
> uploads the artifact. `js/config.js` is not committed because it contains
> trigger signatures and a read SAS."

If the pipeline is not connected, show `azure-pipelines.yml` and say clearly:

> "The GitHub Actions workflow and local build are ready; the workflow was not
> run before this recording."

Do not claim a successful run if it did not happen.

## 4:10–4:40 — Changes from CW1 and limitations

- Regions changed because of the student subscription policy.
- Logic Apps delegate storage to a Function adapter (rationale above).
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
