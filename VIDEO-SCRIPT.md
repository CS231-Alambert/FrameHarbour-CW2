# CW2 video script — FrameHarbour

Based on the detailed CW2 briefing: only a 5-minute-or-less video is submitted;
no PPT, documentation or code. The video must show the face, the working
product, resources, URIs and briefly the code. Target **4:40**. A video under
5 minutes is not penalised; over 5 minutes loses 10–20%. The first briefing
mentioned ±10%, but the later detailed guidance is stricter; hard-stop at
**5:00**.

> Follow `VIDEO-RUNBOOK.md` for pre-record checks, tabs, secret redaction and the cut list.
>
> Prerequisites before recording: the live Azure deployment is already rebuilt
> and GitHub Actions has a successful run with the real secret. Upload real
> photos and record; if you change event values, update `js/config.js` and
> redeploy the static site first.

## 0:00–0:20 — Opening (face visible)

> "Hello, I'm Da Liu, B01089121. This is FrameHarbour, my CW2 implementation of
> the event-photography sharing design from CW1. CW2 is a five-minute
> demonstration of the deployed Azure solution, not a replay of the CW1 slides."

Screen: face + title card with **FrameHarbour · COM682 CW2**.

## 0:20–0:50 — What was built and where

> "CW1 proposed private event galleries for independent photographers: JPEG
> originals, metadata in Cosmos DB, binaries in Blob Storage, and five REST
> endpoints hosted by Logic Apps. I implemented that design in Azure."

Show the resource group/resource list:

- Storage account: `$web` static website + private `media`
- Cosmos DB: `frameharbour/assets`, partition key `/eventID`
- Logic Apps: IUPS, RAI, RIPS, UIPS, DIPS
- API connections: `frameharbour-blob-conn`, `frameharbour-cosmos-conn` (Connected)
- Function App (`frameharbour-inspect-20261120`): inspect, translate, insights, qna (advanced features only)
- Azure AI Translator; Azure AI Language + Azure AI Search (caption insights + Custom QnA)
- Application Insights for the Function App; Azure Monitor action group `frameharbour-alerts` + five Logic Apps failure alerts + Function 5xx/latency/KQL error alert (optional to show)

Mention the region change and reason:

> "The student subscription policy only allowed East Asia/Japan East, so the
> resources use those regions; East Asia Cosmos was temporarily unavailable, so
> Cosmos is in Japan East. This is a justified deployment change."

## 0:50–1:30 — Code and architecture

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
- `functions/inspect/index.js` (`jpegSize`); `functions/translate/index.js`, `insights/index.js`, `qna/index.js` handlers

Keep this to one sentence per function; full details and exact line references
are in `CODE-WALKTHROUGH.md`. Do not read line-by-line.

State the native implementation:

> "The public endpoints are Logic Apps, and each one uses the native Azure Blob
> and Azure Cosmos DB connector actions from Labs 6/8. IUPS uses Create blob
> (V2) for the original, Create blob (V2) for the browser-generated preview,
> then Create or update document (V3); RAI uses Get all documents (V3); RIPS
> uses Get a document (V2); UIPS uses Get then Replace; DIPS uses Get then
> Delete original blob, Delete preview blob, then Delete a document (V2)."

## 1:30–2:55 — Live CRUD demonstration (show the URI table)

Use the live gallery (currently **59 licensed Unsplash demo photos across 2 events**:
51 wedding + 8 conference; captions `Demo · ...`; authors of the conference batch
not resolved locally; replace with your own if available and say so).
Keep the five URIs visible.

