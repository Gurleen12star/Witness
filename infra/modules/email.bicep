param name string
param tags object
@description('Where emails are kept while they are sent')
param dataLocation string

resource service 'Microsoft.Communication/emailServices@2023-04-01' = {
  name: '${name}-email'
  location: 'global'
  tags: tags
  properties: { dataLocation: dataLocation }
}
// An address of Azure's own, ready at once but with a small daily limit. Before real students
// come, add your own domain in the portal and set emailSender in main.bicepparam.
resource domain 'Microsoft.Communication/emailServices/domains@2023-04-01' = {
  parent: service
  name: 'AzureManagedDomain'
  location: 'global'
  tags: tags
  properties: {
    domainManagement: 'AzureManaged'
    userEngagementTracking: 'Disabled'
  }
}
resource communication 'Microsoft.Communication/communicationServices@2023-04-01' = {
  name: '${name}-comm'
  location: 'global'
  tags: tags
  properties: {
    dataLocation: dataLocation
    linkedDomains: [domain.id]
  }
}

output name string = communication.name
output sender string = 'DoNotReply@${domain.properties.fromSenderDomain}'
