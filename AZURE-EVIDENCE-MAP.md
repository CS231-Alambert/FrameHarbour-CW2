# Azure evidence & 80+ video coverage map

Status: **2026-12-26**. Purpose: make every visible/spoken second in the 4:50
CW2 video earn evidence for the 80+ rubric descriptors; keep Azure-native proof,
CI/local verification and unimplemented roadmap items separate. Authoritative
current numbers: 59 docs / 2 events / 118 blobs / 55 published + 3 draft + 1
archived; 7 metric alerts + 1 KQL alert; 8 alerts; budget 20; latest green CI
`51971034303`; uptime dispatch `51943717706`.

> Only the video is submitted. Architecture, docs and the live system support
> the video; they do not replace showing the evidence. Target **4:45–4:50** (script map to 4:55 ceiling),
> hard stop **5:00** (guidance: over 5 minutes = 10–20% mark reduction).

---

## 1. What is genuinely Azure, what is CI/local, what is missing

| B item | Azure manifestation | Portal / Azure proof | Honest boundary / do not claim |
|---|---|---|---|
| **B1 Entra ID / RBAC / owner / login** | **None user-facing** | Only Function App **system-assigned Managed Identity** (service identity for Key Vault), not Entra user login; no app registration, no user role assignment | CW1 explicitly excluded identity (Labs 1–6 no identity service); tenant refused app registration/OIDC. Client view is UI-only; `userID/userName` = metadata (`B01089121` / `Da Liu`), not authenticated owner; mailto is out-of-band. **Never call client view secure/authorised.** |
| **B2 CI/CD / backend deploy / staging** | Front-end: GitHub Actions → **Azure Storage `$web`** via scoped SAS. Functions: **manual `az functionapp deployment source config-zip`** → `frameharbourfunc20261120/function-releases/<release>.zip` + `WEBSITE_RUN_FROM_PACKAGE`; 6 handlers 200. Backend CI attempt failed (Kudu 401, publish creds REDACTED; OIDC refused) | GitHub Actions run steps; Storage `$web` 6 objects; Function App Overview/Configuration; release zips in backing storage; raw Key Vault references in app settings | GitHub Actions is **not Azure**; Functions are manually deployed, not CD; Logic Apps/Key Vault/MI/alerts/budget are manual bootstrap (generator + scripts/docs); no staging/approval/rollback; `AZURE_FUNCTIONAPP_PUBLISH_PROFILE` secret deleted as unusable. |
| **B3 load / scale** | Azure Logic Apps RAI/RIPS are the targets; no Azure Load Testing resource | Logic Apps run history / App Insights traffic; cold burst timeouts visible in client log | Probe is local/Node read-only: warm c3/36 = 36/36, 5.4 req/s, p50 510ms, p95 753ms; cold c6/60 = 58/60, 2 RAI timeouts (10.6s, 45s), 1.2 req/s. **Not capacity certification**; no 3,000-asset/120-client soak; UI still full-list per event. |
| **B4 observability / cost** | **Azure-native:** 7 metric alerts (5 Logic Apps `RunsFailed` + Function `Http5xx` + Function `HttpResponseTime`), 1 KQL scheduled-query alert (`frameharbour-fn-errors-log`), action group `frameharbour-alerts`, Log Analytics workspace `frameharbour-logs-20261226` + Function diagnostic setting `frameharbour-fn-logs`, Application Insights, monthly budget `frameharbour-monthly-budget` (20; 80% actual / 100% forecast) | Monitor → Alert rules (8), Action groups; Log Analytics → Logs (`FunctionAppLogs`; 135 rows verified in 60m); Function App → Diagnostic settings; Cost Management → Budgets | Budget: 20 CNY/month; at audit currentSpend 1.48 CNY (CLI), ~7.4%, 80%/100% alerts; Cost Management UI showed current cost unavailable; `az monitor action-group test-notifications` blocked by `(Conflict) Free subscription not supported` — **no test email sent**; KQL alert is `FunctionAppLogs Level=Error`, not strict HTTP 5xx-only; no Azure availability webtest/SLO dashboard/on-call; uptime is GitHub Actions, not Azure Monitor. |
| **B5 reconciliation** | **GitHub Actions** Node reads Azure RAI + Storage media via read+list `MEDIA_AUDIT_SAS`; no Azure resource/Job | CI log `RECONCILE PASS`; Storage `media` 118 blobs; Cosmos 59 docs, 2 partitions; 0 missing / 0 unreferenced | Read-only script in CI, not Azure-native reconciliation; no auto-repair; no idempotency key/outbox/transaction; cross-store crash window remains. |
| **B6 input security** | **None added** | None | Native multipart byte-inspection probe failed (502) and was deleted; no server-side JPEG magic/decode/malware scanning; direct IUPS still accepts non-JPEG bytes; browser checks MIME/extension/20MB. Needs upload proxy/APIM/Function gateway + validator/Defender for Storage; not done. |
| **B7 events / retention / compliance** | **None added** | Cosmos has 2 event partitions only | Multi-event = config `events[]` + 2 real partitions; no `events` container/ownership/membership, consent, retention/erasure/export, audit log; demo photos only; no DPA/privacy notice. Not done. |
| **B8 tests / accessibility** | GitHub Actions Chrome-CDP E2E against live Azure site/APIs + axe-core 4.10.2; no Azure Test Plans/Load Testing | CI log: 29 checks, axe admin gallery + detail/History/Review/client 0 WCAG A/AA violations; Function calls produce Log Analytics `FunctionAppLogs` | Tests run in GitHub/local; Azure is the target; axe admin/detail/History/Review/client; contact/download manual only; only Chrome/Edge headless; no Firefox/Safari, security/pen-test, chaos, coverage. |
| **B9 advanced features** | **Strong Azure-native:** Functions (`inspect`, `translate`, `insights`, `qna`, `activity`, `report`), Azure AI Translator, Azure AI Language, Azure AI Search, Key Vault + MI; integrated with Blob/Cosmos/UIPS. **QnA context is now server-verified through RIPS** (`verified:true`, canonical metadata; forged browser context ignored); E2E covers Inspector auto, Translator, insights and QnA (29 checks) | Function App endpoints; Translator/Language/Search resources; Key Vault references + MI (`translator-key`, `language-key`, `qna-key`, `rips-url`, `cosmos-key`); live responses; meta `asset verified via RIPS` | QnA is curated 20 pairs, not generative; if RIPS is unavailable it falls back to sanitised browser context (`verified:false`); insights English; no batch translate; Functions anonymous. Show all 4 working on the same asset, not as a list. |
| **B10 docs / teachability** | No Azure resource | Docs, architecture, evidence, scripts | `architecture/*.puml` remain design snapshot; current proof is `ARCHITECTURE.md` + docs. Video must use current numbers; not old run IDs. |
| **B11 CDN / DR / lifecycle** | Budget + Key Vault recovery (90d) + expiring SAS (read 2027-01-21; deploy/audit 2027-06-30); uptime is GitHub Actions | Cost Management budget; Key Vault/Storage settings | No Front Door/CDN/custom domain, multi-region/backup DR, auto-teardown; rotation/cleanup manual. Don't claim high availability/DR. |

