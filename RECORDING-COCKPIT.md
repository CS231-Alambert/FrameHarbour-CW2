# Recording cockpit — talk from the real files + live project

Date: **2026-12-27**. For **Da Liu · B01089121**, COM682 CW2.
Use with `VIDEO-SCRIPT.md` (timing map to 4:55, 743 spoken words; **aim 4:45–4:50**) and `EXPERT-TEACHABLE.md`.
This file answers: **which local file do I open at which moment, what do I point
at, what do I say, and what must never appear on screen?**

## 0a. Unified contract (fixes earlier contradictions — read this first)

**Advanced presentation rule (user, 2026-12-27): do NOT make separate pages,
slides or exhibit tabs for the four advanced features.** They are shown only in
the **live app's single asset detail / Photo help** (Inspector auto/manual,
Translator, Insights, QnA → actions → Review) with **Azure Portal** as the
cloud-platform evidence (Function App's four functions, Translator resource,
Language/Search, QnA project, RIPS). No local excerpt page; the earlier
`dev/tmp/recording-exhibits.html` idea is deleted and must not be used. A short
VS Code code glimpse (optional 1–2s) is only supporting explanation, not a
"feature page".

| Topic | One rule from now on |
|---|---|
| **Time** | **Target 4:45–4:50.** The script timing map ends at **4:55 as a ceiling**, and the absolute hard stop is **5:00**. `4:50`, `4:55 target`, `4:40–4:50` used earlier all collapse to this rule: aim 4:45–4:50; do not exceed 5:00. |
| **What is truth** | **Live project + deployed config/code/data = system truth.** Markdown (`ARCHITECTURE.md`, `URI-TABLE.md`, audit reports) is **display/cue material only**, never read aloud; if a doc disagrees with live/code, **live/code wins**. Do not show old `.puml` diagrams. |
| **How much file content** | On camera: max **2 visual reference tables** (architecture resource list + recording-safe URI table) and **2–3 short code glimpses** (`verifyContext`, optional Translator/Inspector). Everything else = live app + Portal + GitHub. Markdown is not submitted and not the system. |
| **URIs without placeholders** | `URI-TABLE.md` is the conceptual contract. For the video show **`dev/tmp/recording-uri-table.md`** — generated from live `js/config.js` by `node scripts/make_recording_uri_table.mjs`; it has **actual Logic App names + actual trigger hosts/paths**, with query/signature omitted. No `<logic-app-host>` placeholder, no `?sig=`, no raw config. It is local/gitignored, not committed. |
| **Advanced band** | 4 features live. **70–79 already requires “expertly integrated … synthesis with core”; 80+ adds “expert level, significant value, teachable.”** Not “good integration” (that wording is 60–69). 4 is enough; **no fifth**. |
| **Translator** | Live endpoint `https://api.cognitive.microsofttranslator.com` is the real Azure Translator v3 global endpoint (resource `frameharbour-translator-20261120`, region `eastasia`). It is an API, not a webpage: `/` → 404 is expected. Show resource/config/code + real Irish output; never open root as a webpage. |
| **Latest CI** | Do not rely on a run ID written in a doc. On recording day open GitHub Actions and use the actual latest green run; last audited **`52118237484`** (#78, `69ee0ec`; Option A). Docs commits after that may have newer runs. |
| **Submission** | Only the video is submitted (Panopto preferred / Blackboard Ultra). Local code/docs are shown only inside the video as evidence; they are not separately submitted. |

## 0. The rule for the recording

**Live project = truth. Code/deployed config = evidence. Markdown docs = visual
reference/cue only — never read them aloud on camera; if they conflict with
live/code, live/code wins. Video = the only submission.**

Do not “讲解文件” by scrolling Markdown. Use this 3-beat rhythm:

> **1) Show it working (live)** → **2) Show the 2–5 lines that make it real (code, optional 2s)** → **3) Say the rule/why + the evidence (E2E / portal / result).**

