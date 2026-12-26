# Environment files and constraints

The CW2 deployment is **live** again (rebuilt on 2026-11-20 after the earlier
resource group was deleted to stop billing). This file documents the environment
files and constraints for keeping it reproducible.

## Environment files

| File | Tracked? | Purpose |
|---|---|---|
| `infra/00-variables.example.ps1` | yes | Template; copy to `infra/00-variables.ps1` and fill |
| `infra/00-variables.ps1` | **no** (gitignored) | Real resource names/regions for the current deployment |
| `js/config.example.js` | yes | Azure runtime config template |
| `js/config.local.example.js` | yes | Local mock runtime config template |
| `js/config.js` | **no** (gitignored) | Real trigger URLs, SAS, event/user values |
| `azure-pipelines.yml` | yes | Azure DevOps build; materialises `js/config.js` from secret `FRAMEHARBOUR_CONFIG` |
| `scripts/validate_env.mjs` | yes | Fails the build/deploy on environment mistakes |
| `.gitignore` | yes | Keeps runtime configs and secrets out of Git |

Never commit `infra/00-variables.ps1` or `js/config.js`.

## Hard constraints

### Azure subscription policy

The Azure for Students subscription rejected UK South, West Europe, East US,
East US 2, West US 2, North Europe and Central US. The allowed-region policy
value was:

```text
indiasouthcentral, indonesiacentral, eastasia, japaneast, malaysiawest
```

Default deployment uses:

- Storage / Function / Translator: `eastasia`
- Cosmos DB: `japaneast` (East Asia Cosmos was temporarily unavailable)

Do not "fix" a region failure by trying arbitrary regions; use the allowed list.

### Naming

- Storage account: 3–24 lowercase letters/numbers, globally unique.
- Cosmos account: lowercase letters/numbers/hyphens, globally unique.
- Function/Translator names: globally unique.
- Cosmos database/container: `frameharbour` / `assets`; partition key `/eventID`.

### Runtime

- Functions must use **Node 22 or 26**; Node 20 was rejected by Azure CLI as
  end-of-life.
- Use `--functions-version 4` and the supported Consumption plan.

### Security

- `media` container is private. The browser gets a **read-only** SAS
  (`sp=r`), not a write SAS.
- Blob/Cosmos keys live in the two API connections; Translator/Language/QnA
  keys and the RIPS trigger URL are Key Vault secrets (`translator-key`,
  `language-key`, `qna-key`, `rips-url`) referenced by Function App settings via
  system-assigned MI. No raw key is in browser config or app settings.
- `js/config.js` contains Logic App signatures and a read SAS; it is gitignored.
- The pipeline takes config from a secret variable, not a committed file.

### CW2 submission

From the lecturer's briefing:

- only a **5-minute video** is submitted; source code is not;
- 5 minutes ±10%;
- show face, working product, Azure resources, brief code explanation;
- changes from CW1 need a rationale.

## Validation

```bash
npm run validate:env           # detects local vs Azure config
npm run validate:env:azure     # strict check for deployment/CI
```

The validator checks the five endpoints, `{id}` placeholders, HTTPS/no
localhost, media base, read-only SAS, allowed regions, Node runtime, `.gitignore`
and the pipeline secret step.

## Rebuild sequence

1. Copy `infra/00-variables.example.ps1` → `infra/00-variables.ps1`; fill names.
2. `.\01-storage.ps1`
3. `.\02-cosmos.ps1`
4. Create the two API connections and five native Logic Apps workflows (regenerate definitions with `infra/build_native_workflows.py`; see `NATIVE-CONNECTORS.md`), then use their trigger URLs.
5. Copy `js/config.example.js` → `js/config.js`; fill the five URLs, Function
   URLs, read SAS, event/user.
6. `npm run validate:env:azure`
7. `.\03-static-site.ps1`
8. `.\05-translator.ps1`, then `.\04-functions.ps1` (or Functions first if the
   workflow URLs depend on them).
9. Connect GitHub + Azure DevOps; set `FRAMEHARBOUR_CONFIG`; run pipeline.
10. Record video using `VIDEO-SCRIPT.md`.
