import { APP_CONFIG } from '@/config/appConfig'
import type { BoatControlState, BoatStatus, DemoScenarioId } from '@/types/navigation'

// Strictly offshore simulated starting track west of Muthalappozhi Harbour mouth
const DEMO_TRACK_POINTS: [number, number][] = [
  [76.7832, 8.6336],
  [76.7819, 8.6339],
  [76.7805, 8.6344],
  [76.7791, 8.6350],
  [76.7778, 8.6355],
  [76.7767, 8.6361],
]

export const DEFAULT_BOAT_CONTROLS: BoatControlState = {
  mode: 'MANUAL',
  throttle_mode: 'NORMAL',
  throttle_pct: 45,
  steering_deg: 0,
  direction: 'FORWARD',
  estop: false,
  anchor_dropped: false,
  nav_lights_on: true,
  sos_active: false,
  last_command_id: null,
  last_command_at: null,
  last_command_by: null,
  last_command_label: null,
}

export function generateMockBoat(
  scenario: DemoScenarioId,
  tick: number,
  nowMs: number = Date.now(),
  controls: BoatControlState = DEFAULT_BOAT_CONTROLS,
  customTrack?: [number, number][],
  harbourName: string = APP_CONFIG.harbourName
): BoatStatus {
  const track = customTrack && customTrack.length >= 2 ? customTrack : DEMO_TRACK_POINTS
  const effectiveTick = controls.anchor_dropped || controls.mode === 'ANCHORED' ? 1 : tick
  const idx = effectiveTick % track.length
  const nextIdx = (idx + 1) % track.length
  const [baseLng, baseLat] = track[idx]
  const [nextLng, nextLat] = track[nextIdx]

  const jitterScale = controls.anchor_dropped ? 0.00004 : 0.00025
  const jitterLng = Math.sin(tick * 0.7) * jitterScale
  const jitterLat = Math.cos(tick * 0.5) * jitterScale * 0.8

  // Approximate bearing from current to next demo track point
  const heading = ((Math.atan2(nextLng - baseLng, nextLat - baseLat) * 180) / Math.PI + 360) % 360

  const staleIso = new Date(nowMs - 95_000).toISOString()
  const freshIso = new Date(nowMs).toISOString()

  if (scenario === 'connection_lost') {
    return {
      boat_id: APP_CONFIG.boatId,
      name: 'SEN-07',
      harbour: harbourName,
      latitude: track[1][1],
      longitude: track[1][0],
      speed_mps: null,
      heading_deg: null,
      mode: 'STANDBY',
      throttle_mode: controls.throttle_mode,
      anchor_dropped: controls.anchor_dropped,
      nav_lights_on: controls.nav_lights_on,
      sos_active: controls.sos_active,
      connection_status: 'OFFLINE',
      last_update: new Date(nowMs - 240_000).toISOString(),
      is_simulated: true,
      movement_label: 'Connection lost',
    }
  }

  if (scenario === 'gps_loss') {
    return {
      boat_id: APP_CONFIG.boatId,
      name: 'SEN-07',
      harbour: harbourName,
      latitude: null,
      longitude: null,
      speed_mps: null,
      heading_deg: null,
      mode: controls.mode,
      throttle_mode: controls.throttle_mode,
      anchor_dropped: controls.anchor_dropped,
      nav_lights_on: controls.nav_lights_on,
      sos_active: controls.sos_active,
      connection_status: 'ONLINE',
      last_update: freshIso,
      is_simulated: true,
      movement_label: 'No GPS signal',
    }
  }

  if (scenario === 'stale_data') {
    return {
      boat_id: APP_CONFIG.boatId,
      name: 'SEN-07',
      harbour: harbourName,
      latitude: track[Math.min(2, track.length - 1)][1],
      longitude: track[Math.min(2, track.length - 1)][0],
      speed_mps: 2.1,
      heading_deg: 290,
      mode: controls.mode,
      throttle_mode: controls.throttle_mode,
      anchor_dropped: controls.anchor_dropped,
      nav_lights_on: controls.nav_lights_on,
      sos_active: controls.sos_active,
      connection_status: 'ONLINE',
      last_update: staleIso,
      is_simulated: true,
      movement_label: 'Outdated reading',
    }
  }

  let speedMps =
    scenario === 'shallow_water'
      ? 1.1 + (tick % 3) * 0.1
      : scenario === 'high_motion'
        ? 1.6 + (tick % 3) * 0.2
        : 2.8 + Math.sin(tick * 0.8) * 0.35

  if (controls.estop) {
    speedMps = 0
  } else if (controls.anchor_dropped || controls.mode === 'ANCHORED') {
    speedMps = 0.08 + Math.abs(Math.sin(tick * 0.4)) * 0.05
  } else if (
    controls.mode === 'STANDBY' ||
    controls.direction === 'STOP' ||
    controls.throttle_pct === 0
  ) {
    speedMps = 0.1 + Math.abs(Math.sin(tick * 0.3)) * 0.08
  } else if (controls.throttle_mode === 'SLOW' || controls.throttle_pct <= 35) {
    speedMps = Math.max(0.4, (controls.throttle_pct / 100) * 3.8)
  } else if (controls.direction === 'REVERSE') {
    speedMps = Math.max(0.4, (controls.throttle_pct / 100) * 2.2)
  } else {
    speedMps = Math.max(0.5, (controls.throttle_pct / 100) * 4.2)
  }

  let movementLabel =
    scenario === 'shallow_water'
      ? 'Slowing near shallow demo area'
      : scenario === 'high_motion'
        ? 'Strong wave movement'
        : 'Moving steadily'

  if (controls.estop) {
    movementLabel = 'EMERGENCY STOP active'
  } else if (controls.sos_active) {
    movementLabel = 'SOS beacon active'
  } else if (controls.anchor_dropped || controls.mode === 'ANCHORED') {
    movementLabel = 'Anchored (holding position)'
  } else if (controls.direction === 'REVERSE') {
    movementLabel = 'Reversing (Admin cmd)'
  } else if (controls.direction === 'LEFT') {
    movementLabel = 'Turning Port / Left'
  } else if (controls.direction === 'RIGHT') {
    movementLabel = 'Turning Starboard / Right'
  } else if (controls.mode === 'STANDBY' || controls.direction === 'STOP' || controls.throttle_pct === 0) {
    movementLabel = 'Stopped / holding'
  } else if (controls.mode === 'AUTO_ROUTE') {
    movementLabel = 'Following route (Demo)'
  } else if (controls.throttle_mode === 'SLOW') {
    movementLabel = 'Slow harbour speed'
  }

  const headingAdjusted = Math.round(((heading + controls.steering_deg) % 360 + 360) % 360)

  return {
    boat_id: APP_CONFIG.boatId,
    name: 'SEN-07',
    harbour: harbourName,
    latitude: Number((baseLat + jitterLat).toFixed(5)),
    longitude: Number((baseLng + jitterLng).toFixed(5)),
    speed_mps: Number(speedMps.toFixed(2)),
    heading_deg: headingAdjusted,
    mode: controls.anchor_dropped ? 'ANCHORED' : controls.mode,
    throttle_mode: controls.throttle_mode,
    anchor_dropped: controls.anchor_dropped,
    nav_lights_on: controls.nav_lights_on,
    sos_active: controls.sos_active,
    connection_status: 'ONLINE',
    last_update: freshIso,
    is_simulated: true,
    movement_label: movementLabel,
  }
}
