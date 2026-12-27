# Server-side PDF photo report (additive report export)

Implemented **2026-12-27** after the user chose to add a server-generated PDF
report to make the demo less monotonous and to cover the “download PDF” part of
the classmate feedback. **JPEG-only is kept** — PNG/HEIC/PDF uploads are not
supported and the original download is unchanged.

## What it is

A **client-safe, server-built photo report**:

- New Azure Function **`/api/report`** (6th handler; `functions/report/`).
- Reads **RIPS canonical metadata** (`assetID` + `eventID` verified; browser
  metadata is never trusted).
- Reads the **original JPEG** from the private Azure Blob (`media/originals/…`),
  validates JPEG magic `FF D8`; rejects anything else. No conversion, no PNG.
- Calls **real Azure AI Translator** for the caption (default **Irish `ga`**;
  endpoint accepts `ga|fr|es|cy`; UI uses `ga`).
- Calls **real Azure AI Language** KeyPhraseExtraction + SentimentAnalysis.
- Builds a **2-page PDF server-side** with `pdf-lib` (pure JS dependency) and
  returns `application/pdf` with a download filename.
- Available from the **same live asset detail** via **“Download PDF report”**
  (admin and client view; not a new page/advanced page row).
- **Published photos only**: draft/archived return **403**; the admin UI disables
  the button for non-published assets. This keeps the client-safe report within
  the same published boundary as client view (no auth/RBAC still applies).
- **Client-safe**: no admin/audit/activity data, no claimed actor, no secrets, no
  assetID in the PDF; not a security report. QnA is **not** included (optional
  item not implemented); the report does not claim an AI-generated summary.
- **Does not replace** Download original / preview / CRUD. It is an additive
  `report export`; delete/restore semantics unchanged.

## PDF content

Page 1: FrameHarbour header, **Generated <date/time> UTC**, event name and
**date-only** event date (e.g. `20 Nov 2026`, never fake `00:00`), caption,
original JPEG in a framed card, metadata cards (file name, dimensions, original
size, MIME type, status, **Uploaded ... UTC**), footer `Page 1 of 2`.

Page 2: original caption; Irish translation labelled “Azure AI Translator”;
Language insights labelled “Azure AI Language” with key-phrase chips and
sentiment/confidence; **Provenance & boundaries** notes (RIPS canonical + id/
eventID check; original JPEG from private Blob; live service outputs only, no
fabricated AI summary; client-safe / no audit/activity; does not replace original
download or add restore). If Translator or Insights fails, the report still
renders with a truthful “Translation unavailable…” / “Insights unavailable…”
note — never a fake result.

## API

```
GET /api/report?assetID=<id>&eventID=<eventId>[&lang=ga|fr|es|cy]
→ 200 application/pdf
  Content-Disposition: attachment; filename="FrameHarbour-<file>-report.pdf"
  Cache-Control: no-store
```

Errors are JSON without secrets:
- `400` missing/invalid `assetID`/`eventID`/`lang`
- `403` non-published photo (`PDF report is available for published photos only.`)
- `404` asset not found in RIPS
- `413` original JPEG > 20 MB
- `415` non-JPEG original (`Only JPEG originals are supported for the PDF report.`)
- `502` RIPS/Blob unavailable or mismatched canonical identity
- `503` report not configured (RIPS / media read SAS)
- `500` PDF build failure

`OPTIONS` → 204 CORS. GET only; anonymous capability endpoint like the other
Functions. No auth/RBAC; report is limited to **published** assets but anyone
with the endpoint + a published asset ID/eventID can request it — same
capability model as client view/RIPS, not an authorization boundary.

## Settings / Azure changes

- Key Vault secret **`media-read-sas`** = existing read-only media SAS; Function
  setting **`MEDIA_READ_SAS`** = Key Vault ref → **6th KV ref**.
- Settings: `MEDIA_BASE=https://frameharbour20261120.blob.core.windows.net`,
  `REPORT_DEFAULT_LANG=ga`; reuses existing `RIPS_GET_URL`,
  `TRANSLATOR_*`, `LANGUAGE_*` (all KV refs).
