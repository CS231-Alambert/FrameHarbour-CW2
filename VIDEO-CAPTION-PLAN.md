# Video caption & on-screen annotation plan

Status: **2026-12-26**. Use with `VIDEO-SCRIPT.md` (4:55) and
`VIDEO-RUNBOOK.md`. Goal: make the video **publishable/teachable** for Video 10%
and make the **Advanced quality layer** instantly visible, without turning the
video into a text-heavy slide deck.

## 1. Principle: three layers, do not mix them

| Layer | Purpose | Where | Rule |
|---|---|---|---|
| **Captions** | Accurate transcription of what you say | Bottom-centre, safe area | 1–2 lines; short; exact meaning; British English; proofread; never add claims you did not say |
| **Feature labels** | Tell the viewer which Advanced feature is on screen | Top-left or lower-third, small consistent pill | Only `Advanced #1–#4` + feature name; 4 moments only |
| **Keyword callouts** | Reinforce one technical fact that is hard to hear | Beside label / small overlay | ≤7 words; only facts already shown/spoken; no paragraphs |

**Do not** put the script itself in the subtitles; **do not** use captions to
introduce new features/numbers not in the audio; **do not** put two languages
(English + another language) on screen — English only, clean and professional.

## 2. Subtitle technical style

- 1920×1080, 25/30 fps; export H.264 MP4.
- Font: Segoe UI / Inter / Arial, semibold, 30–34 px at 1080p; white text on
  70–80% black rounded background (or strong outline); consistent style.
- 1–2 lines, max ~42 characters per line; 2–5 seconds per caption; no stutter
  words; no subtitles that span a cut and hide the next UI action.
- Bottom-centre inside title-safe area; **never cover** the app's form fields,
  QnA answer/actions, URI table, alert names, resource names, or the Person on
  camera's mouth.
- Burned-in subtitles (so any player shows them); keep a `.srt` backup; total
  runtime must stay **≤5:00**.
- Proofread names/terms: **FrameHarbour, Logic Apps, Cosmos DB, Blob Storage,
  Azure AI Translator, Azure AI Language, Azure AI Search, Key Vault,
  Managed Identity, IUPS/RAI/RIPS/UIPS/DIPS, ETag, If-Match, Custom QnA,
  Azure Monitor, Log Analytics, `51-aisle-lights.jpg`, `evt-cw2-conference`**.
- Never caption or show secrets/URLs/keys; if an unavoidable signed URL appears,
  blur it and do not caption it.

## 3. Feature labels & callouts for the 62s Advanced block

Only these four labels + one integration label; keep them small and out of the
way of the UI evidence. All claims are already in the spoken script/evidence.

| Time | Feature label (top-left pill) | Optional keyword callout | Caption focus |
|---|---|---|---|
| 2:46–2:56 | **Advanced #1 — Inspector** | `JPEG → width/height → UIPS` | “First, the Inspector… automatically after upload… 320 by 200… saves through UIPS.” |
| 2:56–3:07 | **Advanced #2 — Translator** | `Azure AI Translator · server-side` (small) | “Second, Translator… Welsh, Irish, French or Spanish… key never reaches the browser… Save through UIPS.” |
| 3:07–3:19 | **Advanced #3 — Language insights** | `key phrases + sentiment → search` | “Third, Language insights… clicking a chip filters the gallery… neutral at 82% confidence.” |
| 3:19–3:46 | **Advanced #4 — Custom QnA** | `RIPS-verified metadata · task actions`, then `Review delete: review dialog — Cancel keeps photo`; optional small callout `Rule: never trust browser context → RIPS re-read` (not too long), `curated 20 pairs · not generative` [only if space] | “Fourth, Custom QnA… fills metadata and links to real tasks… Delete impact opens a review dialog — nothing deleted until Delete permanently… RIPS re-reads asset… client view presentation only.” |
| 1:22–1:45 | `History — server versions · claimed actor · read-only` | `v1 Uploaded → v2 Inspector → v3 Edited · Actor (claimed) · no restore` |
| 1:45–1:54 | `PDF report — server canonical · original JPEG · real Irish + insights` | `2 pages · published-only · client-safe · no audit data` |
| 3:46–3:50 | `Integration — not four demos` | `metadata → insights → search → tasks`; optional `one asset journey · reusable rule` | “So this is not four separate advanced features… that is the integration.” |

