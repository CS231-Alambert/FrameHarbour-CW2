# CW2 submission summary — FrameHarbour (current state, 2026-12-26)

Student: **Da Liu · B01089121**  
Module: **COM682 Cloud Native Development**  
Project: `D:\CourseWork\CloudNativeDevelopment\cw2-frameharbour`  
Live site: **https://frameharbour20261120.z7.web.core.windows.net/**

> Status: **engineering complete + audited; video NOT recorded yet**. The video is
> the only submission — nothing is submittable until it is recorded and
> uploaded before **Wed 6 Jan 2027, 12:00 noon**. See `VIDEO-RUNBOOK.md`.

## Authority hierarchy used

1. Detailed guidance subtitles (`guidance/cw2-detailed-guidance.txt`)
2. CW2 brief / FTUG / Module Handbook (rubric: `CourseHandbook-Requirement/handbook_dump.txt:1091-1200`)
3. CW1 FrameHarbour design deck
4. Lab 6/8 connector patterns + Lab 7/11/12/Azure AI Language advanced features
5. Lab 9 sample app patterns only; `eventlens-*` low-authority reference

## What is implemented (live)

- **Core**: five native Logic Apps (IUPS/RAI/RIPS/UIPS/DIPS) on Blob + Cosmos
  with native connectors; ETag/If-Match/412; UIPS allowlist; IUPS compensation;
  DIPS skip-missing/204; RAI continuation pagination (API, full-list UI);
  multi-event (`?event=`, per-event routing), status tabs (48/2/1 + 7/1/0),
  search/sort/load-more/select/grid-list, real **Save/Download selected**,
  **client view** (`?view=client`, 48 published), real **contact**.
- **Data**: 59 licensed demo photos across 2 events (51 wedding + 8 conference;
  `Demo ·` captions, sources/manifest in `demo-assets`), 59 docs / 118 Blobs
  (59 originals + 59 previews), 55 published / 3 draft / 1 archived; all inspected.
- **Advanced #1 — JPEG Inspector**: Function `inspect` parses JPEG SOF; automatic
  after upload + manual Inspect + QnA action; persists width/height/size/type
  via UIPS; E2E 320×200 fixture; live 2400×3600.
- **Advanced #2 — Translator**: Function → Azure AI Translator v3 global endpoint
  `https://api.cognitive.microsofttranslator.com` (resource
  `frameharbour-translator-20261120`, region `eastasia`); server-side; **Welsh /
  Irish / French / Spanish**; E2E Irish + Save; key in Key Vault/MI; see
  `TRANSLATOR-SETUP.md`.
- **Advanced #3 — Language insights**: Function → Azure AI Language
  KeyPhraseExtraction + SentimentAnalysis (parallel); UI shows chips + sentiment
  with **confidence** (`neutral · 93% confidence`); chips drive gallery search;
  no persistence; E2E + unit tests.
- **Advanced #4 — Custom QnA**: 20 curated pairs (14 platform + 6 contextual
  Photo help) on Azure AI Language + Azure AI Search; Gallery help + Photo help
  in lightbox; answer fills selected photo metadata; **Function re-reads the
  asset via RIPS** (`verified:true`, canonical metadata; forged browser context
  ignored; fallback unverified); related questions; no-match suggestions +
  contact dialog; task actions (download/edit/translate/inspect/analyze/review
  delete); client view suppresses mutating actions; E2E + unit + forged-context
  test.
- **Review delete (single entry)**: one `Delete` button → **Review delete**
  dialog (target, impact list, cannot be undone, Cancel / Delete permanently);
  QnA `Review delete` opens the same dialog; only `Delete permanently` calls
  DIPS; Cancel keeps photo; native confirm removed; axe 0; E2E.
