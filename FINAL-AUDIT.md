# Final audit against the CW2 highest band (80+)

Date: **2026-12-26 23:20 (+08)**. Auditor: implementation agent (self-audit, not
an independent marker). Scope: traverse project files, current live evidence,
tests/CI, docs claims and deliverable state; map to the formal rubric in
`CourseHandbook-Requirement/handbook_dump.txt:1091-1200`.

## 0. File traversal snapshot

- Git tracked files: **112**; Markdown docs: **33** (+ this file); code/assets:
  `index.html`, `css/` (Bootstrap + custom), `js/` (jQuery app + vendored libs),
  `functions/{inspect,translate,insights,qna}/`, `infra/` (native workflow JSON
  + build script), `scripts/` (build/E2E/health/reconcile/load/pack),
  `tests/` (unit, mock, cloud logic, UI-language audit, vendor axe),
  `.github/workflows/{build,uptime}.yml`, `faq/`, `architecture/`
  (CW1-era diagrams, marked snapshot), `dev/mock-server.mjs`, `azure-pipelines.yml`
  (legacy; GitHub Actions is primary).
- Not tracked / external: `js/config.js`, `infra/00-variables.ps1`, `dist/`,
  `dev/tmp/` (gitignored), `../demo-assets/` (licensed demo photos + screenshots).
- Secret scan of tracked files: no SAS signatures, storage/Cosmos keys, Function
  keys or trigger URLs; only the configured contact email appears in an E2E
  assertion (intentional public contact). `js/config.js` remains gitignored.
- **Video files in repo: none.** The only required submission is a ≤5 min video;
  docs/code are not submitted. No video recorded yet; no AI declaration file.
- Tests/evidence re-run at audit:
  - `npm run test:local` PASS (unit mocks, QnA RIPS verification, UI-language audit,
    mock smoke; DIPS/RIPS 404).
  - Read-only `scripts/cloud-health.mjs` PASS (both events; guards; pagination).
  - Live baseline: **51 wedding + 8 conference = 59 docs**; **118 Blobs**; no
    `E2E-*`/`WALK-*`/`SMOKE*` leftovers (checked via RAI).
  - Live E2E **24 checks PASS**; full real-browser walkthrough **23 checks PASS**
    (`WALKTHROUGH-REPORT.md`); real download `51-aisle-lights.jpg` 2,508,008 B.
  - Latest verified CI at audit: **`51971034303`** (`82f34e1`) — build/tests,
    `$web` deploy, health, 24-check E2E, reconciliation all green.
  - Extra axe scans (manual + CI detail): admin, detail, Review dialog, client →
    0 WCAG A/AA violations; `color-contrast`/`aria-prohibited-attr` incomplete
    items left for manual review.

## 1. Formal 80+ descriptors (verbatim rubric)

| Criterion | 80+ descriptor |
|---|---|
| **Implementation 35%** | “As for 70–79, with an exceptional, innovative implementation with all components expertly integrated and functional, of a standard that could be used to teach others.” |
| **Use of Azure Resources 35%** | “As for 70–79, with masterful use of Azure resources, flawless deployment and integration, of a standard that could be used to teach others.” |
| **Advanced Features 20%** | “As for 70–79, with advanced features integrated at an expert level, adding significant value, of a standard that could be used to teach others.” |
| **Video Quality 10%** | “As for 70–79, with an exemplary video of a highly professional, publishable standard, clearly structured, that could be used to teach others.” |

## 1a. Authority check — what CW2 actually requires (read 2026-12-26)

Sources read: `CourseHandbook-Requirement/Coursework 2.docx` (all paragraphs +
rubric table), `CourseHandbook-Requirement/handbook_dump.txt:978-1065,1091-1200`,
`guidance/cw2-detailed-guidance.txt`, `guidance/cw2-briefing-subtitles.txt`.

| Question | Authority finding | Implication |
|---|---|---|
| Is a CI/CD pipeline required? | Formal brief: “Set up a CI/CD build pipeline for your **front-end** using **Azure DevOps Pipelines** connected to a GitHub repository … produce a working build.” Detailed guidance is **lecturer’s spoken follow-up subtitles** (not formal brief/rubric): “Implementation using CI/CD using Git or GitHub Actions.” Rubric only names “your CI/CD pipeline” (no tool). | Front-end pipeline required; we use **GitHub Actions** (auto-deploy bonus achieved) — a **disclosed deviation from formal brief Azure DevOps wording**, supported by lecturer’s spoken clarification; do not claim formal equivalence. Backend manual zip not a front-end requirement. |
| Is automatic deployment required? | Handbook: “Automatic deployment of that pipeline to a live host is a **bonus** if you achieve it but is **not required for full marks** — Lab 10 only covers this as optional further reading.” | Front-end auto-deploy is already achieved (bonus). Backend Functions deployment being manual is **not** a requirement failure. |
| Is IaC / staging / rollback / backend CI required? | Not mentioned anywhere in Coursework 2 brief, rubric, Handbook CW2 section or detailed guidance. | **No.** These are production-maturity extras, not CW2 criteria. Do not spend pre-recording time on them. |
| Does “flawless deployment and integration” mean zero manual setup? | Rubric wording only; no checklist/definition. Guidance frames resources by whether/how they link to **your use case**: “Although they are correctly deployed, and functional, but there's no link of how these resources are used for your specific use case…” | “Flawless” is a holistic judgement of deployed, working, meaningfully integrated Azure resources — not an IaC/staging audit. Manual Functions deployment is a caveat to state, not automatic disqualification. |
| Identity/RBAC/owner required? | Not in CW2 brief/rubric; CW1 design explicitly excluded identity (out-of-band access). | Absence is a **production boundary / honest limitation**, not an 80+ criterion failure. |
| Advanced features count? | Brief body: “Add least [at least] two advanced features … clearly identified and demonstrated working in your video.” Heading says “(at least one)” — a brief heading/body conflict; formal rubric says “multiple”. Detailed guidance #L61: “feel free to add more advanced features”; #L163-L166: multiple → high in rubric, one/minimum integration → lower (not all 20% lost). **No “3–4” count exists in either stored transcript file**; a low-authority summary mentions a plan to grow 2 → 3. | We have **four** live + integrated (Inspector, Translator, Insights, QnA) — exceeds “at least two”, within any 3–4 recollection, and meets “multiple”. **Do not add a fifth**; count is sufficient; 80+ depends on expert-level value/teachability, not more features. |
| Real photos required? | Brief/rubric do not require own photos; our evidence convention prefers own, otherwise licensed royalty-free real photos disclosed (no test fixture/stock claimed as client work). | 59 licensed Unsplash photos are acceptable if disclosed; own photos preferred, not required. |
| What must the video show? | Running app full CRUD via REST APIs; backend Azure resources: Logic Apps, database(s), blob storage, CI/CD pipeline; URIs; advanced feature(s) demonstrated; differences from CW1 justified; face if possible; ≤5 min; only submission. | `VIDEO-SCRIPT.md` covers all; **absence of video is the actual 80+ blocker**. |

