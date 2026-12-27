# Custom QnA setup and operation notes

Status: **live and verified 2026-12-25 (contextual Photo help added)**. The fourth
advanced feature is a real Azure AI Language Custom Question Answering project,
surfaced as Gallery help and as **Photo help inside the asset lightbox**. QnA is
integrated into the same static site and uses a server-side Function so the
Language key never reaches the browser. The six contextual FAQ pairs are filled
from the selected photo's metadata and can trigger the matching core task.

## Resources

| Resource | Name | Details |
|---|---|---|
| Azure AI Search (Foundry IQ) | `frameharbour-search-20261222` | Free tier, East Asia; linked to the Language resource for QnA |
| Azure AI Language | `frameharbour-language-20261222` | TextAnalytics F0, East Asia; supports both caption insights and Custom QnA |
| QnA project | `frameharbour` | Language `en`, default answer set; **20 FAQ pairs** (14 platform FAQ + 6 contextual Photo help) |
| QnA deployment | `production` | Deployed 2026-12-22, extended/republished 2026-12-25 with IDs 15–20 |
| QnA FAQ source | `faq/frameharbour-faq.json` | 20 QnA records; 14 platform help + 6 contextual Photo help with `{{placeholders}}` |
| Function | `functions/qna/` → `/api/qna?question=...&context=<url-encoded JSON>` | Server-side runtime query + CORS; re-verifies selected asset via RIPS (`id`+`eventID`; canonical metadata; forged browser context ignored); fills placeholders; `QNA_KEY` + `RIPS_GET_URL` are Key Vault refs via MI |

The same Language resource also serves the third advanced feature
(`functions/insights`, key phrases + sentiment). Linking Search through
`qnaAzureSearchEndpointId` / `qnaAzureSearchEndpointKey` enabled QnA on the
existing F0 resource (Azure allows only one free TextAnalytics account per
subscription; no new paid resource was created).

## Creation sequence (already executed)

1. Create Search:
   ```powershell
   az search service create --name frameharbour-search-20261222 `
     --resource-group frameharbour-cw2-rg --sku free --location eastasia `
     --partition-count 1 --replica-count 1
   ```
2. Link Search to the existing Language resource. Run from PowerShell so the
   `/subscriptions/...` resource ID is not mangled by a Bash path conversion:
   ```powershell
   $sid = az search service show --name frameharbour-search-20261222 `
     --resource-group frameharbour-cw2-rg --query id -o tsv
   $skey = az search admin-key show --service-name frameharbour-search-20261222 `
     --resource-group frameharbour-cw2-rg --query primaryKey -o tsv
   az cognitiveservices account update --name frameharbour-language-20261222 `
     --resource-group frameharbour-cw2-rg `
     --api-properties "qnaAzureSearchEndpointId=$sid" `
                       "qnaAzureSearchEndpointKey=$skey"
   ```
3. Create the project (authoring API `2021-10-01`):
   ```http
   PATCH {LANGUAGE_ENDPOINT}/language/query-knowledgebases/projects/frameharbour?api-version=2021-10-01
   Ocp-Apim-Subscription-Key: {LANGUAGE_KEY}
   Content-Type: application/json

   {"description":"FrameHarbour client FAQ","language":"en","settings":{"defaultAnswer":"I could not find an answer in the FrameHarbour FAQ. Please contact the photographer."}}
   ```
4. Add the 20 QnA pairs from `faq/frameharbour-faq.json` (IDs 15–20 were added
   2026-12-25 via another `op:add` PATCH, then redeployed):
   ```http
   PATCH {LANGUAGE_ENDPOINT}/language/query-knowledgebases/projects/frameharbour/qnas?api-version=2021-10-01
   ```
   Body: array of `{"op":"add","value":{id, source, answer, questions[]}}`.
   202 + `Operation-Location`; poll the job until `status: succeeded` (took ~3 polls).
5. Deploy:
   ```http
   PUT {LANGUAGE_ENDPOINT}/language/query-knowledgebases/projects/frameharbour/deployments/production?api-version=2021-10-01
   ```
   202 + `Operation-Location`; poll until succeeded (~5 polls). Project then shows
   `lastDeployedDateTime` and the deployment list contains `production`.
6. Query runtime (server-side only):
   ```http
   POST {LANGUAGE_ENDPOINT}/language/:query-knowledgebases?projectName=frameharbour&api-version=2021-10-01&deploymentName=production
   Ocp-Apim-Subscription-Key: {LANGUAGE_KEY}
   Content-Type: application/json

   {"question":"How do I download my photos?","top":3,"confidenceScoreThreshold":0.2}
   ```
   Response `answers[0]` has `answer`, `confidenceScore`, `id`, `source`,
   `questions`; a no-match is `id:-1`, score `0`, default answer.

## Function settings

Set on `frameharbour-inspect-20261120`:

```text
QNA_ENDPOINT    = https://frameharbour-language-20261222-6a2ad.cognitiveservices.azure.com/
QNA_KEY         = <Language key; stored only in Function App settings>
QNA_PROJECT     = frameharbour
QNA_DEPLOYMENT  = production
CORS_ORIGIN     = https://frameharbour20261120.z7.web.core.windows.net
```

Deploy `functions/qna` with the other Functions via zip deploy (the current zip
contains `inspect`, `translate`, `insights`, `qna`).

## Browser integration

### Gallery help (platform tasks)

- Dedicated **Gallery help** section (`#helpCard`) below the gallery, linked from the `Help` nav item.
- Form input `#qnaQuestion` + `Ask` button (`#qnaForm` submit); example chips now
  target core tasks: Downloading photos, Editing a caption, Translating a caption,
  Deleting a photo, Batch upload, Privacy.
