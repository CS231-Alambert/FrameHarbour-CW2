# AI caption insights — how it works

Status: **2026-12-26**. Feature 3 of the four advanced features: Azure AI
Language text analytics on the current photo caption, exposed through the
`insights` Function and integrated into the detail lightbox and QnA actions.

## 1. One-sentence version

The browser sends the **current caption text** (not the image) to the
`frameharbour-inspect-20261120` Function; the Function calls **Azure AI
Language** twice in parallel — `KeyPhraseExtraction` and `SentimentAnalysis` —
using a Key Vault-backed key and returns key phrases + a sentiment label +
confidence scores; the UI shows a sentiment pill and up to 10 clickable phrase
chips, and clicking a chip searches the gallery. Nothing is persisted.

## 2. Flow

```
Browser — detail modal (js/app.js)
  #insightsBtn  →  analyzeCaption()
    text = current #editCaption value (trimmed; unsaved edits count)
    GET  <insightsUrl>?text=<urlencoded caption>&language=en
    status: "Analyzing caption with Azure AI Language…"

Function App — frameharbour-inspect-20261120 /api/insights
  functions/insights/index.js
    validates: text non-empty, ≤500 chars, language /^[a-z]{2}$/
    LANGUAGE_ENDPOINT = https://frameharbour-language-20261222-6a2ad.cognitiveservices.azure.com/
    LANGUAGE_KEY      = @Microsoft.KeyVault(SecretUri=.../secrets/language-key/)
                        (Function system-assigned MI → Key Vault access policy get/list)
    Promise.all([
      POST /language/:analyze-text?api-version=2023-04-01
        kind: "KeyPhraseExtraction", analysisInput.documents[0] = {id:"caption", text, language}
      POST /language/:analyze-text?api-version=2023-04-01
        kind: "SentimentAnalysis",   analysisInput.documents[0] = {id:"caption", text, language}
    ])
    parse results.documents[0]
    return 200 { text, language, keyPhrases[], sentiment, confidenceScores{} }
    error → 400 { error } (English message; logged via context.log.error)

Browser — renderInsights(payload)
    sentiment pill (positive | neutral | negative) — reuses Azure label
    keyPhrase chips (max 10) — title "Search gallery for this phrase"
    chip click → #search.val(phrase) → click All tab → scroll gallery → toast
                  (same client-side search as manual typing; no server write)
```

Resource facts (live, 2026-12-26):
- `frameharbour-language-20261222` — kind `TextAnalytics`, SKU **F0**, East Asia,
  endpoint `https://frameharbour-language-20261222-6a2ad.cognitiveservices.azure.com/`.
