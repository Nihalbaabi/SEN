import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  MapPin,
  Navigation,
  Route,
  Server,
} from 'lucide-react'
import { useNavigationData } from '@/hooks/useNavigationData'
import { SafetyBadge } from '@/components/common/SafetyBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/utils/cn'
import { formatCoords, formatTravelTime } from '@/utils/formatters'

export function RoutesPage() {
  const navigate = useNavigate()
  const {
    snapshot,
    testLocation,
    overlaySet,
    selectedDestinationId,
    activeRoutes,
    selectedRouteId,
    selectDestination,
    selectRoute,
  } = useNavigationData()
  const destinations = overlaySet.destinations

  const [pendingDest, setPendingDest] = useState(selectedDestinationId)
  const [calculating, setCalculating] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const handleFindRoute = async () => {
    setCalculating(true)
    setStatusMessage(null)
    try {
      const result = await selectDestination(pendingDest)
      setStatusMessage(
        result.usedBackend
          ? 'Demo routes loaded from FastAPI backend (navigable-water graph placeholder).'
          : 'Demo routes loaded from local mock route service (not for real navigation).'
      )
    } finally {
      setCalculating(false)
    }
  }

  const openOnMap = (routeId: string) => {
    selectRoute(routeId)
    navigate('/map')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          <Route className="h-7 w-7 text-ocean-700" aria-hidden="true" />
          Find Safe Route
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Select a demo destination to compare recommended and alternative paths around{' '}
          <strong>{testLocation.name}</strong> ({testLocation.location_type}).
        </p>
      </div>

      {/* Important Safety Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-sm font-semibold text-amber-950">
        <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
        <p>
          <strong>DEMO DATA ONLY:</strong> Routes below are simulated GeoJSON paths. They are
          not calculated from real straight-line GPS or real bathymetry, and must never be used
          for real navigation. Future backend updates will connect a validated navigable-water
          A* graph.
        </p>
      </div>

      {/* Planner Card */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-2 rounded-xl bg-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-5 w-5 shrink-0 text-ocean-700" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Current Boat Position ({snapshot.boat.name})
                </p>
                <p className="text-base font-extrabold text-slate-900">
                  {formatCoords(snapshot.boat.latitude, snapshot.boat.longitude)}
                </p>
              </div>
            </div>
            <SafetyBadge level={snapshot.risk.overall_status} />
          </div>

          <div>
            <p className="mb-2 text-sm font-extrabold text-slate-800">
              Choose Demo Destination
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {destinations.map((dest) => {
                const selected = pendingDest === dest.id
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setPendingDest(dest.id)}
                    className={cn(
                      'flex min-h-18 flex-col items-start rounded-2xl border-2 p-3.5 text-left transition-colors cursor-pointer',
                      selected
                        ? 'border-ocean-600 bg-ocean-50 ring-2 ring-ocean-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-base font-extrabold text-slate-900">
                        {dest.name}
                      </span>
                      <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">
                        ~{dest.distanceHintKm} km
                      </span>
                    </div>
                    <span className="mt-1 text-xs font-medium text-slate-600">
                      {dest.description}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="safe"
              size="lg"
              onClick={handleFindRoute}
              disabled={calculating}
              className="w-full sm:w-auto"
            >
              <Navigation className="h-5 w-5" aria-hidden="true" />
              {calculating ? 'Finding Route...' : 'Find Route'}
            </Button>

            {statusMessage && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Server className="h-4 w-4 shrink-0 text-ocean-700" aria-hidden="true" />
                {statusMessage}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Route Options */}
      <section aria-label="Calculated routes" className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          Available Demo Routes ({activeRoutes.length})
        </h2>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {activeRoutes.map((route) => {
            const isSelected = selectedRouteId === route.id
            return (
              <Card
                key={route.id}
                className={cn(
                  'border-2 transition-colors',
                  route.is_recommended
                    ? 'border-green-600 bg-green-50/40'
                    : 'border-amber-400 bg-white',
                  isSelected && 'ring-2 ring-ocean-500/40'
                )}
              >
                <CardContent className="space-y-3.5 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {route.is_recommended ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-700 px-2.5 py-0.5 text-[11px] font-black uppercase text-white">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Recommended (Demo)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-700 px-2.5 py-0.5 text-[11px] font-black uppercase text-white">
                            Alternative (Demo)
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                        {route.destination_name}
                      </h3>
                    </div>
                    <SafetyBadge level={route.risk_level} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-3">
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-500">Distance</p>
                      <p className="text-xl font-black text-slate-900">
                        {route.distance_km.toFixed(2)} km
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-500">Est. Time</p>
                      <p className="flex items-center gap-1.5 text-xl font-black text-slate-900">
                        <Clock className="h-5 w-5 text-ocean-700" aria-hidden="true" />
                        {formatTravelTime(route.estimated_time_min)}
                      </p>
                    </div>
                  </div>

                  {route.warnings.length > 0 && (
                    <ul className="space-y-1.5 text-sm font-medium text-slate-800">
                      {route.warnings.map((w, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                            aria-hidden="true"
                          />
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant={route.is_recommended ? 'safe' : 'ocean'}
                      className="flex-1"
                      onClick={() => openOnMap(route.id)}
                    >
                      View on Navigation Map
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>
    </div>
  )
}
