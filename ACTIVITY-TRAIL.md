# Activity trail + version history (Option A)

Implemented **2026-12-27** from classmate feedback (Option A). Read-only history
for a photo, displayed **inside the existing asset detail**; no separate
advanced page, no restore, no fake "security audit".

## What it is (and is not)

**Is**
- Append-only **activity trail** for each asset: upload, inspector metadata,
  edits, status changes, and delete.
- **Version history**: each event has a server-assigned per-asset `version`,
  server timestamp, action, `before`/`after` snapshots and a field diff
  (`changes`). UI shows newest first: `v3 Edited`, `v2 Inspector metadata`,
  `v1 Uploaded`.
- Admin-only `<details id="historyPanel">` inside the same detail modal; one
  History control, no new page/route.
- Client view hides the panel; `tests/e2e` asserts display `none` and zero
  history items in client detail.

**Is not**
- **Not a security audit**: no authenticated actor. `actor` is the configured
  browser profile (`B01089121` / `Da Liu`) marked **claimed**; snapshots and
  actor are client-claimed.
- **No server-enforced visibility**: client view hiding the panel is a UI
  presentation boundary, not authorization. The Function is anonymous like the
  other handlers.
- **No restore/undo**: the trail is read-only. Review delete remains permanent
  and cannot be undone.
- **Not tamper-proof/WORM**: events are append-only by API design (no
  update/delete endpoint), but the storage is not immutable storage and the
  claimed snapshot/model must not be sold as compliance-grade audit.
- **No backfill**: the 59 baseline assets have no prior events; history starts
  from actions after this change. E2E/temporary test events for deleted assets
  remain in the activity container by design (not browsable in the gallery).
- **Not a fifth advanced AI feature**: four advanced features remain
  Inspector, Translator, Insights, QnA. This is an Implementation/UX extension.

## Storage

- Cosmos DB account `frameharbour-cosmos-jp-20261120`, database `frameharbour`,
  **new container `activity`**, partition key `/assetID`.
- One immutable event document:
  ```json
  {
    "id": "uuid",
    "assetID": "asset-uuid",
    "eventID": "evt-cw2-demo",
    "version": 3,
    "action": "edit",
    "actor": {"id":"B01089121","name":"Da Liu","claimed":true},
    "actorClaimed": true,
    "snapshotSource": "client-claimed",
    "changes": [{"field":"caption","before":"old","after":"new"}],
    "before": { "fileName":"...", "caption":"old", "status":"published",
                "width":320, "height":200, "sizeBytes":2739, "contentType":"image/jpeg" },
    "after":  { "fileName":"...", "caption":"new", "status":"published",
                "width":320, "height":200, "sizeBytes":2739, "contentType":"image/jpeg" },
    "at": "2026-12-27T13:38:17.010Z",
    "schemaVersion": 1
  }
  ```

Server-authoritative: event id, per-asset incrementing version, server timestamp,
action classification, field allowlist, diff computation, event append.
Client-claimed: actor label, before/after snapshots. **No update/delete event
API.** Delete event is written after DIPS removes the asset/blobs; it remains in
the activity container (readable by direct query/E2E, not via a gallery detail).

## API — `functions/activity/` (`/api/activity`)

| Method | Behaviour |
|---|---|
| `OPTIONS` | 204 + CORS (`CORS_ORIGIN`) |
| `GET ?assetID=&eventID=` | Returns `{assetID,eventID,count,events,actorClaimed:true,note}`; partition query, sorted by version ascending in handler; max 200 events |
| `POST` | Validates `{assetID,eventID,action,before,after,actor}`; action hint `upload|inspect|edit|status|delete`; server computes action (edit vs status-only), changes, version; creates event (201) |

Validation highlights:
- IDs: safe `[A-Za-z0-9_.:-]`, <=80 chars; snapshot allowlist fields only
  (`fileName,caption,status,width,height,sizeBytes,contentType`), clamped;
  unknown fields dropped; body <=32 KB.
