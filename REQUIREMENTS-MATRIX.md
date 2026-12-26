# Requirements → implementation matrix (native version)

> **Current-state corrections (2026-12-26):** since this matrix was first written,
> E2E is **24 checks** (axe admin/detail/client/Review dialog; Ask no-match,
> Review dialog, download cards, forged QnA context, custom English file picker);
> QnA context is **server-verified via RIPS** (canonical metadata; forged browser
> context ignored); Translator languages are **Welsh/Irish/French/Spanish** and
> keys are **Key Vault references via MI** (4 refs incl. `RIPS_GET_URL`); Review is
> a single-entry **Review delete dialog** (Cancel / Delete permanently); latest
> green CI at audit is **`51971034303` (`82f34e1`)**. Latest verified counts:
> 59 docs / 118 blobs / 51+8 assets; 24-check E2E; 23-check walkthrough. Video is
> **not recorded** — see `CW2-SUBMISSION.md`, `SYSTEM-REVIEW.md`,
> `WALKTHROUGH-REPORT.md`, `VISUAL-REVIEW.md`. Some rows below retain original
> Wave-1 wording (e.g. 12 checks / old run IDs); this note supersedes them.

> **Authority note (updated 2026-12-22):** the formal rubric descriptors are in
> `CourseHandbook-Requirement/Coursework 2.docx` (table 1) and
> `handbook_dump.txt:1091-1200`; the latest lecturer explanation is
> `guidance/cw2-detailed-guidance.txt`. See `HIGHEST-MARKS-ASSESSMENT.md` for the
> authority order, 80+ evidence mapping, image-vs-video scope, CW1 mirror gaps and
> the 15-day plan. This file remains the source → implementation/verification
> matrix for day-to-day checking.

The latest detailed guidance subtitles are the primary requirement statement.
The CW2 brief/FTUG/Handbook and CW1 outline support them; Labs provide the
operation patterns. Line numbers refer to the local dumps/copies.

