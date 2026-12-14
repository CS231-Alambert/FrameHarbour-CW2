# CW1 → CW2 traceability

Authority: CW2 brief/FTUG → CW1 FrameHarbour deck → Lab 9 assets → older
self-designed prototype.

| CW2 requirement | CW1 reference | Implementation | Status |
|---|---|---|---|
| Implement solution based on CW1 | deck, slides 4–10 | `index.html`, `js/app.js`, `infra/` | deployed |
| Scalable Blob storage | slide 5/7/10; `media` container | deployed `frameharbour20261111` | deployed; private `media` + read SAS |
| Metadata database | slide 7; Cosmos `assets`, `/eventID` | deployed `frameharbour-cosmos-jp-20261111` | deployed and tested |
| Full CRUD via Logic Apps | slide 8/9; IUPS/RAI/RIPS/UIPS/DIPS | five deployed Logic Apps; `tests/cloud-logic.test.mjs` | deployed and tested |
| Create / retrieve-all | slide 8 | `uploadAsset()`, `loadAssets()` | real cloud tested |
| Retrieve-individual | slide 8 | `selectAsset()` / RIPS | real cloud tested |
| Update | slide 8 | `saveAsset()` / UIPS | real cloud tested |
| Delete | slide 8 | `removeAsset()` / DIPS | real cloud tested |
| CI/CD | CW2 brief | `azure-pipelines.yml` | file ready; GitHub/Azure DevOps not connected |
| Advanced features ≥2 | CW2 brief | `functions/inspect/`, `functions/translate/` | deployed and tested |
| Real JPEG media | CW1 design | JPEG validation, read-only `mediaSas` | real Blob upload tested |
| Deployment evidence | CW2 video | `VIDEO-PLAN.md` | deployment evidence exists; video not recorded |
| Design differences explained | CW2 brief | `README.md`, `ARCHITECTURE.md` | prepared |

## Cross-cutting rules

- `X-Event-ID` carries the Cosmos partition key for RIPS/UIPS/DIPS.
- DIPS order is Blob first, document last.
- No identity service in Labs 1–6; SAS is the access boundary.
- The mock server is development-only and is never presented as Azure.
- The front end is built on the Lab 9 Bootstrap/jQuery sample, not submitted
  as the sample.

## Known gaps before submission

1. Azure subscription login and resource creation.
2. Five Logic Apps + CORS/OPTIONS and SAS verification.
3. Functions/Translator deployment.
4. GitHub + Azure DevOps pipeline run.
5. Real upload rehearsal and video.
