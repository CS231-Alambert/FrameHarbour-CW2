# Video runbook — FrameHarbour (current, 2026-12-26)

**File/live shot-by-shot cockpit: `RECORDING-COCKPIT.md`.** Master narration/timing: `VIDEO-SCRIPT.md` (**4:45–4:50 target; script timing map to 4:55 ceiling; hard stop 5:00**). Azure proof map:
`AZURE-EVIDENCE-MAP.md`. This runbook is the click/setup checklist.

## 0. Current live facts (use these numbers)

- Site: `https://frameharbour20261120.z7.web.core.windows.net/`
- Events: `evt-cw2-demo` **Harbour Wedding - Belfast** (20 Nov 2026, Belfast) —
  **51 wedding**; `evt-cw2-conference` **Harbour Design Summit 2026**
  (15 Oct 2026, Belfast) — **8 conference**.
- Statuses: wedding **48 published / 2 draft / 1 archived**; conference
  **7 published / 1 draft**; total **55 / 3 / 1** (59 docs).
- Blobs: **118** (59 originals + 59 previews); `$web` **6** objects.
- QnA: **20** pairs (14 platform + 6 contextual Photo help).
- Alerts: **7 metric + 1 KQL = 8**; budget `frameharbour-monthly-budget` (20,
  80% actual / 100% forecast); Log Analytics `frameharbour-logs-20261226`;
  Function diagnostic setting `frameharbour-fn-logs`.
- Key Vault `frameharbour-kv-20261226`; Function MI `de9b04ca-3ce3-410f-b79c-69446d9040ff`;
  secrets `translator-key`, `language-key`, `qna-key`, `rips-url`; app settings are Key Vault refs.
