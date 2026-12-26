# FrameHarbour CW2 — system review

Date: **2026-12-26**. Reviewer: implementation agent (self-review; not an
independent marker). Scope: live static site + Azure backend, admin/client
flows, four advanced features, Ask/contact/download/Review UX, accessibility,
mobile layout, tests/CI and documentation claims.

## 1. How the review was done

- Read key paths: `js/app.js`, `index.html`, `css/styles.css`, all four
  Functions, FAQ, E2E/health scripts, workflow, rubric/evidence docs.
- Ran live **cloud health** (read-only) — PASS.
- Ran **local test suite** (`npm run test:local`, includes UI-language audit,
  unit mocks, smoke) — PASS.
- Ran **live Chrome-CDP E2E** — `E2E PASS — 24 checks` (after this review's
  focus-trap fix; was 21 before).
- Real-mouse CDP download test: `Page.downloadWillBegin` + progress completed;
  `51-aisle-lights.jpg` saved at 2,508,008 B.
- Manual axe-core 4.10.2 scans (WCAG 2 A/AA tags) on **additional states** not
  covered by CI E2E: admin gallery, detail modal, detail after QnA, detail with
  download card, contact dialog → **0 violations**; incomplete items flagged
  for manual review (`aria-prohibited-attr`, `color-contrast`).
- Mobile layout reviewed at ~413 px (emulated 390×844): main, detail — no
  horizontal overflow; detail stacks to one column; screenshots
  `../demo-assets/review-mobile-main.png`, `review-mobile-detail.png`.
- Keyboard check: Tab/Shift+Tab from the modal escaped to the footer/body →
  **fixed** with a focus trap; E2E now checks wrap both ways.

## 2. Verified working

| Area | Evidence |
|---|---|
| Five native CRUD workflows + ETag/If-Match/412 + UIPS/DIPS/RIPS/RAI guards | cloud health PASS; prior cloud logic tests; live E2E temp upload→auto-inspect→edit→delete→48/2/1 restore |
| Multi-event (`evt-cw2-demo` 51; `evt-cw2-conference` 8), status tabs 48/2/1 & 7/1/0, search, pagination | E2E PASS; live screenshots |
| Inspector auto/manual + canonical metadata | E2E 320×200 fixture; live 2400×3600 2.4 MB; QnA canonical assertions |
| Translator (Welsh/Irish/French/Spanish) | live 200 across languages; E2E Irish; FAQ pairs 4/17 updated; 20-pair QnA redeployed |
| Language insights | live 200; key phrases `golden aisle lights`, `Demo`, `dusk`; UI `neutral · 93% confidence`; E2E |
| Custom QnA + RIPS verification | forged context ignored; canonical context; 20 curated pairs; E2E direct forged test + contextual actions |
| Ask UX | related questions, no-match suggestions + contact, loading/guard, aria-live; E2E; axe 0 violations |
| Review delete | single `Delete` button + QnA `Review delete` both open **Review delete dialog** (photo/meta, impact list, cannot be undone, Cancel / Delete permanently); only Delete permanently calls DIPS; Cancel keeps 51; axe dialog 0; E2E; in main video script |
| Contact fallback | dialog from no-match/Access/footer; selectable email; copy feedback + fallback; mailto prefilled; E2E |
| Download feedback | persistent card with streamed bytes/done state/manual blob link; real file saved; E2E 24 |
| Accessibility | CI axe admin/detail/client 0 WCAG A/AA; manual extra states 0; focus trap + inert background; 24 checks |
| Security of AI keys | 4 Key Vault refs via MI (`translator-key`, `language-key`, `qna-key`, `rips-url`); no raw keys in browser |
| Observability/budget | Log Analytics/KQL, 8 alerts, budget, uptime workflow, CI reconciliation — configured/verified where possible; test email blocked, currency unverified |
| No Chinese UI/log copy | runtime audit test + E2E body check; only planning docs/chat are Chinese |

## 3. Findings (by severity)

### P0 — submission risk (not code)

1. **No video recorded yet.** The only submission is a ≤5 min video; current
   state is not submittable without it. Deadline Wed 6 Jan 2027, 12:00 noon.
   - Mitigation: record from `VIDEO-RUNBOOK.md` aiming 4:45–4:50 (script map to 4:55 ceiling; hard stop 5:00); use
     `VIDEO-SCRIPT.md` (4:45–4:50 target, 743 words, Advanced 62s, Review delete now main);
     captions/labels per `VIDEO-CAPTION-PLAN.md`.
