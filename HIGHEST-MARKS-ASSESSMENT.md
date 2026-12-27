# Highest-mark assessment — what the sources actually ask for

As of 2026-12-26 (updated after B-round; earlier sections are dated snapshots). Deadline: **Wednesday 6 January 2027, 12:00 noon** (strict,
Blackboard Ultra). That is **about 15 days**, not three weeks. Read SAS was renewed
to **2027-01-21T08:27Z**; earlier 30-day SAS had expired 2026-12-20 (fixed).

This file separates four different things that were being mixed together:

1. **CW2 formal requirements + rubric** — what is marked.
2. **Lecturer's CW2 subtitles** — current interpretation and practical advice.
3. **CW1 design baseline + CW1 feedback** — what the implementation must match,
   and what to improve in the reflection.
4. **Media/assets** — what belongs in Azure and what is only the submission video.

---

## 1. Authority map (use this order)

| Priority | Source | Why it matters | Key points |
|---|---|---|---|
| 1 | `guidance/cw2-detailed-guidance.txt` (20 Nov, 19:53) | Latest lecturer CW2 explanation; most current interpretation | architecture may differ **with rationale**; CI/CD may use Git/GitHub Actions; only a ≤5 min video is submitted; under 5 is fine; over 5 loses 10–20%; show APIs, backend resources, URIs, advanced features |
| 2 | `CourseHandbook-Requirement/Coursework 2.docx` + `handbook_dump.txt:976-1200` | Formal brief + **CW2 rubric descriptors** | core based on CW1; Blob + Cosmos; full CRUD via Logic Apps; CI/CD build; **at least two** advanced features (heading/body conflict; rubric says “multiple” for 70+); 5-min max video; face; five video content requirements; AI declaration; 50% of module |
| 3 | `guidance/cw2-briefing-subtitles.txt` (20 Nov, 19:23) | Earlier same-day briefing; adds practical details | face visible; **brief code explanation**; resources; video only; says ±10% but later detailed guidance is stricter → follow **≤5:00** |
| 4 | CW1 final deck `COM682_CW1_FrameHarbour_DaLiu_B01089121.pptx` + CW1 brief | Design baseline; “implement the design produced in CW1” | media = **high-resolution JPEG**; 72 h burst; `/eventID`; five endpoints; thumbnails/photographer previews; per-event read SAS; 30-day link; out-of-band access; no identity; limitations |
| 5 | Your CW1 feedback (pasted in chat, Dec 22) | Externally marked CW1 strengths/weaknesses | Problem, technical solution, limitations, scalability, referencing strong (70–79 descriptors); **Concluding Comments: “more focused reflections could have been added.”** |
| 6 | Practical Labs 6/8 (CRUD), 7 (Functions), 10 (CI/CD), 11 (QnA), 12 (Translator) | Operation patterns | Native Blob/Cosmos actions match Lab 6/8; Functions + Translator + Azure AI Language insights + Custom QnA match Labs 7/11/12; GitHub Actions allowed by detailed guidance even though Lab 10 shows Azure DevOps |
| 7 | `cw1-build/*` internal plans | Useful engineering record, **not** authority | Mirror matrix G1–G6, design baseline, topic rationale; re-check against raw sources |
| 8 | `Sample CW1.pdf`, old `eventlens-*` prototype, `课后总结` | Low authority | Do not copy; visual/reference only |

The lecturer's `CW1 COM682 Video explanation Rev.mp4` is an 8:53 CW1 explanation
video. It does not replace the written CW2 brief/subtitles; the two CW2 subtitle
files and CW2 docx are the CW2 requirement sources. (Audio model cache had no
weights, so it was not re-transcribed; frames/slides remain available if needed.)

---

## 2. Image vs video — resolved by the sources

**Your question:** do project material images and videos both have to be on Azure?

**Answer: no. The CW1 design is a JPEG image gallery. Only the image asset
belongs in Azure Blob/Cosmos. The video is the CW2 submission recording, not
application media and not an Azure resource.**

Evidence:

| Source | Exact point | Consequence |
|---|---|---|
| CW1 deck slide 1 | “MEDIA: high-resolution JPEG originals; no file-size assumption” | App media type = JPEG; not video |
| CW1 deck slide 11 | “No server-side processing / no in-cloud transcoding or thumbnail generation; photographer exports preview derivatives to thumbs” | No in-app video processing; previews are optional/manual |
| Handbook `:484-500` | Multimedia sharing platform; **media type(s) chosen from labs** (images, documents, audio, etc.); topic list includes photo/video topics | Pick one media type for your chosen use case; does not force all |
| Handbook `:519` | Topic 8 = **Event photography sharing (weddings/conferences)** | Our chosen topic is photography |
| Handbook CW2 brief `:1009-1020` | “store and retrieve **images/files** and their metadata” | Blob for image files |
| Detailed guidance `:43-46` | “use those URIs to store **images** and metadata … show these URIs in your recorded video” | Images in Azure; video is the recording |
| Detailed guidance `:67-71` | “submit five minutes recorded video … that's the only thing required” | Video = Blackboard submission, not Blob data |
| CW2 brief video content | running app full CRUD; backend resources; API URIs; advanced features; differences | The recorded video must *show* the image gallery |

**Conclusion:** do **not** add video upload to the app now. It would be a new
CW1 change requiring rationale, UI/video handling, Blob/Cosmos fields, validation,
testing, and it would not add a rubric requirement. The only “video in Azure”
that would ever be relevant is a demo recording stored as a Blob — not required,
and not recommended for the submission video.

**What assets are actually needed:**

| Asset | Format | Where | How obtained | Needed? |
|---|---|---|---|---|
| Gallery images | `.jpg` / `.jpeg`, `image/jpeg` | **Azure Blob `media` + Cosmos docs**, via live upload | Your own event photos preferred; otherwise licensed royalty-free real photos (not watermarked/test fixture) | **Yes — 51 licensed demo images now live** (larger-than-original internal 10–20 plan; own photos preferred) |
| Submission video | MP4/Panopto recording, ≤5:00 | **Blackboard Ultra only**, not app/Azure | Record your screen + camera with Panopto/OBS | **Yes — the only submitted item** |
| Photographer previews (`thumbs/`) | JPEG previews | Only if implementing CW1 thumbnail path | Browser-side preview or manual photographer export | Optional gap (see §5) |
| In-app MP4 clips | MP4 | Blob/Cosmos | Only if teacher explicitly requires app video scope change | **Not required by current sources** |

If the teacher verbally said “the app itself must host both images and videos”,
get that in writing/quote first; that would be a new CW1 change and should be
recorded as an explicit rationale. Do not infer it from the generic word
“multimedia”.


### 2.1 Belfast, datasets and GitHub — don't confuse them

- **Belfast dataset: does not exist.** Earlier drafts (`cw1-build/BLUEPRINT.md`,
  QA logs) used `evt-2026-09-12-belfast` / "The Glasshouse, Belfast" as an example;
  final CW1 removed it (QA-RESPONSE §44), and the final deck contains no Belfast.
  No dataset file is used for Belfast.
- **Public dataset in CW1:** only ONS "Marriages and civil partnerships in England
  and Wales: 2023" (41.9% Saturday / 14.3% August) as demand evidence; not a
  wedding-image dataset.
- **GitHub:** not a data source; it is the CW2 CI/CD repository/pipeline (Lab 10
  pattern; detailed guidance allows Git/GitHub Actions). Repo:
  `CS231-Alambert/FrameHarbour-CW2`.
- **CW1 deck media:** no third-party photos; author-made diagrams/wireframes/UML/
  tables; placeholder names/dates/captions. Final refs are slide 14 (17 entries);
  slide 15 has AI-use acknowledgment. `cw1-build/qa/*` dumps are an **older
  EventLens draft**, not the final deck.
- Full reading guide: `../cw1-build/CW1-SOURCES-GUIDE.md`.


### 2.2 What data CW2 should use — CW1 data vs runtime assets

**CW1's dataset is demand evidence, not application data.**

