# CW2 video plan (hard maximum 5:00)

Target **4:30–4:55**. The detailed briefing is stricter than the earlier
briefing's ±10% remark: under 5 minutes is fine, over 5 minutes loses 10–20%.
Record one continuous screen + camera take; live deployment is ready.

| Time | Shot | Evidence to show |
|---|---|---|
| 0:00–0:20 | Camera on, title | Name/ID; FrameHarbour; "deployed solution demonstration, not a CW1 slide replay" |
| 0:20–0:50 | What was built / Azure resources | Resource group: Storage (`$web` + private `media`), Cosmos `frameharbour/assets` `/eventID`, five native Logic Apps, two API connections, Function App (inspect/translate/insights/qna), Translator, Language + Search, App Insights, Monitor alerts/action group (optional) |
| 0:50–1:25 | Code + native architecture | `js/app.js` five REST calls / `X-Event-ID` / `makeThumbnail`; native workflow JSON: IUPS Create original blob → Create preview blob → Create document (V3); RAI Get all documents (V3); RIPS Get; UIPS Get → Replace; DIPS Get → Delete original blob → Delete preview blob → Delete document (V2) |
| 1:25–2:55 | Live CRUD on JPEGs | Upload modal → auto-inspect + new asset opens in full-size detail lightbox; RAI refresh, 12 of 51 → Load more 24 → 36 → 48 → 51; RIPS lightbox large preview + `#asset=` deep link; UIPS edit caption/status → 200; DIPS delete → 204; show original, preview and document gone; keep five URIs visible (`URI-TABLE.md`) |
| 2:55–3:50 | Advanced features (20%) | Auto/manual Inspect: Function JPEG parser fills width/height/size through UIPS; Translate: Azure AI Translator, Welsh caption, save through UIPS; Azure AI Language insights: sentiment + key phrases, click chip filters gallery; Custom QnA Gallery help: FAQ answer + confidence, default no-match; explain value |
| 3:50–4:15 | CI/CD + auto-deploy + health | GitHub repo, latest green Actions run (build + deploy + static smoke + read-only cloud health; e.g. `51803298605`), steps, artifact; scoped `$web` SAS fallback (OIDC blocked); optional Monitor alerts; native run history + `Connected` API connections |
| 4:15–4:40 | CW1 differences / limitations / reflection | Regions (policy); native connectors; browser-generated preview (CW1 said photographer export, no server transcoding); static read SAS (to 21 Jan 2027) not identity; Wave 1 compensation/allowlist/ETag; residual crash window; focused reflection on resource boundaries |
| 4:40–4:55 | Close, face on | Four advanced features + five CRUD operations verified; AI acknowledgment; thank you |

## Recording rules

- One continuous take; no CW1 slide replay; face visible at start and close.
- Keep the five endpoint URIs readable; show one asset in both Blob and Cosmos.
- Do not show SAS query strings, trigger signatures, account/Cosmos/Translator
  keys, connection strings, or `.local`/`dev/tmp` files on camera.
- Current gallery: **59 licensed Unsplash demo JPEGs across 2 events** (51 wedding + 8 conference; `Demo · ...`); 118 Blob objects; 59 Cosmos docs / 2 partitions; statuses 55 published / 3 draft / 1 archived; not client work; replace with own if available; state licensed demo if retained.
- Show actual resources and actual run history; do not claim undeployed work.
- Hard stop before **5:00**; trim before uploading.

## Pre-record checklist

- [ ] Event names/dates/venues confirmed (FrameHarbour Demo Event 2026-11-20 Belfast; FrameHarbour Demo Conference 2026-10-15 Belfast); static site current via auto-deploy; `npm run test:health` green (both events) before recording
- [x] **59 licensed demo JPEGs uploaded** (51 wedding: 4×1400px + 47×2400px; 8 conference: 1600px wide; 720px previews); 118 Blobs / 59 docs in 2 partitions; 12/page Load more → 51 verified; statuses 48/2/1 + 7/1/0; multi-event switch tested; bulk upload + auto-inspect tested — replace with own if available
- [x] Native five-endpoint CRUD + thumbnail preview + 12→51 pagination + bulk/drop tested; [ ] full rehearsal done twice before recording
- [x] All 59 inspected + saved via UIPS (51/51 and 8/8 inspected in hero); Translate tested and saved; captions enriched/represented; seeded status distribution 55/3/1
- [ ] API connections `Connected`; native workflow run history to show
- [x] GitHub Actions connected and successful; auto-deploy + static smoke + per-event health + **12-check browser E2E** green; latest verified `51936874857` (use latest at recording)
- [ ] `URI-TABLE.md` open/visible; resources names match live RG
- [x] Contextual Photo help + QnA no-match tested; insights tested (`golden aisle lights`, `Demo`, `dusk`); real contact mailto verified; client view verified
- [ ] `VIDEO-RUNBOOK.md` followed; optional cuts decided
- [ ] Camera/microphone checked; timer visible; stop before 5:00
- [ ] AI acknowledgment and focused reflection rehearsed
- [ ] No secrets, SAS, trigger signatures, test fixture, or undisclosed stock data on screen; demo photos labelled

## Optional Wave 1 proof points (only if time allows)

- In the UIPS step, mention Save sends `If-Match`; stale ETag → `412` reload.
- In DIPS, mention both blob deletes skip missing files, so retry converges.
- In reflection, mention IUPS compensation (deletes written blobs) and UIPS
  allowlist/ETag; still not one transaction.

## Azure Monitor (optional, only if time allows)

In the Azure Resources section, optionally show the action group
`frameharbour-alerts` and the five failure alerts (`RunsFailed > 4 / 15m`);
say they alert the owner on a failure spike, with the handled-4xx caveat.
See `MONITORING.md`. Do not let it push the video over 5:00.