- **Ask / Contact / Download UX**: related questions; no-match fallback;
  loading/aria-live; contact dialog with copy + real mailto (no silent mailto
  failure); persistent download cards (progress, manual blob fallback, failure
  link); English-only UI/custom file picker; modal focus trap + inert layers;
  mobile nav; no Chinese prompts/logs (runtime audit + E2E).
- **Secrets**: Key Vault `frameharbour-kv-20261226` + Function system-assigned
  MI; 4 Key Vault references (`TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`,
  `RIPS_GET_URL`); raw keys removed from app settings; browser has no AI keys.
- **Observability/ops**: Log Analytics + Function diagnostics; 8 alerts on one
  action group; KQL Function error alert; monthly budget (80/100); GitHub
  scheduled uptime probe; CI read-only reconciliation.
- **CI/CD**: `.github/workflows/build.yml` — validate/tests/build → auto-deploy
  `$web` with scoped SAS → smoke → per-event health → **24-check Chrome-CDP
  browser E2E** (axe admin/detail/client/Review dialog; temp CRUD cleanup) →
  read-only reconciliation → failure screenshot artifact. Latest green at audit:
  **`51971034303`** (`82f34e1`). OIDC blocked by tenant → SAS fallback.
  Functions remain a manual host-first zip (`infra/deploy-functions.ps1`);
  Kudu creds 401; backend CD not automated.

## Verified evidence

- `WALKTHROUGH-REPORT.md` / `WALKTHROUGH-LOG.txt`: full real-browser chain, real
  mouse/upload/download — **23 checks PASS**; temp asset cleaned; baseline 51/8.
- `EVIDENCE.md`, `SYSTEM-REVIEW.md`, `VISUAL-REVIEW.md`, `AZURE-EVIDENCE-MAP.md`,
  `ADVANCED-FEATURES.md`, `INSIGHTS-SETUP.md`, `QNA-SETUP.md`.
- Local regression: `npm run test:local` PASS; unit tests incl. QnA RIPS
  verification + UI-language audit; read-only cloud health PASS.
- E2E **24 checks PASS** (local + CI).
- Real-mouse download: `51-aisle-lights.jpg` 2,508,008 B saved; Download-selected
  cards + manual fallback verified.

## Architecture

Five public endpoints are native Logic Apps using Blob/Cosmos connector actions:
IUPS Create blob + upsert document; RAI Get all documents; RIPS Get document;
UIPS Get + Replace document; DIPS Get + Delete blob + Delete document. API
connections hold Blob/Cosmos keys. Four advanced Functions host Inspector,
Translator, insights and QnA. See `ARCHITECTURE.md`, `NATIVE-CONNECTORS.md`,
`URI-TABLE.md`.

## Honest boundaries (do not overclaim)

- **No login/RBAC/ownership**; client view is UI presentation only; API trigger
  URLs and static read SAS are capability credentials. Not a secure client portal.
- **Demo photos** (licensed Unsplash; conference authors incomplete in local
  sources); not real client work; labelled `Demo ·`.
- **Functions deploy manually**; no full IaC/staging/approval/rollback; static
  site auto-deploys only.
- **No server-side binary/malware validation**; browser validates type/size,
  Inspector parses JPEG after upload; direct IUPS bypasses UI checks.
- No events/retention/consent/erasure/audit entity; no idempotency/outbox;
  no CDN/DR; bounded load probe only (cold 58/60 with 2 RAI timeouts), no soak/
  certified capacity; alert test-email blocked; budget currency unverified.
- QnA is curated/non-generative; Translator 4 languages/no batch; insights
  English-leaning; Review is safety preview only (no approval/undo).
- **Video not recorded** — critical.

## Remaining steps

1. Record the ≤5 min video (`VIDEO-RUNBOOK.md`, 4:55 script; Advanced 62s;
   Review dialog; 24-check E2E line; face + true AI acknowledgment; captions).
2. Verify latest green Actions run ID immediately before recording; never show
   secrets/signed URLs.
3. Submit video + AI-use declaration before the deadline.
