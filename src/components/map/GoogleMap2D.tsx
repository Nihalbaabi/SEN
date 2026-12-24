import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react'
import { loadGoogleMapsApi } from '@/services/map/googleMapsLoader'
import type { GeneratedDemoOverlaySet } from '@/services/map/demoLocationService'
import type { BoatStatus, NavigationRoute } from '@/types/navigation'
import type {
  MapCameraState,
  MapEngineHandle,
  MapLayerVisibility,
  TestLocation,
} from '@/types/map'
import { formatCoords, formatHeading, formatSpeed, formatTravelTime } from '@/utils/formatters'

interface GoogleMap2DProps {
  mode: 'satellite' | 'hybrid'
  initialCamera?: MapCameraState | null
  testLocation: TestLocation
  boat: BoatStatus
  overlaySet: GeneratedDemoOverlaySet
  routes: NavigationRoute[]
  selectedRouteId: string | null
  layers: MapLayerVisibility
  onReady?: () => void
  onError?: (message: string) => void
  onCameraChange?: (camera: MapCameraState) => void
  onUserInteract?: () => void
  onMaxZoomDetected?: (maxZoom: number | null) => void
}

function makeBoatIcon(headingDeg: number, online: boolean): google.maps.Symbol {
  return {
    path: 'M 0 -14 L 10 10 L 0 5 L -10 10 Z',
    fillColor: online ? '#0284C7' : '#64748B',
    fillOpacity: 1,
    strokeColor: '#FFFFFF',
    strokeWeight: 2.2,
    rotation: headingDeg,
    scale: 1.35,
    anchor: new google.maps.Point(0, 0),
  }
}