---

## 2. 80+ rubric → mandatory video proof

| Criterion | 80+ descriptor key words | Mandatory on-screen proof | Mandatory spoken explanation | Where |
|---|---|---|---|---|
| **Implementation 35%** | exceptional / innovative; all components expertly integrated & functional; teachable | One asset: upload → auto-inspect → RAI/tabs/event switch → RIPS/edit/save → delete; temp asset only, gallery restored; multi-event/status/client view; Key Vault/MI; E2E/reconciliation | “Native Logic Apps own the five CRUD endpoints; Functions only enrich; ETag/If-Match + allowlist + compensation + retryable delete; one asset goes end-to-end; no mock.” Explain why each boundary exists | 0:00–0:20, 0:20–2:12, 3:47–4:07 |
| **Use of Azure Resources 35%** | masterful use; flawless deployment & integration; how resources combine; teachable | Resource group: Storage, Cosmos, 5 Logic Apps, 2 connections, Function App, Translator, Language, Search, Key Vault, Log Analytics, alerts; Function MI + Key Vault refs; Log Analytics/KQL; 8 alerts; budget; GitHub Actions + `$web` + health/E2E/reconcile | “Resources combine through a closed loop: `$web` → Logic Apps → Blob+Cosmos; upload → auto-inspect; Functions read keys via MI/Key Vault; diagnostics → Log Analytics → KQL alert → action group; budget; CI deploys/gates.” Name URIs and show native connector actions | 0:20–0:50, 2:12–2:57, 3:47–4:07 |
| **Advanced Features 20%** | multiple; integrated at expert level; significant value; teachable | 4 demos: auto/manual inspect (`320×200`); translate Welsh; insights `golden aisle lights`/`Demo`/`dusk`; contextual Photo help with `Download original` / `Edit caption` action, meta `asset verified via RIPS`, then client view read-only QnA | “Inspector is automatic after upload; Translator/Language/QnA are server-side Functions; QnA **re-verifies the selected asset through RIPS**, fills canonical metadata and links to a task; client view gates mutating actions; 20 curated pairs, not generative.” | 2:55–3:43 |
| **Video 10%** | exemplary/publishable/teachable; structured; reflection | Face at open + close; clean desktop; clear audio; timer; every section shown, no dead air | Clear roadmap; why choices; honest limitations; focused reflection; AI acknowledgment | Whole 4:50; reflection 4:07–4:35; close 4:35–4:50 |

