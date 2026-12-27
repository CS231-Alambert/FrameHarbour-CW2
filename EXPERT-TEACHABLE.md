# How to make “expert-level value & teachable” concrete

You said you don't know what the rubric means by “advanced features integrated at
an expert level, adding significant value, teachable” and can only iterate by
aesthetic/experience. That instinct is valid — the two-Delete-button problem,
silent download feedback, no-match dead end and ask-ux issues were **found by your
own experience**, not by the rubric. This note translates those experiences into
the exact language/evidence a marker can recognise. It is **not** about saying
“expert” more often; it is about showing the design rule, failure path, proof,
transfer and boundary.

## 1. Demystify the three phrases

| Rubric phrase | What it is NOT | What a marker can actually observe |
|---|---|---|
| **expert level** | “used more Azure services”, “called an LLM”, “claimed expert” | You explain **why this design over the obvious alternative**; you handle the hard edge cases (forged browser context, RIPS down, stale RIPS response overwriting an edit, no-match, multi-download policy); you make failure visible (`verified:false`, fallback, Cancel keeps photo) instead of faking success |
| **adding significant value** | feature count, “AI-powered”, fake metrics | One real user journey gets better end-to-end: upload → accurate metadata → multilingual caption → searchable topics → contextual help that **actually triggers the task** → safe deletion. You name who benefits and what manual step/risk is removed |
| **teachable** | docs count, long list of features | A reusable rule someone else could copy: “Never trust browser-supplied asset metadata for an AI answer — re-read via RIPS, use canonical fields, set verified only on id+event match.” Plus tests/evidence showing the rule holds, honest failure fallback, and what you'd change for another archive |

**Do not say**: “this is expert-level”, “amazing”, “flawless”, “fully production
ready”, “secure client portal”, “generative QnA”, “AI understands the image” (Insights
is text analysis only), “server-side malware validation”. Let evidence imply it.

## 2. The 5-beat template (use it for each feature, or at least QnA/Review)

1. **Problem / constraint** — what would go wrong naively?
2. **Design rule** — what did you decide, and why?
3. **Failure path** — what happens when the dependency is absent/wrong?
4. **Proof** — how do you know it works? (live result + E2E/unit/forged test)
5. **Transfer / boundary** — what would someone reuse, and what is deliberately out of scope?

### Applied to the four features

| Feature | Problem | Design rule (say this) | Failure path | Proof | Transfer / boundary |
|---|---|---|---|---|---|
| **Inspector** | Browser-supplied dimensions are a claim, not truth | Real metadata is parsed server-side from the JPEG header **after upload** and written via UIPS | Invalid/non-JPEG bytes → `width/height:null`, never invented dims; manual re-Inspect | 320×200 auto-inspect fixture; live 2400×3600; E2E | The rule “derive metadata at the service boundary, persist it once” transfers; not malware scanning |
| **Translator** | Caption translation needs a real AI service without exposing keys | Server-side Function calls Azure AI Translator v3 (East Asia, key in Key Vault via MI); result goes into the editor, **Save persists** | Missing key → 400, never canned text; live 200 only | Live Irish response; E2E Irish + Save; 4 languages | One caption at a time; no batch; `4` languages; don't show base as webpage |
| **Insights** | Captions are opaque text; users need ways to browse | Two Azure AI Language calls in parallel: key phrases + sentiment with confidence; chips become gallery search | Empty caption blocked; service error reported; no result persisted | Live `neutral · 93% confidence`, chips `golden aisle lights`/`Demo`/`dusk`; E2E; unit | Text understanding, **not image vision**; English-leaning; no auto caption rewrite |
| **QnA** | Generic FAQ can't answer with the selected photo or complete the task | **Rule I'd teach:** never trust browser context — Function re-reads asset via RIPS; canonical metadata only on id+event match; verified only then; 20 curated pairs (not generative) so help is deterministic/testable; actions call the real task | RIPS down/mismatch → `verified:false`, sanitized fallback; no match → suggestions + contact; Review cancel keeps photo | Forged-context E2E ignored; `asset verified via RIPS`; related/no-match E2E; unit verified-context; 23-check walkthrough | Transfer rule to another archive; curated/non-generative; client view is UI-only; Functions anonymous capability |
| **Review delete** | Destructive action is where users make irreversible mistakes | One Delete entry → **Review delete** dialog (target, impact list, cannot be undone, Cancel / Delete permanently); only final action calls DIPS | Cancel/×/Esc → toast `nothing was deleted`, photo stays; no native confirm; client view hides it | E2E Cancel + QnA path + temp delete + axe 0 | Not moderation/approval/undo; reusable review-before-destructive pattern |
| **UX iterations** | Your aesthetic/experience found: two Delete buttons, download only toast, no-match dead end, stale statuses, Chinese native file button | Each fix encodes a rule: one destructive entry; persistent download card + manual fallback; always a next step on no-match; clear stale state; English custom picker | Manual fallback when auto-download blocked; copy-email fallback if no mail client; error/inline status | Real-mouse download 2,508,008 B; screenshots; E2E 24; walkthrough 23 | These are **expert-level evidence** — not decoration |

