# 02 — create the Cosmos DB serverless account, database and assets container.
. "$PSScriptRoot\00-variables.ps1"

if ($CosmosAccount -like "REPLACE*") {
  throw "Set CosmosAccount in 00-variables.ps1 first."
}

az cosmosdb create `
  --name $CosmosAccount `
  --resource-group $ResourceGroup `
  --kind GlobalDocumentDB `
  --capabilities EnableServerless `
  --locations regionName=$CosmosLocation failoverPriority=0 isZoneRedundant=false `
  --default-consistency-level Session | Out-Null

az cosmosdb sql database create `
  --account-name $CosmosAccount `
  --resource-group $ResourceGroup `
  --name $CosmosDatabase | Out-Null

az cosmosdb sql container create `
  --account-name $CosmosAccount `
  --resource-group $ResourceGroup `
  --database-name $CosmosDatabase `
  --name $CosmosContainer `
  --partition-key-path "/eventID" | Out-Null

$endpoint = az cosmosdb show `
  --name $CosmosAccount `
  --resource-group $ResourceGroup `
  --query documentEndpoint -o tsv
Write-Host "Cosmos endpoint: $endpoint"
Write-Host "Database: $CosmosDatabase / container: $CosmosContainer / partition: /eventID"
