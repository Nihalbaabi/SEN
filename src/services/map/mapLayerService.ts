import type { BaseMapMode, MapLayerVisibility } from '@/types/map'
import type maplibregl from 'maplibre-gl'

export const BASE_LAYER_IDS = {
  satellite: 'naviq-base-satellite',
  labels: 'naviq-base-satellite-labels',
  vector: 'naviq-base-vector',
} as const

export const OVERLAY_LAYER_GROUPS = {
  recommendedRoute: ['naviq-route-rec-outline', 'naviq-route-rec', 'naviq-route-endpoints'],
  alternativeRoute: ['naviq-route-alt'],
  cautionZones: ['naviq-caution-fill', 'naviq-caution-line', 'naviq-caution-label'],
  dangerZones: ['naviq-danger-fill', 'naviq-danger-line', 'naviq-danger-label'],
  restrictedZones: ['naviq-restricted-fill', 'naviq-restricted-line', 'naviq-restricted-label'],
  unknownZones: ['naviq-unknown-fill', 'naviq-unknown-line', 'naviq-unknown-label'],
  harbourMarkers: ['naviq-harbour-dots', 'naviq-harbour-labels'],
} as const

function setLayerVis(map: maplibregl.Map, layerId: string, visible: boolean) {
  if (map.getLayer(layerId)) {
    map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
  }
}

/**
 * Reuses the live MapLibre instance to switch between Satellite,
 * Satellite + Labels, and Simple Vector Map without reloading overlays.
 */
export function applyBaseMapMode(
  map: maplibregl.Map,
  mode: BaseMapMode,
  satelliteEnabled: boolean
) {
  setLayerVis(
    map,
    BASE_LAYER_IDS.satellite,
    satelliteEnabled && (mode === 'satellite' || mode === 'satellite_labels')
  )
  setLayerVis(map, BASE_LAYER_IDS.labels, mode === 'satellite_labels')
  setLayerVis(map, BASE_LAYER_IDS.vector, mode === 'vector')
}

export function applyOverlayVisibility(map: maplibregl.Map, layers: MapLayerVisibility) {
  const showOverlays = layers.navigationOverlays
  Object.entries(OVERLAY_LAYER_GROUPS).forEach(([groupKey, ids]) => {
    const key = groupKey as keyof typeof OVERLAY_LAYER_GROUPS
    const on = showOverlays && layers[key]
    ids.forEach((id) => setLayerVis(map, id, on))
  })
}