**Advanced = 62s (quality-tier focus):** the block is framed as one quality layer on a single selected asset — Inspector → Translator → Language insights → contextual QnA with RIPS verification, actions and client gating → one integration sentence. See `ADVANCED-FEATURES.md`.

**Coverage rule:** every 80+ phrase must have both a **visible** artifact and a
**spoken** causal explanation. A resource shown silently only earns “used”; not
“masterful/integrated”. A sentence without visible proof earns nothing.

---

## 3. Azure one-liners to say while showing Portal (B-roll)

1. **CRUD chain (0:20–0:50)**  
   “`$web` calls five native Logic Apps; they use the Blob and Cosmos connectors
   directly — no Function CRUD adapter. RAI is `/assets?eventID=`, RIPS/UIPS/DIPS
   use `X-Event-ID`; `eventID` is the Cosmos partition key and now real across two
   events.”
2. **Secrets chain (2:27–2:39)**  
   “Function App has a system-assigned managed identity; Translator, Language
   and QnA keys are Key Vault references, not plain settings. The Functions read
   them through that identity; translate/insights/QnA all return 200.”
3. **Observability chain (2:39–2:52)**  
   “Function logs go through diagnostic settings into this Log Analytics
   workspace; one KQL alert watches FunctionAppLogs errors. Together with
   Function Http5xx/latency and five Logic Apps failure-spike alerts, that is
   eight alerts on one action group. A monthly budget watches spend. Azure
   Monitor is wired to the same resources the app uses.”
4. **CI chain (3:47–4:07)**  
   “A push runs tests, builds, auto-deploys to `$web` with a scoped expiring
   SAS, smoke-checks the live HTML, runs per-event health, then a 29-check real
   Chrome E2E with axe WCAG checks and a temp upload→edit→delete that cleans up,
   then a read-only reconciliation of 59 docs against 118 blobs. I use the SAS
   because the student tenant blocks Entra app registration/OIDC.”
5. **Advanced chain (2:57–3:47)**  
   “These are four real Azure services, but they are not separate demos:
   Inspector runs automatically after upload; Translator and Language enrich the
   same caption; QnA uses the selected photo's current metadata and can trigger
   the matching task. The client view shows the same Photo help but suppresses
   mutating actions.”

---

## 4. Pre-record Portal / CI cheat sheet (safe, read-only)

Open/prepare these, do **not** type secrets or show values:

- **Resource group** `frameharbour-cw2-rg` → Overview / resource list.  
  Safe: names/type/region; show one group with all resources. Hide tags/values if any.
- **Function App** `frameharbour-inspect-20261120` → **Identity** (System assigned
  On, principal ID); **Configuration → Application settings**: only the three
  `@Microsoft.KeyVault(...)` lines. Do not scroll past to connection strings or
  `AzureWebJobsStorage` values.
- **Key Vault** `frameharbour-kv-20261226` → **Secrets** (names only; never open
  a secret value); **Access policies** (MI get/list).
- **Monitor → Alerts → Alert rules**: show list (8) and optionally one KQL alert
  (`frameharbour-fn-errors-log`) + one metric (`frameharbour-fn-5xx`); action group
  `frameharbour-alerts`.