- Function App now hosts **6 handlers**: `inspect, translate, insights, qna,
  activity, report`; **6 KV refs**: `TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`,
  `RIPS_GET_URL`, `COSMOS_KEY`, `MEDIA_READ_SAS`; **6 Key Vault secrets**
  including `cosmos-key`, `media-read-sas`.
- No new Azure resource/container; report is in-memory (no report Blob/store),
  no new Cosmos container, no new Logic App, same 5 endpoints and assets schema.
- `functions/report/node_modules` contains `pdf-lib` (not committed; install with
  `npm install --prefix functions/report --no-audit --no-fund`).
  `scripts/pack_functions.py` packs `functions/report/**` including node_modules
  (zip ~2.8 MB, 528 files); `infra/deploy-functions.ps1` deploys host-first.
- Media read SAS expiry is **2027-01-21** (existing); report works while valid;
  after expiry regenerate/secret-refresh. CW2 deadline 2027-01-06 is inside it.
- `js/config.js` needs **no new browser secret**; `reportBase()` derives
  `/report` from `inspectUrl` (same as activity). CI `FRAMEHARBOUR_CONFIG`
  unchanged.

## UI

- `index.html`: `.report-row` inside `/api` detail area, after `.detail-layout`
  before History: button `#downloadReportBtn` **“Download PDF report”**, hint
  “Server-built from RIPS canonical data + the original JPEG; real Irish
  translation and language insights are included when available.”, status
  `#reportStatus` (`role=status aria-live=polite`).
- Admin + client view both show the button (client-safe report). For draft/
  archived, admin button is disabled with title “PDF report is available for
  published photos only”.
- `js/app.js`: `reportBase()`, `downloadReport()` fetch → blob → temporary anchor
  download; uses `Content-Disposition` filename; 90s timeout; error message from
  JSON; toast + status; resets on `selectAsset`/`closeModal`.
- CSS `.report-row` / `.report-hint`; included in existing detail; axe passes.
- E2E click waits for `PDF report generated`; direct API fetches sample report.

## Verification (2026-12-27)

- **Live**: GET report for `51-aisle-lights.jpg` → **200, `application/pdf`,
  2,514,045 bytes, 2 pages**, `/DCTDecode` (original JPEG stream embedded),
  filename `FrameHarbour-51-aisle-lights-report.pdf`.
- **PDF text stream inflated** (`zlib`): contains real Irish output
  `soilse órga na pasáiste ag lonrú ag tráthnóna, ní ag an am céanna`, real key phrases
  `golden aisle lights`, `dusk`, and `Sentiment: neutral · positive 4% /
  neutral 82% / negative 14%` — **not unavailable placeholders**.
- **Bad asset** → 404 `Asset was not found in RIPS.`; **draft**
  (`04-holding-hands.jpg`) → 403, no PDF bytes. (Published-only enforced.)
- **E2E 31 checks PASS** (new `PDF report — server canonical + original JPEG`):
  header/filename/2 pages/size/JPEG stream, real Irish + insights present,
  no unavailable placeholder, draft 403/no PDF, button visible + UI fetch
  succeeds, client view report button visible, browser hygiene 0/0/0.
- PDF visual: page text coordinates checked — page 1 lowest content y≈149,
  page 2 lowest y≈428 (footer at 32–46), no footer overlap; 2 pages.
- `tests/activity.test.mjs`/local suite unchanged PASS; report has no separate
  unit test (E2E live + direct PDF inspection + PDF stream checks cover it).
- Latest CI after PDF report: see `EVIDENCE.md` / commit after docs push.

## Compliance / CW1→CW2 rationale

- **CW2 brief**: “implement CW1 design; if differs explain why”; advanced
  features “at least two … not limited to”; no cap. This is a **second additive
  CW1→CW2 extension** (with History) from classmate feedback → PDF report;
  video reflection must mention it. It does not replace 5 endpoints, core four
  resource classes, assets required fields, UI main blocks, or four AI advanced.
