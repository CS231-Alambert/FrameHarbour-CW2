# Production roadmap — status (2026-12-26)

This tracks the gaps from `PRODUCTION-READINESS.md` (L1–L12) and the production
hardening work agreed after the CW2 feature/freezed scope. **No item is marked
done unless it is live and verified.** "Blocked" means the student tenant
refuses the required Azure capability; it is not silently skipped.

## Status matrix

| Area | Previous gap | Status 2026-12-26 | Evidence / remaining boundary |
|---|---|---|---|
| **Secrets at rest** | Translator/Language/QnA keys were plain Function App settings | ✅ **Done**: Key Vault `frameharbour-kv-20261226` (East Asia) stores `translator-key`, `language-key`, `qna-key`; Function App system-assigned MI `de9b04ca-3ce3-410f-b79c-69446d9040ff` has Key Vault `get/list` policy; `TRANSLATOR_KEY`/`LANGUAGE_KEY`/`QNA_KEY` are `@Microsoft.KeyVault(SecretUri=…)` references; raw keys removed from app settings; translate / insights / qna verified 200; temp backup deleted | `MONITORING.md`; `EVIDENCE.md`. Still: local config/Logic App connections/GitHub secrets are normal capability/secret stores; no automated rotation schedule |
| **Function observability** | Only Logic Apps failure-spike alerts | ✅ **Done**: `frameharbour-fn-5xx` Function App `Http5xx > 2` per 15m, 5m evaluation, severity 2 → `frameharbour-alerts`; verified enabled via ARM | `MONITORING.md`. Still no latency/availability/quota alerts; App Insights smart detection remains default |
| **Cost guard** | No budget | ✅ **Done**: `frameharbour-monthly-budget` monthly amount 20 (billing currency), 2026-12-01→2027-12-31; 80% Actual + 100% Forecasted → owner email + `frameharbour-alerts` | Verified by ARM GET; `MONITORING.md`. Confirm currency and amount in Cost Management; no threshold breach/test email |
| **Browser E2E** | Manual Edge/CDP only | ✅ **Done**: zero-dependency Chrome-CDP `scripts/e2e-live.mjs`; 12 checks in deploy job after health; temp `E2E-<ts>.jpg` upload→inspect→edit→delete + cleanup in `finally`; failure screenshot artifact; final green `51937438158` | `EVIDENCE.md`; `AUTO-DEPLOY.md`. Still runs against live (no staging); E2E mutating temp namespace relies on cleanup/finally |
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
  12 checks; final CI green `51937438158` (`6f55cd3`).
