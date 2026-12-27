# Project file map — what the system needs

**CW2 formal rule:** only the ≤5 minute recorded video is submitted. No code,
PPT or documentation is submitted. So the files below are **not a submission
upload list**; they are what must exist/deployed for the live system and for the
video evidence.

## A. Runtime files — needed for the deployed system

| Area | Files | Notes |
|---|---|---|
| Front end | `index.html`, `css/styles.css`, `css/bootstrap.min.css`, `js/app.js`, `js/jquery-3.6.0.min.js` | Lab 9 Bootstrap CSS + jQuery; Bootstrap JS bundle removed as unused (2026-12-25 audit); static `$web` |
| Runtime config | `js/config.js` **gitignored** | Five native trigger URLs + read SAS + event/user/inspect/translate; never commit/show SAS/signatures |
| Config templates | `js/config.example.js`, `js/config.local.example.js` | Examples only |
| Native logic | `infra/workflows-native/frameharbour-native-iups.json`, `-rai.json`, `-rips.json`, `-uips.json`, `-dips.json` | Generated/deployed definitions; live workflows are `frameharbour-native-*` |
| Functions | `functions/host.json`, `functions/package.json`, `functions/{inspect,translate,insights,qna,activity}/...` | inspector, translator, Language insights, Custom QnA, activity trail (history read/write); no CRUD Function |
| QnA source | `faq/frameharbour-faq.json`, `QNA-SETUP.md` | 20 curated FAQ pairs (14 platform + 6 contextual Photo help); project `frameharbour` / deployment `production`; docs for Search/Language setup |
| Production roadmap | `PRODUCTION-ROADMAP.md` | status matrix: Key Vault/MI, Function 5xx alert, budget, E2E, multi-event, client view; tenant-blocked identity/dynamic SAS/APIM; remaining validation/reconciliation/staging/retention |
| Orphan audit | `ORPHAN-AUDIT.md` | data/resource/static/definition/code/temp orphans; findings and cleanup evidence (2026-12-25/26) |
| Advanced quality dossier | `ADVANCED-FEATURES.md` | four advanced features: Azure service/Function, integration point, value, defensive design/tests, honest limits, 62s talk track |
| AI caption insights design | `INSIGHTS-SETUP.md` | flow, Azure AI Language API calls, live response, error handling, limits and demo one-liner |
| Azure evidence / rubric map | `AZURE-EVIDENCE-MAP.md` | B1–B11 Azure-native vs CI/local vs missing; 80+ rubric descriptors → timestamp / on-screen proof / spoken phrase; Portal cheat sheet; overclaim guard |
| Screenshot visual review | `VISUAL-REVIEW.md` | 12 walkthrough + mobile screenshots: fixed Chinese native file control, toast stacking, stale status copy; remaining observations/trade-offs |
| Live walkthrough | `WALKTHROUGH-REPORT.md` + `WALKTHROUGH-LOG.txt` | 2026-12-26 full real-browser run: 23 checks, 12 screenshots, temp asset cleaned, baseline restored |
| PDF report implementation | `functions/report/index.js`, `functions/report/function.json`, `functions/report/package.json` (pdf-lib); `index.html` `.report-row`; `js/app.js` `downloadReport`; `scripts/pack_functions.py`; Key Vault `media-read-sas` + `MEDIA_READ_SAS`; E2E 31 | live 2-page PDF with real JPEG/translation/insights; published-only draft 403 |
| Classmate feedback triage | `CLASSMATE-FEEDBACK.md` | 2026-12-27: each suggestion vs live state; gaps/risks; Options A (activity trail+versions), B (tags+stats), C (defer); honest no-auth constraint; reply template; **Option A implemented** |
| PDF report (additive report export) | `PDF-REPORT.md` | 2026-12-27: server-side `/api/report` (6th Function); RIPS canonical + original JPEG + real Irish Translator/Insights; 2-page pdf-lib report; published-only/client-safe; JPEG-only; E2E 31; boundaries |
| Code quality review | `CODE-QUALITY-REVIEW.md` | 2026-12-28: static checks, dependency audit 0, DOM/secrets/limits, 3 fixes (root dashes, swapped activity messages, fail-closed Inspector host allowlist), remaining medium/low risks |
| Recording sheet | `RECORDING-SHEET.md` | 2026-12-28: link → click → see → say; 19 clips; ≈739 spoken words; target 4:45–4:50; PDF on 51 after temp delete |
| Azure DevOps pipeline | `AZURE-DEVOPS-PIPELINE.md` | 2026-12-28: org `frameharbour-cw2`/project `FrameHarbour-CW2`; build-only definition 1; latest green Run 20261227.4, artifact 90,796 B; SHA-1 mirror because primary repo SHA-256; no creds/deploy; GitHub Actions remains auto-deploy |
| Live edge tests (manual) | `scripts/edge-live.mjs`, `EDGE-LIVE-TESTS.md` | 2026-12-28: `npm run test:edge` — 60 checks, 0 failed, EDGE LIVE PASS: validation/negative API, stale ETag 412, UIPS allowlist 400, Inspector, Translator 4 langs, Insights, QnA pair 14, PDF ga/fr/es/cy + draft 403/no Demo, activity no-op skip, temp CRUD+DIPS cleanup; baseline 51/8/118 blobs |
| Activity trail (Option A) | `ACTIVITY-TRAIL.md` | 2026-12-27: Cosmos `activity` (`/assetID`), `/api/activity`, inline History in detail, version events; claimed actor; no auth/no restore; read-only; 31-check E2E + unit; boundaries |
| Runtime code audit | `CODE-AUDIT.md` | 2026-12-27: deployed runtime vs mocks/placeholders/canned data; function-by-function real calls; Translator base |
| Translator setup/presentation | `TRANSLATOR-SETUP.md` | live endpoint/region/Key Vault, code path, how to show Translator base in video; root 404 expected |
| File & link audit | `LINK-AUDIT.md` | 2026-12-26: all Markdown links, bare URLs, artifacts/screenshots, project paths, secrets and repo state checked |
| Recording URI table builder | `scripts/make_recording_uri_table.mjs` | reads gitignored live `js/config.js`; writes local-only `dev/tmp/recording-uri-table.md` (actual names/hosts/paths; query/signature omitted; gitignored) |
| Recording cockpit | `RECORDING-COCKPIT.md` | exact windows/tabs, safe VS Code files+lines, frame-by-frame file/live/say table, never-show list, one-screen cue card |
| Video quality sourcebook | `VIDEO-QUALITY-BASIS.md` | 2026-12-27: every source (CW2 spec, FTUG, Handbook, rubric, transcripts, 16 PPTs, labs, CW1, low-authority notes) extracted for video-quality rules/tips; conflict resolutions; script coverage; checklist |
| Expert-level/teachable talk guide | `EXPERT-TEACHABLE.md` | rubric phrases demystified; 5-beat template; per-feature rules/failure/proof/value/boundary; marker’s 5 questions; ready Advanced lines |
| Final highest-band audit | `FINAL-AUDIT.md` | 2026-12-26 file traversal + 80+ rubric verdict: met/partial/not met, drift fixed, remaining actions |
| System review report | `SYSTEM-REVIEW.md` | 2026-12-26 end-to-end self-review: verified flows, P0–P3 findings, rubric lens, verdict |
| Caption/annotation plan | `VIDEO-CAPTION-PLAN.md` | burned-in English captions + sparse Advanced #1–#4 labels/callouts + do-not-claim traps + post-record workflow |
| Recording runbook | `VIDEO-RUNBOOK.md` | pre-record checks, tab setup, exact click sequence, cut list, secret redaction, post-record checklist |
| CI/CD | `.github/workflows/build.yml`, `package.json`, `scripts/validate_env.mjs`, `scripts/ci_build.py`, `scripts/cloud-health.mjs`, `scripts/e2e-live.mjs`, `AUTO-DEPLOY.md`, `MONITORING.md` | GitHub Actions builds/tests/artifact; main push auto-deploys to `$web` via scoped SAS secret, static smoke + per-event read-only cloud health + **31-check Chrome-CDP browser E2E** (temp asset cleanup); Azure Monitor action group + five failure alerts documented in `MONITORING.md` |