This corrects the earlier audit’s over-strict framing: **manual Functions deployment,
no IaC/staging/rollback, and UI-only client view are not CW2 hard requirements.**
They remain honest production caveats — do not claim “production-grade identity/
flawless automated infrastructure” — but they do **not** by themselves place the
work below 80+ on Azure/Implementation.

## 2. Verdict per criterion

### Implementation 35% — **strong 70–79; 80+ arguable, not automatic**

Met: complete native 5-CRUD lifecycle with ETag/If-Match/412, allowlist,
compensation, skip-missing, RAI pagination; multi-event/statuses/search/select/
grid-list; upload→auto-inspect→edit→translate→insights→QnA→Review→DIPS shown
live; 24-check E2E + 23-check walkthrough; real download; focus trap/inert,
English-only custom file picker, toast/status cleanup; responsive; docs/teach
material. Innovation: QnA RIPS canonical verification, single Review delete
dialog, persistent download fallback cards, no-match/related Ask UX, race fix.

Production caveats (after authority check — **not CW2 criterion failures**):
- No authentication/RBAC/ownership; client view is **UI-only** (CW1 excluded
  identity; documented; do not claim secure portal).
- Prototype photographs (59 licensed Unsplash, disclosed; fictional event names; not client work).
- Functions deploy manually; no staging/approval/rollback/IaC (not required by
  brief/guidance; documented constraint, not automatic failure).
- No server-side binary/malware validation; direct IUPS can bypass UI checks;
  no events/retention/consent/erasure/audit entity; no idempotency/outbox.
- Scale only bounded probe (cold c6/60 = 58/60 with 2 RAI timeouts); no soak.

**Position (revised):** this is **80+ competitive** on Implementation: complete
lifecycle, four advanced integrations, real fixes (RIPS verification, Review
dialog, download/contact/Ask, race), 24-check E2E + 23-check walkthrough,
teachable docs. “Exceptional/innovative” is a subjective judgement; our honest
position is strong 70–79 with a credible 80+ case, especially with a great video.

### Use of Azure Resources 35% — **80+ competitive; production caveats are not rubric failures**

Met: Storage `$web` + private media; Cosmos `/eventID` (59 docs/2 partitions);
5 native Logic Apps + Blob/Cosmos connections + run evidence; Function App with
4 endpoints; Azure AI Translator, Language (F0, eastasia), AI Search + Custom
QnA; Key Vault `frameharbour-kv-20261226` + system-assigned MI, **4 KV refs**
(`TRANSLATOR_KEY`, `LANGUAGE_KEY`, `QNA_KEY`, `RIPS_GET_URL`); Log Analytics +
diagnostics; **8 alerts** (5 Logic Apps + Function 5xx + latency + KQL errors)
on one action group; monthly budget 20 (80/100); GitHub Actions auto static
deploy + health + E2E + read-only reconciliation; uptime workflow; Application
Insights.

Not “flawless deployment”:
- Backend Functions deploy **manually** (`infra/deploy-functions.ps1`); Kudu
  401 / OIDC tenant refusal; no IaC/CLI one-shot recreation; no staging/approval/
  instantaneous rollback; static deploy uses scoped SAS fallback, not OIDC.
- Alert test notification blocked (`Free subscription not supported`); budget
  currency unverified; no availability webtest/SLO/on-call; no CDN/DR/multi-region.
- Cold-concurrency probe showed 2 RAI timeouts; only bounded warm/cold probes.
- Some resources (alerts, budget, uptime) are manually configured and verified
  by read-back, not by automated provisioning tests.

**Position (revised after authority check):** **80+ competitive.** The brief
requires a working front-end build pipeline (auto-deploy is only a bonus — we
achieved it) and does not require backend CI, IaC, staging or rollback. Broad,
live, integrated resources + Key Vault/MI + 8 alerts/Logs/budget + 24-check CI
E2E/reconciliation + honest stated constraints is a strong “masterful use”
case. The residual risk is subjective: a marker may still read “flawless” as
requiring smoother automated backend deployment, and alert test-email/budget
currency remain unverified. We should demonstrate integration and state
constraints — **not** spend the remaining time chasing IaC/staging.

### Advanced Features 20% — **strong 70–79; genuine 80+ case if video demonstrates expert value/teachability**

Met: four live features on one asset lifecycle:
1. Inspector — auto after upload + manual + QnA action; persists via UIPS; E2E
   320×200; live 2400×3600.
2. Translator — server-side Azure AI Translator, Welsh/Irish/French/Spanish;
   Save persists; key in Key Vault/MI; E2E Irish.
3. Language insights — parallel KeyPhraseExtraction + SentimentAnalysis;
   UI `Sentiment: neutral · 93% confidence` + chips; chip drives search; E2E.
4. Custom QnA — Language + Search, 20 curated pairs (14+6); **RIPS-verified
   canonical metadata** (`verified:true`; forged context ignored); placeholder
   fill; task actions; related questions; no-match suggestions + contact dialog;
   client mutating actions suppressed; 1.0 runtime confidence; E2E + unit +
   forged-context test.
Plus Review delete dialog (single Delete entry; Cancel/Delete permanently; no
native confirm; axe 0), download feedback cards, custom English file picker,
modal focus/inert, Ask/contact UX.

Deviations from “expert level / significant value”:
- QnA is curated/non-generative (honest); insights English-leaning; Translator
  no batch; Functions anonymous; no user identity; RIPS fallback unverified when
  unavailable; Review is not approval/moderation/undo.
- Depth is integration/UX/verification rather than novel ML; a strict marker
  could see lab-primitive breadth. Conversely, RIPS canonical verification +
  action-linked QnA + single review flow + evidence can be argued as expert.

**Rubric wording correction (2026-12-27):** “good integration” is **not** the
70–79 descriptor. The bands are: 60–69 “effective integration … with good
functionality”; **70–79 “multiple advanced features expertly integrated and
fully functional, significantly enhancing the solution and demonstrating
synthesis with the core implementation”**; 80+ adds “**integrated at an expert
level, adding significant value … teachable**.” Lecturer guidance
(`cw2-detailed-guidance.txt:163-166`) says multiple advanced features put you
high in the rubric; minimum integration/one feature puts you lower (not zero).
So the earlier phrase “70–79 good integration” was wrong: four isolated demos
could fall to **60–69/low 70s**, whereas our integrated design (RIPS canonical
verification + actions + Review + Ask/download/contact + E2E/unit/docs) supports
a **strong 70–79** case and a **genuine 80+** case if video shows expert value,
integration and teachability. It is not automatic; teacher focus makes the
Advanced 62s + integration narrative decisive.

**Position:** strongest differentiator; 70–79 is a realistic floor with clean
video, **80+ plausible** (not secured) if the video makes expert
level/significant value/teachability explicit. Video execution decides.

