# Putting Witness on Azure

`infra/` describes everything as code (Bicep), and `infra/deploy.sh` does the steps. It was compiled and
type-checked, and the same build steps as in the two Dockerfiles were run, but **it has not been deployed
yet**: that needs your subscription. Expect to fix a small thing or two on the first run, most likely a
region that lacks a model or a quota.

## Once

1. An Azure subscription, with the Microsoft for Startups credits if you have them. You need the
   **Owner** role on it, because the deployment gives the apps their rights.
2. The [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli), then `az login`.
3. Choose a model for Witty. What a region offers changes often:

   ```bash
   az cognitiveservices model list --location southindia -o table
   ```

   Without a model everything works, and Witty answers with its built-in brain.

## Deploy

```bash
export WITNESS_ALERT_EMAIL=you@example.com
export WITNESS_CHAT_MODEL=the-name-from-the-list   # optional
infra/deploy.sh witness centralindia
```

It asks before it starts anything that costs money, takes about 30 minutes the first time and prints the
address at the end. Run it again for every new version. New tables are made when the API starts.

Then give yourself the right to read the secrets it made (the script prints the command if it needs it),
open the address, sign up, and check the email arrives.

## What it costs

My estimate for the smallest useful setup is **about ₹7,000 to ₹9,000 a month**, most of it the containers
that are always on, the database, the website's Standard plan and the private endpoint. Use of the AI
services comes on top. Prices change and differ by region: put the list from
[README.md](README.md) into the [pricing calculator](https://azure.microsoft.com/pricing/calculator/)
before you start. The deployment sets a budget of ₹12,000 a month (`monthlyBudget`) that **warns** you at
50, 80 and 100%. It does not stop anything.

To stop paying, delete it all: `az group delete --name witness`. This also deletes every student's data.

## Your own address

1. Buy a domain. In the portal open the Static Web App, **Custom domains**, and follow the steps.
2. Set `siteUrl` in `infra/main.bicepparam` to it, and deploy again.
3. For emails from your own domain, add it under the Email Communication Service, verify it, and set
   `emailSender`. Azure's own address, used until then, allows only a few emails an hour.

## Sign in with Google, Microsoft or GitHub

Register an app with each, with the callback `https://YOUR-SITE/api/auth/oauth/google/callback` (or
`microsoft`, `github`). Put the two values into Key Vault, then name the provider and deploy again:

```bash
az keyvault secret set --vault-name YOUR-VAULT --name google-client-id --value …
az keyvault secret set --vault-name YOUR-VAULT --name google-client-secret --value …
```

```bicep
param providers = ['google']
```

GitHub also needs `github-token-key`: 32 random bytes in base64 (`openssl rand -base64 32`).

## Deploying from GitHub

`.github/workflows/deploy.yml` runs the same script from the Actions tab, without any stored key. Create an
app registration, give it Owner on the subscription and Key Vault Secrets Officer, add a federated
credential for this repository's `production` environment, and set the variables named at the top of that
file.

## When something is wrong

- `curl https://YOUR-SITE/api/readyz` says whether the API reaches its database.
- Logs: in the portal open the Log Analytics workspace, **Logs**, and run
  `ContainerAppConsoleLogs_CL | order by TimeGenerated desc | take 100`.
- "Students' programs need a container of their own": the runner's address is missing.
- Python, Java and other programs fail but JavaScript works: look at the runner app's logs.
