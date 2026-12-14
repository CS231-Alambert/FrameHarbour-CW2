# Deployed architecture and CW1 differences

> Status: live deployment rebuilt on 2026-11-20 after the previous resource
> group was deleted to stop billing. Names below are the current resources.


## What is actually deployed

| Resource | Name | Region | Status |
|---|---|---|---|
| Resource group | `frameharbour-cw2-rg` | East Asia (metadata) | Deployed |
| Storage account | `frameharbour20261120` | East Asia | Deployed; `$web` enabled; `media` private |
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` | — | Front end deployed |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` | Japan East | Serverless; `frameharbour/assets`; partition `/eventID` |
| Logic Apps | `frameharbour-iups`, `-rai`, `-rips`, `-uips`, `-dips` | East Asia | Deployed |
| Function App | `frameharbour-inspect-20261120` | East Asia | `crud`, `inspect`, `translate` |
| Azure AI Translator | `frameharbour-translator-20261120` | East Asia | F0; used by the translate Function |

Why two regions: the student subscription's **allowed-region policy** rejected
UK South, West Europe, East US etc. The allowed list contained East Asia and
Japan East; East Asia Cosmos was under capacity pressure, so Cosmos was created
in Japan East.

## The five Logic Apps endpoints

Each Logic App owns the public REST trigger and CORS/preflight response:

- IUPS `POST /assets`
- RAI `GET /assets?eventID=...`
- RIPS `GET /assets/{id}` + `X-Event-ID`
- UIPS `PUT /assets/{id}` + `X-Event-ID`
- DIPS `DELETE /assets/{id}` + `X-Event-ID`

The workflow actions call one Function App adapter:

```text
Logic App trigger -> HTTP action -> Function /api/crud?op=...
                                      |-> Blob REST (write SAS)
                                      |-> Cosmos REST (master-key HMAC)
```

## Why a Function adapter

CW1 describes Logic Apps actions directly against Blob and Cosmos. During the
real deployment the student tenant/network could not install the Logic Apps
connector dependencies, and a Logic App cannot compute the Cosmos DB master-key
HMAC required by the Cosmos REST API. The safe alternative was:

- keep the five public REST contracts on Logic Apps;
- keep the storage adapter in a Function so no Cosmos key is placed in a
  workflow definition;
- keep both Blob and Cosmos as the real persistence layer.

This is a **design difference from CW1** and must be stated in the video. The
five endpoint URIs, resource types, partition-key rule, DIPS Blob-first order and
JPEG-only rule are unchanged.

## Advanced features (two)

1. **JPEG inspector** — `GET /api/inspect?url=<blob-url>`
   - Function HEAD + ranged GET, JPEG SOF parsing
   - tested against a private Blob using the read SAS
   - returns `sizeBytes`, `contentType`, `width`, `height`
2. **Caption translator** — `GET /api/translate?text=...&to=cy`
   - Function calls Azure AI Translator server-side
   - tested with `hello -> Helo` (Welsh)
   - no key in browser or repository

## Verified end-to-end

- `tests/cloud-logic.test.mjs`: RAI, RIPS, UIPS, IUPS, DIPS all pass through the
  deployed Logic Apps.
- Browser on the deployed static site: uploaded a JPEG, opened RIPS detail,
  saved UIPS caption, ran the inspector, translated the caption and deleted the
  asset.
- Blob download decoded as a valid 320×200 JPEG after fixing binary multipart
  handling (`dataType: binary` + `req.body` Buffer).

## Security / configuration

- `js/config.js` contains Logic App signatures and a read-only SAS; it is
  **gitignored**. `js/config.example.js` is the committed template.
- The write SAS, Cosmos key and Translator key are Function App settings only.
- `media` is private; the browser uses a read-only 30-day SAS.
- `js/config.js` was untracked because committing signatures/SAS to a public
  repository would leak them.

## Still not done

- Azure DevOps pipeline has not been connected to a GitHub repository (no GitHub
  credentials in this session). The pipeline definition is in
  `azure-pipelines.yml`.
- The 5-minute video has not been recorded.
- No identity service: CW1's manual access/SAS limitations still apply.