You need at most **2–3 code glimpses** in the whole video: `verifyContext` (QnA),
optionally `translate/index.js` (Translator endpoint) or the Inspector SOF read.
Everything else is shown through the live app + Portal + GitHub Actions.

**Never say “expert-level / amazing / flawless / fully production-ready / secure
client portal / generative QnA / AI understands the image”.** Let the design
rules, failure paths and evidence imply it.

---

## 1. What to have open before recording (single monitor: Alt+Tab order)

### Window A — clean browser profile: live app

1. `https://frameharbour20261120.z7.web.core.windows.net/` — default wedding
   gallery `All` tab, search empty.
2. Confirm: 51 wedding / 48 published / 2 draft / 1 archived; 51/51 inspected;
   second event `8 / 7 / 1 / 0`; no `E2E-*`/temp. Use `npm run test:health`
   before opening the recorder.
3. Leave the upload fixture path ready: `tests/fixtures/test.jpg` (real 320×200
   JPEG used only for the demo; delete it during the take; baseline must return
   to 51).

### Window B — same browser: evidence tabs (open in this order)

1. Live site (above).
2. **GitHub Actions → latest green run on `main`** (recheck the actual run ID
   and that it is green on recording day; do not trust an old ID). Steps visible
   (`build → deploy → smoke → health → E2E → reconciliation`); no secrets/logs.
3. Azure Portal (signed in; no key blades):
   - Resource group `frameharbour-cw2-rg` → Overview/list;
   - Function App `frameharbour-inspect-20261120` → **Identity**; **Configuration**
     showing the four Key Vault reference lines (`TRANSLATOR_KEY`, `LANGUAGE_KEY`,
     `QNA_KEY`, `RIPS_GET_URL`) — never reveal values;
   - Key Vault `frameharbour-kv-20261226` → **Secrets** (names only);
   - Translator resource `frameharbour-translator-20261120` → **Keys and Endpoint**
     (show endpoint `https://api.cognitive.microsofttranslator.com/`, location
     East Asia; **do not reveal key**);
   - optional: Language `frameharbour-language-20261222` / Search
     `frameharbour-search-20261222` (names only); Storage `frameharbour20261120`
     → Containers `media`/`$web`; Cosmos `frameharbour-cosmos-jp-20261120` →
     Data Explorer `assets` (59 docs, 2 partitions);
   - Monitor → Alerts (8 rules) / Log Analytics `frameharbour-logs-20261226`
     (optional; keep moving); Cost Management → Budget `frameharbour-monthly-budget`
     (optional; one glance);
   - do **not** open Kudu, keys, `WEBSITE_RUN_FROM_PACKAGE`, connection strings,
     signed URLs.

### Window C — VS Code, clean, 16–18px font, sidebar hidden (`Ctrl+B`)

Open **only** these safe files, in this left-to-right tab order; give each a
clean selection/cursor at the noted lines:

| # | File | Lines to show | Why |
|---|---|---|---|
| 1 | `ARCHITECTURE.md` | `1–58` (resources + native flow + CW1→CW2) | architecture / resources; don’t scroll the whole file |
| 2 | **`dev/tmp/recording-uri-table.md`** (local generated; show this on camera) | full 5-row table + Function endpoints | actual Logic App names + actual trigger hosts/paths, query/signature omitted; **no placeholders, no signatures**. `URI-TABLE.md` is contract/background; don’t show its `<logic-app-host>` base as the video’s URI evidence |
| 3 | `js/app.js` | `346` `apiRequest`; `961–1003` `openDeleteReview`/`confirmDeleteAsset`; `1476` `submitQna` | front-end really calls the endpoints; Review delete path; QnA action |
| 4 | `functions/inspect/index.js` | `41–60` `jpegSize`; `84–99` HEAD+Range blob read | server-side metadata parsing; invalid → null dims |
| 5 | `functions/translate/index.js` | `30–65` endpoint/key/region + real `fetch('/translate?api-version=3.0')` | Translator real call; no canned text |
| 6 | `functions/insights/index.js` | `55–75` parallel KeyPhraseExtraction + SentimentAnalysis | real Language calls; confidence |
| 7 | `functions/qna/index.js` | `63–95` `verifyContext`; `170–180` verified flags | **the one code glimpse to prioritise**: never trust browser context; RIPS re-read; id+event match |
| 8 | `.github/workflows/build.yml` | `14–16` build job; `75–77` deploy; `139–148` E2E + reconcile | show CI jobs that actually ran |
| 9 | `faq/frameharbour-faq.json` | `1–20` only (optional) | 20 curated pairs; not generative; don’t show as the engine |
| 10 | `scripts/e2e-live.mjs` | `921` `E2E PASS — 31 checks` (optional) | test proof; don’t scroll code |