**Do not** label the feature block with rubric weights (e.g. “Advanced 20%”) on
screen; that reads like teaching to the rubric, not a professional product
video. The spoken script already frames quality/integration.

## 4. Other useful on-screen annotations (sparingly)

- 0:20–0:44: the five URIs are already in `URI-TABLE.md`; **do not** cover them
  with captions. If needed, one small label `5 native Logic Apps · X-Event-ID`.
- 2:02–2:46 Azure block: label `Key Vault + Managed Identity` while the KV
  reference lines are visible; label `8 alerts · Log Analytics · budget` while
  alert rules/Logs/budget are visible (do not read/cover all names).
- 3:50–4:11 CI: label `31-check E2E · reconciliation` when the green steps are
  visible; do not caption raw logs.
- 4:11–4:38 reflection: optional label `CW1 → CW2 differences & limits`; no
  bullet-point wall; keep the face/Access panel visible.
- 4:38–4:55 close: no labels; just face + clean captions + AI acknowledgment.

## 5. Advanced-specific traps to avoid in captions/annotations

- Do **not** write “AI-powered chatbot”, “generative QnA”, “100% accurate”, or
  “secure read-only link”. QnA is a **curated 20-pair FAQ**, not generative;
  client view is **UI presentation only**; identity/owner is a limitation.
- Do **not** claim RIPS verification works if unavailable: caption/voice should
  reflect “server-verified via RIPS; fallback unverified if unavailable” only if
  asked; in the demo it is verified (`asset verified via RIPS`).
- Do **not** label Translator as automatic/batch; it is per-caption, 4 languages,
  Save persists.
- Do **not** call Inspector a “malware/virus scanner” or “server-side upload
  validation”; it parses JPEG dimensions after upload. Binary validation is not
  implemented.
- Do **not** put a “31 checks” callout unless the green E2E/reconcile steps are
  visible; keep the number accurate (`31 checks`).
- Do **not** cover the QnA meta line (`Photo help · confidence 100% ·
  FrameHarbour Photo Help · uses 51-aisle-lights.jpg · asset verified via RIPS`)
  or the action buttons — these are the strongest evidence. Subtitle can sit
  below the lightbox; test at 1080p.
- Do **not** add “89/100”/predicted grade or rubric codes to the video.

## 6. Workflow (after recording)

1. Edit the take in CapCut/Premiere/DaVinci; trim to 4:45–4:50 (script map to 4:55 ceiling); no jump cuts that
   hide click results; keep face at open/close.
2. Auto-generate captions, then **manually correct every line** against
   `VIDEO-SCRIPT.md`; fix British spellings/terms; remove repetitions/ums.
3. Add only the four Advanced labels + integration label + optional 2–3 resource
   labels; keep them in a safe corner; check they don't cover UI evidence.
4. Play back at 1080p on a laptop and phone: audio clear, captions readable,
   no secrets/signed URLs, no overclaims, timer ≤4:55, Advanced four all visible.
5. Export MP4 (H.264/AAC, 1080p); keep `.srt` backup; name
   `B01089121_DaLiu_CW2.mp4`; submit before **Wed 6 Jan 2027, 12:00 noon**;
   repeat AI usage in the Blackboard declaration/comment.

## 7. Quick verdict

**Yes — burn in accurate English captions and add sparse labels, especially the
`Advanced #1–#4` labels.** That improves accessibility, clarity and the
“publishable/teachable” impression. **No — don't use subtitles as a second
lecture or cram explanations/keywords into every frame.** Captions transcribe;
labels orient; the spoken causal chain teaches. That combination supports the
80+ Video and Advanced criteria without covering the evidence.


## Azure DevOps build-only run (2026-12-28)

Optional CI caption: `Azure DevOps build pipeline: Run 20261227.4 succeeded, artifact frameharbour-web`. Keep honest: build-only, SHA-1 mirror, no deployment; GitHub Actions auto-deploy; backend Functions manual. E2E callout remains **31 checks** (not 24).
