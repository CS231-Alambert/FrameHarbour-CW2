# Production roadmap — status (2026-12-26)

This tracks the gaps from `PRODUCTION-READINESS.md` (L1–L12) and the production
hardening work agreed after the CW2 feature/freezed scope. **No item is marked
done unless it is live and verified.** "Blocked" means the student tenant
refuses the required Azure capability; it is not silently skipped.

## Status matrix

| Area | Previous gap | Status 2026-12-26 | Evidence / remaining boundary |
|---|---|---|---|
| **Secrets at rest** | Translator/Language/QnA keys were plain Function App settings | ✅ **Done**: Key Vault `frameharbour-kv-20261226` (East Asia) stores `translator-key`, `language-key`, `qna-key`, `rips-url`; Function App system-assigned MI `de9b04ca-3ce3-410f-b79c-69446d9040ff` has Key Vault `get/list` policy; `TRANSLATOR_KEY`/`LANGUAGE_KEY`/`QNA_KEY`/`RIPS_GET_URL` are `@Microsoft.KeyVault(SecretUri=…)` references; raw keys removed from app settings; translate / insights / qna verified 200; temp backup deleted | `MONITORING.md`; `EVIDENCE.md`. Still: local config/Logic App connections/GitHub secrets are normal capability/secret stores; no automated rotation schedule |
| **Function observability** | Only Logic Apps failure-spike alerts | ✅ **Done**: `frameharbour-fn-5xx` Function App `Http5xx > 2` per 15m, 5m evaluation, severity 2 → `frameharbour-alerts`; verified enabled via ARM | `MONITORING.md`. Still no latency/availability/quota alerts; App Insights smart detection remains default |
| **Cost guard** | No budget | ✅ **Done**: `frameharbour-monthly-budget` monthly amount 20 (billing currency), 2026-12-01→2027-12-31; 80% Actual + 100% Forecasted → owner email + `frameharbour-alerts` | Verified by ARM GET; `MONITORING.md`. Confirm currency and amount in Cost Management; no threshold breach/test email |
| **Browser E2E** | Manual Edge/CDP only | ✅ **Done**: zero-dependency Chrome-CDP `scripts/e2e-live.mjs`; 24 checks in deploy job after health; temp `E2E-<ts>.jpg` upload→inspect→edit→delete + cleanup in `finally`; failure screenshot artifact; final green `51937438158` | `EVIDENCE.md`; `AUTO-DEPLOY.md`. Still runs against live (no staging); E2E mutating temp namespace relies on cleanup/finally |
| **Multi-event model** | One config-fixed event; `/eventID` only theoretically exercised | ✅ **Partial → strong**: two real partitions/event galleries (`evt-cw2-demo` 51 photos; `evt-cw2-conference` 8 photos), hero event switcher, `?event=`, per-event RAI/IUPS/RIPS/UIPS/DIPS routing, per-event client links, per-event health/pagination | `EVIDENCE.md`, `ARCHITECTURE.md`. Still config-driven, **no events entity/ownership/retention/erasure** |
| **Access contact** | contact hidden unless config | ✅ **Done**: `contactEmail=2455943464@qq.com` (gitignored live config) → real `mailto:` on Email the photographer + footer Contact in admin/client; verified E2E | `INTERACTION-SPEC.md`. Still out-of-band mailto, no tracked request/approval/expiry; personal QQ address is public in built config |
| **Client read-only link** | No client/photographer separation | ✅ **UI mode done** (`?event=…&view=client`), hides upload/edit/delete/AI controls; read-only metadata + Photo help; client RAI filters published; event-aware copy/preview link | UI presentation only — **not server-side auth**; API trigger URLs remain capability credentials |
| **Identity / RBAC / ownership** | No login, roles, owner checks | ⛔ **Blocked at tenant**: Entra app registration/OIDC attempt failed (`Insufficient privileges`); cannot create app registration/roles for Easy Auth/OIDC. Not faked | Need tenant admin/Entra app registration, Easy Auth or APIM JWT validation, role claims, owner checks, per-event grants. CW1 explicitly out of scope |
| **Dynamic short-lived SAS** | Static 30-day read SAS in browser config | ⛔ **Not done / dependent on identity**: Function-minted user-delegation/blob SAS requires a trustworthy caller identity; without auth it is only a different capability URL. Static read SAS remains valid to 2027-01-21 and is gitignored | Production: Function `/api/share` with MI → Storage Blob Data Reader/Delegator, short TTL, event membership; remove media SAS from browser config |
| **Input binary validation** | IUPS validates required/safe fields/File+Thumb presence; JPEG bytes remain client-trusted | 🟡 **Partial**: structural/path/size-field validation + 20MB browser check; no server-side JPEG magic/decoded-content/malware scan | Remaining: APIM/Function validation with JPEG magic + decode + size at edge, malware scan/quarantine, audit |
| **Idempotency / reconciliation** | Compensation + ETag + DIPS skip-missing; no reconciliation job/idempotency key | 🟡 **Partial**: orphan audit done twice (0 unreferenced/0 missing), E2E cleanup; no automated scheduled reconciliation and no idempotency key across Blob×2+Cosmos | Remaining: reconciliation job/sweep, idempotency key/outbox, scripted crash/race tests |
| **Staging / rollback / approvals** | Auto-deploy direct to `$web`; no staging slot/rollback/approval | 🟡 **Partial**: auto-deploy + health + E2E gate; revert by commit/re-run; scoped expiring SAS fallback (OIDC blocked) | No staging environment/static slot, no approval gate, no automatic stale-file prune; SAS must be rotated/removed after deadline |
| **Log-based 5xx / SLO / availability** | Metric alerts only; no Log Analytics | 🟡 **Partial**: Function `Http5xx` + Logic Apps failure-spike alerts + budget; App Insights exists; no log-based 5xx-only alert, availability test, SLO/dashboard/on-call | Remaining: Log Analytics/KQL alert, availability tests, dashboards/SLOs, budgets review |
| **Events entity / retention / compliance** | Event metadata denormalised/config; no retention/erasure/consent workflow | 🟡 **Partial**: multi-event switching real; no `events` entity/owner/consent/retention/export/erasure/audit log | Remaining: events container + RBAC/ownership, retention/erasure job, privacy notice/consent, audit log |
| **Demo data / privacy** | 51 licensed wedding photos, all published | ✅ **Improved / disclosed**: 59 licensed Unsplash demo photos across 2 events (51 wedding + 8 conference); statuses 55/3/1; captions `Demo ·`; second-batch authors unresolved honestly; no client data | Still demo/licensed photos, not Da Liu's own or client work; replace with own/consented photos if available |

