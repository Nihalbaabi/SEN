import { useState, type FormEvent } from 'react'
import {
  Anchor,
  BellPlus,
  Database,
  Lock,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Users,
} from 'lucide-react'
import { APP_CONFIG } from '@/config/appConfig'
import { DEFAULT_DEMO_THRESHOLDS } from '@/config/thresholds'
import { useAuth } from '@/services/auth/authContext'
import { useNavigationData } from '@/hooks/useNavigationData'
import type { AlertSeverity } from '@/types/navigation'
import { SafetyBadge } from '@/components/common/SafetyBadge'
import { AdminBoatController } from '@/components/admin/AdminBoatController'
import { DemoScenarioPicker } from '@/components/common/DemoScenarioPicker'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  formatAge,
  formatCoords,
  formatDepth,
  formatHeading,
  formatSpeed,
} from '@/utils/formatters'

export function AdminPage() {
  const {
    fishermanSession,
    adminSession,
    logoutRole,
    switchRole,
    loginDemoFisherman,
  } = useAuth()
  const {
    snapshot,
    thresholds,
    updateThresholds,
    broadcastAlert,
  } = useNavigationData()

  const { boat, controls, sensors, risk, alerts } = snapshot
  const isOnline = boat.connection_status === 'ONLINE'

  // Alert broadcast form
  const [alertTitle, setAlertTitle] = useState('')
  const [alertExplanation, setAlertExplanation] = useState('')
  const [alertPrecaution, setAlertPrecaution] = useState('')
  const [alertSeverity, setAlertSeverity] = useState<AlertSeverity>('CAUTION')
  const [broadcastDone, setBroadcastDone] = useState<string | null>(null)

  const handleBroadcast = (e: FormEvent) => {
    e.preventDefault()
    if (!alertTitle.trim() || !alertExplanation.trim()) return
    broadcastAlert({
      title: alertTitle.trim(),
      explanation: alertExplanation.trim(),
      severity: alertSeverity,
      precaution:
        alertPrecaution.trim() ||
        'Follow harbour authority guidance and check water conditions directly.',
      location_label: `${APP_CONFIG.harbourName} (Admin Broadcast)`,
    })
    setAlertTitle('')
    setAlertExplanation('')
    setAlertPrecaution('')
    setBroadcastDone('Alert sent to Fisherman dashboard and Alerts page (Demo Mode).')
    window.setTimeout(() => setBroadcastDone(null), 4000)
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0B1220] to-[#1E293B] p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">
              Harbour Administration · Separate Session
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
              Fleet &amp; Navigation Control Center
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Admin controls vessel <strong>{boat.name}</strong> at {APP_CONFIG.harbourName} via
              Firebase RTDB; SEN-07 reads commands continuously.
            </p>
          </div>
          <SafetyBadge level={risk.overall_status} />
        </div>
      </div>

      {/* Admin Boat Navigation Controller (writes to Firebase commands/SEN-07/latest) */}
      <AdminBoatController />

      {/* Security & Session Isolation Overview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Active Sessions (Isolated)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div>
                <p className="text-sm font-extrabold text-slate-900">Fisherman Session</p>
                <p className="text-xs text-slate-600">
                  {fishermanSession
                    ? `${fishermanSession.displayName} · Signed in`
                    : 'Signed out'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {fishermanSession ? (
                  <>
                    <Button
                      size="sm"
                      variant="ocean"
                      onClick={() => switchRole('FISHERMAN')}
                    >
                      Open
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => logoutRole('FISHERMAN')}
                    >
                      End
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loginDemoFisherman()}
                  >
                    Start Demo
                  </Button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
              <div>
                <p className="text-sm font-extrabold text-indigo-950">Admin Session</p>
                <p className="text-xs text-indigo-800">
                  {adminSession ? `${adminSession.displayName} · Active now` : 'Signed out'}
                </p>
              </div>
              <Badge variant="navy">Active</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="h-5 w-5 text-ocean-700" aria-hidden="true" />
              Data Mode &amp; Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2">
              <span className="inline-flex items-center gap-2 font-bold text-slate-700">
                <Database className="h-4 w-4 text-ocean-700" aria-hidden="true" />
                Active Data Source
              </span>
              <Badge variant={snapshot.isSimulated ? 'caution' : 'safe'}>
                {snapshot.dataSource} {snapshot.isSimulated ? '(DEMO)' : '(LIVE)'}
              </Badge>
            </div>
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950">
              In production Firebase mode, assign <code>admin: true</code> via Firebase Auth
              custom claims and enforce write permissions in Security Rules — never trust
              browser role switching alone.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* SEN-07 Read-Only Telemetry Monitor for Admin */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
            <span className="inline-flex items-center gap-2">
              <Anchor className="h-5 w-5 text-ocean-700" aria-hidden="true" />
              Vessel {boat.name} Monitor
            </span>
            <span className="flex flex-wrap gap-2">
              <Badge variant={isOnline ? 'safe' : 'danger'}>
                {isOnline ? 'Online' : 'Offline'}
              </Badge>
              {controls.sos_active && <Badge variant="danger">SOS Beacon Active</Badge>}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl bg-slate-100 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Coordinates</p>
            <p className="mt-1 text-xs font-extrabold text-slate-900">
              {formatCoords(boat.latitude, boat.longitude)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-100 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Speed / Heading</p>
            <p className="mt-1 text-xs font-extrabold text-slate-900">
              {isOnline ? `${formatSpeed(boat.speed_mps)} · ${formatHeading(boat.heading_deg)}` : 'Unavailable'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-100 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Depth (DEP-01)</p>
            <p className="mt-1 text-xs font-extrabold text-slate-900">
              {formatDepth(sensors['DEP-01'].value, sensors['DEP-01'].valid)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-100 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Mode / Throttle</p>
            <p className="mt-1 text-xs font-extrabold text-slate-900">
              {boat.mode} / {controls.throttle_mode}
            </p>
          </div>
          <div className="rounded-xl bg-slate-100 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Anchor / Lights</p>
            <p className="mt-1 text-xs font-extrabold text-slate-900">
              {controls.anchor_dropped ? 'Down' : 'Up'} · {controls.nav_lights_on ? 'ON' : 'OFF'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-100 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Last Update</p>
            <p className="mt-1 text-xs font-extrabold text-slate-900">
              {formatAge(boat.last_update)}
            </p>
          </div>
        </CardContent>
        {controls.last_command_label && (
          <div className="px-5 pb-4 text-xs font-semibold text-slate-600">
            <Radio className="mr-1 inline h-3.5 w-3.5 text-ocean-700" aria-hidden="true" />
            Latest fisherman command: <strong>{controls.last_command_label}</strong> by{' '}
            {controls.last_command_by}
          </div>
        )}
      </Card>

      {/* Admin Controls: Threshold Config + Alert Broadcast */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sliders className="h-5 w-5 text-ocean-700" aria-hidden="true" />
                Demo Safety Thresholds
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateThresholds(DEFAULT_DEMO_THRESHOLDS)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>
            <p className="text-xs text-slate-600">
              Unvalidated demo limits. Changes immediately recalculate risk for both sessions.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <ThresholdSlider
              label="Shallow Water DANGER below (m)"
              value={thresholds.depthMeters.dangerBelow}
              min={0.5}
              max={4.0}
              step={0.1}
              onChange={(val) =>
                updateThresholds({
                  ...thresholds,
                  depthMeters: {
                    ...thresholds.depthMeters,
                    dangerBelow: Math.min(val, thresholds.depthMeters.cautionBelow - 0.1),
                  },
                })
              }
            />
            <ThresholdSlider
              label="Shallow Water CAUTION below (m)"
              value={thresholds.depthMeters.cautionBelow}
              min={1.5}
              max={8.0}
              step={0.1}
              onChange={(val) =>
                updateThresholds({
                  ...thresholds,
                  depthMeters: {
                    ...thresholds.depthMeters,
                    cautionBelow: Math.max(val, thresholds.depthMeters.dangerBelow + 0.1),
                  },
                })
              }
            />
            <ThresholdSlider
              label="Boat Motion CAUTION above (0–10)"
              value={thresholds.motionIndex.cautionAbove}
              min={1.0}
              max={7.5}
              step={0.1}
              onChange={(val) =>
                updateThresholds({
                  ...thresholds,
                  motionIndex: {
                    ...thresholds.motionIndex,
                    cautionAbove: Math.min(val, thresholds.motionIndex.dangerAbove - 0.2),
                  },
                })
              }
            />
            <ThresholdSlider
              label="Boat Motion DANGER above (0–10)"
              value={thresholds.motionIndex.dangerAbove}
              min={3.0}
              max={9.5}
              step={0.1}
              onChange={(val) =>
                updateThresholds({
                  ...thresholds,
                  motionIndex: {
                    ...thresholds.motionIndex,
                    dangerAbove: Math.max(val, thresholds.motionIndex.cautionAbove + 0.2),
                  },
                })
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BellPlus className="h-5 w-5 text-red-600" aria-hidden="true" />
              Broadcast Safety Alert to Fisherman
            </CardTitle>
            <p className="text-xs text-slate-600">
              Sends an immediate demo alert to the Fisherman Home &amp; Alerts pages (
              {alerts.length} active).
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBroadcast} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {(['DANGER', 'CAUTION', 'INFO'] as AlertSeverity[]).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setAlertSeverity(sev)}
                    className={`min-h-10 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                      alertSeverity === sev
                        ? sev === 'DANGER'
                          ? 'border-red-600 bg-red-600 text-white'
                          : sev === 'CAUTION'
                            ? 'border-amber-500 bg-amber-500 text-slate-950'
                            : 'border-ocean-600 bg-ocean-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                placeholder="Alert title (e.g. Strong waves near harbour mouth)"
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-medium focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-500/30"
              />
              <textarea
                required
                rows={2}
                placeholder="Simple explanation for the fisherman"
                value={alertExplanation}
                onChange={(e) => setAlertExplanation(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-3 text-sm font-medium focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-500/30"
              />
              <input
                type="text"
                placeholder="What should the fisherman do? (optional)"
                value={alertPrecaution}
                onChange={(e) => setAlertPrecaution(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-medium focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-500/30"
              />
              <Button type="submit" variant="default" className="w-full">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                Send Alert to {boat.name}
              </Button>
              {broadcastDone && (
                <p className="rounded-xl bg-green-50 px-3 py-2 text-xs font-bold text-green-800">
                  {broadcastDone}
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Scenario Tester */}
      <DemoScenarioPicker />
    </div>
  )
}

function ThresholdSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
        <span>{label}</span>
        <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-900">
          {value.toFixed(1)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-ocean-600"
      />
    </div>
  )
}
