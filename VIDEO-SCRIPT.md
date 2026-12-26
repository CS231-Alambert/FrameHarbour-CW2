# CW2 video script — FrameHarbour (4:50 master plan)

**Target 4:40–4:55 · hard stop 5:00.** Over 5:00 incurs a 10–20% mark reduction
(`guidance/cw2-detailed-guidance.txt:118`). Only the video is submitted.

Optimised for 80+ descriptors: **Implementation 35% + Azure Resources 35% +
Advanced Features 20% + Video 10%**. Coverage matrix and Portal cheat sheet:
`AZURE-EVIDENCE-MAP.md`. Click setup: `VIDEO-RUNBOOK.md`. Current numbers:
**59 docs / 2 events / 118 blobs / 55 published + 3 draft + 1 archived; 7 metric
+ 1 KQL alerts; budget 20; 17-check E2E; 20 QnA pairs; latest green CI
`51943541876`.**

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

## 0:20–0:48 — Architecture, code and five URIs (28s)  [COVERS: Implementation; Azure; teachable]

**[SCREEN]** `ARCHITECTURE.md` diagram / `URI-TABLE.md` with five URIs readable:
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

## 0:48–2:08 — One asset: create → retrieve → update → delete (80s)  [COVERS: Implementation 35%; Azure CRUD; multi-event]

**[SCREEN]** Live site in fresh profile. Upload modal open.

### 0:48–1:16 — IUPS + auto-inspect (28s)
- Show current event label **“Uploading to FrameHarbour Demo Event”**.
- Choose `tests/fixtures/test.jpg`; set custom name/caption; **Add files**.
- Show `POST /assets` **201** (brief Network/EVIDENCE); modal closes, new asset
  opens in lightbox; counts 51→52; show **320×200**.
- Temp asset will be deleted; never delete a seeded asset.

**[SAY]**
> “Create: the browser makes a 720-pixel preview and posts original plus preview.
> IUPS writes both Blobs and the Cosmos document, returning 201 with ETag and
> Location. My first advanced feature — the inspector Function — ran automatically
> and saved the real 320 by 200 dimensions.”

**[CUT]** network panel; just say “IUPS 201” as lightbox opens.

### 1:16–1:33 — RAI, status tabs, multi-event (17s)
- Close lightbox; show **51 photos · 43.9 MB · 51/51 inspected**; tabs
  **All 51 / Published 48 / Draft 2 / Archived 1**.
- Click **Draft** (two cards: `04-holding-hands.jpg`, `20-confetti-dance.jpg`);
  back to All; switch **Event** to **FrameHarbour Demo Conference**:
  **8 photos**, tabs **8/7/1/0**, URL `?event=evt-cw2-conference`; switch back.
- [CUT] Archived click / `rings` search (say “seeded statuses make filters real;
  `rings` returns 3” only if time).

**[SAY]**
> “Retrieve-all: RAI returns 51 wedding docs; statuses are real — 48 published,
> two draft, one archived. The same workflows serve a second real event, eight
> conference photos in their own Cosmos partition.”

### 1:33–1:54 — RIPS + UIPS (21s)
- Re-open temporary asset. Show detail fields/preview.
- Edit caption, append ` / rehearsal`; **Save**; show `PUT /assets/{id}` with
  `If-Match`, **200**, toast; caption updates on card.
- [CUT] second save/restore — asset will be deleted.

**[SAY]**
> “Retrieve-one uses RIPS with the partition header. UIPS uses a field allowlist
> to stop path or owner tampering, and If-Match makes updates optimistic: a stale
> ETag returns 412 and the UI reloads. IUPS compensates Blob writes; DIPS skips
> missing Blobs so retries converge.”

### 1:54–2:08 — DIPS, cleanup, boundary (14s)
- **Delete**, confirm; `DELETE /assets/{id}` **204**; modal closes; counts return
  to **51**; no temp left; seeded 51 remain.

**[SAY]**
> “Delete uses DIPS: original, preview and document are removed. The gallery is
> back to 51; I only deleted my temporary upload.”

**[COVERS]** complete CRUD; ETag/allowlist/compensation/retry; clean test
discipline; no orphan data.

---

## 2:08–2:55 — Azure resources: how they combine (47s)  [COVERS: Azure Resources 35%]

**[SCREEN]** Pre-opened tabs: resource group; Function App Identity + Key Vault
reference settings; Key Vault access policy; Monitor alert rules; Log Analytics
logs pre-run; Cost Management budget.

### 2:08–2:21 — RG inventory (13s)
> “One resource group: Storage for static site and media, Cosmos for metadata,
> five Logic Apps and two connections; Function App, Translator, Language and
> Search; Key Vault, Log Analytics and Application Insights. No dead resources.”

### 2:21–2:34 — Key Vault + managed identity (13s)
**[SCREEN]** Function App Identity (System assigned On); Configuration with
`TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY` = `@Microsoft.KeyVault(...)`; Key
Vault access policy for MI (get/list). Never open secret values.

> “The Function App has a system-assigned managed identity. Translator, Language
> and Q&A keys are Key Vault references, not plain settings; Functions read them
> through that identity — no key in code.”

### 2:34–2:47 — Logs → alerts → budget (13s)
**[SCREEN]** Alert rules (say eight); one KQL alert; Log Analytics logs; budget.

> “Function logs flow into Log Analytics; a KQL alert watches errors. With
> Function 5xx and latency, and five Logic Apps failure alerts, that is eight
> alerts on one action group; a monthly budget watches cost.”

