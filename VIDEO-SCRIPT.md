# CW2 video script — FrameHarbour (4:45–4:50 target; timing map to 4:55 ceiling)

**Target 4:45–4:50 · script timing map to 4:55 (ceiling) · hard stop 5:00.** Over 5:00 incurs a 10–20% mark reduction
(`guidance/cw2-detailed-guidance.txt:118`). Only the video is submitted. **All four advanced features are shown inside the
same live asset detail/Photo help, not on separate pages/slides; Azure Portal
shows the cloud resources as evidence; no separate advanced exhibit page.**

Optimised for 80+ descriptors: **Implementation 35% + Azure Resources 35% +
Advanced Features 20% + Video 10%**. Coverage matrix and Portal cheat sheet:
`AZURE-EVIDENCE-MAP.md`. Click setup: `VIDEO-RUNBOOK.md`. Current numbers:
**59 docs / 2 events / 118 blobs / 55 published + 3 draft + 1 archived; 7 metric
+ 1 KQL alerts; budget 20 CNY; **31-check E2E**; 20 QnA pairs; 6 Functions /
6 Key Vault refs; additive History trail (claimed actor, no restore) + PDF
report (server-built, published-only, JPEG-only).**

> **Recording order update (2026-12-28): use `RECORDING-SHEET.md` as the recording/editing script. The sheet counts ≈739 spoken words from SAY lines (the earlier 782 was an over-count of quoted cues); target remains 4:45–4:50.** DIPS temp delete is at 1:45–1:53 and open 51 + PDF at 1:53–2:02; total unchanged. This keeps PDF and the four advanced features on the same published 51.**

Legend: **[SCREEN]** what to show · **[SAY]** speak naturally, not verbatim ·
**[COVERS]** rubric evidence · `[CUT]` = drop first if behind time.

---

## 0:00–0:20 — Face + thesis (20s)  [COVERS: Video; Implementation framing]

**[SCREEN]** Camera on, face visible, clean background. No slides.

**[SAY]**
> “Hi, I’m Da Liu. FrameHarbour is a private multi-event gallery for
> photographers and their invited clients, built from my CW1 design. I’ll show
> one asset through all five CRUD endpoints on native Azure Logic Apps, four
> integrated advanced features, the Azure resources that combine them, and the
> limits I did not hide.”

---

## 0:20–0:44 — Architecture, code and five URIs (24s)  [COVERS: Implementation; Azure; teachable]

**[SCREEN]** `ARCHITECTURE.md` diagram / `URI-TABLE.md` with five URIs readable (use actual Logic App names from deployed-backend table; never show `?sig=`/SAS). Optional 2s brief code glimpse: `js/app.js` endpoint mapping:
`POST /assets`, `GET /assets?eventID=`, `GET /assets/{id}`, `PUT /assets/{id}`,
`DELETE /assets/{id}`. For ~5s show `js/app.js` endpoint calls or a native
workflow action name; no secrets.

**[SAY]**
> “The browser is static `$web`; these five URIs are five Consumption Logic Apps
> using native Blob and Cosmos connectors directly — no Function CRUD adapter.
> RAI takes `eventID`; RIPS, UIPS and DIPS take `X-Event-ID`, because `eventID`
> is the Cosmos partition key. DIPS deletes Blob first, document last.
> Functions add inspection, translation, insights and Q&A, not CRUD.”

**[COVERS]** resource combination; URI names/verbs; partition key; native
connectors; brief code explanation; DIPS ordering.

---

## 0:44–2:02 — One asset: create → retrieve → update → delete (78s) [ADVANCED #1 IS BORN HERE]  [COVERS: Implementation 35%; Azure CRUD; multi-event]

**[SCREEN]** Live site in fresh profile. Upload modal open.

### 0:44–1:12 — IUPS + auto-inspect (28s)
- Show current event label **“Uploading to Harbour Wedding - Belfast”**.
- Choose `tests/fixtures/test.jpg`; set custom name/caption; **Add files**.
- Show `POST /assets` **201** (brief Network/EVIDENCE); modal closes, new asset
  opens in lightbox; counts 51→52; show **320×200**.
- Temp asset will be deleted; never delete a seeded asset.

**[SAY]**
> “Create: the browser makes a 720-pixel preview and posts original plus preview.
> IUPS writes both Blobs and the Cosmos document, returning 201 with ETag and
> Location. **Advanced feature one — the inspector Function** — ran automatically
> and saved the real 320 by 200 dimensions.”

