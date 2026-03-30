#!/usr/bin/env bash
# Azure App Service deployment script
# Usage: ./azure-deploy.sh <resource-group> <app-name> [location]

set -euo pipefail

RG="${1:?Usage: $0 <resource-group> <app-name> [location]}"
APP_NAME="${2:?Usage: $0 <resource-group> <app-name> [location]}"
LOCATION="${3:-australiaeast}"

echo "==> Creating resource group: $RG"
az group create --name "$RG" --location "$LOCATION"

echo "==> Creating App Service plan (B1 Linux)"
az appservice plan create \
  --name "${APP_NAME}-plan" \
  --resource-group "$RG" \
  --sku B1 \
  --is-linux

echo "==> Creating Web App with Python 3.12"
az webapp create \
  --name "$APP_NAME" \
  --resource-group "$RG" \
  --plan "${APP_NAME}-plan" \
  --runtime "PYTHON:3.12"

echo "==> Configuring startup command"
az webapp config set \
  --name "$APP_NAME" \
  --resource-group "$RG" \
  --startup-file "uvicorn server.main:app --host 0.0.0.0 --port 8000"

echo "==> Setting environment variables"
az webapp config appsettings set \
  --name "$APP_NAME" \
  --resource-group "$RG" \
  --settings ATA_DATA_DIR=/home/data

echo "==> Deploying via zip deploy"
# Build frontend locally first
cd client && npm install && npm run build && cd ..

# Create deployment zip
zip -r deploy.zip server/ client/dist/ requirements.txt -x "server/data/ata.db"

az webapp deploy \
  --name "$APP_NAME" \
  --resource-group "$RG" \
  --src-path deploy.zip \
  --type zip

rm deploy.zip

echo "==> Done! App available at: https://${APP_NAME}.azurewebsites.net"
