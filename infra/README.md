# Azure setup — FrameHarbour

These scripts are intentionally paused before creation until you sign in:

```powershell
az login
az account show
```

Copy `00-variables.example.ps1` to `00-variables.ps1` (gitignored), fill it, then run:

```powershell
cd infra
.\00-variables.ps1
.\01-storage.ps1
.\02-cosmos.ps1
.\03-static-site.ps1
# after the five Logic Apps exist:
.\05-translator.ps1
$env:TRANSLATOR_KEY = ...
.\04-functions.ps1
```

Create the two API connections (`frameharbour-blob-conn`, `frameharbour-cosmos-conn`),
generate the native definitions with `python build_native_workflows.py`, and create
the five native Logic Apps with `az logic workflow create` (see
`../NATIVE-CONNECTORS.md`). Copy their trigger URLs into `js/config.js`, and
deploy the front end with `03-static-site.ps1`.

## Why the scripts stop early

- Storage account names must be globally unique (3–24 lowercase letters/numbers).
- The subscription policy allows only `eastasia`, `japaneast`, `malaysiawest`,
  `indiasouthcentral`, `indonesiacentral`; do not use UK South/East US.
- Function App must use Node 22 or 26; Node 20 is rejected as EOL.
- The static website origin is only known after the storage account exists.
- The native workflows are generated from `build_native_workflows.py`; the
  exported azureblob/documentdb swagger supplied the action paths and operation
  IDs. Native connector actions are the current CRUD data path.

## Required Azure resources

| Resource | Name (example) | Notes |
|---|---|---|
| Resource group | `frameharbour-cw2-rg` | East Asia |
| Storage account | `frameharbour<unique>` | StorageV2, Standard_LRS; `$web` + `media` |
| Cosmos DB | `frameharbour-cosmos-<unique>` | NoSQL, serverless, database `frameharbour`, container `assets`, partition `/eventID` |
| API connections | `frameharbour-blob-conn`, `frameharbour-cosmos-conn` | Key-based; store Blob/Cosmos keys |
| Logic Apps | five native connector workflows | `frameharbour-native-*` |
| Function App | `frameharbour-inspect-<unique>` | advanced features: inspect + translate only |

## Cost guard

Use Azure for Students, and delete the whole resource group after the video:

```powershell
az group delete --name frameharbour-cw2-rg --yes --no-wait
```

Do not delete it before Blackboard confirms the video upload.
