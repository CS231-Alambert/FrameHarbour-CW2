# Video quality basis — source-by-source extraction

Date: **2026-12-27**. Scope: read/extract every workspace source relevant to the
CW2 video, in authority order. Purpose: give an evidence-backed answer to
**“what can improve the video quality mark?”** — not to invent advice.

Read coverage: `Coursework 2.docx`; current FTUG module guide dump
(`cw1-build/refs/authoritative/ftug_dump.txt`); Handbook dump; rubric tables;
both lecturer transcripts (`guidance/*.txt`); all 16 `PPT/*_dump.txt`; all
`Practical-lab/*_dump.txt`; CW1 authoritative/design docs and CW1 feedback;
low-authority notes (explicitly labelled); project `VIDEO-*`, `EXPERT-TEACHABLE`,
`FINAL-AUDIT`, `CODE-AUDIT`, `CW2-SUBMISSION`, `BRIEFING-NOTES`, `LAB-DECODER`.
The PDFs/PPTs were read through their searchable dumps; the two lecturer videos
through the supplied subtitle TXT files; low-authority notes were checked but
not treated as rules. Full slide/lab text outside video-relevant hits is not
reproduced here.

## 0. Bottom line (what actually improves the video mark)

1. **The only submission is a single ≤5 minute video** (Panopto Capture
   preferred, Blackboard Ultra). No code/PPT/documentation is required. Both the
   brief and detailed guidance say “only thing required/submit”.
2. **Time is a hard guardrail**: formal “5-minute maximum”; detailed guidance
   “within 5 minutes, no penalty; 3 minutes is fine; over 5 minutes → 10% or
   20% reduction”; briefing says 5 min ±10% but also “beyond that penalized”.
   **Target 4:45–4:50 (script timing map to 4:55 ceiling), hard stop 5:00; never rely on the +10% margin.**
3. **Video is only 10% directly, but it is the lens for the other 90%.** Guidance
   warns students who implement a lot but fail to show resources/advanced
   features, or have bad video quality, “lose easy marks”.
4. **70–79 video = “highly professional, clearly structured, coherent narrative,
   within the time limit.” 80+ adds “exemplary, publishable standard,
   teachable.”** So the quality leap is **narrative + evidence + teachable
   design rules**, not more features.
5. **Required content (verbatim list)**: running application performing full
   CRUD via REST APIs; backend resources (Logic Apps, database(s), blob storage,
   CI/CD pipeline); URIs of API operations; advanced features clearly identified
   and demonstrated working; brief reasons for any CW1-design differences.
   Also: **do not re-run CW1 slides**; **include yourself on camera**; **briefly
   explain the code** (briefing); **show portal + app** (detailed guidance).
6. **No PPT or lab adds extra video-specific rules.** Week 1 repeats “5 mins
   video” and integrity/declaration; Week 6/10/11 supply technical vocabulary
   for advanced features/CI/CD; Labs 6/8/10/11/12 supply the patterns to
   demonstrate. Treat them as **what to show**, not as additional marking rules.
7. **AI must be truly acknowledged**: FTUG/Handbook GenAI policy requires
   transparency and no AI-generated work passed off as your own; CW2 declaration
   says “any contribution of Artificial Intelligence technology has been fully
   acknowledged”. Say what you actually used; match Blackboard declaration; do
   not fake footage/results/metrics.
8. **Focused reflection is a known improvement point** from CW1 feedback:
   “More focused reflections could have been added.” Use the reflection block
   for one strong lesson (e.g. resource boundaries / Blob-first orphan window /
   static SAS vs identity), not a laundry list.
9. **Current script already covers the formal required content** (full CRUD,
   five URIs, resources, four advanced features, CI/CD, CW1 differences,
   limitations, reflection, face, AI acknowledgment; 743 words, timing map to 4:55 ceiling, aim 4:45–4:50). Remaining
   gains are in **clarity, code glimpse, URI presentation, teachable rule
   sentences, audio/visual professionalism, and not overrunning**.
10. **Do not add a fifth advanced feature.** The count is already above every
    minimum; 80+ depends on how the four are demonstrated and explained.

---

## 1. Authority order (how to resolve conflicts)

`WORKSPACE-USAGE.md` establishes: latest detailed guidance → CW2 brief + official
rubric (Coursework 2 / FTUG / Handbook) → earlier briefing subtitles → CW1
baseline/feedback → labs/PPT → internal synthesis → low-authority notes. Note:
for **hard submission limits**, the formal brief's “5-minute maximum” is
stricter than the briefing's “±10%”; `workspace usage` itself says follow the
stricter **≤5:00**. Use detailed guidance for interpretation (GitHub Actions
accepted, only video, show URIs/resources/advanced), and CW1 for design
baseline/differences.

