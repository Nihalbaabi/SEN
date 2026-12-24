import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Anchor,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Route,
  Waves,
  Wifi,
  WifiOff,
} from 'lucide-react'
import type {
  BoatStatus,
  NavigationRoute,
  RiskAssessment,
  SensorReading,
} from '@/types/navigation'
import type { TestLocation } from '@/types/map'
import { SafetyBadge } from '@/components/common/SafetyBadge'
import { Button } from '@/components/ui/button'
import { formatCoords, formatDepth, formatTravelTime } from '@/utils/formatters'

interface MapInformationPanelProps {
  testLocation: TestLocation
  boat: BoatStatus
  depthSensor: SensorReading
  risk: RiskAssessment
  activeRoute: NavigationRoute | undefined
  onCenterBoat: () => void
}

export function MapInformationPanel({
  testLocation,
  boat,
  depthSensor,
  risk,
  activeRoute,
  onCenterBoat,
}: MapInformationPanelProps) {
  const [collapsed, setCollapsed] = useState(false)
  const isOnline = boat.connection_status === 'ONLINE'
  const currentWarning = risk.active_warnings[0]

  return (
    <div className="rounded-t-2xl border border-white/25 bg-[#0A192F]/92 p-3 text-white shadow-2xl backdrop-blur-md sm:rounded-2xl sm:p-3.5 lg:w-[min(46rem,calc(100vw-20rem))]">
      {/* Header Row — always visible */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-xs font-extrabold uppercase tracking-wider text-sky-300">
                {testLocation.name} · {testLocation.location_type}
              </p>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isOnline
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-red-500/25 text-red-200'
                }`}
              >
                {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
            <p className="truncate text-xs font-semibold text-slate-200">
              {boat.name}: {formatCoords(boat.latitude, boat.longitude)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SafetyBadge level={risk.overall_status} />
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand information panel' : 'Collapse information panel'}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          <div className="mt-2.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid flex-1 grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/10 px-2.5 py-2">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-sky-200">
                  <MapPin className="h-3 w-3" />
                  Distance
                </p>
                <p className="mt-0.5 text-sm font-black text-white">
                  {activeRoute ? `${activeRoute.distance_km.toFixed(1)} km` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-2">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-sky-200">
                  <Clock className="h-3 w-3" />
                  Est. Time
                </p>
                <p className="mt-0.5 text-sm font-black text-white">
                  {activeRoute ? formatTravelTime(activeRoute.estimated_time_min) : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-2">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-sky-200">
                  <Waves className="h-3 w-3" />
                  Depth
                </p>
                <p className="mt-0.5 text-sm font-black text-white">
                  {isOnline && depthSensor.status !== 'STALE'
                    ? formatDepth(depthSensor.value, depthSensor.valid)
                    : 'N/A'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 lg:w-72">
              <Button variant="ocean" onClick={onCenterBoat} className="min-h-11 w-full text-sm">
                <Anchor className="h-4 w-4" aria-hidden="true" />
                MY BOAT
              </Button>
              <Link
                to="/routes"
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-safe-700 px-3 text-xs font-extrabold text-white shadow-sm hover:bg-green-600 sm:text-sm"
              >
                <Route className="h-4 w-4" aria-hidden="true" />
                FIND SAFE ROUTE
              </Link>
            </div>
          </div>

          {currentWarning && (
            <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-400/70 bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-100">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>
                {risk.overall_status === 'DANGER'
                  ? `SHALLOW WATER / DANGER WARNING: ${currentWarning}`
                  : currentWarning}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  )
}