### 2:47–2:55 — Bridge (8s)
> “Four Azure services add value to the same asset — I’ll show them now.”

**[COVERS]** masterful synthesis; Key Vault/MI; diagnostics/KQL/8 alerts/budget;
causal chains.

---

## 2:55–3:43 — Four advanced features on the same asset (48s)  [COVERS: Advanced 20% — scoring focus]

Open **`51-aisle-lights.jpg`** (existing seeded asset): caption
`Demo · golden aisle lights glowing at dusk`, 2400×3600, 2.4 MB. **Frame this block as
expert integration: four Azure services on one selected asset, not four separate
demos.**

### 2:55–3:04 — Inspector (9s)
> “Feature one, inspector: this width and height came from the Function parsing
> the JPEG automatically after upload; Inspect image re-runs it and saves through
> UIPS.” [CUT] re-running Inspect.

### 3:04–3:14 — Translator (10s)
**[SCREEN]** Welsh; **Translate**; translation appears (e.g. `Goleuadau eil aur`).
> “Feature two: the caption is translated server-side by Azure AI Translator
> through a Function; the key never reaches the browser.” [CUT] Save.

### 3:14–3:23 — Language insights (9s)
**[SCREEN]** **Analyze caption**; chips `golden aisle lights`, `Demo`, `dusk`;
click one; filtered result; clear.
> “Feature three: Azure AI Language returns key phrases; the chips are
> interactive — clicking one filters the gallery.” [CUT] click/sentiment detail.

### 3:23–3:43 — Contextual Photo help QnA + client view (20s)
**[SCREEN]** Scroll to Photo help; click **Download this photo** → filled answer
(`51-aisle-lights.jpg`, `2400×3600 px`, `2.4 MB`); action **Download original**
visible (don’t click). Click **Edit caption** → action focuses `editCaption`.
Then Access → **Preview client view** (`?event=…&view=client`): upload/edit/delete
hidden; read-only File/Caption/Status; count 48; free-text edit caption → no action
+ italic read-only note.

> “Feature four: Custom QnA on Azure AI Language and Search — 20 curated pairs.
> Photo help fills the selected photo’s metadata and links to its task: download,
> edit, translate or inspect; delete help never deletes. The Function re-reads
> the asset through RIPS, so metadata is canonical — forged browser context is
> ignored. In client view, mutating actions are suppressed — a UI presentation
> mode, not server authorisation.”

**[CUT]** Edit-caption focus or client free-text answer to save 5–8s. **Never cut**
all four demos, QnA filled answer/action, or client boundary sentence.

**[COVERS]** multiple advanced features; expert integration; value; curated/
context boundary; role-aware UI; teachable.

---

## 3:43–4:10 — CI/CD, browser E2E and reconciliation (27s)  [COVERS: Azure deployment/quality; Implementation]

**[SCREEN]** GitHub Actions latest green run (`51943541876` or current latest):
build → deploy static → smoke → health → E2E step → reconciliation step green.
Optional 3s `E2E PASS — 17 checks` / `RECONCILE PASS`. No secrets/URLs.

**[SAY]**
> “A push validates, tests and builds; on main it auto-deploys to `$web` with a
> scoped SAS, runs per-event health, seventeen Chrome checks — Inspector,
> Translator, insights, QnA, axe, and a temporary upload/edit/delete that cleans
> up — then reconciles 59
> docs against 118 Blobs. SAS fallback because the tenant blocks OIDC; Functions
> are a manual host-first zip because Kudu credentials are unavailable.”

**[CUT]** zoom E2E log; just show green steps. Keep auto-deploy, gates, SAS/OIDC
honesty, backend manual boundary.

---

## 4:10–4:40 — CW1 differences, limitations, focused reflection (30s)  [COVERS: reflection; honesty; Video]

**[SCREEN]** Camera or Access panel / final gallery.

**[SAY]**
> “Differences: regions were restricted; previews are browser-generated;
> Functions, Key Vault and Log Analytics go beyond Labs 1–6; I added a second
> event, seeded statuses, a read-only client view and real contact mailto; the
> photos are 59 licensed Unsplash demos, not client work. What I did not hide: no Entra login,
> RBAC or owner; the read-only link is a capability plus UI client view, not
> server authorisation. Backend deployment is manual, validation structural,
> events and staging open. Biggest lesson: calling a link ‘read-only’ without
> server enforcement is misleading — so I made the boundary explicit. Next:
> Entra, APIM, short-lived SAS, server-side validation.”

**[CUT]** region clause/secondary gaps; keep identity boundary, demo disclosure,
focused lesson, next steps. Do not overrun.

---

## 4:40–4:55 — Close + AI acknowledgment (15s)  [COVERS: Video; face; integrity]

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
resource group + Key Vault/MI + alerts; identity boundary; stock-demo disclosure;
focused reflection; AI acknowledgment; face at open/close; ≤5:00.

## Hard reset before recording

- [ ] No `E2E-*`/temp assets; wedding 51 (48/2/1), conference 8 (7/1/0);
      59 docs, 118 blobs, `$web` 6.
- [ ] Latest CI green; E2E 14; reconciliation PASS; Key Vault refs + MI;
      translate/insights/qna 200; 8 alerts; budget; Log Analytics logs.
- [ ] Face, mic, 1080p, timer; clean browser; Portal tabs pre-opened; no
      `js/config.js`, `dev/tmp`, secrets or signed URLs.
- [ ] Two timed rehearsals; target 4:40–4:55; backup take.
