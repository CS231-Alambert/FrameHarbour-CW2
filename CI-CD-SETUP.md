# CI/CD setup

> **Current status 2026-12-25:** GitHub Actions is connected and green. On every
> push to `main`, `build` validates/tests/builds the artifact, then `deploy`
> uploads it to Azure `$web`, checks static markers and runs the read-only cloud
> per-event health check **and 23-check browser E2E**. Latest green run at time
> of writing: **`51936874857`** (`9cdbc0a`; 2 events, status distribution, real
> contact, browser E2E). Full runbook, secrets, OIDC-block note, rotation and
> limits: `AUTO-DEPLOY.md`.

The detailed CW2 guidance accepts **Git / GitHub Actions** (the earlier video
mentioned Azure DevOps; both are represented here). The primary pipeline is
`.github/workflows/build.yml`; auto-deploy was added after the initial build
pipeline was verified on 2026-12-14.

## GitHub Actions (primary)

1. Create a GitHub repository and push this project:
   ```bash
   git remote add origin https://github.com/<account>/<repo>.git
   git branch -M main
   git push -u origin main
   ```
2. Repository secrets (Settings → Secrets and variables → Actions):
   - `FRAMEHARBOUR_CONFIG` — complete live `js/config.js` (trigger URLs, read SAS,
     AI Function URLs, event/user values, `events[]` for both events, real
     `contactEmail`). Updated 2026-12-26 via encrypted GitHub secrets API. **Required** for a deployable artifact;
     without it CI builds a placeholder-config artifact and deploy is unsafe.
   - `AZURE_WEB_DEPLOY_SAS` — scoped `$web` container SAS (`rwlc`, https-only,
     expires 2027-06-30) used by the deploy job. No account key in the workflow.
     See `AUTO-DEPLOY.md` for why OIDC was not possible (tenant app-registration
     policy) and how to generate/rotate this secret.
3. Push to `main` (or Actions → Run workflow). Jobs:
   - **Validate and build static site**: env validation → unit/mock tests →
     `dist/frameharbour-web.zip` → artifact `frameharbour-web`;
   - **Deploy static site to Azure $web** (main only): download artifact →
     extract → `az storage blob upload-batch --destination '$web' ... --sas-token`
     → static marker smoke → read-only per-event `scripts/cloud-health.mjs` →
     automated Chrome-CDP browser E2E `scripts/e2e-live.mjs` (admin/status/
     multi-event/QnA/client/temp CRUD; 23 checks; cleanup) → failure screenshot
     artifact on failure.
4. Confirm the run is green and the live site serves the new build. A failed
   deploy leaves the previous `$web` version in place; re-run or revert.

If `FRAMEHARBOUR_CONFIG` is not set, the build warns and uses placeholder config;
that artifact is not deployable.

## Azure DevOps (optional, older brief wording)

`azure-pipelines.yml` is an equivalent optional alternative; the detailed
guidance accepts GitHub Actions. It does not implement the scoped-SAS auto-deploy
job. If used, add the same `FRAMEHARBOUR_CONFIG` secret variable.

## Video evidence

Show the repository, the **latest green** Actions run (build + deploy + static
smoke + per-event health + **browser E2E**), the `frameharbour-web` artifact,
and the live site URL. Do not quote only an old run ID; use the current run
visible in the browser. `AUTO-DEPLOY.md` lists the current runs and limits.
