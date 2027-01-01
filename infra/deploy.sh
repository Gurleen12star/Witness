#!/usr/bin/env bash
# Puts Witness on Azure, or brings it up to date. Needs the Azure CLI, signed in (`az login`), and
# Node with pnpm. Run it as often as you like: what hasn't changed stays as it is.
#   WITNESS_ALERT_EMAIL=you@example.com infra/deploy.sh [resource-group] [region]
set -euo pipefail
cd "$(dirname "$0")/.."

group="${1:-witness}"
region="${2:-centralindia}"
: "${WITNESS_ALERT_EMAIL:?Set WITNESS_ALERT_EMAIL: alerts and budget warnings go there}"
for tool in az pnpm node openssl; do
  command -v "$tool" >/dev/null || { echo "Install $tool first." >&2; exit 1; }
done

subscription="$(az account show --query name -o tsv)"
echo "Deploying to \"$subscription\", resource group \"$group\" in $region."
if [[ "${WITNESS_YES:-}" != 1 ]]; then
  read -r -p "This starts services that cost money every day. Go on? [y/N] " answer
  [[ "$answer" == [yY] ]] || exit 1
fi

for provider in Microsoft.App Microsoft.ContainerRegistry Microsoft.DBforPostgreSQL \
  Microsoft.CognitiveServices Microsoft.Communication Microsoft.Web Microsoft.KeyVault \
  Microsoft.OperationalInsights Microsoft.Insights Microsoft.Network Microsoft.Consumption; do
  az provider register --namespace "$provider" --wait
done
az group create --name "$group" --location "$region" --output none

# The passwords are made once. Afterwards they come from Key Vault, so nobody has to know them.
vault="$(az keyvault list --resource-group "$group" --query '[0].name' -o tsv)"
kept() { [[ -n "$vault" ]] && az keyvault secret show --vault-name "$vault" --name "$1" --query value -o tsv 2>/dev/null || true; }
WITNESS_DB_PASSWORD="$(kept db-password)"
WITNESS_RUNNER_TOKEN="$(kept runner-token)"
WITNESS_PROJECT_SEED="$(kept project-seed)"
if [[ -n "$vault" && -z "$WITNESS_RUNNER_TOKEN" ]]; then
  echo "I can't read the secrets in $vault. Give yourself \"Key Vault Secrets Officer\" on it:" >&2
  echo "  az role assignment create --role 'Key Vault Secrets Officer' --assignee \"\$(az ad signed-in-user show --query id -o tsv)\" --scope \"\$(az keyvault show --name $vault --query id -o tsv)\"" >&2
  exit 1
fi
export WITNESS_DB_PASSWORD="${WITNESS_DB_PASSWORD:-Wt1$(openssl rand -hex 20)}"
export WITNESS_RUNNER_TOKEN="${WITNESS_RUNNER_TOKEN:-$(openssl rand -hex 32)}"
export WITNESS_PROJECT_SEED="${WITNESS_PROJECT_SEED:-$(openssl rand -hex 32)}"

deployment() {
  az deployment group create --resource-group "$group" --name "witness-$1" \
    --template-file infra/main.bicep --parameters infra/main.bicepparam \
    --query properties.outputs --output json
}
value() { node -e 'console.log(JSON.parse(require("fs").readFileSync(0,"utf8"))[process.argv[1]].value)' "$1"; }

if [[ -z "$vault" ]]; then
  echo "1/4 The network, the database and the services (about 15 minutes the first time)…"
  outputs="$(WITNESS_IMAGE_TAG='' deployment base)"
  registry="$(value registryName <<<"$outputs")"
else
  registry="$(az acr list --resource-group "$group" --query '[0].name' -o tsv)"
fi

tag="$(git rev-parse --short HEAD)-$(date +%s)"
echo "2/4 The two images, built by Azure ($tag)…"
for image in api runner; do
  az acr build --registry "$registry" --image "witness-$image:$tag" --file "deploy/$image.Dockerfile" . --output none
done

echo "3/4 The API and the runner…"
export WITNESS_IMAGE_TAG="$tag"
outputs="$(deployment apps)"
site="$(value siteUrl <<<"$outputs")"

echo "4/4 The website…"
pnpm install --frozen-lockfile
pnpm -r --filter "./packages/*" build
realtime=''
[[ -n "${WITNESS_VOICE_MODEL:-}" ]] && realtime="$(value openaiOrigin <<<"$outputs" | sed 's:/*$::')"
SITE_URL="$site" VITE_DEMO='' VITE_AUTH_ENDPOINT=/api/auth VITE_REALTIME_ORIGIN="$realtime" \
  pnpm --filter @witness/web build
token="$(az staticwebapp secrets list --name "$(value siteName <<<"$outputs")" --resource-group "$group" --query properties.apiKey -o tsv)"
SWA_CLI_DEPLOYMENT_TOKEN="$token" npx --yes @azure/static-web-apps-cli@2 deploy apps/web/dist --env production

echo
echo "Witness is at $site"