- **Advanced counting**: PDF report is a **non-AI, server-side Azure Functions
  report feature** integrating RIPS + Blob + Translator + Language + pdf-lib.
  It can honestly be described as an **additional advanced/report feature** or
  as Implementation; **do not call it AI/vision/audit/security report** and do
  not rely on it as guaranteed Advanced 20% credit. Four AI advanced remain
  Inspector, Translator, Insights, QnA; activity trail is a 5th non-AI candidate.
- **Not overclaim**: not “AI-generated summary”; not “audit/security report”; no
  authenticated who; no restore/undo; no WORM; no fake data; no claim that PNG or
  QnA is in the report; report says services unavailable if they fail.
- **JPEG**: CW2 does not mandate JPEG, but CW1 design/current implementation is
  JPEG-only; PDF can embed JPEG/PNG, yet the serious version uses the original
  canonical JPEG; no PNG upload support added. Keep JPEG-only.
- **Video budget**: add a compact PDF beat (`1:46–1:54`, 8s) after History and
  before DIPS; RAI and History/DIPS timings trimmed; total stays ≤5:00; script
  reflection lists PDF report as additive. If over time, cut the optional PDF
  visual first? No — if PDF is counted/presented, keep a short visual; cut
  optional code/network/secondary lines instead. Rehearse.
- **Published-only** is a deliberate client-safe boundary; draft/archived admin
  reports are not provided (no auth to distinguish admin vs client). State this
  honestly if asked. Baseline 59 assets unchanged; no backfilled report/history.

## Files changed

- `functions/report/{function.json,index.js,package.json,package-lock.json}`;
  `functions/report/node_modules` (local, gitignored)
- `scripts/pack_functions.py`, `infra/deploy-functions.ps1`
- `index.html`, `css/styles.css`, `js/app.js`
- `scripts/e2e-live.mjs` (31 checks; PDF checks; draft 403)
- Azure: Key Vault secret `media-read-sas`; Function settings `MEDIA_READ_SAS`
  (KV ref), `MEDIA_BASE`, `REPORT_DEFAULT_LANG`; deployed zip (6 handlers).
- Docs: this file + ARCHITECTURE/CW2-SUBMISSION/CODE-AUDIT/README/PROJECT-FILES/
  CLASSMATE-FEEDBACK/HIGHEST/FINAL/EVIDENCE/AZURE-EVIDENCE-MAP/ACTIVITY-TRAIL/
  VIDEO-*/RECORDING-COCKPIT etc.

## Limitations / roadmap

- No QnA content in PDF; no text-message export; no PNG/HEIC/PDF upload; no
  client-side report editing; no saved report archive/Blob; no report for draft/
  archived; no auth/RBAC; report can be requested by anyone knowing a published
  ID/eventID (capability model); anonymised endpoint; read SAS expiry; functions
  deployment still manual; pdf-lib standard fonts (WinAnsi; Welsh `ŵ/ŷ` and
  `œ` mapped, other unsupported chars replaced); no custom branding/fonts; no
  multi-language PDF at once (one requested lang; UI Irish); QnA/History not in
  report; not a security audit.


- Latest verified CI after PDF report: CI **#81**, run **`52122788747`**, commit **`68c7b54`** — **success** (activity unit + build/deploy/health + **31-check E2E** incl. PDF report + reconciliation).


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
- E2E **31 checks PASS** (new `Sharing + Help & FAQ nav`: labels, jump reveals
  target in viewport, amber outline, active state, QnA reachable); axe still 0;
  browser hygiene 0/0/0. Baseline 51/8 unchanged.


- Latest verified CI after Sharing/Help nav fix: CI **#83**, run **`52125554593`**, commit **`d795a07`** — **success** (activity unit + build/deploy/health + **31-check E2E** incl. Sharing/Help nav + PDF report + reconciliation).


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
- E2E remains **31 checks** (old nav check replaced by `Contextual sharing + Ask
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
script **786 spoken words**; target 4:45–4:50, map 4:55 (still tight; rehearse).