| Layer | CW1 source | What CW2 should do | Do NOT do |
|---|---|---|---|
| Public demand evidence | ONS, *Marriages and civil partnerships in England and Wales: 2023*: 41.9% of marriages on a Saturday, 14.3% in August (CW1 slide 3; reference slide 14) | In the opening/architecture narrative, cite it once as the reason for bursty, fixed-date ingest and serverless/consumption design. It justifies the use case and scalability choices. | Do not import ONS tables into Cosmos, Blob or the gallery; do not call it a photo dataset; do not treat it as runtime app data. |
| Runtime media | CW1 media = high-resolution JPEG originals; photographer previews | Upload real JPEG photos to Blob `media/originals/{eventID}/` and previews to `media/thumbs/{eventID}/`; show them in gallery and through CRUD. Current demo set: 4 licensed Unsplash wedding/event JPEGs, uploaded and inspected (see `../demo-assets/photos/SOURCES.md`). Own photos are better if available; 10–20 is a useful scale if you have them, but 4 is enough to demonstrate the flow. | Do not use test fixture/mock seed as final gallery; do not claim stock/client photos are your own; do not put the submission video in the app. |
| Metadata | CW1 slide 7 asset document: `id`, `eventID`, `eventName`, `eventDate`, `fileName`, `fileLocator`, `filePath`, `thumbPath`, `sizeBytes`, `contentType`, `width/height`, `userID`, `userName`, `uploadedAt`, `caption`, `status` | Use the same schema/partition key `/eventID`; current native docs include those fields plus `thumbFilePath`. Event name/date/venue are config/demo values; current `FrameHarbour Demo Event`, `2026-11-20`, demo venue `Belfast`. | Do not invent client names/real venue; do not change schema/partition key without rationale. |
| GitHub | Not in CW1 data/references; it is CW2 CI/CD (brief/Lab 10; GitHub Actions allowed by detailed guidance) | Use your repo `CS231-Alambert/FrameHarbour-CW2` for source/CI; show successful Actions run. | Do not claim GitHub is a dataset or copied asset source. |
| Belfast | Not in final CW1. Only early draft example `evt-2026-09-12-belfast` / "The Glasshouse, Belfast"; removed before submission | Current `venue: Belfast` is a **demo label only**; if you keep it, don't present ONS England & Wales stats as Belfast-specific data. For Northern Ireland-specific demand evidence you would need NISRA/another citable source; not required for CW2. | Do not cite a "Belfast dataset" or the deleted Glasshouse example; do not claim ONS figures describe Belfast. |

**What to use, in one sentence:** use the same wedding/event photography scenario and CW1 schema
for the app; use **real uploaded JPEGs + metadata** as runtime data (current 4 licensed demo
photos), **ONS only as cited demand rationale**, and **GitHub only for code/CI/CD**.

---

## 3. What “highest marks” means in the CW2 rubric

The exact 80+ / 70–79 descriptors are in `Coursework 2.docx` table 1 and
`handbook_dump.txt:1091-1200`. Highest marks are not “more services”; they are
**expert integration + coherent synthesis + teachable clarity + flawless
demonstration**.

| Criterion | 80+ descriptor (verbatim summary) | What must be visible / demonstrated | Current evidence | Gap / action |
|---|---|---|---|---|
| **Implementation 35%** | “exceptional, innovative implementation with all components expertly integrated and functional, of a standard that could be used to teach others” | One asset through the whole lifecycle; native Logic Apps + Blob + Cosmos + SPA working together; no dead UI; edge cases/limitations handled; design matched or differences explained | Native five-endpoint cloud CRUD + live browser automation; **59 licensed Unsplash photographs across 2 events** (51 wedding `evt-cw2-demo` + 8 conference `evt-cw2-conference`) with natural captions (`Demo · ...`), 59 real previews, 12/page pagination, bulk upload + drag/drop + auto-inspect, **status distribution 55 published / 3 draft / 1 archived** (tabs exercised: first event 48/2/1, second 7/1/0), **multi-event switcher** with per-event RAI/IUPS/RIPS/UIPS/DIPS routing and `?event=`, **client view** (`?view=client`, event-aware link) read-only presentation + admin view, real **contact mailto** (`2455943464@qq.com`), four advanced features live, **Wave 1 native hardening**, **zero-dependency Chrome-CDP browser E2E in CI** (24 checks incl. temp upload→auto-inspect→edit→delete + cleanup; run `51971034303`); all 59 inspected | No video recording yet; final end-to-end rehearsal; replace demo photos with own if possible |
| **Use of Azure Resources 35%** | “masterful use of Azure resources, flawless deployment and integration … could be used to teach others” | Show actual resource group, Storage, Cosmos, five Logic Apps, API connections, Functions, Translator, Language+Search, App Insights/CI; show how they interact; show run history | Live RG has all; API connections Connected; Functions inspect/translate/insights/qna; App Insights exists (`frameharbour-inspect-20261120`); GitHub Actions success; **auto-deploy to `$web` with scoped SAS + static smoke + per-event read-only cloud health + browser E2E** (latest green `51971034303`); **Azure Monitor action group + five Logic Apps failure alerts** (`RunsFailed > 4 / 15m`); **RAI Wave 2 continuation pagination** (5 pages = 51 unique + 1 page = 8 for the second event; health-checked); **2 event partitions**, 118 blobs/59 docs, no orphan resources; **Key Vault `frameharbour-kv-20261226` + Function system-assigned MI**, Translator/Language/QnA keys as Key Vault references; **8 alerts** (5 Logic Apps + Function `Http5xx` + Function latency + KQL Function error logs), Log Analytics workspace + diagnostics, **monthly budget** (80% actual / 100% forecast), GitHub scheduled uptime probe; **read-only CI reconciliation** (59 docs ↔ 118 blobs, 0 missing/unreferenced); **axe WCAG A/AA 0 violations** in E2E | Show resources + run history + auto-deploy/E2E + Key Vault/MI/8 alerts/budget in video; no dead resources |
| **Advanced Features 20%** | “advanced features integrated at an expert level, adding significant value … teachable” | Four features clearly identified, working on the same asset, and explained why they add value to the use case | **4 advanced features**: (1) JPEG inspector Function — automatic after upload + manual, writes width/height; (2) Translator Function — server-side Welsh/Irish/French/Spanish caption translation; (3) **Azure AI Language** insights Function — key phrases + sentiment, clickable chips search the gallery; (4) **Custom QnA** (Lab 11) — 20-pair project (14 platform + 6 contextual Photo help) on Language + Search; **Photo help inside the asset lightbox fills answers from the selected photo and links to core actions** (Download original, Edit caption, Translate caption, Inspect image now, Review delete dialog — Cancel keeps photo; only Delete permanently calls DIPS); **QnA context is server-verified through RIPS (forged browser context ignored; canonical metadata)**; Gallery help for platform tasks; tests + live UI + E2E + forged-context test verified | Show QnA tied to a selected photo and its action in the video (including `asset verified via RIPS` and client-view read-only gating), not just a generic FAQ; disclose QnA is curated/non-generative and RIPS fallback is unverified |
| **Video Quality 10%** | “exemplary video of a highly professional, publishable standard, clearly structured, that could be used to teach others” | Face, clear audio, strong opening, logical sections, strong closing reflection, strict ≤5:00, no secrets/test data | No recording yet; `VIDEO-SCRIPT.md` (4:45–4:50 target; timing map to 4:55 ceiling; 743 spoken words; **62s Advanced quality-tier block**), `ADVANCED-FEATURES.md`, `VIDEO-RUNBOOK.md`, `VIDEO-PLAN.md` and `AZURE-EVIDENCE-MAP.md` updated for 2 events, 48/2/1 tabs, contact, Key Vault/MI, 8 alerts/Log Analytics/budget, client view, 24-check E2E and honest B-round limits | Record at 4:45–4:50 (hard stop 5:00); include brief code, resources, URIs, advanced, differences, AI acknowledgment, focused reflection |

**70–79 = detailed/highly effective, all components seamlessly integrated,
coherent; 80+ adds exceptional/innovative/teachable.** The practical difference
is not adding more features blindly; it is demonstrating **synthesis and
teaching quality**: why each resource exists, how they combine, what happens on
failure, and a focused reflection on limitations.

---

## 4. Required video content → script cue

Formal brief (Coursework 2, “Content Requirements for the Video”):

1. running app performing **full CRUD** via RESTful APIs;
2. backend Azure resources: **Logic Apps, database(s), blob storage, CI/CD**;
3. **URIs** referring to Azure resources used for API operations;
4. clearly identify and demonstrate **advanced feature(s)**;
5. if implementation differs from CW1, briefly **explain why**.

Added by briefing/detailed guidance and not to lose easy marks:

- **face visible** at least at start/end;
- **brief code explanation** (first briefing; detailed guidance allows);
- **backend resources and advanced features shown in portal and app**;
- **≤5:00**; target 4:45–4:50 (script map to 4:55 ceiling); under 5 is fine; over 5 loses 10–20%;
- do not replay CW1 slides;
- no secrets/signature URLs/SAS/keys on screen;
- **AI acknowledgment** (CW2 declaration; see §7);
- **focused reflection** (CW1 feedback: concluding comments could be stronger).

