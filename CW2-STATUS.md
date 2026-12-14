# CW2 status and next actions

Last updated: 2026-12-14

## Authority

1. `CourseHandbook-Requirement/Coursework 2.docx` + FTUG CW2 brief
2. CW1 FrameHarbour design deck
3. Lab 9 `Multimedia Sharing App` / `Asset Tracker App`
4. `eventlens-web` — visual reference only

## Deployed (live)

| Resource | Actual name |
|---|---|
| Resource group | `frameharbour-cw2-rg` |
| Storage | `frameharbour20261120` (East Asia); `$web` + private `media` |
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` (Japan East); `frameharbour/assets`, `/eventID` |
| Logic Apps | `frameharbour-iups`, `-rai`, `-rips`, `-uips`, `-dips` |
| Function App | `frameharbour-inspect-20261120` (`crud`, `inspect`, `translate`) |
| Translator | `frameharbour-translator-20261120` (F0) |

The real trigger URLs, media SAS and event values are in the local gitignored
`js/config.js`; `js/config.example.js` is the template.
See `ARCHITECTURE.md` for the Logic Apps → Function adapter difference from CW1.

## Tested end-to-end

Revalidated 2026-12-14 (live site `200`, `CLOUD LOGIC APPS PASS`). Original rebuild: 2026-11-20:

```text
IUPS 201
RIPS 200
UIPS 200
DIPS 204
RAI 200 (0 remaining after cleanup)
CURL CLOUD CRUD PASS
```

Also verified:

- Blob download with the read-only SAS: `200 image/jpeg`, valid 320×200 JPEG;
- inspector: `200`, `width:320`, `height:200`;
- translator: `hello -> Helo` (Welsh);
- static site: `200`;
- browser screenshot of the live gallery.

Local regression:

```text
PASS JPEG parser 320x200
PASS Translator no-key guard
ALL MOCK CRUD CHECKS PASSED
```

## Environment files

- `infra/00-variables.example.ps1` → local gitignored `infra/00-variables.ps1`
- `js/config.example.js` / `js/config.local.example.js` → local gitignored
  `js/config.js`
- `scripts/validate_env.mjs` validates endpoints, HTTPS, `{id}`, read-only SAS,
  allowed regions, Node 22/26, `.gitignore` and the pipeline secret step.
- `infra/04-functions.ps1` uses Node 22 (Node 20 is EOL).
- `ENVIRONMENT.md` documents all constraints.

## Remaining

See `GAP-REGISTER.md` for the full severity-ranked gap list.

1. **CI/CD**: ✅ GitHub Actions connected and successful. Run `49291840896` (workflow_dispatch, commit `e9fd528`) validated the real `FRAMEHARBOUR_CONFIG` secret, passed unit/contract/smoke tests, built `dist/frameharbour-web.zip`, and uploaded artifact `frameharbour-web`. `azure-pipelines.yml` remains optional.
2. **Video**: not recorded. `VIDEO-SCRIPT.md` and `VIDEO-PLAN.md` are ready; use
   real photos and explain the Logic Apps → Function adapter and region choice.
3. **Demo data**: verification images were deleted; the live gallery is empty.
   Upload real photos before the final video.
4. **Architecture difference**: explain it honestly in the video.

## Security

`js/config.js` and `infra/00-variables.ps1` are gitignored. The write SAS, Cosmos
key and Translator key exist only in Function App settings.

## Hardening (2026-12-14)

CRUD Function now validates eventID/asset ID, JPEG magic bytes and sizes, scopes RAI queries to the partition, uses ETag checks on update/delete and cleans up orphan Blobs on a failed create. Redeployed and five-endpoint cloud regression passed.