`cw1-build/FTUG-MODULE-GUIDE-ANALYSIS.md:6,111-125` confirms FTUG is the current
2026/27 guide and its CW2 assessment requirements/rubric/deadline match the
docx; current CW2 is in the CW2 section of FTUG (analysis says p.12–13; use the
section names/dump line numbers below rather than trusting the dump's page
footers, which are out of order).

---

## 2. Formal sources — Coursework 2 / FTUG / Handbook / Rubric

### 2.1 Coursework 2 brief (the specification)

| Requirement | Source | Video implication |
|---|---|---|
| Single video, **5 minutes maximum**, Panopto preferred, Blackboard Ultra | `Coursework 2.docx` paras 44–45; FTUG dump `:323`; Handbook `:982`, `:1044-1050` | Single take, ≤5:00; plan 4:45–4:50 |
| Show **developed, tested and deployed** solution; showcase functionality + deployment to Azure; **do not re-run CW1 slides** | CW2 paras 45–46; FTUG `:360-361`; Handbook `:1046-1048` | Live app + live Azure; no CW1 deck; CW1 only for brief “differences” |
| **Include yourself on camera** (if no valid excuse; turn camera on if possible) | CW2 para 47; FTUG `:362`; Handbook `:1048`; briefing `:85` | Face visible at open/close; optional webcam overlay; don’t rely on slide-only narration |
| **Content A: running app performs full CRUD via RESTful APIs**; all four working for max marks | CW2 para 51; FTUG `:365-366` | Demonstrate create → retrieve → update → delete on a real temp/valid asset; show not only screenshots |
| **Content B: backend Azure resources — Logic Apps, database(s), blob storage, CI/CD pipeline** | CW2 para 52; FTUG `:367` | Show RG resources + specific Logic Apps/Blob/Cosmos/GitHub Actions; naming and connector link |
| **Content C: URIs referring to Azure resources used for API operations** | CW2 para 53; FTUG `:368`; guidance `:46`, `:97` | Show 5-row method/path/Logic App table; avoid full signed URLs/secrets |
| **Content D: clearly identify advanced feature(s), demonstrate working** (or clearly state none/partial) | CW2 paras 54, 39–41; FTUG `:369-370` | Label Advanced #1–#4; show Portal resources + app behavior; state curated/not generative |
| **Content E: briefly explain any differences from CW1 design** | CW2 para 55; FTUG `:371`; briefing `:55-60` | Reflection block: native connectors, region restriction, previews, Functions/Key Vault/Logs beyond CW1, second event/status/client/contact; rationale |
| CI/CD front-end build pipeline; **auto-deploy is a bonus, not required** | CW2 paras 32–34; Handbook `:1023-1029`; guidance `:49-50` | Show GitHub Actions build/test/deploy; don’t overclaim backend CI |
| Advanced options taught: Functions (Lab 7), Custom QnA (Lab 11), Translator (Lab 12), “not limited to” | CW2 paras 36–41; Handbook `:1031-1041` | Four features map to taught services: Inspector Function, Translator, Language insights (Text Analytics), QnA |
| **AI acknowledgment**: “any contribution of Artificial Intelligence technology has been fully acknowledged” | CW2 para 59; FTUG `:375`; Handbook `:1072-1076` | Include a truthful AI-use sentence at close; align Blackboard declaration |
| Plagiarism/falsification → sanctions/zero; do not pass others’ work as own | CW2 para 58–59; FTUG `:373-375`; Handbook `:1065-1076` | Real own implementation; demo photos disclosed (licensed); no fabricated results; do not reuse lab sample credentials/UI unchanged |

### 2.2 Rubric — the four 80+ / 70–79 descriptors (verbatim, FTUG): 

| Criterion | 80+ (first band) | 70–79 | What video must make visible |
|---|---|---|---|
| **Implementation 35%** | “As for 70–79, with an **exceptional, innovative** implementation with **all components expertly integrated and functional**, of a standard that **could be used to teach others**.” | “Detailed and highly effective implementation with all components **seamlessly integrated** and functional, demonstrating a **synthesised, coherent solution** that could be adapted to related use cases.” | One asset lifecycle across all components; show integration/causal chain, not isolated screens; design rules + failure handling + evidence |
| **Use of Azure Resources 35%** | “As for 70–79, with **masterful** use of Azure resources, **flawless deployment and integration**, of a standard that could be used to teach others.” | “Excellent, **synthesised** use of Azure resources with all components **flawlessly deployed and integrated**, demonstrating understanding of **how resources combine** and could transfer to related solutions.” | Show how each Azure resource participates in the use case; portal + app; native connectors, Key Vault/MI, CI, tests; no fake/overclaim |
| **Advanced Features 20%** | “As for 70–79, with advanced features integrated at an **expert level, adding significant value**, of a standard that could be used to teach others.” | “**Multiple advanced features expertly integrated and fully functional, significantly enhancing the solution and demonstrating synthesis with the core implementation.**” | Same-asset integration; QnA RIPS canonical; actions; Review dialog; curated/testable rule; evidence; boundaries |
| **Video Quality 10%** | “As for 70–79, with an **exemplary video of a highly professional, publishable standard, clearly structured**, that could be **used to teach others**.” | “**Highly professional video, clearly structured, presenting a coherent narrative of the solution, within the time limit.**” | Structured coherent narrative; professional audio/visual; within time; teachable rule/value; no dead air; evidence visible |

