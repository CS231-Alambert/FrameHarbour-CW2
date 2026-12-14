# Blob media SAS — short guide

CW1 specifies a **read-only per-event SAS with a 30-day expiry**. The private
`media` container must not be made public just to make thumbnails load.

## Generate one per event

Use Storage Explorer or Azure CLI:

```powershell
$expiry = (Get-Date).AddDays(30).ToUniversalTime().ToString("yyyy-MM-ddTHH:mmZ")
az storage container generate-sas `
  --account-name <storage-account> `
  --name media `
  --permissions r `
  --expiry $expiry `
  --auth-mode login
```

Copy only the query string (it starts with `sv=...&ss=b&srt=...&sig=...`).

Set it in `js/config.js`:

```js
mediaSas: 'sv=...&ss=b&srt=...&sig=...'
```

`mediaUrl()` appends this to Blob URLs that do not already carry a query string.
If the Logic App returns a `fileLocator` that already contains a SAS, the helper
leaves it alone.

## Rules

- Do **not** commit a real SAS. `js/config.js` is in the repository; use a local
  copy or remove the value before pushing.
- Use **read-only** permission; never write/create/delete.
- Set an expiry that covers the recording, then revoke/rotate it.
- Keep the container private; the SAS is the access boundary.
- In the video, explain that the SAS is per-event and time-limited.

## Why not put the account key in the browser?

A SAS is a time-limited, scoped capability. An account key is unrestricted and
must stay in Logic Apps/Function App settings. The CW1 limitation still applies:
a leaked SAS works until it expires; there is no identity service in Labs 1–6.

## If the front end needs a fresh SAS per asset

Use the RAI/UIPS Logic App to call the Blob connector's SAS action, or add a
small Function that issues a short SAS for a requested path. Do not generate a
SAS in browser JavaScript: that would require exposing the account key.
