# Advanced features — quality dossier & talk track

Status: **2026-12-26**. Teacher guidance: Advanced is 20% in the rubric but is a
key lens for **quality tier / expert integration**. This dossier is the source
for the 62-second Advanced block in `VIDEO-SCRIPT.md` and the answer to
“show me how these are integrated, not just demoed”.

## 1. The four features as one quality layer

| # | Feature | Azure service / Function | What it does | Integration point in the core flow | Why it adds value | Defensive design / test | Honest limit |
|---|---|---|---|---|---|---|---|
| 1 | **JPEG Inspector** | Azure Function `inspect` | HEAD + range GET of original Blob; JPEG SOF parser returns width/height/size/contentType | **Automatic after IUPS upload**, persists via UIPS (ETag); manual `Inspect image`; QnA `Inspect image now`; dimensions drive hero `inspected`, detail meta and QnA placeholders | Real metadata instead of trusting browser; enables correct “original vs preview” and size/dimension help; closes upload→Blob→inspect→Cosmos loop | Missing/bad JPEG → auto-inspect fallback; manual retry; UIPS If-Match; E2E 320×200 auto-inspect; unit test | Browser still accepts MIME/size; IUPS direct call not binary-validated; malformed JPEG not quarantined |
| 2 | **Translator** | Azure Function `translate` → **Azure AI Translator** | Server-side caption translation; `cy` Welsh / `ga` Irish / `fr` French / `es` Spanish; resource `frameharbour-translator-20261120` (TextTranslation, eastasia), v3 global endpoint `https://api.cognitive.microsofttranslator.com`, region `eastasia`, key Key Vault ref (`translator-key`) | Detail **Translate caption**; result fills caption field; user must **Save** to persist via UIPS; QnA `Translate caption` action calls same path | Multilingual client captions with no translator key in browser; demonstrates a real Azure AI service integrated into the caption lifecycle | Key Vault + MI; non-empty caption guard; errors don't write Cosmos; E2E Irish live; unit test; Key Vault refs | 4 languages, no batch, not auto-saved; Function anonymous |
| 3 | **Language insights** | Azure Function `insights` → **Azure AI Language** | Key phrases + sentiment/confidence for caption; UI pill shows label + rounded confidence (e.g. `neutral · 93% confidence`) | Detail **Analyze caption**; chips are clickable and filter gallery via search; QnA `Analyze caption now` | Turns captions into searchable topics and gives photographers sentiment feedback; connects AI output to browsing/search | English language; empty-caption guard; chips only, no DB write; E2E chips `golden aisle lights`, `Demo`, `dusk`; live neutral sentiment; unit test | English-leaning; sentiment may be neutral/low-confidence; analysis not stored |
| 4 | **Contextual Custom QnA** | Azure Function `qna` → **Azure AI Language + Azure AI Search**; 20 curated pairs (14 platform + 6 Photo help) | Selects FAQ answer, fills selected-photo metadata, offers task actions; **server re-reads asset via RIPS** | Photo help inside lightbox; context chip; chips for Download/Edit/Translate/Inspect/Delete impact; actions call real task paths; client view suppresses mutating actions; RIPS verification makes metadata canonical | Self-service help tied to the selected asset and the task the user is trying to do; strongest “expert integration” evidence: AI answer + canonical asset + action + role boundary | RIPS re-read with `id`+`eventID`; forged context ignored (`verified:true`); fallback `verified:false` if RIPS unavailable; 20 pairs + no-match default; placeholder fallback; Review delete never deletes; delete impact wording; E2E + unit; 1.0 runtime confidence | Curated FAQ, not generative; context is verified for asset metadata but not user identity; client view is UI-only; Functions anonymous; RIPS fallback unverified |

## 2. Causal chains to say out loud (the “expert” part)

1. **Inspector closes the upload loop**  
   `IUPS → original Blob → inspect Function (HTTP/range → JPEG SOF) → UIPS If-Match → Cosmos dimensions → hero/detail/QnA.`  
   The advanced feature is not a side utility; it changes stored metadata and the user interface.

2. **Translator + Insights operate on the same caption field**  
   `caption → Translate (Azure AI Translator) → caption field → Save (UIPS)`  
   `caption → Analyze (Azure AI Language) → key phrases → click chip → gallery search`.  
   Both are server-side Functions with Key Vault-backed credentials; neither silently persists data.

