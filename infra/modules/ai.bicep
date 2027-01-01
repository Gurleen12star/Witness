@description('Where Speech and Translator run')
param location string
@description('Where the language models run: not every region has every model')
param modelLocation string
param name string
param tags object
param networkId string
param subnetId string
param chatModel string
param chatModelVersion string
param voiceModel string
param voiceModelVersion string
@description('Thousands of tokens a minute')
param chatCapacity int

// Witty's model. Its typed questions come from the API; for voice the browser connects straight
// to it with a secret that ends after ten minutes, so this one keeps its public address.
resource openai 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: '${name}-openai'
  location: modelLocation
  tags: tags
  kind: 'OpenAI'
  sku: { name: 'S0' }
  properties: {
    customSubDomainName: '${name}-openai'
    publicNetworkAccess: 'Enabled'
  }
}
resource chat 'Microsoft.CognitiveServices/accounts/deployments@2024-10-01' = if (!empty(chatModel)) {
  parent: openai
  name: 'chat'
  sku: { name: 'GlobalStandard', capacity: chatCapacity }
  properties: {
    model: {
      format: 'OpenAI'
      name: chatModel
      version: empty(chatModelVersion) ? null : chatModelVersion
    }
    versionUpgradeOption: 'OnceNewDefaultVersionAvailable'
  }
}
resource voice 'Microsoft.CognitiveServices/accounts/deployments@2024-10-01' = if (!empty(voiceModel)) {
  parent: openai
  name: 'voice'
  sku: { name: 'GlobalStandard', capacity: 1 }
  properties: {
    model: {
      format: 'OpenAI'
      name: voiceModel
      version: empty(voiceModelVersion) ? null : voiceModelVersion
    }
    versionUpgradeOption: 'OnceNewDefaultVersionAvailable'
  }
  // One deployment at a time: the account refuses two at once.
  dependsOn: [chat]
}

resource speech 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: '${name}-speech'
  location: location
  tags: tags
  kind: 'SpeechServices'
  sku: { name: 'S0' }
  properties: {
    customSubDomainName: '${name}-speech'
    publicNetworkAccess: 'Enabled'
  }
}
resource translator 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: '${name}-translator'
  location: location
  tags: tags
  kind: 'TextTranslation'
  sku: { name: 'S1' }
  properties: {
    customSubDomainName: '${name}-translator'
    publicNetworkAccess: 'Enabled'
  }
}

// Every question a student asks Witty passes here first, over the private network only.
resource safety 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: '${name}-safety'
  location: modelLocation
  tags: tags
  kind: 'ContentSafety'
  sku: { name: 'S0' }
  properties: {
    customSubDomainName: '${name}-safety'
    publicNetworkAccess: 'Disabled'
  }
}
resource zone 'Microsoft.Network/privateDnsZones@2024-06-01' = {
  name: 'privatelink.cognitiveservices.azure.com'
  location: 'global'
  tags: tags
}
resource zoneLink 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2024-06-01' = {
  parent: zone
  name: 'vnet'
  location: 'global'
  properties: {
    registrationEnabled: false
    virtualNetwork: { id: networkId }
  }
}
resource endpoint 'Microsoft.Network/privateEndpoints@2024-05-01' = {
  name: '${name}-safety-pe'
  location: location
  tags: tags
  properties: {
    subnet: { id: subnetId }
    privateLinkServiceConnections: [
      {
        name: 'safety'
        properties: {
          privateLinkServiceId: safety.id
          groupIds: ['account']
        }
      }
    ]
  }
  resource names 'privateDnsZoneGroups' = {
    name: 'default'
    properties: {
      privateDnsZoneConfigs: [
        {
          name: 'cognitive'
          properties: { privateDnsZoneId: zone.id }
        }
      ]
    }
  }
}

output openaiName string = openai.name
output openaiEndpoint string = openai.properties.endpoint
output chatDeployment string = empty(chatModel) ? '' : 'chat'
output voiceDeployment string = empty(voiceModel) ? '' : 'voice'
output speechName string = speech.name
output translatorName string = translator.name
output safetyName string = safety.name
output safetyEndpoint string = safety.properties.endpoint