1. **IUPS**: open `Upload photos` modal; upload a JPEG; show `POST /assets`, `201`, modal closes and the new asset detail lightbox opens.
2. **RAI + status/multi-event**: close lightbox; show `GET /assets?eventID=evt-cw2-demo`, returned array; `12 of 51`, Load more → `24 → 36 → 48 → 51`; tabs `All 51 / Published 48 / Draft 2 / Archived 1`; click Draft → 2 cards (`04-holding-hands.jpg`, `20-confetti-dance.jpg`), Archived → 1 (`42-hall-gathering.jpg`), back to All; switch the hero **Event** select to **FrameHarbour Demo Conference** → `8 photos`, tabs `8 / 7 / 1 / 0`, URL `?event=evt-cw2-conference`; switch back; search `rings` → 3 matches.
3. **RIPS**: open a card (image or title) → full-size detail lightbox with large preview/fields; show `GET /assets/{id}` with `X-Event-ID`; note `#asset=...` deep link.
4. **UIPS**: edit caption/status in the lightbox; Save; show `PUT /assets/{id}` with `X-Event-ID`, `If-Match`, `200`; close and show updated card. *(If time, one sentence: a stale `If-Match` gets `412` and the UI reloads the latest version.)*
5. **DIPS**: delete from the lightbox; show `DELETE /assets/{id}` with `X-Event-ID`, `204`; modal closes, card disappears. Mention both blob deletes skip missing files so a retry converges.
6. Show Cosmos DB (document with `eventID`/`filePath`/`fileLocator`/`thumbPath`/`thumbFilePath`; two partitions `evt-cw2-demo` and `evt-cw2-conference`) and both Blob objects (original and preview); after delete of the test asset show all three gone. Mention 59 docs / 118 blobs / statuses 55 published, 3 draft, 1 archived; event switching routes RAI eventID and RIPS/UIPS/DIPS `X-Event-ID` to the selected partition.
7. **Access contact / client view (optional, 10–15s):** Access shows `Email the photographer` + footer Contact (`mailto:2455943464@qq.com`); `Copy client link` copies `?event=evt-cw2-demo&view=client`; preview shows read-only metadata/Photo help with no upload/edit/delete controls. Say it is a UI presentation mode, not server-side authorisation.

## 2:55–3:50 — Advanced features

**JPEG inspector** (Function):

> "After upload, I use Inspect image. The Function reads the JPEG header and
> returns size, content-type, width and height. The UI saves those values
> through UIPS."

Show the inspect response: `width: 320`, `height: 200`, `image/jpeg`.

**Translator** (Azure AI Translator, called by the Function):

> "The caption can be translated server-side; the key never reaches the browser."

Show translation (e.g. Welsh) and saving it through UIPS. Keep it to one short example.

**Azure AI Language caption insights** (third advanced feature):

> "The Azure AI Language Function extracts key phrases and sentiment from the
> caption. The chips are interactive: clicking one filters the gallery."

Click `Analyze caption` (use `51-aisle-lights.jpg`: caption `Demo · golden aisle lights glowing at dusk`); show sentiment + chips such as `golden aisle lights`, `Demo`, `dusk`; click `golden aisle lights` and show the filtered result. Then clear search / return to All. (Sentiment for this caption is neutral; do not claim it is positive.)

**Custom QnA — Photo help inside the asset lightbox** (fourth advanced feature, Lab 11; tied to the selected photo and core tasks):

> "Photo help uses a 20-pair Custom QnA project on Azure AI Language and Azure
> AI Search. Six answers are filled from the selected photo's actual metadata
> and linked to the matching task: download the original, edit the caption,
> translate it, re-run Inspect, or review delete — delete help never deletes
> automatically."

With `51-aisle-lights.jpg` open, click `Download this photo` → show the filled
answer (`Download 51-aisle-lights.jpg … 2400×3600 px, 2.4 MB`) and action
`Download original` (click; toast `Download started…`). Then click `Edit caption`
→ action focuses the caption field. Optionally click `Delete impact` → `Review
delete` only highlights the Delete button (do not click Delete). Close the
lightbox; optionally show Gallery help `Deleting a photo` → answer + `Browse
gallery`; ask something off-topic (e.g. "What is the weather today?") to show
the default no-match answer.

## 3:50–4:15 — CI/CD, auto-deploy and health

Show the GitHub repository + the latest green GitHub Actions run (build + deploy + static smoke + per-event read-only health + **14-check browser E2E**, e.g. `51936874857`; check the actual latest) + published `frameharbour-web` artifact. Show the E2E step green and `E2E PASS — 14 checks`. Optionally show Azure Monitor action group/alerts. Explain:

> "The GitHub Actions workflow validates the static front end, materialises the
> runtime config from the FRAMEHARBOUR_CONFIG secret, runs the tests, archives
> the site, then on main auto-deploys the artifact to Azure `$web`, smoke-checks
> the live HTML, runs read-only health for both event partitions, then runs a
> real headless-Chrome browser E2E: admin/status/search, multi-event switching,
> contextual Photo help, client view, copy client link, and a temporary upload →
> auto-inspect → edit → delete round trip with cleanup. OIDC app registration
> was blocked by the student tenant, so deployment uses a scoped, expiring
> `$web` SAS secret — not an account key. `js/config.js` is never committed."