Optional: open a native workflow **designer/run history in Portal** (e.g.
`frameharbour-native-iups`) instead of the raw JSON; raw native workflow JSON can
contain connection resource IDs. If you show JSON, show only action names, not
connection IDs.

Quick setup (run from the project directory; safe files only):

```powershell
cd D:\CourseWork\CloudNativeDevelopment\cw2-frameharbour
code --reuse-window --goto "ARCHITECTURE.md:1"
code --reuse-window --goto "dev/tmp/recording-uri-table.md:1"
node scripts/make_recording_uri_table.mjs   # regenerate from live js/config.js (safe output; no signatures)
code --reuse-window --goto "js/app.js:961"
code --reuse-window --goto "functions/inspect/index.js:41"
code --reuse-window --goto "functions/translate/index.js:30"
code --reuse-window --goto "functions/insights/index.js:55"
code --reuse-window --goto "functions/qna/index.js:63"
code --reuse-window --goto ".github/workflows/build.yml:139"
```

Keep the script and cue sheet on a **second screen or phone**, not in the
recording.

### Window D — camera / face

- Face visible at **0:00–0:20** and **4:38–4:55** (and camera at 4:11–4:38 if
  using the reflection shot). Optional webcam overlay throughout if your
  recorder supports it.
- Clean background, light on face, mic tested; no notifications; 1080p;
  timer visible but small/off to side; no other apps/noisy tabs.

---

## 2. Frame-by-frame cockpit (matches `VIDEO-SCRIPT.md`)

