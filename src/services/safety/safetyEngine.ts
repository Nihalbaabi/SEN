import { DEFAULT_DEMO_THRESHOLDS, type SafetyThresholds } from '@/config/thresholds'
import type {
  BoatStatus,
  RiskAssessment,
  RiskComponent,
  SafetyLevel,
  SensorMap,
  SensorReading,
} from '@/types/navigation'

function ageSeconds(isoTimestamp: string, nowMs: number): number {
  const parsed = Date.parse(isoTimestamp)
  if (Number.isNaN(parsed)) return Number.POSITIVE_INFINITY
  return Math.max(0, (nowMs - parsed) / 1000)
}

function isSensorUsable(sensor: SensorReading | undefined, staleLimitSec: number, nowMs: number): {
  usable: boolean
  reason: string
} {
  if (!sensor) {
    return { usable: false, reason: 'Sensor reading is missing.' }
  }
  if (sensor.status === 'OFFLINE') {
    return { usable: false, reason: `${sensor.label} is offline.` }
  }
  if (sensor.status === 'ERROR') {
    return { usable: false, reason: `${sensor.label} reported an error.` }
  }
  if (!sensor.valid || sensor.value === null || Number.isNaN(sensor.value)) {
    return { usable: false, reason: `${sensor.label} reading is invalid or missing.` }
  }
  const age = ageSeconds(sensor.timestamp, nowMs)
  if (sensor.status === 'STALE' || age > staleLimitSec) {
    return {
      usable: false,
      reason: `${sensor.label} data is outdated (${Math.round(age)}s old).`,
    }
  }
  return { usable: true, reason: 'Fresh valid reading.' }
}

/**
 * Evaluates boat safety status without averaging hazards away.
 * Rules:
 *  1. Confirmed critical hazard -> DANGER (always surfaces immediately).
 *  2. Offline boat -> UNKNOWN (never treated as safe).
 *  3. Missing / invalid / stale critical sensor -> UNKNOWN (unless a confirmed DANGER exists).
 *  4. Warning condition -> CAUTION.
 *  5. Only fresh, valid, online readings within thresholds -> SAFE.
 */
