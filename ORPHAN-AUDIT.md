# Orphan audit — 2026-12-25/26

Question: **are there orphans, in every sense?** Scope: live Cosmos docs,
Blob objects, manifest/local dataset, Azure resources, deployed `$web`,
workflow definitions, QnA project, code/repo files, temp/backup/credential
files, docs references. Method: live reads only (no data mutation except
removing unused deployed files), generator↔live comparison, SDK cross-partition
query, manifest/local cross-check.

## 1. Data layer — no orphans

Audited 51 Cosmos documents (cross-partition query via `azure-cosmos` SDK) and
102 objects in storage account `frameharbour20261120` / container `media`.

| Check | Result |
|---|---|
| Cosmos documents total | 51, all in partition `evt-cw2-demo`; 51 unique ids |
| Blob objects | 102: 51 `originals/evt-cw2-demo/*.jpg` + 51 `thumbs/evt-cw2-demo/*.jpg`; no other prefixes |
| Docs ↔ original Blob | 51/51 exist; `sizeBytes` matches original blob bytes; filename contains doc id |
| Docs ↔ preview Blob | 51/51 exist; `thumbPath`/`thumbFilePath` consistent |
| Unreferenced Blobs | **0** |
| Missing/referenced-but-absent Blobs | **0** |
| `fileLocator` ↔ `filePath`, `thumbPath` ↔ `thumbFilePath` | all consistent |
| Required fields / nonzero width+height / contentType / status | all 51 complete; 51/51 inspected; 0 empty captions; 0 mojibake |
| Orphan documents in other partitions | **0** (only `evt-cw2-demo`; temporary test partitions from earlier probes returned []) |
| Size sums | docs `sizeBytes` = 46,005,453 = originals blob sum; previews 3,002,431; total 49,007,884 B |
| `DATA-MANIFEST.csv` | 51 rows; file set = docs file set; captions, bytes, width, height all match docs; no missing/extra rows |
| Local `../demo-assets/photos` | 51 root JPGs + 51 previews = docs file set; no missing/extra previews |
| QnA | deployed project `frameharbour` has 20 pairs IDs 1–20, identical answers/questions to local `faq/frameharbour-faq.json`; only `production` deployment exists |
| Probe/temporary assets | none; all earlier temp/probe assets were deleted, counts restored to 51/102 |

Conclusion: **no data orphan**. The data graph is closed: every document points
at two existing Blobs with consistent sizes/paths, every Blob is referenced, and
the manifest/local files match the live rows.

## 2. Azure resources — no orphan workloads

Resource group `frameharbour-cw2-rg` contains:

- Storage `frameharbour20261120` (`$web` + `media`) — app hosting and media.
- Cosmos `frameharbour-cosmos-jp-20261120` → `frameharbour/assets` — metadata.
- Five Logic Apps `frameharbour-native-{iups,rai,rips,uips,dips}` — CRUD API.
- API connections `frameharbour-blob-conn`, `frameharbour-cosmos-conn` — used by the workflows.
- Function App `frameharbour-inspect-20261120` + App Service plan
  `EastAsiaLinuxDynamicPlan` + backing storage `frameharbourfunc20261120` — used
  by the 4 Functions (`inspect`, `translate`, `insights`, `qna`).
- Application Insights `frameharbour-inspect-20261120` — `APPLICATIONINSIGHTS_CONNECTION_STRING`
  is present in Function App settings (linked; not orphan).
- Translator `frameharbour-translator-20261120` — used by `/api/translate`.
- Language `frameharbour-language-20261222` + Search `frameharbour-search-20261222`
  — used by `/api/insights` and `/api/qna` (20 pairs).
- Action group `frameharbour-alerts` (email receiver) + five metric alerts
  `frameharbour-<w>-failed-runs` — each alert scoped to one workflow, 1 action,
  >4 RunsFailed/15m, enabled.
- GitHub secrets: exactly `FRAMEHARBOUR_CONFIG`, `AZURE_WEB_DEPLOY_SAS`; both used
  by the workflow. No stray Azure secrets were added (OIDC app creation failed, so
  no unused app registration/service principal exists).