| Time | Screen | Local file / line (optional) | Live action / evidence | Say this (key beats from script) |
|---|---|---|---|---|
| **0:00–0:20** | Camera D | — (no file; no CW1 slides) | face visible, clean background | Name; FrameHarbour; one asset through native Logic Apps; 5 CRUD; 4 advanced; honest limits; roadmap |
| **0:20–0:44** | Window C → A | `ARCHITECTURE.md:1–58`; **`dev/tmp/recording-uri-table.md`** (5 rows; actual names/hosts/paths; sig omitted); optional `URI-TABLE.md:18–34` for DIPS order | show 5 rows + actual Logic App names; **never placeholders or signed URLs** | “Browser is static `$web`; five URIs = five Consumption Logic Apps; RAI uses eventID; RIPS/UIPS/DIPS use X-Event-ID; Functions only enrich; DIPS deletes blobs then Cosmos.” Optional 2s `js/app.js:346` endpoint mapping |
| **0:44–1:12** | A (live) | optional 2s `functions/inspect/index.js:41–60` | upload `tests/fixtures/test.jpg` → auto-inspect 320×200 → lightbox; count 51→52 | “Advanced one — Inspector Function; real JPEG header parsed server-side; metadata persists via UIPS; not browser dimensions.” |
| **1:12–1:22** | A (live) | — | close lightbox; tabs 48/2/1; switch conference 8/7/1/0; back 51 | event/status evidence; no fake data |
| **1:22–1:45** | A (live) | optional `js/app.js`; History panel in detail (no file) | open temp; caption edit → Save; show RIPS/UIPS/allowlist/ETag; **open History `<details>`**: `History (3)` → v3 Edited, v2 Inspector, v1 Uploaded; Actor (claimed) note; read-only/no restore | “Save persists; allowlist; stale ETag 412; History: v1 upload, v2 inspector, v3 edit; server owns version/time; actor claimed—no login; admin-only; read-only, no restore.” |
| **1:45–1:54** | A (live) + PDF window | `PDF-REPORT.md`; pre-generated real `FrameHarbour-51-aisle-lights-report.pdf` fallback | click **Download PDF report**; wait `PDF report generated…`; cut to downloaded PDF (or fallback same endpoint output); show page 1 photo+metadata, page 2 Irish+insights | “PDF report is server-built: RIPS canonical, original JPEG, real Irish translation and insights; additive, client-safe, not audit.” |
| **1:54–2:02** | A (live) | optional `js/app.js` | Delete → Review dialog → Delete permanently; count back 51; delete event remains in activity trail | “DIPS 204; both blobs then Cosmos; seeded 51 untouched; delete event retained in activity trail.” |
| **2:02–2:46** | B Portal (brief) | `ARCHITECTURE.md`; local URI table for names; cue only: `TRANSLATOR-SETUP.md` | RG → Storage/Cosmos/5 Logic Apps/connections/Functions/Translator/Language/Search/Key Vault/Logs; Function Identity + 6 KV refs; Translator resource endpoint/East Asia; 8 alerts/budget/Logs | **Portal exists → app uses it.** “Resources are not decoration: Blob≈binary, Cosmos≈metadata/partition, Logic Apps≈REST/connectors, Functions≈enrichment, Key Vault/MI≈no keys in browser; logs/alerts/budget watch it.” Keep portal narration tied to the use case; do **not** just click through blades |
| **2:46–2:56** | A live | — | open `51-aisle-lights.jpg`; show inspector 2400×3600 / 2.4 MB | Advanced #1 already shown; E2E also covers |
| **2:56–3:07** | A live | optional 2s `functions/translate/index.js:30–65` | Translator → Irish → result; optional Save; **do not open base URL as webpage** | “Azure AI Translator v3 global endpoint, East Asia; server-side Function; key in Key Vault/MI; no key in browser; Save persists.” Optional Portal Translator resource already shown at 2:02 |
| **3:07–3:19** | A live | optional 2s `functions/insights/index.js:55–75` | Analyze caption → `Sentiment: neutral · 82% confidence` + chips; click chip → gallery search; clear | “Key phrases + sentiment with confidence; chips become search; text analysis, not image vision; not persisted.” |
| **3:19–3:46** | A live | **`functions/qna/index.js:63–95`** (2s); optional `faq:1–20` | Photo help → How do I download? filled answer + meta `asset verified via RIPS`; Edit focus; **Delete impact → Review dialog → Cancel** (photo stays, count 51); Access → Preview client view; mutating actions gone | “20 curated pairs, not generative — deterministic/testable. **The rule I’d teach:** never trust browser context — RIPS re-read; verified only on id+event match; forged context ignored. Delete impact opens Review; Cancel keeps photo. Client view = presentation only, not server authorisation.” |
| **3:46–3:50** | A live | — | same screen; pause | “Not four separate advanced features: Inspector feeds metadata, insights feed search, QnA triggers real tasks. **Value = one asset journey** from upload to safe deletion; **reusable rule** = RIPS-verified metadata + testable curated help.” |
| **3:50–4:11** | B GitHub + C + Azure DevOps | `.github/workflows/build.yml:14–16,75–77,139–148`; optional `scripts/e2e-live.mjs:1068`; `AZURE-DEVOPS-PIPELINE.md`; ADO Run 20261227.4 | GitHub latest green build/deploy/E2E 31/reconcile; then **Azure DevOps Run 20261227.4 green**, tasks + artifact `frameharbour-web`; no secrets/logs | “GitHub Actions auto-deploys; brief’s Azure DevOps build pipeline also green, build-only via SHA-1 mirror; Functions manual zip; OIDC/Kudu blocked; 31 browser checks incl. History/activity, forged context, Review, Ask, download, temp CRUD; reconciliation 0 orphans.” |
| **4:11–4:38** | Camera or A Access | cue only: `CW2-SUBMISSION.md`, `PDF-REPORT.md` | face/camera or Access panel/final gallery | Differences + limits + **one** focused lesson; include **History (claimed actor, no login, no restore) + PDF report as additive CW2 differences**; don’t read roadmap; no overclaim |
| **4:38–4:55** | Camera D | — | face visible; timer ≤4:55 | close; 5 CRUD, 4 advanced, Key Vault, 8 alerts, limits stated; **true AI acknowledgment**; thank you |

