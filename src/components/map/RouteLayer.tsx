import { useEffect } from 'react'
import maplibregl from 'maplibre-gl'
import type { FeatureCollection, LineString, Point } from 'geojson'
import type { NavigationRoute } from '@/types/navigation'
import { formatTravelTime } from '@/utils/formatters'

interface RouteLayerProps {
  map: maplibregl.Map | null
  routes: NavigationRoute[]
  selectedRouteId: string | null
  showRecommended: boolean
  showAlternative: boolean
}

const SOURCE_ID = 'naviq-routes-source'
const ENDPOINTS_SOURCE_ID = 'naviq-route-endpoints-source'
const REC_OUTLINE_LAYER = 'naviq-route-rec-outline'
const REC_LAYER = 'naviq-route-rec'
const ALT_LAYER = 'naviq-route-alt'
const ENDPOINTS_LAYER = 'naviq-route-endpoints'

export function RouteLayer({
  map,
  routes,
  selectedRouteId,
  showRecommended,
  showAlternative,
}: RouteLayerProps) {
  useEffect(() => {
    if (!map) return

    const geojson: FeatureCollection<LineString> = {
      type: 'FeatureCollection',
      features: routes.map((r) => ({
        type: 'Feature',
        properties: {
          id: r.id,
          name: r.name,
          destination_name: r.destination_name,
          is_recommended: r.is_recommended,
          is_selected: r.id === selectedRouteId,
          risk_level: r.risk_level,
          distance_km: r.distance_km,
          estimated_time_min: r.estimated_time_min,
          disclaimer: r.disclaimer,
        },
        geometry: r.geometry,
      })),
    }

    const recommended = routes.find((r) => r.is_recommended) ?? routes[0]
    const endpoints: FeatureCollection<Point> = {
      type: 'FeatureCollection',
      features: recommended && recommended.geometry.coordinates.length >= 2
        ? [
            {
              type: 'Feature',
              properties: { kind: 'start', label: 'Start (Demo)' },
              geometry: { type: 'Point', coordinates: recommended.geometry.coordinates[0] },
            },
            {
              type: 'Feature',
              properties: { kind: 'end', label: recommended.destination_name },
              geometry: {
                type: 'Point',
                coordinates:
                  recommended.geometry.coordinates[recommended.geometry.coordinates.length - 1],
              },
            },
          ]
        : [],
    }

    const applyLayers = () => {
      const existing = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined
      if (existing) existing.setData(geojson)
      else map.addSource(SOURCE_ID, { type: 'geojson', data: geojson })

      const existingEnd = map.getSource(ENDPOINTS_SOURCE_ID) as
        | maplibregl.GeoJSONSource
        | undefined
      if (existingEnd) existingEnd.setData(endpoints)
      else map.addSource(ENDPOINTS_SOURCE_ID, { type: 'geojson', data: endpoints })

      if (!map.getLayer(ALT_LAYER)) {
        map.addLayer({
          id: ALT_LAYER,
          type: 'line',
          source: SOURCE_ID,
          filter: ['==', ['get', 'is_recommended'], false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#38BDF8',
            'line-width': ['case', ['boolean', ['get', 'is_selected'], false], 6, 4],
            'line-dasharray': [2.2, 1.8],
            'line-opacity': 0.95,
          },
        })
      }

      if (!map.getLayer(REC_OUTLINE_LAYER)) {
        map.addLayer({
          id: REC_OUTLINE_LAYER,
          type: 'line',
          source: SOURCE_ID,
          filter: ['==', ['get', 'is_recommended'], true],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#052E16',
            'line-width': 10,
            'line-opacity': 0.82,
          },
        })
      }

      if (!map.getLayer(REC_LAYER)) {
        map.addLayer({
          id: REC_LAYER,
          type: 'line',
          source: SOURCE_ID,
          filter: ['==', ['get', 'is_recommended'], true],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#22C55E',
            'line-width': 5.5,
            'line-opacity': 1,
          },
        })
      }

      if (!map.getLayer(ENDPOINTS_LAYER)) {
        map.addLayer({
          id: ENDPOINTS_LAYER,
          type: 'circle',
          source: ENDPOINTS_SOURCE_ID,
          paint: {
            'circle-radius': ['case', ['==', ['get', 'kind'], 'end'], 8, 6],
            'circle-color': ['case', ['==', ['get', 'kind'], 'end'], '#16A34A', '#FFFFFF'],
            'circle-stroke-width': 2.5,
            'circle-stroke-color': ['case', ['==', ['get', 'kind'], 'end'], '#FFFFFF', '#16A34A'],
          },
        })
      }

      const recVis = showRecommended ? 'visible' : 'none'
      const altVis = showAlternative ? 'visible' : 'none'
      ;[REC_OUTLINE_LAYER, REC_LAYER, ENDPOINTS_LAYER].forEach((id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', recVis)
      })
      if (map.getLayer(ALT_LAYER)) map.setLayoutProperty(ALT_LAYER, 'visibility', altVis)
    }

    if (map.isStyleLoaded()) applyLayers()
    else map.once('load', applyLayers)

    const onRouteClick = (e: maplibregl.MapLayerMouseEvent) => {
      const f = e.features?.[0]
      if (!f?.properties) return
      const p = f.properties as Record<string, string | number | boolean>
      const isRec = p.is_recommended === true || p.is_recommended === 'true'
      new maplibregl.Popup({ maxWidth: '250px' })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0F172A;line-height:1.45;">
            <strong style="display:block;font-size:13px;color:${isRec ? '#15803D' : '#0369A1'};">
              ${isRec ? 'Recommended Route (Demo)' : 'Alternative Route (Demo)'}
            </strong>
            <div><strong>Destination:</strong> ${p.destination_name || ''}</div>
            <div><strong>Distance:</strong> ${Number(p.distance_km || 0).toFixed(2)} km</div>
            <div><strong>Est. Time:</strong> ${formatTravelTime(Number(p.estimated_time_min || 0))}</div>
            <div><strong>Risk:</strong> ${p.risk_level || 'UNKNOWN'}</div>
            <p style="margin:6px 0 0;padding:4px 6px;border-radius:6px;background:#FEF3C7;color:#78350F;font-size:10px;font-weight:700;">
              ${p.disclaimer || 'DEMO DATA — Not for real navigation.'}
            </p>
          </div>`
        )
        .addTo(map)
    }

    const bind = () => {
      ;[REC_LAYER, ALT_LAYER].forEach((id) => {
        if (map.getLayer(id)) {
          map.on('click', id, onRouteClick)
        }
      })
    }
    if (map.isStyleLoaded()) bind()
    else map.once('load', bind)

    return () => {
      ;[REC_LAYER, ALT_LAYER].forEach((id) => {
        try {
          map.off('click', id, onRouteClick)
        } catch {
          // ignore on unmount
        }
      })
    }
  }, [map, routes, selectedRouteId, showRecommended, showAlternative])

  return null
}
