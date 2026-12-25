# Monitoring and alerting

Status: **live and verified 2026-12-25**. Azure Monitor now watches the five
native Logic Apps for failure spikes and sends an email through an action group.
This complements (not replaces) Logic Apps run history, App Insights for the
Function App and the read-only `npm run test:health`.

## Resources

| Resource | Name | Details |
|---|---|---|
| Action group | `frameharbour-alerts` | `fh-alerts`; email receiver `owner` → `Liu-D5@ulster.ac.uk` |
| Metric alerts (5) | `frameharbour-iups-failed-runs`, `frameharbour-rai-failed-runs`, `frameharbour-rips-failed-runs`, `frameharbour-uips-failed-runs`, `frameharbour-dips-failed-runs` | each scoped to its `frameharbour-native-*` workflow; enabled; severity 2; action group above |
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

## Verified state (2026-12-25)

- `az monitor action-group show` → `frameharbour-alerts`, email receiver
  `('owner', 'Liu-D5@ulster.ac.uk')`.
- `az monitor metrics alert list -g frameharbour-cw2-rg` → five alerts, all
  `enabled: true`, `threshold: 4.0`, `windowSize: PT15M`, severity 2, each scoped
  to one Logic App and linked to the action group.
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

## Not monitored yet

- Function App (`inspect`, `translate`, `insights`, `qna`) failures/latency and
  App Insights alerts; QnA/Language/Search quotas; Translator errors.
- Static site availability / synthetic transaction (no Application Insights
  availability test yet); the deploy job does a static + API smoke after each
  deployment, not continuous probing.
- Storage/Cosmos capacity, RU/throttling and cost alerts.
- Log-based alert that excludes handled 4xx — current metric alert can be noisy
  during deliberate 404/412 tests.

These are deliberately left as roadmap: the current five alerts + action group
add a real operational feedback loop without pretending to be a full SRE stack.
