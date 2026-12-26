# Production-readiness assessment — FrameHarbour — updated 2026-12-25 (Wave 1 hardening recorded)

As of 2026-12-22. Deadline: 6 Jan 2027, 12:00 noon (≈14–15 days).

**Verdict:** the system is a strong *deployed cloud-native implementation* with
several launch-grade practices already in place. It is **not yet a public
production service** because identity/authorisation, dynamic short-lived media
tokens, operational alerting and data-governance policies are missing. Those are
the right post-submission/launch roadmap; for CW2, chasing them before the video
is a poor trade. The highest-mark rubric rewards expert integration, a coherent
teachable implementation and a professional demonstration — not extra unverified
services.

## 1. What is already production-minded

| Area | Current state | Evidence |
|---|---|---|
| Architecture | Native serverless: static `$web`, 5 Logic Apps with native Blob/Cosmos connectors, 2 Functions, Translator, API connections, App Insights | `ARCHITECTURE.md`, `NATIVE-CONNECTORS.md` |
| Credentials | Blob/Cosmos keys live in API connection resources; Translator/Language/QnA keys + `rips-url` are in Key Vault, referenced by 4 Function settings via MI; no raw key in browser; `js/config.js`/`infra/00-variables.ps1` gitignored | repo + live settings; `MONITORING.md` |
| Media access | `media` private; read-only SAS with expiry; CORS restricted to static origin; storage CORS GET/HEAD only | live Blob config; SAS renewed to 2027-01-21 |
| Correctness | Native CRUD pass; 12 real preview images; missing assets now return **404** (RIPS/UIPS/DIPS), not 502; UIPS has 409 failure branch | `npm run test:cloud`: `404 contract RIPS/UIPS/DIPS PASS`; `EVIDENCE.md` |
| Data integrity | DIPS deletes original Blob → preview Blob → Cosmos doc; non-destructive cloud smoke asserts existing gallery IDs unchanged; browser preview generation; 12 inspected docs | `tests/cloud-logic.test.mjs`, `EVIDENCE.md` |
| CI | GitHub Actions: checkout v7 for SHA-256 repo, Node 22, env validation, unit/contract/smoke tests, build, artifact `frameharbour-web` | `.github/workflows/build.yml`; successful runs |
| UX | Every visible control has real behaviour; toasts visible; Select mode works; real downloads; fake Access buttons hidden unless `contactEmail` configured; objective status tabs; accessible labels | `INTERACTION-SPEC.md` |
| Reproducibility | generator for native workflows, deployment scripts, runbooks, API connection instructions, manifests/licences for demo data | `infra/`, `NATIVE-CONNECTORS.md`, `../demo-assets/photos/` |
| Advanced features | Functions JPEG inspector (auto + manual), Translator, Azure AI Language caption insights | 51 inspected; Welsh translation tested; insights key phrases/sentiment + chip search tested |
| Observability foundation | App Insights resource exists; Logic Apps run history; structured error responses | resource list; runs |

## Wave 1 hardening completed (2026-12-25)

Five native workflows were iterated without changing URIs or data:
RIPS ETag/400/502 separation; UIPS allowlist + validation + If-Match/412;
DIPS skip-missing original + partial-failure codes; IUPS required/safe-field
guard + compensation cleanup + 201 Location/ETag; RAI eventID 400 + CORS JSON
errors. `tests/cloud-logic.test.mjs` now asserts these contracts live; browser
regression covered 412→reload→Inspect→Delete. Remaining gaps are L1 identity,
L2 static SAS, L3 binary validation, L4 events model, L5 Function/availability/
cost/SLO coverage (Logic App failure alerts are done), L6 staging/rollback and
SAS rotation, L7 full atomicity, L11 demo data, L12 rotation; **L9 browser E2E
and L10 contact config are now done** (2026-12-26); multi-event switching is
live but the events-entity/retention part of L4 remains open. See `NATIVE-CONNECTORS.md` and `EVIDENCE.md`.