Mapped script sections: `VIDEO-SCRIPT.md`; Advanced quality dossier: `ADVANCED-FEATURES.md`; B→Azure proof / 80+ coverage: `AZURE-EVIDENCE-MAP.md`; setup/cut list: `VIDEO-RUNBOOK.md`; production cues: `VIDEO-PLAN.md`;
code lines: `CODE-WALKTHROUGH.md`; URIs: `URI-TABLE.md`.

---

## 5. CW1 design mirror — gaps that affect “all components integrated”

Source: CW1 slide 7/10/11/13 + `cw1-build/DESIGN-MIRROR-MATRIX.md`; current
implementation checked 2026-12-22.

| ID | CW1 design commitment | Current implementation | Status | Action |
|---|---|---|---|---|
| G1 | `thumbPath` separate preview files under `thumbs/`; photographer exports previews; no cloud transcoding | ✅ **Closed 2026-12-22**: browser `makeThumbnail` creates a max-720 px JPEG preview; IUPS writes original + preview; `thumbPath`/`thumbFilePath` point to `/media/thumbs/...`; DIPS deletes original, preview and document. Live gallery has 59 licensed demo photos (51 wedding + 8 conference) with 720 px previews | ✅ Closed | Mention preview generation in video; CW1 said manual photographer export, so note browser-generated preview as a small implementation choice (still no server-side transcoding) |
| G2 | UIPS edits caption, status, fileName; UI exposes those | Detail panel edits fileName, caption, status; UIPS union preserves fields | ✅ Closed | Show in video |
| G3 | Per-event read-only SAS with short expiry; browser gets SAS not keys | Static read-only SAS 30-day in gitignored config; no per-asset signing | **Accepted limitation** | Explain: capability link, 30-day expiry, no identity service; key stays in API connection |
| G4 | Access request is out-of-band; no fake endpoint | ✅ **Closed 2026-12-26**: live `contactEmail=2455943464@qq.com`; `Email the photographer` + footer `Contact` use real `mailto:` with access-request subject; visible in admin + client views (no fake endpoint) | ✅ Closed | Show real mailto/contact in video; disclose it is a mailto, not an approval workflow |
| G5 | Cover = first asset in RAI; no orphan `cover.jpg` | First asset used as hero cover | ✅ Closed | Mention if relevant |
| G6 | Real measured bytes/counts, no fake estimates | Current: **59 licensed demo photos**: 59 originals **48,597,286 B** + 59 live previews **3,559,722 B** = **118 Blob objects** / 52,157,008 B; **59 Cosmos docs** in 2 partitions; statuses **55 published / 3 draft / 1 archived**; all inspected; 12/page; 51→48/2/1 + 8→7/1/0 tabs; labelled Demo, not client data | **Demo set live + measured** | Record actual counts/sizes; replace with own photos if possible; never invent metrics |
| G7 | 72-hour delivery window / 30-day access | 30-day read SAS in config; 72 h is a business constraint, not enforced by app | **Accepted limitation** | State as commercial/operating constraint; no claim of enforcement; optional UI text only |
| G8 | `filePath` = `media/originals/...`; `thumbPath` = path | Stored `filePath` = `/media/originals/...` (native Blob Path), `thumbPath` = full URL | Minor schema deviation | Explain as connector/native URL representation; or normalise in a future adapter; schema fields and semantics exist |

**Update 2026-12-22: G1 is now closed.** The browser generates a preview and the
native workflow stores it under `media/thumbs/`; deletion removes both objects.
CW1 said the photographer exports previews, so describe this as a
browser-generated client-side preview (no server-side transcoding).

---

## 6. Prioritised plan to 6 January

### P0 — required to avoid losing marks (do first)

| # | Action | Evidence |
|---|---|---|
| P0.1 | Upload **real JPEG photos** (own/licensed, not test fixture), set real event name/date/venue in `js/config.js`, redeploy static site | Gallery + Blob + Cosmos docs |
| P0.2 | Finalise a **4:45–4:50** video (timing map to 4:55 ceiling) and rehearse twice; record with camera; verify duration ≤5:00 | Video file |
| P0.3 | Include **AI acknowledgment** and **focused reflection** in closing; paste the same declaration on Blackboard | Video + submission |
| P0.4 | Show all four rubric areas explicitly: one asset lifecycle, all Azure resources, five URIs, **four advanced features**, CI run, differences/limitations | Video |
| P0.5 | Do not show secrets/SAS/trigger signatures; use the real deployment only; no test fixture/fake data in final recording; disclose licensed demo photos if retained | Recording checklist |

### P1 — highest-mark differentiators, low/medium risk

| # | Action | Why it helps |
|---|---|---|
| P1.1 | **Thumbnail/preview gap** — ✅ done 2026-12-22 (browser-generated preview, `thumbs/`, delete both) | Implementation / CW1 mirror |
| P1.2 | Advanced features integrated & extended: auto-inspect after upload, Translator, Azure AI Language insights with clickable tags (all live/tested) | Advanced Features 20% |
| P1.3 | Show **App Insights / run history** and API connections in portal; show how Logic Apps run directly on Blob/Cosmos | Azure Resources 35% |
| P1.4 | Add a concise **architecture/teaching narrative**: why Blob, Cosmos, Logic Apps, native connectors, Functions, GitHub Actions; what would transfer to another archive | “teachable / synthesised” 80+ wording |
| P1.5 | **Auto-deploy CI artifact to `$web` — ✅ done 2026-12-25** via scoped `$web` SAS secret (OIDC blocked by tenant) + post-deploy static smoke + read-only cloud health; run `51802029840` green; see `AUTO-DEPLOY.md` | Azure / CI bonus |
| P1.6 | **Wave 1 native workflow hardening** — ✅ done 2026-12-25: IUPS validation + compensation, UIPS allowlist + ETag/412 (connector If-Match enforcement verified), DIPS skip-missing, RAI/RIPS 400/502, live cloud contract + browser conflict reload | Implementation 35% / production credibility / strong reflection |
| P1.7 | **Observability** — ✅ done 2026-12-25: auto-deploy + static smoke + read-only cloud health (`AUTO-DEPLOY.md`), Azure Monitor action group + 5 failure alerts (`MONITORING.md`) | Azure Resources 35% / production maturity |
| P1.8 | **RAI Wave 2 continuation pagination** — ✅ done 2026-12-25: optional `limit`/`continuation`, `X-Continuation-Token`/`X-Page-Count`, 5 pages = 51 unique; UI still full-list for 51 | Implementation 35% / scale story |
| P1.9 | **Client view / read-only presentation** — ✅ done 2026-12-26: `?view=client` hides upload/edit/delete/admin AI controls; read-only metadata/Photo help; copy/preview client link (now event-aware `?event=…&view=client`); admin unchanged; clearly UI-only (API auth remains roadmap) | Implementation 35% / Access coherence / CW1 read-only link |
| P1.10 | **Multi-event galleries** — ✅ done 2026-12-26: second event `evt-cw2-conference` (8 licensed conference photos), event switcher, `?event=`, per-event RAI/IUPS/RIPS/UIPS/DIPS routing, hero/cover/tabs, per-event client links; partition isolation exercised by health + E2E | Implementation 35% / Azure 35% — partition key now real |
| P1.11 | **Status distribution + real contact** — ✅ done 2026-12-26: first event 48/2/1 + conference 7/1/0; real `contactEmail=2455943464@qq.com` mailto in admin/client; manifest status column | Implementation 35% / Access completeness / demonstrable filters |
| P1.21 | **Screenshot visual review** — ✅ 2026-12-26: custom English file picker (native control showed Chinese “选择文件”); toast dedupe/cap/clear; stale status cleanup; visual report; E2E 24; walkthrough refreshed | Video/UX polish / no-Chinese requirement |
| P1.20 | **Review delete UX correction** — ✅ 2026-12-26: user flagged two Delete-labelled controls; removed extra button, single `Delete` + QnA `Review delete` both open **Review delete dialog** (impact list, cannot be undone, Cancel / Delete permanently); only Delete permanently calls DIPS; no native confirm; axe dialog 0; E2E 24 | Implementation / Advanced / UX |
| P1.19 | **Post-review polish** — ✅ 2026-12-26: modal background inert + focus trap; CI axe detail; insights confidence `neutral · 93%`; mobile nav + no overflow | Advanced/Implementation/Video/A11y |
| P1.18 | **System review + modal focus trap** — ✅ 2026-12-26: `SYSTEM-REVIEW.md`; Tab/Shift+Tab now trapped inside top modal; manual axe on detail/QnA/download/contact = 0 violations (incomplete items noted); **Review delete now main video flow 3:19–3:46**; E2E 24 checks | Implementation / Accessibility / Video |
| P1.17 | **Download feedback & clarity** — ✅ 2026-12-26: real-mouse download verified 2,508,008 B; enabled QnA/download card with progress + manual `Download file` blob fallback; toast z-index above modal; question chip renamed `How do I download?`; E2E 24 checks | Implementation / Video polish / UX |
| P1.16 | **Ask/UI & language refinement** — ✅ 2026-12-26: Translate cy/ga/fr/es (FAQ 4/17 updated, 20 pairs redeployed); no Chinese UI/logs (audit test + E2E); eyebrow letter-spacing 2px→0.6px; Ask related questions/no-match suggestions+contact/loading/aria; Review delete safety E2E; **E2E 24 checks** | Advanced 20% / Video 10% / Implementation polish |
| P1.15 | **Advanced depth upgrade** — ✅ 2026-12-26: QnA Function verifies selected `id`+`eventID` through RIPS and uses canonical metadata (`verified:true`, `asset verified via RIPS`); forged context ignored; RIPS URL stored as Key Vault secret `rips-url` + `RIPS_GET_URL` reference; E2E adds Translator, insights and forged-context verification → **24 checks**; unit test covers verified path | Advanced 20% / expert integration / security boundary |
| P1.14 | **B-round hardening** — ✅ 2026-12-26: Function latency alert, Log Analytics + KQL Function error alert, budget, uptime workflow, CI reconciliation, axe WCAG A/AA in E2E (24 checks), host-first manual Function deploy; load probe cold-burst finding documented; identity/backend CI/binary validation/events/staging remain blocked or not done | Azure Resources 35% / production credibility |
| P1.13 | **Production hardening** — ✅ done 2026-12-26: Key Vault `frameharbour-kv-20261226` + Function App system-assigned MI; `TRANSLATOR_KEY`/`LANGUAGE_KEY`/`QNA_KEY` moved to Key Vault references; Function `Http5xx > 2 / 15m` alert; monthly cost budget 20 (80% actual + 100% forecast → owner email + action group); all verified live | Azure Resources 35% / production credibility |
| P1.12 | **Browser E2E in CI** — ✅ done 2026-12-26: zero-dependency Chrome-CDP `scripts/e2e-live.mjs`, 24 checks, temp CRUD cleanup; runs in deploy job after health; latest green `51971034303` | Implementation 35% / flawless deployment evidence / teachable |

