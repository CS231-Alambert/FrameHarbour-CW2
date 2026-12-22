# Interaction specification — every control has a real effect

Rule: no decorative button, tab, link or mail action. If something is not
implemented/configured, it is hidden or explained as out-of-band, not left as a
fake control.

Tested on the live site 2026-12-22 with Edge/CDP after the fixes below.

## A. Header

| Control | Expected interaction | Verified |
|---|---|---|
| Brand / logo (`FrameHarbour`) | Reloads gallery home (`index.html`) | ✅ link |
| Nav `Gallery` | Scrolls to `#gallerySection`; sets active nav state | ✅ |
| Nav `Upload` | Scrolls to upload panel; sets active nav state | ✅ |
| Nav `Access` | Scrolls to access panel; sets active nav state | ✅ |
| Search input | Filters current RAI assets by caption/fileName/userName; resets pagination to first page; shows match count/empty state | ✅ `rings` → 2 of 2 |
| `30d` badge | **Status indicator only**, not a button; `title` explains read-only 30-day link expiry | — static indicator |
| `Refresh` | Reloads RAI from live API; resets to 12 of 51; keeps selection cleared | ✅ |

## B. Hero

| Control | Expected interaction | Verified |
|---|---|---|
| `Browse gallery` | Anchor scroll to gallery | ✅ link |
| `Upload photos` | Anchor scroll to upload panel | ✅ link |
| `Request access` | Anchor scroll to Access panel (does not pretend to submit an online request) | ✅ anchor |
| Cover | First RAI asset's real preview; placeholder if gallery empty | ✅ |
| Event title/meta/count | From live RAI + event config; `51 photos · 43.9 MB originals`; updates after upload/delete | ✅ |

## C. Gallery toolbar

| Control | Expected interaction | Verified |
|---|---|---|
| Tabs `All / Published / Draft / Archived` | Filters by document `status`, resets pagination, updates count/empty state, updates `aria-selected` | ✅ Published 12 of 51 first page; Draft/Archived 0 with empty state |
| Sort `Newest / Oldest / File name` | Reorders current filtered set client-side; resets first page | ✅ oldest starts 01…; name starts 01…; newest starts 12… |
| `Select` | Enters selection mode: checkboxes become visible, button becomes `Done`, `aria-pressed=true`; leaving mode clears selection and hides checkboxes | ✅ |
| `Grid / List` | Toggles gallery layout class and `aria-pressed`; same data | ✅ `.gallery-grid.list-view` |
| `Clear` | Clears selected IDs/checkboxes and hides selection bar | ✅ 1 selected → 0 |
| `Download selected` | Fetches each selected original with SAS (CORS GET), saves via object URL/download; falls back to new tab; toasts result | ✅ 2 originals downloaded with exact byte sizes (1,684,350 B / 444,703 B) |
| `Load more` | Reveals next 6 matched assets; hides when all shown | ✅ 12 → 24 → 36 → 48 → 51, button hidden |
| Card checkbox | Only visible/usable in Select mode; updates selected count/bar | ✅ |
| Card `Save` | **Button** (not a fake anchor): fetches original Blob with read SAS and downloads it; shows “Saved …” toast; fallback opens new tab | ✅ 12-golden-rings.jpg 444,703 B; toast visible |
| Card title | Opens detail via RIPS (`GET /assets/{id}` + `X-Event-ID`) | ✅ |

Empty states: no assets → “No assets yet”; filter/search no match → “No matching
photos / Adjust the filter, search term or sort order.”; `Load more` hidden.

## D. Upload panel

| Control | Expected interaction | Verified |
|---|---|---|
| `JPEG files` input | Accepts one or many `image/jpeg`; client rejects non-JPEG/too-large (>20 MB); max 50/batch | ✅ `.txt` rejected; bulk + drop tested |
| File name | Optional; defaults to selected file name; stored in Cosmos | ✅ |
| Caption | Optional ≤180 chars; stored in Cosmos | ✅ |
| `Add files` / drop | Generates a max-720 px JPEG preview in browser, sends `File` + `Thumb` + metadata via IUPS; batch progress; resets form; reloads gallery; auto-inspects each upload; opens single upload | ✅ 51 live; bulk 2 files + drag-drop tested with auto-inspect (320×200); DIPS tested |
| Preview generation | No server transcoding; client canvas `makeThumbnail` | ✅ |
| Upload feedback | `Preparing preview…` → `Uploading…` → success/error status + toast | ✅ (toast fix below) |

