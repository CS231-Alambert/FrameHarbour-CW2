# CW2 submission summary — FrameHarbour (current state, 2026-12-27)

Student: **Da Liu · B01089121**  
Module: **COM682 Cloud Native Development**  
Project: `D:\CourseWork\CloudNativeDevelopment\cw2-frameharbour`  
Live site: **https://frameharbour20261120.z7.web.core.windows.net/**

> Status: **engineering complete + audited + activity trail (Option A) added; video NOT recorded yet**. The video is
> the only submission — nothing is submittable until it is recorded and
> uploaded before **Wed 6 Jan 2027, 12:00 noon**. See `VIDEO-RUNBOOK.md`.

## Authority hierarchy used (corrected 2026-12-28)

1. **Official CW2 assessment brief + rubric**: `CourseHandbook-Requirement/Coursework 2.docx`,
   `handbook_dump.txt` (CW2 section + rubric `:1091-1200`), FTUG Module Guide p.12–13
2. **CW1 FrameHarbour design baseline** (deck + CW1 brief)
3. **Lecturer's spoken detailed-guidance subtitles** (`guidance/cw2-detailed-guidance.txt`;
   a copy of `CW2_Explanation_2026-11-20_19-53-24.txt`) — **clarification only, not the
   formal brief/rubric wording**; treat as lower authority than #1, not overriding it
4. Earlier briefing subtitles (`guidance/cw2-briefing-subtitles.txt`)
5. Lab 6/8 connector patterns + Lab 7/11/12/Azure AI Language advanced features
6. Lab 9 sample app patterns only; `eventlens-*` low-authority reference

**CI/CD status (updated 2026-12-28; supersedes the wording-conflict note):**
the formal brief requires a front-end CI/CD build pipeline using **Azure DevOps
Pipelines** connected to a GitHub repository; the lecturer's spoken detailed
guidance subtitles said Git/GitHub Actions. To align with the formal brief, an
Azure DevOps organization **`frameharbour-cw2`** and private project
**`FrameHarbour-CW2`** were created (Azure for Students free tier), with a
build-only pipeline connected to GitHub:
- primary repo `CS231-Alambert/FrameHarbour-CW2` uses **SHA-256** Git object IDs;
  Azure DevOps checkout/queue cannot handle 64-char commits (Run 1 failed
  honestly; queue rejects them). Pipeline definition therefore points at the
  **SHA-1 mirror** `CS231-Alambert/FrameHarbour-CW2-azure-pipelines`, with
  `checkout: none`; the hosted agent git **clones the primary SHA-256 repo** for
  the actual build.
- Latest Azure DevOps green run: **#20261227.4** (`buildId 4`,
  `2026-12-27T17:25:34Z`), artifact **`frameharbour-web` 90,796 bytes**.
  Pipeline: Node 22 → template config validation → unit/contract/mock tests →
  `ci_build.py` zip → publish artifact. **Build-only, no Azure credentials, no
  deployment; queued manually** (no automatic Azure trigger observed).
- **GitHub Actions** remains the automatic build/deploy pipeline (front-end
  auto-deploy bonus): `$web` scoped SAS, smoke, health, E2E 31, reconcile.
  Latest green before Azure additions: **#98 `52144563618`** (`72c04dd`), in
  addition to #95 `52142005018`; #96/#97 failed only because `validate_env.mjs`
  still asserted the old Azure YAML shape and were fixed in #98. GitHub Actions
  auto-deploys static only; **Functions remain manual host-first zip**
  (`infra/deploy-functions.ps1`; Kudu/OIDC blocked).
- Do **not** claim full automated CD, Azure DevOps deployment, or backend CD;
  see `AZURE-DEVOPS-PIPELINE.md` for URLs, runs, mirror rationale and limits.


## What is implemented (live)