**[CUT]** network panel; just say “IUPS 201” as lightbox opens.

### 1:12–1:22 — RAI, status tabs, multi-event (10s)
- Close lightbox; show **51 photos · 43.9 MB · 51/51 inspected**; tabs
  **All 51 / Published 48 / Draft 2 / Archived 1**.
- Click **Draft** (two cards: `04-holding-hands.jpg`, `20-confetti-dance.jpg`);
  back to All; switch **Event** to **Harbour Design Summit 2026**:
  **8 photos**, tabs **8/7/1/0**, URL `?event=evt-cw2-conference`; switch back.
- [CUT] Archived click / `rings` search (say “seeded statuses make filters real;
  `rings` returns 3” only if time).

**[SAY]**
> “RAI returns 51 wedding docs; statuses 48/2/1; the same workflows serve eight
> conference photos in their own partition.”

### 1:22–1:45 — RIPS + UIPS + History (23s)
- Re-open temporary asset. Show detail fields/preview.
- Edit caption, append ` / rehearsal`; **Save**; show `PUT /assets/{id}` with
  `If-Match`, **200**, toast; caption updates on card.
- Open **History** in the same detail: `History (3)` — `v3 Edited` (caption diff),
  `v2 Inspector metadata` (width 0→320, height 0→200), `v1 Uploaded`; actor
  shows `Da Liu (claimed)`; point at the disclosure note. No separate page.
- [CUT] second save/restore — asset will be deleted. Do **not** claim
  "authenticated who" or "security audit"; say claimed actor, read-only, no restore.

**[SAY]**
> “RIPS uses the partition header. UIPS allowlists fields and If-Match makes
> updates optimistic: stale ETag → 412 reload. History: v1 upload, v2 inspector,
> v3 edit; server owns version and time; actor claimed — no login; admin-only,
> read-only, no restore.”

### 1:45–1:54 — PDF report export (9s)  [additive, non-AI; client-safe]
- Click **Download PDF report** in the same detail (admin + client button).
  Wait for `PDF report generated…`; cut to the downloaded PDF (or open the
  pre-generated real `FrameHarbour-51-aisle-lights-report.pdf` if the live wait
  runs long — it is the same endpoint output).
- Show **page 1**: event/caption, original JPEG photo, metadata cards.
  Show **page 2** briefly: real **Irish translation**, real **key phrases +
  sentiment**, provenance/boundaries. **No separate page in the app.**
- Do **not** call it AI/audit/security report; it is client-safe and contains no
  admin/audit/History data. Draft/archived are refused (403; button disabled).
- [CUT] page 2 full scroll if behind; keep button + page 1 + one sentence.

**[SAY]**
> “PDF report is server-built: RIPS canonical, original JPEG, real Irish
> translation and insights; additive, client-safe, not audit.”

### 1:54–2:02 — DIPS, cleanup, boundary (8s)
- **Delete**, confirm; `DELETE /assets/{id}` **204**; modal closes; counts return
  to **51**; no temp left; seeded 51 remain.

**[SAY]**
> “DIPS removes original, preview and document; gallery back to 51; only my temp
> upload. Its delete event stays in the activity trail, not browsable in the gallery.”

**[COVERS]** complete CRUD; ETag/allowlist/compensation/retry; clean test
discipline; no orphan data; **activity trail/versions with claimed actor,
admin-only, read-only/no restore** (not a security audit); **additive server-side
PDF report** (real RIPS + JPEG + Translator + Insights; published-only,
client-safe; not AI/audit).

---

## 2:02–2:46 — Azure resources: how they combine (44s)  [COVERS: Azure Resources 35%]

**[SCREEN]** Pre-opened tabs: resource group; Function App Identity + Key Vault
reference settings; Key Vault access policy; Monitor alert rules; Log Analytics
logs pre-run; Cost Management budget.

### 2:02–2:14 — RG inventory (12s)
> “One resource group: Storage, Cosmos, five Logic Apps and two connections;
> Function App, Translator, Language and Search; Key Vault, Log Analytics and
> App Insights. No dead resources.”

### 2:14–2:26 — Key Vault + managed identity (12s)
**[SCREEN]** Function App Identity (System assigned On); Configuration with
`TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY` = `@Microsoft.KeyVault(...)`; Key
Vault access policy for MI (get/list). Never open secret values.

> “The Function App has a system-assigned managed identity. Translator, Language
> and Q&A keys are Key Vault references, not plain settings; Functions read them
> through that identity — no key in code.”