### P2 — only after P0/P1 are secure

- QnA is now implemented as the fourth advanced feature (Custom QnA project `frameharbour`, deployed `production`); optional extras: batch translate, QnA follow-up prompts.
- Event/owner entity, auth/RBAC, dynamic per-asset SAS (would be new scope; CW1 limitations already state).
- In-app video upload: **not required**; only if teacher gives explicit new written requirement.
- Further test automation (a11y/axe, load), staging E2E; CI browser E2E is now done.

### Calendar

| Dates (2026–27) | Focus |
|---|---|
| Dec 22–24 | Lock media scope; upload/label demo or own photos (done: 51 licensed demo + previews; bulk upload, auto-inspect); update script/docs; rehearse |
| Dec 25–31 | Close P1 gaps that are low risk; upload real assets; rehearse and collect portal/run evidence |
| Jan 1–3 | Record 2 takes; pick best; trim <5:00; add AI acknowledgment/reflection; check no secrets |
| Jan 4–5 | Submit early on Blackboard Ultra; verify upload/receipt; buffer before Jan 6 noon |
| Jan 6 before 12:00 | Hard deadline — do not leave submission to the final hour |

---

## 7. AI use and academic integrity

`Coursework 2.docx` declaration: *“any contribution of Artificial Intelligence
technology has been fully acknowledged.”* Handbook `:365-385`: AI use must be
transparent, never submitted as your own, and acknowledged with reference to
Ulster guidance.

**Generic acknowledgment to edit and speak/record in the video (~8 seconds):**

> “I acknowledge that I used generative AI assistants during development for
> brainstorming, code review, debugging, and documentation drafting. I reviewed
> and tested the deployed solution and take responsibility for the submitted
> work; any AI-assisted material is acknowledged in line with Ulster’s guidance.”

Put the same wording in the Blackboard declaration/comment if a box is
available. Do not claim tools or uses you did not have; edit it before recording.

Also: only your own/licensed photos; do not invent client data or fake metrics;
CW1 already distinguishes design assumptions from measured results.

---

## 8. Open inputs needed from you

1. **Real JPEG photos / event**: **51 licensed Unsplash demo photos** are staged in
   `../demo-assets/photos/` with `SOURCES.md` + `DATA-MANIFEST.csv`, and all 51
   are uploaded, labelled `Demo · ...`. Prefer replacing with your own 2–4 JPEGs; if keeping them, say
   in the video they are licensed Unsplash demo photographs.
2. **Contact email** for the Access button (or leave out-of-band text only).
3. **AI acknowledgment wording** — user chose a generic template; edit before
   recording.
4. If the teacher actually said **the app must host both images and videos**,
   provide the exact quote/time; otherwise current sources say JPEG-only app +
   recorded submission video.
5. G1 is implemented (browser-generated previews, `thumbs/`, delete both);
   remaining choice is own photos vs licensed demo set and venue wording.


## Advanced count note (2026-12-27)

