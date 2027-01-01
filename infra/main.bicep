/*
 * Witness on Azure. One resource group holds everything, so one command makes it and one removes
 * it. See docs/imagine-cup/deploy.md for the steps, and infra/deploy.sh, which does them.
 */
@description('A short name; every resource starts with it')
@minLength(3)
@maxLength(12)
param appName string = 'witness'
@description('Where students\' data lives')
param location string = resourceGroup().location
@description('Static Web Apps has its own short list of regions; its files are served worldwide')
@allowed(['eastasia', 'westeurope', 'centralus', 'eastus2', 'westus2'])
param siteLocation string = 'eastasia'
@description('Where the language models and Content Safety run')
param modelLocation string = 'southindia'
@description('The website\'s own address, such as https://witness.in. Empty: the one Azure gives')
param siteUrl string = ''
@description('Gets the alerts, and a warning before the month\'s money is used up')
param alertEmail string
@description('A month\'s money, in the currency of the subscription: rupees for an Indian one')
param monthlyBudget int = 12000
@description('The first day of a month, such as 2027-01-01: when the budget starts')
param budgetStart string = '${utcNow('yyyy-MM')}-01'
@description('The images to run, as tagged in the registry. Empty makes everything but the apps')
param imageTag string = ''

@description('Chat and voice models, as `az cognitiveservices model list` names them. Empty: none')
param chatModel string = ''
param chatModelVersion string = ''
param voiceModel string = ''
param voiceModelVersion string = ''
param chatCapacity int = 30

param databaseSku string = 'Standard_B1ms'
@allowed(['Burstable', 'GeneralPurpose', 'MemoryOptimized'])
param databaseTier string = 'Burstable'
@minValue(7)
@maxValue(35)
param backupDays int = 7
param databaseZoneRedundant bool = false
param apiMinReplicas int = 1
param apiMaxReplicas int = 5
param runnerMaxReplicas int = 3
@description('google, microsoft, github: those whose id and secret are in Key Vault already')
param providers array = []
@description('A sender of your own verified domain. Empty: Azure\'s own address')
param emailSender string = ''

@secure()
param databasePassword string
@secure()
param runnerToken string
@secure()
param projectSeed string

var tags = { app: appName }
var unique = uniqueString(resourceGroup().id, appName)
var name = '${appName}-${substring(unique, 0, 5)}'
var compact = replace(name, '-', '')
var apiImage = empty(imageTag) ? '' : '${registry.properties.loginServer}/witness-api:${imageTag}'
var runnerImage = empty(imageTag) ? '' : '${registry.properties.loginServer}/witness-runner:${imageTag}'
var site = empty(siteUrl) ? 'https://${web.properties.defaultHostname}' : siteUrl

resource workspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${name}-logs'
  location: location
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
    // A runaway log can't run up a bill.
    workspaceCapping: { dailyQuotaGb: 1 }
  }
}
resource registry 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: '${compact}registry'
  location: location
  tags: tags
  sku: { name: 'Basic' }
  properties: { adminUserEnabled: false }
}
resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${name}-id'
  location: location
  tags: tags
}
// The runner's own: it may read its token and pull its image, and nothing of the API's.
resource runnerIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${name}-runner-id'
  location: location
  tags: tags
}
resource vault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: '${compact}kv'
  location: location
  tags: tags
  properties: {
    sku: { family: 'A', name: 'standard' }
    tenantId: subscription().tenantId
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 7
  }
}

var pullImages = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
var readSecrets = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '4633458b-17de-408a-b874-0445c86b69e6')
resource apiPulls 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: registry
  name: guid(registry.id, identity.id, pullImages)
  properties: {
    roleDefinitionId: pullImages
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}
resource runnerPulls 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: registry
  name: guid(registry.id, runnerIdentity.id, pullImages)
  properties: {
    roleDefinitionId: pullImages
    principalId: runnerIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}
