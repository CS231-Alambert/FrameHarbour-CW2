#!/usr/bin/env python3
"""Generate the FIVE NATIVE Logic Apps workflows (Blob + Cosmos connectors).

This replaces the temporary Function adapter as the public data path:
  IUPS -> Create blob (V2) -> Create thumb blob (V2) -> Create or update document (V3)
  RAI  -> Get all documents (V3)
  RIPS -> Get a document (V2)
  UIPS -> Get a document (V2) -> Replace a document (V2)
  DIPS -> Get a document (V2) -> Delete original blob (V2) -> Delete thumb blob (V2)
          -> Delete a document (V2)

Run:
  python infra/build_native_workflows.py
Then create/update each workflow with infra/deploy_native_workflows.ps1 or the
az logic workflow create command documented in native-connectors.md.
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

CORS = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type,Accept,X-Event-ID",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
}
JSON_HEADERS = dict(CORS, **{"Content-Type": "application/json"})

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


def not_found_response():
    return response(404, {"error": "asset not found"}, JSON_HEADERS)


def update_failed_response():
    return response(409, {"error": "asset update failed"}, JSON_HEADERS)


def with_after(action, name, status="Succeeded"):
    action["runAfter"] = {name: [status]}
    return action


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
        "Response": with_after(response(201, "@body('Create_document')"), "Create_document"),
    }
    return upload_actions


def rai_actions():
    get = api(
        "documentdb", "get", COSMOS_DOCS,
        headers={"x-ms-documentdb-raw-partitionkey": "@concat('\"', triggerOutputs()?['queries']?['eventID'], '\"')"},
    )
    return {
        "Get_all_documents": get,
        "Response": with_after(response(200, "@body('Get_all_documents')?['Documents']"), "Get_all_documents"),
    }


def rips_actions():
    get = api(
        "documentdb", "get", COSMOS_DOC,
        headers={"x-ms-documentdb-raw-partitionkey": PARTITION_KEY},
    )
    return {
        "Get_document": get,
        "Response": with_after(response(200, "@body('Get_document')"), "Get_document"),
        "Response_not_found": with_after(not_found_response(), "Get_document", "Failed"),
    }


def uips_actions():
    get = api(
        "documentdb", "get", COSMOS_DOC,
        headers={"x-ms-documentdb-raw-partitionkey": PARTITION_KEY},
    )
    replace = with_after(api(
        "documentdb", "put", COSMOS_DOC,
        headers={"x-ms-documentdb-raw-partitionkey": PARTITION_KEY},
        body="@union(body('Get_document'), triggerBody())",
    ), "Get_document")
    return {
        "Get_document": get,
        "Replace_document": replace,
        "Response": with_after(response(200, "@body('Replace_document')"), "Replace_document"),
        "Response_not_found": with_after(not_found_response(), "Get_document", "Failed"),
        "Response_update_failed": with_after(update_failed_response(), "Replace_document", "Failed"),
    }


def dips_actions():
    get = api(
        "documentdb", "get", COSMOS_DOC,
        headers={"x-ms-documentdb-raw-partitionkey": PARTITION_KEY},
    )
    delete_blob = with_after(api(
        "azureblob", "delete", BLOB_FILE,
    ), "Get_document")
    delete_thumb_blob = with_after(api(
        "azureblob", "delete", BLOB_THUMB_FILE,
        headers={"SkipDeleteIfFileNotFoundOnServer": True},
    ), "Delete_blob")
    delete_doc = with_after(api(
        "documentdb", "delete", COSMOS_DOC,
        headers={"x-ms-documentdb-raw-partitionkey": PARTITION_KEY},
    ), "Delete_thumb_blob")
    return {
        "Get_document": get,
        "Delete_blob": delete_blob,
        "Delete_thumb_blob": delete_thumb_blob,
        "Delete_document": delete_doc,
        "Response": with_after(response(204, ""), "Delete_document"),
        "Response_not_found": with_after(not_found_response(), "Get_document", "Failed"),
    }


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