2. **Review was only optional in the previous video plan.** The system exposed
   it only as a QnA action under `Delete impact`.
   - **Fixed in plan + UI (then refined):** main Advanced #4 shows `Delete impact →
     Review delete → Review delete dialog → Cancel` at 3:19–3:46. A duplicate
     `Review delete` button beside Delete was removed after user feedback; the
     single Delete button and QnA action both open the same review dialog. Only
     `Delete permanently` calls DIPS.

### P1 — known product boundaries (documented, not hidden; do not overclaim)

3. **No authentication, roles, or ownership.** Client view is UI presentation
   only; API trigger URLs are capability credentials; anyone with them can call
   the gallery API. CW1 scope excluded identity; Entra app registration/OIDC
   blocked by tenant; `userID/userName` are configured metadata, not identity.
   `?view=client` is not a secure read-only link. Do not present as production
   auth or claim "secure private client access".
4. **Demo content.** 59 licensed Unsplash photos (51 wedding + 8 conference),
   `Demo ·` captions; 8 conference authors unresolved in local SOURCES/manifest.
   Disclose as demonstration content, not client work.
5. **Deployment is not fully automated end-to-end.** Static `$web` auto-deploys
   via GitHub Actions; Functions are manual `infra/deploy-functions.ps1` (host-
   first zip) because Kudu creds 401 and OIDC is blocked. No staging/approval/
   one-click rollback; no IaC. Manual deploy is documented; CI does not deploy
   backend.
6. **Server-side upload/binary validation is incomplete.** Browser checks type/
   size; `inspect` parses JPEG after upload; direct IUPS calls can bypass the
   UI; no malware scan/quarantine; malformed JPEG not rejected. Inspector's
   Function-level bounds/guards exist, but do not call it "server-side malware/
   binary validation".
7. **Events/retention/consent/erasure/audit are not modelled** beyond the
   two-event partition key; no retention policy, no consent/erasure workflow,
   no audit trail UI. Documented gap.
8. **Scale is only a bounded probe, not certified capacity.** Warm c3/36 =
   36/36, p50 510 ms, p95 753 ms; cold c6/60 = 58/60 with 2 RAI timeouts;
   no 3,000-asset / 120-client soak. Do not claim production scale.
9. **No malicious-input/security testing, no multi-region/DR/CDN, no SLO/
   on-call.** Availability webtest/alert test email blocked by subscription;
   budget currency unverified; acknowledge if asked.
10. **Review scope is narrow.** There is no content moderation, approval queue,
    reviewer role, undo/recycle bin, or audit log. `Review delete` only focuses/
    highlights Delete and explains impact; actual deletion requires explicit
    Delete → confirm → DIPS. Do not market it as an approval/review workflow.

### P2 — review findings fixed or open

11. **Fixed — modal keyboard focus escaped.** Tab from last control went to
    `<body>`/footer; Shift+Tab from close went to footer Contact. Added focus
    trap for the topmost open modal (`Tab`/`Shift+Tab` wrap), preserving Esc
    order (contact → detail/upload). **Also fixed**: background `main`/header/
    footer and lower modals are now `inert` when a modal is open, so screen
    readers and pointer clicks cannot reach behind it. E2E asserts both; axe
    detail modal scan now in CI. Residual: real screen-reader/keyboard pass
    still manual; no automated axe for contact/download states (manual 0).
12. **Fixed — toast hidden behind modal.** `.toast-area` z-index 50 < `.modal`
    100; raised to 210; download center 220; download cards now provide
    persistent feedback. Residual: automatic multi-file downloads can still be
    blocked by browser policy; cards keep manual `Download file` links.
13. **Fixed — `Download this photo` ambiguity.** It was a QnA question chip;
    renamed `How do I download?`. Actual downloads use `Download original` /
    grid `Save` / `Download selected`, with support for manual fallback.
    JS cannot confirm whether the OS saved the file; card reports fetched bytes
    and "Download triggered", not fake "Saved".
14. **Resolved — Review discoverability & clarity.** First added a second
    `Review delete` button beside Delete, but user review correctly flagged two
    Delete-labelled controls as confusing. **Replaced** with a single `Delete`
    button that opens a `Review delete` confirmation dialog; QnA `Review delete`
    opens the same dialog. Cancel keeps the photo; only `Delete permanently`
    calls DIPS. Client view hides Delete. E2E/axe/video updated. Not moderation/
    approval/undo; scope unchanged.
15. **Resolved (low) — mobile nav.** At ≤860 px the header now wraps and shows
    Gallery/Upload/Access/Help as a row; 390 px check: no horizontal overflow;
    header ~151 px tall. Screenshot `review-mobile-main-v2.png`. Real-device/
    screen-reader testing still not done.
16. **Improved — axe coverage.** CI now scans admin gallery + **detail modal** +
    client view; manual scans covered QnA/download card/contact with 0
    violations. `color-contrast`/`aria-prohibited-attr` remain incomplete items
    for manual review (overlays/disabled controls); contact/download states are
    manual-only. Not a blocker.
17. **Open (low) — docs drift.** Some current docs still cite older CI run IDs
    or historical check counts (EVIDENCE is chronological, by design). Current
    counts updated to 24 checks; video CI slide should show the latest actual
    green run at record time (verify in GitHub Actions before recording).
18. **Open (low) — `aria-live` scope of download cards.** Each card has
    `role=status` + `aria-live`; multiple cards could announce repeatedly. Not
    observed as a failure; manual screen-reader check recommended.

### P3 — polish / observations

19. Ask no-match status is amber (`notice`), suggestions and contact visible;
    no actions; good. Related questions may include `Download this photo`
    (alternative question phrasing) even though the main chip is now
    `How do I download?` — context makes it a question; acceptable.
20. `No strong match` meta concatenates `No strong FAQ match — showing the
    default answer · asset verified via RIPS`; accurate but long on small
    screens; wraps acceptably at ~390 px.
21. Contact dialog does not actually send email (no SMTP/Graph); it offers
    prefilled `mailto` + copy. Access requests are out-of-band; documented.
    A copy failure in headless selects the email and instructs Ctrl+C; real
    clipboard success depends on browser permission (API + fallback in place).
22. Historical EVIDENCE/CW2-STATUS entries intentionally retain older counts
    (e.g., 17/20 checks) as a timeline; current state is 22.

## 4. Rubric lens

| Criterion | Review judgement |
|---|---|
| **Implementation 35%** | Strong core: native 5 Logic Apps, ETag/If-Match/412, allowlists, compensation, multi-event, statuses, client gating, real actions, 24-check E2E. Deductions for no identity, demo data, manual backend deploy, upload validation gap if judged as production system. |
| **Azure 35%** | Strong composition: Blob/Cosmos/Logic Apps/Functions/Translator/Language/Search/Key Vault/MI/Log Analytics/alerts/budget/GitHub Actions; 4 KV refs, MI verified; no staging/DR/availability test; budget currency unverified; alert email untested. |
| **Advanced 20%** | Differentiated: four features on one asset, Inspector auto loop, Translator server-side, Insights clickable search, QnA RIPS-verified canonical metadata + task actions + client gating; Review delete safety; E2E all four + forged context; honest curated/non-generative boundary. |
| **Video 10%** | **Not recorded — critical.** Script now 4:45–4:50 target (timing map to 4:55 ceiling)/743 words; Advanced 62s labeled #1–#4 + Review delete; 24-check E2E line; captions/labels plan; must rehearse and hit ≤5:00 with face + AI acknowledgment. |

## 5. Verdict

**Systemically: CW2-complete, functionally verified, advanced features genuinely
integrated and honestly bounded.** The strongest evidence is the live 24-check
E2E (Inspector auto, Translator, insights, QnA RIPS verification/forgery,
Review delete dialog, Ask no-match/contact, download feedback, axe, temp CRUD) plus
the real-mouse download check and 0-violation axe scans on detail/QnA/contact.

**The biggest risk is not a feature bug anymore — it is the missing video.**
Second is any overclaim in the video/report: no login/roles/secure client link,
no generative QnA, no malware validation, no certified scale, demo photos
disclosed. If the video follows the runbook and keeps the stated boundaries,
this is a strong submission; no further feature work should precede recording.


## 6. Follow-up after user review (2026-12-26, later)

- User flagged two Delete-labelled controls (`Review delete` + `Delete`) on the
  detail page as unfamiliar. **Fixed:** removed `#reviewDeleteBtn`; single
  `Delete` opens `#deleteModal` "Review delete" (file/meta, impact list,
  cannot be undone, Cancel / Delete permanently); QnA `Review delete` opens the
  same dialog. Cancel/×/Esc keeps the photo and toasts `Review closed — nothing
  was deleted`; only Delete permanently calls DIPS. Native `window.confirm`
  removed. E2E **24 checks** (Review dialog + axe + Cancel + temp delete via
  dialog); screenshot `review-delete-dialog-v1.png`.
