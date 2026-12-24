import { APP_CONFIG, isFirebaseConfigured, type DataMode } from '@/config/appConfig'
import { apiClient } from './api/apiClient'
import { mockProvider } from './mock/mockProvider'
import type { NavigationRoute } from '@/types/navigation'

export function getEffectiveDataMode(): DataMode {
  if (APP_CONFIG.dataMode === 'FIREBASE' && !isFirebaseConfigured()) {
    return 'MOCK'
  }
  return APP_CONFIG.dataMode
}

/**
 * Calculates demo routes via FastAPI backend when available, falling back cleanly
 * to the local mock route service so the app always works offline.
 * Future upgrade: replace mock graph in FastAPI with a navigable-water A* algorithm.
 */
export async function requestSafeRoutes(params: {
  boatId: string
  destinationId: string
  originLat?: number | null
  originLng?: number | null
}): Promise<{ routes: NavigationRoute[]; usedBackend: boolean }> {
  if (APP_CONFIG.dataMode === 'API') {
    try {
      const routes = await apiClient.calculateRoute({
        boat_id: params.boatId,
        destination_id: params.destinationId,
        origin_lat: params.originLat,
        origin_lng: params.originLng,
      })
      return { routes, usedBackend: true }
    } catch {
      // gracefully fall back to local mock route generator
    }
  }
  const routes = mockProvider.setDestination(params.destinationId)
  return { routes, usedBackend: false }
}
