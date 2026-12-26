# CW2 briefing notes (from the supplied video/subtitles)

Source: `天禧同传字幕_2026-11-20_19-23-14.txt` + `Cloud_Native_Development_2026-11-20 192228.mp4`.
Copies: `../guidance/cw2-briefing-subtitles.txt` and
`../guidance/cw2-detailed-guidance.txt`.
This is the lecturer's CW2 briefing, not a recording of the student's project.
The workspace map is in `../WORKSPACE-USAGE.md`.

## What the lecturer said

- CW2 is **50%** of the module; CW1 is the other 50%.
- Deadline: **6 January 2027, 12:00 noon**; feedback 3 February.
- Submit **only a 5-minute video** — no source code is required.
- Video must show:
  - the working project;
  - what code does (briefly);
  - which Azure resources are used;
  - ideally your face on camera.
- Duration: briefing said 5 minutes **±10%** (roughly 4:30–5:30), and detailed guidance said over 5 minutes incurs 10–20% reduction and 3 minutes is fine. **Follow the stricter ≤5:00; target 4:45–4:50.** Do not rely on +10%.
- Implement the CW1 proposal in Azure. If something cannot be implemented, changes are allowed **with a rationale**.
- Relevant labs:
  - Labs 4/5 — Blob Storage;
  - Labs 6/8 — REST APIs / Logic Apps;
  - end of module — CI/CD pipeline;
  - Labs 11/12 — advanced features.
- Rubric quoted in the briefing:
  - implementation **35%**;
  - use of Azure resources **35%**;
  - advanced feature **20%**;
  - video quality/presentation **10%**.
- Avoid plagiarism; Panopto or any recorder is acceptable.

## How FrameHarbour maps to it

| Briefing point | Current state |
|---|---|
| Implement CW1 in Azure | Live deployment rebuilt 2026-11-20; revalidated 2026-12-14 |
| Blob Storage | Storage `$web` + private `media`; tested |
| REST APIs / Logic Apps | Five Logic Apps; tested IUPS/RAI/RIPS/UIPS/DIPS |
| CI/CD | GitHub Actions build → deploy → health → E2E 24 → reconcile; latest verified run at audit `51975532507` (`5de5ffa`); recheck actual latest on recording day |
| Advanced features (20%) | Four live: Inspector, Translator, Language insights, Custom QnA (20 pairs) — see `CW2-SUBMISSION.md` / `ADVANCED-FEATURES.md` |
| 5-minute video | Not recorded; script in `VIDEO-SCRIPT.md`; runbook `VIDEO-RUNBOOK.md`; source basis `VIDEO-QUALITY-BASIS.md` |
| Face visible | User must record |
| Changes from CW1 with rationale | Native Blob/Cosmos connector workflows; region policy; read SAS; documented |

## Gaps to close before recording

1. Record the video with real photos; do not show mock or test data.
2. Explain the implementation honestly: five native Logic Apps connector
   workflows own CRUD; Functions are the advanced features (inspector, translator, Language insights, QnA).

## Important correction

The briefing says the **video is the only submission**. Do not submit the local
source tree as the CW2 deliverable unless the module later asks for it; the code
is evidence for the video, not a substitute for it.


## Detailed follow-up guidance (2026-11-20)

The lecturer's second explanation adds/changes:

- You may submit whatever you implemented, **even if the architecture differs**
  from CW1, provided you give a rationale.
- It must be implemented and deployed on **Microsoft Azure**.
- Required parts:
  - scalable Blob storage for multimedia;
  - metadata in a NoSQL database (Cosmos DB);
  - REST APIs for create/retrieve/update/delete;
  - CI/CD using **Git or GitHub Actions** (the detailed version does not require
    Azure DevOps specifically);
  - advanced features (multiple allowed; one still earns partial marks).
- Video:
  - only submission; no PPT file, documentation or code;
  - show the working solution, all resources, REST URI table, backend resources
    (Logic Apps, Functions, databases, CI/CD), and advanced features;
  - camera on is expected;
  - **5 minutes or less**; 3 minutes is fine; over 5 minutes incurs a 10–20%
    time penalty.
- Rubric: implementation 35%, Azure resources 35%, advanced features 20%, video
  quality/presentation 10%.

Consequences for FrameHarbour:

- The GitHub Actions workflow `.github/workflows/build.yml` is now the primary
  CI/CD implementation; `azure-pipelines.yml` is optional.
- `URI-TABLE.md` provides the Week-8-style create/retrieve/update/delete table.
- The video must show the live site, backend resources, URLs and advanced
  features — not just talk about them.