- **Log Analytics workspaces → `frameharbour-logs-20261226` → Logs**: pre-run
  `FunctionAppLogs | where TimeGenerated > ago(1h) | order by TimeGenerated desc | take 20`
  and leave result open; do not wait for a query on camera unless quick.
  Alternative: pre-open saved result. Do not show Function keys/secrets in logs.
- **Cost Management → Budgets**: `frameharbour-monthly-budget`; amount 20,
  notifications 80/100. Do not state currency as verified.
- **Storage** `frameharbour20261120` → `media` container: 59 originals + 59
  previews in two event prefixes; `$web` has 6 files. Avoid opening SAS-bearing
  URLs/properties.
- **Cosmos** `frameharbour-cosmos-jp-20261120` → `frameharbour` → `assets`: Data
  Explorer; 59 docs / two `eventID` partitions. Do not open Keys.
- **GitHub Actions** run `51971034303` (or current latest): E2E step green,
  reconciliation step green; `E2E PASS — 29 checks`; `RECONCILE PASS`.
  GitHub is not Azure; say “GitHub Actions deploys to Azure and runs these gates.”
- **Uptime workflow** `51943717706` optional; it is GitHub-scheduled, not Azure
  Monitor availability test.
- **Do not open**: `js/config.js`, `infra/00-variables.ps1`, `dev/tmp`, GitHub
  secrets, Kudu, Function/KV/Cosmos/Storage keys, trigger URLs with `?sig=`,
  `MEDIA_AUDIT_SAS`, `$web` SAS, `AZURE_WEB_DEPLOY_SAS`, `WEBSITE_RUN_FROM_PACKAGE`.

---

## 5. B-round coverage inside 4:50 (max rubric per second)

| B-round item | Screen time | What to show/say | Rubric payoff |
|---|---|---|---|
| Key Vault + MI + Key Vault references | ~12s in Azure block | Function Identity + 6 KV ref lines (includes `RIPS_GET_URL`, `COSMOS_KEY`, `MEDIA_READ_SAS`); Key Vault access policy | Azure 35% “how resources combine”; production credibility |
| 8 alerts + Log Analytics + KQL | ~13s | Alert rules list / one KQL alert; Log Analytics logs open | Azure 35% monitoring/observability; teachable causal chain |
| Budget | ~3s in same block | Cost Management budget name/80-100 notifications | Azure 35% cost guard; not a separate rubric line |
| CI E2E 14 + axe + reconciliation | ~15s | Latest run steps; E2E and reconciliation green; one clause for axe | Implementation 35% + Azure “flawless deployment”; quality evidence |
| Function manual deploy (host-first zip) | ~5s in limitations/reflection or CI | “Backend CI is blocked; I use a host-first deterministic zip script; all six handlers verified 200.” | Honest reflection; prevents “flawless” overclaim; teachable |
| Load probe finding (cold 58/60, 2 timeouts) | ~3s in limitations | “Bounded probe only; cold/6-concurrency RAI showed two timeouts; not capacity-certified.” | Reflection/limitations; avoids overclaiming scale |
| Uptime workflow, budget notification/test failure | **Cut / optional** | Mention only as one clause if needed; not essential for rubric | Avoid clutter; honest if asked |
| Entra/RBAC, binary validation, events/retention, staging, CDN/DR | **Spoken limitation only** | “Not implemented/blocked: identity, backend CI, server-side binary validation, events/retention, staging/CDN/DR; roadmap in PRODUCTION-ROADMAP.” | Reflection 80+; no fake claims; don’t spend screen time |

---

## 6. Coverage maximization rules

1. **Never sacrifice full CRUD, URIs, 4 advanced features, or face/audio** for
   B-round extras. Rubric weights: Implementation+Azure+Advanced = 90%.
2. **Show causal chains, not inventory**: one resource relation per sentence
   (“Key Vault ref → MI → Function”, “diagnostic → workspace → KQL → action
   group”, “upload → Blob → Cosmos → inspect → UIPS”).
3. **QnA verification is a depth differentiator**: show `asset verified via RIPS`; say forged browser context is ignored; fallback unverified if RIPS unavailable.
4. **One-sentence limitation per gap**, not a lecture: identity, backend CI,
   server-side validation, events/retention, staging/CDN/DR, demo data.