## E. Selected asset / detail panel

| Control | Expected interaction | Verified |
|---|---|---|
| Detail preview/name/meta | RIPS result; real 720 px preview; actual bytes, MIME, dimensions, status | ✅ e.g. 434.3 KB · 2400×1600 |
| File name | Editable; `Save` persists through UIPS | ✅ |
| Caption | Editable; `Save` persists through UIPS | ✅ |
| Translate language + `Translate` | Calls Function → Translator server-side; fills caption with translation; requires Save to persist | ✅ Welsh (and French/Chinese options wired) |
| Status select | draft/published/archived; `Save` persists; tabs reflect change | ✅ |
| `Save` | UIPS `PUT /assets/{id}` + `X-Event-ID`; toast/`Saved.`; gallery refresh | ✅ |
| `Inspect image` | Calls JPEG inspector Function; writes actual width/height/size/contentType via UIPS; updates displayed meta | ✅ all 12 inspected |
| `Delete` | Confirms; DIPS deletes original Blob → preview Blob → Cosmos document; toast; clears detail; reloads | ✅ 204 and gallery count restored |
| Empty detail | No selection → instruction text, panel hidden | ✅ |

## F. Access / footer

| Control | Expected interaction | Verified |
|---|---|---|
| Access text | States read-only per-event link, 30-day expiry, out-of-band access | ✅ |
| `Email the photographer` | **Hidden unless `contactEmail` is configured** (no fake config toast); when configured, real `mailto:` with access-request subject | ✅ hidden with current empty config; code path present |
| Footer `Privacy & access` | Anchor to Access panel | ✅ `#accessCard` |
| Footer `Contact` | Same `mailto:` as above; hidden when no email configured | ✅ hidden with current config |

> To show the email action, set a real contact address in the gitignored
> `js/config.js` (`contactEmail`) and redeploy via `infra/03-static-site.ps1`.
> Do not put a fake/placeholder address in a public demo.

## F2. Gallery help (Custom QnA)

| Control | Expected interaction | Verified |
|---|---|---|
| `Help` nav / Gallery help panel | Anchor scroll; panel with question field, Ask, example chips | ✅ |
| `Ask` / form submit | Calls `/api/qna?question=...`; disables button while waiting; shows answer + confidence/source; default answer when unmatched; inline error for empty/missing config | ✅ example → `Answered from the FAQ.`, `FAQ match · confidence 100% · FrameHarbour FAQ`; unknown → `No strong match; contact the photographer for help.` + default answer |
| Example chips | Fill question and submit the QnA form | ✅ |
| `Ask` with empty input | Inline error; no request | ✅ |
| QnA not configured | Clear inline error; no fake answer | ✅ |

## G. Toast / feedback

- All non-blocking success/error feedback uses `showToast`.
- **Fixed 2026-12-22:** custom toast used Bootstrap's `.toast` class, which is
  `display:none` without `.show`; messages were being appended but invisible.
  Renamed to `.fh-toast`; now visible (verified “Saved 12-golden-rings.jpg”).
- Status lines (`uploadStatus`, `detailStatus`, `translateStatus`,
  `galleryStatus`) remain inline for the relevant panel.

## H. Not implemented / out of scope (do not fake)

- Login/identity/roles; protected routes; user profile menu.
- Event CRUD / multi-event switcher.
- In-app video upload (CW1 media = high-resolution JPEG; submission video is
  recorded separately).
- QnA is now implemented (fourth advanced feature); no fake chatbot/generative answers.
- Online access-request submission (CW1 says out-of-band; only mailto when a
  real contact is configured).
- Dynamic per-asset SAS (static read SAS; documented limitation).
- Delete confirmation uses browser `confirm`; if dismissed, no request is sent.
- No fake card stats, no placeholder seed gallery.

## I. Evidence summary

- Browser audit on live site: initial 12 of 51; all loaded thumbnails; pagination 12→24→36→48→51
  (720 px; portrait 480 px); search, all sorts, all tabs, Select/Done/Clear,
  download selected (2 real files), card Save (1 real file), grid/list,
  Load more, Refresh, nav active state, invalid upload rejection, detail Save
  all verified.
- Local regression `npm run test:local`: PASS JPEG parser / Translator guard /
  mock CRUD; cloud non-destructive smoke: PASS (12 existing assets preserved).
- Screenshot: `../demo-assets/gallery-preview.png`.