| Requirement | Source (local) | Implementation | Verification / operation instruction |
|---|---|---|---|
| Implement/deploy CW1 design in Azure; differences with rationale | Handbook `CourseHandbook-Requirement/handbook_dump.txt:987-990`; detailed guidance `guidance/cw2-detailed-guidance.txt:4-11`; CW1 deck `cw1-build/COM682_CW1_FrameHarbour_DaLiu_B01089121.pptx` | Live `frameharbour-cw2-rg`; five native Logic Apps; Blob/Cosmos API connections; advanced Functions | `CW2-STATUS.md`; native browser/CRUD tests in `EVIDENCE.md`; `NATIVE-CONNECTORS.md` |
| Blob storage for binary images + previews | Handbook `:999-1001`; Lab 4-a `Practical-lab/lab04a_dump.txt`; Lab 6 `Practical-lab/lab06_dump.txt:175-205`; CW1 `thumbPath`/slide 11 | Storage `frameharbour20261120`, private `media`; IUPS writes original + browser-generated 720px preview via two `Create blob (V2)` actions; DIPS deletes original + preview + document; read-only SAS in browser | Native workflows `frameharbour-native-iups/dips.json`; Blob listing empty after test delete; `EVIDENCE.md` |
| Cosmos DB metadata, `/eventID` partition | Handbook `:1002-1006`; Lab 6 `:207-262`; Lab 3/6 dumps; CW1 data schema | Cosmos `frameharbour-cosmos-jp-20261120`, DB `frameharbour`, collection `assets`, `/eventID`; native `Create or update document (V3)` and document actions | `NATIVE-CONNECTORS.md` action table; native CRUD test `EVIDENCE.md` |
| IUPS create (multipart + metadata) | Lab 6 `:162-262`; handbook `:1007-1022`; CW1 endpoint table | `frameharbour-native-iups` POST `/assets`: Compose guid → `Create blob (V2)` → `Create or update document (V3)` → 201 | Trigger via `tests/cloud-logic.test.mjs` / browser upload; `infra/workflows-native/frameharbour-native-iups.json` |
| RAI retrieve all | Lab 6 `:297-317`; handbook Cosmos extension | `frameharbour-native-rai` GET `/assets?eventID=`: `Get all documents (V3)` with eventID partition key header; response `.Documents`; optional `limit`/`continuation` | `tests/cloud-logic.test.mjs`; browser refresh; per-event cloud health (51 + 8); native workflow JSON |
| RIPS retrieve individual | Handbook `:1007-1022`; Lab 8 `Practical-lab/lab08_dump.txt:338-356`; CW1 endpoint table | `frameharbour-native-rips` GET `/assets/{id}` + `X-Event-ID`: `Get a document (V2)` | Native CRUD test; browser detail panel |
| UIPS update | Handbook; Lab 8 `:357-379`; CW1 endpoint table | `frameharbour-native-uips` PUT `/assets/{id}` + `X-Event-ID`: `Get a document (V2)` → `Replace a document (V2)` with `union(existing, trigger body)` | Native CRUD test; browser Save caption; native workflow JSON |
| DIPS delete, Blob first | Handbook; Lab 8 `:288-301`; CW1 DIPS order | `frameharbour-native-dips` DELETE `/assets/{id}` + `X-Event-ID`: Get document → `Delete blob (V2)` → `Delete a document (V2)` → 204 | Native CRUD test; browser Delete; `NATIVE-CONNECTORS.md` |
| JPEG-only originals | CW1 design requirements | Front end validates `.jpg/.jpeg` + MIME; HTML file input accept; native connector receives `Content-Type: image/jpeg` | UI upload rejects non-JPEG; `js/app.js` `uploadAsset` |
| Advanced feature 1: Azure Function | Handbook `:1031-1041`; detailed guidance `:55-64`; Lab 7 | `functions/inspect/index.js`: HTTP trigger, reads JPEG SOF marker for width/height; browser `inspectAsset` calls it then UIPS | Native browser test `Inspected and saved metadata`; unit test `tests/functions.test.mjs` |
| Advanced feature 2: Azure AI Translator | Handbook `:1031-1041`; Lab 12 `Practical-lab/lab12_dump.txt:24-107`; detailed guidance | `functions/translate/index.js`: server-side Translator REST call; `TRANSLATOR_KEY` Key Vault reference via MI; languages **Welsh/Irish/French/Spanish**; browser caption translate + Save | Live 200 for cy/ga/fr/es; E2E Irish; `tests/translator.test.mjs`; `ADVANCED-FEATURES.md` |
| Advanced feature 3: Azure AI Language caption insights | Brief “options … not limited to”; Azure AI Language REST API | Resource `frameharbour-language-20261222` (TextAnalytics F0); `functions/insights/index.js` calls KeyPhraseExtraction + SentimentAnalysis server-side; UI `Analyze caption` shows sentiment + clickable chips; chip sets search | Live API test; UI test `Analyzed` → chips `golden aisle lights`, `Demo`, `dusk` (enriched caption; earlier `aisle lights`/`Demo`); `tests/insights.test.mjs` guard + mocked parsing/CORS |
| Multi-event galleries + status distribution | CW1 `/eventID` partition design; handbook Cosmos partitioning | Two real partitions: `evt-cw2-demo` (51 wedding; 48 published/2 draft/1 archived) + `evt-cw2-conference` (8 conference; 7 published/1 draft); hero event switcher routes RAI/IUPS/RIPS/UIPS/DIPS, `?event=`, per-event client links; 59 docs / 118 blobs | Browser + E2E: switch 51↔8, tabs 48/2/1 and 7/1/0, search rings 3; cloud health both events; `EVIDENCE.md` |
| Access contact (real mailto) | CW1 out-of-band access request; no fake endpoint | `contactEmail=2455943464@qq.com` in gitignored live config; `Email the photographer` + footer Contact real mailto; admin + client visible | E2E asserts mailto href; `INTERACTION-SPEC.md` F; honest limitation: no approval workflow |
| Advanced feature 4: Custom QnA (Lab 11) | Lab 11 `Practical-lab/lab11_dump.txt`; handbook `:1031-1041` | Search `frameharbour-search-20261222` + Language QnA project `frameharbour` deployment `production`; 20 FAQ pairs (14 platform + 6 contextual Photo help) from `faq/frameharbour-faq.json`; Function `/api/qna`; selected asset **re-verified via RIPS** (`verified:true`, canonical metadata; forged context ignored); related questions; no-match suggestions + contact; Gallery help + **contextual Photo help** with metadata-filled answers + task actions; **Review delete dialog** | Live `asset verified via RIPS`; canonical 2400×3600 / 2.4 MB; E2E forged-context + no-match + Review dialog; `tests/qna.test.mjs`; `QNA-SETUP.md` |
| Automated browser E2E in CI | Quality / teachable evidence (not a separate rubric row) | Zero-dependency `scripts/e2e-live.mjs` (Chrome/Edge CDP); 24 checks; deploy-job step after health; temp `E2E-` upload/edit/delete cleanup; failure screenshot artifact | CI `51971034303` E2E step success; local E2E PASS; `scripts/e2e-live.mjs`; `EVIDENCE.md` |
| CI/CD: Git/GitHub Actions | Detailed guidance `:49-52`; handbook `:1023-1029`; Lab 10 `Practical-lab/lab10_dump.txt:21-160` | `.github/workflows/build.yml`; real `FRAMEHARBOUR_CONFIG` + scoped `AZURE_WEB_DEPLOY_SAS` secrets; tests + build + artifact + auto-deploy `$web` + smoke + **per-event health + 24-check Chrome-CDP browser E2E**; connected repo `CS231-Alambert/FrameHarbour-CW2` | Latest green **`51971034303`** (`82f34e1`); E2E PASS 24 checks incl. temp CRUD cleanup; `AUTO-DEPLOY.md`; `EVIDENCE.md`; `CI-CD-SETUP.md` |
| REST URI table | Detailed guidance `:91-98`; Week 8 lab `lab08_dump.txt:215` | `URI-TABLE.md` lists operation, method, path, headers, request, response; native workflow names/API connections listed | Show in video |
| Video content / only submission / time | Detailed guidance `:67-71`, `:73-98`, `:103-143` | `VIDEO-SCRIPT.md`, `VIDEO-PLAN.md`, `CODE-WALKTHROUGH.md` | Record ≤5 min, face visible, real photos, backend resources/URIs/advanced/CI |
| Security/data ownership | CW1 limitations; detailed guidance architecture rationale | API connection keys only in Azure connections; read SAS in browser; no identity/roles in Labs 1–6 | State limitation in video; never show keys/SAS |
| Media scope (image vs video) | CW1 deck media = high-res JPEG; brief “images/files”; detailed guidance `:67-71` video = submission | App stores JPEG in Blob; video recording is Blackboard-only, not an Azure asset | Do not add app video upload without written requirement; see `HIGHEST-MARKS-ASSESSMENT.md §2` |
| Real data + AI declaration | CW2 brief; CW2 docx declaration; Handbook `:365-385` | Real gallery JPEGs needed; generic AI acknowledgment drafted | Upload real JPEGs; edit/say acknowledgment; see `GAP-REGISTER.md` A5 |

