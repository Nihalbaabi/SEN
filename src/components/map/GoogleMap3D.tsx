import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { loadGoogleMapsApi } from '@/services/map/googleMapsLoader'
import type { GeneratedDemoOverlaySet } from '@/services/map/demoLocationService'
import type { BoatStatus, NavigationRoute } from '@/types/navigation'
import type { MapEngineHandle, MapLayerVisibility, TestLocation } from '@/types/map'

interface GoogleMap3DProps {
  testLocation: TestLocation
  boat: BoatStatus
  overlaySet: GeneratedDemoOverlaySet
  routes: NavigationRoute[]
  layers: MapLayerVisibility
  onReady?: () => void
  onError?: (message: string) => void
}

interface Maps3DLib {
  Map3DElement: new (options: Record<string, unknown>) => HTMLElement & {
    center: { lat: number; lng: number; altitude: number }
    range: number
    tilt: number
    heading: number
    mode: string
    append: (...nodes: Node[]) => void
    innerHTML: string
  }
  Marker3DElement: new (options: Record<string, unknown>) => HTMLElement & {
    position: { lat: number; lng: number; altitude: number }
  }
  Polyline3DElement: new (options: Record<string, unknown>) => HTMLElement & {
    coordinates: Array<{ lat: number; lng: number; altitude: number }>
  }
  Polygon3DElement: new (options: Record<string, unknown>) => HTMLElement & {
    outerCoordinates: Array<{ lat: number; lng: number; altitude: number }>
  }
  MapMode: {
    HYBRID: string
    SATELLITE: string
    ROADMAP: string
  }
  AltitudeMode: {
    CLAMP_TO_GROUND: string
    RELATIVE_TO_GROUND: string
    ABSOLUTE: string
  }
}

function zoomToRangeMeters(zoom: number): number {
  return Math.max(350, Math.min(8000, Math.round(500000 / Math.pow(2, zoom - 8))))
}

/**
 * Official Google Maps 3D Maps API component (`google.maps.importLibrary("maps3d")`).
 * Uses `Map3DElement`, `Polygon3DElement`, `Polyline3DElement`, and `Marker3DElement`.
 * Never uses deprecated 45-degree imagery APIs.
 */
