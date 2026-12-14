# CI/CD setup

> Status 2026-12-14: **connected and successful**. Run 49304806247 on `CS231-Alambert/FrameHarbour-CW2` used the real `FRAMEHARBOUR_CONFIG` secret and uploaded `frameharbour-web`. The steps below remain the setup reference.

The detailed CW2 guidance accepts **Git / GitHub Actions** (the earlier video
mentioned Azure DevOps; both are represented here). The primary pipeline is now
`.github/workflows/build.yml`.

## GitHub Actions (primary)

1. Create a GitHub repository and push this project (private is fine):

```bash
git remote add origin https://github.com/<account>/<repo>.git
git branch -M main
git push -u origin main
```

2. In the repository: **Settings → Secrets and variables → Actions → New
   repository secret**.
   - Name: `FRAMEHARBOUR_CONFIG`
   - Value: the complete content of the local `js/config.js` (real Logic App
     trigger URLs, read-only SAS, event/user values).

   Do not commit `js/config.js`; it is gitignored.

3. Open **Actions → FrameHarbour CI → Run workflow**.
4. Confirm:
   - environment validation passes;
   - `frameharbour-web` artifact is uploaded;
   - the workflow log shows the real config was used, not the placeholder.

If `FRAMEHARBOUR_CONFIG` is not set, the workflow still builds but warns that the
artifact uses placeholder config. That artifact is not deployable.

## Azure DevOps (optional, older brief wording)

`azure-pipelines.yml` contains an equivalent Azure DevOps pipeline. It is
optional; the detailed guidance accepts GitHub Actions. If used, add the same
`FRAMEHARBOUR_CONFIG` secret variable and run it.

## Video evidence

Show:

- repository with `.github/workflows/build.yml` (and optionally
  `azure-pipelines.yml`);
- successful GitHub Actions run;
- uploaded `frameharbour-web` artifact;
- deployed static site URL.

The connected repository has successful runs (for example 49304806247); show
the green run and `frameharbour-web` artifact in the video.
