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
| Nav `Upload` | Opens the spacious upload modal; sets active nav state | ✅ |
| Nav `Access` | Scrolls to the dedicated Access & privacy section; sets active nav state | ✅ |
| Search input | Filters current RAI assets by caption/fileName/userName; resets pagination to first page; shows match count/empty state | ✅ `rings` → 2 of 2 |
| `30d` badge | **Status indicator only**, not a button; `title` explains read-only 30-day link expiry | — static indicator |
| `Refresh` | Reloads RAI from live API; resets to 12 of 51; keeps selection cleared | ✅ |

## B. Hero

| Control | Expected interaction | Verified |
|---|---|---|
| `Browse gallery` | Anchor scroll to gallery | ✅ link |
| `Upload photos` | Opens the upload modal | ✅ |
| `Request access` | Anchor scroll to Access & privacy section (does not pretend to submit an online request) | ✅ anchor |
| Cover | First RAI asset's real preview; placeholder if gallery empty | ✅ |
| Event title/meta/count | From selected event config + live RAI; wedding `51 photos · 43.9 MB originals`, conference `8 photos · 2.5 MB originals`; updates after upload/delete | ✅ |
| `Event` select (admin only) | Switches `state.eventId`, `?event=`, RAI/IUPS/RIPS/UIPS/DIPS event fields; resets gallery, cover, counts, tabs, title/meta; hidden in client view | ✅ E2E: conference 8/tabs 7-1-0, back to 51; old links default to first event |

## C. Gallery toolbar

| Control | Expected interaction | Verified |
|---|---|---|
| Tabs `All / Published / Draft / Archived` | Filters by document `status`, resets pagination, updates count/empty state, updates `aria-selected`; client view hides Draft/Archived and loads published only | ✅ Wedding **All 51 / Published 48 / Draft 2 / Archived 1**; conference **8 / 7 / 1 / 0**; E2E asserts draft names (04, 20) and archived (42); client 48/7 |
| Sort `Newest / Oldest / File name` | Reorders current filtered set client-side; resets first page | ✅ oldest starts 01…; name starts 01…; newest starts 12… |
| `Select` | Enters selection mode: checkboxes become visible, button becomes `Done`, `aria-pressed=true`; leaving mode clears selection and hides checkboxes | ✅ |
| `Grid / List` | Toggles gallery layout class and `aria-pressed`; same data | ✅ `.gallery-grid.list-view` |
| `Clear` | Clears selected IDs/checkboxes and hides selection bar | ✅ 1 selected → 0 |
| `Download selected` | Fetches each selected original with SAS (CORS GET), saves via object URL/download; falls back to new tab; toasts result | ✅ 2 originals downloaded with exact byte sizes (1,684,350 B / 444,703 B) |
| `Load more` | Reveals next 6 matched assets; hides when all shown | ✅ 12 → 24 → 36 → 48 → 51, button hidden |
| Card checkbox | Only visible/usable in Select mode; updates selected count/bar | ✅ |
| Card `Save` | **Button** (not a fake anchor): fetches original Blob with read SAS and downloads it; shows “Saved …” toast; fallback opens new tab | ✅ 12-golden-rings.jpg 444,703 B; toast visible |
| Card image or title | Opens the full-size detail lightbox via RIPS (`GET /assets/{id}` + `X-Event-ID`); updates URL hash `#asset=<id>` | ✅ |

Empty states: no assets → “No assets yet”; filter/search no match → “No matching
photos / Adjust the filter, search term or sort order.”; `Load more` hidden.

## D. Upload modal

| Control | Expected interaction | Verified |
|---|---|---|
| `JPEG files` input | Accepts one or many `image/jpeg`; client rejects non-JPEG/too-large (>20 MB); max 50/batch | ✅ `.txt` rejected; bulk + drop tested |
| File name | Optional; defaults to selected file name; stored in Cosmos | ✅ |
| Caption | Optional ≤180 chars; stored in Cosmos | ✅ |
| `Add files` / drop | Generates a max-720 px JPEG preview in browser, sends `File` + `Thumb` + metadata via IUPS; batch progress; closes upload modal on success; reloads gallery; auto-inspects each upload; single upload opens detail lightbox | ✅ 51 live; bulk 2 files + drag-drop + single-through-modal tested with auto-inspect (320×200); DIPS tested |
| Preview generation | No server transcoding; client canvas `makeThumbnail` | ✅ |
| Upload feedback | `Preparing preview…` → `Uploading…` → success/error status + toast | ✅ (toast fix below) |

## E. Selected asset / detail lightbox

