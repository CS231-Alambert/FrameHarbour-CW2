# Architecture diagrams (C4, rendered from text)

> **Snapshot note (2026-12-26):** these `.puml`/rendered diagrams are a CW1-era
> design snapshot and do not include the newest additions (QnA RIPS verification,
> Review delete dialog, download/contact UX, 4 Key Vault refs including
> `RIPS_GET_URL`, 24-check E2E). Use `ARCHITECTURE.md` / `ADVANCED-FEATURES.md`
> as current truth; do not present these diagrams as the complete current
> architecture in the video unless re-rendered.

The `.puml` files are the source of truth; the `.svg` files next to them are generated.
Edit the model, re-render, and every figure in the report stays consistent — no more
"redraw three diagrams because one box moved".

## Render

Requires Java (already installed) and `plantuml.jar`. `github.com` is unreachable from this
network, so the jar is fetched from Maven Central instead of a GitHub release:

```powershell
curl.exe -sSL -o $env:TEMP\plantuml.jar `
  https://repo1.maven.org/maven2/net/sourceforge/plantuml/plantuml/1.2026.10/plantuml-1.2026.10.jar

# -o is relative to the current directory, so run from the architecture folder:
cd architecture
java -jar $env:TEMP\plantuml.jar -tsvg -charset UTF-8 -o out (Get-ChildItem *.puml)
java -jar $env:TEMP\plantuml.jar -tpng -charset UTF-8 -o out (Get-ChildItem *.puml)   # Word fallback
```

These are **plain PlantUML with a C4-style skin** (`style.iuml`), not the C4 stdlib: PlantUML
1.202x resolves `!include <C4/...>` over the network and that fetch fails here. The palette
and layout still read as C4, and the figure renders fully offline and reproducibly.

Open `out/*.svg` in a browser, or paste the `.puml` into an IntelliJ/VS Code PlantUML
preview for live editing. For a Word report, insert the SVG (vector, stays sharp when
printed) or export PNG with `-tpng`.

## What each view argues

| File | C4 level | Used in the report for |
|---|---|---|
| `c1-system-context.puml` | C1 | Stakeholders and system boundary — the "who uses it, what crosses the boundary" figure |
| `c2-container.puml` | C2 | The deployed Azure architecture: which resource owns which responsibility, and where each secret lives |
| `c2-dynamic-upload.puml` | dynamic (sequence) | Numbered request flow for the upload path — the figure that makes the function split defensible |

## Design points the diagrams deliberately show

- **Logic Apps own the public REST contract using native Azure Blob and Cosmos DB connector actions.** The earlier Function adapter was removed in the native migration; Functions host the advanced features (JPEG inspector, Translator, Azure AI Language caption insights and Custom QnA).
- **No key in the browser.** The front end carries a read SAS with an expiry; Blob/Cosmos keys live in API connection resources; Translator/Language/QnA keys and the RIPS trigger URL live in Key Vault and are referenced by Function settings via MI.
- **One logical partition per event** (`/eventID`) is visible on the Cosmos container, which
  is why the list query stays single-partition.

## Alternative: Structurizr

If you later want "model once, view many" with a proper architecture workspace
(C1/C2/C3 + deployment views + ADR links), the same model ports to
[Structurizr](https://structurizr.com/) DSL and `docker run -p 8080:8080 structurizr/lite`.
It was not used here because `github.com` is unreachable from this network, so the
Structurizr CLI could not be fetched, while PlantUML is on Maven Central.

> Note (2026-12-25): these `.puml`/`out` diagrams are the CW1/CW2 design snapshot.
> The live system has since added QnA (Language + Search), Azure Monitor alerts,
> auto-deploy and RAI pagination; `../ARCHITECTURE.md` is the current architecture.
