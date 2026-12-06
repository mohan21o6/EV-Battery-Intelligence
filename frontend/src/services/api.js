import axios from 'axios'

const rawApiUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
const BASE_URL = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : '/api'

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
})

function buildParams(filters = {}) {
  const params = {}
  Object.entries(filters).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      if (value.length > 0) params[key] = value.join(',')
    } else if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      params[key] = value
    }
  })
  return params
}

export const api = {
  getHealth: () => apiClient.get('/health').then((r) => r.data),

  // Overview
  getOverviewKpis: () => apiClient.get('/overview/kpis').then((r) => r.data),
  getOverviewBatteryStatus: () => apiClient.get('/overview/battery-status').then((r) => r.data),
  getOverviewHealthDistribution: () => apiClient.get('/overview/health-distribution').then((r) => r.data),
  getOverviewModelComparison: () => apiClient.get('/overview/model-comparison').then((r) => r.data),

  // Battery Health & Degradation
  getBatteryFilters: () => apiClient.get('/battery/filters').then((r) => r.data),
  getBatteryHealthByModel: (filters) =>
    apiClient.get('/battery/health-by-model', { params: buildParams(filters) }).then((r) => r.data),
  getBatteryHealthByType: (filters) =>
    apiClient.get('/battery/health-by-type', { params: buildParams(filters) }).then((r) => r.data),
  getBatteryHealthByDrivingStyle: (filters) =>
    apiClient.get('/battery/health-by-driving-style', { params: buildParams(filters) }).then((r) => r.data),
  getBatteryDegradation: (filters, sampleSize = 450) =>
    apiClient
      .get('/battery/degradation', { params: { ...buildParams(filters), sample_size: sampleSize } })
      .then((r) => r.data),
  getBatteryCorrelation: (filters) =>
    apiClient.get('/battery/correlation', { params: buildParams(filters) }).then((r) => r.data),

  // EV Range Analysis
  getRangeSummary: (filters) =>
    apiClient.get('/range/summary', { params: buildParams(filters) }).then((r) => r.data),
  getRangeModelComparison: (filters) =>
    apiClient.get('/range/model-comparison', { params: buildParams(filters) }).then((r) => r.data),
  getRangeDistribution: (filters) =>
    apiClient.get('/range/distribution', { params: buildParams(filters) }).then((r) => r.data),

  // Charging Analysis
  getChargingSummary: (filters) =>
    apiClient.get('/charging/summary', { params: buildParams(filters) }).then((r) => r.data),
  getChargingStationAnalysis: (filters) =>
    apiClient.get('/charging/station-analysis', { params: buildParams(filters) }).then((r) => r.data),
  getChargingPatterns: (filters) =>
    apiClient.get('/charging/patterns', { params: buildParams(filters) }).then((r) => r.data),

  // Data Explorer
  getExplorerTables: () => apiClient.get('/explorer/tables').then((r) => r.data),
  getExplorerSchema: (table) =>
    apiClient.get('/explorer/schema', { params: { table } }).then((r) => r.data),
  getExplorerData: (params) =>
    apiClient.get('/explorer/data', { params: buildParams(params) }).then((r) => r.data),
  getExplorerExportUrl: (params) => {
    const query = new URLSearchParams(buildParams(params)).toString()
    return `${BASE_URL}/explorer/export?${query}`
  },
}
