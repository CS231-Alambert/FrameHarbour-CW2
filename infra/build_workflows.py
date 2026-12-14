"""Generate the five Logic Apps Consumption workflow definitions.

Run: python infra/build_workflows.py
The generated files are valid `{"definition": ...}` payloads for:
  az logic workflow create --definition @file
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "workflows")
FUNCTION = "https://frameharbour-inspect-20261120.azurewebsites.net/api/crud"
ORIGIN = "https://frameharbour20261120.z7.web.core.windows.net"

CORS = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type,Accept,X-Event-ID",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
}
CORS_ACTION_HEADERS = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type,Accept,X-Event-ID",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Max-Age": "600",
}


def response_action():
    return {
        "type": "Response",
        "kind": "Http",
        "runAfter": {"Call_Backend": ["Succeeded"]},
        "inputs": {
            "statusCode": "@outputs('Call_Backend')?['statusCode']",
            "headers": "@outputs('Call_Backend')?['headers']",
            "body": "@body('Call_Backend')",
        },
    }


def preflight_response():
    return {
        "type": "Response",
        "kind": "Http",
        "inputs": {
            "statusCode": 204,
            "headers": CORS_ACTION_HEADERS,
            "body": "",
        },
    }


def workflow(relative_path, backend, method, with_body=False, with_event_header=False):
    headers = {}
    if with_body:
        headers["Content-Type"] = "@triggerOutputs()?['headers']?['Content-Type']"
    if with_event_header:
        headers["X-Event-ID"] = "@triggerOutputs()?['headers']?['X-Event-ID']"
    action_inputs = {
        "method": method,
        "uri": backend,
    }
    if headers:
        action_inputs["headers"] = headers
    if with_body:
        action_inputs["body"] = "@triggerBody()"

    return {
        "definition": {
            "$schema": "https://schema.management.azure.com/providers/Microsoft.Logic/schemas/2016-06-01/workflowdefinition.json#",
            "contentVersion": "1.0.0.0",
            "parameters": {},
            "triggers": {
                "manual": {
                    "type": "Request",
                    "kind": "Http",
                    "inputs": {
                        "schema": {},
                        "relativePath": relative_path,
                        "method": method,
                    },
                }
            },
            "actions": {
                "Check_OPTIONS": {
                    "type": "If",
                    "expression": {
                        "and": [
                            {
                                "equals": [
                                    "@triggerOutputs()?['method']",
                                    "OPTIONS",
                                ]
                            }
                        ]
                    },
                    "actions": {"Preflight_Response": preflight_response()},
                    "else": {
                        "actions": {
                            "Call_Backend": {
                                "type": "Http",
                                "inputs": action_inputs,
                            },
                            "Response": response_action(),
                        }
                    },
                }
            },
            "outputs": {},
        }
    }


def event_id_expr():
    return "@triggerOutputs()?['headers']?['X-Event-ID']"


def id_expr():
    return "@triggerOutputs()?['relativePathParameters']?['id']"


def event_query_expr():
    return "@triggerOutputs()?['queries']?['eventID']"


def uri(op, id_param=False, event_query=False):
    base = FUNCTION + "?op=" + op
    if not id_param and not event_query:
        return base
    expression = "@concat('" + base + "'"
    if id_param:
        expression += ", '&id=', triggerOutputs()?['relativePathParameters']?['id']"
    if event_query:
        expression += ", '&eventID=', triggerOutputs()?['queries']?['eventID']"
    expression += ")"
    return expression


workflows = {
    "frameharbour-iups": workflow("assets", uri("create"), "POST", with_body=True),
    "frameharbour-rai": workflow("assets", uri("list", event_query=True), "GET"),
    "frameharbour-rips": workflow("assets/{id}", uri("get", id_param=True), "GET", with_event_header=True),
    "frameharbour-uips": workflow("assets/{id}", uri("update", id_param=True), "PUT", with_body=True, with_event_header=True),
    "frameharbour-dips": workflow("assets/{id}", uri("delete", id_param=True), "DELETE", with_event_header=True),
}

os.makedirs(OUT, exist_ok=True)
for name, payload in workflows.items():
    path = os.path.join(OUT, name + ".json")
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2)
        handle.write("\n")
    print(path)
