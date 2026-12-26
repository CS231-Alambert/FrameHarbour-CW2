# Video recording runbook (current state, 2026-12-25)

Target **4:40–4:55**, hard stop **5:00**. The submitted video is the only CW2
deliverable; this runbook makes the current live system easy to demonstrate
without exposing secrets or stale numbers. Script: `VIDEO-SCRIPT.md`; timings:
`VIDEO-PLAN.md`.

## 1. Pre-record checks (10 minutes before)

Run from `D:\CourseWork\CloudNativeDevelopment\cw2-frameharbour`:

```powershell
npm run test:health     # read-only: RAI/list+pagination, RIPS 200/404/400, RAI 400
# optional full write-path test; creates then deletes ONE temp asset:
# npm run test:cloud
```

Expected health output: for `evt-cw2-demo` — `RAI 200 51 docs`, `RAI pagination 5 pages, 51 unique docs`; for `evt-cw2-conference` — `RAI 200 8 docs`, `RAI pagination 1 pages, 8 unique docs`; each event `RIPS 200 + ETag`, `RIPS 404`, `RIPS missing-header 400`; then `RAI guard 400`; final `CLOUD HEALTH PASS (read-only)`.

Check the live baselines (no secrets printed):

```powershell
# RAI: 51 wedding + 8 conference = 59 docs; 59 originals + 59 previews = 118 media blobs
az storage blob list --account-name frameharbour20261120 --container-name media `
  --prefix 'originals/evt-cw2-demo/' --account-key $key --query 'length(@)' -o tsv   # 51
az storage blob list --account-name frameharbour20261120 --container-name media `
  --prefix 'originals/evt-cw2-conference/' --account-key $key --query 'length(@)' -o tsv  # 8
# Azure Portal → Storage → media: originals 59, thumbs 59; Cosmos assets 59 across 2 event partitions
```

- [ ] No temp/probe assets (including `E2E-*`). Default event shows `51 photos · 43.9 MB originals · 51/51 inspected`; tabs `All 51 / Published 48 / Draft 2 / Archived 1`. Conference event shows `8 photos · 2.5 MB originals · 8/8 inspected`; tabs `All 8 / Published 7 / Draft 1 / Archived 0`.
- [ ] Latest GitHub Actions run on `main` is green (build + deploy + static smoke
      + per-event read-only cloud health + **browser E2E**). Latest verified at
      writing: **`51936874857`** (`9cdbc0a`). Open the run page before recording;
      run IDs change with every push, so use the **latest** or say "latest green run".
- [ ] Browser: fresh/incognito or clean profile, desktop 1440×900+, zoom 100%,
      bookmarks/extensions hidden; no other tabs showing secrets or unrelated work.
- [ ] Azure Portal signed in; resource group `frameharbour-cw2-rg` open
      (Storage, Cosmos, five Logic Apps, two API connections, Function App,
      Translator, Language, Search, Application Insights, Monitor alerts).
- [ ] Cosmos Data Explorer open at `frameharbour` → `assets`; Storage `media`
      container (`originals/evt-cw2-demo/`, `thumbs/evt-cw2-demo/`) open in
      another tab; have one existing asset ID/path ready to show (do not delete
      existing 59 assets; never delete a gallery asset).
- [ ] `URI-TABLE.md` open on a second monitor or in a tab (safe: conceptual paths
      only). Do **not** open `js/config.js`, `infra/00-variables.ps1`, `.env`,
      `dev/tmp`, GitHub secrets, or any trigger URL with `?sig=...`.
- [ ] Camera/microphone checked; timer visible; water; one continuous take.

## 2. Tabs / windows to prepare

Minimum set (switch with Alt-Tab; no fumbling):

1. **Live site** `https://frameharbour20261120.z7.web.core.windows.net/` at top.
2. **Azure Portal** resource group overview; then Logic Apps run history for
   UIPS/RIPS; Storage `media` container; Cosmos Data Explorer.
3. **GitHub** → Actions → latest green run (build + deploy + health).
4. **VS Code** with `infra/build_native_workflows.py` or
   `infra/workflows-native/frameharbour-native-uips.json` + `js/app.js`.
5. `URI-TABLE.md` (or a clean slide showing the five methods/paths + headers).

Alternative: a static title card for the first 2 seconds; face camera at start
and close. Keep face visible.

## 3. Exact demo sequence (matches 4:40–4:55 target)

