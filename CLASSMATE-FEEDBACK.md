# Classmate feedback — triage & options (2026-12-27)

Recording postponed by user; time is available. This is a product/rubric triage,
**not** a claim that everything should be built. No runtime changes made yet.

## 1. Status of each suggestion vs. the live system

| # | Suggestion | Current state (evidence) | Genuine gap | Recommended action |
|---|---|---|---|---|
| 1 | **Inspection: single-image update history / audit log / versions / who-can-see** | Inspector only extracts & persists real JPEG metadata (`functions/inspect/index.js`; width/height/sizeBytes). Review delete is a safety preview only. No history/version store; no audit trail. | Audit/activity trail; before/after versions; actor; visibility. **"Who" cannot be authenticated**: no Entra/RBAC/owner (tenant blocked; CW1 out of scope); `userID/userName` is configured/claimed, not verified. Client view is UI-only. | **Flagship candidate only if we want a real v2.** Must be honestly named an *activity trail* with *claimed actor* unless identity is added. New Cosmos store/workflow/Function + UI timeline + tests. Design first; don't fake "security audit". |
| 2 | **System / API view** | Ops evidence already exists: Azure Portal (28 resources, Function App 4 functions), GitHub Actions #76 deploy-job steps, `scripts/cloud-health.mjs`, `scripts/reconcile.mjs`, `scripts/e2e-live.mjs`, `ARCHITECTURE.md`, `URI-TABLE.md`, `AZURE-EVIDENCE-MAP.md`. | No end-user "System/API" page. Adding one mostly duplicates ops tooling; a public status/endpoint page risks exposing capability URLs; an admin-only page has no auth boundary. | **Defer/skip** unless classmate names a concrete user need (e.g., API docs for integrators). Not a CW2 requirement. |
| 3 | **Status change** | **Already live**: detail edit form has Status select; Save → UIPS (status allowlist); tabs 48/2/1 & 7/1/0; E2E status tabs; search/sort honor status. See `index.html` edit form, `js/app.js` UIPS, `CW2-SUBMISSION.md`. | Discoverability only: some testers may not notice Status is editable inside the detail form. | **Already done.** Optional micro-UX: clearer label/help text or quick status pill; do not rebuild. Ask classmate where they looked. |
| 4 | **Stats dashboard** | Partial: hero computes 51 photos / 43.9 MB / 51/51 inspected from live docs; status tabs show 48/2/1; event switch shows 8/7/1/0. No dedicated analytics view. | Per-status distribution/bytes/inspected summary, maybe upload timeline. Client-side derivable; no new backend needed. | **Low value/medium clutter.** If wanted, a compact read-only "Event summary" modal is cheap (1–2h) but not a rubric differentiator. Not first choice. |
| 5 | **Edit various data & tags** | **Partial**: caption, fileName, status editable (UIPS allowlist); width/height/sizeBytes/contentType are server-managed by Inspector; event metadata/blob paths/user fields immutable (security). **Tags are not modelled**; Insights chips are ephemeral search topics, not persisted tags. | User-curated tags: schema (`tags` array), UIPS allowlist, input+chips, search/client view, tests. Would need a UIPS native workflow change + redeploy. | **Worthwhile smaller full-stack feature if we do a v2.** Distinct from AI insights (user-authored vs AI-derived); medium effort/risk. |
| 6 | **Translate** | **Already live**: Advanced #2, server-side Azure AI Translator v3, 4 languages (Welsh/Irish/French/Spanish), Key Vault key/region, Save persists via UIPS; live 200; E2E Irish + Save. | No batch, only 4 languages; caption field only. | **Already done.** No new work; tell classmate where it is (detail → Translate). |
| 7 | **Download picture / text / PDF report** | **Picture already live**: original JPEG via real `Save`/`Download original` + persistent download cards + manual blob fallback; real-mouse download 2,508,008 B; E2E. | No text report, no PDF report; QnA answers are on-screen only. PDF requires new generator/dependency/Function/report layout; text export small. | **Picture done.** Text/PDF = new product scope; low CW2 value; **defer** unless classmate gives a must-have use case (e.g., client delivery PDF). |
| 8 | **CRUD UX optimization / "功能变形"** | Strong: single detail edit/Save, upload progress, Review delete dialog (Cancel keeps photo, only Delete permanently deletes), download cards, Ask no-match/contact, focus trap/inert, axe A/AA 0, client view, English custom file picker. | Vague ask; no concrete friction named. "功能变形" unclear (workflow variations? bulk operations?). | **Ask for concrete examples** (e.g., which screen/step/expected result). Don't guess or add random UI churn. |