export const GoogleMap3D = forwardRef<MapEngineHandle, GoogleMap3DProps>(
  function GoogleMap3D(
    { testLocation, boat, overlaySet, routes, layers, onReady, onError },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null)
    const mapElRef = useRef<InstanceType<Maps3DLib['Map3DElement']> | null>(null)
    const libRef = useRef<Maps3DLib | null>(null)
    const overlayNodesRef = useRef<HTMLElement[]>([])
    const boatNodeRef = useRef<InstanceType<Maps3DLib['Marker3DElement']> | null>(null)
    const prevLocIdRef = useRef<string>(testLocation.location_id)

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const el = mapElRef.current
        if (el) el.range = Math.max(250, Math.round((el.range || 1600) * 0.72))
      },
      zoomOut: () => {
        const el = mapElRef.current
        if (el) el.range = Math.min(25000, Math.round((el.range || 1600) * 1.4))
      },
      flyTo: (lat: number, lng: number, zoom?: number) => {
        const el = mapElRef.current
        if (!el) return
        el.center = { lat, lng, altitude: 20 }
        if (zoom !== undefined) el.range = zoomToRangeMeters(zoom)
      },
      resetView: (lat: number, lng: number, zoom: number) => {
        const el = mapElRef.current
        if (!el) return
        el.center = { lat, lng, altitude: 20 }
        el.range = zoomToRangeMeters(zoom)
        el.tilt = 58
        el.heading = 0
      },
    }))

    // Initialize Map3DElement once
    useEffect(() => {
      let active = true
      loadGoogleMapsApi()
        .then(async (gmaps) => {
          if (!active || !containerRef.current) return
          const maps3d = (await gmaps.importLibrary('maps3d')) as unknown as Maps3DLib
          if (!maps3d?.Map3DElement) {
            throw new Error(
              'Google Maps 3D library (maps3d) is unavailable for this key or browser.'
            )
          }
          if (!active || !containerRef.current) return
          libRef.current = maps3d

          const mapEl = new maps3d.Map3DElement({
            center: {
              lat: testLocation.latitude,
              lng: testLocation.longitude,
              altitude: 20,
            },
            range: zoomToRangeMeters(testLocation.zoom),
            tilt: 58,
            heading: 0,
            mode: maps3d.MapMode.HYBRID,
          })
          mapEl.style.width = '100%'
          mapEl.style.height = '100%'
          mapEl.style.display = 'block'

          containerRef.current.innerHTML = ''
          containerRef.current.appendChild(mapEl)
          mapElRef.current = mapEl
          onReady?.()
        })
        .catch((err) => {
          if (active) {
            onError?.(
              err instanceof Error
                ? err.message
                : '3D View could not be initialized on this device/region.'
            )
          }
        })

      return () => {
        active = false
        overlayNodesRef.current = []
        boatNodeRef.current = null
        mapElRef.current = null
        if (containerRef.current) containerRef.current.innerHTML = ''
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Update center when test location changes
    useEffect(() => {
      const el = mapElRef.current
      if (!el) return
      if (prevLocIdRef.current !== testLocation.location_id) {
        prevLocIdRef.current = testLocation.location_id
        el.center = { lat: testLocation.latitude, lng: testLocation.longitude, altitude: 20 }
        el.range = zoomToRangeMeters(testLocation.zoom)
      }
    }, [testLocation])

    // Sync 3D overlays (zones, routes, waypoints)
    useEffect(() => {
      const mapEl = mapElRef.current
      const lib = libRef.current
      if (!mapEl || !lib) return

      overlayNodesRef.current.forEach((n) => n.remove())
      overlayNodesRef.current = []

      if (!layers.navigationOverlays) return

      const addPolygons = (
        features: GeneratedDemoOverlaySet['dangerZones']['features'],
        fillColor: string,
        strokeColor: string,
        strokeWidth: number
      ) => {
        features.forEach((f) => {
          const ring = f.geometry.coordinates[0] || []
          const poly = new lib.Polygon3DElement({
            altitudeMode: lib.AltitudeMode.CLAMP_TO_GROUND,
            fillColor,
            strokeColor,
            strokeWidth,
            drawsOccludedSegments: true,
          })
          poly.outerCoordinates = ring.map(([lng, lat]) => ({ lat, lng, altitude: 0 }))
          mapEl.append(poly)
          overlayNodesRef.current.push(poly)
        })
      }

      if (layers.dangerZones) {
        addPolygons(overlaySet.dangerZones.features, 'rgba(220, 38, 38, 0.36)', '#EF4444', 4)
      }
      if (layers.restrictedZones) {
        addPolygons(
          overlaySet.restrictedZones.features,
          'rgba(154, 52, 18, 0.34)',
          '#FB923C',
          3
        )
      }
      if (layers.cautionZones) {
        addPolygons(overlaySet.cautionZones.features, 'rgba(245, 158, 11, 0.28)', '#FBBF24', 3)
      }
      if (layers.unknownZones) {
        addPolygons(overlaySet.unknownZones.features, 'rgba(100, 116, 139, 0.36)', '#E2E8F0', 2.5)
      }

      routes.forEach((r) => {
        if (r.is_recommended && !layers.recommendedRoute) return
        if (!r.is_recommended && !layers.alternativeRoute) return
        const line = new lib.Polyline3DElement({
          altitudeMode: lib.AltitudeMode.CLAMP_TO_GROUND,
          strokeColor: r.is_recommended ? '#22C55E' : '#38BDF8',
          strokeWidth: r.is_recommended ? 8 : 5,
          drawsOccludedSegments: true,
        })
        line.coordinates = r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng, altitude: 0 }))
        mapEl.append(line)
        overlayNodesRef.current.push(line)
      })

      if (layers.harbourMarkers) {
        overlaySet.harbourPoints.features.forEach((pt) => {
          const [lng, lat] = pt.geometry.coordinates
          const marker = new lib.Marker3DElement({
            position: { lat, lng, altitude: 0 },
            altitudeMode: lib.AltitudeMode.CLAMP_TO_GROUND,
            label: pt.properties.short_label,
          })
          mapEl.append(marker)
          overlayNodesRef.current.push(marker)
        })
      }
    }, [overlaySet, routes, layers])

    // Sync SEN-07 boat marker in 3D
    useEffect(() => {
      const mapEl = mapElRef.current
      const lib = libRef.current
      if (!mapEl || !lib) return

      if (!layers.boatLocation || boat.latitude === null || boat.longitude === null) {
        boatNodeRef.current?.remove()
        boatNodeRef.current = null
        return
      }

      const pos = { lat: boat.latitude, lng: boat.longitude, altitude: 5 }
      if (!boatNodeRef.current) {
        const marker = new lib.Marker3DElement({
          position: pos,
          altitudeMode: lib.AltitudeMode.RELATIVE_TO_GROUND,
          label: `${boat.name} (DEMO)`,
          extruded: true,
        })
        mapEl.append(marker)
        boatNodeRef.current = marker
      } else {
        boatNodeRef.current.position = pos
      }
    }, [boat, layers.boatLocation])

    return <div ref={containerRef} className="h-full w-full" aria-label="Google Maps 3D View" />
  }
)
