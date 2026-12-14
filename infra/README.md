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

Finally create the five Logic Apps from `logic-apps-runbook.md`, copy their
trigger URLs into `js/config.js`, and deploy the front end again.

## Why the scripts stop early

- Storage account names must be globally unique (3–24 lowercase letters/numbers).
- The subscription policy allows only `eastasia`, `japaneast`, `malaysiawest`,
  `indiasouthcentral`, `indonesiacentral`; do not use UK South/East US.
- Function App must use Node 22 or 26; Node 20 is rejected as EOL.
- The static website origin is only known after the storage account exists.
- The Logic Apps designer is easier to build accurately in the portal than to
  generate five Consumption workflows cold; the runbook gives the exact actions.

## Required Azure resources

| Resource | Name (example) | Notes |
|---|---|---|
| Resource group | `frameharbour-rg` | UK South |
| Storage account | `frameharbour<unique>` | StorageV2, Standard_LRS; `$web` + `media` |
| Cosmos DB | `frameharbour-cosmos-<unique>` | NoSQL, serverless, database `frameharbour`, container `assets`, partition `/eventID` |
| Logic Apps | five Consumption workflows | IUPS/RAI/RIPS/UIPS/DIPS, each HTTP-triggered |
| Function App | `frameharbour-inspect-<unique>` | advanced feature: JPEG inspector |

## Cost guard

Use Azure for Students, and delete the whole resource group after the video:

```powershell
az group delete --name frameharbour-rg --yes --no-wait
```

Do not delete it before Blackboard confirms the video upload.