## Deliberately not done now

- **Do not pretend identity exists.** Entra app registration is blocked by the
  student tenant; no fake login UI, no fake client security claim.
- **Do not fake server-side read-only enforcement.** Client view is a UI
  presentation mode; the API trigger URLs still permit writes. Access notes and
  `PRODUCTION-READINESS.md` L1 say so.
- **Do not call the system fully production-grade.** It is a strongly hardened
  course project with real production controls added where the tenant permits
  (Key Vault/MI, alerts, budget, E2E, CI, multi-event, client view), still with
  open identity, dynamic-SAS, input-security, reconciliation and compliance gaps.

## Next production sequence (if tenant/policy permits)

1. Entra app registration / Easy Auth or APIM JWT + roles/ownership (blocked now).
2. Function-minted short-lived per-event/per-asset SAS using the new MI; remove
   static media SAS from browser config.
3. Server-side upload validation (JPEG magic/decode/malware) at APIM/Function.
4. Events entity + retention/erasure/export + consent/audit log.
5. Staging static site + approval + rollback; SAS/OIDC migration after deadline.
6. Log Analytics/KQL 5xx alert, availability tests, SLO dashboard; idle resource
   deletion/cost review after submission.

## Verification snapshot (final)

- RG: storage `frameharbour20261120`; Cosmos `frameharbour-cosmos-jp-20261120`;
  five native Logic Apps; two connections; Function App + plan + backing storage
  + App Insights; Translator; Language; Search; Key Vault; action group; **6
  metric alerts**; monthly budget; all used, no orphan user workload.
- Data: **59 docs / 2 partitions / 118 blobs / 0 unreferenced / 0 missing**;
  statuses 55 published / 3 draft / 1 archived; manifest/local exact; `$web` 6
  files; no `E2E-*` leftovers.
- Function secrets: Key Vault references; 3 Functions 200; local + CI E2E PASS
  24 checks; final CI green `51937438158` (`6f55cd3`).


## B-round completion (2026-12-26, later) — what was actually done

