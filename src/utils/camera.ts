import type { OrientationMode } from '@/types/map'

/**
 * Meters per pixel on a Web Mercator map (256px tile convention).
 */
export function metersPerPixel(latDeg: number, zoom: number): number {
  return (156543.03392 * Math.cos((latDeg * Math.PI) / 180)) / Math.pow(2, zoom)
}

/**
 * Computes a clean camera centre slightly ahead of the boat so that the boat
 * marker sits below screen centre (~30% from the bottom), revealing more water
 * and potential hazards ahead.
 *
 * - In HEADING UP mode: shifts ahead along the validated boat heading.
 * - In NORTH UP mode: shifts slightly North so the boat rests below centre.
 */
export function computeBoatFollowCenter(params: {
  lat: number
  lng: number
  zoom: number
  headingDeg: number | null
  orientation: OrientationMode
  viewportHeightPx?: number
}): { lat: number; lng: number } {
  const mpp = metersPerPixel(params.lat, params.zoom)
  const lookAheadPx = Math.min(180, Math.max(60, (params.viewportHeightPx ?? 720) * 0.16))
  const shiftMeters = mpp * lookAheadPx

  const bearingDeg =
    params.orientation === 'heading_up' &&
    params.headingDeg !== null &&
    Number.isFinite(params.headingDeg)
      ? params.headingDeg
      : 0

  const rad = (bearingDeg * Math.PI) / 180
  const northM = Math.cos(rad) * shiftMeters
  const eastM = Math.sin(rad) * shiftMeters

  const dLat = northM / 110574
  const dLng = eastM / (111320 * Math.max(0.15, Math.cos((params.lat * Math.PI) / 180)))

  return {
    lat: Number((params.lat + dLat).toFixed(6)),
    lng: Number((params.lng + dLng).toFixed(6)),
  }
}

/**
 * Picks a clean rounded metric scale bar distance (e.g., 50 m, 100 m, 200 m, 500 m, 1 km)
 * fitting comfortably around 90–140 px.
 */
export function computeScaleBar(latDeg: number, zoom: number, maxWidthPx = 130): {
  label: string
  widthPx: number
} {
  const mpp = Math.max(0.01, metersPerPixel(latDeg, zoom))
  const maxMeters = mpp * maxWidthPx
  const steps = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000]
  let chosen = steps[0]
  for (const s of steps) {
    if (s <= maxMeters) chosen = s
  }
  const widthPx = Math.max(36, Math.round(chosen / mpp))
  const label = chosen >= 1000 ? `${chosen / 1000} km` : `${chosen} m`
  return { label, widthPx }
}

