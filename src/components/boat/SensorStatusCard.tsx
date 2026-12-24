import { Activity, Satellite, Waves } from 'lucide-react'
import type { SensorReading } from '@/types/navigation'
import { Badge } from '@/components/ui/badge'
import { formatAge } from '@/utils/formatters'

function getHumanStatus(sensor: SensorReading): {
  label: string
  variant: 'safe' | 'caution' | 'danger' | 'neutral'
} {
  if (sensor.status === 'OFFLINE') return { label: 'Offline', variant: 'danger' }
  if (sensor.status === 'ERROR' || !sensor.valid) return { label: 'Not working', variant: 'danger' }
  if (sensor.status === 'STALE') return { label: 'Outdated', variant: 'caution' }
  if (sensor.status === 'WARNING') return { label: 'Check value', variant: 'caution' }
  return { label: 'Working well', variant: 'safe' }
}

function getFriendlyValue(sensor: SensorReading): string {
  if (!sensor.valid || sensor.value === null) return 'No reading'
  if (sensor.sensor_id === 'GPS-01') return `${sensor.value} satellites`
  if (sensor.sensor_id === 'DEP-01') return `${sensor.value.toFixed(1)} m`
  if (sensor.sensor_id === 'IMU-01') {
    if (sensor.value >= 7.0) return `Very rough (${sensor.value.toFixed(1)}/10)`
    if (sensor.value >= 4.5) return `Strong motion (${sensor.value.toFixed(1)}/10)`
    return `Steady (${sensor.value.toFixed(1)}/10)`
  }
  return `${sensor.value} ${sensor.unit}`
}

export function SensorStatusCard({ sensor }: { sensor: SensorReading }) {
  const health = getHumanStatus(sensor)
  const Icon =
    sensor.sensor_id === 'GPS-01'
      ? Satellite
      : sensor.sensor_id === 'DEP-01'
        ? Waves
        : Activity

  return (
    <div className="surface-card rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ocean-100 text-ocean-700">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-extrabold text-slate-900">{sensor.label}</p>
            <p className="text-xs font-semibold text-slate-500">ID: {sensor.sensor_id}</p>
          </div>
        </div>
        <Badge variant={health.variant}>{health.label}</Badge>
      </div>

      <p className="mt-4 text-2xl font-black text-slate-900">{getFriendlyValue(sensor)}</p>
      {sensor.note && <p className="mt-1 text-sm text-slate-600">{sensor.note}</p>}
      <p className="mt-3 text-xs font-semibold text-slate-500">
        Last updated: {formatAge(sensor.timestamp)}
      </p>
    </div>
  )
}