export function evaluateSafetyStatus(
  boat: BoatStatus,
  sensors: SensorMap,
  thresholds: SafetyThresholds = DEFAULT_DEMO_THRESHOLDS,
  nowMs: number = Date.now()
): RiskAssessment {
  const warnings: string[] = []
  const boatOffline = boat.connection_status !== 'ONLINE'

  // 1. Evaluate Water Depth (DEP-01)
  const depthSensor = sensors['DEP-01']
  const depthCheck = isSensorUsable(depthSensor, thresholds.dataFreshnessSec.staleAfterSec, nowMs)
  let depthRisk: RiskComponent

  if (boatOffline) {
    depthRisk = {
      level: 'UNKNOWN',
      label: 'Depth unavailable',
      reason: 'Cannot read water depth while boat connection is offline.',
      valueLabel: 'No live reading',
      isStaleOrInvalid: true,
    }
  } else if (!depthCheck.usable || depthSensor.value === null) {
    depthRisk = {
      level: 'UNKNOWN',
      label: 'Depth data unavailable',
      reason: depthCheck.reason,
      valueLabel: 'No valid reading',
      isStaleOrInvalid: true,
    }
    warnings.push(depthCheck.reason)
  } else if (depthSensor.value < thresholds.depthMeters.dangerBelow) {
    depthRisk = {
      level: 'DANGER',
      label: 'Shallow water danger',
      reason: `Simulated depth (${depthSensor.value.toFixed(1)} m) is below the ${thresholds.depthMeters.dangerBelow.toFixed(1)} m demo danger limit.`,
      valueLabel: `${depthSensor.value.toFixed(1)} m`,
      isStaleOrInvalid: false,
    }
    warnings.push('Very shallow water detected. Slow down and check surroundings.')
  } else if (depthSensor.value < thresholds.depthMeters.cautionBelow) {
    depthRisk = {
      level: 'CAUTION',
      label: 'Getting shallow',
      reason: `Simulated depth (${depthSensor.value.toFixed(1)} m) is below the ${thresholds.depthMeters.cautionBelow.toFixed(1)} m demo caution limit.`,
      valueLabel: `${depthSensor.value.toFixed(1)} m`,
      isStaleOrInvalid: false,
    }
    warnings.push('Water depth is getting lower. Move carefully.')
  } else {
    depthRisk = {
      level: 'SAFE',
      label: 'Depth within demo range',
      reason: `Simulated depth (${depthSensor.value.toFixed(1)} m) is above the ${thresholds.depthMeters.cautionBelow.toFixed(1)} m demo caution limit.`,
      valueLabel: `${depthSensor.value.toFixed(1)} m`,
      isStaleOrInvalid: false,
    }
  }

  // 2. Evaluate Boat Motion (IMU-01)
  const imuSensor = sensors['IMU-01']
  const imuCheck = isSensorUsable(imuSensor, thresholds.dataFreshnessSec.staleAfterSec, nowMs)
  let motionRisk: RiskComponent

  if (boatOffline) {
    motionRisk = {
      level: 'UNKNOWN',
      label: 'Motion unavailable',
      reason: 'Cannot check boat rolling while boat is offline.',
      valueLabel: 'No live reading',
      isStaleOrInvalid: true,
    }
  } else if (!imuCheck.usable || imuSensor.value === null) {
    motionRisk = {
      level: 'UNKNOWN',
      label: 'Motion data unavailable',
      reason: imuCheck.reason,
      valueLabel: 'No valid reading',
      isStaleOrInvalid: true,
    }
    warnings.push(imuCheck.reason)
  } else if (imuSensor.value > thresholds.motionIndex.dangerAbove) {
    motionRisk = {
      level: 'DANGER',
      label: 'Severe boat movement',
      reason: `Simulated motion (${imuSensor.value.toFixed(1)}/10) exceeds the ${thresholds.motionIndex.dangerAbove.toFixed(1)} demo danger limit.`,
      valueLabel: `${imuSensor.value.toFixed(1)} / 10`,
      isStaleOrInvalid: false,
    }
    warnings.push('Extreme wave/boat movement detected. Secure gear and consider turning back.')
  } else if (imuSensor.value > thresholds.motionIndex.cautionAbove) {
    motionRisk = {
      level: 'CAUTION',
      label: 'Strong boat movement',
      reason: `Simulated motion (${imuSensor.value.toFixed(1)}/10) exceeds the ${thresholds.motionIndex.cautionAbove.toFixed(1)} demo caution limit.`,
      valueLabel: `${imuSensor.value.toFixed(1)} / 10`,
      isStaleOrInvalid: false,
    }
    warnings.push('Strong boat movement detected. Reduce speed and keep balance.')
  } else {
    motionRisk = {
      level: 'SAFE',
      label: 'Steady boat',
      reason: `Simulated motion (${imuSensor.value.toFixed(1)}/10) is steady in demo range.`,
      valueLabel: `${imuSensor.value.toFixed(1)} / 10`,
      isStaleOrInvalid: false,
    }
  }

  // 3. Evaluate GPS / Overall Data Quality
  const gpsSensor = sensors['GPS-01']
  const gpsCheck = isSensorUsable(gpsSensor, thresholds.dataFreshnessSec.gpsStaleAfterSec, nowMs)
  const hasValidCoords = boat.latitude !== null && boat.longitude !== null
  let dataQuality: RiskComponent

  if (boatOffline) {
    dataQuality = {
      level: 'UNKNOWN',
      label: 'Boat offline',
      reason: 'Connection to boat SEN-07 is lost. Do not treat old information as safe.',
      valueLabel: 'Offline',
      isStaleOrInvalid: true,
    }
    warnings.unshift('Boat connection lost. Last known position may be outdated.')
  } else if (!gpsCheck.usable || !hasValidCoords) {
    dataQuality = {
      level: 'UNKNOWN',
      label: 'GPS signal unavailable',
      reason: !hasValidCoords
        ? 'No valid boat GPS coordinates available.'
        : gpsCheck.reason,
      valueLabel: 'No GPS fix',
      isStaleOrInvalid: true,
    }
    warnings.push('GPS signal unavailable. Map position cannot be trusted.')
  } else if (depthRisk.isStaleOrInvalid || motionRisk.isStaleOrInvalid) {
    dataQuality = {
      level: 'UNKNOWN',
      label: 'Incomplete sensor data',
      reason: 'One or more safety sensors are missing, invalid, or outdated.',
      valueLabel: 'Partial data',
      isStaleOrInvalid: true,
    }
  } else {
    dataQuality = {
      level: 'SAFE',
      label: 'All sensors reporting',
      reason: 'GPS, water depth, and motion sensors are online and fresh.',
      valueLabel: 'Good',
      isStaleOrInvalid: false,
    }
  }

  // 4. Overall status — NEVER average away hazards or hide missing data
  const levels = [depthRisk.level, motionRisk.level, dataQuality.level]
  let overall_status: SafetyLevel
  let headline: string
  let summary: string

  if (levels.includes('DANGER')) {
    overall_status = 'DANGER'
    headline = 'Dangerous conditions'
    summary =
      warnings[0] || 'A critical demo safety limit was crossed. Stay cautious and check alerts.'
  } else if (boatOffline || levels.includes('UNKNOWN')) {
    overall_status = 'UNKNOWN'
    headline = 'Data unavailable'
    summary = boatOffline
      ? 'Boat SEN-07 is offline. Current sea conditions cannot be confirmed.'
      : 'Important sensor data is missing or outdated. Do not assume conditions are safe.'
  } else if (levels.includes('CAUTION')) {
    overall_status = 'CAUTION'
    headline = 'Caution'
    summary =
      warnings[0] || 'One or more demo readings need extra care. Slow down and watch closely.'
  } else {
    overall_status = 'SAFE'
    headline = 'Conditions appear safe'
    summary =
      'All simulated boat sensors are reporting normal demo values. Always watch the water directly.'
  }

  return {
    boat_id: boat.boat_id,
    overall_status,
    headline,
    summary,
    depth_risk: depthRisk,
    motion_risk: motionRisk,
    data_quality: dataQuality,
    active_warnings: Array.from(new Set(warnings)),
    evaluated_at: new Date(nowMs).toISOString(),
    using_unvalidated_demo_thresholds: true,
  }
}
