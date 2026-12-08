## Change directory (if not already there)
## From root: 
## cd apps/web;
## Build app bundle
pnpm run build;
## Get Azure SWA deployment token
$DEPLOYMENT_TOKEN = az staticwebapp secrets list --365-evergreen-editor --resource-group 365evergreen-rg
v --query "properties.apiKey" -o tsv;
## Deploy to Azure
swa deploy ./dist --deployment-token $DEPLOYMENT_TOKEN --env production
