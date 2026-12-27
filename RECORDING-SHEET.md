# FrameHarbour CW2 — recording sheet (link → click → see → say)

Updated 2026-12-28. **≈739 spoken words (counted from the SAY lines). Target 4:45–4:50; timing map to 4:55; hard stop 5:00.**
This is the recording/editing version of `VIDEO-SCRIPT.md`. It matches the 23 tabs
already open in the two Edge windows. The one order change: **delete the temp asset
first, then open 51 and generate the PDF on 51**, so PDF and the four advanced
features all use the same published seeded asset; total CRUD time is unchanged.

**Is this format feasible?** Yes. Record each clip separately (screen actions;
voice can be live or recorded separately), then join in editor order. Use own voice
and own face; do not use an AI voice/avatar. AI coding support is disclosed in the
closing clip and in the declaration. Keep the open/close camera shots and the
AI acknowledgment; the rest can be screen clips plus voiceover.

**Editing rule:** 19 clips; cut waits (PDF generation, upload progress) and tab
switches only. Leave 0.3–0.5s handles. Do not cut count changes (51→52→51),
History counts, QnA filled answer/Review delete, or client-view boundaries.
If you speak slower than ~160 wpm, use the CUT list; 739 words at 150 wpm is
about 4:56 before pauses/actions, which is too tight. Rehearse once with a timer
and aim for 4:45–4:50.

---

## Before you hit record

- [ ] **51 caption:** it is currently `golden aisle lights glowing at dusk, not at once` (test edit residue). Preferred: edit it to `Golden aisle lights glowing at dusk` in admin before recording, then re-open 51/PDF. If you leave it, do **not** read “not at once” and avoid a caption close-up. Do not show 51 History in the baseline.
- [ ] **Demo window tab 2 (conference)** must be admin, not client: navigate to
      `https://frameharbour20261120.z7.web.core.windows.net/?event=evt-cw2-conference`
      (remove `&view=client`); expect 8 photos / tabs 8,7,1,0.
- [ ] Click the Demo window first; if any tab is a blank blue screen, press **F5**
      (Edge sleeping tab). Wait until the app header and 51 cards are visible.
- [ ] Check counts: Wedding **51 / 43.9 MB / 51/51 inspected**, tabs **All 51 / Published 48 / Draft 2 / Archived 1**.
- [ ] GitHub Actions tab = latest green run; Azure DevOps tab = **Run 20261227.4
      succeeded** (NOT buildId=1). Do not open Pipelines run list.
- [ ] Portal tabs: use the list below; Alert rules shows **8/8 Enabled**; Budget
      shows **frameharbour-monthly-budget**, 20 CNY. Close optional heavy tabs
      (Translator/Language/Search/Cosmos/App Insights) if Edge is slow; keep the
      core tabs.
- [ ] Never show: `js/config.js`, `infra/00-variables.ps1`, `dev/tmp`, keys,
      secrets, signed URLs/`?sig=`, Kudu, GitHub secrets, Run 1.
- [ ] Test fixture: `D:\CourseWork\CloudNativeDevelopment\cw2-frameharbour\tests\fixtures\test.jpg`.
      No `E2E-*` or temp assets in the gallery before you start.

## Window / tab map (already open)

**Window A — Demo (7 tabs):**

