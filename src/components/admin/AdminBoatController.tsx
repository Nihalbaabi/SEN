import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Database,
  Lightbulb,
  OctagonAlert,
  Radio,
  RotateCcw,
  ShieldAlert,
  Square,
} from 'lucide-react'
import { APP_CONFIG } from '@/config/appConfig'
import { useAuth } from '@/services/auth/authContext'
import { useNavigationData } from '@/hooks/useNavigationData'
import { RTDB_PATHS } from '@/services/firebase/firebaseProvider'
import type { BoatMode, DriveDirection } from '@/types/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/utils/cn'
import { formatAge } from '@/utils/formatters'

export function AdminBoatController() {
  const { user } = useAuth()
  const { snapshot, commandLog, updateBoatControls } = useNavigationData()
  const { boat, controls } = snapshot
  const isOnline = boat.connection_status === 'ONLINE'
  const actor = user?.displayName || 'Harbour Admin'

  const sendDirection = (direction: DriveDirection) => {
    const labelMap: Record<DriveDirection, string> = {
      FORWARD: 'Drive FORWARD',
      REVERSE: 'Drive REVERSE',
      LEFT: 'Steer LEFT (Port -30°)',
      RIGHT: 'Steer RIGHT (Starboard +30°)',
      STOP: 'Motor STOP (0%)',
    }
    updateBoatControls(
      {
        direction,
        estop: false,
        anchor_dropped: false,
        mode: controls.mode === 'ANCHORED' ? 'MANUAL' : controls.mode,
        throttle_pct:
          direction === 'STOP' ? 0 : controls.throttle_pct === 0 ? 45 : controls.throttle_pct,
      },
      labelMap[direction],
      actor
    )
  }

  const setMode = (mode: BoatMode) => {
    updateBoatControls(
      {
        mode,
        anchor_dropped: mode === 'ANCHORED',
        estop: false,
      },
      `Mode set to ${mode}`,
      actor
    )
  }

  const triggerEstop = () => {
    updateBoatControls(
      {
        estop: true,
        direction: 'STOP',
        throttle_pct: 0,
        mode: 'STANDBY',
      },
      'EMERGENCY STOP (Motor Cut)',
      actor
    )
  }

  const clearEstop = () => {
    updateBoatControls(
      {
        estop: false,
        direction: 'STOP',
        throttle_pct: 0,
        mode: 'MANUAL',
      },
      'Emergency Stop cleared',
      actor
    )
  }

  return (
    <Card
      className={cn(
        'border-2',
        controls.estop ? 'border-red-600 ring-2 ring-red-400/40' : 'border-indigo-300'
      )}
    >
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
              <Radio className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Admin Navigation Controller — {boat.name}
              <Badge variant={isOnline ? 'safe' : 'danger'}>
                {isOnline ? 'Link Online' : 'Link Offline'}
              </Badge>
              {controls.estop && <Badge variant="danger">E-STOP Active</Badge>}
            </CardTitle>
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              Writes command packets to Firebase RTDB path{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-indigo-700">
                {RTDB_PATHS.commandLatest(APP_CONFIG.boatId)}
              </code>{' '}
              — SEN-07 ESP32 reads continuously and executes actions.
            </p>
          </div>
          <Badge variant={snapshot.dataSource === 'FIREBASE' ? 'safe' : 'caution'}>
            <Database className="h-3 w-3" aria-hidden="true" />
            {snapshot.dataSource === 'FIREBASE' ? 'Live Firebase RTDB' : `${snapshot.dataSource} Sim`}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Emergency Stop Banner */}
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-red-400 bg-red-50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-xs font-bold text-red-950">
            <OctagonAlert className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <span>
              {controls.estop
                ? 'EMERGENCY STOP IS ACTIVE — All motors halted (0% throttle).'
                : 'Emergency Stop immediately cuts motor throttle to 0% and switches SEN-07 to STANDBY.'}
            </span>
          </div>
          {controls.estop ? (
            <Button variant="outline" size="sm" onClick={clearEstop} className="shrink-0">
              <RotateCcw className="h-4 w-4" />
              Clear E-Stop
            </Button>
          ) : (
            <Button variant="danger" size="sm" onClick={triggerEstop} className="shrink-0">
              <OctagonAlert className="h-4 w-4" />
              EMERGENCY STOP
            </Button>
          )}
        </div>

        {/* Main Controller Grid: Directional Pad + Sliders */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Direction D-Pad */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Directional Thruster Control
            </p>
            <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
              <div />
              <Button
                variant={controls.direction === 'FORWARD' ? 'ocean' : 'outline'}
                disabled={!isOnline}
                onClick={() => sendDirection('FORWARD')}
                className="min-h-14 flex-col gap-0.5 text-xs"
              >
                <ArrowUp className="h-5 w-5" />
                Forward
              </Button>
              <div />

              <Button
                variant={controls.direction === 'LEFT' ? 'ocean' : 'outline'}
                disabled={!isOnline}
                onClick={() => sendDirection('LEFT')}
                className="min-h-14 flex-col gap-0.5 text-xs"
              >
                <ArrowLeft className="h-5 w-5" />
                Port
              </Button>
              <Button
                variant={controls.direction === 'STOP' ? 'danger' : 'default'}
                disabled={!isOnline}
                onClick={() => sendDirection('STOP')}
                className="min-h-14 flex-col gap-0.5 text-xs"
              >
                <Square className="h-4 w-4" />
                Stop
              </Button>
              <Button
                variant={controls.direction === 'RIGHT' ? 'ocean' : 'outline'}
                disabled={!isOnline}
                onClick={() => sendDirection('RIGHT')}
                className="min-h-14 flex-col gap-0.5 text-xs"
              >
                <ArrowRight className="h-5 w-5" />
                Starboard
              </Button>

              <div />
              <Button
                variant={controls.direction === 'REVERSE' ? 'caution' : 'outline'}
                disabled={!isOnline}
                onClick={() => sendDirection('REVERSE')}
                className="min-h-14 flex-col gap-0.5 text-xs"
              >
                <ArrowDown className="h-5 w-5" />
                Reverse
              </Button>
              <div />
            </div>
          </div>

          {/* Throttle & Steering Sliders + Modes */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span>THROTTLE POWER</span>
                <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-white">
                  {controls.throttle_pct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!isOnline || controls.anchor_dropped}
                value={controls.throttle_pct}
                onChange={(e) => {
                  const pct = Number(e.target.value)
                  updateBoatControls(
                    {
                      throttle_pct: pct,
                      estop: false,
                      direction: pct === 0 ? 'STOP' : controls.direction === 'STOP' ? 'FORWARD' : controls.direction,
                    },
                    `Throttle set to ${pct}%`,
                    actor
                  )
                }}
                className="w-full accent-ocean-600"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span>RUDDER / STEERING ANGLE</span>
                <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-white">
                  {controls.steering_deg > 0
                    ? `+${controls.steering_deg}° R`
                    : controls.steering_deg < 0
                      ? `${controls.steering_deg}° L`
                      : '0° Center'}
                </span>
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                step={5}
                disabled={!isOnline}
                value={controls.steering_deg}
                onChange={(e) => {
                  const deg = Number(e.target.value)
                  updateBoatControls(
                    {
                      steering_deg: deg,
                      direction: deg < -5 ? 'LEFT' : deg > 5 ? 'RIGHT' : controls.direction,
                    },
                    `Steering set to ${deg}°`,
                    actor
                  )
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Navigation Mode
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['MANUAL', 'AUTO_ROUTE', 'ANCHORED', 'STANDBY'] as BoatMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={!isOnline}
                    onClick={() => setMode(m)}
                    className={cn(
                      'min-h-10 rounded-xl border-2 px-2 text-[11px] font-extrabold cursor-pointer disabled:opacity-50',
                      boat.mode === m
                        ? 'border-indigo-700 bg-indigo-700 text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    )}
                  >
                    {m.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button
                size="sm"
                variant={controls.anchor_dropped ? 'ocean' : 'outline'}
                disabled={!isOnline}
                onClick={() =>
                  updateBoatControls(
                    {
                      anchor_dropped: !controls.anchor_dropped,
                      mode: !controls.anchor_dropped ? 'ANCHORED' : 'MANUAL',
                    },
                    !controls.anchor_dropped ? 'Anchor dropped' : 'Anchor raised',
                    actor
                  )
                }
              >
                <Anchor className="h-4 w-4" />
                {controls.anchor_dropped ? 'Raise Anchor' : 'Drop Anchor'}
              </Button>
              <Button
                size="sm"
                variant={controls.nav_lights_on ? 'caution' : 'outline'}
                disabled={!isOnline}
                onClick={() =>
                  updateBoatControls(
                    { nav_lights_on: !controls.nav_lights_on },
                    !controls.nav_lights_on ? 'Nav Lights ON' : 'Nav Lights OFF',
                    actor
                  )
                }
              >
                <Lightbulb className="h-4 w-4" />
                Lights {controls.nav_lights_on ? 'ON' : 'OFF'}
              </Button>
              <Button
                size="sm"
                variant={controls.sos_active ? 'danger' : 'outline'}
                onClick={() =>
                  updateBoatControls(
                    { sos_active: !controls.sos_active },
                    !controls.sos_active ? 'SOS Beacon ON' : 'SOS Beacon OFF',
                    actor
                  )
                }
              >
                <ShieldAlert className="h-4 w-4" />
                {controls.sos_active ? 'Clear SOS' : 'SOS'}
              </Button>
            </div>
          </div>
        </div>

        {/* Live Firebase Command Stream Audit */}
        <div className="rounded-2xl border border-slate-200 bg-slate-900 p-3.5 text-slate-100">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 text-xs">
            <span className="font-extrabold uppercase tracking-wider text-sky-300">
              Latest Command Packet → {RTDB_PATHS.commandLatest(APP_CONFIG.boatId)}
            </span>
            <span className="text-[11px] text-slate-300">
              {controls.last_command_at ? formatAge(controls.last_command_at) : 'Waiting for command'}
            </span>
          </div>
          <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
            {JSON.stringify(
              {
                boat_id: boat.boat_id,
                direction: controls.direction,
                throttle_pct: controls.throttle_pct,
                steering_deg: controls.steering_deg,
                mode: boat.mode,
                estop: controls.estop,
                anchor_dropped: controls.anchor_dropped,
                nav_lights_on: controls.nav_lights_on,
                sos_active: controls.sos_active,
                issued_by: controls.last_command_by,
              },
              null,
              2
            )}
          </pre>

          {commandLog.length > 0 && (
            <div className="mt-3 border-t border-white/10 pt-2">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Recent Commands Dispatched ({commandLog.length})
              </p>
              <ul className="max-h-28 space-y-1 overflow-y-auto text-[11px]">
                {commandLog.slice(0, 5).map((cmd) => (
                  <li key={cmd.command_id} className="flex items-center justify-between gap-2 text-slate-200">
                    <span className="truncate">
                      <strong>{cmd.label}</strong> ({cmd.throttle_pct}%, {cmd.steering_deg}°)
                    </span>
                    <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                      {cmd.delivery_status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

