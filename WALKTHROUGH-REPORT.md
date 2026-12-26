# Full live walkthrough — 2026-12-26 23:01 (+08)

Scope: **one continuous run through the live FrameHarbour system** on a real
browser, not only the automated E2E. Ran with a real headless Edge instance over
CDP at 1440×1100, real mouse clicks for primary controls (Input.dispatchMouseEvent),
a real file input upload (`tests/fixtures/test.jpg`), and a real download directory.
Created one `WALK-*` temp asset and removed it; no seeded asset was edited or deleted.

- Site: `https://frameharbour20261120.z7.web.core.windows.net/`
- Result: **WALKTHROUGH PASS — 23 checks**, 0 JS exceptions, 0 failed resources, 0 console errors.
- Temp asset: `WALK-1798297582578.jpg` uploaded, edited, inspected, translated,
  reviewed, cancelled, then deleted via `Review delete → Delete permanently`;
  RIPS returned 404; gallery restored to 51.
- Baseline after: wedding 51 / conference 8; no `WALK-*`; read-only cloud health PASS.
- Raw log: `WALKTHROUGH-LOG.txt`; screenshots: `../demo-assets/walkthrough-01..12`.

## What was exercised (all passed)

| Chain | Actual actions / observed results |
|---|---|
| **Gallery** | 51 photos, tabs All 51 / Published 48 / Draft 2 / Archived 1, 2 events, contact visible; search `rings` → 3/3; Draft → `04-holding-hands.jpg`, `20-confetti-dance.jpg`; Archived → `42-hall-gathering.jpg`; sort File name → starts `01-bouquet-portrait.jpg`; Oldest tested; Newest restored; Load more 12→24; search clear resets to 12 |
| **Multi-event** | Switch to FrameHarbour Demo Conference → 8 photos, tabs 8/7/1/0; switch back → 51, tabs restored; conference client view → 7 published |
| **Select + Download selected** | Select mode → tick 2 → `2 selected`; Download selected → 2 persistent cards, both completed with manual blob links; dismiss; clear + exit select mode |
| **Upload + auto-inspect** | Upload modal → `tests/fixtures/test.jpg` + custom name/caption → Add files → detail opens, `WALK-…jpg`, `2.7 KB · image/jpeg · 320×200`, 52 photos; RAI record 320×200 + caption |
| **Edit/Save** | Edit caption (`(walkthrough edit)`), Save → `Saved.`; RAI caption persisted; ETag/If-Match path |
| **Manual Inspect** | Inspect image → `Inspected and saved metadata.` |
| **Translator** | Select Irish → Translate → `Siúlóid tríd · soilse teo teo os cionn an aisle ag luí na gréine (siúl…`; Save → persisted to RAI; restored English + Save |
| **Language insights** | Analyze → `Sentiment: neutral · 93% confidence`; chips `warm string lights`, `Walkthrough`, `aisle`, `dusk`, `edit`; click `warm string lights` → search set + All tab active |
| **QnA contextual** | `How do I download?` → answer includes temp filename + 320×200; meta `asset verified via RIPS`; 3 related questions; action `Download original` |
| **QnA no-match** | Free text `What is the weather today?` → `No strong match`; 3 suggestions; contact link; 0 actions |
| **Contact** | Click no-match `Email the photographer` → dialog with configured email + real mailto + prefilled photo-help subject; Copy email gives visible feedback; Close returns to detail |
| **Review delete** | `Delete impact` → answer; `Review delete` → dialog (target, original JPEG/720px preview/Cosmos impact, cannot be undone, Cancel / Delete permanently); Cancel → toast `nothing was deleted`, detail stays open, count 52, RAI still has temp asset |
| **Delete (single entry)** | Click `Delete` → same Review dialog; click `Delete permanently` → both modals close; RAI no temp; RIPS 404; gallery back to 51 |
| **Client view** | Preview client link → 48 photos; upload/event switch hidden; open `51-aisle-lights.jpg` → edit form hidden, read-only fields shown, Delete hidden, client chips `How do I download?` / `Preview vs original`; Download original → download card done with manual link; edit question → 0 actions + italic read-only note; close; no errors |
| **Client download** | `51-aisle-lights.jpg` saved in real download dir (2,508,008 B); Download selected also saved `50-floral-archway-path.jpg` (799,319 B) |
| **Baseline/hygiene** | Wedding 51, conference 8, no `WALK-*`; read-only cloud health PASS; 0 JS exceptions; 0 failed resources; 0 console errors |

## Download files actually present

```text
dev/tmp/walkthrough-downloads/
  50-floral-archway-path.jpg   799,319 B
  51-aisle-lights.jpg        2,508,008 B
```

Download-selected opened 2 persistent cards; both had manual `Download file` links
(browser auto-download policy may only auto-save some of multiple files); one
selected file (50) and the client-view download (51) were saved in this run. The
cards report fetched bytes/ready state; the manual links are the guaranteed
user-gesture path.

## Automation note (not an app defect)

The first two attempts used a 180 ms wait after `scrollIntoView` and missed the
off-screen `Load more` / `Preview client view` targets while smooth scrolling was
still moving. Recomputing coordinates after scroll settled made **real mouse**
clicks succeed; the final run uses real mouse for those controls too. This was a
test-driver timing issue, not a UI bug.

## Screenshots (`../demo-assets/`)

- [walkthrough-01-admin.png](../demo-assets/walkthrough-01-admin.png) — initial admin gallery
- [walkthrough-02-conference.png](../demo-assets/walkthrough-02-conference.png) — second event 8 photos / 7/1/0
- [walkthrough-03-upload-form.png](../demo-assets/walkthrough-03-upload-form.png) — upload form with temp name/caption
- [walkthrough-04-uploaded.png](../demo-assets/walkthrough-04-uploaded.png) — temp asset auto-inspected 320×200
- [walkthrough-05-translated.png](../demo-assets/walkthrough-05-translated.png) — Irish translation before Save
- [walkthrough-06-insights.png](../demo-assets/walkthrough-06-insights.png) — chips + `neutral · 93% confidence`
- [walkthrough-07-qna.png](../demo-assets/walkthrough-07-qna.png) — contextual QnA answer + related questions
- [walkthrough-08-contact.png](../demo-assets/walkthrough-08-contact.png) — contact dialog from no-match
- [walkthrough-09-review-dialog.png](../demo-assets/walkthrough-09-review-dialog.png) — Review delete dialog (from QnA)
- [walkthrough-10-delete-review.png](../demo-assets/walkthrough-10-delete-review.png) — Review dialog (from Delete button)
- [walkthrough-11-client-detail.png](../demo-assets/walkthrough-11-client-detail.png) — client read-only view
- [walkthrough-12-conference-client.png](../demo-assets/walkthrough-12-conference-client.png) — conference client view

## Conclusions

- The whole chain works from one clean browser session: gallery → select/download →
  upload → auto-inspect → edit/Save → Inspect → translate/Save → insights →
  QnA/contact → Review delete Cancel → Delete permanently → client view →
  conference → baseline.
- Review delete is now intuitive: one Delete entry, a clear review dialog, Cancel
  is non-destructive, only `Delete permanently` calls DIPS.
- Remaining known product boundaries are unchanged (no login/RBAC; client view
  UI-only; demo data; manual Functions deploy; no server-side binary validation;
  no retention/DR/certified scale) — do not overclaim in the video.
- The only critical submission risk remains **the video not being recorded**.
