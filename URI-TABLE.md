# REST URI table — FrameHarbour CW2

The CW2 brief asks for a URI table like the Week 8 lab. Show this table (or its
equivalent) in the video and repository. Actual trigger URLs contain signatures
and live only in the gitignored `js/config.js`; do not put signed URLs in a
public repository.

> **Recording note (2026-12-27):** this file is the **conceptual REST contract**;
> its `<logic-app-host>` base is not live endpoint evidence. For the video use
> the local, generated **`dev/tmp/recording-uri-table.md`** (run
> `node scripts/make_recording_uri_table.mjs`): actual Logic App names + actual
> trigger hosts/paths, with query/signature omitted. Never show signed URLs or
> `<...>` placeholders as the URI evidence.

Base conceptual path: `https://<logic-app-host>/.../assets`

| Operation | Method | Path | Required header | Request | Success |
|---|---|---|---|---|---|
| IUPS — create | `POST` | `/assets` | — | `multipart/form-data`: `File` (JPEG original), `Thumb` (browser-generated JPEG preview), `fileName`, `eventID`, `eventName`, `eventDate`, `userID`, `userName`, `contentType`, `sizeBytes`, `caption` | `201` + document + `Location` (deep link) + `ETag`; `400` invalid upload; `502` upload/compensation failure |
| RAI — retrieve all | `GET` | `/assets?eventID={eventID}&limit={1..100}&continuation={token}` | — | query `eventID` required; optional `limit` (1..100; default up to 1000), optional `continuation` from previous `X-Continuation-Token` | `200` + array + `X-Continuation-Token` + `X-Page-Count`; `400` missing/invalid eventID; `502` listing failure |
| RIPS — retrieve one | `GET` | `/assets/{id}` | `X-Event-ID: {eventID}` | path `id` | `200` + document + `ETag`; `400` missing header; `404` not found; `502` lookup failure |
| UIPS — update | `PUT` | `/assets/{id}` | `X-Event-ID: {eventID}`; optional `If-Match: {etag}` | JSON allowlist: `fileName`, `caption`, `status` (UI) or `width`, `height`, `sizeBytes`, `contentType` (inspector) | `200` + updated document + new `ETag`; `400` invalid update/protected field; `404` not found; `409` replace failed; `412` stale ETag (`stale_etag`) |
| DIPS — delete | `DELETE` | `/assets/{id}` | `X-Event-ID: {eventID}` | path `id` | `204`; `400` missing header; `404` not found; `502` partial-failure message |

## Why X-Event-ID

Cosmos DB uses `/eventID` as its partition key. A document ID alone does not
identify the partition, so RIPS/UIPS/DIPS must send the event ID in a header.
IUPS includes `eventID` in the multipart body; RAI uses it as a query parameter.

## DIPS order

1. Read the Cosmos document.
2. Delete the original Blob object first (missing-file skipped).
3. Delete the preview Blob object (`thumbFilePath`, missing-file skipped).
4. Delete the Cosmos document last.

Both blob deletes use `SkipDeleteIfFileNotFoundOnServer: true`, so a retry after
a partial failure skips already-deleted objects and still removes the document.
Failure responses explain the partial state (`blob_delete_failed`,
`thumb_delete_failed`, `metadata_delete_failed`); the document is always last.

## Deployed backend resources

| Resource | Name |
|---|---|
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` |
| Logic Apps | `frameharbour-native-iups`, `frameharbour-native-rai`, `frameharbour-native-rips`, `frameharbour-native-uips`, `frameharbour-native-dips` |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` / `frameharbour` / `assets` / `/eventID` |
| Blob | `frameharbour20261120` / `media` (private) |
| Function App | `frameharbour-inspect-20261120` (`inspect`, `translate`, `insights`, `qna`) |
| Translator | `frameharbour-translator-20261120` |
| Azure AI Language | `frameharbour-language-20261222` (caption insights + Custom QnA project `frameharbour`) |
| Azure AI Search | `frameharbour-search-20261222` (Free tier; QnA backing index) |

The public endpoints are Logic Apps using native Blob/Cosmos connector actions.
The Function App is used only for the advanced features; see `NATIVE-CONNECTORS.md`.
Production-readiness gaps/launch roadmap: `PRODUCTION-READINESS.md`.

## Wave 1 hardening contract (2026-12-25)

Common response headers on every branch: CORS origin, `Access-Control-Allow-Headers:
Content-Type,Accept,X-Event-ID,If-Match`, `Access-Control-Expose-Headers:
ETag, Location`, `Cache-Control: no-store` (JSON responses also
`Content-Type: application/json`).

| Contract | Behaviour |
|---|---|
| Missing/invalid `eventID` | RAI → `400 {"error":"eventID query parameter is required","code":"missing_event_id"}`; RIPS/UIPS/DIPS → `400 {"error":"X-Event-ID header is required","code":"missing_event_id"}` |
| IUPS validation | Required `eventID`/`fileName`/`File`/`Thumb`; `eventID` ≤64 chars with no `/`, `\` or `..`; `fileName` ≤120 chars; failure `400 {"error":"...","code":"invalid_upload"}` before any Blob write |
| IUPS failure compensation | Preview failure deletes original; document failure deletes thumb then original; `502` JSON (`preview_upload_failed` / `metadata_create_failed`); blobs remain bounded |
| UIPS allowlist | Only `fileName`, `caption`, `status`, `width`, `height`, `sizeBytes`, `contentType` are accepted; immutable fields (`id`, `eventID`, event metadata, all blob paths, `uploadedAt`, `userID`, `userName`) are copied from stored doc; protected/system fields in request → `400 code: invalid_update` |
| UIPS validation | `status` ∈ draft/published/archived; `fileName` non-empty ≤120; `caption` ≤180; otherwise `400 invalid_update` |
| Optimistic concurrency | RIPS returns `ETag` header equal to `_etag`; UIPS accepts optional `If-Match`. Stale → `412 {"error":"asset changed elsewhere; reload and retry","code":"stale_etag"}` before Replace; 200 returns new `ETag`; clients without `If-Match` still work (legacy path; the Get→Replace read ETag is sent to Replace as best effort) |
| Not found vs failure | `404 {"error":"asset not found"}` only for Cosmos `NotFound`; other Get/connector failures → `502 {"error":"asset lookup failed","code":"asset_lookup_failed"}` |
| DIPS retry | Original and preview delete skip missing objects; Cosmos delete last; partial failures return explicit 502 codes and can be retried |
| Updated timestamp | UIPS writes server-side `updatedAt` on successful replace |
| RAI pagination (Wave 2) | Optional `limit`/`continuation`; response headers `X-Continuation-Token`, `X-Page-Count`; default no `limit` requests up to 1000 docs so current 51-item UI is unchanged. Live: 12+12+12+12+3 = 51 unique; `limit=5` gives 5 + token. UI still uses one full-list call for client search/filter/sort; server paging is for API consumers/large events pending UI integration. |

`tests/cloud-logic.test.mjs` asserts these contracts against the live workflows
using a temporary asset only; baseline 51 docs/102 blobs remain unchanged.