### Video Quality 10% — **NOT MET (absent)**

- The only required submission is the video. **No video exists** → currently
  not submittable; cannot earn any 80+ or 70–79 video marks.
- Readiness: `VIDEO-SCRIPT.md` 743 spoken words / 4:45–4:50 target (timing map to 4:55 ceiling); Advanced 62s
  (2:46–3:48) labelled #1–#4 + integration sentence; Review delete dialog in
  main flow (3:19–3:46); 24-check E2E line; `ADVANCED-FEATURES.md` quality
  dossier; `VIDEO-RUNBOOK.md` exact clicks/cut list; `VIDEO-CAPTION-PLAN.md`
  captions/labels; `VISUAL-REVIEW.md`; 12 refreshed screenshots.
- Execution risks: 4:55 at ~148 wpm with actions is tight; over 5:00 = 10–20%
  penalty; must show face, true AI acknowledgment, actual Azure resources, all
  CRUD/URIs, advanced, limitations, and stay structured to be “publishable”.
  Any stale run ID or overclaim hurts.

## 3. Overall verdict (revised after reading Coursework 2 + Handbook + guidance)

**The engineering now reads as 80+ competitive on the 90% non-video criteria;
the one definitive blocker is the missing video (10% + sole submission).**
Earlier “Azure 80+ not fully met because Functions manual/no IaC/staging/rollback”
was **too strict relative to the actual brief**: automatic deployment is
explicitly a bonus, detailed guidance accepts GitHub Actions, and IaC/staging/
rollback/backend CI are never requested. Likewise identity/RBAC is not a CW2
requirement (CW1 excluded it), and licensed real photos are acceptable if
disclosed. Those are production-maturity caveats to state honestly, not rubric
failures.

Current state:
- **Not submittable / not 80+ yet**: no video → the only submission is missing;
  no 80+ can be awarded without it.
- **If the planned 4:45–4:50 video (timing map to 4:55 ceiling) is executed cleanly**: calibrated **~80–85**,
  80+ plausible but not guaranteed; strict marker on “exceptional/flawless/
  exemplary” or rushed delivery → **75–79**. The decisive variable is now
  video quality + how clearly the integration/value is taught, not more code.
- Strongest evidence to show: full CRUD via 5 native Logic Apps; 4 advanced
  features on one asset; RIPS canonical verification; Review dialog and honest
  boundaries; Key Vault + MI + 8 alerts/Logs/budget; GitHub Actions auto-deploy
  + 24-check E2E + reconciliation; 59/118 baseline; UI/Ask/download contact
  polish.

### Answer to “补上 Functions 自动部署 / IaC / staging / rollback 会更好吗？”

**Probably not worth it now; may add risk without moving the rubric.**
- Not required by Coursework 2, Handbook or guidance; auto-deploy is a bonus
  already earned on the front end. None of IaC/staging/rollback appear.
- Backend CI is blocked by real tenant constraints (OIDC/app registration
  refused; Kudu publish creds 401/redacted). Workarounds (self-hosted runner,
  master-key restart hacks, package-URL tricks) are fragile/security-sensitive
  and could destabilise a working live system before recording.
- IaC for all resources (Logic Apps/connections/AI/Key Vault/alerts/budget/QnA
  project) is a large rebuild with high regression risk; untested Bicep would
  be worse than an honest manual deployment. Staging/rollback for a Linux
  Consumption Function App/static `$web` is non-trivial and not assessed.
- If there were weeks left and no video: **backend CI via a sanctioned
  identity** would be the only defensible extra; IaC/staging/rollback still
  lower priority. With the deadline and missing video, **record first**.
- Low-risk optional extras instead: update architecture diagrams to current
  state (docs not submitted; only helps explain); add deployment runbook
  (already exists); show the manual deploy script + successful deployment
  honestly in the video; do not claim “fully automated/flawless”.

**Highest-value remaining work:** record 2–3 takes, aim 4:45–4:50 (hard stop 5:00), show every
required element, verify latest Actions run before showing, final playback
against `VIDEO-CAPTION-PLAN.md`, submit with AI declaration.

## 4. File-level drift fixed during this audit

- Rewrote `CW2-SUBMISSION.md` to current state (24 checks, Key Vault/MI, RIPS,
  Review dialog, boundaries, video missing).
- `REQUIREMENTS-MATRIX.md`: current-state corrections header; Translator key/
  languages; QnA RIPS/actions; E2E/CI rows → 24 checks and latest run.
- Updated stale CI run IDs/counts across `README`, `HIGHEST-MARKS-ASSESSMENT`,
  `AUTO-DEPLOY`, `CI-CD-SETUP`, `GAP-REGISTER`, `ARCHITECTURE`,
  `CODE-WALKTHROUGH`, `AZURE-EVIDENCE-MAP`, `VIDEO-RUNBOOK`, `VIDEO-SCRIPT`,
  `PRODUCTION-READINESS`, `ORPHAN-AUDIT`; stale “3 languages/6 alerts/
  browser-supplied/Review highlights only/key in app settings” wording fixed.
- `architecture/README.md` marked as CW1-era snapshot (not complete current
  architecture); `infra/functions-runbook.md` marked legacy.
- `EVIDENCE.md` remains chronological; older counts/run IDs there are historical,
  superseded by current docs and this audit.

## 5. Remaining open items (not code-blocking for submission)

1. **Record + submit video** (+ AI declaration) before Wed 6 Jan 2027 12:00 noon.
2. Rehearse 4:45–4:50 (script map to 4:55); watch overrun; face/AI acknowledgment; captions/labels.
3. Verify latest green Actions run ID and baseline immediately before record.
4. Not needed for rubric/80+: backend CI, IaC, staging/rollback, identity/RBAC,
   own photos — production extras; skip before recording (see authority check).
   Only consider after an excellent video if time genuinely remains.

## 6. Indicative score with the video included (2026-12-26)

Assumption: the planned 4:45–4:50 video (≤5:00) is recorded cleanly with face, all required
demos, Advanced 62s, honest boundaries and no overrun. Marks are subjective;
ranges reflect marker variance, not a promise.