**Lower video bands (FTUG/Handbook):** 60–69 “Well-structured and clear video,
presenting the solution effectively, within the time limit”; 50–59 “Clear video
that presents the solution adequately but may lack depth”; 40–49 “Somewhat clear
video but may be poorly structured or lack essential content”; <40 “Poorly
structured video, unclear, lacks key elements; **student may not appear in
video**.”

**Key reading:** 70–79 already requires *coherent narrative* + *highly
professional*; 80+ requires *publishable/exemplary/teachable*. So the leap is
not “show more features”; it is **narrative clarity + professional delivery +
teachable insight**. A plain screen recording of clicks sits below 70–79 even if
the system works.

### 2.3 Time and late/AI rules (FTUG/Handbook)

- **Deadline:** Wednesday **6 January 2027, 12:00 noon**; feedback 3 Feb 2027;
  CW2 = 50% of module mark (`Coursework 2.docx`; FTUG `:323-324`; Handbook `:978-986`).
- **Format:** 5-minute maximum video walkthrough (Panopto preferred), Blackboard
  Ultra; individual (`FTUG :323`; Handbook `:982`).
- **Penalties for exceeding limits:** FTUG/Handbook general text allows +10%
  margin without deduction, then content beyond may not be assessed (`FTUG
  :377-380`; Handbook `:1079-1084`). **But the detailed guidance explicitly says
  over 5 minutes is 10% or 20% reduction; ≤5 min no penalty; 3 min is fine**
  (`guidance/cw2-detailed-guidance.txt:106-118`). Briefing says ±10% but “beyond
  that penalized / portion may not be marked” (`:115-124`). **Resolution:
  conservative hard cap 5:00; target 4:45–4:50.** Do not gamble on +10%.
- **Late submission:** coursework after deadline without approval is not
  normally accepted (`FTUG :201`; Handbook `:458-460`). Submit early; keep
  backup/proof.
- **Gen AI:** ethical use requires transparency about when/how AI is used, never
  submitting AI-generated work as own; misuse = academic integrity breach
  (`FTUG :164`; Handbook `:366-370`; `FTUG-MODULE-GUIDE-ANALYSIS:81-88`).
  Declaration explicitly includes AI contribution (`FTUG :375`; CW2 para 59).
  Video: include truthful AI acknowledgment; match declaration; no fabricated
  footage/metrics/credentials; disclose licensed demo photos and AI limitations.
- **Reference/normal rules:** not central to the video; keep implementation
  honest and own; CW2 itself is video-only, so no bibliography is required in
  the video (do not add CW1 references/slides; use CW1 only for differences).

---

## 3. Lecturer transcripts — exact video advice (highest interpretive authority)

### 3.1 Detailed guidance (`guidance/cw2-detailed-guidance.txt`)

| Lines | Exact thought (English line) | What to do |
|---|---|---|
| 67–73 | “**five minutes recorded video … that’s the only thing required**”; “not required to submit PVT file … documentation or code” | Treat video as the deliverable; code/docs are evidence for the video |
| 76–95 | “present **all the review resources**, and all sort of functionality …”; show RESTful APIs for updating/deleting/editing; “backend … resources, such as logic apps, functions, databases, CI/CD …”; “**URIs** … same kind of table … Week eight, lab”; “mention which advanced features … and show their working and functionality” | Use Week-8-style URI table; show backend portal; all 4 advanced features live |
| 97 | “mention which advanced features … and show their working and functionality” | Label each + demonstrate; don’t only list names |
| 106–118 | “what if my video is only 3 minutes? It’s all right. You are not penalized”; “more than 5 minutes → 10% or 20% reduction” | 3–5 min acceptable; safest 4:45–4:50; never over 5:00 |
| 130–136 | Students put effort on implementation but don’t show resources/advanced or video quality is very bad → “lose some easy marks”; advanced features “quite straightforward — show **in the portal which advanced features you have added**, then **in your app how they are included/how the feature works**” | Portal + app for each advanced feature; don’t hide resources; keep video quality professional |
| 139–142 | “video quality and presentation has 10% marks … keep an eye on this rubric … make sure you included all components” | Use video rubric as a checklist |
| 145–158 | If solution not fully working you still get marks; if resources are correctly deployed but **no link of how these resources are used for your specific use case**, it is only “adequate”; | Explain use-case link, not just portal existence |
| 160–166 | “if you have multiple advanced features implemented, you would be somewhere here in the rubric”; one/minimum integration still earns partial 20%, but lower; | Multiple features → high band; 4 is enough; no fifth needed; integration + value decide 80+ |
| 172 | “good video quality can allow you to have these 10% marks secured” | Video execution is a controllable 10% — treat it seriously |

