# Custom QnA setup and operation notes

Status: **live and verified 2026-12-22**. The fourth advanced feature is a real
Azure AI Language Custom Question Answering project, surfaced as the Gallery help
panel. QnA is integrated into the same static site and uses a server-side
Function so the Language key never reaches the browser.

## Resources

| Resource | Name | Details |
|---|---|---|
| Azure AI Search (Foundry IQ) | `frameharbour-search-20261222` | Free tier, East Asia; linked to the Language resource for QnA |
| Azure AI Language | `frameharbour-language-20261222` | TextAnalytics F0, East Asia; supports both caption insights and Custom QnA |
| QnA project | `frameharbour` | Language `en`, default answer set; 14 FAQ pairs |
| QnA deployment | `production` | Deployed 2026-12-22; lastDeployedDateTime `2026-12-22T12:17:54Z` |
| QnA FAQ source | `faq/frameharbour-faq.json` | 14 QnA records; client-facing help topics |
| Function | `functions/qna/` → `/api/qna?question=...` | Server-side runtime query + CORS; key in Function App settings |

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
4. Add the 14 QnA pairs from `faq/frameharbour-faq.json`:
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

- Dedicated **Gallery help** section (`#helpCard`) below the gallery, linked from the `Help` nav item.
- Form input `#qnaQuestion` + `Ask` button (`#qnaForm` submit), example chips
  for downloading, link expiry, batch upload and privacy.
- `#qnaAnswer` shows the returned answer plus `FAQ match · confidence N% ·
  FrameHarbour FAQ`, or the default no-match message.
- Empty question shows an inline error; missing config shows a clear error; no
  keys are present in the page.

## Verified (2026-12-22)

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

## Limits

- FAQ answers come only from `faq/frameharbour-faq.json` (14 pairs); no
  generative answers, no external web retrieval.
- `language=en` only; not multilingual. Custom QnA remains a FAQ assistant, not
  an unrestricted chatbot.
- Function `/api/qna` is anonymous like the other advanced Functions; it is not
  an authenticated admin endpoint. Keys stay server-side.
- Azure AI Search free tier + Language F0 are adequate for demo; for production
  scale review quotas/SLAs and private networking.
