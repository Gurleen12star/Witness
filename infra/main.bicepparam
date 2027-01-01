using 'main.bicep'

// Change these before the first deployment.
param alertEmail = readEnvironmentVariable('WITNESS_ALERT_EMAIL')
// In the currency of your subscription: rupees for an Indian one.
param monthlyBudget = 12000

// Which models a region has changes often. List them, then name one here:
//   az cognitiveservices model list --location southindia -o table
// Without one, Witty answers with its built-in brain.
param chatModel = readEnvironmentVariable('WITNESS_CHAT_MODEL', '')
param voiceModel = readEnvironmentVariable('WITNESS_VOICE_MODEL', '')

// infra/deploy.sh makes these once and keeps them in Key Vault.
param databasePassword = readEnvironmentVariable('WITNESS_DB_PASSWORD')
param runnerToken = readEnvironmentVariable('WITNESS_RUNNER_TOKEN')
param projectSeed = readEnvironmentVariable('WITNESS_PROJECT_SEED')
param imageTag = readEnvironmentVariable('WITNESS_IMAGE_TAG', '')