| Criterion | Weight | Central | Range | Main drivers |
|---|---:|---:|---:|---|
| Implementation 35% | 35% | **79** | 76–83 | Full lifecycle + 4 advanced integrations + RIPS verification, Review dialog, Ask/download/contact, race fix, 24-check E2E + 23-check walkthrough, teachable docs. “Exceptional/innovative” is subjective; demo photos, UI-only client view and manual Functions deploy are caveats (not hard requirements). |
| Use of Azure Resources 35% | 35% | **79** | 77–83 | Broad live integrated stack: Blob/Cosmos/5 Logic Apps/4 Functions/Translator/Language/Search/Key Vault+MI/Logs/8 alerts/budget/GitHub Actions auto-deploy+E2E+reconciliation; auto-deploy bonus earned. “Flawless/masterful” subjective; Functions manual, no IaC/staging/rollback (not required), alert test/budget currency unverified. |
| Advanced Features 20% | 20% | **82** | 78–86 | Four advanced features integrated on one asset, RIPS canonical verification/forged-context rejection, actions, Ask/Review/download polish, E2E/unit; teacher says multiple advanced → high rubric. Curated not generative, insights English, Translator no batch, Functions anonymous. Must be demonstrated in video. |
| Video Quality 10% | 10% | **80** | 74–86 | Script 743 words / timings to 4:55 ceiling (aim 4:45–4:50), Advanced 62s, Review dialog, 24-check E2E, captions/labels, runbook, visual review ready. Execution/audio/face/timing decide 74–86; over 5:00 risks 10–20% reduction; no video = 0/unsubmitted. |
| **Weighted total** | **100%** | **~80** | **~76–84** | Mid-band **~80** (79.7): right at the 80 boundary. With an exemplary video **82–86**; strict marker on “exceptional/flawless/exemplary” or rushed/overlong video **75–79**. |

Scenarios:
- **No video submitted / missed deadline:** not submitted — **0 / no mark**.
- **Working app, rushed or weak video (missing resources/URIs/CI/advanced depth, or over 5:00):** **70–76**; overrun penalty can push lower.
- **Clean, rehearsed 4:45–4:50 video (≤5:00) following script/runbook (most likely intended path):** **~78–84, central ~80** — 80+ plausible but not secure; marker’s “exceptional/flawless/exemplary” judgement decides.
- **Exemplary, publishable video with strong Advanced integration narrative + honest boundaries:** **82–86** — strongest realistic upside; 80+ likely but still not guaranteed.

**Bottom line:** including the video, the honest current estimate is **around 80/100 (roughly 78–84; central ~80)**, assuming a clean 4:45–4:50 take (≤5:00). It is **not currently 80+ secured**; the difference between ~78 and ~85 is almost entirely video execution, not more engineering. Record 2–3 takes, aim 4:45–4:50 to leave safety margin, show every required element and the Advanced integration, and do not overclaim.


## 7. Citation index for optimization decisions (verified 2026-12-26)

| Claim / optimization decision | Authority citation | Project evidence / gap citation |
|---|---|---|
| Front-end build pipeline required; auto-deploy is bonus; no backend CI/IaC/staging requirement | `Coursework 2.docx` paras 32–35; `handbook_dump.txt:1023-1029`; `guidance/cw2-detailed-guidance.txt:49-50` | `CW2-SUBMISSION.md:63-69`; `.github/workflows/build.yml:1-156` (tests/build/deploy/health/E2E/reconcile); `PRODUCTION-ROADMAP.md:68-69` (B1/B2 blocked/partial) |
| GitHub Actions accepted | `guidance/cw2-detailed-guidance.txt:49-50` | `.github/workflows/build.yml`; `GAP-REGISTER.md:24,35`; latest CI `51971034303` |
| At least two advanced; multiple → high rubric; demonstrate in video | `Coursework 2.docx` paras 36–41, 50–55; `handbook_dump.txt:1031-1041,1052-1061`; `guidance/cw2-detailed-guidance.txt:136,163-166` | `ADVANCED-FEATURES.md:8-16` (4 features); `CW2-SUBMISSION.md:31-53`; `faq/frameharbour-faq.json` (20 pairs: 14+6); `functions/{inspect,translate,insights,qna}/index.js`; `js/app.js:961-1004,1146-1240,1476-1640` |
| Only a ≤5 min video submitted; show CRUD/resources/URIs/advanced/differences | `Coursework 2.docx` paras 44–55; `handbook_dump.txt:1052-1061`; `guidance/cw2-detailed-guidance.txt:67-73,130-136` | `FINAL-AUDIT.md:24,161-173,175-223`; `CW2-SUBMISSION.md:8-10,107-113`; `VIDEO-SCRIPT.md:1-17,143-227,247-273`; no video file in repo |
| “flawless” is holistic, not IaC/staging audit | rubric table 1 (`Coursework 2.docx`); `guidance/cw2-detailed-guidance.txt:160-166` | `FINAL-AUDIT.md:48-69,99-129,200-223`; `PRODUCTION-ROADMAP.md:68-78` (B1–B11) |
| Identity/RBAC not CW2 requirement; CW1 out-of-band/no identity | `Coursework 2.docx` requirements; CW1 design; guidance | `GAP-REGISTER.md:38` (C5); `PRODUCTION-ROADMAP.md:68` (B1); `SYSTEM-REVIEW.md:67-72`; `CW2-SUBMISSION.md:92-107` |
| Demo photos acceptable if licensed/disclosed; own preferred | Brief/rubric no own-photo requirement; guidance | `GAP-REGISTER.md:15,39` (A3/C6); `HIGHEST-MARKS-ASSESSMENT.md:268-271`; `CW2-SUBMISSION.md:25-28,92-107` |
| Do not add a 5th advanced now; video time is full | `guidance/cw2-detailed-guidance.txt:55-64,163-166`; rubric Advanced row | `ADVANCED-FEATURES.md:94-100` (“do not add 5th advanced”); `VIDEO-SCRIPT.md:143-204` (62s full; 4 features); `CW2-SUBMISSION.md:31-53` |
| Production hardening gaps exist but are roadmap/blocked | Not in CW2 requirements; guidance focuses resource–use-case link | `PRODUCTION-ROADMAP.md:68-78` (B1–B11); `GAP-REGISTER.md:47-52`; `SYSTEM-REVIEW.md:65-98`; `FINAL-AUDIT.md:48-69,225-247` |
| A11y residual/observations | — | `VISUAL-REVIEW.md:39-56`; `SYSTEM-REVIEW.md:102-135`; `PRODUCTION-ROADMAP.md:75` |
| Architecture diagrams are a CW1-era snapshot | — | `architecture/README.md:3-8,60`; `PRODUCTION-ROADMAP.md:77` |
| Current implementation proof | — | `WALKTHROUGH-REPORT.md` (23 checks); `EVIDENCE.md`; `scripts/e2e-live.mjs` (24 checks); `tests/*.mjs`; `CW2-SUBMISSION.md:71-82` |


### Note on remembered “3–4 advanced features”

Searched all workspace text (`guidance/*.txt`, Handbook, Coursework 2, low-authority notes, project docs) for a “3–4” count: **it is not in either stored transcript file**. The only count guidance is: brief body “at least two” (heading “at least one” conflicting), rubric “multiple”, guidance “feel free to add more” / “multiple → high” / “one → lower, not all 20% lost”; a low-authority summary mentions growing a plan from 2 to 3. Our four features satisfy any of these; a fifth is not needed and would cost video time/risk.


## 8. Post-audit addition (2026-12-27): Activity trail (Option A)