### 3.2 First briefing (`guidance/cw2-briefing-subtitles.txt`)

| Lines | Exact thought | Implication |
|---|---|---|
| 31–37 | “submit a **5 minutes video** … the **only thing**”; | Video-only; no code/PPT/docs |
| 40–55 | Show what’s in video; implement CW1 on Azure; failures allowed **with rationale/reason**; changed feature -> explain reason | Differences rationale is explicitly accepted/expected |
| 79–94 | “ideally you should have your **face visible** … present your project”; “how it’s working, and **what the code** … a bit of explanation about the code”; “resources you have used”; “all these things … 5 minutes video … only thing” | Face; **brief code explanation**; resources; working project |
| 97–106 | Panopto “one of the better options” via Blackboard, or any recorder | Panopto preferred, not exclusive |
| 115–124 | “video supposed to be 5 minutes … can go above or below 10% … beyond that penalized … portion may not be marked” | Conflict with detailed guidance; take strictest ≤5:00 |
| 127–139 | Read rubric; weights 35/35/20/video 10%; missing advanced loses 20%; complete each rubric portion | Structure around the rubric |
| 270–286 | “need to submit source code?” “**No, not at all. Only the video**”; video explains product, how it works, resources; “discussion in the video, you can **briefly explain your code**” | No code submission; brief code explanation *in* video is expected |
| 151–154 | Lecturer included an example ~7-minute video to explain coursework | That example is *guidance*, not a template to copy into your 5-min video |

**Takeaway from transcripts:** the lecturer’s own “easy marks / secure 10%”
warnings focus on **showing resources + advanced features + portal/app link +
code explanation + face + video quality + time**. They never ask for extra
features or more docs.

---

## 4. PPTs — what they contribute (and do not)

All 16 `PPT/*_dump.txt` were scanned for video/record/face/rubric/penalty/
integrity and technical patterns. **No PPT contains a separate video-recording
rubric or detailed “how to record” advice**; Week 1 repeats the assessment and
integrity; technical weeks define the vocabulary/services that the video should
demonstrate. Use PPTs to phrase the “why/which service” accurately, not as
additional marking rules.

| PPT | Relevant content / exact lines | Video use |
|---|---|---|
| **Week 1** Module Introduction | CW1 50% / CW2 50%; CW2 “Each student will individually submit **5 mins video** of the built solution” (`week1_dump.txt:12`); “Please be aware of the declaration about submission of CW” (`:14`); Plagiarism/Turnitin slide (`:96`) | Repeats formal rules; face/declaration/integrity; no new content |
| **Week 6** Beyond Basic Storage / Functions / Logic Apps / Advanced | Functions vs Logic Apps; trigger/actions; Translator `Language –Translator` slide 59 (`week6_dump.txt:576-579`); Cognitive Services overview | Explains why Inspector/Translator/Insights are “advanced Azure features”; use terms “Function”, “Logic Apps”, “Translator”, “Text Analytics”, “QnA” correctly; don’t claim vision/LLM |
| **Week 10** Open Source Licences & CI/CD | CI = build + test; CD = automated release; GitHub Actions event→workflow→actions; Azure Pipelines alternative (`week10_dump.txt:83-114,140-157,195-206`) | Supports GitHub Actions as valid CI/CD; show build/test/deploy run, not just a badge; detailed guidance explicitly accepts GitHub Actions |
| **Week 11** Advanced Azure Services–Cognition | Content Safety, Language (Language detection, QnA, Text Analytics sentiment/key phrases, CLU), Speech, Vision/Face (`week11_dump.txt:4-22,124-143,152-176,217-225`); QnA is for **static information**, same answer for same question (`:135-143`); sentiment has labels + confidence (`:162-166`) | Backs curated deterministic QnA and key-phrase+sentiment with confidence; don’t claim generative; don’t claim image vision (our Insights is text-only) |
| **Week 12** Networking/DNS/CDN | VNet/DNS/routing, CDN benefits (`week12_dump.txt:5-8,69-80`) | Boundary/future work (not implemented); one clause in limitations at most; don’t burn video time |
| Weeks 2–5, 7–9 | Cloud concepts, SQL/NoSQL, patterns, APIs/storage, caching/scale/monitoring | Use vocabulary for why architecture/resources combine; no direct video instructions |

---

## 5. Practical labs — what the marker expects to see (not extra video rules)

All lab dumps were scanned; none contains video-specific instructions. Labs
show the **portal/test artifacts** that make resource use legible. Labs 6/8/10/11/12
map directly to CW2.

