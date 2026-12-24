import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { APP_CONFIG } from '@/config/appConfig'
import type { SafetyThresholds } from '@/config/thresholds'
import { apiClient } from '@/services/api/apiClient'
import { getEffectiveDataMode, requestSafeRoutes } from '@/services/dataProvider'
import {
  markFirebaseAlertRead,
  sendFirebaseBoatCommand,
  subscribeFirebaseNavigation,
} from '@/services/firebase/firebaseProvider'
import { mockProvider } from '@/services/mock/mockProvider'
import { evaluateSafetyStatus } from '@/services/safety/safetyEngine'
import { playSafetyChime } from '@/utils/soundAlert'
import type { GeneratedDemoOverlaySet } from '@/services/map/demoLocationService'
import type { TestLocation } from '@/types/map'
import type {
  AlertSeverity,
  BoatCommandPacket,
  BoatControlState,
  DemoScenarioId,
  NavigationRoute,
  NavigationSnapshot,
  SensorMap,
} from '@/types/navigation'

interface NavigationContextValue {
  snapshot: NavigationSnapshot
  thresholds: SafetyThresholds
  testLocation: TestLocation
  overlaySet: GeneratedDemoOverlaySet
  commandLog: BoatCommandPacket[]
  loading: boolean
  error: string | null
  backendOnline: boolean
  selectedDestinationId: string
  activeRoutes: NavigationRoute[]
  selectedRouteId: string | null
  outdoorContrast: boolean
  soundAlertsEnabled: boolean
  setOutdoorContrast: (enabled: boolean) => void
  setSoundAlertsEnabled: (enabled: boolean) => void
  setScenario: (scenario: DemoScenarioId) => void
  setTestLocation: (location: TestLocation) => void
  updateThresholds: (next: SafetyThresholds) => void
  updateBoatControls: (
    patch: Partial<
      Omit<
        BoatControlState,
        'last_command_id' | 'last_command_at' | 'last_command_by' | 'last_command_label'
      >
    >,
    commandLabel: string,
    actor?: string
  ) => void
  broadcastAlert: (input: {
    title: string
    explanation: string
    severity: AlertSeverity
    precaution: string
    location_label?: string
  }) => void
  selectDestination: (destinationId: string) => Promise<{ usedBackend: boolean }>
  selectRoute: (routeId: string) => void
  markAlertAsRead: (alertId: string) => void
  markAllAlertsAsRead: () => void
  refreshNow: () => void
}

const NavigationContext = createContext<NavigationContextValue | undefined>(undefined)