- **Core**: five native Logic Apps (IUPS/RAI/RIPS/UIPS/DIPS) on Blob + Cosmos
  with native connectors; ETag/If-Match/412; UIPS allowlist; IUPS compensation;
  DIPS skip-missing/204; RAI continuation pagination (API, full-list UI);
  multi-event (`?event=`, per-event routing), status tabs (48/2/1 + 7/1/0),
  search/sort/load-more/select/grid-list, real **Save/Download selected**,
  **client view** (`?view=client`, 48 published), real **contact**.
- **Data**: 59 licensed Unsplash photographs across 2 events (51 wedding + 8 conference;
  natural captions; licensed Unsplash photographs with sources/manifest in `demo-assets`), 59 docs / 118 Blobs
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
- **CW1→CW2 difference rationale:** the activity trail and PDF report are **additive** extensions from classmate feedback; the five endpoints/methods/paths, core resource classes, assets required fields and UI main blocks remain; four advanced AI features are unchanged. It is not counted as a fifth advanced feature; actor claimed/no auth/no restore. Explain this briefly in video (reflection).
- **PDF photo report (additive report export, 2026-12-27)**: server-side Function `/api/report` (6th handler) reads **RIPS canonical** + the **original JPEG** from Blob, calls **real Irish Translator + Language insights**, builds a **2-page PDF** with `pdf-lib` (photo, metadata, translation, insights, provenance), and downloads it from the same detail (`Download PDF report`, admin + client). **Published-only** (draft/archived 403; UI disabled); client-safe (no admin/audit data); **JPEG-only** (no PNG/HEIC upload). Additive: original download/CRUD unchanged; no AI summary/audit claim. See `PDF-REPORT.md`; E2E 31 checks.
- **Activity trail + version history (Option A, 2026-12-27)**: admin detail now has an
  inline **History** panel (`<details>`, same asset detail — not an advanced page).
  Read-only versions: `v1 Uploaded`, `v2 Inspector metadata`, `v3 Edited`,
  `v4 Status changed` / `v5 Deleted`; server-owned version/time/diff in new
  Cosmos container `activity` (`/assetID`); new Function `/api/activity` (5th
  handler); actor is **claimed** (configured `B01089121` / `Da Liu`, no login/RBAC),
  snapshots are client-claimed; admin-only UI, client view hides it (UI-only);
  **read-only, no restore**; delete remains permanent. E2E 31 checks; see
  `ACTIVITY-TRAIL.md`. Four advanced features remain unchanged (Inspector,
  Translator, Insights, QnA).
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
  MI; 6 Key Vault references (`TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`,
  `RIPS_GET_URL`, `COSMOS_KEY`); secrets include `cosmos-key`; raw keys removed
  from app settings; browser has no AI keys.
- **Observability/ops**: Log Analytics + Function diagnostics; 8 alerts on one
  action group; KQL Function error alert; monthly budget (80/100); GitHub
  scheduled uptime probe; CI read-only reconciliation.
- **CI/CD**: **GitHub Actions** (`.github/workflows/build.yml`) — validate/tests/
  build → auto-deploy `$web` with scoped SAS → smoke → per-event health →
  **31-check Chrome-CDP browser E2E** (axe admin/detail/History/Review/client;
  temp CRUD cleanup; activity upload/inspect/edit/status/delete) → read-only
  reconciliation → failure screenshot artifact. OIDC blocked by tenant → SAS
  fallback. **Azure DevOps build-only pipeline** (org `frameharbour-cw2` /
  project `FrameHarbour-CW2`, definition 1) — Node 22, template config, unit/
  mock tests, `ci_build.py` artifact, latest green **Run 20261227.4**; SHA-1
  mirror repo; no Azure creds/deploy; queued manually. Functions remain a
  manual host-first zip (`infra/deploy-functions.ps1`); Kudu creds 401; backend
  CD not automated.

## Verified evidence

- `WALKTHROUGH-REPORT.md` / `WALKTHROUGH-LOG.txt`: full real-browser chain, real
  mouse/upload/download — **23 checks PASS**; temp asset cleaned; baseline 51/8.
- `EVIDENCE.md`, `SYSTEM-REVIEW.md`, `VISUAL-REVIEW.md`, `AZURE-EVIDENCE-MAP.md`,
  `ADVANCED-FEATURES.md`, `INSIGHTS-SETUP.md`, `QNA-SETUP.md`.