## Auto-deploy completed (2026-12-25)

`.github/workflows/build.yml` now has a `deploy` job after `build` (main only):
downloads the built artifact, uploads it to `$web` with the `AZURE_WEB_DEPLOY_SAS`
container SAS secret (`rwlc`, https-only, expires 2027-06-30), checks live
markers and runs read-only `scripts/cloud-health.mjs`. Runs `51801687484`
(first), `51802029840` (full success with health). OIDC was attempted first but
blocked by tenant app-registration policy; runbook/rotation: `AUTO-DEPLOY.md`.

## Monitoring and alerting completed (2026-12-25)

Azure Monitor action group `frameharbour-alerts` (email `owner`) + five
`frameharbour-<w>-failed-runs` metric alerts on `RunsFailed` (>4 per 15m,
evaluated 5m, severity 2), one per Logic App because multi-resource alerts are
not supported for `Microsoft.Logic/workflows`. Handled 4xx runs count as failed
runs, so the threshold is a failure-spike indicator, not a 5xx-only alert.
Runbook/limits: `MONITORING.md`.

## RAI Wave 2 pagination (2026-12-25)

Optional `limit`/`continuation` on RAI with `X-Continuation-Token` and
`X-Page-Count` headers; default no-limit remains a single up-to-1000-doc call so
the current 51-item UI and client-side search/filter/sort are unchanged. Live
pages 12+12+12+12+3 = 51 unique; `limit=5` works; read-only pagination is now
in `scripts/cloud-health.mjs` on every auto-deploy. UI is not yet server-paged;
events >1000 would need that next step. Details: `NATIVE-CONNECTORS.md`.

## 2. Real launch blockers (honest)