export function NavigationDataProvider({ children }: { children: ReactNode }) {
  const effectiveMode = getEffectiveDataMode()
  const [snapshot, setSnapshot] = useState<NavigationSnapshot>(() => mockProvider.nextSnapshot())
  const [thresholds, setThresholds] = useState<SafetyThresholds>(() => mockProvider.getThresholds())
  const [testLocation, setTestLocationState] = useState<TestLocation>(() =>
    mockProvider.getTestLocation()
  )
  const [overlaySet, setOverlaySet] = useState<GeneratedDemoOverlaySet>(() =>
    mockProvider.getOverlaySet()
  )
  const [loading, setLoading] = useState(effectiveMode !== 'MOCK')
  const [error, setError] = useState<string | null>(null)
  const [backendOnline, setBackendOnline] = useState(false)
  const [selectedDestinationId, setSelectedDestinationId] = useState('dest-west-fishing')
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(
    snapshot.routes[0]?.id ?? null
  )
  const [outdoorContrast, setOutdoorContrastState] = useState(false)
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState(false)
  const [commandLog, setCommandLog] = useState<BoatCommandPacket[]>(() =>
    mockProvider.getCommandLog()
  )
  const sensorsRef = useRef<Partial<SensorMap>>({})
  const prevRiskRef = useRef<string>(snapshot.risk.overall_status)

  // Play gentle marine audio chime when risk escalates (only if user enabled sound)
  useEffect(() => {
    const current = snapshot.risk.overall_status
    if (soundAlertsEnabled && current !== prevRiskRef.current) {
      if (current === 'DANGER') playSafetyChime('DANGER')
      else if (current === 'CAUTION') playSafetyChime('CAUTION')
    }
    prevRiskRef.current = current
  }, [snapshot.risk.overall_status, soundAlertsEnabled])

  const setOutdoorContrast = useCallback((enabled: boolean) => {
    setOutdoorContrastState(enabled)
    document.documentElement.classList.toggle('outdoor-contrast', enabled)
  }, [])

  useEffect(() => {
    if (effectiveMode === 'FIREBASE') {
      const unsub = subscribeFirebaseNavigation(APP_CONFIG.boatId, {
        onBoat: (boat) => {
          setSnapshot((prev) => {
            const sensors = { ...prev.sensors, ...sensorsRef.current } as SensorMap
            return {
              ...prev,
              boat,
              sensors,
              risk: evaluateSafetyStatus(boat, sensors, thresholds),
              isSimulated: false,
              dataSource: 'FIREBASE',
              lastSyncedAt: new Date().toISOString(),
            }
          })
          setLoading(false)
          setError(null)
        },
        onSensors: (partial) => {
          sensorsRef.current = { ...sensorsRef.current, ...partial }
          setSnapshot((prev) => {
            const sensors = { ...prev.sensors, ...sensorsRef.current } as SensorMap
            return {
              ...prev,
              sensors,
              risk: evaluateSafetyStatus(prev.boat, sensors, thresholds),
              isSimulated: false,
              dataSource: 'FIREBASE',
              lastSyncedAt: new Date().toISOString(),
            }
          })
        },
        onAlerts: (alerts) => {
          setSnapshot((prev) => ({ ...prev, alerts }))
        },
        onRoutes: (routes) => {
          setSnapshot((prev) => ({ ...prev, routes }))
          if (routes[0]) setSelectedRouteId(routes[0].id)
        },
        onError: (err) => {
          setError(err.message)
          setLoading(false)
        },
      })
      return unsub
    }

    if (effectiveMode === 'API') {
      let active = true
      let ws: WebSocket | null = null

      const pollApi = async () => {
        try {
          const [boat, sensors, risk, alerts, routes] = await Promise.all([
            apiClient.getBoat(APP_CONFIG.boatId),
            apiClient.getSensors(APP_CONFIG.boatId),
            apiClient.getRisk(APP_CONFIG.boatId),
            apiClient.getAlerts(APP_CONFIG.boatId),
            apiClient.getRoutes(APP_CONFIG.boatId),
          ])
          if (!active) return
          setBackendOnline(true)
          setError(null)
          setLoading(false)
          setSnapshot((prev) => ({
            ...prev,
            boat,
            sensors,
            risk,
            alerts,
            routes,
            isSimulated: boat.is_simulated,
            dataSource: 'API',
            lastSyncedAt: new Date().toISOString(),
          }))
        } catch {
          if (!active) return
          setBackendOnline(false)
          setLoading(false)
          setError('FastAPI backend unavailable — showing local demo data.')
          setSnapshot(mockProvider.nextSnapshot())
        }
      }

      pollApi()
      const timer = window.setInterval(pollApi, APP_CONFIG.simulationIntervalMs)
      try {
        ws = apiClient.createLiveSocket(APP_CONFIG.boatId)
        ws.onmessage = (event) => {
          if (!active) return
          try {
            const payload = JSON.parse(event.data)
            if (payload?.boat && payload?.sensors && payload?.risk) {
              setBackendOnline(true)
              setSnapshot((prev) => ({
                ...prev,
                boat: payload.boat,
                sensors: payload.sensors,
                risk: payload.risk,
                dataSource: 'API',
                lastSyncedAt: new Date().toISOString(),
              }))
            }
          } catch {
            // ignore malformed ws frame
          }
        }
      } catch {
        // ignore ws errors
      }

      return () => {
        active = false
        window.clearInterval(timer)
        ws?.close()
      }
    }

    setLoading(false)
    setError(null)
    const timer = window.setInterval(() => {
      setSnapshot(mockProvider.nextSnapshot())
    }, APP_CONFIG.simulationIntervalMs)

    return () => window.clearInterval(timer)
  }, [effectiveMode, thresholds])

  const setScenario = useCallback(
    (scenario: DemoScenarioId) => {
      const next = mockProvider.setScenario(scenario)
      setSnapshot(next)
      if (effectiveMode === 'API') {
        apiClient.setScenario(scenario).catch(() => {})
      }
    },
    [effectiveMode]
  )

  const updateThresholds = useCallback((next: SafetyThresholds) => {
    setThresholds(next)
    setSnapshot(mockProvider.setThresholds(next))
  }, [])

  const setTestLocation = useCallback((location: TestLocation) => {
    const nextSnap = mockProvider.setTestLocation(location)
    setTestLocationState(location)
    setOverlaySet(mockProvider.getOverlaySet())
    setSelectedDestinationId('dest-west-fishing')
    setSelectedRouteId(nextSnap.routes.find((r) => r.is_recommended)?.id ?? nextSnap.routes[0]?.id ?? null)
    setSnapshot(nextSnap)
  }, [])

  const updateBoatControls = useCallback(
    (
      patch: Partial<
        Omit<
          BoatControlState,
          'last_command_id' | 'last_command_at' | 'last_command_by' | 'last_command_label'
        >
      >,
      commandLabel: string,
      actor = 'Harbour Admin'
    ) => {
      const { snapshot: nextSnap, packet } = mockProvider.updateControls(
        patch,
        actor,
        commandLabel
      )
      setSnapshot(nextSnap)

      if (effectiveMode === 'FIREBASE') {
        sendFirebaseBoatCommand(packet)
          .then((sent) => {
            mockProvider.recordCommandPacket({
              ...packet,
              delivery_status: sent ? 'SENT_FIREBASE' : 'SENT_DEMO',
            })
            setCommandLog(mockProvider.getCommandLog())
          })
          .catch(() => {
            mockProvider.recordCommandPacket({ ...packet, delivery_status: 'ERROR' })
            setCommandLog(mockProvider.getCommandLog())
          })
      } else if (effectiveMode === 'API') {
        apiClient
          .sendBoatControl(APP_CONFIG.boatId, { ...patch, actor })
          .then(() => {
            mockProvider.recordCommandPacket({ ...packet, delivery_status: 'SENT_API' })
            setCommandLog(mockProvider.getCommandLog())
          })
          .catch(() => {
            mockProvider.recordCommandPacket({ ...packet, delivery_status: 'SENT_DEMO' })
            setCommandLog(mockProvider.getCommandLog())
          })
      } else {
        mockProvider.recordCommandPacket({ ...packet, delivery_status: 'SENT_DEMO' })
        setCommandLog(mockProvider.getCommandLog())
      }
    },
    [effectiveMode]
  )

  const broadcastAlert = useCallback(
    (input: {
      title: string
      explanation: string
      severity: AlertSeverity
      precaution: string
      location_label?: string
    }) => {
      mockProvider.addCustomAlert(input)
      setSnapshot(mockProvider.nextSnapshot())
    },
    []
  )

  const selectDestination = useCallback(
    async (destinationId: string) => {
      setSelectedDestinationId(destinationId)
      const { routes, usedBackend } = await requestSafeRoutes({
        boatId: APP_CONFIG.boatId,
        destinationId,
        originLat: snapshot.boat.latitude,
        originLng: snapshot.boat.longitude,
      })
      setSnapshot((prev) => ({ ...prev, routes }))
      setSelectedRouteId(routes.find((r) => r.is_recommended)?.id ?? routes[0]?.id ?? null)
      return { usedBackend }
    },
    [snapshot.boat.latitude, snapshot.boat.longitude]
  )

  const markAlertAsRead = useCallback(
    (alertId: string) => {
      mockProvider.markAlertRead(alertId)
      setSnapshot((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, read: true } : a)),
      }))
      if (effectiveMode === 'FIREBASE') {
        markFirebaseAlertRead(alertId).catch(() => {})
      }
    },
    [effectiveMode]
  )

  const markAllAlertsAsRead = useCallback(() => {
    const ids = snapshot.alerts.map((a) => a.id)
    mockProvider.markAllAlertsRead(ids)
    setSnapshot((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => ({ ...a, read: true })),
    }))
  }, [snapshot.alerts])

  const refreshNow = useCallback(() => {
    setSnapshot(mockProvider.nextSnapshot())
  }, [])

  return (
    <NavigationContext.Provider
      value={{
        snapshot,
        thresholds,
        testLocation,
        overlaySet,
        commandLog,
        loading,
        error,
        backendOnline,
        selectedDestinationId,
        activeRoutes: snapshot.routes,
        selectedRouteId,
        outdoorContrast,
        soundAlertsEnabled,
        setOutdoorContrast,
        setSoundAlertsEnabled,
        setScenario,
        setTestLocation,
        updateThresholds,
        updateBoatControls,
        broadcastAlert,
        selectDestination,
        selectRoute: setSelectedRouteId,
        markAlertAsRead,
        markAllAlertsAsRead,
        refreshNow,
      }}
    >
      {children}
    </NavigationContext.Provider>
  )
}

export function useNavigationData(): NavigationContextValue {
  const ctx = useContext(NavigationContext)
  if (!ctx) throw new Error('useNavigationData must be used inside NavigationDataProvider')
  return ctx
}
