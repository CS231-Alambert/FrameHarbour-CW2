# Auto-deploy and health checks

Status: **live and verified 2026-12-25**. A push to `main` now builds, tests,
uploads the static site to Azure Storage `$web`, checks the deployed HTML/assets
runs per-event read-only cloud API health checks, then automated headless-Chrome
browser E2E (`scripts/e2e-live.mjs`). No manual `03-static-site.ps1` step is
needed for normal changes.

## Workflow

File: `.github/workflows/build.yml` (GitHub Actions).

1. **`build`** (existing): checkout v7 → Node 22 → materialise `js/config.js`
   from secret `FRAMEHARBOUR_CONFIG` → validate → unit/mock tests → build
   `dist/frameharbour-web.zip` → upload artifact `frameharbour-web`.
2. **`deploy`** (new, only `github.ref == 'refs/heads/main'`, so pull requests
   build but do not deploy):
   - checkout the repo (must happen **before** artifact extraction; a checkout
     after extraction cleans the workspace and deleted `deploy-site` on the
     first attempt — fixed in run `51802029840`);
   - download `frameharbour-web` artifact;
   - extract with `python3 -m zipfile` (no `unzip` dependency);
   - `az storage blob upload-batch --account-name frameharbour20261120
     --destination '$web' --source deploy-site --overwrite --sas-token "$SAS"`
     (the token comes from the `AZURE_WEB_DEPLOY_SAS` secret; never echoed);
   - `curl` smoke check: `index.html` contains `info-section`, `js/app.js`
     contains `If-Match`, `js/config.js` contains `qnaUrl` (markers only —
     no secret values printed);
   - per-event read-only cloud health: `node --dns-result-order=ipv4first
     scripts/cloud-health.mjs --config deploy-site/js/config.js` (RAI/RIPS/
     pagination for both events);
   - **automated browser E2E**: `node scripts/e2e-live.mjs --base "$SITE_URL"
     --config "$E2E_CONFIG" --screenshot-dir e2e-artifacts` — 23 checks: admin
     state/status tabs/search, multi-event switch, contextual Photo help,
     client view, copy client link, temporary UI upload → auto-inspect → edit
     → delete, hygiene; temp `E2E-<ts>.jpg` asset is cleaned up in `finally`;
     failure screenshot artifact `e2e-failure`.

`workflow_dispatch` on `main` also runs build + deploy. Push to other branches /
PRs run build only. A failed deploy does not roll back `$web`; the previous
version stays until fixed.

## Secrets

| Secret | Purpose | Notes |
|---|---|---|
| `FRAMEHARBOUR_CONFIG` | complete live `js/config.js` (endpoints, read SAS, AI Function URLs, page size) | already existed for CI; **updated 2026-12-25** to the current config (qnaUrl, insightsUrl, api-version 2016-06-01, read SAS to 2027-01-21). Never committed; CI writes it to the workspace only. |
| `AZURE_WEB_DEPLOY_SAS` | container SAS for `$web` | permissions **rwlc** (read/write/list/create), `https-only`, expiry **2027-06-30 23:59 UTC**; generated from storage account key locally and stored only as a GitHub secret. No account key/connection string is in the repo or workflow. |

The repository is currently public; secrets are protected GitHub Actions
secrets and are not exposed in logs. `dev/tmp/web-deploy-sas.txt` is a local
copy under gitignored `dev/tmp/`; delete it after rotation if desired.

## Why not Entra OIDC?

Preferred design was `azure/login` with GitHub OIDC and a federated credential
(no long-lived deployment secret). The student tenant blocks app registration:

```text
az ad app create --display-name frameharbour-github-deploy ...
ERROR: Directory permission is needed for the current user to register the
application. ... Insufficient privileges to complete the operation.
```

No app/service principal was created. The fallback is a **container-scoped SAS**
rather than an account key: least privilege on `$web` only, no delete, expiring
before/after the deadline (2027-06-30). If the tenant later permits app
registration, replace the SAS step with `azure/login@v2` + OIDC and a
`Storage Blob Data Contributor` role at the storage account.

## Rotation / removal

```powershell
# regenerate the scoped $web SAS (rwlc, https-only, expiry chosen by you)
$key = az storage account keys list --account-name frameharbour20261120 `
  --resource-group frameharbour-cw2-rg --query "[0].value" -o tsv