| Lab | What it teaches / evidence | Video relevance |
|---|---|---|
| **Lab 6** Blob + Cosmos + Logic Apps IUPS/RAI | IUPS multipart upload to Blob + Cosmos; RAI list; URI/trigger; **test the IUPS endpoint** (`lab06_dump.txt:154-168`); connector config; run history | Show upload → Blob + Cosmos; Logic Apps run history; don’t only show UI |
| **Lab 8** Five Logic Apps REST CRUD | **Creation/Retrieval all/individual/Update/Deletion** (CNA/RAA/RIA/UIA/DIA), versioned URI table; Postman testing (`lab08_dump.txt:40-50,106-118`); endpoints/HTTP verbs | Show 5-row URI table with **method/path/Logic App names**; show actual CRUD; no need to show Postman if app + run history proves it |
| **Lab 7** Azure Functions (course brief) | Note: `Practical-lab/lab07_dump.txt` text is actually an RSS Logic Apps lab (title/contents mismatch with “Lab-07 Azure Functions.pdf”); do not use that dump as Functions instructions. Use course brief/Lab-7 title/`LAB-DECODER` + actual `functions/*` code | Explain Functions as server-side advanced features; show Function App overview/log/HTTP response; don’t cite the mismatched dump |
| **Lab 10** CI/CD pipeline | CI/CD concepts; create pipeline; run; view job/stage status, logs, artifacts (`lab10_dump.txt:22-26,132-181`); uses Azure DevOps in lab text, while detailed CW2 guidance accepts GitHub Actions | Show GitHub Actions run: build/test → deploy → smoke/health/E2E → reconcile; don’t overclaim backend automation; no need to switch to Azure DevOps |
| **Lab 11** Custom QnA | Test pane → enter question → answer/confidence/Inspect; **Deploy project moves test index to prod index**; endpoint (`lab11_dump.txt:56-76`) | Show real QnA answer + confidence/meta; if portal, show project deployed/production; don’t imply generative |
| **Lab 12** Azure AI Translator REST | Create Translator; **key + endpoint** from Keys and Endpoint; `POST /translate`; key/endpoint/region headers; output (`lab12_dump.txt:35-48,63-92`); base `https://api.cognitive.microsofttranslator.com/` | Show Translator resource endpoint/location + Function config/code + real Irish output; don’t open base as webpage; never reuse/show the lab’s sample key material (line 62) — our key is Key Vault |
| **Lab 9** Sample apps | Supporting material; tailor, don’t submit unchanged (`LAB-DECODER.md`) | Do not present sample UI as own; FrameHarbour is adapted/custom (Review/Ask/download/contact etc.) |
| Labs 1–5 | Account/SQL/Cosmos/Blob/wireframes/REST/Postman | Foundation; not video segments; show result not setup |

**Practical presentation insight from labs:** markers are used to seeing
**Logic App run history, Cosmos/Blob data views, QnA test/inspect/confidence,
Translator endpoint + actual output, and CI/CD runs**. Showing one or two of
these in Portal (not all) makes “how resources combine” concrete and aligns
with the assessment language. Avoid 30 seconds of portal clicking without
narration.

---

## 6. CW1 baseline, differences and feedback

- **CW1 baseline** (`cw1-build/DESIGN-BASELINE-FREEZE.md:12-17`): event
  photography; 4 resource classes (Blob static site + Blob media + Cosmos
  DB/`eventID` + Logic Apps ×5); 5 REST endpoints (POST /assets, GET list, GET
  one, PUT, DELETE); thumbs/originals/30-day per-event SAS; no identity;
  CW1 limitations already declared. CW1 design docs are baseline, not current
  state; old “Functions/Translator only” or “no QnA” statements are stale.
- **CW2 difference requirement** (Coursework 2 para 55; FTUG `:371`; briefing
  `:55-60`): explain differences + rationale. Current script’s reflection covers:
  region restrictions; browser-generated previews; Functions/Key Vault/Logs
  beyond Labs 1–6; second event, seeded statuses, read-only client view, real
  contact; demo photos; no Entra/RBAC/owner; client view capability/UI not
  server auth; backend manual; structural validation; events/staging open.
- **CW1 feedback (student-provided, Dec 22)** `CW2-STATUS.md:294-300`:
  strengths in problem/technical solution/limitations/scalability/referencing;
  weakness **“More focused reflections could have been added”** under
  Concluding Comments. This is direct evidence to keep the 4:11–4:38 reflection
  **focused on one or two lessons**, not a generic list. Current script’s
  “Biggest lesson: calling a link ‘read-only’ without server enforcement is
  misleading…” + next steps directly answers this.
- **LO4** (FTUG `:162`/analysis): independently identify deficiencies and improve
  future practice → reflection/limitations should show judgment; do not hide
  boundaries.

---

## 7. Low-authority notes (use as tips only; do not cite as rules)

