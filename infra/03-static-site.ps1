# 03 — upload the static front end to $web.
# IMPORTANT: edit js/config.js with the five Logic App trigger URLs and the real
# event/user values before running this for the video.
. "$PSScriptRoot\00-variables.ps1"

if ($StorageAccount -like "REPLACE*") {
  throw "Set StorageAccount in 00-variables.ps1 first."
}
if ($StaticOrigin -eq "") {
  $StaticOrigin = az storage account show `
    --name $StorageAccount `
    --resource-group $ResourceGroup `
    --query "primaryEndpoints.web" -o tsv
}
Write-Host "Deploying to $StaticOrigin"

# Fail closed if js/config.js still points at localhost or has placeholders.
& node (Join-Path $PSScriptRoot "..\scripts\validate_env.mjs") --mode azure
if ($LASTEXITCODE -ne 0) {
  throw "js/config.js failed Azure environment validation. Fix it before deploying."
}

$stage = Join-Path $env:TEMP "frameharbour-web"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage | Out-Null

Copy-Item "$PSScriptRoot\..\index.html" $stage
Copy-Item "$PSScriptRoot\..\css" $stage -Recurse
Copy-Item "$PSScriptRoot\..\js" $stage -Recurse

# Keep the manual fallback in line with the CI artifact: example configs are
# repository templates, not runtime files. Bootstrap JS was removed as unused
# (2026-12-25 orphan audit).
Remove-Item (Join-Path $stage "js\config.example.js") -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $stage "js\config.local.example.js") -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $stage "js\bootstrap.bundle.min.js") -Force -ErrorAction SilentlyContinue

# Do not upload development or infrastructure files to the public static site.
$key = az storage account keys list `
  --resource-group $ResourceGroup `
  --account-name $StorageAccount `
  --query "[0].value" -o tsv
az storage blob upload-batch `
  --destination '$web' `
  --source $stage `
  --overwrite `
  --account-name $StorageAccount `
  --account-key $key | Out-Null

Write-Host "Uploaded static files. Open: $StaticOrigin"
