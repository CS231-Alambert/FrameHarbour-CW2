# CW2 video plan (hard maximum 5:00)

Target **4:30–4:55**. The detailed briefing is stricter than the earlier
briefing's ±10% remark: under 5 minutes is fine, over 5 minutes loses 10–20%.
Record one continuous screen + camera take; live deployment is ready.

| Time | Shot | Evidence to show |
|---|---|---|
| 0:00–0:20 | Camera on, title | Name/ID; FrameHarbour; "deployed solution demonstration, not a CW1 slide replay" |
| 0:20–0:50 | What was built / Azure resources | Resource group: Storage (`$web` + private `media`), Cosmos `frameharbour/assets` `/eventID`, five native Logic Apps, two API connections, Function App, Translator, App Insights |
| 0:50–1:25 | Code + native architecture | `js/app.js` five REST calls / `X-Event-ID` / `makeThumbnail`; native workflow JSON: IUPS Create original blob → Create preview blob → Create document (V3); RAI Get all documents (V3); RIPS Get; UIPS Get → Replace; DIPS Get → Delete original blob → Delete preview blob → Delete document (V2) |
| 1:25–2:55 | Live CRUD on JPEGs | Upload modal → auto-inspect + new asset opens in full-size detail lightbox; RAI refresh, 12 of 51 → Load more 24 → 36 → 48 → 51; RIPS lightbox large preview + `#asset=` deep link; UIPS edit caption/status → 200; DIPS delete → 204; show original, preview and document gone; keep five URIs visible (`URI-TABLE.md`) |
| 2:55–3:50 | Advanced features (20%) | Auto/manual Inspect: Function JPEG parser fills width/height/size through UIPS; Translate: Azure AI Translator, Welsh caption, save through UIPS; Azure AI Language insights: sentiment + key phrases, click chip filters gallery; Custom QnA Gallery help: FAQ answer + confidence, default no-match; explain value |
| 3:50–4:15 | CI/CD + auto-deploy | GitHub repo, latest successful Actions run `49305675472`, steps, real secret config, tests/build, `frameharbour-web` artifact; native Logic Apps run history + `Connected` API connections |
| 4:15–4:40 | CW1 differences / limitations / reflection | Regions (policy); native connectors; browser-generated preview (CW1 said photographer export, no server transcoding); static 30-day read SAS not identity; Blob-first orphan window; focused reflection on resource boundaries |
| 4:40–4:55 | Close, face on | Four advanced features + five CRUD operations verified; AI acknowledgment; thank you |

## Recording rules

- One continuous take; no CW1 slide replay; face visible at start and close.
- Keep the five endpoint URIs readable; show one asset in both Blob and Cosmos.
- Do not show SAS query strings, trigger signatures, account/Cosmos/Translator
  keys, connection strings, or `.local`/`dev/tmp` files on camera.
- Current gallery: 51 licensed Unsplash demo JPEGs (`Demo · ...`); 102 Blob objects; 51 Cosmos docs; not client work; replace with own if available; state licensed demo if retained.
- Show actual resources and actual run history; do not claim undeployed work.
- Hard stop before **5:00**; trim before uploading.

## Pre-record checklist

- [ ] Real event name/date/venue set in `js/config.js`; static site redeployed
- [x] 51 licensed demo JPEGs uploaded (4×1400px + 47×2400px originals, 720px previews); gallery/Blob/Cosmos populated; 12/page Load more → 51 verified; bulk upload + drag-drop + auto-inspect tested — replace with own if available
- [x] Native five-endpoint CRUD + thumbnail preview + 12→51 pagination + bulk/drop tested; [ ] full rehearsal done twice before recording
- [x] All 12 inspected + saved via UIPS; Translate tested and saved
- [ ] API connections `Connected`; native workflow run history to show
- [x] GitHub Actions connected and successful (latest run `49305675472`)
- [ ] `URI-TABLE.md` open/visible; resources names match live RG
- [ ] QnA example + no-match tested on live site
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
