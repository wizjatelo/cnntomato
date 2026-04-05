/**
 * api.js — All backend communication lives here.
 * Every method maps 1-to-1 with a FastAPI endpoint.
 *
 * Usage:
 *   import api from '@/services/api'
 *   const data = await api.dashboard()
 */

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

class ApiService {
  // ── Token management ──────────────────────────────────
  get token()        { return localStorage.getItem('farmAI_token') }
  set token(t)       { t ? localStorage.setItem('farmAI_token', t) : localStorage.removeItem('farmAI_token') }
  get isLoggedIn()   { return !!this.token }

  // ── Core request helper ───────────────────────────────
  async #req(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json' }
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`
    Object.assign(headers, opts.extraHeaders ?? {})
    delete opts.extraHeaders

    const res = await fetch(`${BASE}${path}`, { headers, ...opts })

    if (res.status === 401) {
      this.token = null
      window.dispatchEvent(new Event('farmAI:logout'))
      throw new Error('Session expired — please sign in again')
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail ?? `HTTP ${res.status}`)
    }
    // 204 No Content
    if (res.status === 204) return null
    return res.json()
  }

  // ── Auth ──────────────────────────────────────────────
  async login(username, password) {
    const body = new URLSearchParams({ username, password })
    const res  = await fetch(`${BASE}/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
    if (!res.ok) throw new Error('Invalid username or password')
    const data = await res.json()
    this.token = data.access_token
    return data
  }

  async register(username, email, password) {
    return this.#req('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    })
  }

  logout() { this.token = null }

  me() { return this.#req('/auth/me') }

  // ── Device & ingestion ────────────────────────────────
  registerDevice(device_id, name = '', location = '') {
    return this.#req('/ingest/device/register', {
      method: 'POST',
      body: JSON.stringify({ device_id, name, location }),
    })
  }

  pendingCommand(deviceId) {
    return this.#req(`/ingest/device/${deviceId}/command`)
  }

  /** POST a fake sensor reading (useful for testing) */
  ingestSensor(device_id, soil_moisture, ph_level, temperature = null, humidity = null) {
    return this.#req('/ingest/sensor', {
      method: 'POST',
      body: JSON.stringify({ device_id, soil_moisture, ph_level, temperature, humidity }),
    })
  }

  // ── Analytics & Dashboard ─────────────────────────────
  /** Overall dashboard stats (total devices, unread alerts, open valves, latest readings) */
  dashboard() { return this.#req('/analytics/dashboard') }

  /** Aggregated summary for a single device over `hours` window */
  summary(deviceId, hours = 24) {
    return this.#req(`/analytics/summary/${deviceId}?hours=${hours}`)
  }

  /** Time-series [{timestamp, soil_moisture, ph_level, temperature, humidity}] */
  timeseries(deviceId, hours = 24) {
    return this.#req(`/analytics/timeseries/${deviceId}?hours=${hours}`)
  }

  /** Raw paginated readings */
  readings(deviceId, limit = 100) {
    return this.#req(`/analytics/readings/${deviceId}?limit=${limit}`)
  }

  // ── Alerts ────────────────────────────────────────────
  alerts(unreadOnly = false, limit = 30) {
    return this.#req(`/alerts/?unread_only=${unreadOnly}&limit=${limit}`)
  }

  deviceAlerts(deviceId, limit = 30) {
    return this.#req(`/alerts/${deviceId}?limit=${limit}`)
  }

  markAlertRead(id)  { return this.#req(`/alerts/${id}/read`, { method: 'PATCH' }) }
  markAllRead()      { return this.#req('/alerts/read-all', { method: 'PATCH' }) }
  deleteAlert(id)    { return this.#req(`/alerts/${id}`, { method: 'DELETE' }) }

  // ── Advisory / Recommendations ────────────────────────
  recommendations(deviceId, limit = 20) {
    return this.#req(`/advisory/recommendations/${deviceId}?limit=${limit}`)
  }

  applyRecommendation(id) {
    return this.#req(`/advisory/recommendations/${id}/apply`, { method: 'PATCH' })
  }

  triggerAnalysis(deviceId) {
    return this.#req(`/advisory/analyse/${deviceId}`, { method: 'POST' })
  }

  /** Upload leaf image for CNN disease detection */
  async detectDisease(deviceId, file) {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${BASE}/advisory/disease/${deviceId}`, {
      method:  'POST',
      headers: { Authorization: `Bearer ${this.token}` },
      body:    form,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail ?? 'Disease detection failed')
    }
    return res.json()
  }

  /** Fetch image from ESP32 camera and detect disease */
  async detectDiseaseFromCamera(deviceId, cameraUrl) {
    return this.#req(`/advisory/disease/camera/${deviceId}?camera_url=${encodeURIComponent(cameraUrl)}`, {
      method: 'POST',
    })
  }

  /** Start automatic camera capture every interval seconds */
  startAutoCapture(deviceId, cameraUrl, interval = 10) {
    return this.#req(`/advisory/auto-capture/start/${deviceId}?camera_url=${encodeURIComponent(cameraUrl)}&interval=${interval}`, {
      method: 'POST',
    })
  }

  /** Stop automatic camera capture */
  stopAutoCapture(deviceId) {
    return this.#req(`/advisory/auto-capture/stop/${deviceId}`, {
      method: 'POST',
    })
  }

  /** Get auto-capture status and latest result */
  getAutoCaptureStatus(deviceId) {
    return this.#req(`/advisory/auto-capture/status/${deviceId}`)
  }

  // ── Irrigation / Valve ────────────────────────────────
  /**
   * @param {string} deviceId
   * @param {'open'|'closed'} action
   */
  setValve(deviceId, action) {
    return this.#req('/irrigation/valve', {
      method: 'POST',
      body: JSON.stringify({
        device_id: deviceId,
        valve_id:  'valve_1',
        action,
        opened_by: 'dashboard',
      }),
    })
  }

  valveState(deviceId)      { return this.#req(`/irrigation/valve/${deviceId}`) }
  valveHistory(deviceId, limit = 20) {
    return this.#req(`/irrigation/valve/${deviceId}/history?limit=${limit}`)
  }

  createSchedule(deviceId, cron_expr, duration_mins = 30) {
    return this.#req('/irrigation/schedule', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, valve_id: 'valve_1', cron_expr, duration_mins }),
    })
  }

  schedules(deviceId) { return this.#req(`/irrigation/schedule/${deviceId}`) }

  deleteSchedule(id) { return this.#req(`/irrigation/schedule/${id}`, { method: 'DELETE' }) }

  // ── Reports ───────────────────────────────────────────
  /** @param {'daily'|'weekly'|'monthly'} type */
  generateReport(deviceId, type = 'daily') {
    return this.#req(`/reports/generate/${deviceId}?report_type=${type}`, { method: 'POST' })
  }

  reports(deviceId, limit = 20) { return this.#req(`/reports/${deviceId}?limit=${limit}`) }
  allReports(limit = 20)        { return this.#req(`/reports/?limit=${limit}`) }
  reportDetail(id)              { return this.#req(`/reports/detail/${id}`) }

  // ── Health ────────────────────────────────────────────
  health() { return this.#req('/health') }
}

// Export singleton
const api = new ApiService()
export default api