- `inspect` may change only `width,height,sizeBytes,contentType`;
  `edit/status` may change only `fileName,caption,status`; no-op diffs return
  `200 {saved:false, skipped:true}`.
- Action is classified server-side: only status changed → `status`; other
  editable changes → `edit`.
- Cosmos REST with HMAC key; **8 attempts** with backoff on 401/429/5xx; no
  error/auth details returned to clients; `/api/activity` is anonymous and
  uses the same capability boundary as other Functions. Cosmos key is a Key
  Vault ref (`cosmos-key` → `COSMOS_KEY`), never in browser/code.
- If activity write/read fails: **core upload/save/delete is unaffected**; client
  shows `History was not recorded...` / `History unavailable (HTTP ...)`; no
  silent fake history.

Function settings added:
`COSMOS_ENDPOINT=https://frameharbour-cosmos-jp-20261120.documents.azure.com:443/`,
`COSMOS_DATABASE=frameharbour`, `COSMOS_ACTIVITY_CONTAINER=activity`,
`COSMOS_KEY=@Microsoft.KeyVault(SecretUri=https://frameharbour-kv-20261226.vault.azure.net/secrets/cosmos-key/)`.
Key Vault secret added at the time: `cosmos-key`. Activity was the **5th
handler**; after the later PDF report addition (see `PDF-REPORT.md`) Function App
now hosts **6 handlers** (`inspect, translate, insights, qna, activity,
report`) and Key Vault has **6 refs** (`MEDIA_READ_SAS`/`media-read-sas` added).
`infra/deploy-functions.ps1` / `scripts/pack_functions.py` include `activity`
(and `report` + pdf-lib since the PDF addition).

## Frontend integration

`js/app.js`:
- `activityBase()` uses `CFG.activityUrl`, else derives `.../api/activity` from
  `inspectUrl` (`/inspect` → `/activity`). This keeps the CI `FRAMEHARBOUR_CONFIG`
  secret unchanged; no new secret needed. Local mock has no activity route, so
  activity is disabled unless `activityUrl` is explicitly local.
- `recordActivity(action, beforeAsset, afterAsset)` posts `assetID/eventID/
  action/before/after/actor`; snapshots only allowlisted fields; failure warns
  once and does not block save/upload/delete.
- Writes:
  - **Upload**: after IUPS 201 → `upload` (before null, after created) → after
    Inspector + UIPS → `inspect` (before created, after updated).
  - **Save**: `edit`; server classifies status-only as `status`.
  - **Manual Inspect**: `inspect`.
  - **Delete**: `delete` event after DIPS succeeds (before snapshot, after null).
- `selectAsset` resets history and loads it in the background (admin only);
  `saveAsset` / `inspectAsset` refresh it; `closeModal('detailModal')` resets.
- History UI: `<details id="historyPanel" class="history-panel admin-only">`
  after the edit form; summary `History (N)`; disclosure note; `#historyStatus`
  (`role=status`, `aria-live=polite`); `#historyList` newest first. Each row:
  action, `vN`, local time, `Actor (claimed): Da Liu · B01089121`, diff rows
  (`Caption: old → new`, `Status: published → draft`, etc.).
- Client view: `.admin-only` hides the panel; JS never fetches history in client
  view; E2E asserts display none + 0 items.

## Verification

- `tests/activity.test.mjs` (local, pure): upload diff; edit caption; status-only
  → `status`; no-op skipped; inspect dims only/rejects caption change; delete
  before→null; unsafe ID/action/body guards; snapshot allowlist/clamping;
  claimed markers. Added to `npm test`, `npm run test:local`, CI.
- Live E2E (`scripts/e2e-live.mjs`, updated): **31 checks PASS**. New coverage:
  - `accessibility history panel — no WCAG A/AA violations`
  - `Activity trail — upload + inspect` (2 versions; claimed actor; count label)
  - `Activity trail — edit + status` (caption diff; published→draft as separate
    versions; persisted status draft)
  - `Activity trail — delete` (version 5 delete event retained; actorClaimed;
    no restore)
  - client view assertions: history hidden (`display:none`, 0 items)
  - Browser hygiene still 0 exceptions / 0 failed resources / 0 console errors.
