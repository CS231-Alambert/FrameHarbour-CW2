# REST URI table — FrameHarbour CW2

The CW2 brief asks for a URI table like the Week 8 lab. Show this table (or its
equivalent) in the video and repository. Actual trigger URLs contain signatures
and live only in the gitignored `js/config.js`; do not put signed URLs in a
public repository.

Base conceptual path: `https://<logic-app-host>/.../assets`

| Operation | Method | Path | Required header | Request | Success |
|---|---|---|---|---|---|
| IUPS — create | `POST` | `/assets` | — | `multipart/form-data`: `File` (JPEG original), `Thumb` (browser-generated JPEG preview), `fileName`, `eventID`, `eventName`, `eventDate`, `userID`, `userName`, `contentType`, `sizeBytes`, `caption` | `201` + document |
| RAI — retrieve all | `GET` | `/assets?eventID={eventID}` | — | query `eventID` | `200` + array |
| RIPS — retrieve one | `GET` | `/assets/{id}` | `X-Event-ID: {eventID}` | path `id` | `200` + document; `404` not found |
| UIPS — update | `PUT` | `/assets/{id}` | `X-Event-ID: {eventID}` | JSON: `fileName`, `caption`, `status` (plus inspector fields) | `200` + updated document; `404` not found; `409` replace failed |
| DIPS — delete | `DELETE` | `/assets/{id}` | `X-Event-ID: {eventID}` | path `id` | `204`; `404` not found |

## Why X-Event-ID

Cosmos DB uses `/eventID` as its partition key. A document ID alone does not
identify the partition, so RIPS/UIPS/DIPS must send the event ID in a header.
IUPS includes `eventID` in the multipart body; RAI uses it as a query parameter.

## DIPS order

1. Read the Cosmos document.
2. Delete the original Blob object first.
3. Delete the preview Blob object (`thumbFilePath`, missing-file skipped).
4. Delete the Cosmos document last.

This preserves CW1's retryable failure behaviour: if the document delete fails,
the document still points at the (now missing) blob and can be reconciled.

## Deployed backend resources

| Resource | Name |
|---|---|
| Static site | `https://frameharbour20261120.z7.web.core.windows.net/` |
| Logic Apps | `frameharbour-native-iups`, `frameharbour-native-rai`, `frameharbour-native-rips`, `frameharbour-native-uips`, `frameharbour-native-dips` |
| Cosmos DB | `frameharbour-cosmos-jp-20261120` / `frameharbour` / `assets` / `/eventID` |
| Blob | `frameharbour20261120` / `media` (private) |
| Function App | `frameharbour-inspect-20261120` (`inspect`, `translate` only) |
| Translator | `frameharbour-translator-20261120` |

The public endpoints are Logic Apps using native Blob/Cosmos connector actions.
The Function App is used only for the advanced features; see `NATIVE-CONNECTORS.md`.
Production-readiness gaps/launch roadmap: `PRODUCTION-READINESS.md`.
