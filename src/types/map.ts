export type LocationType = 'harbour' | 'river' | 'estuary' | 'lake' | 'coastal'

export type BaseMapMode = 'satellite' | 'satellite_labels' | 'vector'

export type UnifiedMapMode = 'satellite' | 'hybrid' | '3d'

export type MapEngine = 'google' | 'maplibre'

export type OrientationMode = 'north_up' | 'heading_up'

export type SatelliteProviderId = 'esri' | 'maptiler' | 'mapbox' | 'custom'

export const MAP_ZOOM_PRESETS = {
  harbourOverview: 16,
  normalNavigation: 18,
  closeInspection: 19,
  maxSupportedFallback: 20,
} as const

export interface MapCameraState {
  lat: number
  lng: number
  zoom: number
  bearing: number
}

export interface ImageryDiagnostics {
  providerLabel: string
  engine: MapEngine
  mapMode: UnifiedMapMode
  orientation: OrientationMode
  zoom: number
  centerLat: number
  centerLng: number
  maxZoom: number | null
  imageryDate: string | null
  resolutionMeta: string | null
  tileErrors: number
  lastError: string | null
}

export interface TestLocation {
  location_id: string
  name: string
  region?: string
  latitude: number
  longitude: number
  zoom: number
  location_type: LocationType
  simulation_enabled: boolean
  is_default?: boolean
  /** Offset in degrees used to place initial demo overlays into adjacent water */
  water_bearing_deg?: number
}

export interface GeocodingResult {
  id: string
  name: string
  displayName: string
  subtitle: string
  latitude: number
  longitude: number
  locationType: LocationType
  bbox?: [number, number, number, number]
  source: 'photon' | 'maptiler' | 'coordinates' | 'preset'
}

export interface MapLayerVisibility {
  satelliteImagery: boolean
  navigationOverlays: boolean
  boatLocation: boolean
  recommendedRoute: boolean
  alternativeRoute: boolean
  cautionZones: boolean
  dangerZones: boolean
  restrictedZones: boolean
  unknownZones: boolean
  harbourMarkers: boolean
}

export const DEFAULT_LAYER_VISIBILITY: MapLayerVisibility = {
  satelliteImagery: true,
  navigationOverlays: true,
  boatLocation: true,
  recommendedRoute: true,
  alternativeRoute: true,
  cautionZones: true,
  dangerZones: true,
  restrictedZones: true,
  unknownZones: true,
  harbourMarkers: true,
}

export interface SatelliteProviderConfig {
  id: SatelliteProviderId
  label: string
  requiresKey: boolean
  hasKey: boolean
  tileUrls: string[]
  labelTileUrls: string[]
  attribution: string
  labelAttribution: string
  maxZoom: number
  tileSize: 256 | 512
}

/**
 * Common imperative camera/viewport interface implemented by both
 * Google Maps (2D / 3D) and MapLibre GL JS providers so UI controls stay
 * completely independent of the underlying map engine.
 */
export interface MapEngineHandle {
  zoomIn: () => void
  zoomOut: () => void
  flyTo: (lat: number, lng: number, zoom?: number, bearing?: number) => void
  resetView: (lat: number, lng: number, zoom: number) => void
  getCamera?: () => MapCameraState | null
  setBearing?: (bearing: number) => void
  getMaxZoom?: () => number | null
}
