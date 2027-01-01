@description('Checks from outside, and an email when something is wrong')
param location string
param name string
param tags object
param workspaceId string
param siteUrl string
param alertEmail string
param databaseId string
param live bool

resource insights 'Microsoft.Insights/components@2020-02-02' = {
  name: '${name}-insights'
  location: location
  tags: tags
  kind: 'web'
  properties: { Application_Type: 'web', WorkspaceResourceId: workspaceId }
}
resource people 'Microsoft.Insights/actionGroups@2023-01-01' = {
  name: '${name}-people'
  location: 'global'
  tags: tags
  properties: {
    groupShortName: 'witness'
    enabled: true
    emailReceivers: [{ name: 'owner', emailAddress: alertEmail, useCommonAlertSchema: true }]
  }
}

var pages = [
  { name: 'site', url: siteUrl }
  { name: 'api', url: '${siteUrl}/api/readyz' }
]
resource checks 'Microsoft.Insights/webtests@2022-06-15' = [
  for page in pages: if (live) {
    name: '${name}-${page.name}-check'
    location: location
    tags: union(tags, { 'hidden-link:${insights.id}': 'Resource' })
    kind: 'standard'
    properties: {
      SyntheticMonitorId: '${name}-${page.name}-check'
      Name: page.name
      Enabled: true
      Frequency: 900
      Timeout: 30
      Kind: 'standard'
      RetryEnabled: true
      // Singapore, Hong Kong and Japan: the nearest to India that these checks run from.
      Locations: [{ Id: 'apac-sg-sin-azr' }, { Id: 'apac-hk-hkn-azr' }, { Id: 'apac-jp-kaw-edge' }]
      Request: { RequestUrl: page.url, HttpVerb: 'GET', ParseDependentRequests: false }
      ValidationRules: { ExpectedHttpStatusCode: 200, SSLCheck: true, SSLCertRemainingLifetimeCheck: 7 }
    }
  }
]
resource down 'Microsoft.Insights/metricAlerts@2018-03-01' = [
  for (page, i) in pages: if (live) {
    name: '${name}-${page.name}-down'
    location: 'global'
    tags: tags
    properties: {
      description: 'Two of the three places can\'t open it.'
      severity: 1
      enabled: true
      scopes: [checks[i].id, insights.id]
      evaluationFrequency: 'PT5M'
      windowSize: 'PT15M'
      criteria: {
        'odata.type': 'Microsoft.Azure.Monitor.WebtestLocationAvailabilityCriteria'
        webTestId: checks[i].id
        componentId: insights.id
        failedLocationCount: 2
      }
      actions: [{ actionGroupId: people.id }]
    }
  }
]
resource faults 'Microsoft.Insights/scheduledQueryRules@2023-03-15-preview' = {
  name: '${name}-faults'
  location: location
  tags: tags
  properties: {
    description: 'More than five requests ended in a fault of ours within five minutes.'
    severity: 2
    enabled: true
    scopes: [workspaceId]
    evaluationFrequency: 'PT5M'
    windowSize: 'PT5M'
    // The table appears with the first line a container writes.
    skipQueryValidation: true
    criteria: {
      allOf: [
        {
          query: 'ContainerAppConsoleLogs_CL | where Log_s has "request failed" or Log_s has "\\"level\\":60"'
          timeAggregation: 'Count'
          operator: 'GreaterThan'
          threshold: 5
        }
      ]
    }
    actions: { actionGroups: [people.id] }
  }
}
resource storage 'Microsoft.Insights/metricAlerts@2018-03-01' = {
  name: '${name}-db-storage'
  location: 'global'
  tags: tags
  properties: {
    description: 'The database\'s disk is more than four fifths full.'
    severity: 2
    enabled: true
    scopes: [databaseId]
    evaluationFrequency: 'PT1H'
    windowSize: 'PT1H'
    criteria: {
      'odata.type': 'Microsoft.Azure.Monitor.SingleResourceMultipleMetricCriteria'
      allOf: [
        {
          criterionType: 'StaticThresholdCriterion'
          name: 'full'
          metricName: 'storage_percent'
          operator: 'GreaterThan'
          threshold: 80
          timeAggregation: 'Average'
        }
      ]
    }
    actions: [{ actionGroupId: people.id }]
  }
}