Classmate feedback → Option A implemented/live, no auth/restore/WORM:
read-only activity trail + version history in the same admin detail (new
Cosmos `activity` `/assetID`, 5th Function `/api/activity`, 5th Key Vault ref
`COSMOS_KEY`/`cosmos-key`; E2E **28 checks**; unit `tests/activity.test.mjs`;
735 spoken words/History beat; counts now 5 Functions, 5 KV refs). Event order:
`v1 Uploaded → v2 Inspector metadata → v3 Edited → v4 Status changed → v5
Deleted`. Actor/before-after are **client-claimed**; admin-only UI/client hidden
is UI-only; read-only/no restore; Review delete remains permanent; not a
security audit; baseline assets unbackfilled; E2E temp activity events remain.
This strengthens Implementation/Azure integration/product feedback loop but
does not change the core verdict: **80+ competitive; video still unrecorded;
~80 central if video is clean (78–84)**. Earlier counts (24 checks, 4 Functions,
4 KV refs) are superseded where stale; historical sections retained.
Latest verified CI after Option A: **run #78, ID `52118237484`, `69ee0ec`** — success (28-check E2E).


## PDF report export (additive report export) — 2026-12-27

User chose a serious server-side PDF report to make the video less monotonous;
**JPEG-only kept**; no PNG/HEIC/PDF upload, no original-download replacement.
Implemented/live:
- 6th Function `/api/report` (functions/report; pdf-lib bundled in Functions zip
  ~2.8 MB / 528 files); RIPS canonical read (id+eventID checked), original JPEG
  from private Blob (FF D8 checked; **published-only**; drafts/archived 403),
  real Irish Translator + real Language insights (default ga; `ga|fr|es|cy`),
  server-side 2-page PDF (photo, metadata, translation, insights, provenance),
  `application/pdf` download from detail button (admin + client; draft disabled).
- 6th KV ref `MEDIA_READ_SAS` + secret `media-read-sas` (read SAS expires
  2027-01-21); settings MEDIA_BASE, REPORT_DEFAULT_LANG=ga; **6 Functions,
  6 KV refs, 6 secrets**; no new Azure resource/container; no report archive.
- Client-safe: no admin/audit/activity data, no claimed actor, no assetID in PDF;
  **not AI/audit/security report**; QnA not included; no restore/WORM. Translation/
  Insights unavailable are shown truthfully, never faked (live services succeeded).
- Evidence: 51-aisle report **2,513,978 bytes, 2 pages, `/DCTDecode`**; inflated
  content streams contain real Irish `Taispeántas · Soilse an aisle órga ag lonrú
  ag luí na gréine`, key phrases `golden aisle lights`, `Demo`, `dusk`, sentiment
  neutral (93%); draft `04-holding-hands` → 403/no PDF; bad asset → 404.
- E2E **29 checks PASS** (PDF header/pages/size/JPEG stream, real Irish +
  insights text, draft 403, UI success, client button, axe 0, hygiene 0/0/0).
- Video: PDF beat `1:45–1:54`; timing shifts RAI `1:12–1:22`, RIPS+History
  `1:22–1:45`, DIPS `1:54–2:02`; 782 spoken words; target 4:45–4:50, map 4:55
  (tight; rehearse). CW1→CW2 rationale includes PDF report as second additive
  extension; docs: `PDF-REPORT.md`.
- Latest CI after PDF report: see `EVIDENCE.md` top/last entry (recheck Actions
  on recording day).


- Latest verified CI after PDF report: CI **#81**, run **`52122788747`**, commit **`68c7b54`** — **success** (activity unit + build/deploy/health + **29-check E2E** incl. PDF report + reconciliation).


## Sharing / Help & FAQ nav fix (2026-12-27)

User feedback: top-nav "Access" and "Help" looked purposeless. Diagnosis: they
were anchors to inline `#accessCard` / `#helpCard`; while the detail modal is
open, the background header/main are `inert` (focus trap), so clicks do nothing
until the modal is closed. When closed, smooth scroll reaches the cards, but at
the page bottom the target can sit mid-viewport without an obvious landing cue.
Fix (static UI only; no new pages/flows):
- Nav labels **Access → Sharing** (title: sharing, client link and privacy) and
  **Help → Help & FAQ** (title: Gallery help/QnA).
- `#accessCard, #helpCard { scroll-margin-top: 88px; }` +
  `:target { outline: 2px solid var(--accent); outline-offset: 3px; }`; hashchange
  syncs the active nav link.
- Purpose now visible: **Sharing** = read-only link, expiry, client permissions,
  privacy, Copy client link, Preview client view, email; **Help & FAQ** = Gallery
  help QnA form + suggested questions. While a detail modal is open, close it
  first (background is intentionally inert).
- E2E **30 checks PASS** (new `Sharing + Help & FAQ nav`: labels, jump reveals
  target in viewport, amber outline, active state, QnA reachable); axe still 0;
  browser hygiene 0/0/0. Baseline 51/8 unchanged.


- Latest verified CI after Sharing/Help nav fix: CI **#83**, run **`52125554593`**, commit **`d795a07`** — **success** (activity unit + build/deploy/health + **30-check E2E** incl. Sharing/Help nav + PDF report + reconciliation).


## IA simplification after feedback: no Sharing/Help top-nav items (2026-12-27)

User felt "Sharing" was low-importance and "Help" did nothing. The previous
label/highlight fix did not solve the underlying issue: both were top-level
anchors to cards whose real value is contextual. Superseding change:
- **Top nav is now Gallery + Upload only** (client view: Gallery; Upload hidden).
  No Sharing / Help & FAQ top-nav entries; no new page/modal.
- **Copy client link** + **Preview client view** moved into the event **hero**
  beside Browse/Upload (admin-only), where client-link sharing actually happens.
  **Ask a question** (hero, both views) scrolls to Gallery help, sets `#helpCard`,
  outlines the card and focuses `#qnaQuestion` (immediate action, not a dead
  jump). Gallery help QnA card + suggested questions remain below the gallery;
  contextual Photo help (with RIPS-verified metadata + task actions) remains
  inside detail. QnA advanced feature is unchanged.
- **Access & privacy** card remains below gallery and is linked from the footer
  ("Privacy & access"); client hero keeps **Request access** (client-only).
  It still shows link type/expiry/client permissions/privacy + honest no-RBAC /
  UI-only-client-view disclosure; admin no longer sees "Request access".
- Hero admin actions: Browse gallery · Upload photos · Copy client link ·
  Preview client view · Ask a question. Client: Browse gallery · Ask a question ·
  Request access.
- CSS target highlight + 88px scroll margin retained; hashchange active sync
  remains for Gallery.
- E2E remains **30 checks** (old nav check replaced by `Contextual sharing + Ask
  a question`: top nav Gallery/Upload; hero copy/preview visible; Request access
  hidden admin; Ask lands in viewport, outlines help card, focuses QnA input;
  footer Privacy & access link reaches Access card with honesty note).
  axe 0; browser hygiene 0/0/0; baseline 51/8.