- **Endpoint naming:** the Function App is `frameharbour-inspect-20261120`; the
  Language resource is `frameharbour-language-20261222` (the dates differ).
  There is **no** `frameharbour-language-20261120` hostname — using it gives
  `ERR_NAME_NOT_RESOLVED`. Use the full `...20261222-6a2ad.cognitiveservices.azure.com`
  host (the `-6a2ad` suffix is Azure's generated custom subdomain).
- This is a **REST API base, not a website**: opening the root URL in a browser
  shows a **blank page** — observed `GET /` returns `HTTP 200` with a 0-byte
  `application/json` body. That is expected, not a failed deployment. The data
  path `/language/:analyze-text?api-version=2023-04-01` requires `POST` +
  `Ocp-Apim-Subscription-Key` (without a key it correctly returns `HTTP 401`).
  It is called server-side by the `insights` Function with the Key Vault key;
  the user-facing path is the live site → `Analyze caption`.
- Function App settings: `LANGUAGE_ENDPOINT`, `LANGUAGE_KEY` (Key Vault ref);
  `CORS_ORIGIN` = static site origin. Raw Language key is not in app settings
  or the browser; `language-key` lives in `frameharbour-kv-20261226`.
- API version `2023-04-01`, endpoint `/language/:analyze-text`.

## 3. Actual live example

Input caption (existing asset `51-aisle-lights.jpg`):
`Demo · golden aisle lights glowing at dusk`

Live response (2026-12-26, HTTP 200):

```json
{
  "text": "Demo · golden aisle lights glowing at dusk",
  "language": "en",
  "keyPhrases": ["golden aisle lights", "Demo", "dusk"],
  "sentiment": "neutral",
  "confidenceScores": { "positive": 0.05, "neutral": 0.93, "negative": 0.01 }
}
```

UI: `Sentiment: neutral` pill + chips `golden aisle lights`, `Demo`, `dusk`.
Clicking `golden aisle lights` fills search → All tab → gallery filters; the
search path is the normal `renderGallery()` client-side filter. E2E asserts the
three chips and that analysis succeeds.

## 4. Integration points

- **Detail lightbox → AI caption insights → Analyze caption** — primary path;
  uses the editor's current caption, so it works on unsaved edits too.
- **QnA Photo help action `Analyze caption now`** (matched FAQ id 5) calls the
  same `analyzeCaption()` function; the QnA
  answer for “What do the AI caption insights do?” explains it.
- **Search** — chips reuse the same search input + tab/filter as manual search,
  so AI output helps browsing rather than living in a separate silo.
- **Translator**: both read the same caption field; Translator writes a new
  caption into the editor (Save required), insights never writes the caption.
- **No persistence**: no UIPS/UPS call, no Cosmos/Blob change; result is DOM
  state only; closing the modal or re-analyzing replaces it. Reanalysis is
  explicit (`Analyze caption`).

## 5. Error handling & limits

| Case | Behaviour |
|---|---|
| Empty caption | Status `Add a caption before analyzing.`, no request |
| Caption > 500 chars | Function 400 `Caption is too long for analysis`; UI `Analysis failed: …` |
| Missing `LANGUAGE_ENDPOINT`/`LANGUAGE_KEY` | 400 `Azure AI Language is not configured` |
| Azure AI Language error/timeout | Function 400 with `Language <kind> HTTP …`; UI error status; button re-enabled |
| Invalid language (direct API) | 400 `Invalid language` |
| No key phrases returned | UI throws `Language service returned no key phrases`; error status |
| Language | UI hard-codes `language=en`; captions should be English; other languages need changing/validating |
| Persistence | none; insights are suggestions, not saved caption metadata |
| Model | pre-trained Azure AI Language text analytics; not generative, not image recognition/captioning, not trained on FrameHarbour |
| Scores | `confidenceScores` returned by Azure; UI shows the winning label + rounded confidence (e.g. `neutral · 93% confidence`); no bar/graph |
| Security | Language key behind Key Vault reference + Function MI; Function endpoint itself is anonymous capability URL (documented boundary); CORS restricted |

## 6. Evidence / tests

- `functions/insights/index.js` — implementation.
- `tests/insights.test.mjs` — no-config guard; mocked two-call parsing
  (`keyPhrases` + `sentiment` + `confidenceScores` shape), CORS, server key
  header; PASS in `npm test` / `test:local`.
- E2E `Language insights` check: opens `51-aisle-lights.jpg`, clicks
  `Analyze caption`, waits for chips, asserts `golden aisle lights`/`dusk`
  present; PASS in local + CI (`E2E 24 checks`).
- Live evidence above; CI green `51956715365` (`12d0b74`) at time of writing.
- Screenshots: `../demo-assets/detail-ask-v2.png` shows the UI section.

## 7. Video / defence one-liner

> “Third, Language insights: key phrases and sentiment from Azure AI Language;
> the chips are interactive — clicking one filters the gallery; sentiment is
> neutral here.”

If asked “is this generative AI?” → No: two grounded Azure AI Language text
analytics calls on the caption; deterministic-style NLP outputs, no generated
prose and no image understanding. That is why we can safely pass the raw phrase
into search and never write it back to the caption.