Checked both stored transcripts: **no “3–4 advanced features” count appears**.
Brief body says “at least two” (heading says “at least one” — conflict); formal
rubric says “multiple”; lecturer: “feel free to add more” (#L61), “multiple →
high in the rubric” (#L163-L166), “one/minimum → lower, not lose all 20%.”
A low-authority summary mentions a plan to grow 2 → 3. We have **4** live,
integrated features — sufficient; no fifth needed.

## Rubric band correction (2026-12-27)

Re-read `guidance/cw2-detailed-guidance.txt` #L130-L170 and Coursework 2 Table 1:
“good integration” is **not** a 70–79 descriptor. Advanced bands are:
60–69 “effective integration … good functionality”; 70–79 “multiple advanced
features **expertly integrated** and fully functional … synthesis with core”;
80+ adds “**expert level, adding significant value**, teachable.” The lecturer
(#L163-L166) says multiple advanced features place you high in the rubric;
minimum integration/one feature places lower without losing all 20%. Therefore
“four separate demos → 70–79 good integration” was inaccurate; four isolated
demos could fall to 60–69/low 70s, while our integrated evidence supports a
strong 70–79 case and a genuine 80+ case if the video shows expert value and
teachable depth. See `FINAL-AUDIT.md` §2 Advanced.

## Authority correction (2026-12-26, later)

After re-reading `Coursework 2.docx`, the Handbook CW2 section and detailed
guidance: the earlier “Azure 80+ not met because Functions manual/no IaC/
staging/rollback” is **too strict**. The brief requires a front-end build
pipeline and explicitly says auto-deploy is a bonus, not required; detailed
guidance explicitly accepts **GitHub Actions**; IaC/staging/rollback/backend CI
are not mentioned. Identity/RBAC is not required (CW1 excluded it); licensed
real photos are acceptable if disclosed. These remain production caveats and
subjective “flawless/masterful” risks — not hard rubric failures. See
`FINAL-AUDIT.md` §1a and revised verdict. **The only definitive 80+ blocker is
the missing video; do not chase IaC/staging before recording.**

## 80+ deviation audit — 2026-12-26

Question: **where does the current project/plan deviate from the 80+ descriptors?**
Direct answer: the system does not fail the formal CW2 minimums, but it is not
automatically “80+ achieved”. The following are the genuine deviation risks.

| Criterion | 80+ wording | Where we currently deviate / can be judged below 80+ | Severity | Mitigation / honest position |
|---|---|---|---|---|
| **Video 10%** | exemplary/publishable/teachable video | **Not recorded yet**; video is the only submission, so all other criteria currently have zero evidence to the marker. Over 5:00 = 10–20% penalty. Cramming B-round/Azure extras risks rushed delivery or missing core demos. | **Critical (current state)** | Use 4:50 script; two timed rehearsals; cut list; face at open/close; hard stop 5:00. No more feature work before recording. |
| **Use of Azure Resources 35%** | masterful use; **flawless deployment and integration**; teachable | Front-end is auto-deployed, but Functions are a manual host-first zip; Logic Apps, Key Vault, MI, alerts, Log Analytics and budget are manual bootstrap (no full IaC); no staging/approval/rollback; OIDC blocked → scoped SAS fallback; read SAS is static 30-day. A strict marker could read “flawless” as not met and place us in 70–79 (“excellent, synthesised”). | **High (for 80+)** | Video: make the causal chains explicit and frame failures as documented deployment constraints; show Key Vault/MI + Logs/KQL/8 alerts/budget + CI E2E/reconcile. Docs: `PRODUCTION-ROADMAP.md` B-round; do not claim flawless/industrial. |
| **Implementation 35%** | exceptional, innovative; all components expertly integrated/functional; teachable | No user identity/RBAC/owner; client view UI-only; no server-side binary/malware validation; no events/retention; demo data (59 stock Unsplash photos, 8 conference authors unresolved); backend CI/manual; no full transaction/idempotency. These do not fail the CW2 list, but weaken “exceptional/innovative” and “all components expertly integrated” if judged as a production system. | **Medium–High** | Frame as CW1 scope + explicit limitations; highlight real synthesis: native Logic Apps, ETag/allowlist/compensation, multi-event, contextual QnA actions, client gating, 24-check E2E/reconcile. Do not present client view as security or stock photos as client work. |
| **Advanced Features 20%** | multiple advanced features **integrated at an expert level**, adding significant value | Four features are live and integrated on one asset lifecycle, but each is a lab-level primitive (JPEG parser, Translator, Language insights, curated QnA). **Rubric wording correction (read 2026-12-27):** 60–69 is *“effective integration … with good functionality”*; **70–79 already requires multiple advanced features “expertly integrated and fully functional, significantly enhancing the solution and demonstrating synthesis with the core implementation”**; **80+ adds “integrated at an expert level, adding significant value … teachable.”** The transcript (#L163-L166) says multiple advanced features put you high in the rubric; it never says “good integration” for 70–79. Our QnA depth was upgraded (RIPS canonical verification/forged-context rejection, related/no-match/contact, download cards, single-entry Review dialog, confidence, focus/inert, English file picker); E2E + unit + 23-check walkthrough evidence. If the video only shows four isolated demos, it could fall toward 60–69/low 70s — not “70–79 good integration”; if it demonstrates integration + expert value + teachable explanation, 80+ is plausible. | **Medium (video demonstration / subjective “expert level, significant value, teachable”)** | Show the causal chain (Inspector metadata → Insights search → QnA canonical metadata + real task actions + Review dialog) and *why* each adds value; say curated/non-generative; show tests/E2E/docs as teachable evidence. No fifth feature needed. |
| **Implementation / Azure fidelity** | masterful / synthesised; transfer to related use cases | CW1 target was 72-hour burst, ~3,000 assets, ~120 clients; current 59 assets, 2 events. Only a bounded read probe exists: warm c3/36 36/36 (5.4 req/s, p50 510ms, p95 753ms); cold c6/60 58/60 with two RAI timeouts (10.6s, 45s). UI still loads full event list for client-side search; RAI pagination exists but UI doesn’t use it. Claiming scale would be a deviation. | **Medium** | State the probe honestly, including cold timeouts; position 3,000/120 as CW1 design target, not measured capacity. Do not claim “industrial scale”. |
| **CW1 differences** | handbook: briefly explain differences from CW1 | Originally script mentioned regions, previews, Functions/Key Vault/Log Analytics and demo data but did not explicitly list **second event, seeded statuses, client view, real contact mailto** as CW1 deviations. Now added to reflection in `VIDEO-SCRIPT.md`. | **Low (fixed in script)** | Say the added extensions and why; do not hide multi-event/client view as if CW1. |
| **Teachable / docs** | could be used to teach others | `architecture/*.puml` remain the early design snapshot and omit Functions/QnA/Key Vault/MI/Log Analytics/B-round; huge docs mix history/current; some old run IDs/counts appear in dated sections. Video is the only submission, but if the marker/reviewer inspects repo, drift weakens “teachable”. | **Low–Medium** | Use current `ARCHITECTURE.md`, `AZURE-EVIDENCE-MAP.md`, `EVIDENCE.md`; do not show old `.puml` in video. Update/ignore old diagrams; current numbers in script/runbook. |
| **B-round overclaim / feature-creep risk** | exceptional/innovative integration, not a checklist | B-round adds 8 alerts, Log Analytics, KQL, latency, budget, uptime, reconciliation, axe, load probe, Key Vault/MI, manual Functions deploy. These are **production hardening**, not extra rubric criteria; showing them at the expense of core CRUD/advanced/URIs or claiming “production complete” would hurt. Some B items (identity, backend CI, binary validation, events/retention, staging, CDN/DR) are not done. | **Medium (presentation risk)** | Follow 4:50 script: B-round only in Azure block (~25s), CI (~10s) and limitations (~one clause). State blockers honestly; no fake claims. |

### What is NOT a deviation from highest marks

- No login/Entra/RBAC/owner: CW1 explicitly excluded identity (Labs 1–6);
  rubric has no auth criterion. It is a limitation, not a missing required component.
- GitHub Actions instead of Azure DevOps: detailed guidance explicitly accepts
  GitHub Actions; front-end CI/CD is met and auto-deploy is a bonus.
- Four advanced features instead of two: exceeds “at least two”.
- QnA curated rather than generative: rubric asks for Custom QnA Lab 11 pattern;
  disclosure is the correct boundary.
- Licensed Unsplash demo photos: allowed as demo if disclosed; not client work;
  own/client photos would strengthen authenticity but are not a formal rubric item.
- Production roadmap gaps (APIM, Defender, events entity, retention, CDN, DR,
  dynamic SAS, staging): not explicit CW2 requirements; mention as limitations,
  don’t let them dominate.

### Bottom line

- **Formal CW2 requirements:** met (subject to video submission and demo disclosure).
- **80+ highest band:** **not secured**. Biggest detractor is **video not yet
  recorded**; the strongest rubric-word risk is **“flawless deployment and
  integration”** (manual backend/no IaC/staging/static SAS), followed by
  **identity/owner/demo-data/scale/depth** limitations and **B-round
  overclaim/overpacking**.
- With the current script executed cleanly: calibrated estimate **~78–84**,
  80+ plausible; strict marker on “flawless/masterful” or a rushed/missing-
  evidence video → **~72–79**. No more features will reliably change this;
  execution of evidence + honest framing is the lever.


## Post-audit addition (2026-12-27): Activity trail (Option A)

Classmate feedback → **Option A** implemented, tested, live: read-only activity
trail/version history inside the existing admin detail (no separate page).
`v1 Uploaded → v2 Inspector metadata → v3 Edited → v4 Status changed → v5
Deleted`; new Cosmos `activity` (`/assetID`), 5th Function `/api/activity`, 5th
Key Vault ref `COSMOS_KEY` (secret `cosmos-key`). Actor + snapshots are
**claimed** (no auth/RBAC); admin-only UI, client hidden (UI-only); read-only/no
restore; delete remains permanent; **not a security audit/WORM**. Existing
baseline assets have no backfilled history; E2E temp-asset events remain in
activity after temp delete.

Current counts supersede earlier lines where stale: **5 Functions**, **5 Key
Vault refs**, **28-check E2E** + `tests/activity.test.mjs`, 735 spoken words
(after History beat; target 4:45–4:50, map 4:55 ceiling). Implementation/Azure
depth slightly stronger; no change to the ~80 central estimate (80+ still
video-dependent; no video recorded). See `ACTIVITY-TRAIL.md`,
`CW2-SUBMISSION.md`, `ARCHITECTURE.md`.
Latest verified CI after Option A: **run #78, ID `52118237484`, `69ee0ec`** — success (28-check E2E).


## PDF report export (additive report export) — 2026-12-27

User chose a serious server-side PDF report to make the video less monotonous;
**JPEG-only kept**; no PNG/HEIC/PDF upload, no original-download replacement.
Implemented/live:
- 6th Function `/api/report` (functions/report; pdf-lib bundled in Functions zip
  ~2.8 MB / 528 files); RIPS canonical read (id+eventID checked), original JPEG
  from private Blob (FF D8 checked; **published-only**; drafts/archived 403),
  real Irish Translator + real Language insights (default ga; `ga|fr|es|cy`),
  server-side 2-page PDF (photo, metadata, translation, insights, provenance),
  `application/pdf` download from detail button (admin + client; draft disabled).
- 6th KV ref `MEDIA_READ_SAS` + secret `media-read-sas` (read SAS expires
  2027-01-21); settings MEDIA_BASE, REPORT_DEFAULT_LANG=ga; **6 Functions,
  6 KV refs, 6 secrets**; no new Azure resource/container; no report archive.
- Client-safe: no admin/audit/activity data, no claimed actor, no assetID in PDF;
  **not AI/audit/security report**; QnA not included; no restore/WORM. Translation/
  Insights unavailable are shown truthfully, never faked (live services succeeded).
- Evidence: 51-aisle report **2,513,978 bytes, 2 pages, `/DCTDecode`**; inflated
  content streams contain real Irish `Taispeántas · Soilse an aisle órga ag lonrú
  ag luí na gréine`, key phrases `golden aisle lights`, `Demo`, `dusk`, sentiment
  neutral (93%); draft `04-holding-hands` → 403/no PDF; bad asset → 404.
- E2E **29 checks PASS** (PDF header/pages/size/JPEG stream, real Irish +
  insights text, draft 403, UI success, client button, axe 0, hygiene 0/0/0).
- Video: PDF beat `1:45–1:54`; timing shifts RAI `1:12–1:22`, RIPS+History
  `1:22–1:45`, DIPS `1:54–2:02`; 782 spoken words; target 4:45–4:50, map 4:55
  (tight; rehearse). CW1→CW2 rationale includes PDF report as second additive
  extension; docs: `PDF-REPORT.md`.
- Latest CI after PDF report: see `EVIDENCE.md` top/last entry (recheck Actions
  on recording day).


- Latest verified CI after PDF report: CI **#81**, run **`52122788747`**, commit **`68c7b54`** — **success** (activity unit + build/deploy/health + **29-check E2E** incl. PDF report + reconciliation).


## Sharing / Help & FAQ nav fix (2026-12-27)

User feedback: top-nav "Access" and "Help" looked purposeless. Diagnosis: they
were anchors to inline `#accessCard` / `#helpCard`; while the detail modal is
open, the background header/main are `inert` (focus trap), so clicks do nothing
until the modal is closed. When closed, smooth scroll reaches the cards, but at
the page bottom the target can sit mid-viewport without an obvious landing cue.
Fix (static UI only; no new pages/flows):
- Nav labels **Access → Sharing** (title: sharing, client link and privacy) and
  **Help → Help & FAQ** (title: Gallery help/QnA).
- `#accessCard, #helpCard { scroll-margin-top: 88px; }` +
  `:target { outline: 2px solid var(--accent); outline-offset: 3px; }`; hashchange
  syncs the active nav link.
- Purpose now visible: **Sharing** = read-only link, expiry, client permissions,
  privacy, Copy client link, Preview client view, email; **Help & FAQ** = Gallery
  help QnA form + suggested questions. While a detail modal is open, close it
  first (background is intentionally inert).
- E2E **30 checks PASS** (new `Sharing + Help & FAQ nav`: labels, jump reveals
  target in viewport, amber outline, active state, QnA reachable); axe still 0;
  browser hygiene 0/0/0. Baseline 51/8 unchanged.


- Latest verified CI after Sharing/Help nav fix: CI **#83**, run **`52125554593`**, commit **`d795a07`** — **success** (activity unit + build/deploy/health + **30-check E2E** incl. Sharing/Help nav + PDF report + reconciliation).


## IA simplification after feedback: no Sharing/Help top-nav items (2026-12-27)

User felt "Sharing" was low-importance and "Help" did nothing. The previous
label/highlight fix did not solve the underlying issue: both were top-level
anchors to cards whose real value is contextual. Superseding change:
- **Top nav is now Gallery + Upload only** (client view: Gallery; Upload hidden).
  No Sharing / Help & FAQ top-nav entries; no new page/modal.
- **Copy client link** + **Preview client view** moved into the event **hero**
  beside Browse/Upload (admin-only), where client-link sharing actually happens.
  **Ask a question** (hero, both views) scrolls to Gallery help, sets `#helpCard`,
  outlines the card and focuses `#qnaQuestion` (immediate action, not a dead
  jump). Gallery help QnA card + suggested questions remain below the gallery;
  contextual Photo help (with RIPS-verified metadata + task actions) remains
  inside detail. QnA advanced feature is unchanged.
- **Access & privacy** card remains below gallery and is linked from the footer
  ("Privacy & access"); client hero keeps **Request access** (client-only).
  It still shows link type/expiry/client permissions/privacy + honest no-RBAC /
  UI-only-client-view disclosure; admin no longer sees "Request access".
- Hero admin actions: Browse gallery · Upload photos · Copy client link ·
  Preview client view · Ask a question. Client: Browse gallery · Ask a question ·
  Request access.
- CSS target highlight + 88px scroll margin retained; hashchange active sync
  remains for Gallery.
- E2E remains **30 checks** (old nav check replaced by `Contextual sharing + Ask
  a question`: top nav Gallery/Upload; hero copy/preview visible; Request access
  hidden admin; Ask lands in viewport, outlines help card, focuses QnA input;
  footer Privacy & access link reaches Access card with honesty note).
  axe 0; browser hygiene 0/0/0; baseline 51/8.
- Recorded in this note; earlier "Sharing / Help & FAQ nav fix" note is superseded.


## Inspector visible-result fix (2026-12-27)

User asked whether manual **Inspect image** was fake because it only showed text.
It is **not fake**: `/api/inspect` (Function `functions/inspect`) does real Blob
HEAD + Range GET, validates JPEG magic, parses SOF (`FFC0/FFC2` etc), returns
real `{width,height,sizeBytes,contentType}`; `inspectAndPersist()` then writes
width/height/size/contentType via UIPS `If-Match` (same path as auto-inspect in
`scripts/e2e-live.mjs`). Direct live API proof for `51-aisle-lights.jpg`:
`200 {"width":2400,"height":3600,"sizeBytes":2508008,"contentType":"image/jpeg"}`.
The old UI only said "Inspected and saved metadata." — and because all seeded
assets are already inspected (51/51), manual re-inspect returns the same values
(no visible change; history no-op diff is skipped), so it *looked* like text-only.

Fix (UX only, same real API/UIPS):
- Added `#inspectResult` card in detail after `#detailStatus`: badge **JPEG SOF**,
  "Inspector result", client-side checked time, and parsed values
  `2400 × 3600 px · 2.4 MB · image/jpeg`; states either `updated ... and saved via
  UIPS` (if values changed, e.g. first inspect) or `matches saved metadata;
  re-saved via UIPS`; status line also names JPEG SOF and match/mismatch.
- Values are not fabricated: text comes from the `/api/inspect` response after
  UIPS persistence; no changed history event is claimed when the diff is empty.
- E2E **31 checks PASS** (new `Inspector manual re-check — real SOF result
  visible`: result card hidden initially, click, waits for result + status +
  re-enabled button, asserts 2400 × 3600 / 2.4 MB / image/jpeg / matches saved
  metadata / UIPS / JPEG SOF / Checked time; axe 0; hygiene 0/0/0). Baseline
  51/8 unchanged; manual re-inspect only re-saves same metadata (ETag changes).
- Honest note: manual re-inspect on seeded assets is a re-verification, not a
  first-time metadata creation; first-time auto-inspect is shown by E2E temp
  upload (320×200, History v2 Inspector metadata). For manual-first-inspect the
  same code path runs and the result card would show `updated width,height ...`.


## Inspector = result card + History linkage (2026-12-27)

Follow-up to "Inspect 应该是一个卡片和 audit log 的组合？": yes — Inspect now
explicitly links its **result card** to the **activity trail** rather than leaving
them disconnected.
- `#inspectResult` card now includes `#inspectHistory` (`role=status`):
  - when UIPS metadata changed / first inspect: `History: recorded as vN · Inspector metadata.`
  - when values are unchanged (seeded asset re-check): `History: no new version — values unchanged; Inspector re-checks only add a version when metadata changes.`
  - if activity write fails: `History: not recorded (Inspector still succeeded; see History status).`
- No fake no-op events: the server still skips unchanged inspect events; the card
  says so. `51-aisle-lights.jpg` keeps 0 History entries after a no-op re-check.
  On a first/changed inspect the same call writes a real version (auto-inspect
  after upload gives `v2 Inspector metadata`; History refresh shows it).
- E2E **31 checks** (same manual Inspector pass, stronger): waits for result card
  + `no new version` linkage; asserts values, badge/time, `matches saved
  metadata`, `UIPS`, `historyItems === 0` (no fabricated event); axe 0; hygiene
  0/0/0.
- If every manual re-check should be logged, a distinct `Inspector check`
  (verify/no-change) action can be added; not done because it would fill versions
  with no-op entries and baseline History from routine checks; current no-op skip
  is intentional and transparent in the card.


## PDF date/time fix (2026-12-27)

User noticed PDF time always `00:00`. Cause: eventDate is date-only
(`2026-11-20`), but `formatDate()` used a date-time locale format, appending a
fake `00:00`. Fix (`functions/report/index.js`):
- `formatDateOnly()` for event date -> `20 Nov 2026` (UTC calendar date, no time).
- `formatDateTime()` for `Uploaded` -> `22 Dec 2026, 11:44 UTC`.
- Page-1 `Generated ...` and page-2 provenance now include seconds + explicit
  **UTC**; previous page 1 lacked timezone and page 2 said GMT.
- Live PDF verified: 200; decoded text has `Generated ... UTC`, `20 Nov 2026`,
  `22 Dec 2026, 11:44 UTC`; **no `00:00`**; 2 pages; `/DCTDecode`; E2E 31 checks
  (PDF assertions added: event date date-only/no 00:00, UTC timestamps).
- Cosmetic/content only; no schema/API/advanced changes.

## Baseline incident: 41-sunset-kiss deleted, re-seeded (2026-12-27)

During live user testing, `41-sunset-kiss.jpg` was permanently deleted through
the UI at **2026-12-27T15:27:13.742Z** (23:27 local; assetID
`837be816-0be0-406b-8cbb-b455edfc0fe3`), leaving demo count 50. Activity has the
delete event (v1, actor claimed `B01089121 / Da Liu`); DIPS removed asset+blobs;
the app has **no restore**, so this was treated as a real permanent delete.
To restore the demo baseline, the licensed source original+preview
(`demo-assets/photos/41-sunset-kiss.jpg` 1,967,528 B; `previews/...` 49,623 B;
Jakob Owens, credit in SOURCES.md) were **re-uploaded through IUPS** as a NEW
asset **`b06b418b-0ae7-446b-bdbf-d768ec7dd1f0`**, inspected via real `/api/inspect`
(`2400×3595`, size 1,967,528) and persisted via UIPS; new activity events
`upload v1` + `inspect v2`. This is a **re-seed, not an app restore**; old delete
event stays; new asset has new id and new uploadedAt (newest-first, so E2E now
selects `51-aisle-lights.jpg` explicitly instead of assuming first card).
Final verified: **51 demo docs (48 published/2 draft/1 archived), 51/51
inspected; conference 8 (7/1/0), 8/8; 59 docs / 118 blobs**; original+preview
HEAD 200; E2E **31 checks PASS**. Baseline History nuance: re-seeded 41 now has
v1 upload/v2 inspect (real new events); other baseline assets remain unbackfilled.


## Baseline 51 caption edit + E2E history assertion fix + CI #88 (2026-12-27)

During user live testing, `51-aisle-lights.jpg` caption was edited at
**2026-12-27T15:25:40Z** (23:25 local) from `Demo · golden aisle lights glowing at
dusk` to `Demo · golden aisle lights glowing at dusk, not at once`; activity has
`edit v1` (actor claimed Da Liu). It is a genuine user edit (UIPS), not a bug;
baseline remains 51 docs and 51/51 inspected; History on 51 legitimately has 1
event.
CI **#88** (`148ffe0`) failed E2E because the new manual-Inspector assertion
assumed baseline History was 0 (`no-op recheck did not fabricate a History
event, got 1`); the no-op did NOT add an event — the 1 existing event was the
caption edit. Fix: E2E now waits for History to load, captures
`historyBeforeInspect`, and asserts the count is unchanged after the no-op
re-check. Local E2E `31 checks PASS` (inspector pass reports `existing 1`).
A single local run also saw a transient `/api/activity` 502 during browser
hygiene (best-effort GET; core/History checks passed); rerun was green. Hardened
`functions/activity` Cosmos retry from 8 to 10 attempts with jitter (600ms*attempt
+ 0–300ms); no schema/semantics change. Docs/E2E counts remain 31.


## UI polish: removed redundant yellow card eyebrows (2026-12-27)

User feedback: yellow eyebrow labels above the Access/Help cards repeated the
headings. Removed `<p class="eyebrow">SHARING</p>` above `Access & privacy` and
`<p class="eyebrow">SELF-SERVICE FAQ · CUSTOM QNA</p>` above `Gallery help`, plus
their now-unused CSS rule. Main headings/content remain; other `.eyebrow` uses
(hero event topline, modals, Photo help) unchanged. Deployed static site;
E2E **31 checks PASS**; axe 0; browser hygiene 0/0/0; baseline 51/8 unchanged.


## Seed presentation rebrand + UI cleanup + QnA update (2026-12-28)

**Why:** user feedback: reduce user-visible "Demo" wording (avoid teacher mistaking
the whole solution for generated/sample content; no overclaim), clean up UI
hierarchy after incremental additions. Still a prototype; licensed Unsplash
photos, fictional event names, not client work; disclosure kept in footer + PDF
provenance + docs/video.

**Seed data (presentation cleanup; not user edits / no activity backfill):**
- 59 captions stripped leading `Demo · ` via normal **UIPS** (41 already cleaned
  earlier): sample `51-aisle-lights`: `golden aisle lights glowing at dusk, not at
  once`; 0 captions contain Demo; all 51/8 counts unchanged; 51/51 inspected.
- 59 `eventName` values updated in Cosmos assets via one-off seed migration
  (UIPS rejects `eventName` as non-editable): `evt-cw2-demo` → **Harbour Wedding —
  Belfast**; `evt-cw2-conference` → **Harbour Design Summit 2026**; 51/8 docs;
  eventIDs, schema, blobs, status preserved. Old History snapshots on 51/41 still
  contain old `Demo ·` text (append-only; not rewritten); no activity was written
  for this maintenance.
- `js/config.js` + `.example` names updated; GitHub Actions secret
  `FRAMEHARBOUR_CONFIG` updated **2026-12-27T16:02:33Z** (source of CI config).
- `faq/frameharbour-faq.json` id14 answer/questions rewritten: prototype gallery,
  59 licensed Unsplash photographs, natural captions, fictional event names, no
  client data; QnA authoring PATCH + production deployment redeployed; runtime
  query verified (`confidence 1.0`, new answer). Project remains 20 pairs.

**PDF:** no `Demo` anywhere; caption/event clean; provenance adds **“Prototype
report — licensed Unsplash photograph; event names are fictional; not client
work.”**; live report **2,514,045 bytes, 2 pages, `/DCTDecode`**, real Irish
`soilse órga na pasáiste ag lonrú ag tráthnóna, ní ag an am céanna`, real key
phrases `golden aisle lights`, `dusk`, sentiment neutral (positive 4% / neutral
82% / negative 14%); E2E asserts `!reportReadable.includes('Demo')`, date-only
event date, UTC times, real Irish + insights. E2E 31 checks PASS.

**UI cleanup (no new functions/pages; CW1 palette/fonts/main structure kept):**
- Hero: admin primary is now **Upload photos** (redundant admin Browse gallery
  removed); `Copy client link` + `Preview client view` grouped in `.hero-share`
  (small outline buttons; still `.admin-only`); Ask a question remains a text
  link; client keeps Browse gallery primary + Ask + Request access.
- Detail: `Download PDF report` row is now a compact **Photo report** card
  (`report-title` + 1-line hint `2-page PDF · RIPS canonical + original JPEG ·
  translation & insights` + button), not a long debug banner; Inspector result
  card and History unchanged in behavior.
- Footer adds one provenance line: **“Prototype gallery — 59 licensed Unsplash
  photographs; event names are fictional. Not client work.”** Access privacy says
  `Prototype data contains no client PII`; QnA id14 carries the prototype
  disclosure.
- Earlier same-day UI fixes remain: no top-nav Sharing/Help; no yellow eyebrows
  above Access/Help cards.
- Live: static deployed; E2E **31 checks PASS**; axe 0; hygiene 0/0/0; local
  `npm run test:local` PASS. Baseline 51/8, 48/2/1 + 7/1/0; no E2E assets.

**Residual internal Demo strings (not user-facing):** event IDs `evt-cw2-demo` /
`evt-cw2-conference` (URLs/APIs), `demo-assets/` source folder, old History
snapshots for 51/41, historical EVIDENCE/docs, tests fixtures. User-facing UI,
PDF, QnA pair 14, footer/provenance now clean with disclosure. Word count video
script **782 spoken words**; target 4:45–4:50, map 4:55 (still tight; rehearse).


## Extra live edge-case suite (2026-12-28)

Added `scripts/edge-live.mjs` + `npm run test:edge` + `EDGE-LIVE-TESTS.md`;
**59 checks, 0 failed, EDGE LIVE PASS** against live Azure (manual/live, not in
CI; CI stays unit/mock + 31-check browser E2E + reconcile). Covers:
- baseline invariants (51+8, 48/2/1+7/1/0, 51 inspected, no Demo in captions/
  eventNames); RIPS missing id / wrong X-Event-ID → 404; canonical 51 = 2400×3600
- Inspector: missing url → 400, disallowed host → 400, real 51 → 2400×3600,
  temp fixture → 320×200
- Report: missing/invalid lang → 400, draft → 403/no PDF, missing asset → 404,
  ga → 200 2-page `/DCTDecode` with real Irish/insights/clean event/no Demo/no
  00:00/prototype provenance; fr/es/cy each → 200 + correct language section;
  re-seeded 41 → 200 clean caption
- Activity: missing/unsafe params → 400, OPTIONS 204, invalid action → 400,
  oversized → 413, no-op inspect → `saved:false skipped` + no History version
- Translator ga/fr/es/cy real translations, empty → 400, >180 → 400; Insights
  real key phrases/sentiment neutral, empty → 400, >500 → 400; QnA pair 14 new
  prototype/Unsplash answer, empty → 400
- temp CRUD: IUPS 201, RAI/RIPS, ETag, Inspector 320×200, UIPS 200; **stale ETag
  → 412 and no overwrite**; **forbidden filePath/eventID/userID → 400 and not
  applied**; no-op activity did not add a version; DIPS 204 → RIPS 404 → RAI 51,
  no TEST-EDGE → original+preview Blob HEAD 404 → final 51/8 + 51 inspected
- media blob count read-only via Azure CLI = **118**; baseline 51/8 unchanged;
  seed/History/report data untouched by edge tests (temp only; no activity for
  temp asset). Not covered: live non-JPEG 415, offline/cold-start, 20MB/50-file
  upload limits, QnA RIPS-down fallback, PDF service-failure path, full
  responsive matrix beyond E2E axe — see `EDGE-LIVE-TESTS.md`.
- Local suites after: `npm run test:local` PASS; `cloud-health` PASS; E2E 31
  PASS; latest CI before this docs commit #91 success; this commit will produce
  a new CI run.


## Code dash cleanup (2026-12-28)

Per user request ("代码里不要有非必要的破折号"): removed **all em dash (U+2014) and
en dash (U+2013) characters from source code** (19 files, 67 chars) across
`js/app.js`, `functions/report`, `functions/activity`, `scripts/e2e-live.mjs`,
`scripts/edge-live.mjs`, `scripts/reconcile.mjs`, `scripts/load-test.mjs`,
`tests/ui-language.test.mjs`, `infra/*.ps1`, `js/config*.js`, `faq*.json`,
`scripts/make_recording_uri_table.mjs`; replaced with ASCII `-` or ordinary
punctuation in comments. JS `--`, CSS `--var`, CLI flags untouched; PDF
sanitizer regex now uses Unicode escapes (`[\u2013\u2014]`, no literal dash
chars). Event display name is now ASCII **`Harbour Wedding - Belfast`** (51
Cosmos eventName + config + GitHub secret updated 16:26:07Z + docs/video);
`Harbour Design Summit 2026` unchanged. PDF report text/provenance uses ASCII
hyphens; PDF still no Demo, 2 pages, real Irish/insights; E2E 31 PASS, edge 59
PASS, local PASS; baseline 51/8 unchanged.
Residual em/en dashes exist only in Markdown prose/history and `infra/*.md`
(not code); code inventory = 0 em, 0 en dashes.


## Code quality review + fixes (2026-12-28)

Added `CODE-QUALITY-REVIEW.md` (static checks, dependency audit, DOM/secrets/
limits, strengths, fixed issues, residual risks). Checks: all JS/MJS syntax
PASS; `npm audit --prefix functions/report --omit=dev` **0 vulnerabilities**;
no hardcoded secrets; only safe `innerHTML=''` sink; caption limits aligned; no
obvious unused CSS; local PASS; E2E 31; edge now **60/0**.
Fixes from review:
1. Root `index.html`/`css/styles.css` had 15 em dashes missed by the earlier
   sweep; removed (code inventory now 0 em/en dashes; Markdown prose remains).
2. `functions/activity` inspect/edit error messages were swapped (logic was
   correct); corrected messages; added 408 to Cosmos retry list.
3. `functions/inspect` allowlist failed open without `ALLOWED_MEDIA_HOST`;
   now **fail closed** and Function App setting
   `ALLOWED_MEDIA_HOST=frameharbour20261120.blob.core.windows.net` set; edge adds
   test: other blob account → 400; real 51/temp fixture still parse; E2E 31 pass
   after change.
Remaining (documented, not blocking CW2): activity version race/no idempotency
and non-atomic best-effort trail (Medium; architectural, why not audit/job log);
report has no unit test (E2E/edge only; edge manual); E2E hardcodes 51/8 and
filenames (brittle after data changes); `js/app.js` ~2,276-line monolith, no
lint/typecheck, duplicated test helpers (Low); `recordActivity` `historyWarned`
not reset (Low); 180-char snapshot clamp for direct API (Low; UI aligned);
report any-blob-host canonical RIPS path (Low; RIPS trusted); known no-auth/
claimed/no-restore/no-CSP boundaries. Recommendation: freeze code for video;
post-submission journal/outbox + snapshots/restore, report unit/visual tests,
manifest-driven E2E.


## Source correction: detailed guidance is lecturer subtitles, not formal brief (2026-12-28)

User asked whether `guidance/cw2-detailed-guidance.txt` is official requirement
wording. **It is not.** `guidance/README.md` and `BRIEFING-NOTES.md` identify it as
a copy of the lecturer's spoken follow-up subtitles
(`CW2_Explanation_2026-11-20_19-53-24.txt`), while the formal requirements are
`Coursework 2.docx` + rubric and the FTUG Module Guide p.12–13. Formal brief
requires the **front-end CI/CD build pipeline using Azure DevOps Pipelines
connected to a GitHub repository** (auto-deploy is a bonus, not required); the
detailed-guidance subtitles say "Git or GitHub Actions". The rubric names only
"your CI/CD pipeline", not a tool.
Therefore: our **GitHub Actions** pipeline is a **deviation from the formal
brief's Azure DevOps wording**, supported by the lecturer's later spoken
clarification; it is not formally equivalent and must be disclosed/rationalized,
not claimed as "authority #1". Docs authority hierarchy in `CW2-SUBMISSION.md`,
`CW2-STATUS.md`, `FINAL-AUDIT.md`, `HIGHEST-MARKS-ASSESSMENT.md` corrected.
Video CI block now states: brief names Azure DevOps; lecturer follow-up said
Git/GitHub Actions; this is GitHub Actions. Front-end auto-deploy bonus achieved;
6 Functions remain manual host-first zip (Kudu/OIDC blocked; not a hard front-end
requirement). Also fixed stale video-script `E2E 24` → `E2E 31`/`thirty-one`,
runbook 5→6 KV refs, cockpit 29→31 browser checks; word count 786; 4:55 map.
No code/pipeline change; CI green #94 remains; latest after this docs commit TBD.
If a build-only Azure DevOps pipeline is desired to match formal brief wording,
it can be added if Azure DevOps org/sign-in is accessible (no Azure service
connection needed for build-only); full auto-deploy/backend CD still blocked by
tenant Entra/OIDC/Kudu. Not done yet; user to decide.


## Azure DevOps build-only pipeline added (2026-12-28)

Formal brief's Azure DevOps Pipelines sentence is now addressed with a real,
green build pipeline (user authorized computer control; user entered GitHub
password for sudo/OAuth; no password seen or stored):
- Org `frameharbour-cw2`; private project `FrameHarbour-CW2`; pipeline definition
  1 `FrameHarbour-CW2 build-only (GitHub SHA-1 mirror)`; see
  `AZURE-DEVOPS-PIPELINE.md`.
- Primary GitHub repo is **SHA-256**; Azure DevOps built-in checkout/queue fails
  on 64-char commit IDs (Run 1 failed honestly: "couldn't find remote ref").
  Workaround: public SHA-1 mirror `CS231-Alambert/FrameHarbour-CW2-azure-pipelines`
  is the pipeline's GitHub repo; `checkout:none` + agent git 2.56 clones the
  primary repo for the build.
- Pipeline: Node 22 → template config validation → unit/contract/mock tests →
  `ci_build.py` zip → `PublishPipelineArtifact`. **No Azure creds, no deploy**;
  build-only; queued manually (automatic Azure trigger not verified).
- Results: Run 1 failed (SHA-256 checkout); Runs **2, 3, 4 succeeded**; latest
  **#20261227.4**, buildId 4, **2026-12-27T17:25:34Z**, artifact
  **`frameharbour-web` 90,796 bytes**; clean logs after validator alignment.
- GitHub Actions CI #96/#97 transient failures were caused by `validate_env.mjs`
  still asserting the old Azure YAML (`FRAMEHARBOUR_CONFIG` + `ArchiveFiles`);
  fixed to accept the build-only design and `set -e` added; #98 (`72c04dd`)
  succeeded. This is a validator-contract issue, not a product failure.
- GitHub Actions remains auto-deploy/E2E/health/reconcile; Functions manual zip.
  Do not claim full automated CD or Azure DevOps deployment.
- Video CI block now shows both GitHub Actions and Azure DevOps Run 20261227.4;
  speech says "brief's Azure DevOps build pipeline is also green, via a SHA-1
  mirror"; word count 782; 4:55 map unchanged.