## B. Reproduction / deployment files — needed to rebuild the live system

| Area | Files |
|---|---|
| Native workflow generation | `infra/build_native_workflows.py` → `infra/workflows-native/*.json` |
| Azure deployment scripts | `infra/00-variables.example.ps1` (copy to gitignored `00-variables.ps1`), `01-storage.ps1`, `02-cosmos.ps1`, `03-static-site.ps1`, `04-functions.ps1`, `05-translator.ps1` |
| Connections/workflows setup | `NATIVE-CONNECTORS.md`, `infra/README.md`, `infra/sas.md` |
| Optional Azure DevOps | `azure-pipelines.yml` (not used; GitHub Actions is primary and accepted by detailed guidance) |

API connections `frameharbour-blob-conn` and `frameharbour-cosmos-conn` were
created via REST as documented in `NATIVE-CONNECTORS.md`; there is no separate
tracked PowerShell for them.

## C. Tests and local development — useful, not submitted

| File | Role |
|---|---|
| `tests/functions.test.mjs`, `tests/translator.test.mjs` | Unit guards |
| `tests/smoke.mjs` | Mock CRUD smoke |
| `tests/cloud-logic.test.mjs` | **Non-destructive** live cloud CRUD smoke: creates/deletes only its own temp asset, checks existing gallery IDs unchanged |
| `scripts/reconcile.mjs` | Read-only CI reconciliation: RAI docs ↔ media Blob list (read+list audit SAS secret); fails on missing/unreferenced/size drift/E2E leftovers |
| `scripts/load-test.mjs`, `scripts/pack_functions.py`, `infra/deploy-functions.ps1` | Bounded read-only load probe; deterministic host-first Functions zip; manual Function deployment (CI backend deploy blocked) |
| `tests/vendor/axe.min.js` (+ AXE-LICENSE) | axe-core 4.10.2 vendored for E2E WCAG 2 A/AA audit |
| `.github/workflows/uptime.yml` | Scheduled (30m) read-only synthetic availability probe: static homepage + per-event cloud health |
| `scripts/e2e-live.mjs` | Zero-dependency live browser E2E (Chrome/Edge CDP): admin/status/multi-event/QnA/client/copy link/temp CRUD/hygiene; runs in CI deploy job; `npm run test:e2e` |
| `tests/fixtures/test.jpg` | Test fixture only — never final gallery data |
| `tests/ui-language.test.mjs` | runtime UI/Function/FAQ/log CJK audit (no Chinese prompts/logs) |
| `tests/insights.test.mjs`, `tests/qna.test.mjs` | Language insights / Custom QnA guards + mocked parsing/CORS + **QnA RIPS verified-context test** |
| `scripts/test-with-mock.mjs`, `npm run test:local` | Auto-start mock + run local suite |
| `dev/mock-server.mjs` | Local mock harness; not Azure evidence |
| `.vscode/`, `frameharbour.code-workspace` | Editor convenience; no effect on deployment |
| `dist/` | Build output, gitignored; generated by `npm run build` |