5. **Cut in this order if over time**: uptime → budget detail → individual alert
   names (say “eight alerts”) → Log Analytics query rows → Translator save →
   insights sentiment detail → region policy clause → CW1 secondary differences.
   Never cut: full CRUD, 4 advanced demos, URIs, resource group, Key Vault/MI,
   reflection, AI acknowledgment, face at open/close.
6. **Do not claim**: secure client view/auth, Entra/RBAC, server-side JPEG
   validation, events/retention compliance, CDN/DR, capacity certification, test
   email receipt, or “all B completed”. Say “implemented”, “blocked at tenant”,
   or “not done / production roadmap” precisely.

---

## 7. Mapping to the final score

- **Implementation 35%**: live full CRUD + auto-inspect + ETag/allowlist/
  compensation + multi-event/status + client view + 29-check E2E/CI evidence;
  gaps: stock demo data, no identity, backend not CI-deployed, no server-side
  binary validation.
- **Azure Resources 35%**: strongest area — 5 Logic Apps/native connectors,
  Blob/Cosmos, Functions, Translator, Language, Search, Key Vault/MI,
  Log Analytics/KQL, 8 alerts, budget, storage static site, App Insights,
  GitHub Actions deploy/gates. Gaps: manual backend deploy/no IaC/staging,
  static read SAS/OIDC fallback, no CDN/DR.
- **Advanced 20%**: four features working on same asset; contextual QnA +
  actions + client gating is the strongest “expert integration” claim; depth is
  lab-grade; QnA is curated but its selected-asset context is now server-verified through RIPS (forged context ignored; fallback unverified).
- **Video 10%**: target 4:45–4:50 (hard stop 5:00); face/clear audio, roadmap, causal
  explanations, honest focused reflection, AI acknowledgment; over 5:00 loses
  10–20%.
- **Realistic outcome (non-official estimate)**: if this script is executed
  cleanly and the latest live state is used — **~78–84 overall, 80+ plausible
  but not guaranteed**; weak video/evidence misses → ~68–76; no video → not
  submitted. Do not trade recording time for more B-round features.


## Activity trail / History evidence (Option A, 2026-12-27)

- Cosmos `activity` container (`/assetID`), 5th Function `/api/activity`; Key Vault
  secret `cosmos-key`, 5th KV ref `COSMOS_KEY`; Function App Overview shows 5
  HTTP functions (`inspect, translate, insights, qna, activity`).
- Admin detail inline `<details id="historyPanel">` (no new page); versions
  `v1 Uploaded → v2 Inspector metadata → v3 Edited → v4 Status changed → v5
  Deleted`; server version/time/diff; actor claimed; read-only/no restore;
  client view hides it (UI-only). Not a security audit.
- E2E now **29 checks** (History a11y 0; upload+inspect; edit+status; delete v5;
  client hidden); `tests/activity.test.mjs` in local/CI. Baseline 51/8; activity
  events from E2E temp assets remain after DIPS temp cleanup (audit artifacts).
- Budget confirmation: 20 CNY/month; currentSpend 1.48 CNY at audit; forecast
  field null; ~7.4% used; 80/100% notifications configured.


## PDF report evidence (additive report export, 2026-12-27)

- New `/api/report` (6th Function) + `pdf-lib` dependency packed in Functions zip (~2.8 MB, 528 files); **6 KV refs** incl. `MEDIA_READ_SAS`/secret `media-read-sas` (expires 2027-01-21); no new Azure resource.
- **Live report** `51-aisle-lights.jpg`: 200 `application/pdf`, **2,513,978 bytes**, 2 pages, `/DCTDecode` original JPEG, filename `FrameHarbour-51-aisle-lights-report.pdf`.
- PDF text stream (zlib): real Irish `Taispeántas · Soilse an aisle órga ag lonrú ag luí na gréine`; real key phrases `golden aisle lights`, `Demo`, `dusk`; `Sentiment: neutral · positive 5% / neutral 93% / negative 1%`; no unavailable placeholder.
- **Draft** `04-holding-hands.jpg` → 403, no PDF; bad asset → 404; **published-only**; client-safe (no admin/activity/audit data); JPEG-only; no QnA/restore.
- **E2E 29 checks PASS**; PDF button visible + working admin+client; axe 0; hygiene 0/0/0. Video PDF beat `1:45–1:54`; 776 spoken words; target 4:45–4:50 (map 4:55; tight; rehearse).
