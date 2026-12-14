# FrameHarbour Azure variables — TEMPLATE
# Copy to 00-variables.ps1 and fill in. 00-variables.ps1 is gitignored.
#
# Constraints checked by scripts/validate_env.mjs:
# - Storage account: 3-24 lowercase letters/numbers, globally unique
# - Cosmos account: lowercase letters/numbers/hyphens, globally unique
# - Location must be in the subscription's allowed-region policy:
#   eastasia, japaneast, malaysiawest, indiasouthcentral, indonesiacentral
# - Cosmos needs its own region because East Asia capacity can be unavailable
# - Function App runtime must be Node 22 or 26 (Node 20 is EOL)
$ErrorActionPreference = "Stop"

$ResourceGroup = "frameharbour-rg"

# Allowed-region policy from the Azure for Students subscription used in CW2.
$Location = "eastasia"
$CosmosLocation = "japaneast"

# 3-24 lowercase letters/numbers only.
$StorageAccount = "REPLACE-WITH-UNIQUE-STORAGE-NAME"
$CosmosAccount = "REPLACE-WITH-UNIQUE-COSMOS-NAME"

$CosmosDatabase = "frameharbour"
$CosmosContainer = "assets"
$BlobContainer = "media"

# Filled in after 01-storage.ps1 prints the static website endpoint.
$StaticOrigin = ""

# Function App and its runtime storage account.
$FunctionApp = "REPLACE-WITH-UNIQUE-FUNCTION-NAME"
$FunctionStorage = "REPLACE-WITH-UNIQUE-FUNCTION-STORAGE"
$TranslatorName = "REPLACE-WITH-UNIQUE-TRANSLATOR-NAME"