| # | Gap | Impact | Minimum launch-grade fix | CW2 impact / approach |
|---|---|---|---|---|
| L1 | **No identity / roles / ownership (client view is UI-only)** | Any holder of a Logic Apps trigger URL can create/update/delete; any holder of read SAS can read gallery; no server-side admin/client distinction. **Client view (`?view=client`) hides write/admin controls as a presentation mode and copies a client link, but a caller can still invoke the API directly.** | Entra ID Easy Auth or APIM/JWT validation in front of Logic Apps; auth on Functions; role claims; owner checks; per-event access grants | CW1 explicitly limited to Labs 1–6 (no identity); **state as limitation**. Do not fake login UI. Post-submission work. |
| L2 | **Static 30-day read SAS in browser config** | Anyone with link can read until expiry; manual rotation; not per-event/per-asset | Function-issued short-lived SAS (e.g. 5–15 min) tied to authenticated event membership; remove static SAS from config | Accepted limitation in CW1; static SAS renewed to 2027-01-21. Dynamic SAS is a good post-submission hardening; risky before video. |
| L3 | **Input trust: structure validated, bytes still client-trusted** | **Wave 1 (2026-12-25):** IUPS now validates required fields, safe `eventID` (≤64, no `/` `\` `..`), `fileName` (≤120), and requires both `File` and `Thumb` before writing, returning structured 400. **Still:** browser checks JPEG MIME/extension and ≤20 MB; API does not inspect JPEG magic bytes/decoded content or scan malware. | Remaining: validation Function/APIM with JPEG magic bytes/decoded image checks, size at API edge, quarantine, audit; front-end size check stays. | Wave 1 closes structural/path validation natively (using `string(triggerFormDataValue(...))` in a Compose guard after a probe showed raw multipart scalars are objects). Do not claim binary validation; state limitation in video. |
| L4 | **Multi-event live, but events are config + no retention/erasure** | **2026-12-26:** two real event partitions (`evt-cw2-demo` 51 photos; `evt-cw2-conference` 8 photos) with a UI switcher, per-event RAI/IUPS/RIPS/UIPS/DIPS routing, `?event=` deep links and per-event client links. **Still:** events are a `js/config.js` array, not an events table; no owner/membership, consent, retention, deletion/export or audit workflow. | `events` container + owner/roles; retention/erasure job; audit log; privacy notice/consent | Multi-event proves the `/eventID` partition design works beyond one demo event; keep CW1 scope limits explicit; do not call it multi-tenant identity. |
| L5 | **Failure alerts added; still no SLOs/dashboards** | **Done 2026-12-25:** action group `frameharbour-alerts` (email owner) + five Azure Monitor metric alerts on Logic Apps `RunsFailed` (>4 in 15m, severity 2). **Still:** no Function/QnA/availability/cost alerts, no dashboard/SLO/on-call, no log-based alert excluding handled 4xx; metric alerts may fire on deliberate 404/412 bursts. | Remaining: Log Analytics + KQL alert for 5xx/unhandled, availability test, App Insights alerts for Functions, dashboard/SLOs, budget alert. | `MONITORING.md` documents resources, thresholds, response and limits; verified 5 enabled alerts + action group; no test email sent. |
| L6 | **CI/CD auto-deploy achieved via scoped SAS fallback** | **Done 2026-12-25:** main push → build/test/artifact → deploy job uploads to `$web` → static smoke + read-only cloud health. OIDC/Entra app registration was blocked by the student tenant (`Insufficient privileges`), so deployment uses a `$web`-only `rwlc` container SAS (secret, expires 2027-06-30); no account key in workflow. **Still:** no staging/rollback, no approval gate, stale files not deleted, SAS must be rotated/removed after deadline. **2026-12-26:** deploy job also runs per-event health + 24-check Chrome-CDP browser E2E (temp upload/edit/delete + cleanup); latest green `51971034303`. | Remaining: OIDC if tenant permits, staging slot, deployment approval, sync/cleanup. | Auto-deploy + automated browser E2E achieved with least-privilege fallback; see `AUTO-DEPLOY.md`. |
| L7 | **Multi-store consistency: reduced but not transactional** | **Wave 1 (2026-12-25):** IUPS failure compensation deletes already-written blobs (verified 102→102 objects when Cosmos target failed); DIPS skips missing blobs on both objects and can retry; UIPS allowlist prevents cross-asset path tampering; RIPS exposes ETag and UIPS rejects stale client ETags with 412; Replace sends `If-Match` and a temporary probe confirmed the Cosmos connector enforces it (stale header → `PreconditionFailed`, ETag unchanged). **Still:** Blob + Cosmos are not one transaction; a crash/cleanup failure can orphan objects; no reconciliation job/idempotency key; no scripted end-to-end race test. | Remaining: scheduled reconciliation/orphan sweep, idempotency key, APIM/Function validation, scripted race test. | Wave 1 closes the practical orphan/lost-update paths for the demo and is documented honestly; do not claim fully atomic. |
| L8 | **Advanced features coverage / limitations** | Four live features: inspector (auto + manual), Translator, Azure AI Language insights, and Custom QnA FAQ (20 pairs, 14 platform + 6 contextual Photo help, `language=en`, confidence/default answer). Limitations: no batch translate; insights/QnA English only; QnA is a curated FAQ, not a generative chatbot; Functions are anonymous. | Batch translate; multilingual QnA; QnA follow-up prompts; auth on Functions. | Four features exceed "multiple"; QnA adds real Lab 11 coverage and is integrated in Gallery help. |
| L9 | **Automated browser E2E in CI — done, still no staging/a11y audit** | ✅ **2026-12-26:** zero-dependency `scripts/e2e-live.mjs` (headless Chrome via CDP) runs in the deploy job after health; **24 checks**: admin/status/search, multi-event, contextual Photo help + action, client view, copy-client-link (clipboard or explicit fallback), temporary UI upload → auto-inspect → edit → delete → RIPS 404 → gallery restored, hygiene (0 JS exceptions/failed resources/console errors); temp asset cleaned in `finally`; failure screenshot artifact. Latest CI `51971034303` green. **Still:** against live rather than staging; human/CPU/a11y audit manual; no load test; mutating temp upload uses production namespace `E2E-*` and relies on cleanup. | Staging target + axe/a11y + load tests; keep temp namespace cleanup. | Strongest possible evidence for “flawless deployment/integration” within a student budget; `EVIDENCE.md`, workflow, `scripts/e2e-live.mjs`. |
| L10 | **Access contact configured — real mailto, no approval workflow** | ✅ **2026-12-26:** `contactEmail=2455943464@qq.com` in gitignored live config; `Email the photographer` + footer Contact show real `mailto:…?subject=FrameHarbour%20access%20request`; visible in admin + client views. **Still:** out-of-band email, no request tracking/approval/expiry; personal QQ address is public in browser config. | Real access-request workflow with approval/expiry; alias/role address; consent copy | No fake control: mailto is real; state it is out-of-band and identity/roles remain roadmap. |
| L11 | **Demo data / privacy** | **59 licensed Unsplash demo photos across 2 demo events**: 51 wedding + 8 conference; captions `Demo · ...`; statuses 55/3/1; authors unresolved for new conference batch recorded honestly; not client data | Own photos + consent; privacy policy; retention; no client PII | Disclose as licensed demo photos (two events) and do not present them as Da Liu’s own; replace if own photos available. |
| L12 | **SAS/secret rotation & cost guard** | SAS expires 2027-01-21; secrets in API connections/Function settings; no rotation policy; resources left running | Rotation runbook, budget alerts, cost review, deletion/archival policy | SAS valid past deadline; mention manual rotation; budget alerts optional. |

## 3. Recommended order for the remaining ~14 days

### Must do (highest marginal score)

1. **Record the ≤5 min video** using the current live system (2 events: 51
   wedding + 8 conference; statuses 48/2/1 and 7/1/0; previews, native
   workflows, inspect/translate, contextual Photo help, client view, CI +
   browser E2E, 404 contract, limitations, focused reflection, AI acknowledgment).
2. **Keep the data set**: 59 licensed demo photos across 2 events are uploaded/
   inspected; replace with own photos only if available and quick; don't restart data churn.
3. **Use launch-readiness in the narrative** — not by adding unverified services:
   - "I chose managed serverless resources, kept keys in API connections, made
     media private, added real previews, tested missing-asset 404s and kept the
     cloud regression test non-destructive."
   - Then state what a public launch still needs: identity/roles, dynamic
     short-lived SAS, retention/erasure, monitoring/alerts, automated deployment.
4. **Verify the final live state and submit early** (Jan 4–5 target, deadline Jan
   6 noon).

### Low-risk optional improvements (only if video is already recorded)

- ~~Set real `contactEmail`~~ — done 2026-12-26 (`2455943464@qq.com`); maybe add a short privacy note.
- ~~Add auto-inspect after upload~~ — already live (before 2026-12-25); E2E verifies it.
- Optional GitHub Actions auto-deploy in a **separate workflow** (bonus) — keep
  the existing CI green and don't risk the deadline for a bonus.
- Add App Insights alert rules/dashboard; show if time.

### Do not do before submission

- Full auth/Entra/APIM/event CRUD/retention system — big scope, would change the
  CW1 architecture and consume video/rehearsal time.
- Dynamic SAS rewrite without fallback/rollback; current static SAS is valid to
  2027-01-21 and documented.
- In-app video upload (not required; CW1 media is JPEG).
- QnA is now implemented (fourth advanced feature); avoid expanding it into a generative chatbot — curated FAQ + confidence is enough.
- Overclaim "production-ready/secure" in the video; present it as a **deployed
  cloud-native CW1 implementation with explicit limitations and a launch roadmap**.

## 4. How this maps to the 80+ rubric

| Rubric | 80+ wording | How the current + launch-readiness story helps |
|---|---|---|
| Implementation 35% | exceptional, all components expertly integrated, teachable | One asset lifecycle across native connectors, previews, 404 contract, non-destructive tests, real UI controls; explain failures/limitations |
| Azure Resources 35% | masterful use, flawless deployment/integration, teachable | Show live RG, API connections, native run history, App Insights, CI; explain Blob vs Cosmos roles, private media, key boundaries |
| Advanced Features 20% | expert integration, significant value | Auto-inspector writes metadata via UIPS; Translator server-side; Azure AI Language insights extract key phrases/sentiment and drive gallery search; Custom QnA answers client FAQ in Gallery help with confidence/default-answer; all integrated in the same SPA |
| Video 10% | exemplary, publishable, clearly structured, teachable | 4:45–4:50 narrative (script map to 4:55 ceiling; hard stop 5:00), face, real data, clear problem→architecture→lifecycle→advanced→CI→limitations/reflection→AI acknowledgment |

**Bottom line:** aim for a *credible, honest launch-ready implementation* and
demonstrate it well. The highest score comes from synthesis and evidence — not
from pretending this is an enterprise-authenticated product. Finish the video;
use the launch gaps as your sophisticated limitations/reflection, and only then
harden further.


## Production hardening added 2026-12-26 (see `PRODUCTION-ROADMAP.md`)

- **Secrets:** Function App system-assigned Managed Identity + Key Vault
  `frameharbour-kv-20261226`; `TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY` are
  Key Vault references; raw keys removed; translate/insights/qna 200 verified.
- **Monitoring:** Function App `Http5xx > 2 / 15m` alert (`frameharbour-fn-5xx`)
  added → 8 metric alerts total; monthly budget 20 (80% Actual / 100% Forecast)
  with owner email + action group.
- **E2E:** zero-dependency Chrome-CDP E2E in CI (24 checks incl. temp UI CRUD +
  cleanup) — L9 addressed; live target, no staging still.
- **Data/UX:** multi-event partitions (51 + 8), statuses 55/3/1, real contact
  mailto, event-aware client view, no live developer toast.
- **Still open/blocked:** L1 identity (Entra app registration blocked), L2
  static read SAS/dynamic SAS, L3 binary/malware validation, L4 events entity/
  retention/erasure, L5 log-based SLO/availability, L6 staging/rollback/approval,
  L7 reconciliation/idempotency; L9/L10 addressed; L11 demo disclosure; L12
  rotation/cost review (budget now present). Full matrix and exact boundaries:
  `PRODUCTION-ROADMAP.md`.


## B-round additions 2026-12-26 (later)

- **Observability**: `frameharbour-fn-latency` (avg > 8000ms/15m), KQL alert `frameharbour-fn-errors-log` on new Log Analytics workspace `frameharbour-logs-20261226`, Function diagnostic setting; total 8 alerts; budget; GitHub scheduled uptime workflow.
- **Reconciliation**: read-only `scripts/reconcile.mjs` runs in CI via read+list `MEDIA_AUDIT_SAS`; verifies 59 docs ↔ 118 blobs, 0 missing/unreferenced.
- **Backend deploy**: CI Functions deploy blocked (Kudu 401/redacted creds); manual `infra/deploy-functions.ps1` + host-first `scripts/pack_functions.py` verified works; Logic Apps/Key Vault/MI/alerts/budget manual.
- **Accessibility**: axe-core 4.10.2 in E2E; admin gallery + client view 0 WCAG A/AA violations; `.tab-count` contrast fixed; E2E 24 checks.
- **Load finding**: warm 36/36 @ c3, 5.4 req/s, p50 510ms, p95 753ms; cold burst 58/60 @ c6, 2 RAI timeouts (10.6s, 45s); no capacity certification.
- **Still open/blocked**: L1 identity (Entra refused), L2 dynamic SAS, L3 binary validation, L4 events/retention, L5 SLO/availability-test/on-call (KQL + latency now added), L6 staging/rollback/backend CD, L7 idempotency/reconciliation auto-repair; L9/L10 improved. See `PRODUCTION-ROADMAP.md` B-round table.