| B item | Status after B-round | Evidence / boundary |
|---|---|---|
| **B1 Identity / RBAC / owner** | ⛔ **Blocked** | Entra app registration/OIDC refused by student tenant; no fake login. CW1 no-identity limitation remains; client view UI-only; email real mailto out-of-band; `userID/userName` 59/59 = `B01089121` / `Da Liu` but configured metadata, not authenticated owner. |
| **B2 Backend CD / IaC / staging** | 🟡 **Partial** | Front-end auto-deploy + health + E2E + new read-only reconciliation in CI. **Functions manual deploy script works** (`infra/deploy-functions.ps1` + `scripts/pack_functions.py`, host-first deterministic zip; all 4 handlers 200 after deploy). **CI backend Function deploy failed**: Kudu/publish profile 401; ARM publishing credentials returned REDACTED; publish-profile secret removed. OIDC/app registration refused, so ARM/Logic Apps/Key Vault/MI/alerts/budget remain manual bootstrap (generator + scripts/docs); no staging/approval/rollback. |
| **B3 Scale / performance** | 🟡 **Partial / finding** | `scripts/load-test.mjs` read-only probe: warmed concurrency 3 — 36/36, 5.4 req/s, p50 510ms, p95 753ms; cold burst concurrency 6 (60 req) — 58/60, 2 RAI timeouts (10.6s, 45s), p50 598ms, p95 1700ms. No 3,000-asset / 120-client soak; UI still full-list per event; single region/Cosmos serverless; cold-start/concurrency risk documented. |
| **B4 Observability / SRE** | 🟡 **Improved, partial** | Added `frameharbour-fn-latency` (`HttpResponseTime > 8000ms` avg 15m); Log Analytics workspace + Function diagnostic setting; KQL scheduled alert `frameharbour-fn-errors-log` (`FunctionAppLogs Level=Error`); **8 alerts total** (7 metric + 1 KQL); budget; GitHub scheduled uptime workflow. Test notification blocked by `(Conflict) Free subscription not supported`; no Azure availability webtest/SLO dashboard/on-call; KQL is app error logs, not strict 5xx-only; budget currency unverified. |
| **B5 Reconciliation / idempotency** | 🟡 **Partial** | Read-only `scripts/reconcile.mjs` in CI (secret `MEDIA_AUDIT_SAS`, read+list, expires 2027-06-30): 59 docs ↔ 118 blobs, 0 missing, 0 unreferenced, sizes/status/E2E-leftover checks. Still no transaction/idempotency key/outbox/scheduled auto-repair; cross-store crash window remains. |
| **B6 Input security** | ❌ **Not done / boundary** | Native multipart byte-probe Logic App failed to return (502) and was deleted; no server-side JPEG magic/decode/malware check; IUPS still accepts non-JPEG bytes if called directly. Browser accepts JPEG MIME/extension and 20MB; no quarantine/AV. Needs upload proxy/APIM/Function gateway (or working native check) + server-side validation. |
| **B7 Events / retention / compliance** | ❌ **Not done** | Multi-event is config + 2 real partitions; no `events` container/ownership/membership, consent, retention/erasure/export, audit log; demo photos only; no DPA/privacy notice beyond UI. |
| **B8 Testing / a11y** | 🟡 **Improved** | Added axe-core 4.10.2 to E2E: admin gallery + detail modal + client view + Review delete dialog **0 WCAG A/AA violations** (fixed `.tab-count` contrast opacity); manual axe on QnA/download/contact 0; E2E now **24 checks**; Chrome/Edge only, no Firefox/Safari; contact/download axe manual only; no load soak/security/pen-test/chaos/coverage; E2E live not staging. |
| **B9 Advanced depth** | 🟢 **Improved** | Four live features + contextual QnA/actions; **QnA now server-verifies selected asset via RIPS** (`verified:true`, canonical metadata; forged browser context ignored; fallback unverified); RIPS URL in Key Vault `rips-url` + `RIPS_GET_URL`; E2E covers Inspector, Translator, insights, QnA + forged context (24 checks); unit test. Still curated 20 pairs/no generative, no batch translate, English insights, Functions anonymous. |
| **B10 Docs / teachability** | 🟡 **Improved** | Current docs/EVIDENCE/monitoring/roadmap updated; README counts; new scripts/resources documented. `architecture/*.puml` remain old design snapshot; `GAP-REGISTER`/`HIGHEST` historical mix; keep current numbers from `CW2-STATUS`/`EVIDENCE`. Video must use current numbers. |
| **B11 CDN / DR / lifecycle** | ❌ **Not done** | No CDN/custom domain, multi-region/backup-DR, teardown automation; budget + expiring SAS + Key Vault recovery (90d) documented; post-deadline rotation/cleanup remains manual. |

**Bottom line:** B-round completed all feasible items that could be delivered and verified within tenant/platform constraints: Function manual deployment fixed & tested, read-only reconciliation in CI, latency + KQL + Log Analytics + uptime + budget, axe WCAG A/AA in E2E, load probe with honest finding. Still blocked/not feasible: Entra identity (tenant), backend CI deployment (Kudu/OIDC), server-side binary validation (native probe failed), events/retention, staging/rollback, CDN/DR. No faked auth/validation.


## Classmate feedback (2026-12-27) — triage

Full analysis in `CLASSMATE-FEEDBACK.md`. Already live: status editing, 4-language
Translate, caption/fileName editing, original JPEG download, strong CRUD UX.
New v2 candidates: activity trail/version history (flagship; actor only claimed,
no auth), user tags, event stats, text/PDF export, System/API view. Recommended
not to build PDF/System-API/full stats before deciding a concrete user story.
No runtime changes made for this feedback.
