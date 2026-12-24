import { APP_CONFIG } from '@/config/appConfig'
import type {
  BoatStatus,
  DemoScenarioId,
  NavigationRoute,
  RiskAssessment,
  SafetyAlert,
  SensorMap,
} from '@/types/navigation'

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${path}`)
  }
  return (await res.json()) as T
}

export const apiClient = {
  async checkHealth(): Promise<{ status: string; mode: string; boat_id: string }> {
    return fetchJson('/api/health')
  },

  async getBoat(boatId = APP_CONFIG.boatId): Promise<BoatStatus> {
    return fetchJson(`/api/boat/${encodeURIComponent(boatId)}`)
  },

  async getSensors(boatId = APP_CONFIG.boatId): Promise<SensorMap> {
    const list = await fetchJson<Array<SensorMap['GPS-01']>>(
      `/api/sensors/${encodeURIComponent(boatId)}`
    )
    const map = {} as SensorMap
    for (const s of list) {
      map[s.sensor_id] = s
    }
    return map
  },

  async getRisk(boatId = APP_CONFIG.boatId): Promise<RiskAssessment> {
    return fetchJson(`/api/risk/${encodeURIComponent(boatId)}`)
  },

  async getRoutes(boatId = APP_CONFIG.boatId): Promise<NavigationRoute[]> {
    return fetchJson(`/api/routes/${encodeURIComponent(boatId)}`)
  },

  async calculateRoute(params: {
    boat_id: string
    destination_id: string
    origin_lat?: number | null
    origin_lng?: number | null
  }): Promise<NavigationRoute[]> {
    return fetchJson('/api/routes/calculate', {
      method: 'POST',
      body: JSON.stringify(params),
    })
  },

  async getAlerts(boatId = APP_CONFIG.boatId): Promise<SafetyAlert[]> {
    return fetchJson(`/api/alerts/${encodeURIComponent(boatId)}`)
  },

  async setScenario(scenario: DemoScenarioId): Promise<void> {
    await fetchJson('/api/scenario', {
      method: 'POST',
      body: JSON.stringify({ scenario }),
    })
  },

  async sendBoatControl(
    boatId: string,
    payload: {
      mode?: 'MANUAL' | 'ANCHORED' | 'STANDBY' | 'AUTO_ROUTE'
      throttle_mode?: 'NORMAL' | 'SLOW' | 'STOP'
      throttle_pct?: number
      steering_deg?: number
      direction?: 'STOP' | 'FORWARD' | 'REVERSE' | 'LEFT' | 'RIGHT'
      estop?: boolean
      anchor_dropped?: boolean
      nav_lights_on?: boolean
      sos_active?: boolean
      actor?: string
    }
  ): Promise<void> {
    await fetchJson(`/api/boat/${encodeURIComponent(boatId)}/control`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  createLiveSocket(boatId = APP_CONFIG.boatId): WebSocket {
    return new WebSocket(`${APP_CONFIG.wsBaseUrl}/ws/live/${encodeURIComponent(boatId)}`)
  },
}
