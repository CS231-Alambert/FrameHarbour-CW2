# CW2 gap register

Authority: the two guidance subtitle files in `guidance/` are the most important
statement of what the lecturer expects. CW2 brief/FTUG and CW1 outline support
them. This file lists what is still missing or deliberately different.

## A. Must fix before submission

| # | Gap | Severity | Current state | Action |
|---|---|---|---|---|
| A1 | **No 5-minute video** | Critical | Only `VIDEO-SCRIPT.md` / `VIDEO-PLAN.md`; no recording | Record ≤5 min, camera on, walk through live site + Azure portal + CI/CD |
| A2 | **GitHub Actions run** | ✅ Resolved | Run `49291840896` succeeded using the real `FRAMEHARBOUR_CONFIG` secret; artifact `frameharbour-web` uploaded. Run URL: https://github.com/CS231-Alambert/FrameHarbour-CW2/actions/runs/49291840896 | Show this run in the video |
| A3 | **Test image / real photos** | High | Live gallery is currently empty; verification image was deleted | Upload real event photos before recording |
| A4 | **Source of work must be the live deployment** | High | Live deployment exists at `https://frameharbour20261120.z7.web.core.windows.net/`; earlier links/old resource names are dead | Use current names/URLs only in the video |

## B. Reference files missing locally

| # | Missing | Impact |
|---|---|---|
| B1 | **Lab 10** (CI/CD) | **Resolved 2026-11-20**: `Practical-lab/lab10_dump.txt`, original PDF and `PPT/week10_dump.txt` are now present. Lab 10 uses Azure DevOps; detailed guidance accepts Git/GitHub Actions, so the GitHub workflow is the primary implementation and `azure-pipelines.yml` is the optional Azure DevOps variant. |
| B2 | **Lab 11** (QnA) / **Lab 12** (Translator) | **Resolved 2026-11-20**: `lab11_dump.txt`, `lab12_dump.txt` and originals are present. We implemented Functions (JPEG inspector) + Translator; QnA is not used, which is allowed because the brief asks for at least two advanced features and these two are working. |
| B3 | A standalone **CW2 rubric** file | Still no separate rubric file; rubric content is in the detailed guidance lines 124–173 and the handbook CW2 section. This is acceptable as long as the video covers the criteria. |
| B4 | Week 10–12 PPT files | **Resolved 2026-11-20**: `PPT/week10_dump.txt`, `week11_dump.txt`, `week12_dump.txt` and originals are present. |

Lab 10–12 and Week 10–12 are now present. Read them before recording; if the
exact lab steps differ from the implementation, say so in the video.

## C. Deliberate implementation differences

| # | Difference | Why | Risk |
|---|---|---|---|
| C1 | **Logic Apps call a Function data adapter** instead of using native Blob/Cosmos connector actions | Logic App definitions cannot compute Cosmos master-key HMAC; this keeps the Cosmos key out of the workflow and avoided connector dependency install problems | The handbook explicitly describes the Lab 6/8 Cosmos connector pattern; this is the biggest possible rubric risk. The video **must** state the difference and rationale |
| C2 | CI/CD is **GitHub Actions**, not Azure DevOps | Detailed guidance explicitly says Git/GitHub Actions; Azure YAML is kept as an optional alternative | Low if GitHub Actions is actually run |
| C3 | Private media uses a static **read-only SAS** in the config, not a fresh per-asset SAS from RAI | Simpler within Labs 1–6 scope; CW1 already lists SAS/identity as a limitation | Low–medium; explain time-limited capability, no identity service |
| C4 | No thumbnail generation / server-side image processing | CW1 lists manual preview export as a limitation; inspector only reads metadata | Low if stated |
| C5 | No identity service / access control | Outside Labs 1–6 scope; CW1 limitation | Must not claim authenticated private access |
| C6 | Test event name `FrameHarbour Demo Event` / `evt-cw2-demo` | Temporary verification data; user should replace with real event values | High if left in the recorded video with test data |

## D. What is complete

- Lab 9-based front end adapted to FrameHarbour.
- Five Logic Apps endpoints (IUPS/RAI/RIPS/UIPS/DIPS), real deployed.
- Blob + Cosmos DB real resources; DIPS Blob-first order.
- `X-Event-ID` handling.
- Full browser CRUD tested on the live site.
- Two advanced features deployed/tested: JPEG inspector and Translator.
- CORS, read SAS, image rendering tested.
- URI table (`URI-TABLE.md`).
- Environment files + validation + deployment scripts.
- Local regression and cloud tests.

## E. Recommended order

1. Download Lab 10/11/12 if available.
2. Create GitHub repo and run GitHub Actions.
3. Replace demo event with real photos/event values.
4. Record ≤5 min video using `VIDEO-SCRIPT.md`.
5. State C1/C3/C5 explicitly in the video.