- Recorded in this note; earlier "Sharing / Help & FAQ nav fix" note is superseded.


## Inspector visible-result fix (2026-12-27)

User asked whether manual **Inspect image** was fake because it only showed text.
It is **not fake**: `/api/inspect` (Function `functions/inspect`) does real Blob
HEAD + Range GET, validates JPEG magic, parses SOF (`FFC0/FFC2` etc), returns
real `{width,height,sizeBytes,contentType}`; `inspectAndPersist()` then writes
width/height/size/contentType via UIPS `If-Match` (same path as auto-inspect in
`scripts/e2e-live.mjs`). Direct live API proof for `51-aisle-lights.jpg`:
`200 {"width":2400,"height":3600,"sizeBytes":2508008,"contentType":"image/jpeg"}`.
The old UI only said "Inspected and saved metadata." — and because all seeded
assets are already inspected (51/51), manual re-inspect returns the same values
(no visible change; history no-op diff is skipped), so it *looked* like text-only.

Fix (UX only, same real API/UIPS):
- Added `#inspectResult` card in detail after `#detailStatus`: badge **JPEG SOF**,
  "Inspector result", client-side checked time, and parsed values
  `2400 × 3600 px · 2.4 MB · image/jpeg`; states either `updated ... and saved via
  UIPS` (if values changed, e.g. first inspect) or `matches saved metadata;
  re-saved via UIPS`; status line also names JPEG SOF and match/mismatch.
- Values are not fabricated: text comes from the `/api/inspect` response after
  UIPS persistence; no changed history event is claimed when the diff is empty.
- E2E **31 checks PASS** (new `Inspector manual re-check — real SOF result
  visible`: result card hidden initially, click, waits for result + status +
  re-enabled button, asserts 2400 × 3600 / 2.4 MB / image/jpeg / matches saved
  metadata / UIPS / JPEG SOF / Checked time; axe 0; hygiene 0/0/0). Baseline
  51/8 unchanged; manual re-inspect only re-saves same metadata (ETag changes).
- Honest note: manual re-inspect on seeded assets is a re-verification, not a
  first-time metadata creation; first-time auto-inspect is shown by E2E temp
  upload (320×200, History v2 Inspector metadata). For manual-first-inspect the
  same code path runs and the result card would show `updated width,height ...`.


## Inspector = result card + History linkage (2026-12-27)

Follow-up to "Inspect 应该是一个卡片和 audit log 的组合？": yes — Inspect now
explicitly links its **result card** to the **activity trail** rather than leaving
them disconnected.
- `#inspectResult` card now includes `#inspectHistory` (`role=status`):
  - when UIPS metadata changed / first inspect: `History: recorded as vN · Inspector metadata.`
  - when values are unchanged (seeded asset re-check): `History: no new version — values unchanged; Inspector re-checks only add a version when metadata changes.`
  - if activity write fails: `History: not recorded (Inspector still succeeded; see History status).`
- No fake no-op events: the server still skips unchanged inspect events; the card
  says so. `51-aisle-lights.jpg` keeps 0 History entries after a no-op re-check.
  On a first/changed inspect the same call writes a real version (auto-inspect
  after upload gives `v2 Inspector metadata`; History refresh shows it).
- E2E **31 checks** (same manual Inspector pass, stronger): waits for result card
  + `no new version` linkage; asserts values, badge/time, `matches saved
  metadata`, `UIPS`, `historyItems === 0` (no fabricated event); axe 0; hygiene
  0/0/0.
- If every manual re-check should be logged, a distinct `Inspector check`
  (verify/no-change) action can be added; not done because it would fill versions
  with no-op entries and baseline History from routine checks; current no-op skip
  is intentional and transparent in the card.


## PDF date/time fix (2026-12-27)

User noticed PDF time always `00:00`. Cause: eventDate is date-only
(`2026-11-20`), but `formatDate()` used a date-time locale format, appending a
fake `00:00`. Fix (`functions/report/index.js`):
- `formatDateOnly()` for event date -> `20 Nov 2026` (UTC calendar date, no time).
- `formatDateTime()` for `Uploaded` -> `22 Dec 2026, 11:44 UTC`.
- Page-1 `Generated ...` and page-2 provenance now include seconds + explicit
  **UTC**; previous page 1 lacked timezone and page 2 said GMT.
- Live PDF verified: 200; decoded text has `Generated ... UTC`, `20 Nov 2026`,
  `22 Dec 2026, 11:44 UTC`; **no `00:00`**; 2 pages; `/DCTDecode`; E2E 31 checks
  (PDF assertions added: event date date-only/no 00:00, UTC timestamps).
- Cosmetic/content only; no schema/API/advanced changes.

## Baseline incident: 41-sunset-kiss deleted, re-seeded (2026-12-27)

During live user testing, `41-sunset-kiss.jpg` was permanently deleted through
the UI at **2026-12-27T15:27:13.742Z** (23:27 local; assetID
`837be816-0be0-406b-8cbb-b455edfc0fe3`), leaving demo count 50. Activity has the
delete event (v1, actor claimed `B01089121 / Da Liu`); DIPS removed asset+blobs;
the app has **no restore**, so this was treated as a real permanent delete.
To restore the demo baseline, the licensed source original+preview
(`demo-assets/photos/41-sunset-kiss.jpg` 1,967,528 B; `previews/...` 49,623 B;
Jakob Owens, credit in SOURCES.md) were **re-uploaded through IUPS** as a NEW
asset **`b06b418b-0ae7-446b-bdbf-d768ec7dd1f0`**, inspected via real `/api/inspect`
(`2400×3595`, size 1,967,528) and persisted via UIPS; new activity events
`upload v1` + `inspect v2`. This is a **re-seed, not an app restore**; old delete
event stays; new asset has new id and new uploadedAt (newest-first, so E2E now
selects `51-aisle-lights.jpg` explicitly instead of assuming first card).
Final verified: **51 demo docs (48 published/2 draft/1 archived), 51/51
inspected; conference 8 (7/1/0), 8/8; 59 docs / 118 blobs**; original+preview
HEAD 200; E2E **31 checks PASS**. Baseline History nuance: re-seeded 41 now has
v1 upload/v2 inspect (real new events); other baseline assets remain unbackfilled.


## Baseline 51 caption edit + E2E history assertion fix + CI #88 (2026-12-27)

During user live testing, `51-aisle-lights.jpg` caption was edited at
**2026-12-27T15:25:40Z** (23:25 local) from `Demo · golden aisle lights glowing at
dusk` to `Demo · golden aisle lights glowing at dusk, not at once`; activity has
`edit v1` (actor claimed Da Liu). It is a genuine user edit (UIPS), not a bug;
baseline remains 51 docs and 51/51 inspected; History on 51 legitimately has 1
event.
CI **#88** (`148ffe0`) failed E2E because the new manual-Inspector assertion
assumed baseline History was 0 (`no-op recheck did not fabricate a History
event, got 1`); the no-op did NOT add an event — the 1 existing event was the
caption edit. Fix: E2E now waits for History to load, captures
`historyBeforeInspect`, and asserts the count is unchanged after the no-op
re-check. Local E2E `31 checks PASS` (inspector pass reports `existing 1`).
A single local run also saw a transient `/api/activity` 502 during browser
hygiene (best-effort GET; core/History checks passed); rerun was green. Hardened
`functions/activity` Cosmos retry from 8 to 10 attempts with jitter (600ms*attempt
+ 0–300ms); no schema/semantics change. Docs/E2E counts remain 31.