| Control | Expected interaction | Verified |
|---|---|---|
| Detail preview/name/meta | RIPS result; real 720 px preview; actual bytes, MIME, dimensions, status | ✅ e.g. 434.3 KB · 2400×1600 |
| File name | Editable; `Save` persists through UIPS | ✅ |
| Caption | Editable; `Save` persists through UIPS | ✅ |
| Translate language + `Translate` | Calls Function → Translator server-side; fills caption with translation; requires Save to persist | ✅ Welsh / Irish / French / Spanish options; E2E Irish live; Save required |
| Status select | draft/published/archived; `Save` persists; tabs reflect change | ✅ |
| `Save` | UIPS `PUT /assets/{id}` + `X-Event-ID` + `If-Match` (current RIPS `_etag`); toast/`Saved.`; gallery refresh. On 409/412: toast + reload latest asset, do not keep stale draft | ✅ normal save; concurrent external update → stale Save → 412 → UI reloaded `external concurrent update wins`; API unchanged |
| `Inspect image` | Same `inspectAndPersist` helper as auto-inspect: JPEG Function → UIPS metadata with `If-Match`; keeps unsaved form drafts; 409/412 reloads latest | ✅ auto and manual both 320×200; draft "Draft stays" preserved; inspect after conflict reload succeeded |
| `Delete` | Confirms; DIPS deletes original → preview (both skip missing) → Cosmos doc; toast; closes modal; reloads | ✅ 204; original-missing path tested 204 + thumbnail/doc gone |
| Close (X, backdrop, Escape) | Closes lightbox, clears `#asset=` hash, restores body scroll/focus | ✅ |
| Deep link `#asset=<id>` | Reload opens RIPS detail for that asset | ✅ |
| `AI caption insights` | Calls Language Function; chip filters gallery search; results reset per asset | ✅ |
| `Translate` | Calls Translator Function; fills caption; Save persists | ✅ |

## F. Access / footer

| Control | Expected interaction | Verified |
|---|---|---|
| Access section | Dedicated Access & privacy section: link type, actual SAS expiry (from `se`), client abilities, privacy/demo note, honest no-login photographer-controls limitation | ✅ expiry shows `Expires 21 Jan 2027`; link state shows actual date |
| `Email the photographer` | Real `mailto:` with access-request subject when `contactEmail` is configured (no fake endpoint) | ✅ **live `2455943464@qq.com`**; visible admin + client; E2E asserts href; out-of-band email, no approval workflow |
| Footer `Privacy & access` | Anchor to Access panel | ✅ `#accessCard` |
| Footer `Contact` | Same `mailto:` as above | ✅ visible with same mailto; E2E asserts `footerContactWrap` visible/href |

> `contactEmail` is configured in gitignored `js/config.js` as `2455943464@qq.com`
> (not committed). It is a real out-of-band mailto, not a tracked access-request
> workflow; say so in the video.

## F2. Gallery help (Custom QnA)

| Control | Expected interaction | Verified |
|---|---|---|
| `Help` nav / Gallery help panel | Anchor scroll; panel with question field, Ask, example chips | ✅ |
| `Ask` / form submit | Calls `/api/qna?question=...`; disables button while waiting; shows answer + confidence/source; default answer when unmatched; inline error for empty/missing config | ✅ example → `Answered from the FAQ.`, `FAQ match · confidence 100% · FrameHarbour FAQ`; unknown → `No strong match; contact the photographer for help.` + default answer |
| Example chips | Fill question and submit the QnA form | ✅ |
| `Ask` with empty input | Inline error; no request | ✅ |
| QnA not configured | Clear inline error; no fake answer | ✅ |

## F3. Layout v2 (gallery-first + modal workspaces)

- Main content is full-width gallery (4 columns at wide viewports); the old
  360px side rail was removed.
- **Detail** is a full-size, hash-addressable lightbox (`#detailModal`): large
  image left, edit/AI controls right; closes via X, backdrop, or Escape.
- **Upload** is a spacious modal (`#uploadModal`): dropzone, single/batch
  guidelines, fields side-by-side, progress, auto-inspect; closes on success.
- **Access & privacy** and **Gallery help (QnA)** are dedicated two-column
  sections below the gallery with real expiry/privacy/limitation content.
- Rationale: keeps CW1's one-page gallery IA and all five operations, but gives
  Detail/Upload enough room and turns Access from a tiny card into a trust
  section; no separate router/full page needed (deep link via hash).

## F4. Wave 1 API hardening in the UI

- RIPS `_etag` is preserved in normalized asset state; Save/Inspect send it as `If-Match`.
- A stale Save/Inspect gets 412 `stale_etag`; `apiRequest` surfaces the JSON message,
  the UI shows `Asset changed elsewhere — reloaded latest version` and calls
  RIPS again instead of silently overwriting.
- Successful UIPS returns a new `_etag`; state is updated before refresh so a
  second save in the same modal uses the fresh token.
- Legacy clients that omit `If-Match` still update (the workflow reads the
  current document and passes its read ETag to Replace as best effort).