3. **QnA is the orchestration point**  
   `selected asset id/eventID → RIPS canonical read → QnA answer with placeholders filled → task action →
   (download / edit focus / translate / inspect / analyze / review-delete)`  
   A slow RIPS response can never overwrite an edited caption/interaction (`detailFormEdited()` race fix).  
   Client view keeps read-only help and removes mutating actions.

4. **Secrets and operations wrap all four**  
   `Function App system-assigned MI → Key Vault access policy → Key Vault references:
   TRANSLATOR_KEY, LANGUAGE_KEY, QNA_KEY, RIPS_GET_URL`; logs → Log Analytics; Function 5xx/latency/KQL alerts; E2E + unit tests.

## 3. Evidence map (all live)

| Feature | Runtime proof | Automated proof |
|---|---|---|
| Inspector | upload fixture → detail shows 320×200; live `51-aisle-lights.jpg` 2400×3600 | E2E auto-inspect; earlier manual Inspect + QnA `Inspect image now`; `functions.test` parser; cloud contract |
| Translator | `Demo · golden aisle lights glowing at dusk` → `Taispeántas · Soilse an aisle órga ag lonrú ag luí na gréine` (Irish) or Welsh `Goleuadau eil aur yn tywynnu wrth iddi nosi` | E2E Translator (Irish, form-only, Save-to-persist); `translator.test`; live 200 across cy/ga/fr/es |
| Language insights | caption → `["golden aisle lights","Demo","dusk"]`, sentiment neutral | E2E chips; live runtime; `insights.test` |
| QnA | 20 pairs, confidence 1.0; `51-aisle-lights` answer 2400×3600, 2.4 MB; forged context → canonical RIPS; meta `asset verified via RIPS`; related questions; no-match suggestions + contact; actions; client read-only | E2E contextual QnA + forged-context rejection + Review delete + Ask no-match UX + client gating; `qna.test` incl. server-verification mock; runtime deployment |

E2E is currently **24 checks** (`E2E PASS — 24 checks`); it covers all four
advanced features at the UI/API boundary, plus axe (0 WCAG A/AA), Ask related /
no-match / contact UX, Review delete safety, UI-language hygiene, temp CRUD
cleanup and browser hygiene. Local tests now include `tests/ui-language.test.mjs`.

## 4. Why this is a quality-tier differentiator (not a checklist)

Typical CW2 submissions may show 1–2 standalone Functions. Our case for
**expert integration**:

1. **Every feature is on the same asset lifecycle** — Inspector auto-runs on
   upload and writes via UIPS; Translator/Insights work on the same caption;
   QnA fills canonical metadata and links to real tasks.
2. **The AI is grounded and bounded** — curated Custom QnA + confidence/no-match
   default; QnA re-reads the asset through RIPS instead of trusting browser
   context; placeholders get fallbacks; no generative hallucination claim.
3. **Security/role boundary** — keys in Key Vault behind MI; client view
   suppresses mutating QnA actions; delete help never deletes; Actions call the
   existing core paths rather than a parallel side system.
4. **Defensive engineering** — RIPS fallback (`verified:false`), late-RIPS edit
   race fix, unit tests for forged context, E2E for all four, browser hygiene.
5. **Operational proof** — Function logs → Log Analytics; 8 alerts; CI auto-deploy
   + health + E2E + reconciliation; no secret in browser for AI services.

## 5. 62-second Advanced talk track (matches `VIDEO-SCRIPT.md`)