**Hard cut candidates if running long:** optional code glimpse(s), client
free-text answer, related chips, secondary limits, region clause. **Never cut:**
full CRUD cycle, five URIs, all four advanced features, QnA RIPS + Review Cancel,
integration sentence, AI acknowledgment, face, ≤5:00.

---

## 3. How to talk about a local file without it becoming a file-reading video

Use this sentence structure every time you switch to a file:

> “You just saw X in the live app. This is the line that makes it real: … . The rule is …; we verify it with …; if it fails, … .”

Examples:

- **Architecture/URI table**: “These five rows are the five Logic Apps;
  actual names here (resource table). RAI uses eventID, the other three use
  X-Event-ID because Cosmos is partitioned by eventID. I’m not showing the
  signed trigger URLs; they are capability URLs, so only the method/path/table
  is on screen.”
- **QnA `verifyContext`**: “I don’t trust the browser’s metadata. This function
  re-reads the asset through RIPS, checks id and eventID, and only then sets
  verified. Forged browser context is ignored; if RIPS is down, the response is
  verified:false rather than pretending.” → cut back to the live meta line
  `asset verified via RIPS` and the Review Cancel.
- **Translator `translate/index.js`**: “This is a real POST to the Translator v3
  global endpoint with key + region; the key comes from Key Vault via MI;
  missing key returns 400, not canned text.” → cut to Irish result + Save.
- **Workflow `build.yml`**: “These are the jobs that actually ran in the green
  run; the local YAML is the same chain.” → cut to GitHub steps; don’t read YAML.

**Do not**: read `VIDEO-SCRIPT.md` on camera; show `EXPERT-TEACHABLE.md` or
`FINAL-AUDIT.md` as slides; scroll long Markdown; open a file just to say “here
is the code” without pointing at a line; show full JSON/YAML with identifiers.

---

## 4. Safe-to-show vs never-show files

**Safe (with clean cursor/selection, no signing values):**
`ARCHITECTURE.md` (excerpt), **`dev/tmp/recording-uri-table.md`** (local-only; generated; no query/sig), `URI-TABLE.md` (contract; do not show its conceptual base as the URI evidence),
`js/app.js` (not config), `functions/inspect|translate|insights|qna/index.js`,
`faq/frameharbour-faq.json` (optional; source content, not the engine),
`.github/workflows/build.yml`, `scripts/e2e-live.mjs` (line 1000), `tests/*.mjs`
and `tests/fixtures/test.jpg` (fixture only as upload demo),
`infra/workflows-native/*.json` only via action names/designer (avoid raw
connection IDs), `transcript` files? not as video evidence.

**Never show:** `js/config.js` (capability/trigger URLs + read SAS),
`infra/00-variables.ps1`, any `sig=`/SAS/connection strings/Function keys/
Key Vault secret values, Kudu, `WEBSITE_RUN_FROM_PACKAGE` value, `.env`,
`dev/tmp/`, `dist/`, `.git` internals, old CI IDs, `architecture/out` old
diagrams, legacy `infra/functions-runbook.md` placeholders, `dev/mock-server`
or test fixtures as product data. Do not show `demo-assets/photos/SOURCES.md`
credentials (none expected) or internal audit scores as if rubric.