## UI polish: removed redundant yellow card eyebrows (2026-12-27)

User feedback: yellow eyebrow labels above the Access/Help cards repeated the
headings. Removed `<p class="eyebrow">SHARING</p>` above `Access & privacy` and
`<p class="eyebrow">SELF-SERVICE FAQ · CUSTOM QNA</p>` above `Gallery help`, plus
their now-unused CSS rule. Main headings/content remain; other `.eyebrow` uses
(hero event topline, modals, Photo help) unchanged. Deployed static site;
E2E **31 checks PASS**; axe 0; browser hygiene 0/0/0; baseline 51/8 unchanged.


## Seed presentation rebrand + UI cleanup + QnA update (2026-12-28)

**Why:** user feedback: reduce user-visible "Demo" wording (avoid teacher mistaking
the whole solution for generated/sample content; no overclaim), clean up UI
hierarchy after incremental additions. Still a prototype; licensed Unsplash
photos, fictional event names, not client work; disclosure kept in footer + PDF
provenance + docs/video.

**Seed data (presentation cleanup; not user edits / no activity backfill):**
- 59 captions stripped leading `Demo · ` via normal **UIPS** (41 already cleaned
  earlier): sample `51-aisle-lights`: `golden aisle lights glowing at dusk, not at
  once`; 0 captions contain Demo; all 51/8 counts unchanged; 51/51 inspected.
- 59 `eventName` values updated in Cosmos assets via one-off seed migration
  (UIPS rejects `eventName` as non-editable): `evt-cw2-demo` → **Harbour Wedding —
  Belfast**; `evt-cw2-conference` → **Harbour Design Summit 2026**; 51/8 docs;
  eventIDs, schema, blobs, status preserved. Old History snapshots on 51/41 still
  contain old `Demo ·` text (append-only; not rewritten); no activity was written
  for this maintenance.
- `js/config.js` + `.example` names updated; GitHub Actions secret
  `FRAMEHARBOUR_CONFIG` updated **2026-12-27T16:02:33Z** (source of CI config).
- `faq/frameharbour-faq.json` id14 answer/questions rewritten: prototype gallery,
  59 licensed Unsplash photographs, natural captions, fictional event names, no
  client data; QnA authoring PATCH + production deployment redeployed; runtime
  query verified (`confidence 1.0`, new answer). Project remains 20 pairs.

**PDF:** no `Demo` anywhere; caption/event clean; provenance adds **“Prototype
report — licensed Unsplash photograph; event names are fictional; not client
work.”**; live report **2,514,045 bytes, 2 pages, `/DCTDecode`**, real Irish
`soilse órga na pasáiste ag lonrú ag tráthnóna, ní ag an am céanna`, real key
phrases `golden aisle lights`, `dusk`, sentiment neutral (positive 4% / neutral
82% / negative 14%); E2E asserts `!reportReadable.includes('Demo')`, date-only
event date, UTC times, real Irish + insights. E2E 31 checks PASS.

**UI cleanup (no new functions/pages; CW1 palette/fonts/main structure kept):**
- Hero: admin primary is now **Upload photos** (redundant admin Browse gallery
  removed); `Copy client link` + `Preview client view` grouped in `.hero-share`
  (small outline buttons; still `.admin-only`); Ask a question remains a text
  link; client keeps Browse gallery primary + Ask + Request access.
- Detail: `Download PDF report` row is now a compact **Photo report** card
  (`report-title` + 1-line hint `2-page PDF · RIPS canonical + original JPEG ·
  translation & insights` + button), not a long debug banner; Inspector result
  card and History unchanged in behavior.
- Footer adds one provenance line: **“Prototype gallery — 59 licensed Unsplash
  photographs; event names are fictional. Not client work.”** Access privacy says
  `Prototype data contains no client PII`; QnA id14 carries the prototype
  disclosure.
- Earlier same-day UI fixes remain: no top-nav Sharing/Help; no yellow eyebrows
  above Access/Help cards.
- Live: static deployed; E2E **31 checks PASS**; axe 0; hygiene 0/0/0; local
  `npm run test:local` PASS. Baseline 51/8, 48/2/1 + 7/1/0; no E2E assets.

**Residual internal Demo strings (not user-facing):** event IDs `evt-cw2-demo` /
`evt-cw2-conference` (URLs/APIs), `demo-assets/` source folder, old History
snapshots for 51/41, historical EVIDENCE/docs, tests fixtures. User-facing UI,
PDF, QnA pair 14, footer/provenance now clean with disclosure. Word count video
script **782 spoken words**; target 4:45–4:50, map 4:55 (still tight; rehearse).


## Extra live edge-case suite (2026-12-28)

Added `scripts/edge-live.mjs` + `npm run test:edge` + `EDGE-LIVE-TESTS.md`;
**59 checks, 0 failed, EDGE LIVE PASS** against live Azure (manual/live, not in
CI; CI stays unit/mock + 31-check browser E2E + reconcile). Covers:
- baseline invariants (51+8, 48/2/1+7/1/0, 51 inspected, no Demo in captions/
  eventNames); RIPS missing id / wrong X-Event-ID → 404; canonical 51 = 2400×3600
- Inspector: missing url → 400, disallowed host → 400, real 51 → 2400×3600,
  temp fixture → 320×200
- Report: missing/invalid lang → 400, draft → 403/no PDF, missing asset → 404,
  ga → 200 2-page `/DCTDecode` with real Irish/insights/clean event/no Demo/no
  00:00/prototype provenance; fr/es/cy each → 200 + correct language section;
  re-seeded 41 → 200 clean caption
- Activity: missing/unsafe params → 400, OPTIONS 204, invalid action → 400,
  oversized → 413, no-op inspect → `saved:false skipped` + no History version
- Translator ga/fr/es/cy real translations, empty → 400, >180 → 400; Insights
  real key phrases/sentiment neutral, empty → 400, >500 → 400; QnA pair 14 new
  prototype/Unsplash answer, empty → 400
- temp CRUD: IUPS 201, RAI/RIPS, ETag, Inspector 320×200, UIPS 200; **stale ETag
  → 412 and no overwrite**; **forbidden filePath/eventID/userID → 400 and not
  applied**; no-op activity did not add a version; DIPS 204 → RIPS 404 → RAI 51,
  no TEST-EDGE → original+preview Blob HEAD 404 → final 51/8 + 51 inspected
