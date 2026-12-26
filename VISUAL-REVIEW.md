# Screenshot visual review — walkthrough 01–12

Date: **2026-12-26 23:09 (+08)**. Scope: visual/UX review of the 12 full-chain
walkthrough screenshots (`demo-assets/walkthrough-01..12.png`, 1410×1005) plus
mobile screenshots at 390×844 (`review-mobile-main-v2.png`,
`review-mobile-detail.png`). Functional correctness is covered separately by
`WALKTHROUGH-REPORT.md` (23 checks) and E2E (24 checks); this is the
"does it look/read/feel right?" pass.

Focus: hierarchy, whitespace, typography, occlusion, button semantics,
first-use confusion, mobile readability, English-only copy.

## Fixed after this visual pass

| # | Finding (screen) | Fix | Verification |
|---|---|---|---|
| 1 | **Native file button showed Chinese “选择文件”** inside the upload modal (03) | Windows/Edge localizes native `<input type=file>` chrome. Replaced visible native control with a custom English **`Choose JPEG files`** button (label for a visually-hidden native input) + **filename summary** (`test.jpg`); removed `required` so no native validation bubble; drag-and-drop retained; reset on opening upload | Screenshot 03 refreshed (English button + `test.jpg`); E2E asserts label is `Choose JPEG files` and native input is 1px wide; upload still passes |
| 2 | **Toast stacking covered QnA/action area** (06: 3 toasts; 07: 2 toasts over answer/related) | `showToast`: de-duplicate identical visible toast, cap at 2, 3.6s timeout. Clear old toasts when opening any modal and when submitting a new QnA (new interaction supersedes old notices) | Screenshot 06 now 2 toasts at edge; 07 has **no toasts**, QnA answer fully readable; E2E pass |
| 3 | **Stale status copy** — `Translated. Save to persist via UIPS.` remained after save/restore; old insights stayed after caption edit; `Saved.` remained while a translation was pending | Editing caption clears detail/translate/insights statuses + insight chips; Translate clears stale `Saved.`/insights; Save clears `Save to persist`; `setStatus` now removes `notice` as well as error/success | Screenshots 06/07 refreshed; no stale translation text; E2E 24 pass |
| 4 | **Two Delete-labelled controls** (earlier user review, now covered by screenshots 09/10) | Removed extra `Review delete` button; single `Delete` → Review dialog (`Cancel` / `Delete permanently`); QnA Review opens same dialog | Screenshots 09/10 show one dialog; E2E 24; axe 0 |
| 5 | Mobile nav hidden (earlier pass) | ≤860px wraps header and shows Gallery/Upload/Access/Help | 390px screenshot; no overflow |

## Screen-by-screen visual judgement (after fixes)

| Screen | Verdict |
|---|---|
| `01-admin` gallery/hero | Clean editorial delivery feel; clear primary `Browse gallery` + secondary `Upload photos`; event selector/expiry readable; tabs/actions balanced; card `Save` pills unobtrusive; good first impression. |
| `02-conference` | Event context is clear (conference title/counts/tabs 8/7/1/0); Access/Help panels align. Thumbnails in this capture were still lazy-loading after fast scroll — **wait for images before video cuts** (not a persistent failure). |
| `03-upload-form` | Modal hierarchy good; after fix, file control is fully English and filename summary reads cleanly; `Add files` primary stands out; helper copy explains preview/inspect. |
| `04-uploaded` | Auto-inspect result immediately visible in meta + context chip (`320×200`, `2.7 KB`); Save/Inspect/Delete order clear; single Delete. |
| `05-translated` | Irish result visible in caption; `Translated. Save to persist via UIPS.` guides next step; Translate button disabled while pending. |
| `06-insights` | Insight status → confidence pill → chips flow reads top-to-bottom; `neutral · 93% confidence` is compact; toasts no longer triple-stack; no stale `Translated` text. |
| `07-qna` | Filled answer + `Download original` + meta `asset verified via RIPS` are legible; related questions start below (scroll); no toast covering it after fix. |
| `08-contact` | Clear dialog over dimmed background: email field, Copy, Open email app/Close; hint explains no-mail-app fallback; good. |
| `09-review-dialog` / `10-delete-review` | Strong, unambiguous destructive confirmation: target + impact list + orange warning + Cancel (outline) vs Delete permanently (solid red); no duplicate Delete button. |
| `11-client-detail` | Read-only fields clearly separated from admin form; client chip set reduced; image prominent. QnA begins below fold at 1005px (scroll needed) — acceptable. |
| `12-conference-client` | Clean client view: Upload gone, 7 published, read-only note, no Draft/Archived; grid/list/sort/select still usable for client downloads. |

## Observations (not changed — low value/risk)

1. **Modal height at 1005px**: detail content (QnA answer + related) extends below
   the fold on 1440×1100 screenshots; users scroll inside the modal. Reducing the
   image height would show more form/QnA but weaken the photo-first identity and
   risk the video framing; left as is. If recording 1080p, scroll deliberately or
   use a 1440×1100 window and let QnA scroll into view.
2. **Small labels** (`access-label`, `qna-meta`, `download-state` at 10–11px) are
   crisp on desktop but small on mobile; axe `color-contrast` incomplete items
   remain manual. Could bump to 12px, but current hierarchy/contrast checks show
   no WCAG A/AA violations; not changed.
3. **Screenshot 02 lazy thumbnails**: wait ~1s after switching event/scroll before
   capturing video; images do load. Not a code change.
4. **Toast area remains bottom-right**; cap 2 + clearing reduces occlusion. On
   mobile, toasts can cover the lower edge of a modal; dismissed quickly. Not
   changed.
5. **Client detail image is large**; QnA below fold. Photo-first is intentional;
   client can scroll to Download/help. Not changed.

## Conclusion

The visual system is coherent (white editorial cards, ink navy, single orange
accent, consistent outline/primary/destructive hierarchy). The only genuine
visual bugs found in the screenshots were the **localized native file control**,
**toast stacking/occlusion**, and **stale status copy** — all three are fixed and
covered by E2E/walkthrough. Remaining observations are trade-offs, not defects.
Next visual step should be **capturing the actual video frames**, not more CSS.