$sas = az storage container generate-sas --account-name frameharbour20261120 `
  --name '$web' --permissions rwlc --expiry 2027-06-30T23:59Z --https-only `
  --account-key $key -o tsv
# store $sas as the GitHub secret AZURE_WEB_DEPLOY_SAS (repo Settings → Secrets)
```

After the deadline, delete the `AZURE_WEB_DEPLOY_SAS` secret (and rotate the
storage key if the local copy was ever exposed). The read SAS in config remains
valid to 2027-01-21; see `infra/sas.md`.

If deployment must be disabled, remove the `deploy` job or change its `if:`.

**2026-12-26 update:** the deploy job now also runs per-event health and the
23-check browser E2E. Latest green run: **`51936874857`** (`9cdbc0a`); earlier
E2E-related failures: `51936475993` (workflow YAML quote in step name — no jobs
started), `51936533504` (build/deploy/health passed; E2E passed 8 checks then
timed out on headless-Linux clipboard success toast; E2E now accepts explicit
fallback toast and still asserts preview link; local Windows asserts clipboard).
**B-round additions (2026-12-26):** CI now also runs read-only `scripts/reconcile.mjs` after E2E (uses `MEDIA_AUDIT_SAS`); E2E is **23 checks** (axe WCAG A/AA on admin + client added). Backend Functions deployment from GitHub was attempted and failed Kudu 401 with REDACTED publish creds; job/secret removed; use `infra/deploy-functions.ps1` (host-first deterministic zip) manually. `.github/workflows/uptime.yml` runs a 30-minute synthetic read-only probe. Alerting is now 7 metric + 1 KQL + budget + Log Analytics; see `MONITORING.md`.

The GitHub secret `FRAMEHARBOUR_CONFIG` was updated to include `events[]` and
`contactEmail` so deploy artifacts carry both events and real contact.
Manual fallback remains `infra/03-static-site.ps1` (uses current account key).

## Verification (2026-12-25)

- **`51801687484`** (`b8e338c`, first auto-deploy): build success; deploy job
  success — Upload to Azure Blob static website ($web), Smoke check deployed
  site, Complete job; no health step yet.
- **`51801869069`** (`11d0532`, health step added): deploy upload + static
  smoke succeeded; read-only health **failed** because `actions/checkout` after
  extraction cleaned `deploy-site` (log: ENOENT `deploy-site/js/config.js`).
  Fixed by moving checkout/setup-node before download/extract.
- **`51802029840`** (`e89a1df`): build success; deploy all steps **success**
  including `Cloud API health (read-only, no temp assets)`.
- Live `index.html` contains the marker
  `<meta name="frameharbour-build" content="wave2-ci-auto-deploy">`, proving the
  deployed bytes came from the CI artifact rather than a manual upload.
- Live `js/config.js` sha256 matched the local current config after deploy
  (2103 bytes) — the `FRAMEHARBOUR_CONFIG` secret was current.
- Local `node scripts/cloud-health.mjs` (read-only) PASS: RAI 200/51, RIPS
  200+ETag, RIPS 404, RIPS missing-header 400, RAI guard 400.

## Local commands

```powershell
npm run test:health     # read-only: both events RAI/RIPS/pagination/guards; no temp assets
npm run test:cloud      # complete live contract test; creates & deletes one temp asset
npm run test:local      # mock + unit/contract tests (live gallery not touched)
npm run test:e2e        # live Chrome/Edge CDP E2E; uploads/deletes one E2E- temp asset and cleans up
```

## Limits

- Container SAS is long-lived (until 2027-06-30) and write-capable; it is a
  deliberate fallback because OIDC is blocked. Rotate/delete after the deadline.
- `upload-batch --overwrite` updates files but does not remove stale files from
  `$web`; add a cleanup/sync step if the file set shrinks.
- No staging environment/rollback beyond re-running a previous commit; no
  deployment approval gate.
- `scripts/cloud-health.mjs` is read-only and verifies both events’ RAI/RIPS
  guards/ETag/pagination; browser E2E is not read-only (temporary `E2E-` asset)
  but cleans up via DIPS in `finally`, removes stale `E2E-\d+.jpg` first, and
  verifies the gallery is restored. `scripts/cloud-health.mjs`; it
  does not exercise writes, DIPS, Functions, QnA or the browser UI. The full
  `test:cloud` remains a manual pre-recording check.