export const GoogleMap2D = forwardRef<MapEngineHandle, GoogleMap2DProps>(
  function GoogleMap2D(
    {
      mode,
      initialCamera,
      testLocation,
      boat,
      overlaySet,
      routes,
      selectedRouteId,
      layers,
      onReady,
      onError,
      onCameraChange,
      onUserInteract,
      onMaxZoomDetected,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null)
    const mapRef = useRef<google.maps.Map | null>(null)
    const maxZoomRef = useRef<number | null>(null)
    const infoWindowRef = useRef<google.maps.InfoWindow | null>(null)
    const boatMarkerRef = useRef<google.maps.Marker | null>(null)
    const overlaysRef = useRef<Array<{ setMap: (m: google.maps.Map | null) => void }>>([])
    const prevLocIdRef = useRef<string>(testLocation.location_id)

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const m = mapRef.current
        if (!m) return
        const next = (m.getZoom() ?? 18) + 1
        const cap = maxZoomRef.current ?? 20
        m.setZoom(Math.min(cap, next))
      },
      zoomOut: () => {
        const m = mapRef.current
        if (m) m.setZoom(Math.max(4, (m.getZoom() ?? 18) - 1))
      },
      flyTo: (lat: number, lng: number, zoom?: number, bearing?: number) => {
        const m = mapRef.current
        if (!m) return
        m.panTo({ lat, lng })
        if (zoom !== undefined) {
          const cap = maxZoomRef.current ?? 20
          m.setZoom(Math.min(cap, zoom))
        }
        if (bearing !== undefined) m.setHeading(bearing)
      },
      resetView: (lat: number, lng: number, zoom: number) => {
        const m = mapRef.current
        if (!m) return
        m.setHeading(0)
        m.setTilt(0)
        m.panTo({ lat, lng })
        m.setZoom(zoom)
      },
      getCamera: () => {
        const m = mapRef.current
        const c = m?.getCenter()
        if (!m || !c) return null
        return {
          lat: c.lat(),
          lng: c.lng(),
          zoom: m.getZoom() ?? 18,
          bearing: m.getHeading() ?? 0,
        }
      },
      setBearing: (bearing: number) => {
        mapRef.current?.setHeading(bearing)
      },
      getMaxZoom: () => maxZoomRef.current,
    }))

    // Initialize Google Map once (top-down satellite/hybrid, never auto-tilts)
    useEffect(() => {
      let active = true
      loadGoogleMapsApi()
        .then(async (gmaps) => {
          if (!active || !containerRef.current) return
          const { Map } = (await gmaps.importLibrary('maps')) as google.maps.MapsLibrary
          if (!active || !containerRef.current) return

          const startLat = initialCamera?.lat ?? testLocation.latitude
          const startLng = initialCamera?.lng ?? testLocation.longitude
          const startZoom = initialCamera?.zoom ?? testLocation.zoom
          const startBearing = initialCamera?.bearing ?? 0

          const map = new Map(containerRef.current, {
            center: { lat: startLat, lng: startLng },
            zoom: startZoom,
            mapTypeId: mode,
            tilt: 0,
            heading: startBearing,
            disableDefaultUI: true,
            gestureHandling: 'greedy',
            clickableIcons: false,
            styles: [],
          })
          mapRef.current = map
          infoWindowRef.current = new gmaps.InfoWindow()

          map.addListener('dragstart', () => onUserInteract?.())
          map.addListener('idle', () => {
            const c = map.getCenter()
            if (!c) return
            onCameraChange?.({
              lat: c.lat(),
              lng: c.lng(),
              zoom: map.getZoom() ?? startZoom,
              bearing: map.getHeading() ?? 0,
            })
          })

          // Query Google's real satellite MaxZoomService metadata for current point
          try {
            const maxZoomSvc = new gmaps.MaxZoomService()
            maxZoomSvc.getMaxZoomAtLatLng({ lat: startLat, lng: startLng }, (res) => {
              if (!active) return
              if (res?.status === gmaps.MaxZoomStatus.OK && typeof res.zoom === 'number') {
                maxZoomRef.current = res.zoom
                onMaxZoomDetected?.(res.zoom)
              } else {
                maxZoomRef.current = null
                onMaxZoomDetected?.(null)
              }
            })
          } catch {
            onMaxZoomDetected?.(null)
          }

          onReady?.()
        })
        .catch((err) => {
          if (active) onError?.(err instanceof Error ? err.message : 'Google Maps failed to load.')
        })

      return () => {
        active = false
        overlaysRef.current.forEach((o) => o.setMap(null))
        overlaysRef.current = []
        boatMarkerRef.current?.setMap(null)
        boatMarkerRef.current = null
        mapRef.current = null
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Switch between SATELLITE and HYBRID without recreating map
    useEffect(() => {
      if (!mapRef.current) return
      mapRef.current.setMapTypeId(mode)
      mapRef.current.setTilt(0)
    }, [mode])

    // Re-center when user selects a new TestLocation
    useEffect(() => {
      if (!mapRef.current) return
      if (prevLocIdRef.current !== testLocation.location_id) {
        prevLocIdRef.current = testLocation.location_id
        mapRef.current.panTo({ lat: testLocation.latitude, lng: testLocation.longitude })
        mapRef.current.setZoom(testLocation.zoom)
      }
    }, [testLocation])

    // Render all GeoJSON overlays (zones, routes, waypoints)
    useEffect(() => {
      const map = mapRef.current
      if (!map || !window.google?.maps) return

      // Clear previous overlay batch
      overlaysRef.current.forEach((o) => o.setMap(null))
      overlaysRef.current = []

      if (!layers.navigationOverlays) return
      const infoWindow = infoWindowRef.current

      const addZones = (
        features: GeneratedDemoOverlaySet['dangerZones']['features'],
        style: {
          fillColor: string
          fillOpacity: number
          strokeColor: string
          strokeWeight: number
          dashed?: boolean
        }
      ) => {
        features.forEach((f) => {
          const ring = f.geometry.coordinates[0] || []
          const paths = ring.map(([lng, lat]) => ({ lat, lng }))
          const poly = new google.maps.Polygon({
            paths,
            fillColor: style.fillColor,
            fillOpacity: style.fillOpacity,
            strokeColor: style.strokeColor,
            strokeWeight: style.strokeWeight,
            strokeOpacity: style.dashed ? 0.9 : 1,
            map,
          })
          poly.addListener('click', (e: google.maps.PolyMouseEvent) => {
            if (!infoWindow || !e.latLng) return
            const p = f.properties
            infoWindow.setContent(
              `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0F172A;max-width:230px;">
                <strong style="display:block;font-size:13px;color:#0A192F;">${p.name}</strong>
                <p style="margin:4px 0 0;">${p.description}</p>
                <p style="margin:6px 0 0;padding:3px 6px;border-radius:6px;background:#FEF3C7;color:#78350F;font-size:10px;font-weight:700;">
                  ${p.disclaimer}
                </p>
              </div>`
            )
            infoWindow.setPosition(e.latLng)
            infoWindow.open({ map })
          })
          overlaysRef.current.push(poly)
        })
      }

      if (layers.dangerZones) {
        addZones(overlaySet.dangerZones.features, {
          fillColor: '#DC2626',
          fillOpacity: 0.34,
          strokeColor: '#EF4444',
          strokeWeight: 3,
        })
      }
      if (layers.restrictedZones) {
        addZones(overlaySet.restrictedZones.features, {
          fillColor: '#9A3412',
          fillOpacity: 0.32,
          strokeColor: '#FB923C',
          strokeWeight: 2.5,
          dashed: true,
        })
      }
      if (layers.cautionZones) {
        addZones(overlaySet.cautionZones.features, {
          fillColor: '#F59E0B',
          fillOpacity: 0.28,
          strokeColor: '#FBBF24',
          strokeWeight: 2.5,
          dashed: true,
        })
      }
      if (layers.unknownZones) {
        addZones(overlaySet.unknownZones.features, {
          fillColor: '#64748B',
          fillOpacity: 0.38,
          strokeColor: '#E2E8F0',
          strokeWeight: 2,
          dashed: true,
        })
      }

      // Routes
      routes.forEach((route) => {
        if (route.is_recommended && !layers.recommendedRoute) return
        if (!route.is_recommended && !layers.alternativeRoute) return

        const path = route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }))

        if (route.is_recommended) {
          const outline = new google.maps.Polyline({
            path,
            strokeColor: '#052E16',
            strokeOpacity: 0.85,
            strokeWeight: 10,
            map,
          })
          const mainLine = new google.maps.Polyline({
            path,
            strokeColor: '#22C55E',
            strokeOpacity: 1,
            strokeWeight: 5.5,
            map,
          })
          mainLine.addListener('click', (e: google.maps.PolyMouseEvent) => {
            if (!infoWindow || !e.latLng) return
            infoWindow.setContent(
              `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0F172A;max-width:240px;">
                <strong style="color:#15803D;">Recommended Route (Demo)</strong>
                <div><strong>Destination:</strong> ${route.destination_name}</div>
                <div><strong>Distance:</strong> ${route.distance_km.toFixed(2)} km</div>
                <div><strong>Est. Time:</strong> ${formatTravelTime(route.estimated_time_min)}</div>
                <p style="margin:6px 0 0;padding:3px 6px;border-radius:6px;background:#FEF3C7;color:#78350F;font-size:10px;font-weight:700;">
                  ${route.disclaimer}
                </p>
              </div>`
            )
            infoWindow.setPosition(e.latLng)
            infoWindow.open({ map })
          })
          overlaysRef.current.push(outline, mainLine)

          // Start & destination dots
          if (path.length >= 2) {
            const destMarker = new google.maps.Marker({
              position: path[path.length - 1],
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: '#16A34A',
                fillOpacity: 1,
                strokeColor: '#FFFFFF',
                strokeWeight: 2.5,
              },
              title: route.destination_name,
              map,
            })
            overlaysRef.current.push(destMarker)
          }
        } else {
          const altLine = new google.maps.Polyline({
            path,
            strokeOpacity: 0,
            icons: [
              {
                icon: {
                  path: 'M 0,-1 0,1',
                  strokeOpacity: 1,
                  strokeColor: '#38BDF8',
                  strokeWeight: route.id === selectedRouteId ? 6 : 4,
                  scale: 3,
                },
                offset: '0',
                repeat: '16px',
              },
            ],
            map,
          })
          altLine.addListener('click', (e: google.maps.PolyMouseEvent) => {
            if (!infoWindow || !e.latLng) return
            infoWindow.setContent(
              `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0F172A;max-width:240px;">
                <strong style="color:#0369A1;">Alternative Route (Demo)</strong>
                <div><strong>Destination:</strong> ${route.destination_name}</div>
                <div><strong>Distance:</strong> ${route.distance_km.toFixed(2)} km</div>
                <div><strong>Est. Time:</strong> ${formatTravelTime(route.estimated_time_min)}</div>
                <p style="margin:6px 0 0;padding:3px 6px;border-radius:6px;background:#FEF3C7;color:#78350F;font-size:10px;font-weight:700;">
                  ${route.disclaimer}
                </p>
              </div>`
            )
            infoWindow.setPosition(e.latLng)
            infoWindow.open({ map })
          })
          overlaysRef.current.push(altLine)
        }
      })

      // Harbour / waypoint markers
      if (layers.harbourMarkers) {
        overlaySet.harbourPoints.features.forEach((pt) => {
          const [lng, lat] = pt.geometry.coordinates
          const marker = new google.maps.Marker({
            position: { lat, lng },
            title: pt.properties.name,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 6.5,
              fillColor: '#0284C7',
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 2,
            },
            label: {
              text: pt.properties.short_label,
              color: '#FFFFFF',
              fontSize: '11px',
              fontWeight: 'bold',
              className: 'bg-[#0A192F]/80 px-1 rounded',
            },
            map,
          })
          marker.addListener('click', () => {
            if (!infoWindow) return
            infoWindow.setContent(
              `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0F172A;">
                <strong>${pt.properties.name}</strong>
                <p style="margin:4px 0 0;">${pt.properties.description}</p>
              </div>`
            )
            infoWindow.open({ map, anchor: marker })
          })
          overlaysRef.current.push(marker)
        })
      }
    }, [overlaySet, routes, selectedRouteId, layers])

    // Update live boat marker smoothly without recreating overlays
    useEffect(() => {
      const map = mapRef.current
      if (!map || !window.google?.maps) return

      const hasCoords = boat.latitude !== null && boat.longitude !== null
      if (!layers.boatLocation || !hasCoords) {
        boatMarkerRef.current?.setMap(null)
        boatMarkerRef.current = null
        return
      }

      const pos = { lat: boat.latitude!, lng: boat.longitude! }
      const online = boat.connection_status === 'ONLINE'
      const icon = makeBoatIcon(boat.heading_deg ?? 0, online)

      if (!boatMarkerRef.current) {
        const marker = new google.maps.Marker({
          position: pos,
          icon,
          title: `Boat ${boat.name} (DEMO)`,
          zIndex: 999,
          map,
        })
        marker.addListener('click', () => {
          const iw = infoWindowRef.current
          if (!iw) return
          iw.setContent(
            `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0F172A;min-width:190px;">
              <strong style="font-size:14px;color:#0A192F;">Boat ${boat.name} (DEMO)</strong>
              <div><strong>Status:</strong> ${boat.connection_status}</div>
              <div><strong>Position:</strong> ${formatCoords(boat.latitude, boat.longitude)}</div>
              <div><strong>Speed:</strong> ${online ? formatSpeed(boat.speed_mps) : 'Unavailable'}</div>
              <div><strong>Heading:</strong> ${online ? formatHeading(boat.heading_deg) : 'Unavailable'}</div>
              <p style="margin:6px 0 0;padding:3px 6px;border-radius:6px;background:#FEF3C7;color:#78350F;font-size:10px;font-weight:700;">
                DEMO DATA — Simulated GPS
              </p>
            </div>`
          )
          iw.open({ map, anchor: marker })
        })
        boatMarkerRef.current = marker
      } else {
        boatMarkerRef.current.setPosition(pos)
        boatMarkerRef.current.setIcon(icon)
        boatMarkerRef.current.setMap(map)
      }
    }, [boat, layers.boatLocation])

    return <div ref={containerRef} className="h-full w-full" aria-label="Google Maps 2D Satellite" />
  }
)