- media blob count read-only via Azure CLI = **118**; baseline 51/8 unchanged;
  seed/History/report data untouched by edge tests (temp only; no activity for
  temp asset). Not covered: live non-JPEG 415, offline/cold-start, 20MB/50-file
  upload limits, QnA RIPS-down fallback, PDF service-failure path, full
  responsive matrix beyond E2E axe — see `EDGE-LIVE-TESTS.md`.
- Local suites after: `npm run test:local` PASS; `cloud-health` PASS; E2E 31
  PASS; latest CI before this docs commit #91 success; this commit will produce
  a new CI run.


## Code dash cleanup (2026-12-28)

Per user request ("代码里不要有非必要的破折号"): removed **all em dash (U+2014) and
en dash (U+2013) characters from source code** (19 files, 67 chars) across
`js/app.js`, `functions/report`, `functions/activity`, `scripts/e2e-live.mjs`,
`scripts/edge-live.mjs`, `scripts/reconcile.mjs`, `scripts/load-test.mjs`,
`tests/ui-language.test.mjs`, `infra/*.ps1`, `js/config*.js`, `faq*.json`,
`scripts/make_recording_uri_table.mjs`; replaced with ASCII `-` or ordinary
punctuation in comments. JS `--`, CSS `--var`, CLI flags untouched; PDF
sanitizer regex now uses Unicode escapes (`[\u2013\u2014]`, no literal dash
chars). Event display name is now ASCII **`Harbour Wedding - Belfast`** (51
Cosmos eventName + config + GitHub secret updated 16:26:07Z + docs/video);
`Harbour Design Summit 2026` unchanged. PDF report text/provenance uses ASCII
hyphens; PDF still no Demo, 2 pages, real Irish/insights; E2E 31 PASS, edge 59
PASS, local PASS; baseline 51/8 unchanged.
Residual em/en dashes exist only in Markdown prose/history and `infra/*.md`
(not code); code inventory = 0 em, 0 en dashes.


## Code quality review + fixes (2026-12-28)

Added `CODE-QUALITY-REVIEW.md` (static checks, dependency audit, DOM/secrets/
limits, strengths, fixed issues, residual risks). Checks: all JS/MJS syntax
PASS; `npm audit --prefix functions/report --omit=dev` **0 vulnerabilities**;
no hardcoded secrets; only safe `innerHTML=''` sink; caption limits aligned; no
obvious unused CSS; local PASS; E2E 31; edge now **60/0**.
Fixes from review:
1. Root `index.html`/`css/styles.css` had 15 em dashes missed by the earlier
   sweep; removed (code inventory now 0 em/en dashes; Markdown prose remains).
2. `functions/activity` inspect/edit error messages were swapped (logic was
   correct); corrected messages; added 408 to Cosmos retry list.
3. `functions/inspect` allowlist failed open without `ALLOWED_MEDIA_HOST`;
   now **fail closed** and Function App setting
   `ALLOWED_MEDIA_HOST=frameharbour20261120.blob.core.windows.net` set; edge adds
   test: other blob account → 400; real 51/temp fixture still parse; E2E 31 pass
   after change.
Remaining (documented, not blocking CW2): activity version race/no idempotency
and non-atomic best-effort trail (Medium; architectural, why not audit/job log);
report has no unit test (E2E/edge only; edge manual); E2E hardcodes 51/8 and
filenames (brittle after data changes); `js/app.js` ~2,276-line monolith, no
lint/typecheck, duplicated test helpers (Low); `recordActivity` `historyWarned`
not reset (Low); 180-char snapshot clamp for direct API (Low; UI aligned);
report any-blob-host canonical RIPS path (Low; RIPS trusted); known no-auth/
claimed/no-restore/no-CSP boundaries. Recommendation: freeze code for video;
post-submission journal/outbox + snapshots/restore, report unit/visual tests,
manifest-driven E2E.


## Correction 2026-12-28 — detailed guidance is subtitles, not formal brief

`guidance/cw2-detailed-guidance.txt` is a copy of the lecturer's spoken follow-up
subtitles (`CW2_Explanation_2026-11-20_19-53-24.txt`), not the formal assessment
brief/rubric. Formal `Coursework 2.docx` names **Azure DevOps Pipelines** for the
front-end build pipeline; the transcript says "Git or GitHub Actions". Our
GitHub Actions pipeline is therefore a **deviation from the formal brief's tool
wording**, defended by the lecturer's later spoken clarification (and the rubric
does not name a tool). It is not "authority #1" and does not override the brief.
Front-end auto-deploy bonus is achieved; Functions remain manual zip. Video CI
block discloses this distinction. Earlier statements in this file that treated
detailed guidance as top authority / "GitHub Actions explicitly accepted" are
overstated and corrected by this note. No code/pipeline change was made.


## Azure DevOps build-only pipeline added (2026-12-28)

Formal brief's Azure DevOps Pipelines sentence is now addressed with a real,
green build pipeline (user authorized computer control; user entered GitHub
password for sudo/OAuth; no password seen or stored):
- Org `frameharbour-cw2`; private project `FrameHarbour-CW2`; pipeline definition
  1 `FrameHarbour-CW2 build-only (GitHub SHA-1 mirror)`; see
  `AZURE-DEVOPS-PIPELINE.md`.
- Primary GitHub repo is **SHA-256**; Azure DevOps built-in checkout/queue fails
  on 64-char commit IDs (Run 1 failed honestly: "couldn't find remote ref").
  Workaround: public SHA-1 mirror `CS231-Alambert/FrameHarbour-CW2-azure-pipelines`
  is the pipeline's GitHub repo; `checkout:none` + agent git 2.56 clones the
  primary repo for the build.
- Pipeline: Node 22 → template config validation → unit/contract/mock tests →
  `ci_build.py` zip → `PublishPipelineArtifact`. **No Azure creds, no deploy**;
  build-only; queued manually (automatic Azure trigger not verified).
- Results: Run 1 failed (SHA-256 checkout); Runs **2, 3, 4 succeeded**; latest
  **#20261227.4**, buildId 4, **2026-12-27T17:25:34Z**, artifact
  **`frameharbour-web` 90,796 bytes**; clean logs after validator alignment.
- GitHub Actions CI #96/#97 transient failures were caused by `validate_env.mjs`
  still asserting the old Azure YAML (`FRAMEHARBOUR_CONFIG` + `ArchiveFiles`);
  fixed to accept the build-only design and `set -e` added; #98 (`72c04dd`)
  succeeded. This is a validator-contract issue, not a product failure.
- GitHub Actions remains auto-deploy/E2E/health/reconcile; Functions manual zip.
  Do not claim full automated CD or Azure DevOps deployment.
- Video CI block now shows both GitHub Actions and Azure DevOps Run 20261227.4;
  speech says "brief's Azure DevOps build pipeline is also green, via a SHA-1
  mirror"; word count 782; 4:55 map unchanged.
