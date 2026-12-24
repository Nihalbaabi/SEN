import { useEffect } from 'react'
import type maplibregl from 'maplibre-gl'
import type { FeatureCollection, Polygon } from 'geojson'
import type { MapZoneProperties } from '@/types/navigation'

interface DangerZoneLayerProps {
  map: maplibregl.Map | null
  dangerZones: FeatureCollection<Polygon, MapZoneProperties>
  restrictedZones: FeatureCollection<Polygon, MapZoneProperties>
  showDanger: boolean
  showRestricted: boolean
}

function createStripePattern(color: string, bgColor: string, angleDeg = 45): ImageData {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.translate(size / 2, size / 2)
  ctx.rotate((angleDeg * Math.PI) / 180)
  ctx.translate(-size / 2, -size / 2)
  for (let i = -size; i < size * 2; i += 12) {
    ctx.beginPath()
    ctx.moveTo(i, -size)
    ctx.lineTo(i, size * 2)
    ctx.stroke()
  }
  return ctx.getImageData(0, 0, size, size)
}

export function DangerZoneLayer({
  map,
  dangerZones,
  restrictedZones,
  showDanger,
  showRestricted,
}: DangerZoneLayerProps) {
  useEffect(() => {
    if (!map) return

    const apply = () => {
      if (!map.hasImage('naviq-danger-pattern')) {
        map.addImage(
          'naviq-danger-pattern',
          createStripePattern('rgba(239,68,68,0.68)', 'rgba(220,38,38,0.22)', 45)
        )
      }
      if (!map.hasImage('naviq-restricted-pattern')) {
        map.addImage(
          'naviq-restricted-pattern',
          createStripePattern('rgba(234,88,12,0.72)', 'rgba(124,45,18,0.24)', -45)
        )
      }

      const dSrc = map.getSource('naviq-danger-source') as maplibregl.GeoJSONSource | undefined
      if (dSrc) dSrc.setData(dangerZones)
      else map.addSource('naviq-danger-source', { type: 'geojson', data: dangerZones })

      const rSrc = map.getSource('naviq-restricted-source') as
        | maplibregl.GeoJSONSource
        | undefined
      if (rSrc) rSrc.setData(restrictedZones)
      else map.addSource('naviq-restricted-source', { type: 'geojson', data: restrictedZones })

      if (!map.getLayer('naviq-danger-fill')) {
        map.addLayer({
          id: 'naviq-danger-fill',
          type: 'fill',
          source: 'naviq-danger-source',
          paint: { 'fill-pattern': 'naviq-danger-pattern', 'fill-opacity': 0.92 },
        })
      }
      if (!map.getLayer('naviq-danger-line')) {
        map.addLayer({
          id: 'naviq-danger-line',
          type: 'line',
          source: 'naviq-danger-source',
          paint: { 'line-color': '#EF4444', 'line-width': 3 },
        })
      }
      if (!map.getLayer('naviq-danger-label')) {
        map.addLayer({
          id: 'naviq-danger-label',
          type: 'symbol',
          source: 'naviq-danger-source',
          layout: {
            'text-field': ['get', 'short_label'],
            'text-size': 11,
            'text-font': ['Noto Sans Bold'],
            'text-allow-overlap': true,
          },
          paint: {
            'text-color': '#FFFFFF',
            'text-halo-color': '#7F1D1D',
            'text-halo-width': 2.2,
          },
        })
      }

      if (!map.getLayer('naviq-restricted-fill')) {
        map.addLayer({
          id: 'naviq-restricted-fill',
          type: 'fill',
          source: 'naviq-restricted-source',
          paint: { 'fill-pattern': 'naviq-restricted-pattern', 'fill-opacity': 0.92 },
        })
      }
      if (!map.getLayer('naviq-restricted-line')) {
        map.addLayer({
          id: 'naviq-restricted-line',
          type: 'line',
          source: 'naviq-restricted-source',
          paint: {
            'line-color': '#FB923C',
            'line-width': 2.5,
            'line-dasharray': [2, 1.5],
          },
        })
      }
      if (!map.getLayer('naviq-restricted-label')) {
        map.addLayer({
          id: 'naviq-restricted-label',
          type: 'symbol',
          source: 'naviq-restricted-source',
          layout: {
            'text-field': ['get', 'short_label'],
            'text-size': 10,
            'text-font': ['Noto Sans Bold'],
            'text-allow-overlap': true,
          },
          paint: {
            'text-color': '#FFFFFF',
            'text-halo-color': '#7C2D12',
            'text-halo-width': 2.2,
          },
        })
      }

      const dVis = showDanger ? 'visible' : 'none'
      ;['naviq-danger-fill', 'naviq-danger-line', 'naviq-danger-label'].forEach((id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', dVis)
      })
      const rVis = showRestricted ? 'visible' : 'none'
      ;['naviq-restricted-fill', 'naviq-restricted-line', 'naviq-restricted-label'].forEach(
        (id) => {
          if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', rVis)
        }
      )
    }

    if (map.isStyleLoaded()) apply()
    else map.once('load', apply)
  }, [map, dangerZones, restrictedZones, showDanger, showRestricted])

  return null
}
