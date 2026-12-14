# 05 — create the Azure AI Translator resource for the caption advanced feature.
. "$PSScriptRoot\00-variables.ps1"

if ($TranslatorName -like "REPLACE*") {
  throw "Set TranslatorName in 00-variables.ps1."
}

az cognitiveservices account create `
  --name $TranslatorName `
  --resource-group $ResourceGroup `
  --kind TextTranslation `
  --sku F0 `
  --location $Location `
  --yes | Out-Null

$key = az cognitiveservices account keys list `
  --name $TranslatorName `
  --resource-group $ResourceGroup `
  --query key1 -o tsv

Write-Host "Translator endpoint: https://api.cognitive.microsofttranslator.com"
Write-Host "Translator key was created; it is NOT printed here."
Write-Host "Set it for the Functions deployment, for example:"
Write-Host '  $env:TRANSLATOR_KEY = (az cognitiveservices account keys list ... --query key1 -o tsv)'
Write-Host '  $env:TRANSLATOR_REGION = "<region>"'
Write-Host "Then run 04-functions.ps1."
