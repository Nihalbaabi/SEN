import type { StyleSpecification } from 'maplibre-gl'
import { getSimpleVectorTiles, resolveSatelliteProvider } from '@/services/map/mapProvider'
import { BASE_LAYER_IDS } from '@/services/map/mapLayerService'
import type { BaseMapMode } from '@/types/map'

export const SATELLITE_SOURCE_ID = 'naviq-satellite-source'
export const LABELS_SOURCE_ID = 'naviq-labels-source'
export const VECTOR_SOURCE_ID = 'naviq-vector-source'

/**
 * Builds a single MapLibre v8 style containing all three switchable base layers:
 *   1. High-resolution Satellite Imagery (default visible)
 *   2. Reference Place / Boundary Labels overlay (for Satellite + Labels mode)
 *   3. Simple OSM Raster Map (alternative light view)
 *
 * Switching between modes simply toggles layer visibility on the existing map
 * instance — avoiding flicker, re-initialization, or lost GeoJSON overlays.
 */
export function buildMarineSatelliteStyle(initialMode: BaseMapMode = 'satellite_labels'): StyleSpecification {
  const provider = resolveSatelliteProvider()
  const vector = getSimpleVectorTiles()

  return {
    version: 8,
    name: `NaviQ Marine Satellite (${provider.label})`,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      [SATELLITE_SOURCE_ID]: {
        type: 'raster',
        tiles: provider.tileUrls,
        tileSize: provider.tileSize,
        maxzoom: provider.maxZoom,
        attribution: provider.attribution,
      },
      [LABELS_SOURCE_ID]: {
        type: 'raster',
        tiles: provider.labelTileUrls,
        tileSize: 256,
        maxzoom: 19,
        attribution: provider.labelAttribution,
      },
      [VECTOR_SOURCE_ID]: {
        type: 'raster',
        tiles: vector.tiles,
        tileSize: 256,
        maxzoom: vector.maxZoom,
        attribution: vector.attribution,
      },
    },
    layers: [
      {
        id: 'naviq-ocean-backdrop',
        type: 'background',
        paint: { 'background-color': '#071B2E' },
      },
      {
        id: BASE_LAYER_IDS.satellite,
        type: 'raster',
        source: SATELLITE_SOURCE_ID,
        layout: {
          visibility:
            initialMode === 'satellite' || initialMode === 'satellite_labels'
              ? 'visible'
              : 'none',
        },
        paint: {
          'raster-opacity': 1,
          'raster-contrast': 0.06,
          'raster-saturation': 0.08,
        },
      },
      {
        id: BASE_LAYER_IDS.labels,
        type: 'raster',
        source: LABELS_SOURCE_ID,
        layout: {
          visibility: initialMode === 'satellite_labels' ? 'visible' : 'none',
        },
        paint: {
          'raster-opacity': 0.92,
        },
      },
      {
        id: BASE_LAYER_IDS.vector,
        type: 'raster',
        source: VECTOR_SOURCE_ID,
        layout: {
          visibility: initialMode === 'vector' ? 'visible' : 'none',
        },
        paint: {
          'raster-opacity': 1,
        },
      },
    ],
  }
}