## 2. What this means for the project

- **5 of the 8 asks are already covered or mostly covered**: status edit, translate,
  primary edits, picture download, CRUD UX. The classmate may not have explored
  the detail form / Photo help / client view.
- The **genuine new asks** are: (a) audit/activity log + version history,
  (b) user tags, (c) stats dashboard, (d) text/PDF report, (e) System/API view.
- For **CW2 highest band**: audit/versions and tags could deepen
  Implementation/Azure integration and "significant value", but they are not
  required; the four advanced features already exceed the brief. Adding UI-heavy
  dashboards/PDF does not clearly move 80+ and risks the 4:55 video/time budget.
- **Hard honesty constraint:** "who modified it / what can they see" cannot be
  truly implemented without identity/RBAC. An audit trail could store
  `actor = claimed userID/userName` and show the timeline only in the admin UI
  (client view hidden) — that is **not** a security audit or authorization.
  Do not call it that. If identity is required, it remains blocked by tenant.

## 3. Options (recommended order)

### Option A — Flagship: activity trail + version history (2–3 days; medium-high risk)

Scope if chosen (strict, to keep honest):

1. **New Cosmos container** `activity` (or `audit`), partition `/assetID`
   (or `/eventID` for event-level queries); immutable event documents:
   `{id, assetID, eventID, action, actor:{id,name}, at, changes:[...], before/after snapshots for editable fields}`.
2. **Write path**: on upload, metadata update, status change, tag change, and
   delete attempt. Prefer a **new `frameharbour-native-audit` Logic App** with the
   existing Cosmos connection (or a small Function) so the audit doc is
   server-written; the client only triggers it. Record `actor` as **claimed**
   (from the configured user); server timestamp is authoritative.
3. **Read path**: `/api/history` (new Function or Logic App) returns events for
   an asset; UI "History" inside the same detail modal (no separate advanced
   page) shows timeline: time, actor (claimed), fields changed, before → after;
   versions list; optional restore via existing UIPS with ETag.
4. **Visibility**: timeline only in admin detail; client view hides it (UI-only
   boundary, state clearly). No claim of server authorization.
5. **Delete semantics**: keep "Review delete permanent" as is; record a delete
   event in the activity store before DIPS; optionally allow restore **only as
   a separate later decision** (it changes the "cannot be undone" promise).
6. **Tests**: unit for event building/redaction; E2E upload → edit → status →
   history visible → client hidden → DIPS → baseline; axe on timeline modal;
   CI; docs; update video script (adds ~8–12s; trim elsewhere).
7. **Not included**: authenticated "who", RBAC, tamper-proof/WORM audit,
   approval/undo queue. Say so.

**Honest value:** genuine product feature (photographers/clients can see what
changed); strong Cosmos data modelling + native workflow integration; a good
"second iteration" story from classmate feedback. **Risk:** new workflow/
container/deploy; must test live; current Review/delete wording and video need
updates; without identity the "who" is only a claimed label.

### Option B — Light batch: user tags + compact event stats (≈1 day; lower risk)

- Add `tags` (string array, sanitized, max e.g. 8 × 24 chars) to asset metadata:
  UIPS allowlist → Save; input in detail; chips on cards/detail; search includes
  tags; client view read-only; tests + E2E. Requires modifying/redeploying UIPS
  native workflow.
- Add a compact read-only **Event summary** (counts by status, total bytes,
  inspected count, maybe top tags) derived from loaded assets — no backend.
- **Not** audit, not PDF, not System/API page, not auth.
- Video can show tags + summary in ~5–8s; still needs script/tests updates.

