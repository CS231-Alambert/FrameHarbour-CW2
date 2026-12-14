# CW2 status and next actions

Last updated: 2026-12-14

## Authority

1. `guidance/cw2-detailed-guidance.txt` + `guidance/cw2-briefing-subtitles.txt` (latest, most authoritative)
2. `CourseHandbook-Requirement/Coursework 2.docx` + FTUG / Handbook
3. CW1 FrameHarbour design deck
4. Lab 6/8 patterns + Lab 7/12 advanced features
5. Lab 9 sample apps (pattern only); `eventlens-*` low authority

## Deployed (live)

| Resource | Actual name |
|---|---|
| Resource group | `frameharbour-cw2-rg` |
| Storage | `frameharbour20261120` (East Asia); `$web` + private `media` |
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` (Japan East); `frameharbour/assets`, `/eventID` |
| API connections | `frameharbour-blob-conn`, `frameharbour-cosmos-conn` (Connected) |
| Logic Apps | `frameharbour-native-iups`, `-native-rai`, `-native-rips`, `-native-uips`, `-native-dips` |
| Function App | `frameharbour-inspect-20261120` (`inspect`, `translate` only) |
| Translator | `frameharbour-translator-20261120` (F0) |

Public CRUD now uses **native Blob/Cosmos connector actions** (not a Function
adapter). Details: `NATIVE-CONNECTORS.md`; definitions: `infra/workflows-native/`.

## Tested 2026-12-14

Native five-endpoint cloud CRUD through Logic Apps:

```text
RAI 200
IUPS 201
RIPS 200
UIPS 200
DIPS 204
CLOUD LOGIC APPS PASS
```

Native browser test on the live site: JPEG upload, RIPS detail, UIPS caption
save, Inspect image, Translate caption, DIPS delete — all succeeded; gallery
ended empty.

GitHub Actions connected and successful; latest run after docs/native updates is
in the repository Actions history. Workflow: `.github/workflows/build.yml`
(checkout v7 for the SHA-256 repository; real `FRAMEHARBOUR_CONFIG` secret).

## Remaining

1. **Video**: not recorded. Only a ≤5 minute video is submitted.
2. **Real photos**: gallery is currently empty; upload real event JPEGs.
3. **Native connector evidence in video**: show the two API connections, five
   native workflows and their run histories; show Rest URI table.
4. **Limitations stated honestly**: static 30-day read SAS, no identity/roles;
   `inspect`/`translate` Functions remain for advanced features only.
5. **Optional hardening**: event entity, auth/roles, dynamic short-lived SAS,
   richer automated E2E/coverage.

## Security

`js/config.js` and `infra/00-variables.ps1` are gitignored. API connection keys
are in `Microsoft.Web/connections`; Translator key is a Function App setting;
no key appears in `js/config.js`.