## 3. Ready-to-say Advanced 62s (updated in `VIDEO-SCRIPT.md`)

The script now makes the rule/value/teachability explicit; timing map ends at 4:55, **aim 4:45–4:50**.
Key lines to internalise (not read robotically):

- QnA: *“20 curated pairs, **not generative — deterministic and testable**. The
  **rule I'd teach**: never trust browser context — the Function re-reads the
  asset via RIPS and marks it verified only on an id and event match; forged
  context is ignored. Delete impact opens the Review dialog; Cancel keeps the
  photo. Client view suppresses mutations — presentation only, not
  authorisation.”*
- Integration: *“So this is not four separate demos: Inspector feeds metadata,
  insights feed search, QnA triggers real tasks. The **value is one asset
  journey** from upload to safe deletion — and the **reusable rule** is
  RIPS-verified metadata plus testable, curated help.”*

These sentences answer the marker’s implicit questions: **What was hard? What
rule did you apply? What happens on failure? How do you know? What can I reuse?
What is out of scope?**

## 4. “Teachable” on screen — what to show while saying it

- QnA answer + meta line: `asset verified via RIPS` (proves canonical read).
- Crossed-out/forged context? Not in video; the E2E `QnA server-side context
  verification` line is evidence; say “forged context is ignored”.
- Review dialog: target + impact list + Cancel/Delete permanently; click Cancel
  and show toast `nothing was deleted` / count stays 51.
- CI run: 24 checks; E2E step green; reconciliation green.
- A short code glimpse (optional): `functions/qna/index.js` `verifyContext` or
  `js/app.js` `confirmDeleteAsset`; no need to scroll long code.
- State the failure fallback **before** someone asks: RIPS unavailable →
  `verified:false` (not pretending verified); download auto blocked → manual
  `Download file`; no mail app → copy address/contact dialog.

## 5. How to know you hit “expert/value/teachable” (marker's 5 questions)

After watching the 62s Advanced block (and the rest), a marker should be able to
answer:

1. **What fails naively?** Browser could forge metadata; RIPS could be down; a slow
   RIPS response could overwrite an edit; delete is irreversible; help can miss.
2. **What rule did you adopt?** Re-read via RIPS + canonical only on id/event
   match + `verified` flag; single review-before-delete; curated/testable QnA;
   failure-visible fallbacks.
3. **What is the proof?** 24-check E2E (incl. forged context, Review, Ask, download),
   23-check real walkthrough, unit tests, axe 0; live results.
4. **What's the value?** One asset journey without leaving the asset; accurate
   metadata, multilingual caption, searchable topics, help that completes tasks,
   safe deletion.
5. **What's reusable, and what's out of scope?** Transfer the RIPS-verified /
   curated-help / review-dialog patterns to another archive; curated not
   generative, 4 languages no batch, Insights English, client view UI-only,
   Functions anonymous, no identity/retention/DR/scale — roadmap, not claims.

If those five are clear, you don't need to say “expert”. The rubric descriptor is
the marker's inference from them.

## 5a. History as a design-rule example (Option A, 2026-12-27)

Classmate feedback asked for audit/versions; we implemented a **read-only
activity trail** inside the same asset detail, not a fake security audit.

- **Problem:** users want to see what changed/variants; but without identity
  “who” is not verifiable and restore would contradict “Delete permanently”.
- **Design rule:** version/time/diff are server-owned; actor + snapshots are
  honestly marked **claimed**; only admin detail shows History; client view hides
  it (UI-only); read-only/no restore; delete stays permanent.
- **Proof:** `v1 Uploaded → v2 Inspector metadata → v3 Edited → v4 Status
  changed → v5 Deleted`; E2E 28 checks; activity unit test; axe 0.
- **Say:** “History is an activity trail, not a security audit: server versions
  and time, actor self-reported—no login—admin-only, read-only, no restore.”
- **Transfer:** event-sourced trail pattern; future identity would turn claimed
  actor into verified actor and enforce visibility server-side.

## 6. Why your “aesthetic/experience iteration” is not a weakness

- You found **two Delete-labelled controls** confusing → now one Delete + Review
  dialog. That is **design judgement**.
- You noticed **download only gave text** → progress card + manual fallback +
  real-mouse verification. That is **feedback-loop engineering**.
- You noticed **no-match dead end** → suggestions + contact dialog + deterministic
  fallback. That is **graceful degradation**.
- You noticed **Chinese native file button** → custom English file picker. That is
  **attention to user context**.
- These are exactly what “expert level / significant value / teachable” looks
  like when told as rules + evidence. Keep iterating by taste — just attach the
  **why + test + boundary** when you present it.

## 7. Bottom line

- **80+ Advanced is not “4 features” vs “5 features”;** it is whether the marker
  sees **expert design rules, failure handling, verified evidence, real value and
  transferable lessons**.
- You already have the substance. The only extra work now is **replacing the few
  descriptive sentences in the 62s block with the rule/value/teachable lines**
  above and rehearsing until they sound natural.
- **Do not add a fifth feature** (`ADVANCED-FEATURES.md` §6 already says so).
  Spend the remaining effort on the video delivery: clean audio, steady pacing,
  the QnA/Review clicks, and honest limits.
