# Azure DevOps build-only pipeline (added 2026-12-28)

Status: **created and green**. This closes the formal wording gap identified on
2026-12-28: the CW2 brief names **Azure DevOps Pipelines** for the front-end
build pipeline. GitHub Actions remains the auto-deploy pipeline (bonus) and
runs browser E2E/health/reconcile; Azure DevOps is the required build pipeline.

## Where

| Item | Value |
|---|---|
| Organization | `frameharbour-cw2` (new, created via official signup; Azure for Students selected for billing, Basic free tier) |
| Project | `FrameHarbour-CW2` (private) |
| Project URL | https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2 |
| Pipeline definition | ID 1, renamed `FrameHarbour-CW2 build-only (GitHub SHA-1 mirror)` |
| Pipeline URL | https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2/_build?definitionId=1 |
| Pipeline repo | `CS231-Alambert/FrameHarbour-CW2-azure-pipelines` (public **SHA-1 mirror**) |
| Primary repo | `CS231-Alambert/FrameHarbour-CW2` (**SHA-256** Git object format; unchanged; public) |
| YAML | `azure-pipelines.yml` at repo root (same content in primary and mirror) |
| Latest green run | **#20261227.4**, buildId **4**, succeeded **2026-12-27T17:25:34Z** |
| Run URL | https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2/_build/results?buildId=4&view=results |
| Artifact | `frameharbour-web` (zip, 90,796 bytes) |

## Why a SHA-1 mirror

The primary GitHub repo was created with **SHA-256 Git object IDs**. Azure DevOps's
GitHub integration does not support them:

- Run 1 (`20261227.1`, 17:16Z, primary repo): built-in checkout failed with
  `fatal: couldn't find remote ref 8d16b7a7…` (64-char commit ID treated as ref).
- Queue API rejected the 64-char SHA: `SourceVersion is not a valid commit ID`.
- No repo content/auth fix is possible; GitHub does not convert an existing repo's
  hash format.

Workaround, documented honestly:

1. Created public SHA-1 mirror `CS231-Alambert/FrameHarbour-CW2-azure-pipelines`
   (same code; pushed from primary).
2. Pipeline definition's GitHub repository = mirror, so Azure DevOps can queue it
   (40-char commit IDs).
3. `azure-pipelines.yml` uses `checkout: none` and the hosted agent's `git 2.56`
   (which supports SHA-256) to clone the **primary** public repo directly. So the
   build content comes from the primary repo; the mirror only lets Azure DevOps
   queue the pipeline.
4. GitHub App `Azure Pipelines` installed on the primary repo during setup (user
   approved); GitHub OAuth authorized; project private; mirror public.
5. **Known limitation**: pushes to the mirror do not currently auto-queue a run
   (not observed; webhook not verified); runs were queued manually. GitHub Actions
   remains automatic on primary pushes. No claim of automatic Azure trigger.

## What the pipeline does

`azure-pipelines.yml` (build-only, **no Azure credentials, no deployment**):

1. Checkout via `checkout: none` + `git clone --depth 1 --branch main` of the
   primary public GitHub repo using agent git (SHA-256 capable).
2. Node 22 (`NodeTool@0`).
3. Copy `js/config.example.js` → `js/config.js`; run
   `validate_env --mode template` (`PASS environment files`). Deterministic and
   secret-free; no `FRAMEHARBOUR_CONFIG`/SAS in Azure DevOps.
4. Unit/contract/mock tests: `functions`, `translator`, `insights`, `qna`,
   `activity`, `smoke`; mock CRUD passes.
5. `python3 scripts/ci_build.py --config js/config.js` → `dist/frameharbour-web.zip`.
6. `PublishPipelineArtifact@1` → `frameharbour-web` (90,796 bytes).

It does **not** deploy and does **not** hold Azure credentials; live deployment
remains GitHub Actions (`$web` scoped SAS; auto-deploy bonus) + manual Functions
host-first zip (Kudu/OIDC blocked). This matches the brief's requirement
(front-end build pipeline via Azure DevOps; auto-deploy optional) without
overclaiming full automated CD.

## Runs

| Run | Commit | Result | Note |
|---|---|---|---|
| 20261227.1 | primary `8d16b7a` | **failed** | built-in GitHub checkout cannot fetch SHA-256 commit |
| 20261227.2 | mirror `f06ee17` | succeeded | checkout: none + clone primary; validator still printed 2 template-mode FAIL lines (step exit 0) |
| 20261227.3 | mirror `d0ed4b5` | succeeded | validator aligned for build-only + `set -e`; clean logs |
| 20261227.4 | mirror `91870cb` | **succeeded** | final YAML comment/clarity; clean logs; artifact published |

Run 4 log evidence: `PASS environment files`; tests `ALL MOCK CRUD CHECKS PASSED`;
`PASS build artifact: …/dist/frameharbour-web.zip 90796 bytes`; artifact upload;
all tasks succeeded. Timestamps UTC; GitHub Actions latest run is separate.

## How to update / queue

- Primary push: `git push origin main` (GitHub Actions auto build/deploy/E2E).
- Mirror sync: `git push https://github.com/CS231-Alambert/FrameHarbour-CW2-azure-pipelines.git main:main`
  (local SHA-1 commits; this creates the mirror's SHA-1 history; verify mirror head).
- Queue Azure run (manual; needs AAD token, no PAT):
  `az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798`
  then `POST https://dev.azure.com/frameharbour-cw2/FrameHarbour-CW2/_apis/build/builds?api-version=7.1`
  with `{"definition":{"id":1},"sourceBranch":"refs/heads/main","sourceVersion":"<40-char mirror SHA-1>","reason":"manual"}`.
- Do not queue with a 64-char SHA (rejected). History of failed run 1 is retained
  honestly (it documents the SHA-256 limitation; not a code failure).

## Video treatment

Show the green Azure DevOps run briefly in the CI/CD block (screen: Run
20261227.4 succeeded, tasks, artifact) alongside GitHub Actions. Say:
"the brief's Azure DevOps build pipeline is also green, via a SHA-1 mirror";
GitHub Actions auto-deploys; Functions are manual; no full-CI/CD/Azure DevOps
deploy claim. Word count updated in `VIDEO-SCRIPT.md`.

## Validator contract note (GitHub Actions)

Azure Pipelines Run 2 succeeded while `validate_env --mode template` still printed
2 FAIL lines (old YAML expectations); exit was masked because the step lacked
`set -e`. Fixed in `scripts/validate_env.mjs` to accept the build-only design
(`js/config.example.js` + `ci_build.py`) and added `set -e`; Run 3/4 logs are
clean. GitHub Actions runs **#96/#97** failed only for that outdated validator
contract after the YAML switch; **#98 (`72c04dd`)** is green. This is a test/validator
coupling issue, not a product failure; all green after the fix.