| # | Link / page | Used in |
|---|---|---|
| A0 | [Live admin](https://frameharbour20261120.z7.web.core.windows.net/) | Clips 03–07, 12–16 |
| A1 | [Client view](https://frameharbour20261120.z7.web.core.windows.net/?view=client) | Clip 16 |
| A2 | [Conference admin](https://frameharbour20261120.z7.web.core.windows.net/?event=evt-cw2-conference) | Clip 04 |
| A3 | [ARCHITECTURE.md](https://github.com/CS231-Alambert/FrameHarbour-CW2/blob/main/ARCHITECTURE.md) | Clip 02 |
| A4 | [URI-TABLE.md](https://github.com/CS231-Alambert/FrameHarbour-CW2/blob/main/URI-TABLE.md) | Clip 02 |
| A5 | [GitHub Actions run #100](https://github.com/CS231-Alambert/FrameHarbour-CW2/actions/runs/52145021887) | Clip 17 |
| A6 | [Azure DevOps Run 20261227.4](https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2/_build/results?buildId=4&view=results) | Clip 17 |

**Window B — Azure Portal (16 tabs):** Click tab by position (Edge tab strip is
truncated, so use position or the first unique word in the tooltip).

| # | Page (already loaded) | Used in |
|---|---|---|
| B0 | Resource group `frameharbour-cw2-rg` → Overview (28 resources) | Clip 08 |
| B1 | Storage `frameharbour20261120` → Containers | optional/evidence |
| B2 | Cosmos `frameharbour-cosmos-jp-20261120` → Data Explorer (`activity`, `assets`) | optional/evidence |
| B3 | Logic App `frameharbour-native-iups` | optional/evidence |
| B4 | Function App → **Identity** (`/msi`) — System assigned **On** | Clip 09 |
| B5 | Function App → **Environment variables → App settings** (KV refs) | Clip 09 |
| B6 | Function App → Overview/Functions — 6 enabled | optional/evidence |
| B7 | Key Vault → Secrets (6 names) | optional/evidence |
| B8 | Key Vault → **Access policies** (MI List, Get) | Clip 09 |
| B9 | Monitor → **Alert rules** (8/8 Enabled) | Clip 10 |
| B10 | Log Analytics → Logs (paste KQL if using) | Clip 10 optional |
| B11 | Budget `frameharbour-monthly-budget` (20 CNY; current 7.511; forecast 7.645) | Clip 10 optional |
| B12 | Translator `frameharbour-translator-20261120` | optional |
| B13–B15 | Language / Search / App Insights | optional (not in main script) |

> **Portal navigation note:** old “Application settings” is now **Environment
> variables → App settings**. Identity is the `/msi` blade. Access policies is
> B8. Do not revisit old Alerts/budget URLs: the generic alerts URL crashed once;
> B9 is the working Alert rules page. Budget at billing-account scope showed no
> budgets; B11 is the subscription-scope resource and is correct.
> Logs (B10) does **not** have the query pre-filled; if you show it, paste:
> `FunctionAppLogs | where TimeGenerated > ago(1h) | order by TimeGenerated desc | take 20`.

---

## Timeline at a glance

| Clip | Time | Seconds | What | Link / window | Priority |
|---|---|---|---|---|---|
| 01 | 0:00–0:20 | 20 | Face + thesis | Camera | MUST |
| 02 | 0:20–0:44 | 24 | Architecture + five URIs | A3 → A4 | MUST |
| 03 | 0:44–1:12 | 28 | Upload → auto-inspect (IUPS + advanced #1 born) | A0 | MUST |
| 04 | 1:12–1:22 | 10 | RAI status tabs + second event | A0 → A2 → A0 | MUST |
| 05 | 1:22–1:45 | 23 | Reopen temp: RIPS, edit via UIPS, History | A0 | MUST (History detail optional) |
| 06 | 1:45–1:53 | 8 | DIPS delete temp; back to 51 | A0 | MUST |
| 07 | 1:53–2:02 | 9 | Open 51; PDF report page 1 + page 2 | A0 | MUST (page 2 optional) |
| 08 | 2:02–2:14 | 12 | Portal RG inventory | B0 | MUST |
| 09 | 2:14–2:26 | 12 | Function Identity + KV refs + KV access policy | B4 → B5 → B8 | MUST |
| 10 | 2:26–2:38 | 12 | Alert rules 8; Logs; Budget | B9 → B10? → B11? | MUST (Logs/Budget optional) |
| 11 | 2:38–2:46 | 8 | Bridge to advanced | A0 | Optional bridge (keep 4s if tight) |
| 12 | 2:46–2:56 | 10 | 51 Inspector — Advanced #1 | A0 | MUST |
| 13 | 2:56–3:07 | 11 | Translator → Irish — Advanced #2 | A0 | MUST |
| 14 | 3:07–3:19 | 12 | Language insights — Advanced #3 | A0 | MUST |
| 15 | 3:19–3:46 | 27 | Photo help QnA + Review delete + client view — Advanced #4 | A0 → A1 → A0 | MUST |
| 16 | 3:46–3:50 | 4 | Integration sentence | A0 | MUST |
| 17 | 3:50–4:11 | 21 | GitHub Actions green + Azure DevOps Run 4 | A5 → A6 | MUST |
| 18 | 4:11–4:38 | 27 | Differences, limits, lesson | Camera / A0 Access | MUST |
| 19 | 4:38–4:55 | 17 | Close + AI acknowledgment | Camera | MUST |

Total 295s = 4:55 map. Aim 4:45–4:50 by speaking briskly/trimming optional bits;
hard stop 5:00. Each clip is independently recordable. “A0” = live admin tab.

---

## Shot script

### Clip 01 — 0:00–0:20 — Face + thesis (20s, MUST)
**LINK / SCREEN:** Camera on, face visible, clean background. No slides.
**SAY:**
> “Hi, I’m Da Liu. FrameHarbour is a private multi-event gallery for photographers and their invited clients, built from my CW1 design. I’ll show one asset through all five CRUD endpoints on native Azure Logic Apps, four integrated advanced features, the Azure resources that combine them, and the limits I did not hide.”

**RECORD:** record this camera clip separately; do not use AI face/voice. Leave 0.5s head/tail.

### Clip 02 — 0:20–0:44 — Architecture + five URIs (24s, MUST)
**LINK:** Window A tab **A3** [ARCHITECTURE.md](https://github.com/CS231-Alambert/FrameHarbour-CW2/blob/main/ARCHITECTURE.md) → click tab **A4** [URI-TABLE.md](https://github.com/CS231-Alambert/FrameHarbour-CW2/blob/main/URI-TABLE.md).
**CLICK / SEE:** Show the architecture diagram/brief; then the URI table with five REST URIs readable: `POST /assets`, `GET /assets?eventID=`, `GET /assets/{id}`, `PUT /assets/{id}`, `DELETE /assets/{id}`. Never show a `?sig=`/SAS line. Do not open code unless you have 2 spare seconds.
**SAY:**
> “The browser is static `$web`; these five URIs are five Consumption Logic Apps using native Blob and Cosmos connectors directly — no Function CRUD adapter. RAI takes `eventID`; RIPS, UIPS and DIPS take `X-Event-ID`, because `eventID` is the Cosmos partition key. DIPS deletes Blob first, document last. Functions add inspection, translation, insights and Q&A, not CRUD.”

**CUT:** code glimpse; keep five URI names/verbs, partition header, DIPS order.
**RECORD TIP:** record this as a separate screen clip or a still insert; no mouse movement during the two lines.

### Clip 03 — 0:44–1:12 — Create: upload → auto-inspect (28s, MUST; ADVANCED #1 born here)
**LINK:** Window A tab **A0** [Live admin](https://frameharbour20261120.z7.web.core.windows.net/).
**CLICK / SEE:**
1. Click **Upload photos** (hero). Modal opens, heading “Upload photos”; event label “Uploading to Harbour Wedding - Belfast”.
2. Click **Choose JPEG files** → select `tests\fixtures\test.jpg`.
3. Set **File name** `rehearsal-upload.jpg`; **Caption** `Rehearsal upload`; click **Add files**.
4. Wait for upload + auto-inspect. Expect the new temp asset opens in the lightbox/detail; counts **51 → 52**; inspector result **320×200** (auto, saved); no need to click Inspect again.
**SAY:**
> “Create: the browser makes a 720-pixel preview and posts original plus preview. IUPS writes both Blobs and the Cosmos document, returning 201 with ETag and Location. **Advanced feature one — the inspector Function** — ran automatically and saved the real 320 by 200 dimensions.”

**CUT:** Network panel; just say “IUPS 201”. Keep 51→52 and 320×200 visible.
**RECORD TIP:** separate this clip; cut the upload wait; keep the moment the count changes and 320×200 appears.

### Clip 04 — 1:12–1:22 — RAI, status tabs, second event (10s, MUST)
**LINK:** A0 → Window A tab **A2** [Conference admin](https://frameharbour20261120.z7.web.core.windows.net/?event=evt-cw2-conference) → back to **A0**.
**CLICK / SEE:** Close lightbox (**× / Close dialog**). Gallery 52 (temporary) / tabs **All / Published 48 / Draft 2 / Archived 1**. Click **Draft** to show `04-holding-hands.jpg`, `20-confetti-dance.jpg`; back **All**. Switch **Event** to **Harbour Design Summit 2026** (A2): **8 photos**, tabs **8 / 7 / 1 / 0**; then back to wedding A0.
**SAY:**
> “RAI returns 51 wedding docs; statuses 48/2/1; the same workflows serve eight conference photos in their own partition.”

**CUT:** Archived click, search `rings`; keep event switch and 8/7/1/0; keep count/tabs evidence.
**RECORD TIP:** if A2 currently says `view=client` in the URL, replace it with the admin URL above first.

### Clip 05 — 1:22–1:45 — RIPS + UIPS + History on temp (23s, MUST)
**LINK:** Window A tab **A0** (back to wedding, All; temp asset is the newest first card, or search `rehearsal-upload`).
**CLICK / SEE:** Open temp asset detail. Fields show `rehearsal-upload.jpg`, `Rehearsal upload`, 320×200. In **Caption**, append ` / rehearsal`; click **Save** → caption updates; toast. Open **History** (same detail, admin-only):
- `History (3)`: **v3 Edited** (caption diff), **v2 Inspector metadata** (width 0→320, height 0→200), **v1 Uploaded**; actor **Da Liu (claimed)**; disclosure “read-only / no restore; claimed actor”.
**SAY:**
> “RIPS uses the partition header. UIPS allowlists fields and If-Match makes updates optimistic: stale ETag → 412 reload. History: v1 upload, v2 inspector, v3 edit; server owns version and time; actor claimed — no login; admin-only, read-only, no restore.”

**CUT:** History detail expansion / second save; keep History count + one version + claimed/no-restore sentence. Do not claim authenticated who or security audit.
**RECORD TIP:** do not inspect 51’s History; that baseline has old test snapshots.

### Clip 06 — 1:45–1:53 — DIPS delete temp (8s, MUST)
**LINK:** Window A tab **A0**, same temp detail.
**CLICK / SEE:** Click **Delete** → **Review delete** dialog (lists photo, original Blob, 720px preview, Cosmos record; “cannot be undone”) → click **Delete permanently**. Wait for close; count **52 → 51**; temp gone; wedding 51 / 48/2/1 remains. Say the delete event remains in the activity trail (not browsable in gallery).
**SAY:**
> “DIPS removes original, preview and document; gallery back to 51; only my temp upload. Its delete event stays in the activity trail, not browsable in the gallery.”

**RECORD TIP:** Keep the `52 → 51` transition; if you blunder and delete a seeded asset, stop: there is no app restore; re-seed from `demo-assets` and do not ship the take.

### Clip 07 — 1:53–2:02 — Open 51 + PDF report (9s, MUST; page 2 optional)
**LINK:** Window A tab **A0**. Search `51-aisle` or click the **`51-aisle-lights.jpg`** card (second card after 41; after temp deletion it is 51). Open detail.
**CLICK / SEE:** Click **Download PDF report**; wait for “PDF report generated…”; cut/open the downloaded PDF. Show **page 1**: event/caption, original JPEG photo, metadata cards; briefly **page 2**: real Irish translation, real key phrases + sentiment, provenance/boundaries. If the wait is long, use the real pre-generated `FrameHarbour-51-aisle-lights-report.pdf` (same endpoint output). No separate page; draft 403/disabled; client-safe; not audit.
**SAY:**
> “PDF report is server-built: RIPS canonical, original JPEG, real Irish translation and insights; additive, client-safe, not audit.”

**CUT:** page 2 scroll; keep button + page 1 + this sentence. **Why 51 here:** after temp is deleted, 51 stays open for advanced features; no PDF on temp.
**RECORD TIP:** record PDF generation as its own clip; edit the wait out and cut from the click to the downloaded PDF page 1; keep the event/caption photo visible.

### Clip 08 — 2:02–2:14 — Portal RG inventory (12s, MUST)
**LINK:** Window B tab **B0** `frameharbour-cw2-rg` → Overview.
**CLICK / SEE:** Point at “Showing 28 of 28”; name Storage, Cosmos (`assets` + `activity`), five Logic Apps + two connections, Function App, Translator/Language/Search, Key Vault, Log Analytics, App Insights, alerts. Never open Keys/secret values.
**SAY:**
> “One resource group: Storage, Cosmos, five Logic Apps and two connections; Function App, Translator, Language and Search; Key Vault, Log Analytics and App Insights. No dead resources.”

**RECORD TIP:** avoid zooming the “Deployments: 1 Failed” historical count; if visible, explain it is old deployment history, not a current resource failure.

### Clip 09 — 2:14–2:26 — Managed identity + Key Vault refs + access policy (12s, MUST)
**LINK:** Window B tabs **B4** Identity (`/msi`) → **B5** Environment variables → **B8** Key Vault Access policies.
**CLICK / SEE:**
- **B4**: `System assigned` Status **On**; object/principal ID visible.
- **B5**: Environment variables → App settings; Source column shows **Key vault** for `COSMOS_KEY`, `LANGUAGE_KEY`, `MEDIA_READ_SAS`; scroll a little to show `QNA_KEY`, `RIPS_GET_URL`, `TRANSLATOR_KEY`; never click Show value.
- **B8**: Access policies; application `frameharbour-inspect-20261120` has Secret permissions **List, Get**.
**SAY:**
> “The Function App has a system-assigned managed identity. Translator, Language and Q&A keys are Key Vault references, not plain settings; Functions read them through that identity — no key in code.”

**CUT:** If behind, skip B8 screen and say “access policy gives the identity get/list”; keep Identity On + Key vault source column.

### Clip 10 — 2:26–2:38 — Logs → alerts → budget (12s, MUST for alerts; Logs/Budget optional)
**LINK:** Window B tabs **B9** Alert rules → optional **B10** Logs → optional **B11** Budget.
**CLICK / SEE:** B9: **8 alert rules, all Enabled** (5 Logic Apps `RunsFailed > 4`, Function Http5xx > 2, latency > 8000 ms, KQL error). Optional B10: paste `FunctionAppLogs | where TimeGenerated > ago(1h) | order by TimeGenerated desc | take 20` and run. Optional B11: `frameharbour-monthly-budget`, 20 CNY, current 7.511, forecast 7.645. Do **not** show the fired alerts list or claim a test email was sent.
**SAY:**
> “Function logs flow into Log Analytics; a KQL alert watches errors. With Function 5xx and latency, plus five Logic Apps alerts, that is eight alerts on one action group; a monthly budget watches cost.”

**CUT:** B10 logs query and B11 detail; keep B9 and the eight-alerts/budget sentence. Never claim alert test email (blocked by student subscription).

### Clip 11 — 2:38–2:46 — Bridge (8s, optional if behind)
**LINK / SCREEN:** Window B or back to A0 with 51 detail still open; just hold on the selected asset/photo or Portal bridge.
**SAY:**
> “Four Azure services add value to the same asset — I’ll show them now.”

**CUT:** can shorten to “Now the four advanced features on this same asset.” Keep the four-feature sequence that follows.

### Clip 12 — 2:46–2:56 — Inspector — Advanced #1 (10s, MUST)
**LINK:** Window A tab **A0**, the still-open **51** detail.
**CLICK / SEE:** Inspector/result card already shows real **2400×3600**, 2.4 MB, source metadata; width/height came from the Inspector Function. Optional: click **Inspect image** to show re-run; no-op does not add a History version (do not overclaim). Do not click Save unless needed.
**SAY:**
> “**First, the Inspector:** the width and height came from the Function parsing the JPEG automatically after upload; Inspect image re-runs it and saves through UIPS.”

**CUT:** re-running Inspect; keep “First… Azure Function parsed JPEG; auto after upload; saves metadata.”
**RECORD TIP:** Look for the result card **“JPEG SOF”/2400×3600**; if the modal was closed by the PDF jump, reopen 51 first.

### Clip 13 — 2:56–3:07 — Translator → Irish — Advanced #2 (11s, MUST)
**LINK:** A0, 51 detail, **Translate caption** section.
**CLICK / SEE:** Choose language **Irish** (`ga`); click **Translate**; wait for the real Irish translation text (e.g. `soilse órga na pasáiste ag lonrú ag tráthnóna…`); point at translated caption. Optional: click **Save** to persist through UIPS. Do not open translator base URL as a webpage; if showing a Portal resource, use B12 `frameharbour-translator-20261120` for 2s only.
**SAY:**
> “**Second, Translator:** server-side Azure AI Translator through a Function; Welsh, Irish, French or Spanish; the key never reaches the browser; Save persists through UIPS.”

**CUT:** Save step; keep Irish result, server-side Function, key never in browser.

### Clip 14 — 3:07–3:19 — Language insights — Advanced #3 (12s, MUST)
**LINK:** A0, 51 detail, **AI caption insights** section.
**CLICK / SEE:** Click **Analyze caption**; wait; chips `golden aisle lights`, `dusk`; pill **Sentiment: neutral · 82% confidence**. Optional: click a chip → see filtered gallery result; clear search. Do not claim image vision; it is text analysis, not persisted.
**SAY:**
> “**Third, Language insights:** key phrases and sentiment from Azure AI Language; the chips are interactive — clicking one filters the gallery; sentiment is neutral at 82% confidence.”

**CUT:** chip click/filter; keep phrases/sentiment + “text analysis, not image vision” only if time.

### Clip 15 — 3:19–3:46 — Custom QnA + Review delete + client view — Advanced #4 (27s, MUST)
**LINK:** A0, 51 detail → scroll to **Photo help / Ask about this photo** → Window A tab **A1** [Client view](https://frameharbour20261120.z7.web.core.windows.net/?view=client) → back to A0.
**CLICK / SEE:**
1. Click **How do I download?**; answer fills with 51-aisle metadata (`2400×3600`, `2.4 MB`) and **Download original** action; meta includes `asset verified via RIPS`. Do not click Download unless you want the real download.
2. Click **Edit caption** (chip) → it focuses `editCaption`; actions row has one **Delete** button.
3. Click **Delete impact** → answer; click **Review delete** → **Review delete dialog** lists original/preview/Cosmos impact; click **Cancel** → toast `Review closed - nothing was deleted`; photo stays.
4. Click tab **A1** client view: upload/edit/delete hidden; read-only File/Caption/Status; count **48 published**; say this is presentation only, not server authorisation. Return to **A0**.
**SAY:**
> “**Fourth, Custom QnA — where it comes together.** 20 curated pairs, **not generative — deterministic and testable**. The **rule I’d teach**: never trust browser context — the Function **re-reads the asset via RIPS** and marks it verified only on an id and event match; forged context is ignored. Delete impact opens the **Review dialog**; **Cancel keeps the photo**. Client view suppresses mutations — presentation only, not authorisation.”

**CUT:** free-text QnA; related chips; extra Edit focus if time. **Never cut** all four features, QnA filled answer/action, Review delete/Cancel (no automatic deletion), client boundary.
**RECORD TIP:** “20 curated pairs, not generative” is important honesty; **How do I download?** answer/action is the QnA evidence; Review dialog + Cancel is core; client view is tab A1 (not a different app).

### Clip 16 — 3:46–3:50 — Integration sentence (4s, MUST)
**LINK / SCREEN:** A0, back on 51 detail (or hold on client view then back); hold still.
**SAY:**
> “So this is not four separate advanced features: Inspector feeds metadata, insights feed search, QnA triggers real tasks. The **value is one asset journey** from upload to safe deletion — and the **reusable rule** is RIPS-verified metadata plus testable, curated help.”

**CUT:** second clause if behind; keep the integration message.

### Clip 17 — 3:50–4:11 — CI/CD: GitHub Actions + Azure DevOps (21s, MUST)
**LINK:** Window A tab **A5** [GitHub Actions run #100](https://github.com/CS231-Alambert/FrameHarbour-CW2/actions/runs/52145021887) → tab **A6** [Azure DevOps Run 20261227.4](https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2/_build/results?buildId=4&view=results).
**CLICK / SEE:**
- **A5**: latest green run; steps visible: build → deploy static → smoke → health → E2E → reconciliation. Optional 2s: `E2E PASS - 31 checks` / `RECONCILE PASS`. No secrets/logs beyond green steps.
- **A6**: **#20261227.4 succeeded**; 18s; repo `CS231-Alambert/FrameHarbour-CW2-azure-pipelines`; branch main; **1 artifact**; optional click **Jobs** or artifact to show `frameharbour-web` 90,796 B. Do **not** show Run 1 or the runs list. One yellow warning is benign: “Use Node 22 task runtime Node 20”; actual build ran **Node 22.24.0** and succeeded — say so if you zoom it.
**SAY:**
> “A push tests and builds; GitHub Actions auto-deploys `$web` with a scoped SAS, runs health and thirty-one Chrome checks: Inspector, Translator, insights, QnA, axe, temp CRUD; then reconciles 59 docs to 118 Blobs. The brief's Azure DevOps build pipeline is also green, via a SHA-1 mirror. SAS because tenant OIDC is blocked; Functions are a manual zip because Kudu is unavailable.”

**CUT:** zoom logs; optional click Jobs/artifact. Keep **auto-deploy**, **Azure DevOps build-only via SHA-1 mirror**, **31 checks**, **SAS/OIDC**, **Functions manual**.
**RECORD TIP:** record screen clips of A5 and A6 **silently or with narration**; cut between them; never show buildId=1. Azure DevOps is build-only: no deployment; GitHub Actions does deploy; backend Functions manual. Do not claim full auto-CD/Azure DevOps deploy.

### Clip 18 — 4:11–4:38 — CW1 differences, limits, focused reflection (27s, MUST)
**LINK / SCREEN:** Camera on (preferred) or A0 Access panel / final gallery; face visible. No slides.
**SAY:**
> “Differences: browser previews; Functions, Key Vault and Log Analytics exceed Labs 1–6; second event, statuses, client view; and from classmate feedback a read-only History trail — claimed actor, no login, no restore — plus a server-side PDF report; additive CW2 changes. Photos are 59 licensed Unsplash photographs (event names fictional). Boundaries: no Entra/RBAC/owner; the read-only link is a capability plus UI client view, not server authorisation; backend manual; validation structural; events/staging open. Biggest lesson: calling a link ‘read-only’ without server enforcement is misleading — so I made it explicit. Next: Entra, APIM, short-lived SAS, server-side validation.”

**CUT:** region clause/secondary gaps; keep identity boundary, licensed-photo disclosure, focused lesson, next steps. Do not overclaim auth/audit/sync.
**RECORD TIP:** this is a reflection; speak naturally; “59 licensed Unsplash / fictional event names” must be said; History/PDF are additive, not requirements.

### Clip 19 — 4:38–4:55 — Close + AI acknowledgment (17s, MUST)
**LINK / SCREEN:** Camera on, face visible; timer **≤4:55**, ideally stop at **4:45–4:50**. No slides.
**SAY:**
> “Five CRUD operations on native Logic Apps, four integrated advanced features, two events, Key Vault, eight alerts — with limits stated. I used AI tools for drafting and implementation support; I reviewed, tested and verified every claim live. Design and limitations are mine. Thank you.”

**CUT:** shorten AI sentence only; never omit AI acknowledgment or face. Use true tools/usage; repeat in Blackboard declaration.

---

## Editing to under 5:00 — practical advice

1. **Record 19 clips / takes, not one 5-minute take.** Keep the best take per clip; a mistake in one only costs that clip. Name files `01-intro.mp4` … `19-close.mp4`.
2. **Voiceover option (recommended if reading is slow):** record screen actions silently per clip; dub the `SAY` line with your own voice; record camera clips 01/18/19 with face/voice. This lets you hit 4:45–4:50 exactly. Do not use an AI voice or avatar.
3. **Cut dead time only:** PDF generation, upload progress, page loads, Azure Portal spinners, tab switches. Use jump cuts or 2–4× speed only for waits; keep the **51→52→51** count changes, 320×200 Inspector, History (3), QnA answer/Review Cancel, client view, GitHub/Azure DevOps green results intact.
4. **Transitions:** 0.3s hard cuts or <0.5s crossfades; no intro music/slides (time + face are more valuable). Keep camera open and close; add face overlay only if it does not obscure the key counts/result.
5. **Timer:** run a visible timer in a corner or check OBS; rehearse to 4:45–4:50. Hard stop **5:00**; over 5:00 risks 10–20% reduction. Do not rely on ±10%.
6. **If behind, cut in this order:** (a) PDF page 2 detail, (b) History v1/v2 detail, (c) RAI Draft/Archived clicks, (d) Translator Save, insights chip click, Edit-caption focus, (e) Logs query/Budget detail and bridge, (f) CI artifact click/Jobs. **Never cut:** complete CRUD cycle (upload/edit/delete), five URIs, all four advanced features, QnA answer/action + Review delete Cancel + client-view boundary, Azure RG + identity/KV refs + alert rules, GitHub Actions + Azure DevOps green, licensed-photo disclosure, CW1 differences/limits, AI acknowledgment, face.
7. **Audio:** 155–165 wpm target; if your natural pace is ~150, trim to about 700 words using the CUT list (or speed 1.05× in editing only if natural). No AI-generated voice; own voice throughout.
8. **Final check before export:** duration ≤5:00; 1080p; clear audio; camera open/close + AI acknowledgment; no secrets/signed URLs; no Run 1; no old “Demo” text; 51 caption either fixed or not zoomed; export MP4 H.264/AAC.

## If the teacher asks (quick answers)

- **Azure DevOps deploy?** No: it is a build-only pipeline (tests + artifact). GitHub Actions does the `$web` auto-deploy; backend Functions are manual zip (Kudu/OIDC blocked).
- **Why SHA-1 mirror?** Primary GitHub repo uses SHA-256; Azure DevOps checkout/queue cannot read 64-char commits (Run 1 failed). Pipeline repo is the SHA-1 mirror; `checkout: none`; agent git clones primary SHA-256 for the actual build. Not a deployment.
- **Warning on Run 4?** One benign Azure task-runtime warning: `Use Node 22` task runs on Node 20; actual build used Node 22.24.0 and succeeded, 1 artifact.
- **Is History audit/sync/restore?** No: claimed actor/client snapshots, best-effort, read-only, no restore; not security audit.
- **Is QnA generative?** No: 20 curated pairs; RIPS canonical verification; actions are explicit.
- **What is real?** 5 native Logic Apps CRUD; 4 AI advanced; 2 events; 59 licensed Unsplash photos (fictional event names, not client work); PDF server-built; 31 E2E + 60 edge checks.

## Direct links (stable)

- Live admin: https://frameharbour20261120.z7.web.core.windows.net/
- Client view: https://frameharbour20261120.z7.web.core.windows.net/?view=client
- Conference admin: https://frameharbour20261120.z7.web.core.windows.net/?event=evt-cw2-conference
- Architecture: https://github.com/CS231-Alambert/FrameHarbour-CW2/blob/main/ARCHITECTURE.md
- URI table: https://github.com/CS231-Alambert/FrameHarbour-CW2/blob/main/URI-TABLE.md
- GitHub Actions run #100: https://github.com/CS231-Alambert/FrameHarbour-CW2/actions/runs/52145021887
- Azure DevOps Run 20261227.4: https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2/_build/results?buildId=4&view=results
- Azure DevOps project: https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2
- Portal RG: https://portal.azure.com/#resource/subscriptions/06d297a7-f8df-4d1a-93b0-d725e242791b/resourceGroups/frameharbour-cw2-rg/overview
- Portal budget: https://portal.azure.com/#resource/subscriptions/06d297a7-f8df-4d1a-93b0-d725e242791b/providers/Microsoft.Consumption/budgets/frameharbour-monthly-budget/overview
- Supporting detail: `AZURE-DEVOPS-PIPELINE.md`, `VIDEO-RUNBOOK.md`, `AZURE-EVIDENCE-MAP.md`, `URI-TABLE.md`, `EVIDENCE.md`.