Notes / non-orphans:

- `Application Insights Smart Detection` action group (email receivers 0) is
  **auto-created by Application Insights**, not part of our design. It is a
  platform default; leave it (or ignore it) — it is not a dead workload.
- `azure-pipelines.yml` is an optional documented alternative (not used); not a
  deployed resource.
- Only the five production Logic Apps remain. Temporary probe/test workflows
  (`frameharbour-probe-expr`, `frameharbour-probe-rai`, `frameharbour-probe-etag`,
  `frameharbour-native-iups-test`) were deleted. No orphan Function (`crud`
  removed; function list = four handlers matching local dirs).
- Old `frameharbour-rg` was deleted historically; no resources there to audit.
- Old Logic Apps run history/GitHub artifacts remain under platform retention;
  they are historical records, not orphan resources (do not delete during CW2).
- No unused API connection: both connections are referenced by the five workflows.

## 3. Static `$web` — unused files removed

Before cleanup `$web` held 9 objects = exactly 9 local static files, so no stale
old-version files. But 3 were **unused/dead weight**:

- `js/bootstrap.bundle.min.js` — loaded by `index.html` but no Bootstrap JS API
  or `data-bs-*` usage exists (modals/toasts are custom). Removed script tag and
  file (78 KB).
- `js/config.example.js`, `js/config.local.example.js` — repository templates,
  never loaded by `index.html`; excluded from `scripts/ci_build.py` artifact and
  deleted from `$web`.

After cleanup: `$web` = 6 objects, exactly the build artifact:
`index.html`, `css/bootstrap.min.css`, `css/styles.css`, `js/app.js`,
`js/config.js`, `js/jquery-3.6.0.min.js`. No orphan static files. `npm run build`
artifact is 6 files / 78,888 bytes (was 9 / 100,553).

## 4. Definition drift — fixed

`infra/workflows-native/*.json` (generator) vs live definitions:

- RAI matched; IUPS/RIPS/UIPS/DIPS differed **only** in
  `Access-Control-Expose-Headers`: RAI had `ETag, Location, X-Continuation-Token,
  X-Page-Count`; the other four live workflows still had `ETag, Location` from the
  previous deployment. No action/trigger logic differed.
- Fixed by redeploying IUPS/RIPS/UIPS/DIPS from the generated definitions;
  verified all five `live == local` for actions+triggers. Health check remains
  green (`RAI 200 51`, pagination 5 pages/51 unique, RIPS 200/404/400, RAI 400).

This was a real repo↔cloud drift orphan; now zero drift.

## 5. Code / repo cleanup

- Removed unused JS function `escapeHtml` (no call sites), unused CSS
  `.asset-actions` / `.side-rail` (old layout), and the unused Bootstrap JS bundle.
- HTML ids not referenced by JS/anchor/label are semantic/ARIA headings
  (`galleryHeading`, `accessHeading`, `helpHeading`, `detailHeading`,
  `assetFaqHeading`, `uploadHeading`, `accessContactNote`, `cover`, `accessLink`),
  not orphan elements.
- `architecture/*.puml` + `architecture/out/*` are CW1/CW2 design snapshots; noted
  as such in `architecture/README.md`; current architecture is `ARCHITECTURE.md`.
- Removed `evidence/` old `live-gallery-card.png` / `live-gallery-empty.png`
  (earlier optional/stale screenshots) and their README/PROJECT-FILES refs.
- Stale current references fixed: `CI-CD-SETUP.md` now documents auto-deploy;
  `infra/functions-runbook.md` status says four Functions and current resource
  group; old "latest run" IDs in current docs replaced with current runs;
  `GAP-REGISTER.md` A2/A4 current; `CW2-SUBMISSION.md`, `README.md`,
  `REQUIREMENTS-MATRIX.md`, `CW2-STATUS.md` current.
- Historical sections in `EVIDENCE.md`/`BRIEFING-NOTES.md` retain dated run IDs
  and "14 pairs at creation" as historical record; they are superseded by newer
  sections (20 pairs, auto-deploy, etc.), not dangling current claims.

