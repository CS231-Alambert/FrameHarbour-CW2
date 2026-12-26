# File & link audit — 2026-12-26 23:58 (+08)

Scope: all Markdown files (35+ project docs incl. architecture/infra notes),
Markdown links, bare URLs, report artifact references, screenshots, tracked
project files, Git state and the latest public/CI endpoints.

## Result

**No broken local Markdown links remain. All referenced local report artifacts
(logs, screenshots) exist. Public URLs check out except intentional placeholders
and an API base that is not a webpage.**

### Markdown links

| Link | Resolves to | Status |
|---|---|---|
| [README.md](README.md) → `.vscode/README.md` | `.vscode/README.md` | ✅ exists |
| [README.md](README.md) → [Structurizr](https://structurizr.com/) | external | ✅ HTTP 200 |
| [WALKTHROUGH-REPORT.md](WALKTHROUGH-REPORT.md) screenshot list (12) | `../demo-assets/walkthrough-*.png` | ✅ all 12 exist |
| `architecture/README.md` Structurizr link | external | ✅ HTTP 200 |

- Local Markdown links checked programmatically: **0 missing**.
- External Markdown link: Structurizr 200.
- Bare URLs (16 unique): see below.

### Bare URLs / endpoints

| URL | Status | Note |
|---|---|---|
| `https://frameharbour20261120.z7.web.core.windows.net/` | ✅ 200 | live static site |
| `https://github.com/CS231-Alambert/FrameHarbour-CW2` | ✅ 200 | public repo (API: public, main, pushed) |
| `https://frameharbour-language-20261222-6a2ad.cognitiveservices.azure.com/` | ✅ 200 (0-byte JSON) | REST API base, **blank page expected**; `POST /language/:analyze-text` works with key; no key → 401 |
| `https://repo1.maven.org/maven2/net/sourceforge/plantuml/plantuml/1.2026.10/plantuml-1.2026.10.jar` | ✅ 200 | diagram tool |
| `https://structurizr.com/` | ✅ 200 | external docs |
| `https://api.cognitive.microsofttranslator.com/` | ⚠ 404 root (expected) | **Actual Azure AI Translator v3 global endpoint** for `frameharbour-translator-20261120` (TextTranslation, eastasia); configured in `TRANSLATOR_ENDPOINT`, region `eastasia`; `/translate?api-version=3.0` works with key/region; root is not a webpage. See `TRANSLATOR-SETUP.md` / `CODE-AUDIT.md` |
| `http://localhost:7071` | local only | dev mock server (README run-local section) |
| `https://<function-app…>`, `https://<storage…>`, `https://<logic-app-host…>`, `https://github.com/<account…>`, `.../secrets/<name>` | placeholders | intentional docs placeholders |
| `https://…/?event=evt-cw2-demo&view=client` | illustrative | EVIDENCE ellipsis, not a literal link |
| `https://frameharbour-language-20261222-6a2ad…` references in INSIGHTS/QNA-SETUP | ✅ | correct `20261222-6a2ad` host (old `20261120` typo removed) |

### File & artifact references

- 38 artifact references of the form `../demo-assets/...` were checked; **all
  exist** (screenshots, `photos/SOURCES.md`, `photos/DATA-MANIFEST.csv`).
- 12 walkthrough screenshots now linked from `WALKTHROUGH-REPORT.md`; all resolve
  to `../demo-assets/walkthrough-*.png`.
- Reports/logs present: `WALKTHROUGH-REPORT.md`, `WALKTHROUGH-LOG.txt`,
  `VISUAL-REVIEW.md`, `SYSTEM-REVIEW.md`, `FINAL-AUDIT.md`, `EVIDENCE.md`.
- `PROJECT-FILES.md` entries verified: `infra/00..05*.ps1`, `infra/deploy-functions.ps1`,
  `infra/build_native_workflows.py`, `tests/*.mjs`, `.github/workflows/*.yml`
  exist; `infra/workflows/`, `tests/cosmos-rest.cjs` are explicitly marked deleted;
  external `../demo-assets/photos/SOURCES.md` + `DATA-MANIFEST.csv` exist.
- Historical EVIDENCE line 149 says `DATA-MANIFEST.csv` "12 rows" — that is the
  early 12-photo snapshot; current manifest has 59 rows (see `CW2-STATUS` /
  `HIGHEST`). Do not quote the old 12 count in video.
- `architecture/*.puml` + rendered images exist but are explicitly marked a
  CW1-era snapshot (`architecture/README.md` note); current truth is
  `ARCHITECTURE.md` / `ADVANCED-FEATURES.md`.
- `azure-pipelines.yml` exists (legacy/optional); GitHub Actions is the active
  pipeline (`.github/workflows/build.yml`). `infra/functions-runbook.md` &
  `infra/logic-apps-runbook.md` marked legacy.
- `js/config.js`, `infra/00-variables.ps1`, `dev/tmp/`, `dist/` exist locally but
  are gitignored (not in the 112 tracked files). External `demo-assets/` is a
  sibling directory, not part of the GitHub repo.
- Secret scan: tracked files contain no SAS signatures/keys/trigger URLs; only
  the public contact email appears in an E2E assertion (`scripts/e2e-live.mjs`).

### Changes made by this audit

1. Sibling `demo-assets/` references across 22 docs were normalised to
   `../demo-assets/...` (they are outside the project directory; old text was
   ambiguous/broken as a relative path).
2. `walkthrough-01..12.png` pseudo-path replaced with the real glob
   `walkthrough-*.png`; the 12 screenshot bullets in `WALKTHROUGH-REPORT.md` are
   now clickable relative links; all verified.
3. Current-facing CI IDs refreshed to the latest verified green run
   **`51972595953`** (`d2d6bcb`); `EVIDENCE.md` remains chronological but its
   current refs were also normalised.
4. Non-link notes avoided: illustrative `https://…` and placeholders are kept
   only where they are clearly examples; `Translator` API base 404 and Language
   root 200-blank are expected API behaviour, not website links.

### Live / repo state at audit

- Public repo: `CS231-Alambert/FrameHarbour-CW2`, **public**, default `main`,
  last push 2026-12-26T15:52:15Z.
- Latest CI: **`51972595953`** completed **success** on `d2d6bcb` (push).
- Live site 200; Language endpoint 200 (empty JSON root, expected).
- Baseline: 51 + 8 = 59 docs; 118 media blobs; no `E2E-*`/`WALK-*`/`SMOKE*`.
- Read-only cloud health / local tests: PASS (previous run; unchanged code).
- **Not present:** video file, AI declaration file. Only video is required for
  submission — see `CW2-SUBMISSION.md` / `FINAL-AUDIT.md`.