| Time | What to click | What should be visible / said |
|---|---|---|
| 0:00–0:20 | Face + title card | Name/ID; FrameHarbour; "deployed solution demonstration, not a CW1 slide replay". |
| 0:20–0:50 | Portal resource group list | Storage (`$web`, private `media`), Cosmos `frameharbour/assets` `/eventID`, five native Logic Apps, two Connected API connections, Function App (inspect/translate/insights/qna), Translator, Language+Search, App Insights; optionally Monitor action group + alerts. Mention regions East Asia/Japan East due student policy. |
| 0:50–1:30 | VS Code → workflow JSON/generator; `js/app.js` | Native connector actions (no Function CRUD adapter); `X-Event-ID`; UIPS allowlist + If-Match; IUPS compensation; DIPS skip-missing; auto-inspect/preview; **multi-event routing** (`state.eventId` → RAI `eventID`, RIPS/UIPS/DIPS `X-Event-ID`, IUPS event fields); keep one sentence per point. |
| 1:30–2:05 | Site → `Upload photos` modal | Pick a **small JPEG** from outside the gallery (e.g. a test JPEG), upload; modal says `Uploading to FrameHarbour Demo Event`; show `POST /assets` 201, auto-inspect `320×200`, new asset opens in detail lightbox. **Note:** after demo, delete this new asset; the gallery returns to 51 (wedding). Do not touch the seeded draft/archived assets. |
| 2:05–2:25 | Close lightbox; status tabs + multi-event; Load more | `51 → 52` after upload, then delete returns 51; tabs `All 51 / Published 48 / Draft 2 / Archived 1`; click Draft → 2 cards (`04-holding-hands.jpg`, `20-confetti-dance.jpg`), Archived → 1 card (`42-hall-gathering.jpg`), back to All; switch event to **FrameHarbour Demo Conference** → `8 photos` / tabs `8 / 7 / 1 / 0`; switch back. Search `rings` → 3 of 3; Load more 12→24→36→48→51. |
| 2:25–2:55 | Open an **existing** card; RIPS → UIPS → DIPS | Large preview + fields; `X-Event-ID`; `#asset=<id>`; edit caption (e.g. add ` / rehearsal`), Save (If-Match → 200), restore original; optional sentence stale ETag → 412 reload; delete the **uploaded test asset** → DIPS 204, lightbox closes, count back to 51. Show one original + preview + Cosmos doc before deleting an asset; after delete show all three gone for the **test** asset. Never delete a gallery asset (59 seeded). |
| 2:55–3:15 | Detail lightbox → Inspect + Translate | `Inspect image` → metadata saved (same numbers as auto-inspect); Translate caption → Welsh → Save. Keep concise. |
| 3:15–3:35 | `Analyze caption` on `51-aisle-lights.jpg` | Caption `Demo · golden aisle lights glowing at dusk`; chips `golden aisle lights`, `Demo`, `dusk`; click chip filters; clear. Sentiment is **neutral** — do not say positive. |
| 3:35–3:55 | **Photo help inside the lightbox** (contextual QnA) | With `51-aisle-lights.jpg` still open: click `Download this photo` → answer includes `51-aisle-lights.jpg`, `2400×3600 px`, `2.4 MB`, meta `Photo help · confidence 100% · FrameHarbour Photo Help · uses …`; click `Download original` → toast `Download started for 51-aisle-lights.jpg`. Click `Edit caption` → action focuses the caption field. Optionally `Delete impact` → `Review delete` highlights Delete only (never auto-deletes). Close lightbox; optionally Gallery help `Deleting a photo` → answer + `Browse gallery`. Mention 20 pairs / Language + Search. |
| 3:55–4:15 | GitHub Actions latest green run | Build → tests → artifact → deploy to `$web` → static smoke → **per-event health (51 + 8 docs)** → **12-check browser E2E** (admin, status, multi-event, contextual Photo help, client view, temp upload→inspect→edit→delete, cleanup). Show the E2E step green and `E2E PASS — 12 checks`; mention OIDC blocked, scoped expiring `$web` SAS secret; optionally Monitor alerts (handled-4xx caveat). |
| 4:15–4:40 | Portal/reflection | CW1 differences: regions policy; native connectors; browser 720px preview; **59 licensed demo photos across 2 real event partitions + statuses 55/3/1**; **real contact mailto**; **client view is UI-only, not server auth**; static read SAS ≠ identity; Wave 1 (validation/compensation/allowlist/ETag/412/DIPS retry); **CI E2E is live against production, temp namespace cleanup**; residual crash window/no reconciliation; no events entity/retention. |
| 4:40–4:55 | Face, close | Focused reflection + AI acknowledgment (use the script; edit to true use) + "all five operations and four advanced features demonstrated"; thank you. |

If an upload test asset is already present from another take, delete it first so
the wedding gallery starts at 51. Do not run `npm run test:cloud` or
`npm run test:e2e` immediately before or during a take; E2E temporarily uploads
and deletes an `E2E-<ts>.jpg` asset. Check no `E2E-*` remains before recording.