### 2:26–2:38 — Logs → alerts → budget (12s)
**[SCREEN]** Alert rules (say eight); one KQL alert; Log Analytics logs; budget.

> “Function logs flow into Log Analytics; a KQL alert watches errors. With
> Function 5xx and latency, plus five Logic Apps alerts, that is eight alerts
> on one action group; a monthly budget watches cost.”

### 2:38–2:46 — Bridge (8s)
> “Four Azure services add value to the same asset — I’ll show them now.”

**[COVERS]** masterful synthesis; Key Vault/MI; diagnostics/KQL/8 alerts/budget;
causal chains.

---

## 2:46–3:48 — Four advanced features on the same asset (62s)  [ADVANCED — QUALITY TIER; COVERS: Advanced 20%]

Open **`51-aisle-lights.jpg`** (existing seeded asset): caption
`golden aisle lights glowing at dusk, not at once`, 2400×3600, 2.4 MB. **Frame this block as
expert integration: four Azure services on one selected asset, not four separate
demos.** Spoken signposts use **First / Second / Third / Fourth** (not
“firstly/secondly/thirdly/fourthly”); the screen/overlay may label each as
`Advanced #1–#4`.

### 2:46–2:56 — Inspector — Advanced #1 (10s)
> “**First, the Inspector:** the width and height came from the Function
> parsing the JPEG automatically after upload; Inspect image re-runs it and
> saves through UIPS.” [CUT] re-running Inspect.

### 2:56–3:07 — Translator — Advanced #2 (11s)
**[SCREEN]** Irish; **Translate**; translation appears (e.g. `soilse órga na pasáiste ag lonrú ag tráthnóna…`). **[Optional if ahead]** 2s Portal `frameharbour-translator-20261120` endpoint / Function `TRANSLATOR_ENDPOINT`+`TRANSLATOR_REGION`+KV ref; never open base as a webpage.
> “**Second, Translator:** server-side Azure AI Translator through a Function;
> Welsh, Irish, French or Spanish; the key never reaches the browser; Save persists
> through UIPS.” [CUT] Save.

### 3:07–3:19 — Language insights — Advanced #3 (12s)
**[SCREEN]** **Analyze caption**; chips `golden aisle lights`, `dusk`;
click one; filtered result; clear.
> “**Third, Language insights:** key phrases and sentiment from Azure AI
> Language; the chips are interactive — clicking one filters the gallery;
> sentiment is neutral at 82% confidence.” [CUT] click detail.

### 3:19–3:46 — Contextual Photo help QnA + Review delete + client view — Advanced #4 (27s)
**[SCREEN]** Scroll to Photo help; (optional 2s: `functions/qna/index.js` `verifyContext`) click **How do I download?** → filled answer
(`51-aisle-lights.jpg`, `2400×3600 px`, `2.4 MB`); **Download original** action
visible (don’t click; real download + card verified by E2E/real-mouse test).
Click **Edit caption** → action focuses `editCaption`; the actions row has **one**
Delete button. Click **Delete impact** → answer; click **Review delete** → the
**Review delete dialog** lists original/preview/Cosmos impact; click **Cancel**
→ **nothing is deleted**. Then Access → **Preview client view** (`?event=…&view=client`):
upload/edit/delete hidden; read-only File/Caption/Status; count 48.
**[OPTIONAL if ahead]** free-text edit caption → no action + italic read-only note.

> “**Fourth, Custom QnA — where it comes together.** 20 curated pairs, **not
> generative — deterministic and testable**. The **rule I’d teach**: never trust
> browser context — the Function **re-reads the asset via RIPS** and marks it
> verified only on an id and event match; forged context is ignored. Delete
> impact opens the **Review dialog**; **Cancel keeps the photo**. Client view
> suppresses mutations — presentation only, not authorisation.”

**[CUT]** client free-text answer or related-question chips to save 4–6s.
**Never cut** all four advanced features, QnA filled answer/action, **Review delete
(no automatic deletion)**, or client boundary sentence.

**[COVERS]** multiple advanced features; expert integration; value; curated/
context boundary; role-aware UI; teachable.

---

### 3:46–3:50 — Integration sentence (4s)

> “So this is not four separate advanced features: Inspector feeds metadata, insights feed
> search, QnA triggers real tasks. The **value is one asset journey** from upload
> to safe deletion — and the **reusable rule** is RIPS-verified metadata plus
> testable, curated help.”

