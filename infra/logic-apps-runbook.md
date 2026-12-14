> **Legacy/HISTORICAL**: this runbook described the earlier Function-adapter implementation. The current native Blob/Cosmos connector setup and exact operation instructions are in `../NATIVE-CONNECTORS.md` and `../infra/build_native_workflows.py`. Do not deploy this proxy design.

# Five Logic Apps — portal runbook

Create **five Consumption Logic Apps** in `frameharbour-rg` (UK South). Each has
one HTTP request trigger. Use the same Blob API connection and Cosmos DB API
connection across all five.

> Use `frameharbour-cosmos-<unique>` and `frameharbour<unique>` names from
> `00-variables.ps1`; the names below are examples.

## Shared trigger conventions

Every HTTP request trigger:

- `Method`: the verb shown below.
- `Relative path`: `assets` for POST/GET-list; `assets/{id}` for GET-one/PUT/DELETE.
- For RIPS/UIPS/DIPS, add `X-Event-ID` to the trigger header schema or read it as
  `triggerOutputs()?['headers']?['X-Event-ID']`. This value is the Cosmos
  partition key; `{id}` alone is not enough for a point read.

Every HTTP response needs:

| Header | Value |
|---|---|
| `Content-Type` | `application/json` |
| `Access-Control-Allow-Origin` | the static website origin |
| `Access-Control-Allow-Headers` | `Content-Type,X-Event-ID` |
| `Access-Control-Allow-Methods` | `GET,POST,PUT,DELETE,OPTIONS` |

Browser PUT/DELETE with JSON and `X-Event-ID` will trigger a CORS preflight.
Test it, and if needed add an OPTIONS branch at the top of each trigger that
returns 204 with the same headers. Do not claim CORS works until the browser
Network tab shows the preflight succeeding.

## 1. IUPS — Image Upload Service

`POST /assets`, multipart.

1. **HTTP request trigger** with method `POST`.
2. **Create blob (V2)**:
   - Blob name: `originals/@{triggerFormDataValue('eventID')}/@{triggerFormDataValue('fileName')}`
   - Blob content: `triggerFormDataValue('File')`
   - Content type: `triggerFormDataValue('contentType')`
3. **Create or update document (V3)**:
   - Database `frameharbour`, container `assets`
   - Document body:
     ```json
     {
       "id": "@{guid()}",
       "eventID": "@{triggerFormDataValue('eventID')}",
       "eventName": "@{triggerFormDataValue('eventName')}",
       "eventDate": "@{triggerFormDataValue('eventDate')}",
       "fileName": "@{triggerFormDataValue('fileName')}",
       "filePath": "@{outputs('Create_blob_(V2)')?['body/Path']}",
       "fileLocator": "@{outputs('Create_blob_(V2)')?['body/FileLocator']}",
       "thumbPath": "@{triggerFormDataValue('thumbPath')}",
       "sizeBytes": "@{triggerFormDataValue('sizeBytes')}",
       "contentType": "@{triggerFormDataValue('contentType')}",
       "width": 0,
       "height": 0,
       "userID": "@{triggerFormDataValue('userID')}",
       "userName": "@{triggerFormDataValue('userName')}",
       "uploadedAt": "@{utcNow()}",
       "caption": "@{triggerFormDataValue('caption')}",
       "status": "published"
     }
     ```
   - If `thumbPath` is not supplied yet, use the same path as the original for
     now and replace it after the Functions inspect step creates a derivative.
4. **Response**: status `201`, body = the Cosmos document.

## 2. RAI — Retrieve All Images

`GET /assets?eventID={eventID}`.

1. **HTTP request trigger** with method `GET`.
2. **Get all documents (V3)**:
   - Query: `SELECT * FROM c WHERE c.eventID = '@{triggerOutputs()?['queries']?['eventID']}' ORDER BY c.uploadedAt DESC`
   - Use the eventID query parameter from the trigger.
3. **Response**: status `200`, body = the document array.

The RAI response supplies the gallery header fields (`eventName`, `eventDate`) as
well as the card metadata; no second header request is required.

## 3. RIPS — Retrieve Individual Photo Service

`GET /assets/{id}`, header `X-Event-ID`.

1. **HTTP request trigger** with method `GET`, relative path `assets/{id}`.
2. **Get a document (V3)**:
   - Document id: `triggerOutputs()?['relativePathParameters']?['id']`
   - Partition key: `triggerOutputs()?['headers']?['X-Event-ID']`
3. **Response**: status `200`, body = the document. Use `404` if the action
   returns not found.

## 4. UIPS — Update Image Photo Service

`PUT /assets/{id}`, header `X-Event-ID`, JSON body.

1. **HTTP request trigger** with method `PUT`, relative path `assets/{id}`.
2. **Get a document (V3)** (same id and partition key as RIPS).
3. **Create or update document (V3)**:
   - Body: `@{union(body('Get_a_document'), triggerBody())}`
   - This preserves `id`, `eventID`, `filePath`, `fileLocator`, `uploadedAt` and
     lets the client change only `fileName`, `caption`, `status`.
4. **Response**: status `200`, body = the updated document.

## 5. DIPS — Delete Image Photo Service

`DELETE /assets/{id}`, header `X-Event-ID`.

**Order matters: Blob first, document last.**

1. **HTTP request trigger** with method `DELETE`, relative path `assets/{id}`.
2. **Get a document (V3)** (id + `X-Event-ID`).
3. **Delete blob (V2)** using the document's `filePath`.
4. **Delete a document (V3)** using the same id and partition key.
5. **Response**: status `204`.

If step 3 fails, the document remains, so the client can retry. If the document
delete fails after the Blob delete, the document remains and points at a missing
blob; the CW1 manual reconciliation limitation applies.

## Test order (Postman before the browser)

1. IUPS with a real JPEG; expect 201.
2. RAI with `eventID`; expect an array containing the new document.
3. RIPS with the new `id` and `X-Event-ID`; expect the document.
4. UIPS with `{"caption":"updated","status":"published","fileName":"..."}`; expect 200.
5. DIPS; expect 204.
6. Repeat RIPS; expect 404.

Record the five trigger URLs and paste them into `js/config.js`. Each Logic App
has its own URL; do not concatenate one `apiBase` for all five.

## CORS / browser check

- Storage CORS: `GET,HEAD,OPTIONS` from the static-site origin (already in
  `01-storage.ps1`).
- Logic Apps: return the CORS headers above; handle OPTIONS.
- Test in the browser Network tab, not only Postman: Postman does not send a
  CORS preflight.

## Evidence for the video

Show, in one continuous take:

- the five Logic Apps names in the portal;
- one trigger URL (not the SAS/signature) and the matching front-end request;
- the Cosmos document after create/update;
- the Blob object after create and its absence after delete;
- a successful build record from `azure-pipelines.yml`.
