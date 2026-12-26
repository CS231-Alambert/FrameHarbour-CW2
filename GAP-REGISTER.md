# CW2 gap register (updated 2026-12-22)

Authority order and evidence: `HIGHEST-MARKS-ASSESSMENT.md`. The CW2 rubric is
in `CourseHandbook-Requirement/Coursework 2.docx` (table 1) and
`CourseHandbook-Requirement/handbook_dump.txt:1091-1200` — **not missing**.
The two `guidance/` subtitle files plus the CW2 brief/Handbook and CW1 deck
remain the requirement sources.

## A. Must complete before submission

| # | Gap | Severity | Current state | Action |
|---|---|---|---|---|
| A1 | **No recorded video** | Critical — video is the only submission | Script/plan ready; no recording | Record 4:45–4:50 (script map to 4:55 ceiling; hard stop 5:00), camera on, show CRUD + resources + URIs + advanced + CI + limitations/reflection/AI |
| A2 | **GitHub Actions run** | ✅ Resolved | CI + **auto-deploy + per-event health + 24-check browser E2E** green; latest `51971034303` (`82f34e1`); earlier `51936533504` failed only E2E clipboard expectation, `51936475993` YAML step-name quote; artifact `frameharbour-web`. Repo: https://github.com/CS231-Alambert/FrameHarbour-CW2 | Show latest green run + E2E step + artifact in video |
| A3 | **Real photos + real event data** | Critical for "real deployment" and video | ✅ **59 licensed Unsplash demo JPEGs across 2 events**: 51 wedding (`evt-cw2-demo`, 48 published/2 draft/1 archived) + 8 conference (`evt-cw2-conference`, 7 published/1 draft); 59 originals 48,597,286 B + 59 previews 3,559,722 B live; 118 blobs/59 docs; all inspected; 12/page; bulk upload/auto-inspect; captions `Demo · ...`; conference authors unresolved honestly; demos not student's own | Prefer replacing with own JPEGs + real events; if retaining, disclose both licensed demo events in video |
| A4 | **Record from current live deployment** | High | Site 200; 5 native workflows; 2 connections; Functions inspect/translate/insights/qna; QnA 20; **59 docs/118 blobs in 2 events**; statuses 55/3/1; real contact mailto; 5 alerts; auto-deploy + health + 24-check E2E + reconciliation green; latest pre-B-round `51938795698` (`4089f48`); 8 alerts + Log Analytics + budget | Use current resource names/URLs/counts only; never show old `frameharbour-rg` resources or pre-multi-event counts |
| A5 | **AI acknowledgment** | High (declaration + academic integrity) | Generic wording in `HIGHEST-MARKS-ASSESSMENT.md §7`; closing section added to `VIDEO-SCRIPT.md` | Edit to true use, say it in video, repeat in Blackboard declaration/comment |
| A6 | **CW1 feedback: focused reflection** | Medium (video quality; CW1 feedback) | Video script now has a focused reflection on resource boundaries, orphan window, SAS vs identity | Rehearse naturally; don't overrun |

## B. Reference materials

| # | Item | Status |
|---|---|---|
| B1 | Lab 10 (CI/CD) | ✅ `lab10_dump.txt` present; Lab 10 uses Azure DevOps; detailed guidance accepts Git/GitHub Actions → GitHub Actions primary, `azure-pipelines.yml` optional |
| B2 | Lab 11 (QnA) / Lab 12 (Translator) | ✅ **QnA implemented**: Custom QnA project `frameharbour`, deployment `production`, 20 FAQ pairs (14 platform + 6 contextual Photo help), Gallery help + **Photo help inside the asset lightbox with task action buttons**; four advanced features live: JPEG inspector Function, Translator Function, Azure AI Language caption insights, and Custom QnA. `QNA-SETUP.md` documents resources/operations. |
| B3 | Standalone CW2 rubric | ✅ **Found**: `Coursework 2.docx` table 1 + Handbook `:1091-1200`; earlier claim "no rubric file" was wrong |
| B4 | Week 10–12 PPT | ✅ present |
| B5 | Lecturer CW1 explanation video | Present (8:53); CW1-only context; audio not transcribed (no model weights offline); CW2 sources above are primary |

## C. Deliberate differences / limitations (state honestly)

