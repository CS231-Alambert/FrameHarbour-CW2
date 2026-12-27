# Manual backend deployment for the six Functions (inspect / translate / insights / qna / activity / report).
#
# Why manual: the student tenant blocks OData/Entra app registration (OIDC) and
# SCM publishing credentials come back REDACTED/401 (Kudu basic auth disabled),
# so GitHub Actions cannot deploy the Function App. Run this from a logged-in
# Azure CLI session (az login) after changing functions/.
#
# Usage:  powershell -ExecutionPolicy Bypass -File infra/deploy-functions.ps1
param(
  [string]$ResourceGroup = "frameharbour-cw2-rg",
  [string]$FunctionApp = "frameharbour-inspect-20261120"
)
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$functions = Join-Path $root "functions"
$zip = Join-Path $root "dist\functions.zip"
# The report handler depends on pdf-lib (pure JS). node_modules is gitignored;
# install it deterministically before packing if a fresh clone lacks it.
if (-not (Test-Path (Join-Path $functions "report\node_modules\pdf-lib"))) {
  Write-Host "Installing functions/report dependency (pdf-lib)..."
  npm install --prefix (Join-Path $functions "report") --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw "npm install for functions/report failed." }
}
New-Item -ItemType Directory -Path (Split-Path $zip) -Force | Out-Null
if (Test-Path $zip) { Remove-Item $zip -Force }

# Deterministic archive order (host.json/package.json first). Compress-Archive
# wrote folders first; the host started but exposed no functions with that layout.
python (Join-Path $root "scripts\pack_functions.py")
if ($LASTEXITCODE -ne 0) { throw "Function packaging failed." }
Write-Host "Built $zip ($((Get-Item $zip).Length) bytes)"

# Azure CLI uses the signed-in user's ARM token; --build-remote false avoids Oryx
# rebuilds. The report handler ships pdf-lib inside the zip; other handlers have
# no external npm dependencies.
az functionapp deployment source config-zip --resource-group $ResourceGroup --name $FunctionApp --src $zip --build-remote false
if ($LASTEXITCODE -ne 0) { throw "Function zip deploy failed." }

$base = (az functionapp show -n $FunctionApp -g $ResourceGroup --query "defaultHostName" -o tsv)
Write-Host "Deployed Functions to https://$base/api/{inspect,translate,insights,qna,activity,report}"
Write-Host "Verify with: npm run test:health  (read-only) and node scripts/e2e-live.mjs"