- Live manual proof (2026-12-27, before final test polish): real E2E temp asset
  `E2E-…jpg` produced `v1 upload → v2 inspect → v3 edit → v4 status →
  v5 delete`; baseline `51-aisle-lights.jpg` had count 0; temp asset/blob
  cleaned by DIPS, baseline 51/8; activity docs retained for deleted temp (as
  intended). Activity container currently also contains earlier E2E test
  events (expected audit records for deleted temp assets).
- Live deploy: Function code deployed host-first zip; GET returned 200; POST
  201; frontend deployed; E2E 31 PASS (later includes PDF report checks).

## Video / demo

Show inside the **same live asset detail** (not a separate advanced page):

1. Upload E2E/temp fixture → auto-inspect; **History** panel appears as
   `History (2)` with `v2 Inspector metadata` (width 0→320, height 0→200) and
   `v1 Uploaded`.
2. Edit caption → Save → history refreshes to `History (3)` with
   `v3 Edited` and `Caption: old → new`.
3. Say: *“This is an activity trail, not a security audit: server-assigned
   time/version, but actor is self-reported — no login in CW1/CW2. It is
   read-only — no restore — and only shown in this admin detail; the client
   view hides it (UI-only).”*
4. Delete the temp asset as before; DIPS removes asset + blobs; the trail
   retains the delete event (not browsable in gallery).
5. Optional: change status to draft before delete to show `Status changed` as
   its own version (E2E covers this; video can skip to save time).

Timing change: the CRUD block gets a ~8s History beat; RAI multi-event and DIPS
are trimmed to keep the total at 4:55/4:50 target (see `VIDEO-SCRIPT.md`).

## Boundaries / roadmap

- Actor authentication / RBAC / per-event ownership remains blocked by tenant
  (no Entra app registration); no fake login. If identity becomes available,
  actor can become verified and server-enforced visibility can replace the
  UI-only client hiding.
- Event-level audit browser (all assets), retention/erasure, tamper-evident
  chaining/WORM, restore/undo, and exporting history are future work and were
  **not** added.
- The activity container uses the Cosmos master key in a Key Vault ref for this
  course project; production should use Function managed identity + Cosmos
  data-plane RBAC and least privilege.
- Existing baseline assets show “No history recorded yet” (no backfill).
- E2E temp assets generate activity events that remain after their asset is
  deleted; these are audit artifacts, not gallery assets. A final cleanup of
  E2E/DEBUG activity test docs can be run before recording (direct Cosmos
  delete; no UI/endpoint for deletion by design).

## Files changed (Option A)

- `functions/activity/{function.json,index.js,package.json}` (new)
- `scripts/pack_functions.py` (include activity), `infra/deploy-functions.ps1`
  (6 handlers comment)
- `index.html` (History `<details>` in detail), `css/styles.css` (history styles),
  `js/app.js` (activity helpers/writes/read/UI/client gating)
- `js/config.example.js`, `js/config.local.example.js` (`activityUrl` optional;
  live derivation from `inspectUrl`)
- `scripts/e2e-live.mjs` (31 checks), `tests/activity.test.mjs` (new),
  `scripts/test-with-mock.mjs`, `package.json`, `.github/workflows/build.yml`
- Docs: this file, `ARCHITECTURE.md`, `CW2-SUBMISSION.md`, `CODE-AUDIT.md`,
  `CLASSMATE-FEEDBACK.md`, `HIGHEST-MARKS-ASSESSMENT.md`, `FINAL-AUDIT.md`,
  `VIDEO-*`, `RECORDING-COCKPIT.md`, `EXPERT-TEACHABLE.md`, `AZURE-EVIDENCE-MAP.md`,
  `README.md`, `PROJECT-FILES.md`, etc.
- Azure: Cosmos container `activity`; Key Vault secret `cosmos-key`; Function
  settings `COSMOS_*`; deployed Function zip + static site; no other resources
  changed.


## Latest verified CI (2026-12-27)