- CI: build + auto-deploy + static smoke + two-event health + **31-check E2E**
  (axe admin/client) + **read-only reconciliation**; latest verified green at audit
  **`52118237484`** (run #78, `69ee0ec`; after Option A); **recheck latest Actions run on recording day**; uptime dispatch `51943717706`.
- Prototype photographs are **licensed Unsplash**, not Da Liu’s/client’s; 8 conference
  author names unresolved locally. Disclose.

> **Recording order update (2026-12-28): use `RECORDING-SHEET.md` for the click-by-click script. In the CRUD block, delete temp first (1:45–1:53), then open 51 and export PDF (1:53–2:02); total unchanged.**

## 1. Ten minutes before

```powershell
# Read-only: both events RAI/RIPS/pagination/guards; no temp assets
npm run test:health

# Optional read-only load probe; do NOT run right before recording (adds traffic)
# npm run test:load -- --requests 36 --concurrency 3
```

- [ ] `npm run test:health` PASS (both events).
- [ ] No `E2E-*` or temp assets. Gallery hero: `51 photos · 43.9 MB originals ·
      51/51 inspected`; tabs `All 51 / Published 48 / Draft 2 / Archived 1`.
- [ ] Conference event: `8 photos · 2.5 MB originals · 8/8 inspected`; tabs `8/7/1/0`.
- [ ] Search `rings` = 3; `04-holding-hands.jpg`/`20-confetti-dance.jpg` draft;
      `42-hall-gathering.jpg` archived; `conf-08-conference-dinner.jpg` draft.
- [ ] Latest GitHub Actions run on `main` green: **build → deploy → smoke →
      health → E2E 31 checks → reconciliation** (`RECONCILE PASS`); open the run page.
- [ ] Key Vault refs: `az functionapp config appsettings list` shows six
      `@Microsoft.KeyVault(...)` settings (`TRANSLATOR_KEY`, `LANGUAGE_KEY`,
      `QNA_KEY`, `RIPS_GET_URL`, `COSMOS_KEY`, `MEDIA_READ_SAS`); translate/insights/qna respond 200.
      8 alerts + budget + Log Analytics logs present.
- [ ] Browser: fresh profile, 1440×900+, zoom 100%, no extensions/bookmarks/
      unrelated tabs; camera/mic checked; timer visible; face light.
- [ ] Do **not** open: `js/config.js`, `infra/00-variables.ps1`, `dev/tmp`,
      GitHub secrets, Kudu, keys, trigger URLs with `?sig=`, `MEDIA_AUDIT_SAS`,
      `$web` / deploy SAS, `WEBSITE_RUN_FROM_PACKAGE` value (contains SAS).
- [ ] Two timed rehearsals; target 4:45–4:50 (script map to 4:55; hard stop 5:00); backup take.

## 2. Tabs / windows to prepare

1. **Live site** (clean profile) — default wedding gallery, All tab, search empty.
2. **Architecture / URI table** — `ARCHITECTURE.md` + `URI-TABLE.md` (or a clean
   diagram showing the five URIs and resources; **not** old `architecture/out`).
3. **VS Code** — `js/app.js` endpoint mapping and/or native workflow JSON action name; **optional 2s code glimpse**: `functions/qna/index.js` `verifyContext` (RIPS re-read, id+event match, `verified` flag). No config/secrets.
4. **Azure Portal**:
   - Resource group `frameharbour-cw2-rg` → Overview/list.
   - Function App `frameharbour-inspect-20261120` → Identity; Configuration →
     Application settings showing only the six Key Vault reference lines (`TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`, `RIPS_GET_URL`, `COSMOS_KEY`, `MEDIA_READ_SAS`).
   - Key Vault `frameharbour-kv-20261226` → Secrets (names only); Access policies
     (MI get/list).
   - Monitor → Alerts → Alert rules (8); action group `frameharbour-alerts`.
   - Log Analytics `frameharbour-logs-20261226` → Logs with pre-run query
     `FunctionAppLogs | where TimeGenerated > ago(1h) | order by TimeGenerated desc | take 20`.
   - Cost Management → Budgets → `frameharbour-monthly-budget`.
   - Optional: Storage `media` (59 originals + 59 previews); Cosmos `assets`
     (59 docs, 2 partitions) — Data Explorer; no Keys blade.
5. **GitHub Actions** — latest green run, steps visible (steps overview, not
   logs with secrets). Optional uptime run.
6. **`URI-TABLE.md`** — five conceptual URIs; redact signed URLs.

## 3. Exact sequence (script timings to 4:55; aim 4:45–4:50)

| Time | Action | Expected / say |
|---|---|---|
| 0:00–0:20 | Camera on; face + thesis | FrameHarbour; 5 CRUD native Logic Apps; 4 advanced; resources; limits |
| 0:20–0:44 | Architecture/URI table; briefly `js/app.js`/workflow JSON | 5 URIs, native connectors, `X-Event-ID`, DIPS order, Functions only enrich |
| 0:44–1:12 | Upload `tests/fixtures/test.jpg`; custom name/caption; Add files | Uploading to Demo Event; 201; auto-inspect **320×200**; lightbox; 51→52; label inspector advanced #1 |
| 1:12–1:22 | Close lightbox; tabs; switch event | 51, tabs 48/2/1; Draft 2; conference 8 / 7/1/0; back 51 |
| 1:22–1:45 | Open temp asset; edit caption ` / rehearsal`; Save; **open History** | RIPS; UIPS `If-Match` 200; allowlist; 412 reload; compensation/DIPS skip-missing; History shows v3 Edited, v2 Inspector metadata, v1 Uploaded; `Actor (claimed): Da Liu`; read-only/no restore; **no separate page** |
| 1:45–1:54 | Click **Download PDF report**; wait for status; cut/open downloaded PDF (or pre-generated real `FrameHarbour-51-aisle-lights-report.pdf`); show page 1 photo+metadata; page 2 real Irish + insights | PDF 200, 2,514,045 bytes, 2 pages, `/DCTDecode`, real Irish + key phrases + sentiment, no unavailable placeholder; draft 403; published-only; client-safe; no audit/History; JPEG-only; no separate page |
| 1:54–2:02 | Delete temp asset; confirm | DIPS 204; modal closes; count 51; no temp; seeded 51 untouched; delete event remains in activity trail |
| 2:02–2:14 | Portal: RG overview | one RG; Storage, Cosmos (`assets`+`activity`), 5 Logic Apps, connections, Function App (6 handlers incl. activity/report), Translator, Language, Search, Key Vault, Log Analytics, App Insights |
| 2:14–2:26 | Function Identity + Configuration; Key Vault access policy | System-assigned MI; 6 `@Microsoft.KeyVault(...)` refs (translator/language/qna/rips-url/cosmos-key/media-read-sas); translate/insights/qna/activity 200 |
| 2:26–2:38 | Monitor alert rules; KQL alert; Logs; Budget | 8 alerts, one action group; Logs→KQL; budget 80/100; **do not claim test email** |
| 2:38–2:46 | Bridge to advanced | four Azure services add value to same asset |
| 2:46–2:56 | Open `51-aisle-lights.jpg`; inspector (Advanced #1) | width/height from Function; auto after upload; optional Inspect |
| 2:56–3:07 | Translator → Irish (Advanced #2; E2E-tested) | server-side Function; Azure AI Translator v3 global endpoint `https://api.cognitive.microsofttranslator.com`, region `eastasia`; key in Key Vault; optional Save. **[Optional 2s]** show Portal resource `frameharbour-translator-20261120` (TextTranslation, East Asia, endpoint) or Function config `TRANSLATOR_ENDPOINT`/`TRANSLATOR_REGION` + KV ref — **do not open the base URL as a webpage (404 expected)**; see `TRANSLATOR-SETUP.md` |
| 3:07–3:19 | Language insights (Advanced #3; E2E-tested) | chips `golden aisle lights`, `dusk`; pill `Sentiment: neutral · 82% confidence`; click filter; clear |
| 3:19–3:46 | Photo help: How do I download?; Edit caption; **Delete impact → Review delete → Review delete dialog → Cancel**; then Access → Preview client view | filled 2400×3600, 2.4 MB; meta includes `asset verified via RIPS`; action Download original; edit focus; Delete impact answer → Review delete opens dialog (photo, original Blob, 720px preview, Cosmos record, cannot be undone, Cancel/Delete permanently); click Cancel → toast `Review closed - nothing was deleted`, detail open, count 51; actions row has only one Delete; client hides mutation; read-only note; 48 photos; 20 curated pairs; context server-verified through RIPS, curated not generative. **[OPTIONAL if ahead]** client free-text read-only answer. |
| 3:46–3:50 | Integration sentence | “Not four demos: Inspector feeds metadata, insights feed search, QnA triggers real tasks. Value = one asset journey from upload to safe deletion; reusable rule = RIPS-verified metadata + testable curated help.” |
| 3:50–4:11 | GitHub Actions latest run, then Azure DevOps Run 20261227.4 | GitHub Actions: build → deploy → smoke → health → E2E 31 (Inspector/Translator/insights/QnA/axe/**History**/**PDF report**/temp CRUD) → reconciliation; SAS/OIDC fallback; backend Functions manual host-first zip. **Azure DevOps build-only: Run 20261227.4 succeeded, artifact `frameharbour-web` 90,796 B; pipeline repo is SHA-1 mirror `FrameHarbour-CW2-azure-pipelines` because ADO cannot checkout/queue primary SHA-256 repo; actual build clones primary with agent git; queued manually; no Azure creds/deploy; formal brief Azure DevOps build sentence addressed; no full auto-CD/Azure DevOps deploy claim** |
| 4:11–4:38 | Camera/Access; CW1 differences + limitations | browser previews; Functions/Key Vault/Log Analytics beyond CW1; second event, statuses, client view; **read-only History trail — claimed actor, no login, no restore — plus server-side PDF report; additive CW2 changes**; 59 licensed Unsplash photographs (event names fictional); no Entra/RBAC/owner; client view UI-only; backend manual; validation structural; events/retention/staging open; focused lesson + next steps |
| 4:38–4:55 | Face close; AI acknowledgment | 5 CRUD, 4 advanced, 2 events, Key Vault, 8 alerts, limits stated; true AI use; thank you; timer ≤4:55 |

## Translator API base presentation (2026-12-27)

- Show **resource/Function config**, not a browser page: `frameharbour-translator-20261120` is TextTranslation, East Asia, endpoint `https://api.cognitive.microsofttranslator.com/`; Function settings `TRANSLATOR_ENDPOINT` (same), `TRANSLATOR_REGION=eastasia`, `TRANSLATOR_KEY` = Key Vault ref.
- Base root returns 404 by design — it is the Azure AI Translator v3 global endpoint; the working route is `POST /translate?api-version=3.0&to=ga` from `functions/translate/index.js`.
- Do not show legacy `infra/functions-runbook.md` placeholders; do not show key values. Full detail: `TRANSLATOR-SETUP.md`, `CODE-AUDIT.md`.

## History / activity trail check (2026-12-27)

- 6 Functions live; Function App Overview shows 6 HTTP functions (`inspect, translate, insights, qna, activity, report`).
- Key Vault shows 6 refs including `COSMOS_KEY`, `MEDIA_READ_SAS`; secret names `cosmos-key`, `media-read-sas`; do not open secret values.
- During the temp upload/edit, open the **History** `<details>` inside detail; expect `v1 Uploaded`, `v2 Inspector metadata`, `v3 Edited`; note `Actor (claimed)` and read-only/no restore disclosure.
- Client view: History panel hidden; do not claim server authorization or authenticated who.
- E2E prints `E2E PASS — 31 checks`; CI deploy job includes activity history + PDF report checks.
- Baseline assets have no backfilled history; E2E/temp activity events remain in `activity` after temp delete (audit trail).

## 4. What to cut first if running long

1. Budget page / Log Analytics rows / individual alert names.
2. Uptime workflow, alert test-notification caveat, load-probe finding (say only
   “bounded probe; cold concurrency showed timeouts” if relevant).
3. Translator Save, insights click, Edit-caption focus, RAI rings search.
4. Region-policy clause, secondary CW1 differences.
5. E2E/reconcile log text — just show green steps.

**Never cut:** complete CRUD cycle; all five URIs; all four advanced features
working; resource group + Key Vault/MI + 8 alerts; honest identity boundary;
licensed-photo disclosure; focused reflection; AI acknowledgment; face at open/close;
≤5:00.

## 5. Do NOT show / do NOT claim

- **Do not show** `js/config.js`, `infra/00-variables.ps1`, `dev/tmp`, GitHub
  secrets, keys, Kudu, trigger URLs with `?sig=`, SAS query strings,
  `MEDIA_AUDIT_SAS`, `$web`/deploy SAS, Key Vault secret values, `WEBSITE_RUN_FROM_PACKAGE`.
- **Do not claim** secure read-only enforcement or client view = authorisation;
  it is UI-only; API trigger URLs remain capabilities; no Entra/RBAC/owner.
- **Do not claim** the 59 photos are your/client work: licensed Unsplash demo
  photos, 51 wedding + 8 conference; 8 conference author names unresolved.
- **Do not claim** QnA is generative; curated 20 pairs; context is a
  server-verified via RIPS (canonical metadata; forged browser context ignored); Review delete opens the review dialog and only Delete permanently calls DIPS.
- **Do not claim** Blob+Cosmos are transactional; compensation + ETag + retry
  reduce risk; crash window/no scheduled auto-repair remains.
- **Do not claim** “all production roadmap done”: identity, backend CI,
  server-side binary validation, events/retention, staging/CDN/DR are not done;
  test notification is blocked by Free subscription; budget currency unverified.
- **Do not claim** scale: 59 assets / bounded read probe only; cold c6/60 showed
  2 RAI timeouts; not capacity-certified for 3,000 assets/120 clients.
- **Do not claim** email is an approval workflow: real mailto, out-of-band;
  no tracking/approval/expiry.
- **Do not use an old run ID**; use the latest green run visible in the browser.

## 6. After recording

1. Watch once: ≤5:00, face visible at open/close, audio clear, no secrets, no
   overclaims, every cut feature still demonstrated.
3. File name e.g. `B01089121_DaLiu_CW2.mp4`; submit via Panopto/Blackboard per
   brief before **Wed 6 Jan 2027, 12:00 noon**; keep backup.
4. Complete AI-use declaration/comment truthfully; repeat in video.
5. Check no `E2E-*` leftover; gallery 51 wedding / 8 conference; 59 docs / 118 blobs.


## PDF report check (2026-12-27)

- `Download PDF report` button in the same detail (admin + client; published only).
- Pre-generate a real fallback sample for recording if needed: GET `/api/report?assetID=<51-aisle id>&eventID=evt-cw2-demo&lang=ga` → save `FrameHarbour-51-aisle-lights-report.pdf`; it is the same endpoint output. Not committed.
- Expected: status 200, `application/pdf`, 2,514,045 bytes, 2 pages, `/DCTDecode`; page 2 real Irish translation + key phrases/sentiment; draft → 403; no QnA/admin/audit/activity data.
- E2E checks PDF header/pages/image, real Irish + insights text (zlib), draft 403, UI success, client button; `E2E PASS — 31 checks`.
- Do not call it AI/audit/security report; no restore; original download unchanged; JPEG-only; published-only.

## PDF report prep (recording day)

- Function App settings show 6 KV refs; Key Vault 6 secrets; `report` function listed.
- If media read SAS expired (after 2027-01-21), refresh `media-read-sas` secret before recording; deadline is before expiry.
- Pre-open the real baseline PDF in a second window/tab as a fallback for the PDF beat; still click the live button first and wait for `PDF report generated…` if time allows.
