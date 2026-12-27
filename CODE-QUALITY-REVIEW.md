# Functional code quality review

Date: **2026-12-28**. Scope: runtime front end (`js/app.js`, `index.html`,
`css/styles.css`), Azure Functions (`functions/{inspect,translate,insights,qna,activity,report}`),
Logic Apps definitions, deploy/pack/CI scripts, test scripts. Review was
read-only static analysis + live tests; no large refactor before submission.

## Verdict

For the CW2 scope the functional code is in good shape: explicit validation and
HTTP status boundaries, server-owned IDs/timestamps/versions, clear claimed-vs-
verified labels, safe DOM rendering, no hardcoded secrets, dependency audit
clean, and layered tests (local unit/mock + browser E2E 31 + live edge 60 +
CI health/reconcile). **No high-severity bug was found in this pass.**

Three code-quality issues were found and fixed now (below); the remaining
findings are architectural/maintainability limits, documented rather than
silently worked around.

## Checks run

| Check | Result |
|---|---|
| `node --check` on all JS/MJS (app, Functions, tests, scripts) | PASS |
| `npm audit --prefix functions/report --omit=dev` | **0 vulnerabilities** (pdf-lib only dependency) |
| TODO/FIXME/debugger/console.log in runtime | none; only CLI test scripts log |
| Dangerous DOM sinks | only `select.innerHTML = ''` (constant clear); user/API text via `.text()`/jQuery text; no user HTML injection path |
| Hardcoded secrets in tracked code | none; Function secrets via Key Vault refs/MI; `js/config.js` gitignored |
| Caption/activity limits | UI/upload caption `maxlength=180`, activity snapshot clamp 180; aligned |
| Unused CSS classes (heuristic) | 0 obviously unused |
| Live tests after fixes | local PASS; edge **60/0**; E2E **31**; baseline 51/8; 118 blobs |
| CI | run #93 success before this review commit; this commit triggers a new run |

## Fixed in this pass

1. **Root HTML/CSS still had 15 em dashes** after the earlier dash sweep (only
   subdirectories were scanned). Removed from `index.html` (title, placeholders,
   initial `-` placeholders, disclosure/history text, delete-review list, footer
   provenance) and one CSS comment; ASCII `-` / ordinary punctuation. Code files
   now have **0 em/en dash characters** (Markdown prose still has them).
2. **`functions/activity` error messages were swapped** for inspect/edit
   validation (the validation logic itself was correct: inspect checked editable
   fields, edit checked inspect fields). Messages now describe the actual rule
   (`inspect may only change width/height/sizeBytes/contentType; ...`;
   `edit/status may only change fileName/caption/status; ...`). Also added HTTP
   **408** to the Cosmos retry status list (still retries 401/429/5xx with jitter).
3. **Inspector host allowlist failed open**: with `ALLOWED_MEDIA_HOST` unset,
   `functions/inspect` allowed **any** `*.blob.core.windows.net` URL. Fix:
   fail closed when unset, and set Function App setting
   `ALLOWED_MEDIA_HOST=frameharbour20261120.blob.core.windows.net`. Edge suite
   now asserts another blob account (`some-other-account.blob.core.windows.net/...`)
   is rejected (400) while the real 51 blob and temp fixture still parse
   (2400×3600 / 320×200). E2E auto-inspect still passes after the change.

Earlier same-day functional fixes now covered by tests: PDF event date date-only
+ UTC timestamps; clean prototype data/no `Demo` in UI/PDF/QnA pair 14; Inspector
result card + History no-op linkage; PDF published-only 403; hero/Detail UI
hierarchy cleanup.

## Remaining findings (not fixed; severity / rationale)