`课后总结（权威性低）/02-时间计划_CW1与CW2.md:51-54` suggests recording early, uploading
by 01-05, and a rough 5-minute structure (15s intro → 2m CRUD → 1m backend/URIs →
1m advanced → 45s CI/differences/close). `03-模块手册速查_规则要点.md:32,49-59,93` repeats
≤5:00, show resources/URIs/advanced/differences, AI declaration, Turnitin.
`16-Week7与Lab07要点_CW1CW2衔接.md:51` suggested growing advanced features from 2 to 3; it is a plan
note, not a lecturer rule; final project has 4. `01-第1周准备_门户2FA与Azure学生账户.md:81` tips saving lab
screenshots for portal evidence. These are useful reminders but **lower
authority than brief/rubric/transcripts**; where they conflict, follow formal
sources (e.g. strict ≤5:00, 4 advanced features, GitHub Actions accepted).

---

## 8. Source conflicts / stale-document corrections

| Issue | Sources | Resolution |
|---|---|---|
| **Time limit** | Brief/FTUG: “5-minute maximum”; FTUG/Handbook general +10% margin; briefing ±10% (4:30–5:30); detailed guidance: >5 min → 10–20% reduction, 3 min fine; `WORKSPACE-USAGE` says follow strict ≤5:00 | **Use ≤5:00, target 4:45–4:50**; recording timer; cut if over. Do not rely on +10%. |
| **Advanced feature count** | Heading “at least one” vs body “at least two”; rubric “multiple”; guidance multiple → high, one → lower; low-authority plan said 2→3 | **We have 4**; enough; no fifth. Rubric 70–79 already “expertly integrated”; 80+ adds expert/value/teachable. |
| **CI/CD platform** | Handbook/CW2/Lab10: Azure DevOps pattern; detailed guidance: “Git or GitHub Actions” | GitHub Actions is valid; show `.github/workflows/build.yml` runs; auto-deploy is bonus, already achieved for static site; Functions manual is a disclosed boundary |
| **“good integration” = 70–79?** | Not in any source; 60–69 says “good functionality”; 70–79 says “expertly integrated…” | Earlier docs/chat phrase was wrong; corrected (`HIGHEST`, `FINAL-AUDIT`, `EVIDENCE`). Don’t repeat. |
| **Face vs “ideally”** | Coursework 2: include yourself if no valid excuse; briefing: ideally face visible; rubric lowest band: “student may not appear” | Face at open + close + reflection; optional webcam overlay; do not go camera-less |
| **Code explanation** | Briefing `:85-88`, `:283-286`: “briefly explain your code”; detailed guidance `:136`: show portal + app; no code submission | Include short code glimpse (`js/app.js` endpoint mapping or `functions/qna/index.js verifyContext`) with 1 sentence; don’t scroll long code; runbook has VS Code tab |
| **Translator API base** | Lab12/our live config: `https://api.cognitive.microsofttranslator.com/` is official v3 global endpoint; root 404 expected; our resource endpoint same; region `eastasia`; key KV | Show Portal Translator resource + Function settings/code + live Irish output; do not open root as web page; do not use legacy `<function-app>` placeholders |
| **`lab07_dump.txt`** | Name/title says Azure Functions, text is an RSS Logic Apps lab | Do not use as Functions instructions; rely on brief/real Functions code; noted in `LAB-DECODER` |
| **`BRIEFING-NOTES` stale** | older mapping still said 5 min ±10% / “JPEG inspector + Translator” | Updated in this pass: strict ≤5:00 rule, 4 advanced features (Inspector, Translator, Insights, QnA); code is 4 functions |
| **`LAB-DECODER` stale** | Lab 11 row said “we did not implement QnA”; current live has QnA (20 pairs) | Updated to four advanced features / QnA implemented |
| **Latest CI ID in runbook** | old `51971034303`; latest verified code/audit CI was `51975532507` (5de5ffa); docs commits continue | Set runbook to latest known green; **recheck the actual latest Actions run on recording day**; use that ID in video. Do not show stale ID |
| **Old CW1/spec internal docs** | `cw1-build` plan texts say “backend to build / 3 advanced / QnA not implemented” | Historical CW1 planning only; not current state; do not quote in video as status; current state from `CW2-SUBMISSION`, `CODE-AUDIT`, live |

---

## 9. Mapping of the current video plan to the sources

