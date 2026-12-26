# Monitoring and alerting

Status: **live and verified 2026-12-26**. Azure Monitor watches the five native
Logic Apps for failure spikes, the Function App for HTTP 5xx spikes, and a monthly
cost budget; notifications go through the `frameharbour-alerts` action group and
owner email. This complements (not replaces) Logic Apps run history, App Insights
for the Function App, the read-only `npm run test:health` and CI browser E2E.

## Resources

| Resource | Name | Details |
|---|---|---|
| Action group | `frameharbour-alerts` | `fh-alerts`; email receiver `owner` → `Liu-D5@ulster.ac.uk` |
| Metric alerts (5) | `frameharbour-iups-failed-runs`, `frameharbour-rai-failed-runs`, `frameharbour-rips-failed-runs`, `frameharbour-uips-failed-runs`, `frameharbour-dips-failed-runs` | each scoped to its `frameharbour-native-*` workflow; enabled; severity 2; action group above |
| Metric alert (Function) | `frameharbour-fn-5xx` | scoped to Function App `frameharbour-inspect-20261120`; `Http5xx` (Total) `> 2` over **15m**, evaluated every 5m, severity 2; action group above |
| Cost budget | `frameharbour-monthly-budget` | subscription scope; monthly cost budget **20** (billing currency), 2026-12-01 → 2027-12-31; alerts at **80% Actual** and **100% Forecasted** to owner email + action group; ARM `Microsoft.Consumption/budgets` 2023-05-01 |
| Metric | `RunsFailed` (Total) | Logic Apps platform metric; `RunFailurePercentage`, `RunLatency`, `RunThrottledEvents` also exist |
| Condition | `total RunsFailed > 4` over **15 minutes**, evaluated every 5 minutes | 5+ failed runs in 15m is treated as a failure spike |

## Why a spike threshold rather than "any failed run"?

