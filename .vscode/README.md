# VS Code setup — FrameHarbour CW2

Open the workspace file `..\..\frameharbour.code-workspace` in VS Code (File →
Open Workspace from File), or open this `cw2-frameharbour` folder directly.
The workspace file also adds `demo-assets`, `guidance`, `cw1-build`,
`CourseHandbook-Requirement` and `Practical-lab` as reference folders.

## Installed useful extensions

Already installed on this machine:

- Azure Functions, Storage, Cosmos DB, Azure Resource Groups
- Python / Pylance / debugger
- PowerShell
- REST Client
- Prettier
- GitHub Actions
- YAML
- Chinese language pack, Vim, icons (pre-existing)

`extensions.json` lists the recommended set, so another machine will prompt to
install them. If Vim keybindings surprise you, disable `vscodevim.vim` for this
workspace (`Extensions` → Vim → Disable (Workspace)); it is not needed.

## One-click tasks

`Terminal → Run Task…` and choose:

| Task | What it does | Safe to run during demo? |
|---|---|---|
| **FH: Validate environment** | `npm run validate:env` — checks gitignored live config/endpoints | ✅ read-only |
| **FH: Run local tests (auto mock)** | Starts mock on 127.0.0.1:7071, runs validation + JPEG parser + Translator guard + mock smoke, stops mock | ✅ no Azure changes |
| **FH: Build web artifact** | Validates config and builds `dist/frameharbour-web.zip` | ✅ no Azure changes |
| **FH: Cloud CRUD smoke (temporary asset only)** | Creates its own temporary asset, tests RIPS/UIPS/thumbnail, DIPS deletes only it; leaves existing gallery intact | ⚠️ adds/deletes a temporary asset — do not run while recording |
| **FH: Regenerate native workflows** | Runs `python infra/build_native_workflows.py` (changes JSON definitions; needs workflow redeploy to take effect) | ✅ file generation only |
| **FH: Deploy static site to Azure** | Runs `infra/03-static-site.ps1` — uploads frontend + live config to `$web` | ⚠️ changes live site |
| **FH: Open live site in browser** | Opens `https://frameharbour20261120.z7.web.core.windows.net/` | ✅ |

Default build task (`Ctrl+Shift+B`): **FH: Build web artifact**.  
Default test task: **FH: Run local tests (auto mock)**.

## Run / debug (F5)

- **FH: Open live site in Edge** — opens the deployed app in Edge (do this for
  recording; it is the real Azure system).
- **FH: Run local mock API (dev only)** — starts `dev/mock-server.mjs`; it only
  serves the local mock on `http://localhost:7071`. It does **not** touch Azure.
- **FH: Debug JPEG inspector tests** / **Translator guard tests** — debug tests.

## Important: live config vs local mock

`js/config.js` currently contains the real Azure trigger URLs and read SAS; it
is gitignored. Do **not** overwrite it with `js/config.local.example.js` unless
you back it up first. The deployed site is already running; for the demo use the
live URL rather than the local mock.

Never paste trigger signatures, SAS tokens, or keys into committed files or the
video. `js/config.js`, `infra/00-variables.ps1` and `.env` are ignored.

## Useful files to open while recording

- `js/app.js` — five REST calls, `X-Event-ID`, `makeThumbnail`
- `infra/workflows-native/frameharbour-native-iups.json` / `-dips.json`
- `functions/inspect/index.js`, `functions/translate/index.js`
- `URI-TABLE.md`, `HIGHEST-MARKS-ASSESSMENT.md`, `VIDEO-SCRIPT.md`
- `EVIDENCE.md` for measured counts/bytes