Do not say the workflow is unrun: it has a successful run using the real secret.

## 4:15–4:40 — Changes from CW1 and limitations

- Regions changed because of the student subscription policy (East Asia / Japan East).
- Native Logic Apps connector actions own the public REST path; no Function CRUD adapter remains.
- Private media uses a static read-only SAS valid to 21 Jan 2027; no identity service is in the CW1 Labs 1–6 scope, so access is a time-limited capability, not authentication.
- DIPS Blob-first order is preserved; both blob deletes skip missing objects, so a retry after partial failure can still remove the document.
- Wave 1 hardening: IUPS validates required/safe fields before writing and compensates on later failure; UIPS uses a field allowlist and ETag/If-Match (stale → 412); RAI/RIPS return 400/404/502 with a JSON error contract; still not one transaction across Blob + Cosmos.
- **Multi-event + statuses**: event is no longer a single static partition; two real events share the same five native workflows and client; `/eventID` partitioning is exercised; seeded statuses 55/3/1 make the filters demonstrable. Still config-driven, not an events table/ownership model.
- **Client view is presentation only**; API trigger URLs remain capability credentials. **E2E is live against production**, uses an `E2E-` temp namespace and cleans up in `finally`; no staging environment yet.
- Preview: CW1 described photographer-exported previews; this implementation
  generates a max-720 px JPEG preview in the browser and uploads it as `Thumb`
  to `media/thumbs/`. No server-side transcoding is performed. The gallery uses
  the real preview URL, not the original.
- If retaining the current gallery: state that the 51 photos are **licensed
  Unsplash demo photographs**, not client work (captions say `Demo · ...`);
  current set has 59 originals + 59 previews: 48.6 MB originals, 3.6 MB previews;
  statuses 55 published / 3 draft / 1 archived across 2 event partitions.

## 4:40–4:55 — Close (face visible)

> "A focused reflection: Blob, Cosmos and Logic Apps scale separately, but they
> are not one transaction. I reduced that gap: IUPS compensates by deleting
> already-written blobs if the next step fails; UIPS accepts only editable
> fields and uses ETag/If-Match so a stale edit gets 412; DIPS skips missing
> blobs so a partial delete can be retried. A crash window and the lack of a
> reconciliation job remain, and a static SAS gives time-boxed access, not
> identity. Production would add identity and short-lived per-asset URLs.
>
> I acknowledge that I used generative AI assistants during development for
> brainstorming, code review, debugging and documentation drafting. I reviewed
> and tested the deployed solution and take responsibility for the submitted
> work; any AI-assisted material is acknowledged in line with Ulster's guidance.
>
> All five operations and all four advanced features were demonstrated on the
> live Azure resources. Thank you."

## Recording checklist

- [ ] Face visible at start and end.
- [ ] 4:30–4:55 total; hard stop before **5:00** (no ±10% assumption).
- [ ] Real licensed photos (currently 59 Unsplash demo photos across 2 events, `Demo ·` captions — disclose if retained); no mock/fixture/test image in the gallery.
- [ ] Five Logic Apps URIs readable; API connections and native workflow run history shown; current counts 59 docs / 59 originals / 59 previews in 2 partitions; statuses 55/3/1.
- [ ] Blob object + Cosmos document for the same asset.
- [ ] Four advanced features shown (auto/manual inspector, translator, Azure AI Language insights, Custom QnA), clearly labelled.
- [ ] CI/CD shown only with a real current green run; auto-deploy + static smoke + per-event health + **browser E2E** visible (optional Azure Monitor alerts).
- [ ] No keys, SAS, trigger signatures, or passwords on screen.
- [ ] No CW1 slide replay; focused reflection and AI acknowledgment included.
- [ ] Detail lightbox open/close (X/Escape/backdrop) and upload modal shown cleanly.
- [ ] One Wave 1 hardening point explained: IUPS validation/compensation, UIPS allowlist/ETag 412 (connector If-Match verified), or DIPS skip-missing retry.
- [ ] Optional: RAI pagination one-liner (limit/continuation: 5 pages = 51 unique + 1 page = 8; UI fetches all per event for search) or Azure Monitor alert mention — only if time stays under 5:00.
- [ ] Follow `VIDEO-RUNBOOK.md` for exact pre-record checks and the cut list.
