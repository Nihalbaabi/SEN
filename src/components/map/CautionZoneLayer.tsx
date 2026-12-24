import { useEffect } from 'react'
import type maplibregl from 'maplibre-gl'
import type { FeatureCollection, Polygon } from 'geojson'
import type { MapZoneProperties } from '@/types/navigation'

interface CautionZoneLayerProps {
  map: maplibregl.Map | null
  cautionZones: FeatureCollection<Polygon, MapZoneProperties>
  unknownZones: FeatureCollection<Polygon, MapZoneProperties>
  showCaution: boolean
  showUnknown: boolean
}

export function CautionZoneLayer({
  map,
  cautionZones,
  unknownZones,
  showCaution,
  showUnknown,
}: CautionZoneLayerProps) {
  useEffect(() => {
    if (!map) return

    const apply = () => {
      const cSrc = map.getSource('naviq-caution-source') as maplibregl.GeoJSONSource | undefined
      if (cSrc) cSrc.setData(cautionZones)
      else map.addSource('naviq-caution-source', { type: 'geojson', data: cautionZones })

      const uSrc = map.getSource('naviq-unknown-source') as maplibregl.GeoJSONSource | undefined
      if (uSrc) uSrc.setData(unknownZones)
      else map.addSource('naviq-unknown-source', { type: 'geojson', data: unknownZones })

      if (!map.getLayer('naviq-caution-fill')) {
        map.addLayer({
          id: 'naviq-caution-fill',
          type: 'fill',
          source: 'naviq-caution-source',
          paint: { 'fill-color': '#F59E0B', 'fill-opacity': 0.28 },
        })
      }
      if (!map.getLayer('naviq-caution-line')) {
        map.addLayer({
          id: 'naviq-caution-line',
          type: 'line',
          source: 'naviq-caution-source',
          paint: {
            'line-color': '#FBBF24',
            'line-width': 2.5,
            'line-dasharray': [3, 2],
          },
        })
      }
      if (!map.getLayer('naviq-caution-label')) {
        map.addLayer({
          id: 'naviq-caution-label',
          type: 'symbol',
          source: 'naviq-caution-source',
          layout: {
            'text-field': ['get', 'short_label'],
            'text-size': 10,
            'text-font': ['Noto Sans Bold'],
            'text-allow-overlap': true,
          },
          paint: {
            'text-color': '#FFFFFF',
            'text-halo-color': '#78350F',
            'text-halo-width': 2.2,
          },
        })
      }

      if (!map.getLayer('naviq-unknown-fill')) {
        map.addLayer({
          id: 'naviq-unknown-fill',
          type: 'fill',
          source: 'naviq-unknown-source',
          paint: { 'fill-color': '#94A3B8', 'fill-opacity': 0.36 },
        })
      }
      if (!map.getLayer('naviq-unknown-line')) {
        map.addLayer({
          id: 'naviq-unknown-line',
          type: 'line',
          source: 'naviq-unknown-source',
          paint: {
            'line-color': '#E2E8F0',
            'line-width': 2,
            'line-dasharray': [1.5, 1.5],
          },
        })
      }
      if (!map.getLayer('naviq-unknown-label')) {
        map.addLayer({
          id: 'naviq-unknown-label',
          type: 'symbol',
          source: 'naviq-unknown-source',
          layout: {
            'text-field': ['get', 'short_label'],
            'text-size': 10,
            'text-font': ['Noto Sans Bold'],
            'text-allow-overlap': true,
          },
          paint: {
            'text-color': '#FFFFFF',
            'text-halo-color': '#1E293B',
            'text-halo-width': 2.2,
          },
        })
      }

      const cVis = showCaution ? 'visible' : 'none'
      ;['naviq-caution-fill', 'naviq-caution-line', 'naviq-caution-label'].forEach((id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', cVis)
      })
      const uVis = showUnknown ? 'visible' : 'none'
      ;['naviq-unknown-fill', 'naviq-unknown-line', 'naviq-unknown-label'].forEach((id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', uVis)
      })
    }

    if (map.isStyleLoaded()) apply()
    else map.once('load', apply)
  }, [map, cautionZones, unknownZones, showCaution, showUnknown])

  return null
}
