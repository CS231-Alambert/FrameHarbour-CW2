# CW2 gap register (updated 2026-12-22)

Authority order and evidence: `HIGHEST-MARKS-ASSESSMENT.md`. The CW2 rubric is
in `CourseHandbook-Requirement/Coursework 2.docx` (table 1) and
`CourseHandbook-Requirement/handbook_dump.txt:1091-1200` — **not missing**.
The two `guidance/` subtitle files plus the CW2 brief/Handbook and CW1 deck
remain the requirement sources.

## A. Must complete before submission

| # | Gap | Severity | Current state | Action |
|---|---|---|---|---|
| A1 | **No recorded video** | Critical — video is the only submission | Script/plan ready; no recording | Record 4:30–4:55, camera on, show CRUD + resources + URIs + advanced + CI + limitations/reflection/AI |
| A2 | **GitHub Actions run** | ✅ Resolved | Runs `49304677815`, `49304806247`, `49305675472` succeeded with real `FRAMEHARBOUR_CONFIG`; artifact `frameharbour-web`. Repo: https://github.com/CS231-Alambert/FrameHarbour-CW2 | Show latest success + artifact in video |
| A3 | **Real photos + real event data** | Critical for "real deployment" and video | Live gallery empty; event still `FrameHarbour Demo Event`/`evt-cw2-demo`; verification assets deleted | Upload 2–4 real/own/licensed JPEGs; set event name/date/venue; redeploy static site; record actual metrics |
| A4 | **Record from current live deployment** | High | Site/metadata checked 2026-12-22: live site 200, 5 native workflows, 2 connected API connections, Functions only inspect/translate | Use current resource names/URLs only; never show old `frameharbour-rg` resources |
| A5 | **AI acknowledgment** | High (declaration + academic integrity) | Generic wording in `HIGHEST-MARKS-ASSESSMENT.md §7`; closing section added to `VIDEO-SCRIPT.md` | Edit to true use, say it in video, repeat in Blackboard declaration/comment |
| A6 | **CW1 feedback: focused reflection** | Medium (video quality; CW1 feedback) | Video script now has a focused reflection on resource boundaries, orphan window, SAS vs identity | Rehearse naturally; don't overrun |

## B. Reference materials

| # | Item | Status |
|---|---|---|
| B1 | Lab 10 (CI/CD) | ✅ `lab10_dump.txt` present; Lab 10 uses Azure DevOps; detailed guidance accepts Git/GitHub Actions → GitHub Actions primary, `azure-pipelines.yml` optional |
| B2 | Lab 11 (QnA) / Lab 12 (Translator) | ✅ Lab 11/12 present; QnA **not implemented**; Functions (inspect) + Translator are two working advanced features; rubric 70–79 says "multiple", so two satisfies; a third is optional/not required |
| B3 | Standalone CW2 rubric | ✅ **Found**: `Coursework 2.docx` table 1 + Handbook `:1091-1200`; earlier claim "no rubric file" was wrong |
| B4 | Week 10–12 PPT | ✅ present |
| B5 | Lecturer CW1 explanation video | Present (8:53); CW1-only context; audio not transcribed (no model weights offline); CW2 sources above are primary |

## C. Deliberate differences / limitations (state honestly)

| # | Difference / limitation | Why / status | Risk & how to handle |
|---|---|---|---|
| C1 | Native Blob/Cosmos connectors | ✅ Resolved 2026-12-14: IUPS Create blob (V2) → Create document (V3); RAI Get all documents (V3); RIPS Get; UIPS Get → Replace; DIPS Get → Delete blob → Delete document. Function CRUD adapter deleted | None from architecture; show native definitions/run history |
| C2 | CI/CD is GitHub Actions, not Azure DevOps | Detailed guidance explicitly allows Git/GitHub Actions; brief says Git/Azure DevOps; Lab 10 shows Azure DevOps. GitHub Actions has real successful runs | Explain in one sentence if needed; no points lost |
| C3 | Static read-only 30-day SAS, not per-asset/per-event signed URL | CW1 limit acknowledged; browser carries one read SAS; no identity service | State as capability access, not authentication; keys stay server-side |
| C4 | **Preview/thumbnail gap**: `thumbPath` currently points to the original Blob URL; no separate `thumbs/` object; no in-cloud transcoding | CW1 slide 11 explicitly says no server-side processing/transcoding, photographer exports previews; implementation did not upload separate previews | **Open**. Either implement browser-side preview upload or state as limitation; do not claim separate thumbnails |
| C5 | No identity service / roles | CW1 limitation, outside Labs 1–6; no auth in app/Functions | Must not claim authenticated private access; state in limitations |
| C6 | Demo event/test data | Current event is `evt-cw2-demo`; gallery empty | Replace with real event and real photos before recording |
| C7 | No in-app video upload | CW1 deck media = high-resolution JPEG; CW2 brief = images/files; "video" in sources = recorded submission (detailed guidance `:67-71`) | **Not a gap.** Do not add video upload unless teacher gives an explicit new written requirement; see `HIGHEST-MARKS-ASSESSMENT.md §2` |
| C8 | `filePath`/`thumbPath` shapes differ from CW1 schema: `/media/...` and full URL, not `media/...` path | Native Blob `Path`/full URL representation; semantics preserved | Document/explain briefly as implementation detail; optional normalisation later |
| C9 | 72-hour delivery / 30-day link are not enforced by app logic | 30-day read SAS exists in config; 72h is CW1 business constraint | State as operating/commercial constraint, not enforced access control |

## D. Complete / verified

- Front end adapted from Lab 9 Bootstrap/jQuery; gallery, upload, tabs/search/sort/select/grid/list/detail/edit/delete/cover/load-more.
- Five native Logic Apps with real Blob/Cosmos connectors; API connections Connected.
- Blob + Cosmos real resources; DIPS Blob-first order; `X-Event-ID`; CORS/OPTIONS.
- Full browser CRUD + inspect + translate tested on native architecture.
- Two advanced features: JPEG inspector Function and Azure AI Translator Function.
- CI/CD: GitHub Actions connected; real secret; tests/build/artifact; successful runs.
- App Insights resource exists (`frameharbour-inspect-20261120`) + Logic Apps run history.
- `URI-TABLE.md`, `NATIVE-CONNECTORS.md`, `REQUIREMENTS-MATRIX.md`, `HIGHEST-MARKS-ASSESSMENT.md`, evidence.

## E. Recommended order now

1. Replace demo event with real photos/event values; upload 2–4 JPEGs.
2. Decide C4: implement actual thumbnail/preview path or state the limitation; do not leave ambiguous.
3. Rehearse and record ≤5:00 video using `VIDEO-PLAN.md`/`VIDEO-SCRIPT.md`; include AI acknowledgment + focused reflection.
4. Submit early (deadline 6 Jan 2027, 12:00 noon; ~15 days from 22 Dec).
5. Optional only after the above: auto-run inspect after upload, QnA third feature, auto-deploy bonus, auth/event model.