## 3b. Optional client-view proof (only if time remains; otherwise cut)

- Admin: Access → `Copy client link` → toast `Client gallery link copied`;
  `Preview client view` loads `?event=evt-cw2-demo&view=client` (event-aware).
- Client view: Upload/Draft/Archived/Copy/Preview hidden; open a photo → no edit
  form, read-only File/Caption/Status, Photo help chips only Download this photo /
  Preview vs original; `How do I edit this photo's caption?` → no action + italic
  `Read-only client view: this action is available to the photographer.`
  Client view shows 48 published photos for the wedding event (7 for conference);
  `Email the photographer` / footer contact still work (`mailto:`).
- **Say clearly:** "This is a UI presentation mode, not server-side
  authorisation; API auth/roles remain production roadmap." Do not claim secure
  read-only enforcement. Return to admin via Back / remove `view=client` (keep `event=`).

## 4. Optional proof points (only if time remains; otherwise cut)

- **Stale ETag / 412**: needs a second terminal/API call between RIPS and Save;
  risky live. Skip in the video; mention "stale If-Match returns 412 and UI
  reloads latest" only if you have rehearsed it.
- **RAI pagination**: "RAI also supports optional limit/continuation for larger
  events; 5 pages of 12 reproduced 51 unique; UI currently loads 51 in one call
  for client-side search." One sentence in CI/technical part.
- **Monitoring**: show `frameharbour-alerts` + 5 alerts in Portal; mention
  `RunsFailed > 4 / 15m` and that handled 400/404/412 count as failed runs.
- **Auto-deploy OIDC**: mention only as fallback explanation; do not claim OIDC.
- **Copy link**: Access `Copy client link` shows `Client gallery link copied` and
  copies `…/?event=<id>&view=client`; if clipboard permission denies, fallback
  toast appears; optional.

## 5. What to cut first if running long

1. Azure Monitor alerts detail (just mention action group).
2. RAI pagination one-liner.
3. Region-policy explanation (one clause).
4. Code function list (keep one example + architecture sentence).
5. Translation detail (one short Welsh example only).
6. Copy-link / Access copy button.

Never cut: face at start/end, five CRUD operations, four advanced features,
native Logic Apps/Blob/Cosmos evidence, five URIs, CW1 difference/limitation
reflection, AI acknowledgment, final "under 5:00" check.

## 6. Do NOT claim / do NOT show

- Do **not** show `js/config.js`, `infra/00-variables.ps1`, `dev/tmp`,
  SAS query strings, trigger URLs with `?sig=`, storage keys, Function keys,
  or GitHub secrets. If DevTools network shows signed URLs, use `URI-TABLE.md`
  instead or blur/redact. Portal "Keys" blades: do not open.
- Do not claim the 59 photos are the photographer's/client's own; they are
  licensed Unsplash demo photos (51 wedding + 8 conference) with `Demo ·`
  captions; authors for the 8 conference images are recorded as not resolved
  locally. State this if retaining.
- Do not claim QnA is generative; it is a curated 20-pair Custom QnA project (14 platform + 6 contextual Photo help). Answers use a browser-supplied selected-photo snapshot for placeholders and actions; delete help never deletes automatically
  with confidence/default answer.
- Do not claim Blob+Cosmos are one transaction; say compensation + ETag + retry
  reduce the gap; a crash window/no reconciliation job remains.
- Do not claim identity/roles or a truly read-only client link; Access states
  the no-login limitation; trigger URLs are capabilities.
- Do not claim auto-deploy OIDC (blocked by tenant); it is a scoped `$web` SAS.
- Do not claim full JPEG magic-byte validation/malware scanning; structural
  validation only; MIME/size browser-side.
- Do not claim "all 51 captured by me", no fabricated client names; event is
  `FrameHarbour Demo Event`, demo venue Belfast, date 2026-11-20.
- Do not claim alerting is 5xx-only; handled 4xx runs count; threshold is a
  spike indicator and no test email was sent.
- Do not show the alert receiver email if you prefer privacy; blur the action
  group email column or just say "owner email receiver".

## 7. After recording

- [ ] Duration ≤ 5:00 (target 4:40–4:55); face visible at start and end.
- [ ] No secrets/SAS/trigger signature/keys on screen; no unrelated tabs.
- [ ] All five operations and all four advanced features shown; 51-doc baseline
      restored after deleting the upload test asset; no test image left in gallery.
- [ ] CW1 differences, limitations, focused reflection and AI acknowledgment said.
- [ ] Export MP4; watch once for audio/video and timing; upload to Blackboard
      before **Wed 6 Jan 2027, 12:00 noon**; repeat AI declaration if Blackboard
      asks.
