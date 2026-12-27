# Live edge-case tests (manual `npm run test:edge`)

Added **2026-12-28**. Complements the 31-check browser E2E with direct API
boundary/negative checks against the live Azure deployment. **59 checks, 0
failed** at the latest run (2026-12-28, local, after rebrand/UI cleanup).

## Run

```powershell
npm run test:edge
# = node --dns-result-order=ipv4first scripts/edge-live.mjs --config js/config.js
```

- Manual/live; **not part of CI** (CI runs unit/mock + 31-check browser E2E +
  reconcile). This keeps CI runtime/risk lower; edge tests create one temporary
  asset and clean it via DIPS.
- Safe defaults: no seeded asset is edited/deleted; no activity event is created
  for the temp asset (only a no-op probe, which the server skips); temp filename
  `TEST-EDGE-<timestamp>.jpg`; cleanup in `finally`.
- Baseline invariants checked at start/end: **51 wedding (48/2/1) + 8 conference
  (7/1/0)**, 51/51 inspected, no `TEST-EDGE-*`; media blobs also verified
  separately = **118** (`az storage blob list` count, account key, read-only).

## What is covered (59 checks)

| Group | Checks |
|---|---|
| **Baseline / RAI / RIPS** | 51 + 8 counts, statuses 48/2/1, 51 inspected, no Demo in captions/eventNames; RIPS missing id → 404; RIPS wrong `X-Event-ID` → 404; canonical 51 = 2400×3600 |
| **Inspector** | missing url → 400; disallowed host → 400; real 51 JPEG SOF → 2400×3600, image/jpeg; temp fixture → 320×200 |
| **PDF report** | missing params → 400; invalid lang → 400; **draft → 403, no PDF**; missing asset → 404; published → 200, `application/pdf`, 2 pages, `/DCTDecode`; real Irish + insights (`golden aisle lights`, `dusk`, neutral); **no Demo**, no `00:00`, clean event/date; prototype/Unsplash provenance; **fr/es/cy** each → 200 PDF + correct language section; re-seeded 41 → 200 clean caption |
| **Activity API** | missing params → 400; unsafe assetID → 400; OPTIONS → 204; invalid action → 400; oversized body → 413; valid **no-op inspect → `saved:false skipped`**, no History version added |
| **Translator** | ga/fr/es/cy → 200 non-empty real translations; empty → 400; >180 chars → 400 |
| **Insights** | real caption → key phrases + neutral; empty → 400; >500 chars → 400 |
| **QnA** | pair 14 "Are these real client photos?" → prototype + licensed Unsplash answer, not "marked Demo"; empty question → 400 |
| **Temp CRUD / concurrency / allowlist** | IUPS → 201; RAI propagation; RIPS readable with width 0; ETag present; Inspector → 320×200; UIPS metadata → 200; **stale ETag → 412 and caption unchanged**; **forbidden filePath/eventID/userID → 400 and unchanged**; temp still evt-cw2-demo / original path / B01089121 |
| **DIPS cleanup** | DELETE → 204; RIPS 404; RAI back to 51, no TEST-EDGE; original + preview Blob HEAD → 404; final baseline 51/8 + 51 inspected |

## Result

```
EDGE SUMMARY: 59 passed, 0 failed
EDGE LIVE PASS
```

No new defects surfaced in this run; earlier real fixes (PDF date-only/UTC, clean
Demo data, CORS/visibility, no-op History assertion) remain verified. Existing
suites also green: `npm run test:local`, `cloud-health` PASS, browser E2E **31
checks PASS**, CI run #91 success, reconcile success in CI.

## Not covered / limits

- Non-JPEG report → 415 not exercised live (system is JPEG-only; would require a
  temp non-JPEG asset); enforced in `functions/report` (`FF D8` check), unit/E2E
  do not create such an asset.
- Network failure / cold-start retry / offline UI, 20 MB upload rejection,
  >50-file batch, QnA RIPS-down fallback, PDF Translator/Insights failure path
  (live services succeeded), and full responsive/a11y matrix beyond E2E axe are
  not all covered by this script; existing E2E + unit tests cover the normal
  paths and axe 0 across admin/detail/History/Review/client.
- Activity is best-effort/claimed, not atomic/audit; no restore/WORM; see
  `ACTIVITY-TRAIL.md`; this test proves the no-op skip and validation, not
  transactional sync.
- Edge tests call live Azure resources; running them many times adds read logs
  and a temp asset lifecycle, no persistent business data (no activity for the
  temp asset; DIPS removes blobs/doc).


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