### Option C — Do not touch runtime; record from current system; log all feedback as roadmap

- Lowest risk, best for CW2 time; current system is already 80+ competitive.
- Add these to `PRODUCTION-ROADMAP`/`GAP-REGISTER`; tell classmate which asks
  are already live and which are future work.

### Not recommended now

- **Full PDF report generator**: new dependency/runtime/Function/report layout;
  little CW2 value; high test surface.
- **System/API page**: duplicates Portal/GitHub/health scripts; exposure risk.
- **Full stats dashboard**: client-side padding; low impact on 80+.
- **"功能变形" without concrete examples**: ask classmate for specifics first.
- **Auth-dependent audit "who"**: blocked/no fake; do not build a pseudo-RBAC
  just to satisfy the suggestion.

## 4. Recommendation

If time is genuinely available and you want a **meaningful v2** rather than UI
padding: **Option A (activity trail + version history)** is the only classmate
idea with enough depth to be more than a checklist feature; **Option B (tags +
summary)** is the sensible smaller package. **Do not do both A and B before the
first recording unless you can still finish and test comfortably**; A alone is
already a substantial change.

Before coding Option A, decide these product semantics with the user:

1. Is **"actor = claimed profile"** acceptable (no login/RBAC)? It must be
   labelled as claimed, not secure audit.
2. Should history cover **edits only** or also **upload/delete**? Delete events
   need a separate activity store because the asset doc disappears.
3. Is **restore** in scope? If yes, "Delete permanently / cannot be undone" must
   change; if no, history is read-only timeline + before/after.
4. Visibility: admin-only timeline; client view hidden (UI only). Accept that
   this is presentation, not enforcement.
5. A fifth "advanced" label is **not** needed; audit belongs under
   Implementation/Azure integration. Keep the four advanced features as-is.

## 5. Reply template for the classmate

> Thanks — very useful. Some of these are already live: status editing is in
> the photo detail form (Save), caption/fileName editing and four-language
> translate are there, original JPEG download with progress/fallback works, and
> Review delete is a two-step safety dialog. I've logged audit/version history,
> user tags, event stats and text/PDF export as v2 items. One constraint: the
> current design has no login/RBAC (CW1 explicitly out of scope; tenant blocks
> Entra app registration), so an "audit log" can record a claimed actor and show
> a timeline in the admin UI, but it cannot honestly promise authenticated
> "who" or server-enforced visibility. If we add history, I'll label it
> accordingly rather than fake security. Could you point to the exact CRUD
> screen/steps where you'd like a different flow? That would help more than a
> generic "UX optimization".


## 6. Implemented — Option A (2026-12-27)

User selected **Option A**. Default semantics implemented (no extra confirmation
requested): claimed actor; history covers upload/inspect/edit/status/delete;
**read-only, no restore**; Review delete remains permanent; admin-only inline
History in the same detail; client view hides it (UI-only). See
`ACTIVITY-TRAIL.md` for data model/API/tests/boundaries.

Outcome: Cosmos `activity` container (`/assetID`); new Function `/api/activity`
(5th handler); Key Vault secret `cosmos-key` + `COSMOS_*` settings (6 KV refs);
inline `<details id="historyPanel">` in detail; events `v1 Uploaded → v2 Inspector
metadata → v3 Edited → v4 Status changed → v5 Deleted`; server owns version/time/
diff, actor+before/after claimed. Unit `tests/activity.test.mjs`; E2E now **28
checks PASS** (history a11y 0, upload+inspect, edit+status, delete, client hidden);
live E2E passed; baseline 51/8. Still no identity, no restore, no WORM; baseline
assets have no backfilled history; E2E/temp activity events remain after temp
delete. **PDF report export added (2026-12-27)** after classmate feedback: server-side `/api/report` reads RIPS canonical + original JPEG, includes real Irish Translator + Language insights, returns a 2-page PDF (admin + client detail; published-only; JPEG-only; client-safe/no audit data); see `PDF-REPORT.md`. Picture download was already live; **text export is not implemented**; tags/stats/System view remain deferred.
