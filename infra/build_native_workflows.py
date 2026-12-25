#!/usr/bin/env python3
"""Generate the FIVE NATIVE Logic Apps workflows (Blob + Cosmos connectors).

Wave 1 hardening (2026-12-25): keeps the five original routes and the native
connector data path, and adds:
  * RAI: eventID guard (400), JSON/CORS error branch, no-store.
  * RIPS: X-Event-ID guard (400), ETag + no-store on 200, 404 vs 502 separation.
  * UIPS: allowlist document body (protected fields never come from the request),
    server validation (400), If-Match/ETag precondition (412), 409 generic
    replace failure, ETag on 200.
  * DIPS: original blob delete skips missing files, retry-friendly partial
    failure branches (502 JSON/CORS), 400 guard.
  * IUPS: required/safe input guard (400), failure compensation (deletes
    already-written blobs when preview/metadata step fails), Location + ETag on
    201, 502 JSON/CORS.
Every branch uses the same JSON + CORS + no-store response envelope.

Run:
  python infra/build_native_workflows.py
Then update each workflow with az logic workflow create ... --definition "@file"
(see NATIVE-CONNECTORS.md).
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "workflows-native")
SUB = "06d297a7-f8df-4d1a-93b0-d725e242791b"
RG = "frameharbour-cw2-rg"
LOC = "eastasia"
STORAGE = "frameharbour20261120"
COSMOS = "frameharbour-cosmos-jp-20261120"
DB = "frameharbour"
COLL = "assets"
ORIGIN = "https://frameharbour20261120.z7.web.core.windows.net"
SITE = ORIGIN + "/index.html"

# CORS: If-Match is needed by UIPS clients; ETag/Location are readable by JS.
CORS = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type,Accept,X-Event-ID,If-Match",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "ETag, Location, X-Continuation-Token, X-Page-Count",
}
JSON_HEADERS = dict(CORS, **{
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
})
NO_STORE_CORS = dict(CORS, **{"Cache-Control": "no-store"})

CONNECTIONS = {
    "documentdb": {
        "connectionId": f"/subscriptions/{SUB}/resourceGroups/{RG}/providers/Microsoft.Web/connections/frameharbour-cosmos-conn",
        "connectionName": "frameharbour-cosmos-conn",
        "id": f"/subscriptions/{SUB}/providers/Microsoft.Web/locations/{LOC}/managedApis/documentdb",
    },
    "azureblob": {
        "connectionId": f"/subscriptions/{SUB}/resourceGroups/{RG}/providers/Microsoft.Web/connections/frameharbour-blob-conn",
        "connectionName": "frameharbour-blob-conn",
        "id": f"/subscriptions/{SUB}/providers/Microsoft.Web/locations/{LOC}/managedApis/azureblob",
    },
}

EVENT_ID = "triggerOutputs()?['headers']?['X-Event-ID']"
ASSET_ID = "triggerOutputs()?['relativePathParameters']?['id']"
# Cosmos connector raw partition key is a string containing the JSON string.
PARTITION_KEY = "@concat('\"', triggerOutputs()?['headers']?['X-Event-ID'], '\"')"
# Client may send If-Match; case-insensitive fallback in case a gateway lowercases it.
REQUEST_IF_MATCH = "coalesce(triggerOutputs()?['headers']?['If-Match'], triggerOutputs()?['headers']?['if-match'])"
EXPECTED_ETAG = "coalesce(" + REQUEST_IF_MATCH + ", body('Get_document')?['_etag'])"

COSMOS_DOCS = (
    "/v2/cosmosdb/@{encodeURIComponent('" + COSMOS + "')}"
    "/dbs/@{encodeURIComponent('" + DB + "')}"
    "/colls/@{encodeURIComponent('" + COLL + "')}/docs"
)
COSMOS_DOC = COSMOS_DOCS + "/@{encodeURIComponent(" + ASSET_ID + ")}"
BLOB_FILES = "/v2/datasets/@{encodeURIComponent(encodeURIComponent('" + STORAGE + "'))}/files"
BLOB_FILE = BLOB_FILES + "/@{encodeURIComponent(encodeURIComponent(body('Get_document')?['filePath']))}"
BLOB_THUMB_FILE = BLOB_FILES + "/@{encodeURIComponent(encodeURIComponent(body('Get_document')?['thumbFilePath']))}"


def api(connector, method, path, **extra):
    inputs = {
        "host": {
            "connection": {
                "name": "@parameters('$connections')['" + connector + "']['connectionId']"
            }
        },
        "method": method,
        "path": path,
    }
    inputs.update(extra)
    return {"type": "ApiConnection", "inputs": inputs}


def response(status, body, headers=None):
    return {
        "type": "Response",
        "kind": "Http",
        "inputs": {
            "statusCode": status,
            "headers": headers or JSON_HEADERS,
            "body": body,
        },
    }


def error_response(status, message, code=None):
    body = {"error": message}
    if code:
        body["code"] = code
    return response(status, body, JSON_HEADERS)


def not_found_response():
    return response(404, {"error": "asset not found"}, JSON_HEADERS)


def update_failed_response():
    return response(409, {"error": "asset update failed"}, JSON_HEADERS)


def bool_cond(expression):
    return {"equals": ["@" + expression, True]}


def all_of(*expressions):
    return {"and": [bool_cond(expression) for expression in expressions]}


def any_of(*expressions):
    return {"or": [bool_cond(expression) for expression in expressions]}


def status_is(action_name, status_code):
    return all_of("equals(actions('" + action_name + "')?['outputs']?['statusCode'], " + str(status_code) + ")")


def if_action(condition, when_true, when_false=None, run_after=None):
    action = {"type": "If", "expression": condition, "actions": when_true}
    if when_false is not None:
        action["else"] = {"actions": when_false}
    if run_after:
        action["runAfter"] = run_after
    return action


def with_after(action, name, statuses="Succeeded"):
    if isinstance(statuses, str):
        statuses = [statuses]
    action["runAfter"] = {name: statuses}
    return action


def failure_statuses(*names):
    return list(names) or ["Failed", "TimedOut"]


def blob_path_for(path_expression):
    return BLOB_FILES + "/@{encodeURIComponent(encodeURIComponent(" + path_expression + "))}"


def event_guard(actions, missing_expression, message, code="missing_event_id"):
    """Return a single If action: missing eventID -> 400, otherwise actions."""
    return {
        "Check_event_id": if_action(
            all_of(missing_expression),
            {"Response_missing_event_id": error_response(400, message, code)},
            actions,
        )
    }


def preflight_if(actions):
    return {
        "Check_OPTIONS": {
            "type": "If",
            "expression": {
                "and": [
                    {"equals": ["@triggerOutputs()?['method']", "OPTIONS"]}
                ]
            },
            "actions": {
                "Preflight_Response": response(204, "", CORS),
            },
            "else": {"actions": actions},
        }
    }


def workflow(relative_path, method, actions, trigger_kind="Request"):
    definition = {
        "$schema": "https://schema.management.azure.com/providers/Microsoft.Logic/schemas/2016-06-01/workflowdefinition.json#",
        "contentVersion": "1.0.0.0",
        "parameters": {
            "$connections": {"defaultValue": {}, "type": "Object"},
        },
        "triggers": {
            "manual": {
                "type": trigger_kind,
                "kind": "Http",
                "inputs": {
                    "schema": {},
                    "relativePath": relative_path,
                    "method": method,
                },
            }
        },
        "actions": preflight_if(actions),
        "outputs": {},
    }
    return {"definition": definition, "parameters": {"$connections": {"value": CONNECTIONS}}}


def get_document_action():
    return api(
        "documentdb", "get", COSMOS_DOC,
        headers={"x-ms-documentdb-raw-partitionkey": PARTITION_KEY},
    )


def get_failure_check():
    """After a failed Get_document: 404 only for Cosmos NotFound; otherwise 502."""
    return with_after(
        if_action(
            status_is("Get_document", 404),
            {"Response_not_found": not_found_response()},
            {"Response_get_error": error_response(502, "asset lookup failed", "asset_lookup_failed")},
        ),
        "Get_document",
        ["Failed", "TimedOut"],
    )


# --------------------------------------------------------------------- IUPS
def iups_actions():
    upload_actions = {
        "Asset_id": {"type": "Compose", "inputs": "@guid()"},
        "Create_blob": with_after(api(
            "azureblob", "post", BLOB_FILES,
            queries={
                "folderPath": "@concat('/media/originals/', triggerFormDataValue('eventID'))",
                "name": "@concat(outputs('Asset_id'), '.jpg')",
            },
            headers={"Content-Type": "image/jpeg", "ReadFileMetadataFromServer": True},
            body="@triggerFormDataValue('File')",
        ), "Asset_id"),
        "Create_thumb_blob": with_after(api(
            "azureblob", "post", BLOB_FILES,
            queries={
                "folderPath": "@concat('/media/thumbs/', triggerFormDataValue('eventID'))",
                "name": "@concat(outputs('Asset_id'), '.jpg')",
            },
            headers={"Content-Type": "image/jpeg", "ReadFileMetadataFromServer": True},
            body="@triggerFormDataValue('Thumb')",
        ), "Create_blob"),
        "Create_document": with_after(api(
            "documentdb", "post", COSMOS_DOCS,
            body={
                "id": "@{outputs('Asset_id')}",
                "eventID": "@{triggerFormDataValue('eventID')}",
                "eventName": "@{triggerFormDataValue('eventName')}",
                "eventDate": "@{triggerFormDataValue('eventDate')}",
                "fileName": "@{triggerFormDataValue('fileName')}",
                "filePath": "@{body('Create_blob')?['Path']}",
                # Blob V2's FileLocator is connector-encoded; build the public
                # Blob URL from the storage account root and the returned Path.
                "fileLocator": "@{concat('https://" + STORAGE + ".blob.core.windows.net', body('Create_blob')?['Path'])}",
                "thumbPath": "@{concat('https://" + STORAGE + ".blob.core.windows.net', body('Create_thumb_blob')?['Path'])}",
                "thumbFilePath": "@{body('Create_thumb_blob')?['Path']}",
                "sizeBytes": "@{body('Create_blob')?['Size']}",
                "contentType": "image/jpeg",
                "width": 0,
                "height": 0,
                "userID": "@{triggerFormDataValue('userID')}",
                "userName": "@{triggerFormDataValue('userName')}",
                "uploadedAt": "@{utcNow()}",
                "caption": "@{triggerFormDataValue('caption')}",
                "status": "published",
            },
        ), "Create_thumb_blob"),
        "Response": with_after(response(
            201, "@body('Create_document')",
            dict(JSON_HEADERS, **{
                "Location": "@concat('" + SITE + "#asset=', outputs('Asset_id'))",
                "ETag": "@body('Create_document')?['_etag']",
            }),
        ), "Create_document"),

        # --- compensation branches (kept out of the happy path) ---
        "Response_original_failed": with_after(
            error_response(502, "original upload failed; no metadata was written", "upload_failed"),
            "Create_blob", ["Failed", "TimedOut"],
        ),
        "Delete_original_on_thumb_failure": with_after(api(
            "azureblob", "delete", blob_path_for("body('Create_blob')?['Path']"),
            headers={"SkipDeleteIfFileNotFoundOnServer": True},
        ), "Create_thumb_blob", ["Failed", "TimedOut"]),
        "Response_preview_failed": with_after(
            error_response(502, "preview upload failed; original cleanup attempted", "preview_upload_failed"),
            "Delete_original_on_thumb_failure", ["Succeeded", "Failed", "TimedOut"],
        ),
        "Delete_thumb_on_document_failure": with_after(api(
            "azureblob", "delete", blob_path_for("body('Create_thumb_blob')?['Path']"),
            headers={"SkipDeleteIfFileNotFoundOnServer": True},
        ), "Create_document", ["Failed", "TimedOut"]),
        "Delete_original_on_document_failure": with_after(api(
            "azureblob", "delete", blob_path_for("body('Create_blob')?['Path']"),
            headers={"SkipDeleteIfFileNotFoundOnServer": True},
        ), "Delete_thumb_on_document_failure", ["Succeeded", "Failed", "TimedOut"]),
        "Response_metadata_failed": with_after(
            error_response(502, "metadata creation failed; cleanup attempted", "metadata_create_failed"),
            "Delete_original_on_document_failure", ["Succeeded", "Failed", "TimedOut"],
        ),
    }

    # triggerFormDataValue() is reliable in action inputs, but in a native If
    # expression it can expose the form-data object instead of the scalar (and
    # the earlier contentType condition was unreliable for the same reason).
    # Evaluate the whole guard inside a Compose action input, where scalar form
    # fields work, then branch on that boolean output.
    invalid_expressions = [
        # triggerFormDataValue returns an object { $content-type, $content }
        # for multipart scalars. string() unwraps the value; raw length/contains
        # return null/false. Verified with workflow frameharbour-probe-expr.
        "empty(string(triggerFormDataValue('eventID')))",
        "less(64, length(string(triggerFormDataValue('eventID'))))",
        "contains(string(triggerFormDataValue('eventID')), '/')",
        "contains(string(triggerFormDataValue('eventID')), '\\\\')",
        "contains(string(triggerFormDataValue('eventID')), '..')",
        "empty(string(triggerFormDataValue('fileName')))",
        "less(120, length(string(triggerFormDataValue('fileName'))))",
        "empty(string(triggerFormDataValue('File')))",
        "empty(string(triggerFormDataValue('Thumb')))",
    ]
    invalid_upload = {"equals": ["@outputs('Validate_upload')", True]}
    check = if_action(
        invalid_upload,
        {"Response_invalid_upload": error_response(
            400,
            "eventID, fileName, File and Thumb are required; eventID <=64 safe chars, fileName <=120 chars",
            "invalid_upload",
        )},
        upload_actions,
    )
    check["runAfter"] = {
        "Validate_upload": ["Succeeded"],
    }
    return {
        "Validate_upload": {
            "type": "Compose",
            "inputs": "@or(" + ", ".join(invalid_expressions) + ")",
        },
        "Check_upload": check,
    }


# ---------------------------------------------------------------------- RAI
def rai_actions():
    get = api(
        "documentdb", "get", COSMOS_DOCS,
        headers={
            "x-ms-documentdb-raw-partitionkey": "@concat('\"', triggerOutputs()?['queries']?['eventID'], '\"')",
            # Wave 2: optional server-side pagination. With no limit (the UI's
            # current call) request up to the connector maximum (1000), which
            # returns the current 51 docs in one page. Callers can pass
            # limit=1..100 and continuation=<previous X-Continuation-Token>.
            "x-ms-max-item-count": "@if(empty(triggerOutputs()?['queries']?['limit']), 1000, triggerOutputs()?['queries']?['limit'])",
            "x-ms-continuation": "@coalesce(triggerOutputs()?['queries']?['continuation'], '')",
        },
    )
    actions = {
        "Get_all_documents": get,
        "Response": with_after(response(
            200,
            "@body('Get_all_documents')?['Documents']",
            dict(JSON_HEADERS, **{
                "X-Continuation-Token": "@coalesce(outputs('Get_all_documents')?['headers']?['x-ms-continuation'], '')",
                "X-Page-Count": "@length(coalesce(body('Get_all_documents')?['Documents'], createArray()))",
            }),
        ), "Get_all_documents"),
        "Response_error": with_after(
            error_response(502, "asset listing failed", "asset_list_failed"),
            "Get_all_documents", ["Failed", "TimedOut"],
        ),
    }
    return event_guard(
        actions,
        "empty(triggerOutputs()?['queries']?['eventID'])",
        "eventID query parameter is required",
        "missing_event_id",
    )


# ---------------------------------------------------------------------- RIPS
def rips_actions():
    actions = {
        "Get_document": get_document_action(),
        "Response": with_after(response(
            200, "@body('Get_document')",
            dict(JSON_HEADERS, **{"ETag": "@body('Get_document')?['_etag']"}),
        ), "Get_document"),
        "Check_get_failure": get_failure_check(),
    }
    return event_guard(
        actions,
        "empty(triggerOutputs()?['headers']?['X-Event-ID'])",
        "X-Event-ID header is required",
        "missing_event_id",
    )


# ---------------------------------------------------------------------- UIPS
PROTECTED_UPDATE_FIELDS = [
    "id", "eventID", "eventName", "eventDate", "filePath", "fileLocator",
    "thumbPath", "thumbFilePath", "uploadedAt", "userID", "userName",
    "_etag", "_rid", "_self", "_attachments", "_ts",
]


def uips_replace_body():
    old = "body('Get_document')"
    new = "triggerBody()"
    editable = ["fileName", "caption", "status", "width", "height", "sizeBytes", "contentType"]
    fields = {
        "id": "@" + old + "?['id']",
        "eventID": "@" + old + "?['eventID']",
        "eventName": "@" + old + "?['eventName']",
        "eventDate": "@" + old + "?['eventDate']",
        "fileName": "@coalesce(" + new + "?['fileName'], " + old + "?['fileName'])",
        "filePath": "@" + old + "?['filePath']",
        "fileLocator": "@" + old + "?['fileLocator']",
        "thumbPath": "@" + old + "?['thumbPath']",
        "thumbFilePath": "@" + old + "?['thumbFilePath']",
        "sizeBytes": "@coalesce(" + new + "?['sizeBytes'], " + old + "?['sizeBytes'])",
        "contentType": "@coalesce(" + new + "?['contentType'], " + old + "?['contentType'])",
        "width": "@coalesce(" + new + "?['width'], " + old + "?['width'])",
        "height": "@coalesce(" + new + "?['height'], " + old + "?['height'])",
        "userID": "@" + old + "?['userID']",
        "userName": "@" + old + "?['userName']",
        "uploadedAt": "@" + old + "?['uploadedAt']",
        "caption": "@coalesce(" + new + "?['caption'], " + old + "?['caption'])",
        "status": "@coalesce(" + new + "?['status'], " + old + "?['status'])",
        "updatedAt": "@utcNow()",
    }
    assert set(editable) <= set(fields)
    return fields


def uips_actions():
    replace = api(
        "documentdb", "put", COSMOS_DOC,
        headers={
            "x-ms-documentdb-raw-partitionkey": PARTITION_KEY,
            # Best-effort write guard for the tiny window between Get and Replace.
            # Client-supplied stale ETags are already rejected before this action.
            "If-Match": "@" + EXPECTED_ETAG,
        },
        body=uips_replace_body(),
    )

    replace_branch = {
        "Replace_document": replace,
        "Response": with_after(response(
            200, "@body('Replace_document')",
            dict(JSON_HEADERS, **{"ETag": "@body('Replace_document')?['_etag']"}),
        ), "Replace_document"),
        "Check_replace_failure": with_after(if_action(
            status_is("Replace_document", 412),
            {"Response_conflict_replace": error_response(
                412, "asset changed elsewhere; reload and retry", "stale_etag")},
            {"Response_update_failed": update_failed_response()},
        ), "Replace_document", ["Failed", "TimedOut"]),
    }

    etag_check = if_action(
        any_of(
            "empty(" + REQUEST_IF_MATCH + ")",
            "equals(" + REQUEST_IF_MATCH + ", body('Get_document')?['_etag'])",
        ),
        replace_branch,
        {"Response_conflict": error_response(
            412, "asset changed elsewhere; reload and retry", "stale_etag")},
    )

    validation_expressions = [
        "or(empty(triggerBody()?['status']), equals(triggerBody()?['status'], 'draft'), equals(triggerBody()?['status'], 'published'), equals(triggerBody()?['status'], 'archived'))",
        "and(not(equals(triggerBody()?['fileName'], '')), less(length(coalesce(triggerBody()?['fileName'], '')), 121))",
        "less(length(coalesce(triggerBody()?['caption'], '')), 181)",
    ] + ["empty(triggerBody()?['" + field + "'])" for field in PROTECTED_UPDATE_FIELDS]
    validation = all_of(*validation_expressions)

    actions = {
        "Get_document": get_document_action(),
        "Validate_payload": with_after(if_action(
            validation,
            {"Check_etag": etag_check},
            {"Response_invalid": error_response(
                400, "invalid asset update: only fileName/caption/status/width/height/sizeBytes/contentType are editable; bounded values required",
                "invalid_update")},
        ), "Get_document"),
        "Check_get_failure": get_failure_check(),
    }
    return event_guard(
        actions,
        "empty(triggerOutputs()?['headers']?['X-Event-ID'])",
        "X-Event-ID header is required",
        "missing_event_id",
    )


# ---------------------------------------------------------------------- DIPS
def dips_actions():
    delete_blob = with_after(api(
        "azureblob", "delete", BLOB_FILE,
        headers={"SkipDeleteIfFileNotFoundOnServer": True},
    ), "Get_document")
    delete_thumb_blob = with_after(api(
        "azureblob", "delete", BLOB_THUMB_FILE,
        headers={"SkipDeleteIfFileNotFoundOnServer": True},
    ), "Delete_blob")
    delete_doc = with_after(api(
        "documentdb", "delete", COSMOS_DOC,
        headers={"x-ms-documentdb-raw-partitionkey": PARTITION_KEY},
    ), "Delete_thumb_blob")

    actions = {
        "Get_document": get_document_action(),
        "Delete_blob": delete_blob,
        "Delete_thumb_blob": delete_thumb_blob,
        "Delete_document": delete_doc,
        "Response": with_after(response(204, "", NO_STORE_CORS), "Delete_document"),
        "Response_blob_failed": with_after(
            error_response(502, "original blob delete failed; asset metadata retained", "blob_delete_failed"),
            "Delete_blob", ["Failed", "TimedOut"],
        ),
        "Response_thumb_failed": with_after(
            error_response(502, "preview blob delete failed; retry DELETE", "thumb_delete_failed"),
            "Delete_thumb_blob", ["Failed", "TimedOut"],
        ),
        "Response_metadata_failed": with_after(
            error_response(502, "metadata delete failed; blobs removed; retry DELETE", "metadata_delete_failed"),
            "Delete_document", ["Failed", "TimedOut"],
        ),
        "Check_get_failure": get_failure_check(),
    }
    return event_guard(
        actions,
        "empty(triggerOutputs()?['headers']?['X-Event-ID'])",
        "X-Event-ID header is required",
        "missing_event_id",
    )


WORKFLOWS = {
    "frameharbour-native-iups": workflow("assets", "POST", iups_actions()),
    "frameharbour-native-rai": workflow("assets", "GET", rai_actions()),
    "frameharbour-native-rips": workflow("assets/{id}", "GET", rips_actions()),
    "frameharbour-native-uips": workflow("assets/{id}", "PUT", uips_actions()),
    "frameharbour-native-dips": workflow("assets/{id}", "DELETE", dips_actions()),
}

os.makedirs(OUT, exist_ok=True)
for name, payload in WORKFLOWS.items():
    path = os.path.join(OUT, name + ".json")
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2)
        handle.write("\n")
    print(path)