| # | Difference / limitation | Why / status | Risk & how to handle |
|---|---|---|---|
| C1 | Native Blob/Cosmos connectors | ✅ Resolved 2026-12-14: IUPS Create blob (V2) → Create document (V3); RAI Get all documents (V3); RIPS Get; UIPS Get → Replace; DIPS Get → Delete blob → Delete document. Function CRUD adapter deleted | None from architecture; show native definitions/run history |
| C2 | CI/CD is GitHub Actions, not Azure DevOps | Detailed guidance explicitly allows Git/GitHub Actions; brief says Git/Azure DevOps; Lab 10 shows Azure DevOps. GitHub Actions has real successful runs | Explain in one sentence if needed; no points lost |
| C3 | Static read-only 30-day SAS, not per-asset/per-event signed URL | CW1 limit acknowledged; browser carries one read SAS; no identity service | State as capability access, not authentication; keys stay server-side |
| C4 | **Preview/thumbnail implementation** | ✅ Resolved 2026-12-22: browser `makeThumbnail` generates max-720 px JPEG preview; IUPS writes original + preview; `thumbPath` uses `/media/thumbs/...`; DIPS deletes original, preview and document. No server-side transcoding. CW1 said photographer-exported previews; browser generation is a minor implementation difference | Explain in video if useful; data model and paths now have real preview objects |
| C5 | No identity service / roles | CW1 limitation, outside Labs 1–6; no auth in app/Functions | Must not claim authenticated private access; state in limitations |
| C6 | Demo event / licensed stock photos | Gallery has **51** licensed Unsplash demo photos under `FrameHarbour Demo Event`, demo venue `Belfast`, captions enriched (`Demo · ...`); read SAS renewed to 2027-01-21T08:27Z. Final CW1 removed the earlier fabricated `The Glasshouse, Belfast`; venue now only a demo configuration value | If retaining, disclose licensed demo photos/demo venue in video; preferably replace with own photos/real event before recording |
| C7 | No in-app video upload | CW1 deck media = high-resolution JPEG; CW2 brief = images/files; "video" in sources = recorded submission (detailed guidance `:67-71`) | **Not a gap.** Do not add video upload unless teacher gives an explicit new written requirement; see `HIGHEST-MARKS-ASSESSMENT.md §2` |
| C8 | `filePath`/`thumbPath` shapes differ from CW1 schema: `/media/...` and full URL, not `media/...` path | Native Blob `Path`/full URL representation; semantics preserved | Document/explain briefly as implementation detail; optional normalisation later |
| C9 | 72-hour delivery / 30-day link are not enforced by app logic | 30-day read SAS exists in config; 72h is CW1 business constraint | State as operating/commercial constraint, not enforced access control |

## C1. Production-readiness gaps

See `PRODUCTION-READINESS.md` for the full launch assessment. Main items:
no identity/roles (C5), static read SAS (C3), input trust mostly client-side,
no events table/ownership/retention/erasure (multi-event switching is live via
config), no SLO suites/budget alerts, staging/rollback; create not atomic across
stores; **browser E2E in CI and real contact mailto are now done (2026-12-26)**;
client view is UI-only, not server authorisation. These are stated limitations /
post-submission roadmap; do not fake them in the demo.

## D. Complete / verified

- Front end adapted from Lab 9 Bootstrap/jQuery; gallery, upload, tabs/search/sort/select/grid/list/detail/edit/delete/cover/load-more.
- Real thumbnail previews: browser-generated 720 px JPEGs in `/media/thumbs/`; DIPS removes original + preview + document.
- **59 licensed demo photos live across 2 events**; measured **118 Blob objects** (59 originals + 59 previews), 48,597,286 B originals + 3,559,722 B live previews; **59 Cosmos docs** (2 partitions) all inspected; statuses 55/3/1; 12/page; multi-event switch, status tabs, search, bulk upload/auto-inspect and client view verified; browser E2E in CI (24 checks, temp cleanup) green.
- Missing-asset RIPS/UIPS/DIPS now return 404 (not 502); UIPS replace failure → 409; cloud smoke includes 404 contract and preserves existing gallery IDs.
- All visible controls (tabs, search, sort, select, downloads, nav, details, upload validation, contact visibility) audited; see `INTERACTION-SPEC.md`.
- Five native Logic Apps with real Blob/Cosmos connectors; API connections Connected.
- Blob + Cosmos real resources; DIPS Blob-first order; `X-Event-ID`; CORS/OPTIONS.
- Full browser CRUD + inspect + translate tested on native architecture.
- Four advanced features: JPEG inspector Function (auto-inspect after upload + manual), Azure AI Translator Function, Azure AI Language caption insights Function (key phrases + sentiment; clickable chips search gallery), and Custom QnA (Gallery help, 20 FAQ pairs (14 platform + 6 contextual Photo help), confidence/default answer).
- CI/CD: GitHub Actions connected; real secret; tests/build/artifact; successful runs.
- App Insights resource exists (`frameharbour-inspect-20261120`) + Logic Apps run history.
- `URI-TABLE.md`, `NATIVE-CONNECTORS.md`, `REQUIREMENTS-MATRIX.md`, `HIGHEST-MARKS-ASSESSMENT.md`, evidence.

## Wave 1 native workflow hardening (2026-12-25)