- `#qnaAnswer` shows the returned answer plus `FAQ match · confidence N% ·
  FrameHarbour FAQ`, or the default no-match message; matched answers also show
  one action button mapped to the task (`Browse gallery`, `Open upload`,
  `Open Access & privacy`). Delete/browse actions never mutate data automatically.

### Photo help inside the asset lightbox (contextual, core-task linked)

- `#assetFaqForm` / `#assetFaqQuestion` / `#assetFaqBtn` / `#assetFaqAnswer` in
  `#detailModal`; context chip `#assetFaqContext` shows
  `51-aisle-lights.jpg · 2400×3600 px · 2.4 MB · published`.
- Chips: `How do I download?`, `Edit caption`, `Translate caption`,
  `Inspect details`, `Delete impact`; free-text input also accepted.
- The browser sends `context` JSON (selected asset id + eventID, current editor
  fileName/caption/status, stored width/height/sizeBytes/contentType) with the
  question. The Function fills `{{fileName}}`, `{{caption}}`, `{{dimensions}}`,
  `{{size}}`, `{{status}}`, `{{contentType}}`. **Since 2026-12-26, with
  `RIPS_GET_URL` configured, the Function re-reads the selected asset via RIPS
  and uses canonical stored metadata (`verified:true`), ignoring forged browser
  fields; if RIPS is unavailable it falls back to the sanitised snapshot
  (`verified:false`).** It is still not an authorisation source; user-edited
  unsaved caption/status are replaced by canonical values when verified.
- Answers are task-linked with action buttons:
  | Matched FAQ | Action button | Behaviour |
  |---|---|---|
  | 15/20/1/11 | `Download original` | calls the same `downloadAsset` as card Save; toast `Download started for <file>` |
  | 16/3 | `Edit caption` | focuses and selects `#editCaption` |
  | 17/4 | `Translate caption` | calls the existing server-side Translator path; user reviews/Save |
  | 18/9 | `Inspect image now` | calls the existing JPEG inspector + UIPS save |
  | 19/6 | `Review delete` | highlights/focuses `#deleteAssetBtn`; **never deletes automatically**; toast says so |
  | 5 | `Analyze caption now` | calls the existing Azure AI Language insights path |
- Empty question shows inline error; missing config shows clear error; no keys in page.

## Verified (2026-12-25)

- QnA runtime for new contextual questions (project deployment `production`):
  `How do I download this photo?` → score 1.0 id 15; `How do I edit this photo's
  caption?` → 1.0 id 16; `How do I translate this photo's caption?` → 1.0 id 17;
  `What does Inspect image say about this photo?` → 1.0 id 18; `What happens if I
  delete this photo?` → 1.0 id 19; preview vs original → 1.0 id 20.
- Function live with context for `51-aisle-lights.jpg` (2400×3600, 2,450,000 B,
  published): filled answers include `Download 51-aisle-lights.jpg … (2400×3600 px,
  2.3 MB)`, current caption/status, stored metadata, and the no-auto-delete
  wording; response `contextual: true`, `id` 15/17/19. Without context it falls
  back to `Download the selected photo …`.