## Exact native operation setup (summary)

1. **API connections** — `frameharbour-blob-conn` (`managedApis/azureblob`, `accountName` + `accessKey`), `frameharbour-cosmos-conn` (`managedApis/documentdb`, `databaseAccount` + `accessKey`). Both show `Connected`.
2. **Workflow definitions** — `python infra/build_native_workflows.py` generates `infra/workflows-native/*.json`; each JSON contains both `definition` and `parameters.$connections`.
3. **Create/update** — `az logic workflow create --resource-group frameharbour-cw2-rg --name <name> --location eastasia --definition "@<file>"`.
4. **Front end** — `js/config.js` (gitignored) contains the five native trigger URLs + read SAS; deploy with `powershell -File infra/03-static-site.ps1`.
5. **Evidence** — native endpoint test and native browser run are in `EVIDENCE.md`; definitions are tracked.

## Remaining honest limitations

- No identity service/user roles; public trigger URLs + static read SAS are capability-style access.
- `inspect`/`translate`/`insights`/`qna` Functions remain HTTP endpoints; they are the four advanced features, not CRUD.
- Preview/thumbnail path now implemented (browser-generated 720 px JPEG, no server-side transcoding); CW1 said photographer-exported previews — small implementation difference.
- Licensed demo photos (Unsplash) populated live gallery; own photos preferred for best authenticity; labelled `Demo · ...`.
- Video is not yet recorded; real photos are not yet uploaded.