- GitHub Actions **run #78, ID `52118237484`, commit `69ee0ec`** — **success**:
  build/tests (incl. `tests/activity.test.mjs`), deploy, health, **31-check E2E**,
  reconciliation. Recording day: open the current latest green run; do not rely
  on a stored ID.


## CW1/CW2 compliance rationale (read this before recording)

**Does this break CW1/CW2 requirements? No — provided it is disclosed as an
additive CW1→CW2 difference and not oversold.**

| Authority | What it says | How Option A fits |
|---|---|---|
| **Coursework 2 brief** (para 55; FTUG `:371`) | “If your implementation differs from your CW1 design in any way, briefly explain why.” | History/activity and the PDF report are additive CW2 additions from classmate feedback; video reflection now explicitly says so (History read-only/claimed/no restore; PDF report additive; both additive CW2 changes). |
| **Detailed guidance** `:1–8` | Implement CW1, but changes/architecture differences are allowed **with a rationale**; “submit whatever you can present… given rationale.” | Rationale: classmate feedback asked for update history/versions; implemented as additive, read-only, admin-only trail; no change to core endpoints/flow. |
| **Detailed guidance** `:55–64` | “Feel free to add more advanced features”; advanced features may differ from taught examples. | Core four advanced remain unchanged; activity is a fifth Function but **not counted as a fifth advanced AI feature** — it is Implementation/UX/trust. If a marker counts it, still exceeds minimum. |
| **Coursework 2 brief** `:51–54` | Full CRUD via REST, Logic Apps/DB/Blob/CI resources, URIs, advanced features clearly demonstrated. | Five public endpoints, five Logic Apps, Blob/Cosmos assets, CI unchanged; video still shows CRUD/URIs/resources/advanced; History is an extra implementation beat, not a replacement. |
| **Rubric 80+** Implementation/Azure | “all components expertly integrated and functional / how resources combine / teachable” | Activity adds a real Cosmos workflow + 5th Function + Key Vault ref + inline UI + tests; PDF report adds a 6th Function using RIPS/Blob/Translator/Language/PDF; they reinforce integration/teachability **only if** demonstrated and described honestly. Does not auto-guarantee 80+. |
| **CW1 design freeze** (`cw1-build/DESIGN-BASELINE-FREEZE.md`) | Core 4 resource classes, 5 endpoints, `/eventID` assets schema required fields, no identity service, UI main blocks locked; additive extensions allowed. | 4 resource classes remain (activity is a second Cosmos container in the same account); 5 endpoints/methods/paths unchanged; assets required fields unchanged; no identity added; History is inside Detail (no new main block/page); pure additive extension. |
| **CW1 identity limitation** | No identity/RBAC/ownership; access is out-of-band capability; Limitations already declare. | Actor is **claimed**; client view hides History UI-only; no fake login/RBAC/authenticated audit; stated in UI, docs, video. |
| **Academic integrity / honesty** | No fabricated claims/audit; AI use acknowledged. | We call it an activity trail, not security audit/WORM; no restore; token: claimed actor, client-claimed snapshots; no fake “who”. |

**Video must say (now in `VIDEO-SCRIPT.md` 4:11–4:38):** History is a read-only
activity trail from classmate feedback, claimed actor/no login/no restore, an
additive CW2 change; the PDF report is a second additive, client-safe,
server-built report export. Do **not** call either a fifth AI advanced feature or
a security audit.

**Current counts after the PDF report:** 6 Functions, 6 KV refs, E2E 31 checks.
History beat is now `1:22–1:45`; PDF beat `1:45–1:54`; DIPS `1:54–2:02`; RAI
`1:12–1:22`. Spoken words 776 (quote blocks); target 4:45–4:50, timeline map
4:55, hard stop 5:00 — **tight; rehearse and cut optional lines if over**, not
core CRUD/advanced/URIs/resources/AI/identity boundary.


## CI after PDF report (2026-12-27)

- Run **#81**, ID `52122788747`, commit `68c7b54` — **success** (31-check E2E incl. PDF report + activity checks; latest verified).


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
