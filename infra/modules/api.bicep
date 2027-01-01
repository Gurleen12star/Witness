param location string
param name string
param tags object
param subnetId string
param workspaceName string
param identityId string
param registry string
param image string
param vaultUri string
param siteUrl string
param runnerUrl string
param openaiEndpoint string
param chatDeployment string
param voiceDeployment string
param safetyEndpoint string
param speechLocation string
param emailSender string
param minReplicas int
param maxReplicas int
@description('Sign-in providers that are set up: google, microsoft, github')
param providers array

resource workspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' existing = {
  name: workspaceName
}
resource environment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${name}-env'
  location: location
  tags: tags
  properties: {
    vnetConfiguration: { infrastructureSubnetId: subnetId, internal: false }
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

// Each secret stays in Key Vault; the container gets it by name through the app's identity.
var always = [
  { env: 'DATABASE_URL', secret: 'database-url' }
  { env: 'RUNNER_TOKEN', secret: 'runner-token' }
  { env: 'PROJECT_SEED', secret: 'project-seed' }
  { env: 'AZURE_OPENAI_API_KEY', secret: 'openai-key' }
  { env: 'AZURE_CONTENT_SAFETY_KEY', secret: 'safety-key' }
  { env: 'AZURE_SPEECH_KEY', secret: 'speech-key' }
  { env: 'AZURE_TRANSLATOR_KEY', secret: 'translator-key' }
  { env: 'AZURE_EMAIL_CONNECTION', secret: 'email-connection' }
]
var signIn = flatten(map(providers, provider => [
  { env: '${toUpper(provider)}_CLIENT_ID', secret: '${provider}-client-id' }
  { env: '${toUpper(provider)}_CLIENT_SECRET', secret: '${provider}-client-secret' }
]))
var github = contains(providers, 'github') ? [{ env: 'GITHUB_TOKEN_KEY', secret: 'github-token-key' }] : []
var secrets = concat(always, signIn, github)
var plain = [
  { name: 'NODE_ENV', value: 'production' }
  { name: 'HOST', value: '0.0.0.0' }
  { name: 'PORT', value: '8787' }
  { name: 'APP_ORIGIN', value: siteUrl }
  { name: 'API_ORIGIN', value: siteUrl }
  // The website's host passes /api on to this container, so both are one site to a browser.
  { name: 'API_PATH', value: '/api' }
  // That host, and this environment's own way in.
  { name: 'TRUST_PROXY_HOPS', value: '2' }
  { name: 'RUNNER_URL', value: runnerUrl }
  { name: 'AZURE_OPENAI_ENDPOINT', value: openaiEndpoint }
  { name: 'AZURE_CONTENT_SAFETY_ENDPOINT', value: safetyEndpoint }
  { name: 'AZURE_SPEECH_REGION', value: speechLocation }
  { name: 'AZURE_TRANSLATOR_REGION', value: speechLocation }
  { name: 'AZURE_EMAIL_SENDER', value: emailSender }
]
var models = concat(
  empty(chatDeployment) ? [] : [{ name: 'AZURE_OPENAI_CHAT_DEPLOYMENT', value: chatDeployment }],
  empty(voiceDeployment) ? [] : [{ name: 'AZURE_OPENAI_REALTIME_DEPLOYMENT', value: voiceDeployment }]
)

resource api 'Microsoft.App/containerApps@2024-03-01' = if (!empty(image)) {
  name: '${name}-api'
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
        external: true
        targetPort: 8787
        transport: 'http'
        allowInsecure: false
      }
      registries: [{ server: registry, identity: identityId }]
      secrets: [
        for item in secrets: {
          name: item.secret
          keyVaultUrl: '${vaultUri}secrets/${item.secret}'
          identity: identityId
        }
      ]
    }
    template: {
      terminationGracePeriodSeconds: 30
      containers: [
        {
          name: 'api'
          image: image
          resources: { cpu: json('1'), memory: '2Gi' }
          env: concat(plain, models, map(secrets, item => { name: item.env, secretRef: item.secret }))
          probes: [
            {
              type: 'Startup'
              httpGet: { path: '/healthz', port: 8787 }
              periodSeconds: 5
              // The first start also brings the database up to date.
              failureThreshold: 60
            }
            {
              type: 'Liveness'
              httpGet: { path: '/healthz', port: 8787 }
              periodSeconds: 20
            }
            {
              type: 'Readiness'
              httpGet: { path: '/readyz', port: 8787 }
              periodSeconds: 10
            }
          ]
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: maxReplicas
        rules: [
          {
            name: 'requests'
            http: { metadata: { concurrentRequests: '60' } }
          }
        ]
      }
    }
  }
}

output id string = empty(image) ? '' : api.id
output host string = empty(image) ? '' : api!.properties.configuration.ingress.fqdn