resource apiReads 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: vault
  name: guid(vault.id, identity.id, readSecrets)
  properties: {
    roleDefinitionId: readSecrets
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}
resource runnerReads 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: runnerSecret
  name: guid(runnerSecret.id, runnerIdentity.id, readSecrets)
  properties: {
    roleDefinitionId: readSecrets
    principalId: runnerIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

module network 'modules/network.bicep' = {
  name: 'network'
  params: { location: location, name: name, tags: tags }
}
module data 'modules/data.bicep' = {
  name: 'data'
  params: {
    location: location
    name: name
    tags: tags
    networkId: network.outputs.networkId
    subnetId: network.outputs.dataSubnetId
    sku: databaseSku
    tier: databaseTier
    backupDays: backupDays
    zoneRedundant: databaseZoneRedundant
    password: databasePassword
  }
}
module ai 'modules/ai.bicep' = {
  name: 'ai'
  params: {
    location: location
    modelLocation: modelLocation
    name: name
    tags: tags
    networkId: network.outputs.networkId
    subnetId: network.outputs.endpointsSubnetId
    chatModel: chatModel
    chatModelVersion: chatModelVersion
    voiceModel: voiceModel
    voiceModelVersion: voiceModelVersion
    chatCapacity: chatCapacity
  }
}
module email 'modules/email.bicep' = {
  name: 'email'
  params: { name: name, tags: tags, dataLocation: 'India' }
}

resource openai 'Microsoft.CognitiveServices/accounts@2024-10-01' existing = {
  name: '${name}-openai'
}
resource speech 'Microsoft.CognitiveServices/accounts@2024-10-01' existing = {
  name: '${name}-speech'
}
resource translator 'Microsoft.CognitiveServices/accounts@2024-10-01' existing = {
  name: '${name}-translator'
}
resource safety 'Microsoft.CognitiveServices/accounts@2024-10-01' existing = {
  name: '${name}-safety'
}
resource communication 'Microsoft.Communication/communicationServices@2023-04-01' existing = {
  name: '${name}-comm'
}

resource databaseSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'database-url'
  properties: {
    value: 'postgres://witness:${uriComponent(databasePassword)}@${data.outputs.host}:5432/witness?sslmode=require'
  }
}
// For the next deployment to find (see deploy.sh).
resource passwordSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'db-password'
  properties: { value: databasePassword }
}
resource runnerSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'runner-token'
  properties: { value: runnerToken }
}
resource seedSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'project-seed'
  properties: { value: projectSeed }
}
resource openaiSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'openai-key'
  properties: { value: openai.listKeys().key1 }
  dependsOn: [ai]
}
resource speechSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'speech-key'
  properties: { value: speech.listKeys().key1 }
  dependsOn: [ai]
}
resource translatorSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'translator-key'
  properties: { value: translator.listKeys().key1 }
  dependsOn: [ai]
}
resource safetySecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'safety-key'
  properties: { value: safety.listKeys().key1 }
  dependsOn: [ai]
}
resource emailSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'email-connection'
  properties: { value: communication.listKeys().primaryConnectionString }
  dependsOn: [email]
}

resource web 'Microsoft.Web/staticSites@2023-12-01' = {
  name: '${name}-web'
  location: siteLocation
  tags: tags
  sku: { name: 'Standard', tier: 'Standard' }
  properties: { allowConfigFileUpdates: true, stagingEnvironmentPolicy: 'Disabled' }
}

module runner 'modules/runner.bicep' = {
  name: 'runner'
  params: {
    location: location
    name: name
    tags: tags
    subnetId: network.outputs.runnerSubnetId
    workspaceName: workspace.name
    identityId: runnerIdentity.id
    registry: registry.properties.loginServer
    image: runnerImage
    vaultUri: vault.properties.vaultUri
    maxReplicas: runnerMaxReplicas
  }
  dependsOn: [runnerPulls, runnerReads]
}
module runnerNames 'modules/runner-names.bicep' = {
  name: 'runner-names'
  params: {
    domain: runner.outputs.domain
    address: runner.outputs.address
    networkId: network.outputs.networkId
    tags: tags
  }
}
module api 'modules/api.bicep' = {
  name: 'api'
  params: {
    location: location
    name: name
    tags: tags
    subnetId: network.outputs.apiSubnetId
    workspaceName: workspace.name
    identityId: identity.id
    registry: registry.properties.loginServer
    image: apiImage
    vaultUri: vault.properties.vaultUri
    siteUrl: site
    runnerUrl: runner.outputs.url
    openaiEndpoint: ai.outputs.openaiEndpoint
    chatDeployment: ai.outputs.chatDeployment
    voiceDeployment: ai.outputs.voiceDeployment
    safetyEndpoint: ai.outputs.safetyEndpoint
    speechLocation: location
    emailSender: empty(emailSender) ? email.outputs.sender : emailSender
    minReplicas: apiMinReplicas
    maxReplicas: apiMaxReplicas
    providers: providers
  }
  dependsOn: [
    apiPulls
    apiReads
    runnerNames
    databaseSecret
    seedSecret
    openaiSecret
    speechSecret
    translatorSecret
    safetySecret
    emailSecret
  ]
}

// The website passes /api on to the container, and the container answers nobody else.
resource backend 'Microsoft.Web/staticSites/linkedBackends@2023-12-01' = if (!empty(imageTag)) {
  parent: web
  name: 'api'
  properties: {
    backendResourceId: api.outputs.id
    region: location
  }
}

module watch 'modules/watch.bicep' = {
  name: 'watch'
  params: {
    location: location
    name: name
    tags: tags
    workspaceId: workspace.id
    siteUrl: site
    alertEmail: alertEmail
    databaseId: data.outputs.id
    live: !empty(imageTag)
  }
}
resource budget 'Microsoft.Consumption/budgets@2023-11-01' = {
  name: '${name}-budget'
  properties: {
    category: 'Cost'
    amount: monthlyBudget
    timeGrain: 'Monthly'
    timePeriod: { startDate: budgetStart }
    notifications: {
      half: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 50
        contactEmails: [alertEmail]
      }
      most: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 80
        contactEmails: [alertEmail]
      }
      over: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 100
        thresholdType: 'Forecasted'
        contactEmails: [alertEmail]
      }
    }
  }
}

output siteUrl string = site
output siteName string = web.name
output registryName string = registry.name
output vaultName string = vault.name
output openaiOrigin string = ai.outputs.openaiEndpoint