| Gap | Status | Evidence |
|---|---|---|
| UIPS field mass-assignment (protected paths/IDs could be overwritten) | ✅ Closed | Explicit allowlist body; protected/system fields rejected 400; cloud test asserts `filePath`/caption/ETag unchanged after attempt. |
| Lost updates / no concurrency token | ✅ Mostly closed | RIPS ETag; UIPS optional `If-Match`; stale → 412 `stale_etag`; new ETag on 200; client reloads latest on 412/409; browser conflict test passed. Connector-level If-Match race guard **verified** with a temporary stale-ETag probe (`PreconditionFailed`, ETag unchanged); full multi-store atomicity still open. |
| IUPS orphan blobs on partial failure | ✅ Mitigated | Compensation branches: preview fail → delete original; document fail → delete thumb + original; tested with a temporary invalid-Cosmos test workflow: 502 JSON, object count 102→102, test workflow deleted. Process-crash window/reconciliation job still open. |
| IUPS untrusted fields/paths | ✅ Closed for structure | Required fields; safe eventID (≤64, no `/`, `\`, `..`); fileName ≤120; missing/traversal/overlong/empty cases → 400 before any write. No JPEG magic-byte check (L3 partial). |
| DIPS cannot delete after original missing | ✅ Closed | Both blob deletes skip missing files; tested with original manually removed → 204, thumbnail/doc gone. Failure codes added; retries now converge. |
| RAI missing eventID returned 200 [] | ✅ Closed | Returns 400 `missing_event_id` + CORS. Server pagination still Wave 2. |
| Native 404 vs transient failure / missing CORS | ✅ Closed | `Check_get_failure` uses action statusCode: 404 only for Cosmos NotFound; other Get failures 502 JSON/CORS; RAI 502 branch. Verified bogus partition → 502. |
| Multipart validation gotcha | ✅ Documented | Probe workflow showed raw `triggerFormDataValue` is an object; `string(...)` unwraps. IUPS uses Compose guard. Probe deleted. |

## Auto-deploy / CI health (2026-12-25)

- **Auto-deploy:** ✅ done for `main` pushes — build → test → artifact → Azure
  `$web` upload with scoped `$web` SAS secret (`rwlc`, expires 2027-06-30) →
  static smoke → read-only `scripts/cloud-health.mjs`. OIDC was blocked by the
  student tenant's app-registration policy; fallback documented in
  `AUTO-DEPLOY.md`. Verified green run `51802029840`; live marker
  `wave2-ci-auto-deploy`; config hash matched after deploy.
- **Not closed:** staging/rollback/approval, stale-file deletion (SAS has no
  delete), SAS rotation after deadline, browser E2E in CI.
- **Cloud health:** read-only RAI/RIPS/guards; full `test:cloud` remains manual
  (temporary asset) and was green on 2026-12-25.


### Monitoring / alerts (2026-12-25)

- **Done:** action group `frameharbour-alerts` (email owner `Liu-D5@ulster.ac.uk`)
  and five Azure Monitor metric alerts on Logic Apps `RunsFailed` (>4 in 15 min,
  eval 5m, severity 2), one per workflow. Verified enabled; no test email sent.
- **Noise note:** handled 400/404/412 runs still count as failed runs, so the
  alert is a spike threshold (5+ in 15m), not a 5xx-only alert. A log-based KQL
  alert would remove the ambiguity.
- **Not covered:** Functions/QnA/insights/translate failures, static availability,
  storage/Cosmos throttling/cost, SLOs/dashboard/on-call.
- Runbook/commands: `MONITORING.md`.

## RAI Wave 2 pagination (2026-12-25)

- ✅ Optional `limit` (1..100) / `continuation` on RAI; `X-Continuation-Token` +
  `X-Page-Count` response headers exposed; default no-limit up to 1000 docs so
  the 51-item UI remains unchanged. Live: 5 pages of 12+12+12+12+3 = 51 unique;
  `limit=5` returns 5 + token. Probe confirmed continuation token is in action
  output headers. `scripts/cloud-health.mjs` validates pagination after deploy.
- Still open: UI is client-side full-list (not server-paged); event >1000 docs
  would need UI integration; no server-side search/filter/sort.

## E. Recommended order now

1. Replace demo event with real photos/event values if available; otherwise keep/labelled 51 licensed demo photos.
2. C4 closed (real preview path implemented/tested). Decide whether to keep licensed demo photos or replace with own photos.
3. Rehearse and record ≤5:00 video using `VIDEO-PLAN.md`/`VIDEO-SCRIPT.md`; include AI acknowledgment + focused reflection.
4. Submit early (deadline 6 Jan 2027, 12:00 noon; ~15 days from 22 Dec). SAS valid to 2027-01-21.
5. Auto-deploy bonus is now done; monitoring alerts are now done; remaining optional: auth/event model, server-paged UI, batch translate, QnA follow-up prompts, log-based 5xx alert.
