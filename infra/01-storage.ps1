# 01 — create the Storage account, static website and media container.
. "$PSScriptRoot\00-variables.ps1"

if ($StorageAccount -like "REPLACE*") {
  throw "Set StorageAccount in 00-variables.ps1 first."
}

az group create --name $ResourceGroup --location $Location | Out-Null

az storage account create `
  --name $StorageAccount `
  --resource-group $ResourceGroup `
  --location $Location `
  --sku Standard_LRS `
  --kind StorageV2 `
  --min-tls-version TLS1_2 `
  --allow-blob-public-access false | Out-Null

# Static website hosting is a Storage account feature, not a separate resource.
az storage blob service-properties update `
  --account-name $StorageAccount `
  --static-website true `
  --index-document index.html `
  --404-document index.html `
  --auth-mode login | Out-Null

$webEndpoint = az storage account show `
  --name $StorageAccount `
  --resource-group $ResourceGroup `
  --query "primaryEndpoints.web" -o tsv
$webEndpoint = $webEndpoint.TrimEnd("/")
Write-Host "Static website endpoint: $webEndpoint"

# Private media container for originals/previews.
$key = az storage account keys list `
  --resource-group $ResourceGroup `
  --account-name $StorageAccount `
  --query "[0].value" -o tsv
az storage container create `
  --name $BlobContainer `
  --account-name $StorageAccount `
  --account-key $key | Out-Null

# Browser media reads (Blob direct GET/HEAD) and Logic Apps PUT/DELETE preflight.
az storage cors add `
  --services b `
  --methods GET HEAD OPTIONS `
  --origins $webEndpoint `
  --allowed-headers "*" `
  --exposed-headers "*" `
  --max-age 3600 `
  --account-name $StorageAccount `
  --account-key $key | Out-Null

Write-Host "Set StaticOrigin in 00-variables.ps1 to: $webEndpoint"
