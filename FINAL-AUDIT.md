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
  `dev/tmp/` (gitignored), `demo-assets/` (licensed demo photos + screenshots).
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
  - Latest verified CI at audit: **`51966521043`** (`553851b`) — build/tests,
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

## 2. Verdict per criterion

### Implementation 35% — **strong 70–79; 80+ arguable, not automatic**

Met: complete native 5-CRUD lifecycle with ETag/If-Match/412, allowlist,
compensation, skip-missing, RAI pagination; multi-event/statuses/search/select/
grid-list; upload→auto-inspect→edit→translate→insights→QnA→Review→DIPS shown
live; 24-check E2E + 23-check walkthrough; real download; focus trap/inert,
English-only custom file picker, toast/status cleanup; responsive; docs/teach
material. Innovation: QnA RIPS canonical verification, single Review delete
dialog, persistent download fallback cards, no-match/related Ask UX, race fix.

Deviations from “exceptional … all components expertly integrated”:
- No authentication/RBAC/ownership; client view is **UI-only**; API is
  capability URLs (CW1 excluded identity; Entra blocked — boundary, not hidden).
- Demo photos (59 licensed Unsplash; 8 conference authors unresolved); not
  client work.
- Functions deploy manually; no staging/approval/rollback; no full IaC.
- No server-side binary/malware validation; direct IUPS can bypass UI checks;
  no events/retention/consent/erasure/audit entity; no idempotency/outbox.
- Scale only bounded probe (cold c6/60 = 58/60 with 2 RAI timeouts); no soak.

**Position:** very strong “detailed/highly effective” 70–79 work; the breadth of
integration + evidence + teachable docs can credibly compete for 80+, but a
strict marker can withhold “exceptional/flawless” on the production gaps.

### Use of Azure Resources 35% — **70–79 strong; 80+ NOT fully met**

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

**Position:** broad, genuinely integrated Azure use with real causal chains and
strong evidence — the main differentiator — but “flawless deployment” is the
descriptor most likely to keep Azure at 70–79 rather than 80+.

### Advanced Features 20% — **70–79 → 80+ borderline; video-dependent**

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

**Position:** strongest differentiator and now deep enough to plausibly reach
80+ **if the video makes the integration and why/value explicit**; not
automatic. Teacher focus on Advanced means video execution decides this band.

### Video Quality 10% — **NOT MET (absent)**

- The only required submission is the video. **No video exists** → currently
  not submittable; cannot earn any 80+ or 70–79 video marks.
- Readiness: `VIDEO-SCRIPT.md` 740 spoken words / 4:55 target; Advanced 62s
  (2:46–3:48) labelled #1–#4 + integration sentence; Review delete dialog in
  main flow (3:19–3:46); 24-check E2E line; `ADVANCED-FEATURES.md` quality
  dossier; `VIDEO-RUNBOOK.md` exact clicks/cut list; `VIDEO-CAPTION-PLAN.md`
  captions/labels; `VISUAL-REVIEW.md`; 12 refreshed screenshots.
- Execution risks: 4:55 at ~148 wpm with actions is tight; over 5:00 = 10–20%
  penalty; must show face, true AI acknowledgment, actual Azure resources, all
  CRUD/URIs, advanced, limitations, and stay structured to be “publishable”.
  Any stale run ID or overclaim hurts.

## 3. Overall verdict

**No — the project does not currently satisfy the full highest-band standard.**
The engineering is strong and audited: Implementation and Advanced can credibly
argue 80+-adjacent quality; Azure is broad but not “flawless deployment”; the
Video (10%) is absent and is the only submission. Current state is **not
submittable**; with a clean, rehearsed 4:55 video, the calibrated estimate is
**~78–84 (80+ plausible, not secured)**; strict markers on “flawless/masterful”
or a rushed video → **72–79**.

**Highest-leverage remaining action is recording the video, not more code.**
If extra time: rehearse timings twice, record 2 takes, inspect playback against
`VIDEO-CAPTION-PLAN.md`, verify latest Actions run ID before showing it, and
state the boundaries (no login/RBAC; client view UI-only; demo photos; manual
backend deploy; no server-side binary validation; no retention/DR/certified
scale; curated QnA; Review scope). Do not claim “flawless”, “secure client
link”, “generative QnA” or “production scale”.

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
2. Rehearse 4:55; watch overrun; face/AI acknowledgment; captions/labels.
3. Verify latest green Actions run ID and baseline immediately before record.
4. Optional (not needed for 80+): real own photos, identity/RBAC, backend CI,
   IaC/staging, server-side validation, retention/events, scale/DR — all are
   larger scope and cannot be responsibly added before recording.