- Browser (Edge/CDP): opened `51-aisle-lights.jpg`; Photo help chip → status
  `Answered using this photo.`, meta `Photo help · confidence 100% · FrameHarbour
  Photo Help · uses 51-aisle-lights.jpg`; actions verified:
  - `Edit caption` → focus `editCaption`;
  - `Inspect image now` → `Inspected and saved metadata.`, meta/context unchanged;
  - `Review delete` → focus `deleteAssetBtn` + attention outline + toast `Review
    the Delete button — nothing was deleted`; asset still 51;
  - `Download original` → toast `Download started for 51-aisle-lights.jpg`.
  - Main Gallery help `Deleting a photo` → `Answered from the FAQ.` + action
    `Browse gallery`.
- `tests/qna.test.mjs`: placeholder fill test added (`51-aisle-lights.jpg`, 2400×3600,
  2.3 MB, published; raw `{{...}}` not leaked); included in local/CI tests.

## Earlier verification (2026-12-22)

- Direct runtime: "How do I download my photos?" → score `1.0`, id 1,
  "Open an asset and click Save…"; "When does my gallery access expire?" →
  score 1.0 id 2; "What does Inspect image do?" → id 9; "Who can see my
  gallery?" → id 12; "What is the weather today?" → default answer, id -1, 0.
- Live UI: example chip → `Answered from the FAQ.`, answer text + `FAQ match ·
  confidence 100% · FrameHarbour FAQ`; unknown question → `No strong match;
  contact the photographer for help.` + default answer.
- `tests/qna.test.mjs`: no-config guard + mocked runtime parsing, project/
  deployment URL, confidence flags, default answer and CORS; included in
  `npm test`, `npm run test:local` and GitHub Actions.
- Note: QnA confidence is the service's semantic match score; example chips are
  direct FAQ matches and show 100% — it is not a calibrated probability.

Screenshot: `../demo-assets/photo-help-preview.png` (contextual Photo help inside the lightbox; answer filled from `51-aisle-lights.jpg` + `Download original` action).

## Client view / multi-event note (2026-12-26)

- QnA is platform-level (same 20 pairs for both events), but Photo help context
  uses the currently selected asset from either `evt-cw2-demo` or
  `evt-cw2-conference`; switching event clears the detail/FAQ state.
- In client view (`?event=<id>&view=client`) only `How do I download?` and
  `Preview vs original` chips are shown; the answer may only offer `Download
  original` / `Open Access & privacy` (or no action for edit/translate/inspect/
  delete/analyze questions). Mutating questions show the italic note
  `Read-only client view: this action is available to the photographer.`
- Copy client link is event-aware: `…/?event=evt-cw2-demo&view=client`.
- E2E asserts both contextual Photo help (admin) and client read-only QnA.

## Function secrets (2026-12-26)

- `QNA_KEY`, `LANGUAGE_KEY`, `TRANSLATOR_KEY` are Function App settings that
  reference Key Vault `frameharbour-kv-20261226` (`@Microsoft.KeyVault(SecretUri=…)`);
  the Function App uses its system-assigned Managed Identity with Key Vault
  `get/list` access policy. The raw keys are no longer plain app settings.
- QnA endpoint/project/deployment names remain non-secret app settings.
- Verified after change: translate/insights/qna HTTP 200; QnA contextual answer
  still includes `51-aisle-lights.jpg` dimensions/size; no client-side key.

## Contact dialog fallback (2026-12-26)

- User reported clicking **Email the photographer** after no-match gave no reaction. Cause: `mailto:` depends on a configured OS mail app; no default → silent no-op.
- No-match `.qna-contact` still has real `mailto:` href, but JS opens `#contactModal` (email in selectable readonly input, `Copy email address`, `Open email app` real mailto with `subject=FrameHarbour photo help request` and body with typed question + photo, `Close`).
- Access `Email the photographer` and footer `Contact` use the same dialog (`FrameHarbour access request`); dialog closes back to the lightbox; Esc closes contact first.
- Copy feedback: Clipboard API → fallback → selects email input with `press Ctrl+C` message + toast; copy failure in headless test is now explicit/selectable rather than silent.
- E2E: contact dialog opens from no-match and Access; value matches; prefilled subjects; copy feedback; closes; PASS within 24 checks. Screenshot `../demo-assets/contact-dialog-v2.png`.

