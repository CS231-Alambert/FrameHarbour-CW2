# 04 — create the Function App and deploy both advanced features.
. "$PSScriptRoot\00-variables.ps1"

if ($FunctionApp -like "REPLACE*") { throw "Set FunctionApp in 00-variables.ps1." }
if ($FunctionStorage -like "REPLACE*") { throw "Set FunctionStorage in 00-variables.ps1." }
if ($StaticOrigin -eq "") { throw "Set StaticOrigin in 00-variables.ps1 to the static website origin." }

az storage account create `
  --name $FunctionStorage `
  --resource-group $ResourceGroup `
  --location $Location `
  --sku Standard_LRS `
  --kind StorageV2 `
  --min-tls-version TLS1_2 | Out-Null

az functionapp create `
  --name $FunctionApp `
  --resource-group $ResourceGroup `
  --consumption-plan-location $Location `
  --runtime node `
  --runtime-version 22 `
  --functions-version 4 `
  --os-type Linux `
  --storage-account $FunctionStorage | Out-Null

az functionapp cors add `
  --name $FunctionApp `
  --resource-group $ResourceGroup `
  --allowed-origins $StaticOrigin | Out-Null

$cosmosEndpoint = az cosmosdb show --name $CosmosAccount --resource-group $ResourceGroup --query documentEndpoint -o tsv
$cosmosKey = az cosmosdb keys list --name $CosmosAccount --resource-group $ResourceGroup --query primaryMasterKey -o tsv
$writeExpiry = (Get-Date).AddDays(90).ToUniversalTime().ToString("yyyy-MM-ddTHH:mmZ")
$writeSas = az storage container generate-sas --account-name $StorageAccount --name $BlobContainer --permissions racwd --expiry $writeExpiry --auth-mode key -o tsv
$settings = @(
  "ALLOWED_MEDIA_HOST=$StorageAccount.blob.core.windows.net",
  "CORS_ORIGIN=$StaticOrigin",
  "COSMOS_ENDPOINT=$cosmosEndpoint",
  "COSMOS_KEY=$cosmosKey",
  "COSMOS_DB=$CosmosDatabase",
  "COSMOS_CONTAINER=$CosmosContainer",
  "BLOB_ENDPOINT=https://$StorageAccount.blob.core.windows.net",
  "MEDIA_WRITE_SAS=$writeSas",
  "TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com"
)
if ($env:TRANSLATOR_KEY) {
  $settings += "TRANSLATOR_KEY=$env:TRANSLATOR_KEY"
} else {
  Write-Warning "TRANSLATOR_KEY is not set in the current shell. The translate function will answer 400 until it is configured."
}
if ($env:TRANSLATOR_REGION) {
  $settings += "TRANSLATOR_REGION=$env:TRANSLATOR_REGION"
}
foreach ($setting in $settings) {
  az functionapp config appsettings set `
    --name $FunctionApp `
    --resource-group $ResourceGroup `
    --settings $setting | Out-Null
}

$functionDir = Join-Path $PSScriptRoot "..\functions"
$zipPath = Join-Path $env:TEMP "frameharbour-functions.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path (Join-Path $functionDir "*") -DestinationPath $zipPath -Force
az functionapp deployment source config-zip `
  --resource-group $ResourceGroup `
  --name $FunctionApp `
  --src $zipPath | Out-Null

Write-Host "Function base: https://$FunctionApp.azurewebsites.net"
Write-Host "Set inspectUrl/translateUrl in js/config.js."