| Severity | Finding | Impact / disposition |
|---|---|---|
| **Medium** | **Activity version race / no idempotency**: `nextVersion()` is max(version)+1 in a separate query before create; concurrent POSTs can compute the same version and duplicate events; a browser retry can duplicate an event. Activity is best-effort and written after UIPS/IUPS/DIPS, not atomic with `assets`, so a failed POST leaves an asset change without a History row (UI warns). | Does **not** break CRUD or current 31/60 tests (serial flows). It is the main reason History is an activity trail, **not audit/job-log/snapshot**; no restore. Proper fix = server-side journal/outbox or Cosmos change feed + idempotency key/optimistic concurrency; out of CW2 scope; documented in `ACTIVITY-TRAIL.md` and final audit. |
| **Medium** | `functions/report` has **no unit test**; report PDF bytes/real services are covered by live E2E/edge only (CI runs E2E, not edge; `test:edge` is manual). `pdf-lib` must be installed for deploy (`node_modules` gitignored; packer includes it; deploy script auto-installs). | Regression risk if someone edits PDF layout/date formatting and only runs unit tests. Mitigation now: E2E asserts page count/JPEG/real Irish+insights/date-only/UTC/no Demo; edge tests 5 report cases (ga/fr/es/cy, draft 403, 404, missing/invalid params, re-seeded 41). CI E2E covers live report; acceptable for CW2; add PDF unit/visual test post-submission. |
| **Medium/Low** | **E2E is coupled to baseline data**: 51/8 counts, 48/2/1 statuses, `51-aisle-lights.jpg`, `04-holding-hands.jpg`, caption phrases etc. Rebranding, 41 deletion/re-seed and 51 caption edit each required E2E edits (one CI failure was a stale "baseline History=0" assumption). | Tests are strong for the fixed demo dataset but brittle if data changes. Better: derive expectations from a manifest or seed a dedicated fixture event; may change E2E scope; not necessary for final. Current E2E selects 51 explicitly and compares History count before/after no-op. |
| **Low** | `js/app.js` is a ~2,276-line single file using `var`/jQuery-style code; no modules, no lint/typecheck; test helpers duplicated between `e2e-live.mjs` and `edge-live.mjs` (`fetchRetry`, `mediaUrl`, PDF text decode). | Maintainability, not correctness. A module split/ESLint/TypeScript would be nice for a production codebase but is a needless regression risk before the video. |
| **Low** | `recordActivity`'s `historyWarned` flag never resets; after one history failure, later failures only set the History status (no new toast) for the rest of the session. | Minor UX; History status still shows the error and failure never silently pretends success. |
| **Low** | Direct API `activity` snapshots truncate caption to 180 chars (UI/upload maxlength is 180, so normal UI flows align); a direct API caller can send >180 and see truncation in before/after while PDF supports up to 1800. | Not reachable via UI; server validation/clamp is intentional for the activity store; note for API users. |
| **Low** | `functions/report` accepts a canonical RIPS `fileLocator` on any `*.blob.core.windows.net` host as long as path contains `/media/originals/` (RIPS is trusted, ID/eventID verified). | Canonical doc is not attacker-controlled; no observed issue. Could restrict to `MEDIA_BASE` host for defence-in-depth; not changed now. |
| **Info / known boundaries** | No auth/RBAC/owner; actor is claimed; client view hiding is UI-only; History read-only/no restore/no WORM; PDF anonymous + published-only + JPEG-only; no CSP/custom security headers on static Blob site; Functions manual deploy; alert test email blocked; scale probe bounded. | All previously documented and disclosed; not newly introduced; required honesty boundaries for CW1/CW2. |

## Strengths worth keeping

- Fail-closed host allowlist for Inspector (after fix), fixed timeouts, Range cap,
  JPEG magic/SOF validation, no redirects.
- UIPS allowlist confirmed live: stale ETag → **412**, forbidden
  `filePath/eventID/userID` → **400** and unchanged.
- Activity API validates actions/snapshots/fields, computes diff/version/time
  server-side, returns generic storage errors (no Cosmos diagnostics), retries
  transient auth/rate with jitter; no-op inspect explicitly skipped.
- PDF: RIPS canonical read + ID/eventID verification, original JPEG only (FF D8),
  real Translator/Insights best-effort with truthful unavailable text, WinAnsi
  sanitization with Unicode escapes, publish-only 403, provenance/no-Demo, no
  secrets or signed URLs in PDF.
- Front end: text-safe DOM writes, event delegation, ETag concurrency handling,
  focus trap/inert background, live status regions, no Chinese UI/log text,
  axe 0 across admin/detail/History/Review/client.
- Tests: unit/guard tests + 31 browser E2E + 60 live edge checks + CI health,
  reconcile and activity unit; all currently green.

## Recommendation

**Do not refactor now.** The only substantive architectural gap is the
best-effort/claimed activity trail (no atomic sync or restore), which is
intentionally out of CW2 scope and already documented. Freeze code for the
video; post-submission, if continuing the project: server-side journal/outbox +
idempotency + snapshots/soft-delete restore, report unit/visual tests, and
manifest-driven E2E as the first improvements.