---

## 5. Recording flow (two viable methods)

**Method 1 — live narration (most authentic):**
1. Do a 2-minute silent click-through (no recording) to confirm all states.
2. Start timer + recorder (Panopto Capture or OBS/other); face at open.
3. Take 1: full run; note only the 2–3 moments you stumble.
4. Take 2: same structure; don’t try to be perfect. Take 3 only if needed.
5. Pick best take; trim only silence/typos (keep it honest; do not splice
   different app states into a fake continuous demo).
6. Captions/labels from `VIDEO-CAPTION-PLAN.md`; review; submit.

**Method 2 — screen capture + voiceover (if nervous):**
- Record each segment (0:00–2:02, 2:02–2:46, 2:46–3:50, 3:50–4:38) as clean
  live screen clips; record face at open/close; then narrate from script; edit
  cuts; add captions. Still show the real live system continuously within each
  segment; no mock/fake clips.

Either way:
- **Target 4:45–4:50; script timing map to 4:55 (ceiling); hard stop 5:00.** No reliance on the ±10%/+10% margin.
- 1080p, clear mic, no notifications, steady cursor, wait ~1s for lazy
  images/animations; don’t click while narrating key rule lines.
- No secrets/secrets-adjacent tabs; close Slack/email/other worked tabs.
- 2–3 takes; keep backup; submit early via Panopto/Blackboard; complete AI
  declaration; retain receipt.

---

## 6. One-screen quick cue card (for phone / second monitor)

```
0:00 FACE: name · FrameHarbour · 5 Logic Apps · 4 advanced · limits
0:20 FILES: ARCHITECTURE + recording-uri-table (5 rows; actual names/hosts; sig omitted) · 2s app.js
0:44 LIVE: upload tests/fixtures/test.jpg → 320×200 → auto-inspect → 51→52
1:12 LIVE: tabs 48/2/1 · event 8/7/1/0 · back 51
1:22 LIVE: temp edit→Save (RIPS/UIPS; ETag) → History v1/v2/v3 (claimed actor; read-only)
1:45 PDF: button→PDF page 1/2 (2.5MB; real Irish+Insights; published-only; client-safe)
1:54 LIVE: Delete → Review dialog → permanently → 51
2:02 PORTAL: RG + Function KV refs + Translator endpoint/EA + alerts/Logs
2:46 LIVE: 2400×3600; Irish translate; insights confidence+chips
3:19 RULE: 20 curated not generative · verifyContext (RIPS, id+event) · Review Cancel · client UI-only
3:46 VALUE: not four demos → one asset journey → reusable rule
3:50 CI: latest green build→deploy→smoke→health→E2E31→reconcile
4:11 REFLECT: CW1 differences + limits (incl. History + PDF report additive; claimed actor/no restore) + one lesson
4:38 FACE: AI acknowledgment (true) · thank you · ≤4:55
```

**If you forget everything else:** show the live thing, point at one line that
makes it real, say the design rule + why it matters, and move on. **Do not add
a fifth feature. Do not read Markdown aloud. Do not overrun 5:00.**

## PDF report cockpit note (2026-12-27)

- Live report sample: 2,514,045 bytes, 2 pages, `/DCTDecode`; page 2 real Irish (`soilse órga na pasáiste ag lonrú ag tráthnóna…`), key phrases `golden aisle lights`, `dusk`, sentiment neutral 82%; draft 403; published-only; client-safe; JPEG-only.
- Keep the PDF beat short (9s): click button, cut to PDF page 1; page 2 one glance. Fallback: pre-generated real baseline PDF from the same endpoint; do not fake it.
- Do not call it AI/audit/security report; no QnA in PDF; no restore; original download unchanged.
- E2E 31; latest CI ID open on recording day (do not rely on stored IDs).
