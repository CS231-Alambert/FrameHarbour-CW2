# CW2 evidence log

## Current deployment — native connector migration (2026-12-14)

| Resource | Actual name |
|---|---|
| Resource group | `frameharbour-cw2-rg` |
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` |
| Storage | `frameharbour20261120` (East Asia), `$web` + private `media` |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` (Japan East), `frameharbour/assets`, `/eventID` |
| API connections | `frameharbour-blob-conn`, `frameharbour-cosmos-conn` — Connected |
| Native Logic Apps | `frameharbour-native-iups`, `-native-rai`, `-native-rips`, `-native-uips`, `-native-dips` |
| Function App | `frameharbour-inspect-20261120` — `inspect` + `translate` only |
| Translator | `frameharbour-translator-20261120` (F0) |

The earlier `frameharbour-iups`… proxy workflows were deleted; `functions/crud`
was removed from source and deployment. Verified Function routes now list only
`inspect` and `translate`.

### Native cloud CRUD test

Using `tests/cloud-logic.test.mjs` against the native workflows:

```text
RAI 200 0
IUPS seed 201 c55b7867-...
RIPS 200 c55b7867-...
UIPS 200 seed for cloud test / logic test
IUPS 201 4942bf96-...
DIPS 4942bf96-... 204
DIPS c55b7867-... 204
CLOUD LOGIC APPS PASS
```

IUPS action trace: Compose `guid()` → Create blob (V2) → Create or update
document (V3) → 201. RAI action: Get all documents (V3), partition-scoped.
RIPS: Get a document (V2). UIPS: Get document (V2) → Replace document (V2).
DIPS: Get document (V2) → Delete blob (V2) → Delete document (V2) → 204.

Native browser test on the live site (Edge/CDP):
upload `NATIVE_BROWSER.JPG` → `Uploaded NATIVE_BROWSER.JPG. Refreshing gallery.`
→ detail → caption save `Saved.` → inspect `Inspected and saved metadata.` →
translate caption → delete `Deleted.` and gallery count 0.

Blob V2 `FileLocator` was connector-encoded, so the workflow builds the stored
`fileLocator` from the storage account endpoint + returned `Path`; native DIPS
uses `filePath` for Delete blob (V2), confirmed by the 204 above.

### GitHub Actions

Repository: `https://github.com/CS231-Alambert/FrameHarbour-CW2`.

- Successful run 49291840896 used the real `FRAMEHARBOUR_CONFIG` secret.
- Successful run 49292078696 followed docs changes.
- Successful run 49294273709 followed CRUD/security hardening docs.
- Workflow: `.github/workflows/build.yml`; `actions/checkout@v7` (required for
  the SHA-256 remote); Node 22; tests; build; artifact `frameharbour-web`.
- Native migration commit `0c0de0d` triggered run `49304677815` — success.
- Latest docs/native snapshot run `49304806247` — success.
  The local repo is SHA-1 while the GitHub repo is SHA-256, so pushes were
  done through a SHA-256 mirror clone.

## Earlier adapter architecture (superseded 2026-12-14)

The earlier deployed design used five proxy Logic Apps calling a Function
`/api/crud` adapter that implemented raw Cosmos REST HMAC and Blob write-SAS
access. It passed the same CRUD tests, but was replaced because the handbook/Lab
6/8 expect native Blob/Cosmos connector actions. Its code and evidence remain in
git history, not in the active data path.

### Earlier hardening (still useful concepts)

The adapter added eventID/asset-id/JPEG magic-byte/size validation, partition-
scoped RAI, ETag checks and orphan cleanup. Native connector resources validate
through the connector; native workflows enforce the five-endpoint contract,
DIPS ordering and CORS. Current limitations are static read SAS/no identity and
Functions inspect/translate remaining HTTP endpoints.

## Security

`js/config.js` (Logic App trigger signatures + read SAS) and
`infra/00-variables.ps1` are gitignored. Blob/Cosmos connection keys live in
`Microsoft.Web/connections`; Translator key is a Function App setting. No key is
in the browser.