| Source requirement | Where current script covers it | Strength / improvement |
|---|---|---|
| Face + thesis; no slides | 0:00–0:20; `VIDEO-SCRIPT.md:18-29`; `VIDEO-RUNBOOK.md` | Good; camera on at open/close; optional overlay; ensure lighting/audio |
| Architecture, **code explanation**, 5 URIs | 0:20–0:44 (`:31-48`); `URI-TABLE.md`; runbook VS Code tab | Good; show **actual Logic App names + method/path**; avoid `<logic-app-host>` placeholder as the only URI view; optional 2s `verifyContext` code glimpse in QnA |
| Full CRUD lifecycle on running app | 0:44–2:02 (`:50-106`) | Strong: temp upload → auto-inspect → RAI/tabs/event → edit/Save → DIPS; temp asset ensures baseline intact |
| Backend resources / how they combine | 2:02–2:46 (`:108-141`); Portal RG + Function Identity/Configuration + Key Vault + alerts/Logs/budget | Strong; guidance #160 link-to-use-case is addressed by narrative; keep portal clicks short, narration continuous |
| Four advanced features on same asset | 2:46–3:48 (`:143-204`); labels; RIPS verified; Review dialog Cancel; client gating; confidence; chips | Strong; updated with **rule/value/teachable** lines; show Portal resources for the AI services too (Translator/Language/Search/QnA) if time |
| Integration + value + reusable rule | 3:46–3:50 (`:198-204`) | New explicit “one asset journey”, “reusable rule”; don’t rush; pause after “integration” |
| CI/CD + 31-check E2E + reconcile | 3:50–4:11 (`:208-225`) | Strong; show actual latest run ID; no secrets; mention build→deploy→smoke→health→E2E→reconcile |
| CW1 differences + limitations + focused reflection | 4:11–4:38 (`:227-245`) | Strong; CW1 feedback asks focused reflection; current “Biggest lesson…” answers; keep one lesson, not laundry list |
| Close + **AI acknowledgment** + face | 4:38–4:55 (`:247-257`) | Strong; **make AI sentence match actual use**; repeat in Blackboard declaration; check timer ≤4:55 (aim 4:45–4:50) |
| ≤5:00; Panopto preferred; single video | 4:45–4:50 target; script map to 4:55 ceiling; runbook; `FINAL-AUDIT` | Guard: rehearse with timer; target 4:45–4:50; cut listed optional clauses; do not rely on +10% |
| Professional structure/teachability | Whole script; `EXPERT-TEACHABLE.md`; `VIDEO-CAPTION-PLAN.md` | Main remaining lever: delivery quality + explicit rule/value/teachability + clean visuals/audio |

### Highest-leverage improvements from the sources (in order)

1. **Make the narrative explicit and coherent** (70–79 literal requirement):
   at 0:00 say the route (“one asset through five native Logic Apps, four
   advanced features, then evidence and limits”); use the integration sentence;
   don’t let portal scrolling become a list. Current script mostly does; rehearse
   transitions.
