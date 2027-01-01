param location string
param name string
param tags object
param subnetId string
param workspaceName string
param identityId string
param registry string
param image string
param vaultUri string
param maxReplicas int

resource workspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' existing = {
  name: workspaceName
}

// An environment of its own: its subnet lets nothing out, and it has no address on the internet.
resource environment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${name}-runner-env'
  location: location
  tags: tags
  properties: {
    vnetConfiguration: { infrastructureSubnetId: subnetId, internal: true }
    workloadProfiles: [
      {
        name: 'Consumption'
        workloadProfileType: 'Consumption'
      }
    ]
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: workspace.properties.customerId
        sharedKey: workspace.listKeys().primarySharedKey
      }
    }
  }
}

resource runner 'Microsoft.App/containerApps@2024-03-01' = if (!empty(image)) {
  name: '${name}-runner'
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identityId}': {} }
  }
  properties: {
    environmentId: environment.id
    workloadProfileName: 'Consumption'
    configuration: {
      ingress: {
        // "External" to this environment, which is itself closed: the API reaches it, nobody else.
        external: true
        targetPort: 8788
        transport: 'http'
      }
      registries: [{ server: registry, identity: identityId }]
      secrets: [
        {
          name: 'runner-token'
          keyVaultUrl: '${vaultUri}secrets/runner-token'
          identity: identityId
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'runner'
          image: image
          resources: { cpu: json('2'), memory: '4Gi' }
          env: [
            { name: 'PORT', value: '8788' }
            { name: 'RUNNER_TOKEN', secretRef: 'runner-token' }
          ]
          probes: [
            {
              type: 'Liveness'
              httpGet: { path: '/healthz', port: 8788 }
              periodSeconds: 20
            }
          ]
        }
      ]
      scale: {
        minReplicas: 1
        maxReplicas: maxReplicas
        rules: [
          {
            name: 'programs'
            http: { metadata: { concurrentRequests: '4' } }
          }
        ]
      }
    }
  }
}

output domain string = environment.properties.defaultDomain
output address string = environment.properties.staticIp
output url string = 'https://${name}-runner.${environment.properties.defaultDomain}'