- Local regression: `npm run test:local` PASS; unit tests incl. QnA RIPS
  verification + UI-language audit; read-only cloud health PASS.
- E2E **31 checks PASS** (local + CI); `tests/activity.test.mjs` in local suite + CI.
- Extra live edge suite **`npm run test:edge`**: **60 checks, 0 failed, EDGE LIVE PASS** (API negative/validation, stale ETag 412, UIPS allowlist 400, Inspector, 4-language Translator, Insights, QnA pair 14, PDF ga/fr/es/cy + draft 403/no Demo, activity no-op skip, temp CRUD/DIPS cleanup); baseline 51/8, 118 blobs; see `EDGE-LIVE-TESTS.md`.
- Real-mouse download: `51-aisle-lights.jpg` 2,508,008 B saved; Download-selected
  cards + manual fallback verified.

## Architecture

Five public endpoints are native Logic Apps using Blob/Cosmos connector actions:
IUPS Create blob + upsert document; RAI Get all documents; RIPS Get document;
UIPS Get + Replace document; DIPS Get + Delete blob + Delete document. API
connections hold Blob/Cosmos keys. Six Functions host Inspector, Translator,
insights, QnA and **activity** (history read/write). Cosmos now has `assets`
and `activity`; activity uses a Key Vault-ref Cosmos key (claimed actor, no
auth). See `ARCHITECTURE.md`, `ACTIVITY-TRAIL.md`, `NATIVE-CONNECTORS.md`,
`URI-TABLE.md`.

## Honest boundaries (do not overclaim)

- **No login/RBAC/ownership**; client view is UI presentation only; API trigger
  URLs and static read SAS are capability credentials. Not a secure client portal.
- **Prototype photographs** (59 licensed Unsplash; conference authors incomplete in local
  sources); not client work; event names fictional; footer/PDF carry a single
  provenance line (no per-caption `Demo ·` prefix).
- **Functions deploy manually**; no full IaC/staging/approval/rollback; static
  site auto-deploys via GitHub Actions only. Azure DevOps is **build-only**
  (SHA-1 mirror; no deployment; manual queue); no full automated CD.
- **No server-side binary/malware validation**; browser validates type/size,
  Inspector parses JPEG after upload; direct IUPS bypasses UI checks.
- **Activity trail is not a security audit**: actor/before/after are claimed,
  no authenticated who, no server-enforced visibility; client view hiding is
  UI-only; read-only/no restore; activity Function anonymous; activity container
  uses a Cosmos key via Key Vault (production: MI/RBAC). Existing baseline assets
  have no backfilled history; E2E/temp activity events remain after temp delete.
- **PDF report boundaries**: JPEG-only, published-only, one language per PDF (UI Irish; `ga|fr|es|cy` accepted), no QnA in PDF, no saved archive, no auth/RBAC; generated in memory; uses media read SAS (expires 2027-01-21); anonymous endpoint by capability; not AI/audit/security report. See `PDF-REPORT.md`.
- No events/retention/consent/erasure workflow (activity ≠ retention); no
  idempotency/outbox; no CDN/DR; bounded load probe only (cold 58/60 with 2 RAI
  timeouts), no soak/certified capacity; alert test-email blocked; budget is
  20 CNY/month (confirmed via CLI) and current spend was ~1.48 CNY at audit.
- QnA is curated/non-generative; Translator 4 languages/no batch; insights
  English-leaning; Review is safety preview only (no approval/undo).
- **Video not recorded** — critical.

## Remaining steps

1. Record the ≤5 min video (`VIDEO-RUNBOOK.md`, 4:55 script; Advanced 62s;
   Review dialog; **History/activity trail beat**; **PDF report beat**; 31-check E2E line; face +
   true AI acknowledgment; captions).
2. Verify latest green Actions run ID immediately before recording; never show
   secrets/signed URLs.
3. Submit video + AI-use declaration before the deadline.