**[COVERS]** Advanced “expertly integrated”; connects features back to core.

---

## 3:50–4:11 — CI/CD, browser E2E and reconciliation (21s)  [COVERS: Azure deployment/quality; Implementation]

**[SCREEN]** GitHub Actions latest green run (check Actions at record time; do not show a stale run ID):
build → deploy static → smoke → health → E2E step → reconciliation step green.
Then Azure DevOps pipeline latest green run **20261227.4** (build-only):
tasks succeeded, artifact `frameharbour-web` published. Optional 3s `E2E PASS — 31 checks` / `RECONCILE PASS`. No secrets/URLs.

**[SAY]**
> “A push tests and builds; GitHub Actions auto-deploys `$web` with a scoped SAS,
> runs health and thirty-one Chrome checks: Inspector, Translator, insights, QnA,
> axe, temp CRUD; then reconciles 59 docs to 118 Blobs. The brief's Azure DevOps
> build pipeline is also green, via a SHA-1 mirror. SAS because tenant OIDC is
> blocked; Functions are a manual zip because Kudu is unavailable.”

**[CUT]** zoom E2E log; show Azure DevOps Run green + artifact; keep auto-deploy,
Azure DevOps build-only (SHA-1 mirror; no deploy), gates, SAS/OIDC and backend
manual honesty.

---

## 4:11–4:38 — CW1 differences, limitations, focused reflection (27s)

**[COVERS: reflection; honesty; Video]**

> **Compliance:** History + PDF report are additive CW1→CW2 differences (classmate
> feedback). They do **not** replace the five endpoints, core four resources,
> required schema fields or UI main blocks; four AI advanced features are
> unchanged. Say the rationale on camera — CW2 brief requires differences explained.

**[SCREEN]** Camera or Access panel / final gallery.

**[SAY]**
> “Differences: browser previews; Functions, Key Vault and Log Analytics exceed
> Labs 1–6; second event, statuses, client view; and from classmate feedback a
> read-only History trail — claimed actor, no login, no restore — plus a
> server-side PDF report; additive CW2 changes. Photos are 59 licensed Unsplash photographs (event names fictional).
> Boundaries: no Entra/RBAC/owner;
> the read-only link is a capability plus UI client view, not server
> authorisation; backend manual; validation structural; events/staging open.
> Biggest lesson: calling a link ‘read-only’ without server enforcement is
> misleading — so I made it explicit. Next: Entra, APIM, short-lived SAS,
> server-side validation.”

**[CUT]** region clause/secondary gaps; keep identity boundary, licensed-photo disclosure,
focused lesson, next steps. Do not overrun.

---

## 4:38–4:55 — Close + AI acknowledgment (17s)  [COVERS: Video; face; integrity]

**[SCREEN]** Camera on, face visible; timer ≤4:55.

**[SAY]**
> “Five CRUD operations on native Logic Apps, four integrated advanced features,
> two events, Key Vault, eight alerts — with limits stated. I used AI tools for
> drafting and implementation support; I reviewed, tested and verified every
> claim live. Design and limitations are mine. Thank you.”

**[CUT]** shorter AI sentence. Use the true tools/usage; repeat in Blackboard
declaration.

---

## Cut order if running long (never exceed 5:00)

1. Budget detail / Log Analytics rows / individual alert names → say “eight
   alerts and a budget” on Alert rules.
2. Uptime workflow, test-notification caveat, load-probe detail.
3. Translator Save, insights click, Edit-caption focus, RAI rings search.
4. Region-policy clause, secondary CW1 differences.
5. E2E/reconcile log text → show green steps only.

**Never cut:** complete CRUD cycle; five URIs; all four advanced features;
resource group + Key Vault/MI + alerts; identity boundary; licensed-photo disclosure;
focused reflection; AI acknowledgment; face at open/close; ≤5:00.

## Hard reset before recording

- [ ] No `E2E-*`/temp assets; wedding 51 (48/2/1), conference 8 (7/1/0);
      59 docs, 118 blobs, `$web` 6.
- [ ] Latest CI green; E2E 31; reconciliation PASS; Key Vault refs + MI;
      translate/insights/qna 200; 8 alerts; budget; Log Analytics logs.
- [ ] Face, mic, 1080p, timer; clean browser; Portal tabs pre-opened; no
      `js/config.js`, `dev/tmp`, secrets or signed URLs.
- [ ] Two timed rehearsals; target 4:45–4:50 (script map to 4:55; hard stop 5:00); backup take.