## D. Requirements / evidence / video support — helpful project documents, not submitted

`README.md`, `ARCHITECTURE.md`, `NATIVE-CONNECTORS.md`, `QNA-SETUP.md`,
`HIGHEST-MARKS-ASSESSMENT.md`, `REQUIREMENTS-MATRIX.md`, `GAP-REGISTER.md`,
`CW2-STATUS.md`, `EVIDENCE.md`, `URI-TABLE.md`, `VIDEO-SCRIPT.md`,
`VIDEO-PLAN.md`, `CODE-WALKTHROUGH.md`, `CW2-SUBMISSION.md`,
`TRACEABILITY.md`, `ENVIRONMENT.md`, `CI-CD-SETUP.md`, `BRIEFING-NOTES.md`,
`architecture/` diagrams.

These are for your preparation and for the video narrative. The marker only
sees the video; do not submit these files.

## E. Demo media — runtime data, not source files

| Location | Content |
|---|---|
| `..\demo-assets\photos\` (sibling of project, not in GitHub) | **59 licensed Unsplash demo JPEGs** (51 wedding + 8 conference/venue), `previews/` (59), `SOURCES.md`, `DATA-MANIFEST.csv` (59 rows incl. status/eventID), screenshots outside (`gallery-preview.png`, `conference-preview.png`, `client-view-preview.png`, etc.) |
| Azure Blob `frameharbour20261120/media/` | **118 objects**: 59 originals + 59 previews, under `originals/evt-cw2-demo/` (51), `thumbs/evt-cw2-demo/` (51), `originals/evt-cw2-conference/` (8), `thumbs/evt-cw2-conference/` (8) |
| Azure Cosmos `frameharbour/assets` | **59 asset documents** in 2 partitions: `evt-cw2-demo` (51) + `evt-cw2-conference` (8); statuses 55 published / 3 draft / 1 archived |
| Security / ops (2026-12-26) | Key Vault `frameharbour-kv-20261226`; Function App system-assigned MI; Function secrets as Key Vault references; **7 metric alerts + 1 KQL alert**, Log Analytics `frameharbour-logs-20261226` + Function diagnostic setting; monthly budget; uptime workflow; read-only audit SAS secret | `MONITORING.md`, `PRODUCTION-ROADMAP.md`, `EVIDENCE.md` |

The 59 photos are **demo media**, not files that must be committed to the repo. The first event has 48 published / 2 draft / 1 archived; the second has 7 published / 1 draft.
They are already uploaded/inspected in Azure. If you use your own photos, upload
them through the live UI and keep a source/manifest record; do not commit client
photos.

## F. Removed / not needed

- `functions/crud/` — old Function CRUD adapter; deleted (native connectors replace it)
- `infra/workflows/` old proxy definitions, `infra/build_workflows.py` — deleted
- `tests/cosmos-rest.cjs` — raw Cosmos adapter test; deleted
- `dev/tmp/remote-check/` — local SHA-256 GitHub mirror; ignored; not project source
- `infra/logic-apps-runbook.md`, `infra/functions-runbook.md` — legacy/status notes; current native setup is `NATIVE-CONNECTORS.md`

## Minimum set to open the live system

If you only want to see why the deployed app works, these are the essential
source artifacts to show in the video:

1. `index.html`, `css/styles.css`, `js/app.js`, `js/config.js` (don't show secrets)
2. `infra/workflows-native/frameharbour-native-iups.json`
3. `infra/workflows-native/frameharbour-native-dips.json`
4. `functions/inspect/index.js`, `functions/translate/index.js`, `functions/qna/index.js`, `functions/activity/index.js`
5. `.github/workflows/build.yml`

Everything else supports rebuild, testing, evidence or the video narrative.