- Upload validation failures (missing/safe eventID, fileName length, missing
  File/Thumb) surface the 400 JSON error; uploads use the same origin/CORS.

## F5. UI polish (2026-12-25)

- Tabs show real counts from RAI: current wedding **All 51 / Published 48 / Draft 2 / Archived 1**; conference **8 / 7 / 1 / 0**; Draft shows the two draft cards, Archived the one archived card; client view loads published only (48 / 7).
- Hero shows the selected event: wedding `51 photos · 43.9 MB originals · 51/51 inspected`; conference `8 photos · 2.5 MB originals · 8/8 inspected`; inspected count derived from width>0 && height>0 and updates after upload/delete (E2E 51→52→51).
- Gallery thumbnails use `loading="lazy"` + `decoding="async"`; cover stays
  eager.
- Access has `Copy client link` (admin only): copies `origin + pathname + ?event=<current>&view=client` (no asset hash), toast `Client gallery link copied`; falls back to explicit error toast `Could not copy client link — copy the address bar URL` if clipboard unavailable (headless Linux CI); `Preview client view` opens same event `?event=…&view=client`.
- Edge/CDP + **CI Chrome E2E**: counts/labels correct; lazy attrs; Draft 2, Archived 1; All 51; search rings 3; event switch; clipboard on Windows asserts exact URL, CI Linux verifies explicit fallback + preview href; E2E 24 checks PASS. Screenshots updated: `../demo-assets/gallery-preview.png`, `conference-preview.png`, `client-view-preview.png`.

## F6. Client view / photographer view (presentation mode, 2026-12-26)

- URL: default = photographer/admin view; `?event=<id>&view=client` = read-only client presentation for that event (old `?view=client` defaults to first event).
  `Copy client link` (Access, admin only) copies `origin + pathname + ?event=<current>&view=client`;
  `Preview client view` (admin only) opens `?event=<current>&view=client` in the same tab; event switch is hidden in client view.
- Client view hides (CSS `.admin-only`): nav Upload, hero Upload photos, Draft/Archived
  tabs, Copy client link / Preview client view, the whole detail edit form (file
  name/caption/translate/insights/status/Save/Inspect/Delete), admin Photo-help
  chips (Edit/Translate/Inspect/Delete impact), upload-requiring Gallery-help
  actions; RAI client-side list is filtered to `status=published` for clients.
- Client view shows read-only File name / Caption / Status in the lightbox, the
  large preview, Download original / Select / Download selected, read-only Photo
  help (`How do I download?`, `Preview vs original`), Gallery help
  (`Downloading photos`, `Link expiry`, `Privacy`), Access & privacy client note.
- QnA action buttons in client view: only Download original and Open Access &
  privacy (plus Browse gallery) are offered; mutating actions (Edit/Translate/
  Inspect/Review delete/Analyze) are omitted. Asking an edit/delete question
  free-text shows the answer plus italic note: `Read-only client view: this
  action is available to the photographer.`
- Honest boundary: this is a **UI presentation mode**, not server-side
  authorisation. The API trigger URLs still permit writes if called directly;
  client view filtering/hiding is not a security control. Access copy/notes say
  so; identity/roles/APIM remain production roadmap.
- Verified (Edge/CDP): admin view shows Upload/Copy client link/Preview; client
  view `body.client-view`, Upload nav/hero `display:none`, Draft/Archived tabs
  none, Copy/Preview none, client note shown; main help chips only Downloading
  photos/Link expiry/Privacy; lightbox edit form `display:none`, client fields
  `display:grid` with file/caption/status; Photo-help chips only Download this
  photo/Preview vs original; download answer `Download original`; edit free-text
  actions `[]` + read-only note; back to admin restores controls; 0 JS exceptions.
- Screenshots: `../demo-assets/client-view-preview.png`, updated
  `gallery-preview.png`.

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


## Post-review polish (2026-12-26)

- **Review delete** is a single-entry dialog: the only `Delete` button and QnA `Review delete` both open `#deleteModal` (photo/meta, impact list, cannot be undone, Cancel / Delete permanently). Cancel/×/Esc keeps the photo; only Delete permanently calls DIPS; no native confirm. Hidden in client view. E2E tests dialog + Cancel + QnA + temp delete.
- **Modal layers:** topmost modal traps Tab/Shift+Tab; background main/header/footer + lower modals are `inert`; focus restored on close; Esc closes contact first. E2E checks; axe includes detail modal.
- **AI insights:** pill displays `Sentiment: neutral · 93% confidence` from Azure `confidenceScores`.
- **Mobile nav:** ≤860px header wraps to show Gallery/Upload/Access/Help; 390px no horizontal overflow.
- **Mobile dialog/contact/download:** unchanged; download card + contact dialog operate above modal (z-index 220/210).
