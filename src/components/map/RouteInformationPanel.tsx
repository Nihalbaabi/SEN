import { Link } from 'react-router-dom'
import { Anchor, AlertTriangle, Clock, MapPin, Route, Waves } from 'lucide-react'
import type {
  BoatStatus,
  NavigationRoute,
  RiskAssessment,
  SensorReading,
} from '@/types/navigation'
import { SafetyBadge } from '@/components/common/SafetyBadge'
import { Button } from '@/components/ui/button'
import { formatCoords, formatDepth, formatTravelTime } from '@/utils/formatters'

interface RouteInformationPanelProps {
  boat: BoatStatus
  depthSensor: SensorReading
  risk: RiskAssessment
  activeRoute: NavigationRoute | undefined
  onCenterBoat: () => void
}

export function RouteInformationPanel({
  boat,
  depthSensor,
  risk,
  activeRoute,
  onCenterBoat,
}: RouteInformationPanelProps) {
  const isOnline = boat.connection_status === 'ONLINE'
  const currentWarning = risk.active_warnings[0]

  return (
    <div className="surface-card rounded-t-3xl border-t-2 border-slate-300 bg-white/98 p-3.5 shadow-[0_-8px_24px_rgba(10,25,47,0.18)] backdrop-blur-sm sm:rounded-2xl sm:border-2 sm:p-4 lg:w-96">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            Live Summary · Demo Data
          </p>
          <p className="truncate text-sm font-extrabold text-navy-900">
            {formatCoords(boat.latitude, boat.longitude)}
          </p>
        </div>
        <SafetyBadge level={risk.overall_status} />
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-slate-100 p-2">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
            <MapPin className="h-3 w-3" />
            Distance
          </p>
          <p className="mt-0.5 text-sm font-black text-slate-900">
            {activeRoute ? `${activeRoute.distance_km.toFixed(1)} km` : '—'}
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-2">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
            <Clock className="h-3 w-3" />
            Time
          </p>
          <p className="mt-0.5 text-sm font-black text-slate-900">
            {activeRoute ? formatTravelTime(activeRoute.estimated_time_min) : '—'}
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-2">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
            <Waves className="h-3 w-3" />
            Depth
          </p>
          <p className="mt-0.5 text-sm font-black text-slate-900">
            {isOnline && depthSensor.status !== 'STALE'
              ? formatDepth(depthSensor.value, depthSensor.valid)
              : 'N/A'}
          </p>
        </div>
      </div>

      {currentWarning && (
        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{currentWarning}</span>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Button variant="ocean" onClick={onCenterBoat} className="w-full">
          <Anchor className="h-4 w-4" aria-hidden="true" />
          MY BOAT
        </Button>
        <Link
          to="/routes"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-safe-700 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-green-800 sm:text-base"
        >
          <Route className="h-4 w-4" aria-hidden="true" />
          FIND SAFE ROUTE
        </Link>
      </div>
    </div>
  )
}
