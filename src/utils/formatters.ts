import type { SafetyLevel } from '@/types/navigation'

export function formatCoords(lat: number | null, lng: number | null): string {
  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
    return 'Unavailable'
  }
  const latDir = lat >= 0 ? 'N' : 'S'
  const lngDir = lng >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`
}

export function formatDepth(depthM: number | null, valid = true): string {
  if (!valid || depthM === null || Number.isNaN(depthM)) return 'No reading'
  return `${depthM.toFixed(1)} m`
}

export function formatSpeed(speedMps: number | null): string {
  if (speedMps === null || Number.isNaN(speedMps)) return 'Unavailable'
  const knots = speedMps * 1.94384
  return `${knots.toFixed(1)} knots`
}

export function formatHeading(deg: number | null): string {
  if (deg === null || Number.isNaN(deg)) return 'Unavailable'
  const normalized = ((deg % 360) + 360) % 360
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  const idx = Math.round(normalized / 45) % 8
  return `${Math.round(normalized)}° ${directions[idx]}`
}

export function formatAge(isoTimestamp: string, nowMs = Date.now()): string {
  const ts = Date.parse(isoTimestamp)
  if (Number.isNaN(ts)) return 'Unknown'
  const diffSec = Math.max(0, Math.round((nowMs - ts) / 1000))
  if (diffSec < 5) return 'Just now'
  if (diffSec < 60) return `${diffSec} sec ago`
  const diffMin = Math.round(diffSec / 60)
  if (diffMin < 60) return `${diffMin} min ago`
  const diffHr = Math.round(diffMin / 60)
  return `${diffHr} hr ago`
}

export function formatDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return 'Unknown time'
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function formatTravelTime(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`
  const hrs = Math.floor(minutes / 60)
  const mins = Math.round(minutes % 60)
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`
}

export function safetyLevelMeta(level: SafetyLevel): {
  label: string
  shortLabel: string
  bgClass: string
  borderClass: string
  textClass: string
  pillClass: string
} {
  switch (level) {
    case 'SAFE':
      return {
        label: 'Conditions appear safe',
        shortLabel: 'Safe',
        bgClass: 'bg-green-50',
        borderClass: 'border-green-600',
        textClass: 'text-green-800',
        pillClass: 'bg-green-700 text-white',
      }
    case 'CAUTION':
      return {
        label: 'Caution',
        shortLabel: 'Caution',
        bgClass: 'bg-amber-50',
        borderClass: 'border-amber-500',
        textClass: 'text-amber-900',
        pillClass: 'bg-amber-500 text-slate-950',
      }
    case 'DANGER':
      return {
        label: 'Dangerous conditions',
        shortLabel: 'Danger',
        bgClass: 'bg-red-50',
        borderClass: 'border-red-600',
        textClass: 'text-red-900',
        pillClass: 'bg-red-600 text-white',
      }
    case 'UNKNOWN':
    default:
      return {
        label: 'Data unavailable',
        shortLabel: 'Unknown',
        bgClass: 'bg-slate-100',
        borderClass: 'border-slate-500',
        textClass: 'text-slate-800',
        pillClass: 'bg-slate-600 text-white',
      }
  }
}

export function getMovementDescription(speedMps: number | null, motionIndex: number | null): string {
  if (speedMps === null) return 'Movement unavailable'
  if (motionIndex !== null && motionIndex >= 7.0) return 'Very rough rolling'
  if (motionIndex !== null && motionIndex >= 4.5) return 'Strong boat movement'
  if (speedMps < 0.3) return 'Drifting / anchored'
  if (speedMps < 2.2) return 'Moving slowly'
  return 'Steady cruising'
}