## 6. Local temp / credentials cleanup

Removed from `dev/tmp` (all gitignored, never deployed):

- `cosmos-keys.json` / `cosmos-keys.err` (contained Cosmos master key — sensitive
  local copy), `config-before-apiversion-backup.js`, `wave1-backup/config.js.bak`
  (old config/SAS copies), `live-config.js`, `web-blobs.json`, audit JSONs, probe
  reports, `deploy-site/`, zip builds, `captions.py/json`, alert/runbook scripts,
  `latest-run*`; `dev/tmp/remote-check` kept only as the push mirror.
- `dev/tmp/web-deploy-sas.txt` had already been removed; the deploy SAS exists
  only in GitHub secret `AZURE_WEB_DEPLOY_SAS` (and Azure). `FRAMEHARBOUR_CONFIG`
  exists only as GitHub secret + local gitignored `js/config.js`.
- `dist/` rebuilt to current 6-file artifact; `demo-assets` screenshots all
  referenced (gallery, detail/upload/access-help/photo-help previews); dataset
  has 51 + 51 + SOURCES + manifest with no extras.

## 6b. Remote/mirror orphans (found late, fixed)

The git push mirror is updated with `git archive | tar -x`, which overwrites/adds
but does **not delete** files removed locally. Comparing file lists exposed stale
files still present in the **GitHub remote** (and therefore checked out by CI):

- `functions/crud/` (old Function CRUD adapter)
- `infra/workflows/frameharbour-*.json` and `infra/build_workflows.py` (old proxy design)
- `evidence/live-gallery-card.png`, `evidence/live-gallery-empty.png`
- `LICENSE`
- `tests/cosmos-rest.cjs`
- `js/bootstrap.bundle.min.js`

They were removed from the mirror with `git rm`, committed and pushed
(`2e8c141`). The next CI run (`51814607711`) built from the clean repo; its
artifact uploaded no bootstrap bundle and `$web` remained at 6 objects after
deploy. The previous auto-deploy `51814223344` had re-uploaded the bootstrap
bundle; it was deleted again from `$web` before this clean run.

Lesson: when a push mirror is updated by extraction, explicitly prune files that
no longer exist in the source tree (or use a fresh clone) — otherwise the
remote/CI artifact keeps orphans even though the local repo is clean.

## 7. Remaining "orphans" that are intentional / not removed

| Item | Why not an orphan / status |
|---|---|
| `Application Insights Smart Detection` action group | platform auto-created by App Insights; email 0; not our workload; can ignore/delete separately |
| `azure-pipelines.yml` | documented optional Azure DevOps alternative; not deployed |
| `BRIEFING-NOTES.md`, older `EVIDENCE.md` sections | historical working notes/evidence retained for audit trail; dated |
| `architecture/*.puml` + `out/` | design snapshot diagrams; current architecture is `ARCHITECTURE.md` |
| `dev/tmp/remote-check` | SHA-256 push mirror; needed for this repo push workflow |
| old Logic Apps runs / GitHub artifacts | platform retention/history; not resources |
| old deleted `frameharbour-rg` references in EVIDENCE/CW2-SUBMISSION | historical notes explicitly saying deleted |

## 8. Verification after cleanup

- `npm run test:local` PASS (all four Functions + native mock CRUD).
- `npm run build` → 6-file artifact, 78,888 bytes.
- Live health: RAI 200 51, pagination 5 pages/51 unique, RIPS 200+ETag, RIPS
  404, RIPS missing-header 400, RAI guard 400 — PASS.
- All five live workflows action/trigger definitions equal local generator.
- `$web` object count = 6; `media` object count = 102; Cosmos docs = 51.
- Final live/CI run recorded in `EVIDENCE.md` and `AUTO-DEPLOY.md` (`51814607711`, remote `2e8c141`; post-cleanup browser smoke: 0 broken resources, 0 exceptions, Photo help works without Bootstrap JS).


## 10. Post-multi-event re-audit (2026-12-26)

The audit above was the **pre-multi-event** snapshot (51 wedding docs, 102 blobs,
all published). After adding the second event, statuses and E2E, the data graph
was audited again with the same method:

