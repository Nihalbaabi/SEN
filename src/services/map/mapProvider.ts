import { APP_CONFIG } from '@/config/appConfig'
import type { SatelliteProviderConfig } from '@/types/map'

const ESRI_SATELLITE_TILES = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
]

const ESRI_LABELS_TILES = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
]

const OSM_VECTOR_RASTER_TILES = [
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
]

/**
 * Resolves the active satellite imagery provider strictly from environment variables.
 * Priority:
 *   1. VITE_MAPTILER_KEY   -> MapTiler Satellite v2
 *   2. VITE_MAPBOX_TOKEN   -> Mapbox Satellite raster tiles
 *   3. VITE_MAP_STYLE_URL  -> Custom raster URL template (contains {z})
 *   4. Default (keyless)   -> Esri World Imagery
 *
 * NOTE: Never embeds API keys in source code and never uses unauthorized Google tiles.
 */
export function resolveSatelliteProvider(): SatelliteProviderConfig {
  if (APP_CONFIG.mapTilerKey) {
    const key = encodeURIComponent(APP_CONFIG.mapTilerKey)
    return {
      id: 'maptiler',
      label: 'MapTiler Satellite',
      requiresKey: true,
      hasKey: true,
      tileUrls: [`https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${key}`],
      labelTileUrls: [`https://api.maptiler.com/maps/hybrid/{z}/{x}/{y}.png?key=${key}`],
      attribution: '© MapTiler © OpenStreetMap contributors',
      labelAttribution: '© MapTiler © OpenStreetMap contributors',
      maxZoom: 20,
      tileSize: 512,
    }
  }

  if (APP_CONFIG.mapboxToken) {
    const token = encodeURIComponent(APP_CONFIG.mapboxToken)
    return {
      id: 'mapbox',
      label: 'Mapbox Satellite',
      requiresKey: true,
      hasKey: true,
      tileUrls: [
        `https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}@2x.jpg?access_token=${token}`,
      ],
      labelTileUrls: ESRI_LABELS_TILES,
      attribution: '© Mapbox © OpenStreetMap © Maxar',
      labelAttribution: '© Mapbox © Esri © OpenStreetMap',
      maxZoom: 19,
      tileSize: 512,
    }
  }

  if (APP_CONFIG.mapStyleUrl && APP_CONFIG.mapStyleUrl.includes('{z}')) {
    return {
      id: 'custom',
      label: 'Custom Satellite Tiles',
      requiresKey: false,
      hasKey: true,
      tileUrls: [APP_CONFIG.mapStyleUrl],
      labelTileUrls: ESRI_LABELS_TILES,
      attribution: 'Custom imagery provider · © OpenStreetMap contributors',
      labelAttribution: 'Custom imagery · Esri reference labels',
      maxZoom: 19,
      tileSize: 256,
    }
  }

  return {
    id: 'esri',
    label: 'Esri World Imagery',
    requiresKey: false,
    hasKey: true,
    tileUrls: ESRI_SATELLITE_TILES,
    labelTileUrls: ESRI_LABELS_TILES,
    attribution: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    labelAttribution: 'Esri, Maxar, Earthstar Geographics, GIS User Community',
    maxZoom: 19,
    tileSize: 256,
  }
}

export function getSimpleVectorTiles(): {
  tiles: string[]
  attribution: string
  maxZoom: number
} {
  return {
    tiles: OSM_VECTOR_RASTER_TILES,
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
  }
}
