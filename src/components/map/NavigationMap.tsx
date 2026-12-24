import { useCallback, useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import { AlertTriangle, Bug, Info, Loader2, X } from 'lucide-react'
import { APP_CONFIG, isGoogleMapsConfigured } from '@/config/appConfig'
import { useNavigationData } from '@/hooks/useNavigationData'
import { resolveSatelliteProvider } from '@/services/map/mapProvider'
import { applyBaseMapMode } from '@/services/map/mapLayerService'
import { onGoogleMapsAuthFailure } from '@/services/map/googleMapsLoader'
import { computeBoatFollowCenter } from '@/utils/camera'
import {
  DEFAULT_LAYER_VISIBILITY,
  MAP_ZOOM_PRESETS,
  type BaseMapMode,
  type MapCameraState,
  type MapEngine,
  type MapEngineHandle,
  type MapLayerVisibility,
  type OrientationMode,
  type TestLocation,
  type UnifiedMapMode,
} from '@/types/map'
import { buildMarineSatelliteStyle } from './SatelliteMapStyle'
import { GoogleMap2D } from './GoogleMap2D'
import { GoogleMap3D } from './GoogleMap3D'
import { MapModeSelector } from './MapModeSelector'
import { MapCameraBar } from './MapCameraBar'
import { MetricScaleBar } from './MetricScaleBar'
import { ImageryDiagnosticsPanel } from './ImageryDiagnosticsPanel'
import { LocationSearch } from './LocationSearch'
import { LocationSelector } from './LocationSelector'
import { BoatMarker } from './BoatMarker'
import { RouteLayer } from './RouteLayer'
import { DangerZoneLayer } from './DangerZoneLayer'
import { CautionZoneLayer } from './CautionZoneLayer'
import { MapLegend } from './MapLegend'
import { MapControls } from './MapControls'
import { MapInformationPanel } from './MapInformationPanel'

function MobileLegendDrawer() {
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/25 bg-[#0A192F]/90 px-2.5 text-xs font-extrabold text-white shadow-xl backdrop-blur-md cursor-pointer"
      >
        <Info className="h-4 w-4 text-sky-300" aria-hidden="true" />
        Legend
      </button>
    )
  }
  return (
    <div className="relative">
      <MapLegend />
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close legend"
        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

function getInitialEngine(): MapEngine {
  if (APP_CONFIG.preferredMapEngine === 'maplibre') return 'maplibre'
  if (isGoogleMapsConfigured()) return 'google'
  return 'maplibre'
}

export function NavigationMap() {
  const {
    snapshot,
    testLocation,
    overlaySet,
    activeRoutes,
    selectedRouteId,
    setTestLocation,
  } = useNavigationData()

  const googleConfigured = isGoogleMapsConfigured()
  const satelliteProvider = resolveSatelliteProvider()

  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const maplibreContainerRef = useRef<HTMLDivElement | null>(null)
  const google2dRef = useRef<MapEngineHandle | null>(null)
  const google3dRef = useRef<MapEngineHandle | null>(null)
  const sharedCameraRef = useRef<MapCameraState>({
    lat: testLocation.latitude,
    lng: testLocation.longitude,
    zoom: MAP_ZOOM_PRESETS.normalNavigation,
    bearing: 0,
  })

  const [engine, setEngine] = useState<MapEngine>(getInitialEngine)
  const [mode, setMode] = useState<UnifiedMapMode>('satellite')
  const [orientation, setOrientation] = useState<OrientationMode>('north_up')
  const [followBoat, setFollowBoat] = useState(false)
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null)
  const [vectorOverride, setVectorOverride] = useState(false)
  const [layers, setLayers] = useState<MapLayerVisibility>(DEFAULT_LAYER_VISIBILITY)
  const [tilesLoading, setTilesLoading] = useState(true)
  const [mapNotice, setMapNotice] = useState<string | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showDiagnostics, setShowDiagnostics] = useState(false)
  const [camera, setCamera] = useState<MapCameraState>(sharedCameraRef.current)
  const [googleMaxZoom, setGoogleMaxZoom] = useState<number | null>(null)
  const [tileErrors, setTileErrors] = useState(0)
  const [lastTileError, setLastTileError] = useState<string | null>(null)
  const prevLocIdRef = useRef<string>(testLocation.location_id)

  const canHeadingUp =
    snapshot.boat.connection_status === 'ONLINE' &&
    snapshot.boat.heading_deg !== null &&
    Number.isFinite(snapshot.boat.heading_deg)

  const baseModeForMapLibre: BaseMapMode = vectorOverride
    ? 'vector'
    : mode === 'hybrid'
      ? 'satellite_labels'
      : 'satellite'

  // Listen for Google Maps API key / billing errors
  useEffect(() => {
    return onGoogleMapsAuthFailure((msg) => {
      setTileErrors((c) => c + 1)
      setLastTileError(msg)
      setMapNotice(`${msg} Falling back to Esri Satellite view.`)
      setEngine('maplibre')
    })
  }, [])

  // Safety guard: revert Heading-Up to North-Up if heading data drops
  useEffect(() => {
    if (orientation === 'heading_up' && !canHeadingUp) {
      setOrientation('north_up')
      if (engine === 'maplibre' && mapInstance) {
        mapInstance.easeTo({ bearing: 0, duration: 400 })
      } else {
        google2dRef.current?.setBearing?.(0)
      }
    }
  }, [orientation, canHeadingUp, engine, mapInstance])

  // Initialize MapLibre (Esri Satellite) preserving exact shared camera state
  useEffect(() => {
    if (engine !== 'maplibre' || !maplibreContainerRef.current) return

    setTilesLoading(true)
    const startCam = sharedCameraRef.current
    const map = new maplibregl.Map({
      container: maplibreContainerRef.current,
      style: buildMarineSatelliteStyle(baseModeForMapLibre),
      center: [startCam.lng, startCam.lat],
      zoom: Math.min(satelliteProvider.maxZoom, startCam.zoom),
      bearing: startCam.bearing,
      maxZoom: satelliteProvider.maxZoom,
      attributionControl: false,
    })

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: satelliteProvider.attribution,
      }),
      'bottom-right'
    )

    const onLoad = () => {
      setMapInstance(map)
      setTilesLoading(false)
    }
    const onIdle = () => {
      setTilesLoading(false)
      const c = map.getCenter()
      const nextCam: MapCameraState = {
        lat: c.lat,
        lng: c.lng,
        zoom: map.getZoom(),
        bearing: map.getBearing(),
      }
      sharedCameraRef.current = nextCam
      setCamera(nextCam)
    }
    const onDragStart = () => {
      setFollowBoat(false)
    }
    const onError = (e: maplibregl.ErrorEvent) => {
      const msg = String(e.error?.message || '')
      if (
        msg.includes('arcgisonline') ||
        msg.includes('maptiler') ||
        msg.includes('mapbox') ||
        msg.includes('Failed to fetch')
      ) {
        setTileErrors((c) => c + 1)
        setLastTileError(msg)
        setMapNotice(
          `Satellite tiles from ${satelliteProvider.label} could not load. Check network or key.`
        )
        setTilesLoading(false)
      }
    }

    const clickableLayers = [
      'naviq-danger-fill',
      'naviq-restricted-fill',
      'naviq-caution-fill',
      'naviq-unknown-fill',
      'naviq-harbour-dots',
    ]

    const onClick = (e: maplibregl.MapMouseEvent) => {
      const present = clickableLayers.filter((id) => Boolean(map.getLayer(id)))
      if (present.length === 0) return
      const features = map.queryRenderedFeatures(e.point, { layers: present })
      if (!features.length) return
      const props = features[0].properties as Record<string, string>
      new maplibregl.Popup({ maxWidth: '250px' })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0F172A;line-height:1.45;">
            <strong style="display:block;font-size:13px;color:#0A192F;">${props.name || 'Map Feature'}</strong>
            <p style="margin:4px 0 0;">${props.description || ''}</p>
            <p style="margin:6px 0 0;padding:4px 6px;border-radius:6px;background:#FEF3C7;color:#78350F;font-size:10px;font-weight:700;">
              ${props.disclaimer || 'DEMO DATA — Not for real navigation.'}
            </p>
          </div>`
        )
        .addTo(map)
    }

    map.on('load', onLoad)
    map.on('idle', onIdle)
    map.on('dragstart', onDragStart)
    map.on('error', onError)
    map.on('click', onClick)

    return () => {
      map.off('load', onLoad)
      map.off('idle', onIdle)
      map.off('dragstart', onDragStart)
      map.off('error', onError)
      map.off('click', onClick)
      map.remove()
      setMapInstance(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine])

  // Sync MapLibre base mode without recreating map
  useEffect(() => {
    if (engine !== 'maplibre' || !mapInstance || !mapInstance.isStyleLoaded()) return
    applyBaseMapMode(mapInstance, baseModeForMapLibre, layers.satelliteImagery)
  }, [engine, mapInstance, baseModeForMapLibre, layers.satelliteImagery])

  // Sync MapLibre harbour/waypoint markers
  useEffect(() => {
    if (engine !== 'maplibre' || !mapInstance) return
    const applyHarbourPoints = () => {
      const existing = mapInstance.getSource('naviq-harbour-points') as
        | maplibregl.GeoJSONSource
        | undefined
      if (existing) existing.setData(overlaySet.harbourPoints)
      else {
        mapInstance.addSource('naviq-harbour-points', {
          type: 'geojson',
          data: overlaySet.harbourPoints,
        })
      }
      if (!mapInstance.getLayer('naviq-harbour-dots')) {
        mapInstance.addLayer({
          id: 'naviq-harbour-dots',
          type: 'circle',
          source: 'naviq-harbour-points',
          paint: {
            'circle-radius': 7,
            'circle-color': '#0284C7',
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#FFFFFF',
          },
        })
      }
      if (!mapInstance.getLayer('naviq-harbour-labels')) {
        mapInstance.addLayer({
          id: 'naviq-harbour-labels',
          type: 'symbol',
          source: 'naviq-harbour-points',
          layout: {
            'text-field': ['get', 'short_label'],
            'text-size': 11,
            'text-offset': [0, 1.3],
            'text-anchor': 'top',
            'text-font': ['Noto Sans Bold'],
          },
          paint: {
            'text-color': '#FFFFFF',
            'text-halo-color': '#0A192F',
            'text-halo-width': 2.2,
          },
        })
      }
      const vis =
        layers.navigationOverlays && layers.harbourMarkers ? 'visible' : 'none'
      if (mapInstance.getLayer('naviq-harbour-dots')) {
        mapInstance.setLayoutProperty('naviq-harbour-dots', 'visibility', vis)
      }
      if (mapInstance.getLayer('naviq-harbour-labels')) {
        mapInstance.setLayoutProperty('naviq-harbour-labels', 'visibility', vis)
      }
    }
    if (mapInstance.isStyleLoaded()) applyHarbourPoints()
    else mapInstance.once('load', applyHarbourPoints)
  }, [engine, mapInstance, overlaySet.harbourPoints, layers.navigationOverlays, layers.harbourMarkers])

  const getActiveHandle = useCallback((): MapEngineHandle | null => {
    if (engine === 'google') {
      return mode === '3d' ? google3dRef.current : google2dRef.current
    }
    if (!mapInstance) return null
    return {
      zoomIn: () => mapInstance.zoomIn(),
      zoomOut: () => mapInstance.zoomOut(),
      flyTo: (lat, lng, zoom, bearing) =>
        mapInstance.flyTo({
          center: [lng, lat],
          zoom: Math.min(satelliteProvider.maxZoom, zoom ?? mapInstance.getZoom()),
          bearing: bearing ?? mapInstance.getBearing(),
          duration: 650,
        }),
      resetView: (lat, lng, zoom) =>
        mapInstance.flyTo({
          center: [lng, lat],
          zoom: Math.min(satelliteProvider.maxZoom, zoom),
          bearing: 0,
          pitch: 0,
          duration: 650,
        }),
      getCamera: () => {
        const c = mapInstance.getCenter()
        return {
          lat: c.lat,
          lng: c.lng,
          zoom: mapInstance.getZoom(),
          bearing: mapInstance.getBearing(),
        }
      },
      setBearing: (bearing) => mapInstance.easeTo({ bearing, duration: 400 }),
      getMaxZoom: () => satelliteProvider.maxZoom,
    }
  }, [engine, mode, mapInstance, satelliteProvider.maxZoom])

  // Boat-centred smooth follow camera (places boat slightly below screen centre)
  useEffect(() => {
    if (!followBoat) return
    if (snapshot.boat.latitude === null || snapshot.boat.longitude === null) return
    const handle = getActiveHandle()
    if (!handle) return

    const targetZoom = sharedCameraRef.current.zoom || MAP_ZOOM_PRESETS.normalNavigation
    const offsetCenter = computeBoatFollowCenter({
      lat: snapshot.boat.latitude,
      lng: snapshot.boat.longitude,
      zoom: targetZoom,
      headingDeg: snapshot.boat.heading_deg,
      orientation,
      viewportHeightPx: wrapperRef.current?.clientHeight ?? 720,
    })
    const bearing =
      orientation === 'heading_up' && canHeadingUp ? (snapshot.boat.heading_deg ?? 0) : 0
    handle.flyTo(offsetCenter.lat, offsetCenter.lng, targetZoom, bearing)
  }, [
    followBoat,
    snapshot.boat.latitude,
    snapshot.boat.longitude,
    snapshot.boat.heading_deg,
    orientation,
    canHeadingUp,
    getActiveHandle,
  ])

  // Sync camera to newly selected TestLocation at default zoom 18
  useEffect(() => {
    if (prevLocIdRef.current !== testLocation.location_id) {
      prevLocIdRef.current = testLocation.location_id
      const nextZoom = testLocation.zoom || MAP_ZOOM_PRESETS.normalNavigation
      sharedCameraRef.current = {
        lat: testLocation.latitude,
        lng: testLocation.longitude,
        zoom: nextZoom,
        bearing: 0,
      }
      setCamera(sharedCameraRef.current)
      getActiveHandle()?.flyTo(testLocation.latitude, testLocation.longitude, nextZoom, 0)
    }
  }, [testLocation, getActiveHandle])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const handleChangeEngine = useCallback(
    (nextEngine: MapEngine) => {
      if (nextEngine === 'google' && !googleConfigured) {
        setMapNotice(
          'Add VITE_GOOGLE_MAPS_API_KEY to .env.local to compare Google Satellite with Esri Satellite.'
        )
        return
      }
      // Snapshot exact camera coordinates, zoom & bearing before switching providers
      const currentCam = getActiveHandle()?.getCamera?.()
      if (currentCam) {
        sharedCameraRef.current = currentCam
        setCamera(currentCam)
      }
      setMapNotice(null)
      setVectorOverride(false)
      setTilesLoading(true)
      setEngine(nextEngine)
    },
    [googleConfigured, getActiveHandle]
  )

  const handleChangeMode = useCallback(
    (nextMode: UnifiedMapMode) => {
      setVectorOverride(false)
      setMode(nextMode)
      if (nextMode === '3d' && !googleConfigured) {
        setMapNotice(
          'Google Maps 3D View requires VITE_GOOGLE_MAPS_API_KEY. Showing tilted Esri Satellite preview.'
        )
        setEngine('maplibre')
        mapInstance?.easeTo({ pitch: 52, bearing: -12, duration: 700 })
      } else if (nextMode === '3d' && engine === 'google') {
        setMapNotice(
          '3D building coverage varies by region. Coastal areas may show 3D terrain & satellite imagery.'
        )
        setTilesLoading(true)
      } else if (engine === 'maplibre' && mapInstance) {
        mapInstance.easeTo({ pitch: 0, bearing: orientation === 'north_up' ? 0 : mapInstance.getBearing(), duration: 500 })
      }
    },
    [googleConfigured, engine, mapInstance, orientation]
  )

  const handleChangeOrientation = useCallback(
    (next: OrientationMode) => {
      if (next === 'heading_up' && !canHeadingUp) return
      setOrientation(next)
      const bearing = next === 'heading_up' ? (snapshot.boat.heading_deg ?? 0) : 0
      getActiveHandle()?.setBearing?.(bearing)
    },
    [canHeadingUp, snapshot.boat.heading_deg, getActiveHandle]
  )

  const handleCenterBoat = useCallback(() => {
    setFollowBoat(true)
    const handle = getActiveHandle()
    if (!handle) return
    const lat = snapshot.boat.latitude ?? testLocation.latitude
    const lng = snapshot.boat.longitude ?? testLocation.longitude
    const zoom = MAP_ZOOM_PRESETS.normalNavigation
    const offsetCenter = computeBoatFollowCenter({
      lat,
      lng,
      zoom,
      headingDeg: snapshot.boat.heading_deg,
      orientation,
      viewportHeightPx: wrapperRef.current?.clientHeight ?? 720,
    })
    const bearing =
      orientation === 'heading_up' && canHeadingUp ? (snapshot.boat.heading_deg ?? 0) : 0
    handle.flyTo(offsetCenter.lat, offsetCenter.lng, zoom, bearing)
  }, [getActiveHandle, snapshot.boat, testLocation, orientation, canHeadingUp])

  const handleZoomPreset = useCallback(
    (presetZoom: number) => {
      const handle = getActiveHandle()
      if (!handle) return
      const maxZoom = handle.getMaxZoom?.() ?? MAP_ZOOM_PRESETS.maxSupportedFallback
      const safeZoom = Math.min(maxZoom, presetZoom)
      const lat = snapshot.boat.latitude ?? camera.lat
      const lng = snapshot.boat.longitude ?? camera.lng
      handle.flyTo(lat, lng, safeZoom)
      if (presetZoom > maxZoom) {
        setMapNotice(
          `Imagery at this location is capped at zoom ${maxZoom} to avoid blurry upscaling.`
        )
      }
    },
    [getActiveHandle, snapshot.boat.latitude, snapshot.boat.longitude, camera.lat, camera.lng]
  )

  const handleResetView = useCallback(() => {
    setOrientation('north_up')
    setFollowBoat(false)
    getActiveHandle()?.resetView(
      testLocation.latitude,
      testLocation.longitude,
      MAP_ZOOM_PRESETS.normalNavigation
    )
  }, [getActiveHandle, testLocation])

  const handleToggleLayer = useCallback((key: keyof MapLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const handlePreviewLocation = useCallback(
    (loc: TestLocation) => {
      setFollowBoat(false)
      getActiveHandle()?.flyTo(loc.latitude, loc.longitude, MAP_ZOOM_PRESETS.normalNavigation, 0)
    },
    [getActiveHandle]
  )

  const handleSelectTestLocation = useCallback(
    (loc: TestLocation) => {
      setFollowBoat(false)
      setTestLocation(loc)
      getActiveHandle()?.flyTo(loc.latitude, loc.longitude, MAP_ZOOM_PRESETS.normalNavigation, 0)
    },
    [getActiveHandle, setTestLocation]
  )

  const handleToggleFullscreen = useCallback(async () => {
    if (!wrapperRef.current) return
    if (!document.fullscreenElement) await wrapperRef.current.requestFullscreen?.()
    else await document.exitFullscreen?.()
  }, [])

  const activeRoute =
    activeRoutes.find((r) => r.id === selectedRouteId) ??
    activeRoutes.find((r) => r.is_recommended) ??
    activeRoutes[0]

  const showOverlays = layers.navigationOverlays
  const reportedMaxZoom =
    engine === 'google' ? googleMaxZoom : satelliteProvider.maxZoom

  return (
    <div
      ref={wrapperRef}
      className="relative h-[calc(100dvh-10.2rem)] min-h-[540px] w-full overflow-hidden bg-[#071B2E] lg:h-[calc(100dvh-2.6rem)]"
    >
      {/* Active Map Engine Surface */}
      {engine === 'google' && mode === '3d' ? (
        <GoogleMap3D
          ref={google3dRef}
          testLocation={testLocation}
          boat={snapshot.boat}
          overlaySet={overlaySet}
          routes={activeRoutes}
          layers={layers}
          onReady={() => setTilesLoading(false)}
          onError={(msg) => {
            setTileErrors((c) => c + 1)
            setLastTileError(msg)
            setMapNotice(`${msg} Switching to 2D Satellite.`)
            setMode('satellite')
            setTilesLoading(false)
          }}
        />
      ) : engine === 'google' ? (
        <GoogleMap2D
          ref={google2dRef}
          mode={mode === 'hybrid' ? 'hybrid' : 'satellite'}
          initialCamera={sharedCameraRef.current}
          testLocation={testLocation}
          boat={snapshot.boat}
          overlaySet={overlaySet}
          routes={activeRoutes}
          selectedRouteId={selectedRouteId}
          layers={layers}
          onReady={() => setTilesLoading(false)}
          onCameraChange={(cam) => {
            sharedCameraRef.current = cam
            setCamera(cam)
          }}
          onUserInteract={() => setFollowBoat(false)}
          onMaxZoomDetected={setGoogleMaxZoom}
          onError={(msg) => {
            setTileErrors((c) => c + 1)
            setLastTileError(msg)
            setMapNotice(`${msg} Switching to Esri Satellite.`)
            setEngine('maplibre')
            setTilesLoading(false)
          }}
        />
      ) : (
        <>
          <div
            ref={maplibreContainerRef}
            className="h-full w-full"
            aria-label="Esri World Imagery satellite map"
          />
          <CautionZoneLayer
            map={mapInstance}
            cautionZones={overlaySet.cautionZones}
            unknownZones={overlaySet.unknownZones}
            showCaution={showOverlays && layers.cautionZones}
            showUnknown={showOverlays && layers.unknownZones}
          />
          <DangerZoneLayer
            map={mapInstance}
            dangerZones={overlaySet.dangerZones}
            restrictedZones={overlaySet.restrictedZones}
            showDanger={showOverlays && layers.dangerZones}
            showRestricted={showOverlays && layers.restrictedZones}
          />
          <RouteLayer
            map={mapInstance}
            routes={activeRoutes}
            selectedRouteId={selectedRouteId}
            showRecommended={showOverlays && layers.recommendedRoute}
            showAlternative={showOverlays && layers.alternativeRoute}
          />
          <BoatMarker
            map={mapInstance}
            boat={snapshot.boat}
            visible={layers.boatLocation}
          />
        </>
      )}

      {/* Floating Top Bar: Search + Mode/Provider Switch + Presets + Camera Controls */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="pointer-events-auto w-full sm:w-auto sm:min-w-[19rem] lg:min-w-[22rem]">
            <LocationSearch
              currentLocation={testLocation}
              onPreviewLocation={handlePreviewLocation}
              onSetTestLocation={handleSelectTestLocation}
            />
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <MapModeSelector
              mode={mode}
              onChangeMode={handleChangeMode}
              engine={engine}
              googleAvailable={googleConfigured}
              onChangeEngine={handleChangeEngine}
            />
            <button
              type="button"
              onClick={() => setShowDiagnostics((v) => !v)}
              title="Developer imagery diagnostics"
              aria-label="Toggle developer imagery diagnostics"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-[#0A192F]/90 text-indigo-300 shadow-xl backdrop-blur-md hover:bg-indigo-700 hover:text-white cursor-pointer"
            >
              <Bug className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-1.5">
          <LocationSelector
            currentLocation={testLocation}
            onSelectLocation={handleSelectTestLocation}
            className="max-w-full lg:max-w-[54%]"
          />
          <MapCameraBar
            followBoat={followBoat}
            onToggleFollow={() => {
              if (!followBoat) handleCenterBoat()
              else setFollowBoat(false)
            }}
            orientation={orientation}
            canHeadingUp={canHeadingUp}
            onChangeOrientation={handleChangeOrientation}
            onHarbourOverview={() => handleZoomPreset(MAP_ZOOM_PRESETS.harbourOverview)}
            onCloseInspection={() => handleZoomPreset(MAP_ZOOM_PRESETS.closeInspection)}
            onResetView={handleResetView}
          />
        </div>
      </div>

      {/* Loading Indicator */}
      {tilesLoading && (
        <div className="pointer-events-none absolute left-1/2 top-32 z-20 -translate-x-1/2 rounded-full border border-white/25 bg-[#0A192F]/90 px-3.5 py-1.5 text-xs font-bold text-sky-200 shadow-xl backdrop-blur-md">
          <Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
          Loading {engine === 'google' ? 'Google Satellite' : 'Esri Satellite'}...
        </div>
      )}

      {/* Provider / Zoom notice banner */}
      {mapNotice && (
        <div className="absolute left-3 right-16 top-34 z-20 max-w-lg rounded-xl border border-amber-400/80 bg-[#0A192F]/95 px-3 py-2 text-xs font-semibold text-amber-100 shadow-xl backdrop-blur-md">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p className="flex-1">{mapNotice}</p>
            <button
              type="button"
              onClick={() => setMapNotice(null)}
              aria-label="Dismiss notice"
              className="text-amber-200 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Legend */}
      <div className="absolute left-3 top-36 z-10 hidden sm:block">
        <MapLegend defaultOpen={false} />
      </div>
      <div className="absolute left-3 top-36 z-10 sm:hidden">
        <MobileLegendDrawer />
      </div>

      {/* Developer-Only Imagery Diagnostics Panel */}
      {showDiagnostics && (
        <div className="absolute right-15 top-36 z-30">
          <ImageryDiagnosticsPanel
            diagnostics={{
              providerLabel:
                engine === 'google'
                  ? mode === '3d'
                    ? 'Google Maps 3D (Photorealistic)'
                    : 'Google Maps Satellite (2D)'
                  : satelliteProvider.label,
              engine,
              mapMode: mode,
              orientation,
              zoom: camera.zoom,
              centerLat: camera.lat,
              centerLng: camera.lng,
              maxZoom: reportedMaxZoom,
              imageryDate: null,
              resolutionMeta: null,
              tileErrors,
              lastError: lastTileError,
            }}
            onClose={() => setShowDiagnostics(false)}
          />
        </div>
      )}

      {/* Right-side Floating Map Controls */}
      <div className="absolute right-3 top-36 z-20">
        <MapControls
          baseMode={baseModeForMapLibre}
          onChangeBaseMode={(nextBase) => {
            if (nextBase === 'vector') {
              setEngine('maplibre')
              setVectorOverride(true)
            } else if (nextBase === 'satellite_labels') {
              setVectorOverride(false)
              setMode('hybrid')
            } else {
              setVectorOverride(false)
              setMode('satellite')
            }
          }}
          layers={layers}
          onToggleLayer={handleToggleLayer}
          onZoomIn={() => getActiveHandle()?.zoomIn()}
          onZoomOut={() => getActiveHandle()?.zoomOut()}
          onCenterBoat={handleCenterBoat}
          onResetView={handleResetView}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
        />
      </div>

      {/* Metric Scale Bar (bottom-right above attribution) */}
      <div className="absolute bottom-24 right-3 z-20 sm:bottom-9 sm:right-3">
        <MetricScaleBar lat={camera.lat} zoom={camera.zoom} />
      </div>

      {/* Bottom Floating Information Panel */}
      <div className="absolute inset-x-0 bottom-0 z-20 sm:inset-x-auto sm:bottom-4 sm:left-4">
        <MapInformationPanel
          testLocation={testLocation}
          boat={snapshot.boat}
          depthSensor={snapshot.sensors['DEP-01']}
          risk={snapshot.risk}
          activeRoute={activeRoute}
          onCenterBoat={handleCenterBoat}
        />
      </div>
    </div>
  )
}