| Check | Current result |
|---|---|
| Cosmos documents | **59**; partitions `evt-cw2-demo` 51 + `evt-cw2-conference` 8; 59 unique ids |
| Status distribution | **55 published / 3 draft / 1 archived** (first event 48/2/1; second 7/1/0) |
| Blob objects | **118**: 59 originals + 59 thumbs (both partitions); no other prefixes |
| Unreferenced / missing blobs | **0 / 0** |
| Field/path/size/inspect audit | **0 problems**; all 59 inspected; original sizeBytes sum = blob sum = **48,597,286 B**; live thumbs **3,559,722 B** |
| Manifest | **59 rows**; file set = docs; caption/width/height/bytes/status/eventID all match (0 mismatches); `status` column added |
| Local dataset | 59 root JPGs + 59 previews; no missing/extra |
| QnA/Function/workflow | QnA 20 pairs = local; 4 handlers = dirs; 5 workflows = generator; health covers both events; 0 drift |
| E2E temporary assets | `E2E-\d+.jpg` only; cleanup verified after each local/CI run; final RAI first event back to 51; no E2E asset left |
| Static `$web` | 6 objects = artifact (no change; example configs/bootstrap absent) |

`ORPHAN-AUDIT.md` earlier numbers describe the first-event snapshot, not the
current total; use this section for current counts. New second-event rows have
manifest/local/live matches and two Blob objects each (original + preview).


## 11. Production-roadmap resources (2026-12-26)

Added and verified used; not orphans:

- Key Vault `frameharbour-kv-20261226` (East Asia) — stores `translator-key`,
  `language-key`, `qna-key`; Function App MI has get/list; self policy used only
  for setup. Both policies are required for operation/administration.
- Function App system-assigned Managed Identity `de9b04ca-3ce3-410f-b79c-69446d9040ff`
  — required by the four Key Vault references (`TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`, `RIPS_GET_URL`).
- Metric alert `frameharbour-fn-5xx` — scoped Function App, linked to
  `frameharbour-alerts`; 8 alerts total, all enabled/used.
- Cost budget `frameharbour-monthly-budget` — subscription scope; notifications
  to owner email + `frameharbour-alerts`. Not a resource in the RG listing.
- No new orphan data: final baseline 59 docs / 2 partitions / 118 blobs, statuses
  55/3/1; `$web` 6; no `E2E-*`.


## 12. B-round resources (2026-12-26, later)

- **Used / not orphan**: Key Vault `frameharbour-kv-20261226` with secrets `translator-key`, `language-key`, `qna-key`, `rips-url`; Function system-assigned MI; Log Analytics workspace `frameharbour-logs-20261226`; Function diagnostic setting `frameharbour-fn-logs`; scheduled-query alert `frameharbour-fn-errors-log`; metric alert `frameharbour-fn-latency`; existing `frameharbour-fn-5xx`; action group `frameharbour-alerts`; monthly budget; existing 5 Logic Apps. Total alerts = **7 metric + 1 scheduled query**.
- **Temporary probes deleted**: `frameharbour-probe-form` (multipart byte-inspection probe) deleted; five production Logic Apps remain. Probe failure meant native IUPS magic-byte validation was not implemented (B6 remains).
- **Deprecated secret deleted**: `AZURE_FUNCTIONAPP_PUBLISH_PROFILE` removed after Kudu 401/REDACTED credentials; active secrets = `FRAMEHARBOUR_CONFIG`, `AZURE_WEB_DEPLOY_SAS`, `MEDIA_AUDIT_SAS` (all used; last only read+list reconciliation).
- **Function package**: current release is deterministic host-first zip; all 4 handlers tested 200; `dist/functions.zip` is local build artifact only.
- **Data**: unchanged, final 59 docs / 2 partitions / 118 blobs; 0 missing / 0 unreferenced; statuses 55/3/1; no `E2E-*`.
- **CI**: `.github/workflows/build.yml` (build + deploy static + health + E2E + reconciliation) and `uptime.yml` (scheduled read-only probe); Function backend is manual script (blocked from CI).