2. **Show portal + app for advanced features** (guidance #136): before or after
   QnA/Translator, briefly show the resource exists (Translator/Language/Search/
   QnA project) and then the live app behavior; never claim a service you don’t
   show.
3. **One brief code explanation** (briefing #85–88, #283–286): show 2–5 lines of
   `js/app.js` endpoint mapping or `functions/qna/index.js verifyContext`; say
   “this is where I don’t trust browser context — RIPS re-read, id+event match”.
   Optional code glimpse is already in runbook; add it if there is 2s.
4. **Show 5 URIs readably with actual resource names** (CW2 #53; lab 8): use
   `URI-TABLE.md` five-row method/path table + deployed backend table; avoid
   placeholder-only base and never show `?sig=`/SAS; mention `X-Event-ID`,
   DIPS order; this is stronger than a generic architecture screen.
5. **Teachable rule + value** (80+): the new QnA/integration lines in
   `VIDEO-SCRIPT.md`; say “rule I’d teach”, “value is one asset journey”,
   “reusable rule”; don’t say “expert/amazing”.
6. **Focused reflection** (CW1 feedback): keep one lesson + next steps; current
   script; don’t read the full roadmap; don’t overclaim production readiness.
7. **Professional delivery**: 1080p, clean desktop, clear mic, no notifications,
   steady cursor/scroll, wait for lazy images, pause after dialogs, captions
   readable; no dead air; target 4:45–4:50; record 2–3 takes; pick best. These
   are derived from rubric “professional/publishable” + guidance “video quality
   bad loses easy marks”; no source mandates a specific editor/resolution.
8. **Integrity**: truthful AI-use sentence, real live demo (no mock), licensed
   demo photos disclosed, no fabricated metrics/claims; add Blackboard
   declaration; keep the video only submission; submit early.

---

## 10. Final video-quality checklist (source-backed)

**Before recording**
- [ ] Re-read `Coursework 2.docx` §§50–55 + rubric video row (CW2 #50–55; FTUG `:365-386`).
- [ ] Latest GitHub Actions green; baseline 51 wedding / 8 conference; no `E2E-*`/temp; read-only health PASS.
- [ ] Timer/stopwatch; target 4:45–4:50; script map to 4:55 ceiling; hard stop 5:00; 2–3 takes planned.
- [ ] Camera/light/mic; 1080p; clean profile; 100% zoom; notifications off; tabs pre-opened (live, ARCHITECTURE/URI table, VS Code, Portal RG/Function/Key Vault/alerts/Logs, GitHub run).
- [ ] Verify latest run ID / counts; do not open `js/config.js`, keys, signed trigger URLs/SAS, Kudu, secrets.
- [ ] AI sentence written to match actual use; Blackboard AI declaration ready; demo photo/licence disclosure ready.

**During**
- [ ] Open with face + name/thesis/roadmap; no CW1 slides.
- [ ] Show **full CRUD** on real temp asset (upload→inspect→retrieve→edit/Save→delete); show counts restored 51.
- [ ] Show **5 URIs** table (method/path/Logic App; actual names) and code briefly; explain `X-Event-ID`/partition; no signed URLs.
- [ ] Show **backend resources** and how they combine (RG/Logic Apps/Blob/Cosmos/Functions/Key Vault/MI/alerts/Logs/CI); keep portal narration tied to use case.
- [ ] Label and demonstrate **4 advanced features**; for each: show portal existence (briefly) + live behavior; QnA shows `asset verified via RIPS`; Review dialog Cancel; integration + value + reusable rule.
- [ ] Show **CI/CD**: GitHub Actions latest run build/test→deploy→smoke→health→E2E 31→reconcile, plus Azure DevOps Run 20261227.4 build-only success/artifact (SHA-1 mirror; no deploy); mention backend Functions manual if relevant (honest boundary).
- [ ] **CW1 differences** + limitations + focused reflection + lesson/next step; not full roadmap.
- [ ] Face at close; **AI acknowledgment**; ≤5:00.
- [ ] No overclaim: curated not generative; no secure client portal; no malware validation; no batch; 4 languages; English insights; Functions anonymous; demo photos; manual backend.

**After**
- [ ] Watch-back with timer; audio/video readable; no secrets; no dead air; all content requirements appear; **coherent narrative** (marker can retell: problem → journey → resources → advanced → evidence → limits → lesson).
- [ ] Captions/labels (`VIDEO-CAPTION-PLAN.md`) accurate; no wrong numbers/run ID; no old architecture `.puml`/legacy placeholders.
- [ ] Pick best take; keep backup; submit on Panopto/Blackboard Ultra early (before 1/5 if possible); AI declaration; retain submission receipt.
- [ ] Deadline **6 Jan 2027, 12:00 noon**; late not normally accepted.

**If only three improvements fit:** (1) coherent narrative + transitions; (2) show 5 URIs + code glimpse + portal/app link for advanced; (3) focused reflection + truthful AI acknowledgment + 4:45–4:50 finish.

---

## 11. What this pass changed

- Added this sourcebook.
- `LAB-DECODER.md`: corrected Lab 11 row (QnA implemented; 20 pairs; not “not implemented”) and noted lab07 dump mismatch.
- `BRIEFING-NOTES.md`: corrected time rule to strict ≤5:00 / 4:45–4:50 (briefing ±10% recorded but not relied on); updated advanced feature mapping to four features; updated current-state pointers.
- `VIDEO-RUNBOOK.md`: refreshed latest known green CI and added code-glimpse guidance; no new features.
- Starting point remains `VIDEO-SCRIPT.md` (743 spoken words; timing map to 4:55 ceiling; 4:45–4:50 recommended), `VIDEO-RUNBOOK.md`, `EXPERT-TEACHABLE.md`, `VIDEO-CAPTION-PLAN.md`.
- No runtime/code changes in this pass; all source-of-truth claims are from live/current docs already audited in `CODE-AUDIT.md` and `FINAL-AUDIT.md`.


## Post-audit addition (2026-12-27): History/activity trail

`ACTIVITY-TRAIL.md` / `VIDEO-SCRIPT.md`: Option A added an admin-only inline
History panel in the same detail (no separate page), read-only versions with
claimed actor; 5 Functions; 5 KV refs; **31-check E2E**; 735 spoken words;
timing map adjusted (`1:12–1:25` RAI, `1:25–1:52` RIPS+UIPS+History, `1:52–2:02`
DIPS) while keeping the 4:55 ceiling. Not a security audit; no restore/WORM.


## Post-audit addition (2026-12-27, second): Server-side PDF report

After the user chose a serious PDF report (to make the video less monotonous;
JPEG-only kept): `/api/report` 6th Function reads RIPS canonical + original JPEG
from private Blob, includes real Irish Translator + Insights, returns a 2-page
PDF (2,513,978 bytes; `/DCTDecode`; real text verified via inflated content
streams); published-only 403 for drafts; admin+client button; client-safe/no
audit data; additive report export. E2E **31 checks**; 6 Functions / 6 KV refs.
Video PDF beat 1:45–1:54; RAI 1:12–1:22; RIPS+History 1:22–1:45; DIPS 1:54–2:02;
782 spoken words; still tight vs 4:55. Not AI/audit/security report; no QnA/
restore/WORM; JPEG-only; no PNG.
