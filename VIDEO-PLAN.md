# CW2 video plan (5:00 maximum)

Target **4:30–4:50**. The detailed briefing says 5 minutes or less; 3 minutes is
accepted, over 5 minutes incurs a 10–20% penalty. Live deployment was rebuilt on
2026-11-20; all five operations were tested. Upload real photos and record.

| Time | Shot | Evidence to show |
|---|---|---|
| 0:00–0:20 | Camera on, title | "FrameHarbour, CW2; private event gallery; I will demonstrate the deployed solution, not the CW1 slides." |
| 0:20–0:55 | Static site and URI table | Address bar `https://frameharbour20261120.z7.web.core.windows.net/`; show `URI-TABLE.md`; gallery loads from RAI |
| 0:55–1:45 | Create / IUPS | Upload a real JPEG; show network/browser request `POST /assets`; 201; then Cosmos document and Blob object in portal |
| 1:45–2:15 | Retrieve-all / RAI | Show `GET /assets?eventID=...`; returned array; card count matches |
| 2:15–2:40 | Retrieve-individual / RIPS | Open a card; show `GET /assets/{id}` + `X-Event-ID`; returned document |
| 2:40–3:10 | Update / UIPS | Change caption; show `PUT /assets/{id}` + `X-Event-ID`; 200; Cosmos field changes |
| 3:10–3:35 | Delete / DIPS | Show `DELETE /assets/{id}`; 204; Blob object gone and Cosmos document gone |
| 3:35–3:55 | Backend tour | Five Logic Apps, Cosmos `frameharbour/assets`, Blob `media`, Function App, CORS evidence; explain Logic Apps → Function adapter |
| 3:55–4:20 | CI/CD | `.github/workflows/build.yml` and, if run, the GitHub Actions successful run/artifact; otherwise state clearly that it is defined but not connected |
| 4:20–4:45 | Advanced features | Functions JPEG inspector (width/height) and Translator (Welsh caption), both deployed |
| 4:45–4:55 | Differences/close | Differences from CW1: Logic Apps delegate storage to a Function adapter; Functions + Translator; read SAS; core five endpoints unchanged; camera on |

## Recording rules

- One continuous screen recording; no CW1 slide replay.
- Keep the five endpoint URIs readable; zoom the browser/portal if needed.
- Show both stores for the same asset: Blob object + Cosmos document.
- Do not show any SAS query string, account key, Translator key or connection
  string on camera.
- Use real JPEGs (your own or licensed); no seed/demo gallery.
- State explicitly if a feature is incomplete; do not claim undeployed work.
- Check total length; trim before uploading.

## Pre-record checklist

- [ ] Five Logic Apps tested in Postman
- [ ] Front end `config.js` has five real trigger URLs + `mediaBase` + SAS
- [ ] Storage CORS and Logic Apps CORS/OPTIONS tested in the browser
- [ ] `media` container private, per-event SAS working
- [x] Functions deployed and `inspectUrl`/`translateUrl` set
- [ ] GitHub Actions workflow connected and has a successful run (currently not connected)
- [ ] Real upload/create/update/delete rehearsal done twice (test pass already recorded)
- [ ] `URI-TABLE.md` visible in the video
- [ ] Camera and microphone checked
- [ ] Timer visible; stop before 5:00