- **2:46–2:56 — First, the Inspector** (Advanced #1): “The width and height came
  from the Function parsing the JPEG automatically after upload; Inspect image
  re-runs it and saves through UIPS.”
- **2:56–3:07 — Second, Translator** (Advanced #2): show Welsh/Irish/French/Spanish
  options; translate; “server-side Azure AI Translator through a Function; key
  never reaches the browser; Save persists through UIPS.”
- **3:07–3:19 — Third, Language insights** (Advanced #3): analyze; chips; click
  filter; “key phrases and sentiment; chips drive gallery search; sentiment is
  neutral at 93% confidence.”
- **3:19–3:46 — Fourth, Custom QnA** (Advanced #4): Download answer filled; meta
  `asset verified via RIPS`; show Edit action; **Delete impact → Review delete**
  (review dialog; Cancel keeps photo; only Delete permanently calls DIPS);
  preview client view; read-only note; “20 curated pairs, not generative —
  deterministic and testable”; “the rule I’d teach: never trust browser context —
  RIPS re-read, verified only on id+event match; forged context ignored.”
- **3:46–3:50 — Integration sentence:** “So this isn’t four separate demos:
  Inspector feeds metadata, insights feed search, QnA triggers real tasks. The
  value is one asset journey from upload to safe deletion — and the reusable
  rule is RIPS-verified metadata plus testable, curated help.”

**Do not claim:** generative QnA; batch translation; 100% context trust; secure
client view/identity; all production roadmap done. Do say: curated, server-verified
asset metadata, fallback, E2E/unit evidence, Key Vault/MI.

## 6. If there is extra time (only after recording is safe)

- Optional 4s: ask an off-topic question in Photo help → default no-match answer.
- Optional 3s: show Translator dropdown has 4 languages (don’t translate all).
- Do **not** add a 5th advanced feature or rewrite QnA to generative; that would
  add risk/complexity and dilute the video.


## 7. Ask UX refinement & Review delete (2026-12-26)

### Ask UX (both Photo help and Gallery help)

- **Related questions** after every matched answer come from the QnA service's
  alternative `questions`; clicking fills the input and asks again (tested live:
  `How can I save this selected photo?`, `Download this photo`, …).
- **No-match fallback** is a normal, non-alarming state: amber notice, default
  answer, three suggested questions (filtered to what is visible in that view)
  and a real `Email the photographer` mailto link. No task action is rendered.
- **Suggested questions** are labelled explicitly above chips; chips are
  filtered to visible/admin vs client scope.
- **Loading / double-submit**: button changes to `Asking…` and is disabled;
  Enter submits; guard ignores duplicate submits; previous answer is cleared
  on a failed request rather than left stale. Error message is inline.
- **Accessibility**: answer regions are `aria-live="polite"` with accessible
  names (`Photo help answer`, `Gallery help answer`); inputs have labels,
  `enterkeyhint`, and `aria-describedby`; focus moves to the input on an empty
  submit. Axe admin + client view remain 0 WCAG A/AA violations.
- **Copy**: Gallery help now says 20 curated pairs; Photo help says metadata is
  verified through RIPS; no Chinese prompts/log text (runtime audit + E2E).
- **Visual**: detail eyebrow letter-spacing reduced from 2px to 0.6px (and
  access labels/event switch tightened) so words such as `ASSET DETAIL` and
  `PHOTO HELP · CONTEXTUAL QNA` read as words; `Ask` button has a stable min
  width so `Asking…` does not jump.

### Contact fallback — "Email the photographer" never fails silently

- Root cause: plain `mailto:` links depend on an OS default mail app; machines
  without one show no reaction at all.
- All three contact entry points (Photo help no-match link, Access & privacy
  `Email the photographer`, footer `Contact`) still carry a real `mailto:` href
  (right-click/no-JS fallback) but JS intercepts click and opens a visible
  **Contact dialog**: configured email in a selectable readonly field,
  `Copy email address`, `Open email app` (real mailto, prefilled subject/body),
  `Close`.
- Photo-help no-match opens with subject `FrameHarbour photo help request` and
  body including the typed question + photo name; Access/footer use
  `FrameHarbour access request`.
- Copy uses Clipboard API → legacy fallback → selects the email field and shows
  `press Ctrl+C` guidance + toast. `Open email app` click shows visible status
  `Opening your email app…` before the mailto attempt.
- Closing the dialog returns to the open photo lightbox; Esc closes dialog first.
- E2E (inside `Ask no-match UX`, count stays 20) verifies dialog opens from
  no-match + Access button, email value, prefilled subjects, copy feedback,
  close returns to lightbox.

### Review delete — what "Review" means

There is **no content-moderation/approval workflow** in FrameHarbour. "Review"
is now a single, conventional **review-before-delete step** — not a second
Delete button:

1. The detail actions row has **one** `Delete` button. Clicking it, **or** the
   QnA `Delete impact` answer's `Review delete` action, opens the **Review
   delete** dialog (`#deleteModal`).
2. The dialog names the photo and metadata, lists exactly what is removed
   (original JPEG Blob, 720px preview Blob, Cosmos metadata record), and warns
   **This cannot be undone — no undo or recycle bin**.
3. Dialog actions: **Cancel** and **Delete permanently**. Cancel / × / Esc /
   shade closes the dialog and shows toast `Review closed — nothing was
   deleted`; the detail lightbox remains open and count stays 51.
4. **Only `Delete permanently` calls DIPS**; it shows `Deleting…`, closes both
   dialogs on success, toasts `Asset deleted`, and refreshes the gallery. Error
   stays inline in the dialog with the button re-enabled.
5. No native `window.confirm` anymore (the review dialog replaces it); it is a
   custom accessible modal with focus trap/inert background.
6. Client view hides the Delete button and QnA mutating actions; dialog stays
   closed.
7. E2E (`Review delete (review dialog)`) asserts single Delete entry, impact
   text, Cancel/no-delete, QnA action opens same dialog, and temp delete works
   through the dialog; `accessibility Review delete dialog` = 0 WCAG A/AA.
   It is not an approval/undo/recycle-bin feature.
8. **Video:** main Advanced #4 (3:19–3:46) shows `Delete impact → Review delete
   → dialog → Cancel`; spoken line: "nothing is deleted until Delete
   permanently."

**Superseded:** an earlier experiment added a separate `Review delete` button
beside Delete; two Delete-labelled controls confused first-time users, so the
button was removed in favour of this single-entry review dialog.

## 8. Download feedback & question-chip clarity (2026-12-26)

User reported "Download only gives text feedback, no real download feedback".
Diagnosis:
1. `Download this photo` was a **question chip**, not a download action; it only
   asked QnA and returned instructions + the real `Download original` action.
   Renamed to **`How do I download?`** so it is visibly a question.
2. Inside the lightbox, `.toast-area` had z-index 50 while `.modal` had z-index
   100, so toast feedback could render behind the modal. Raised to 210.
3. Added a persistent **download card** (`#downloadCenter`):
   - on click: `Preparing download…` → streamed progress `Downloading … 1.2 / 2.4 MB`
     via `Response.body.getReader()` (Content-Length/asset size) → card stays
     `done`: `Download triggered — 2.4 MB ready. Check your browser Downloads; if
     no file appears, use Download file.`;
   - auto-triggered blob download (anchor with `download=filename`), blob URL
     kept alive 120s;
   - manual **`Download file`** fallback link (user-gesture download), plus
     **`Dismiss`**; max 3 cards; `role=status` live region;
   - failure: card shows error + `Open original` fallback; `.catch` toast visible
     above modal;
   - used by QnA `Download original` (admin + client), grid `Save`, and
     `Download selected`; summary toasts say "Download triggered", not "Saved".
4. Real-mouse CDP verification: `Page.downloadWillBegin` +
   `downloadProgress completed`; file `51-aisle-lights.jpg` saved at
   **2,508,008 bytes**; card visible with manual blob link. E2E adds
   `Download original feedback` check → **24 checks**; card/links/dismiss
   verified. Screenshot `../demo-assets/download-card-v1.png`.

Limits: browser download policy can still block automatic downloads (multiple
files); the persistent card + manual `Download file` link is the guarantee, and
JS cannot know whether the OS saved the file — the card reports fetched bytes and
"Download triggered", not a fabricated "saved to disk".


## 9. Post-review polish (2026-12-26, later)

- **Review delete UX corrected:** the duplicate `#reviewDeleteBtn` beside Delete was
  removed; there is one Delete button, which opens the Review delete dialog (and
  the QnA `Review delete` action opens the same dialog). E2E verifies dialog,
  Cancel, QnA path, single entry and client hiding.
- **Modal layers:** background `main`/`.site-header`/`.site-footer` become `inert`
  while any modal is open; lower modals become inert when a contact dialog is
  on top; focus is restored on close. E2E asserts inert + focus wrap; axe scan
  added for the detail modal (0 WCAG A/AA violations).
- **AI insights confidence:** pill now shows `Sentiment: neutral · 93% confidence`
  using the Azure `confidenceScores`; E2E asserts the confidence text.
- **Mobile navigation:** at ≤860px the header wraps and `Gallery / Upload /
  Access / Help` is visible as a row (previously hidden); 390px check shows no
  horizontal overflow. Screenshot `review-mobile-main-v2.png`.
- E2E now **24 checks**; review report updated.


### Review delete dialog correction (2026-12-26, later)

User feedback: two Delete-labelled controls (`Review delete` + `Delete`) on the
detail page were confusing. Fixed by removing the extra button and making
**Review delete** a proper dialog step:

- Detail actions: `Save · Inspect image · Delete` (only one Delete).
- `Delete` or QnA `Review delete` → `#deleteModal`: file/meta, impact list,
  irreversibility warning, `Cancel`, `Delete permanently`.
- Only `Delete permanently` calls DIPS; Cancel/×/Esc/shade keeps photo; toast
  `Review closed — nothing was deleted`.
- No native `window.confirm`; focus/inert handling inherited from modal layers;
  axe `Review delete dialog` 0 violations; E2E **24 checks**; screenshot
  `../demo-assets/review-delete-dialog-v1.png`.