Handled failure branches still leave the workflow run in state **Failed**: an
expected 404 from `GET /assets/{unknown}` makes `Get_document` fail, then
`Response_not_found` succeeds; the run is still `Failed`. The same applies to
handled 400/412 paths. Alerting on `> 0` would page on every deliberate 404 test
(including the post-deploy cloud health check's RIPS 404) and on normal
deleted-link visits.

`> 4` failed runs per 15 minutes means five failures in a short window — enough
to catch a systemic regression/outage while tolerating a single expected
validation/404/412 event and the normal health checks. If repeated contract
tests or an unusual client cause bursts, the alert may still fire; the
description tells the responder that handled 4xx can count and to inspect run
history. A future log-based alert (Log Analytics + KQL filtering only HTTP 5xx
or workflow Run Failed without a handled Response) would remove that noise.

## Responding to an alert

1. Open the workflow's **Run history** in Azure Portal (or `az logic workflow
   run list` / REST runs API); find failed runs in the alert window.
2. Open the failed action's inputs/outputs. Handled 400/404/412 branches are
   normal; a 502 / connector failure / unhandled expression error is the signal.
3. Run `npm run test:health` (read-only) and, if needed, `npm run test:cloud`
   (creates and deletes its own temporary asset).
4. Check the latest GitHub Actions run/deploy; roll back by re-running/reverting
   the offending commit (auto-deploy will redeploy).
5. If storage/Cosmos/Function is the cause, inspect the relevant resource and
   the API connection status; `AUTO-DEPLOY.md` and `NATIVE-CONNECTORS.md` list
   the contract and runbook links.

## Verified state (initial 2026-12-25; updated 2026-12-26)

- `az monitor action-group show` → `frameharbour-alerts`, email receiver
  `('owner', 'Liu-D5@ulster.ac.uk')`.
- `az monitor metrics alert list -g frameharbour-cw2-rg` → **six** alerts: five Logic Apps (`RunsFailed > 4`, 15m, severity 2) + `frameharbour-fn-5xx` (Function App `Http5xx > 2`, 15m, severity 2); all enabled and linked to the action group.
- Budget `frameharbour-monthly-budget` verified via ARM GET: amount 20, monthly, 2026-12-01 → 2027-12-31, actual_80 + forecast_100 recipients owner email + action group.
- Key Vault `frameharbour-kv-20261226` + Function system-assigned MI verified; 4 Function secrets (`translator-key`, `language-key`, `qna-key`, `rips-url`) are Key Vault references; translate/insights/qna 200.
- Initial attempt to create one alert with all five scopes was rejected:
  `Alerts are currently not supported with multi resource level for
  Microsoft.Logic/workflows` — solved with one alert per workflow.
- No test email was sent (no failure spike occurred). Alert delivery depends on
  the receiver confirming any subscription/verification email if Azure sends one.

## Management commands

```powershell
# list alert rules + action group
az monitor metrics alert list -g frameharbour-cw2-rg `
  --query "[].{name:name,enabled:enabled,threshold:criteria.allOf[0].threshold,window:windowSize}" -o table
az monitor action-group show -n frameharbour-alerts -g frameharbour-cw2-rg

# change the email receiver (replace the email)
az monitor action-group update -n frameharbour-alerts -g frameharbour-cw2-rg `
  --add action email owner2 new-address@example.com

# disable / re-enable one alert
az monitor metrics alert update -n frameharbour-rips-failed-runs -g frameharbour-cw2-rg --enabled false
az monitor metrics alert update -n frameharbour-rips-failed-runs -g frameharbour-cw2-rg --enabled true

# remove all five alerts and the action group after the coursework if desired
foreach ($w in 'iups','rai','rips','uips','dips') {
  az monitor metrics alert delete -n "frameharbour-$w-failed-runs" -g frameharbour-cw2-rg
}
az monitor action-group delete -n frameharbour-alerts -g frameharbour-cw2-rg
```

## Added 2026-12-26 — Function 5xx + budget + Key Vault/MI

- **Function App 5xx:** `frameharbour-fn-5xx` enabled; scope Function App;
  metric `Http5xx` (Total), `> 2` in 15m, 5m evaluation, severity 2, action
  group `frameharbour-alerts`. Verified via ARM REST (CLI `az monitor metrics
  alert create` rejected the App Service scope as invalid; ARM PUT
  `microsoft.insights/metricAlerts` 2018-03-01 worked).
- **Budget:** `frameharbour-monthly-budget` amount 20, monthly, 2026-12-01 →
  2027-12-31, notifications `actual_80` (80% Actual) and `forecast_100` (100%
  Forecasted) → `Liu-D5@ulster.ac.uk` + `frameharbour-alerts`. Verified by ARM GET.
  No test email/threshold breach was triggered. Amount is in billing currency;
  confirm currency/limits in Cost Management before relying on it.
- **Secrets hardened:** Key Vault `frameharbour-kv-20261226` (East Asia) stores
  `translator-key`, `language-key`, `qna-key`, `rips-url`; Function App has system-assigned
  Managed Identity `de9b04ca-3ce3-410f-b79c-69446d9040ff` with Key Vault access
  policy `get/list`; Function settings `TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`
  are `@Microsoft.KeyVault(SecretUri=…)` references. Verified translate/insights/
  qna HTTP 200 after change; raw keys removed from app settings and temp backup
  deleted. Function deploy itself is still manual zip (not GitHub OIDC).

## Not monitored yet

- Function App latency/availability, QnA/Language/Search quotas, Translator
  errors, App Insights smart-detection tuning. Function 5xx is now alerted.
- Static site availability / synthetic transaction (no Application Insights
  availability test yet); the deploy job does a static + API health + browser E2E
  after each deployment, not continuous probing.
- Storage/Cosmos capacity, RU/throttling alerts; cost **budget** is now present
  (email/action-group warnings at 80% actual / 100% forecast), but no automated
  cost anomaly/SLO dashboard.
- Log-based alert that excludes handled 4xx — Logic Apps metric alerts can be
  noisy during deliberate 404/412 tests; Function Http5xx is cleaner.

These are deliberately left as roadmap: eight alerts + budget + Key Vault/MI add a
real operational feedback loop without pretending to be a full SRE stack.


## B-round additions (2026-12-26, later)

This supersedes the "8 alerts / no Log Analytics" state above.

- **Alerts now 8 total**: 5 Logic Apps `RunsFailed` + **3 Function signals**:
  - `frameharbour-fn-5xx` — `Http5xx` Total > 2 / 15m, eval 5m, severity 2.
  - `frameharbour-fn-latency` — `HttpResponseTime` Average > 8000 ms / 15m, eval 5m, severity 2.
  - `frameharbour-fn-errors-log` — **scheduled query (KQL)** on Log Analytics workspace `frameharbour-logs-20261226` (`FunctionAppLogs | where Level == 'Error' | summarize Count = count()`, > 0 / 15m, eval 5m, severity 2).
- **Log Analytics**: workspace `frameharbour-logs-20261226` (East Asia, PerGB2018, 30-day retention); Function App diagnostic setting `frameharbour-fn-logs` sends `FunctionAppLogs` + platform audit/auth logs + AllMetrics. Created via ARM REST (CLI resource IDs/quoting issues); Function still 200 after diagnostics.
- **Availability**: GitHub Actions scheduled workflow `.github/workflows/uptime.yml` (every 30 min + manual): static homepage smoke + read-only per-event cloud health; failures notify via GitHub Actions. This is synthetic uptime outside Azure Monitor; no Azure Monitor webtest/SLO dashboard/on-call yet.
- **Cost budget**: `frameharbour-monthly-budget`, amount 20 (billing currency), monthly, 2026-12-01→2027-12-31, 80% Actual + 100% Forecasted notifications to owner email + `frameharbour-alerts`; verified via ARM GET. Currency/amount should be confirmed in Cost Management.
- **Alert delivery test**: `az monitor action-group test-notifications create --alert-type metricstaticthreshold` was attempted once and **rejected: `(Conflict) Free subscription not supported`** — no test email was sent. This is an Azure for Students limitation, not a silent failure; existing alert → action group wiring is verified by config and earlier logic-app alert resources.
- **Secret delivery**: `MEDIA_AUDIT_SAS` GitHub secret is read+list media SAS (expires 2027-06-30), used only by the read-only reconciliation CI step; never in browser config. `AZURE_FUNCTIONAPP_PUBLISH_PROFILE` was created then deleted after the Kudu 401 / REDACTED credentials made it unusable.
- **Function deployment**: CI backend Functions deployment is blocked (OIDC/app registration refused; publish-profile Kudu 401, credentials REDACTED). Manual formula: `infra/deploy-functions.ps1` → `scripts/pack_functions.py` (host.json/package.json first, deterministic zip) → `az functionapp deployment source config-zip --build-remote false`; verified qna/translate/insights 200 after deploy. Compress-Archive ordering caused a host-with-no-functions failure; fixed by deterministic packer and documented.
- **Load probe**: read-only `scripts/load-test.mjs`; warmed concurrency 3: **36/36 success**, 5.4 req/s, p50 510ms, p95 753ms; cold burst concurrency 6 (60 requests): **58/60**, 2 RAI timeouts (10.6s, 45s), p50 598ms, p95 1700ms. This is a bounded probe, not a capacity certification; it exposes cold-start/concurrency risk for 3,000-asset/120-client claims.
- **Not done**: Azure availability webtest/SLO dashboard/on-call; KQL alert is Function `Level=Error`, not a strict 5xx-only KQL; latency threshold untuned; budget currency unverified; test notification limited by free subscription.
