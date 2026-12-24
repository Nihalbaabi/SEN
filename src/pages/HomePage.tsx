import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  Anchor,
  Bell,
  Clock,
  Compass,
  Home,
  Map,
  MapPin,
  Route,
  Waves,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { APP_CONFIG } from '@/config/appConfig'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { useNavigationData } from '@/hooks/useNavigationData'
import { SafetyStatusCard } from '@/components/dashboard/SafetyStatusCard'
import { MetricTile } from '@/components/dashboard/MetricTile'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  formatAge,
  formatCoords,
  formatDepth,
  formatTravelTime,
} from '@/utils/formatters'

export function HomePage() {
  const now = useCurrentTime()
  const navigate = useNavigate()
  const { snapshot, selectDestination, testLocation } = useNavigationData()
  const { boat, sensors, risk, alerts, routes } = snapshot

  const handleReturnToHarbour = async () => {
    await selectDestination('dest-harbour-gate')
    navigate('/map')
  }

  const isOnline = boat.connection_status === 'ONLINE'
  const depthSensor = sensors['DEP-01']
  const recommendedRoute = routes.find((r) => r.is_recommended) ?? routes[0]
  const latestAlert = alerts[0]
  const unreadCount = alerts.filter((a) => !a.read).length

  const dateLabel = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const timeLabel = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })

  return (
    <div className="space-y-5">
      {/* Header / Harbour / Connection Bar */}
      <div className="surface-card flex flex-col gap-3 rounded-3xl bg-gradient-to-r from-navy-900 to-[#11315B] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-200">
              <Compass className="h-4 w-4" aria-hidden="true" />
              {APP_CONFIG.harbourName}
            </span>
            <Badge
              variant={isOnline ? 'safe' : 'danger'}
              className="border-white/20"
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isOnline ? 'Boat Online' : 'Boat Offline'}
            </Badge>
          </div>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight sm:text-3xl">
            NaviQ · {boat.name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-slate-200">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-sky-300" aria-hidden="true" />
              {dateLabel} · {timeLabel}
            </span>
            <span className="text-sky-200">
              Last update: {formatAge(boat.last_update)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReturnToHarbour}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-500 cursor-pointer"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Return to {testLocation.location_type === 'harbour' ? 'Harbour' : 'Entry'}
          </button>
        </div>
      </div>

      {/* Prominent Calculated Safety Status Card */}
      <SafetyStatusCard risk={risk} />

      {/* Big Touch-Friendly Quick Action Buttons */}
      <section aria-label="Main actions">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            to="/map"
            className="flex min-h-24 flex-col items-start justify-between rounded-2xl bg-ocean-600 p-4 text-white shadow-sm transition-colors hover:bg-ocean-700"
          >
            <Map className="h-7 w-7" aria-hidden="true" />
            <span className="text-base font-extrabold leading-tight sm:text-lg">
              Open Navigation Map
            </span>
          </Link>

          <Link
            to="/routes"
            className="flex min-h-24 flex-col items-start justify-between rounded-2xl bg-safe-700 p-4 text-white shadow-sm transition-colors hover:bg-green-800"
          >
            <Route className="h-7 w-7" aria-hidden="true" />
            <span className="text-base font-extrabold leading-tight sm:text-lg">
              Find Safe Route
            </span>
          </Link>

          <Link
            to="/alerts"
            className="relative flex min-h-24 flex-col items-start justify-between rounded-2xl bg-navy-900 p-4 text-white shadow-sm transition-colors hover:bg-navy-800"
          >
            <div className="flex w-full items-center justify-between">
              <Bell className="h-7 w-7" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="rounded-full bg-danger-600 px-2.5 py-0.5 text-xs font-black text-white">
                  {unreadCount} new
                </span>
              )}
            </div>
            <span className="text-base font-extrabold leading-tight sm:text-lg">
              View Alerts
            </span>
          </Link>

          <Link
            to="/map"
            className="surface-card flex min-h-24 flex-col items-start justify-between rounded-2xl border-2 border-slate-300 bg-white p-4 text-slate-900 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Anchor className="h-7 w-7 text-ocean-700" aria-hidden="true" />
            <span className="text-base font-extrabold leading-tight sm:text-lg">
              Track {boat.name}
            </span>
          </Link>
        </div>
      </section>

      {/* Live Key Readings Grid */}
      <section aria-label="Boat readings" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          icon={MapPin}
          label="Boat Location"
          value={
            boat.latitude !== null && boat.longitude !== null
              ? `${boat.latitude.toFixed(4)}° N`
              : 'Unavailable'
          }
          sublabel={
            boat.latitude !== null && boat.longitude !== null
              ? formatCoords(boat.latitude, boat.longitude)
              : 'GPS signal missing'
          }
          tone={boat.latitude !== null ? 'ocean' : 'caution'}
        />

        <MetricTile
          icon={Waves}
          label="Water Depth"
          value={
            isOnline && depthSensor.status !== 'STALE'
              ? formatDepth(depthSensor.value, depthSensor.valid)
              : 'Unavailable'
          }
          sublabel={risk.depth_risk.label}
          tone={
            risk.depth_risk.level === 'DANGER'
              ? 'danger'
              : risk.depth_risk.level === 'CAUTION'
                ? 'caution'
                : risk.depth_risk.level === 'SAFE'
                  ? 'safe'
                  : 'default'
          }
        />

        <MetricTile
          icon={Activity}
          label="Boat Movement"
          value={boat.movement_label}
          sublabel={risk.motion_risk.valueLabel}
          tone={
            risk.motion_risk.level === 'DANGER'
              ? 'danger'
              : risk.motion_risk.level === 'CAUTION'
                ? 'caution'
                : risk.motion_risk.level === 'SAFE'
                  ? 'safe'
                  : 'default'
          }
        />

        <MetricTile
          icon={Route}
          label="Current Demo Route"
          value={recommendedRoute ? `${recommendedRoute.distance_km.toFixed(1)} km` : 'None'}
          sublabel={
            recommendedRoute
              ? `${formatTravelTime(recommendedRoute.estimated_time_min)} · Demo path`
              : 'Choose a destination'
          }
          tone="ocean"
        />
      </section>

      {/* Latest Alert Summary */}
      {latestAlert && (
        <Card
          className={
            latestAlert.severity === 'DANGER'
              ? 'border-2 border-red-500 bg-red-50/60'
              : latestAlert.severity === 'CAUTION'
                ? 'border-2 border-amber-500 bg-amber-50/60'
                : 'border-sky-300 bg-sky-50/50'
          }
        >
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Latest Safety Alert
                </span>
                <Badge
                  variant={
                    latestAlert.severity === 'DANGER'
                      ? 'danger'
                      : latestAlert.severity === 'CAUTION'
                        ? 'caution'
                        : 'ocean'
                  }
                >
                  {latestAlert.severity}
                </Badge>
              </div>
              <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                {latestAlert.title}
              </h3>
              <p className="mt-0.5 text-sm font-medium text-slate-800">
                {latestAlert.explanation}
              </p>
            </div>
            <Link
              to="/alerts"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 px-4 text-sm font-bold text-white hover:bg-navy-800"
            >
              Open Alerts
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