## First-class Review delete + post-review polish (2026-12-26)

- Review delete is now a single-entry dialog: detail actions have only `Delete`; clicking it **or** QnA `Review delete` opens `Review delete` dialog (file/meta, impact list, cannot be undone, Cancel / Delete permanently). Cancel keeps the photo; only Delete permanently calls DIPS. Client view hides Delete and QnA mutating actions. E2E tests dialog + Cancel + QnA path + temp delete; axe 0.
- Modal background is inert while open; focus trap for top modal; axe scan for detail modal; insights now shows `neutral · 93% confidence`; mobile nav visible at ≤860px.
- E2E **24 checks**; see `SYSTEM-REVIEW.md` for findings. (Earlier duplicate `Review delete` button beside Delete removed after user feedback.)

## Server-side context verification (2026-12-26)

- Client sends `id` + `eventID` alongside fileName/caption/status/width/height/size/contentType.
- If `RIPS_GET_URL` (Key Vault secret `rips-url`, Function setting Key Vault reference) is configured, the Function calls RIPS `GET /assets/{id}` with `X-Event-ID` and, only if the returned document matches both id and eventID, replaces the browser snapshot with **canonical stored** fileName/caption/status/width/height/sizeBytes/contentType.
- Response now includes `verified: true` and `verifiedAgainst: "RIPS"`; asset UI meta shows `asset verified via RIPS`. A forged browser context with wrong name/status/size/type is ignored (E2E + unit test cover this).
- If RIPS is not configured/unreachable/returns mismatch, Function falls back to the sanitised browser snapshot with `verified:false`; answer still works; no raw placeholder leakage. The selected-asset key is `id`+`eventID`; user-edited unsaved form values are not used when verified.
- Function App settings: `TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`, `RIPS_GET_URL` are Key Vault references; Key Vault secrets: `translator-key`, `language-key`, `qna-key`, `rips-url`.
- Tests: unit verified-context path + E2E forged-context check + E2E meta `asset verified via RIPS`. Still curated 20-pair FAQ; no generative answers; Function anonymous; RIPS URL is a trigger capability stored server-side (not in browser).

## Ask UX (2026-12-26)

- Related questions from the matched FAQ's alternative `questions` render under the answer; click = fill input + ask.
- No-match: amber status, default answer, up to 3 visible suggested questions, and `Email the photographer` mailto; no task action; old answer cleared on error.
- `Asking…` disabled button, duplicate-submit guard, `aria-live` answer regions, `aria-busy`, input focus on empty submit; suggestions label; placeholders.
- Gallery help says 20 pairs; Photo help explains RIPS-verified metadata.
- E2E 24 checks includes Ask no-match (suggestions + contact), Review delete safety, UI-language hygiene; local `ui-language.test.mjs` scans runtime UI/Function copy/FAQ/logs for CJK.
- Languages now **Welsh (cy), Irish (ga), French (fr), Spanish (es)**; FAQ pairs 4/17 updated to match, QnA authoring patched and production redeployed; project remains **20 pairs, IDs 1–20** (duplicate IDs 21/22 created during a failed authoring attempt were deleted; verified count 20).
- E2E Translator now runs Irish; live values: `Taispeántas · Soilse an aisle órga ag lonrú ag luí na gréine`.

## Limits

- FAQ answers come only from `faq/frameharbour-faq.json` (20 pairs: 14 platform +
  6 contextual); no generative answers, no external web retrieval. Context values
  are supplied by the browser snapshot and rendered as plain text; they are not
  re-fetched from Cosmos by the Function and are not an authorisation check.
- `language=en` only; not multilingual. Custom QnA remains a FAQ assistant, not
  an unrestricted chatbot. Contextual answers describe the selected photo but
  do not autonomously change data; Delete help only highlights the button.
- Function `/api/qna` is anonymous like the other advanced Functions; it is not
  an authenticated admin endpoint. Keys stay server-side.
- Azure AI Search free tier + Language F0 are adequate for demo; for production
  scale review quotas/SLAs and private networking.


## FAQ 14 prototype update (2026-12-28)

Pair 14 answer/questions updated (prototype gallery, 59 licensed Unsplash
photographs, natural captions, fictional event names, no client data) via QnA
authoring `op:replace` + production redeploy; runtime verified new answer at
confidence 1.0; project remains 20 pairs. FAQ source updated.
