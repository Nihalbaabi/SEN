import type { DemoScenarioId, SensorMap } from '@/types/navigation'

export function generateMockSensors(
  scenario: DemoScenarioId,
  tick: number,
  nowMs: number = Date.now()
): SensorMap {
  const nowIso = new Date(nowMs).toISOString()
  const staleIso = new Date(nowMs - 95_000).toISOString()
  const offlineIso = new Date(nowMs - 240_000).toISOString()

  const baseDepth = 6.2 + Math.sin(tick * 0.6) * 0.55
  const baseMotion = 2.1 + Math.abs(Math.sin(tick * 0.9)) * 0.9

  switch (scenario) {
    case 'shallow_water':
      return {
        'GPS-01': {
          sensor_id: 'GPS-01',
          label: 'GPS Location',
          value: 9,
          unit: 'satellites',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Simulated strong GPS lock',
          is_simulated: true,
        },
        'DEP-01': {
          sensor_id: 'DEP-01',
          label: 'Water Depth',
          value: Number((1.4 + Math.abs(Math.sin(tick * 0.8)) * 0.35).toFixed(1)),
          unit: 'm',
          timestamp: nowIso,
          status: 'WARNING',
          valid: true,
          note: 'Simulated shallow water reading',
          is_simulated: true,
        },
        'IMU-01': {
          sensor_id: 'IMU-01',
          label: 'Boat Motion',
          value: Number((3.0 + Math.sin(tick * 0.5) * 0.4).toFixed(1)),
          unit: 'index',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Moderate simulated movement',
          is_simulated: true,
        },
      }

    case 'high_motion':
      return {
        'GPS-01': {
          sensor_id: 'GPS-01',
          label: 'GPS Location',
          value: 8,
          unit: 'satellites',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Simulated GPS lock active',
          is_simulated: true,
        },
        'DEP-01': {
          sensor_id: 'DEP-01',
          label: 'Water Depth',
          value: Number((5.4 + Math.sin(tick * 0.5) * 0.4).toFixed(1)),
          unit: 'm',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Simulated water depth above caution limit',
          is_simulated: true,
        },
        'IMU-01': {
          sensor_id: 'IMU-01',
          label: 'Boat Motion',
          value: Number((5.6 + Math.abs(Math.sin(tick * 0.7)) * 1.0).toFixed(1)),
          unit: 'index',
          timestamp: nowIso,
          status: 'WARNING',
          valid: true,
          note: 'Strong rolling simulated',
          is_simulated: true,
        },
      }

    case 'gps_loss':
      return {
        'GPS-01': {
          sensor_id: 'GPS-01',
          label: 'GPS Location',
          value: null,
          unit: 'satellites',
          timestamp: nowIso,
          status: 'ERROR',
          valid: false,
          note: 'No satellite fix (simulated)',
          is_simulated: true,
        },
        'DEP-01': {
          sensor_id: 'DEP-01',
          label: 'Water Depth',
          value: Number(baseDepth.toFixed(1)),
          unit: 'm',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Depth sensor still reporting (demo)',
          is_simulated: true,
        },
        'IMU-01': {
          sensor_id: 'IMU-01',
          label: 'Boat Motion',
          value: Number(baseMotion.toFixed(1)),
          unit: 'index',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Motion sensor still reporting (demo)',
          is_simulated: true,
        },
      }

    case 'depth_failure':
      return {
        'GPS-01': {
          sensor_id: 'GPS-01',
          label: 'GPS Location',
          value: 9,
          unit: 'satellites',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Simulated strong GPS lock',
          is_simulated: true,
        },
        'DEP-01': {
          sensor_id: 'DEP-01',
          label: 'Water Depth',
          value: null,
          unit: 'm',
          timestamp: nowIso,
          status: 'ERROR',
          valid: false,
          note: 'Depth sensor not responding (simulated)',
          is_simulated: true,
        },
        'IMU-01': {
          sensor_id: 'IMU-01',
          label: 'Boat Motion',
          value: Number(baseMotion.toFixed(1)),
          unit: 'index',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Motion sensor still reporting (demo)',
          is_simulated: true,
        },
      }

    case 'connection_lost':
      return {
        'GPS-01': {
          sensor_id: 'GPS-01',
          label: 'GPS Location',
          value: null,
          unit: 'satellites',
          timestamp: offlineIso,
          status: 'OFFLINE',
          valid: false,
          note: 'Boat offline (simulated)',
          is_simulated: true,
        },
        'DEP-01': {
          sensor_id: 'DEP-01',
          label: 'Water Depth',
          value: null,
          unit: 'm',
          timestamp: offlineIso,
          status: 'OFFLINE',
          valid: false,
          note: 'Boat offline (simulated)',
          is_simulated: true,
        },
        'IMU-01': {
          sensor_id: 'IMU-01',
          label: 'Boat Motion',
          value: null,
          unit: 'index',
          timestamp: offlineIso,
          status: 'OFFLINE',
          valid: false,
          note: 'Boat offline (simulated)',
          is_simulated: true,
        },
      }

    case 'stale_data':
      return {
        'GPS-01': {
          sensor_id: 'GPS-01',
          label: 'GPS Location',
          value: 7,
          unit: 'satellites',
          timestamp: staleIso,
          status: 'STALE',
          valid: true,
          note: 'Last GPS update is outdated (simulated)',
          is_simulated: true,
        },
        'DEP-01': {
          sensor_id: 'DEP-01',
          label: 'Water Depth',
          value: 5.8,
          unit: 'm',
          timestamp: staleIso,
          status: 'STALE',
          valid: true,
          note: 'Last depth update is outdated (simulated)',
          is_simulated: true,
        },
        'IMU-01': {
          sensor_id: 'IMU-01',
          label: 'Boat Motion',
          value: 2.3,
          unit: 'index',
          timestamp: staleIso,
          status: 'STALE',
          valid: true,
          note: 'Last motion update is outdated (simulated)',
          is_simulated: true,
        },
      }

    case 'normal':
    default:
      return {
        'GPS-01': {
          sensor_id: 'GPS-01',
          label: 'GPS Location',
          value: 10,
          unit: 'satellites',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Simulated strong GPS lock',
          is_simulated: true,
        },
        'DEP-01': {
          sensor_id: 'DEP-01',
          label: 'Water Depth',
          value: Number(baseDepth.toFixed(1)),
          unit: 'm',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Simulated steady depth reading',
          is_simulated: true,
        },
        'IMU-01': {
          sensor_id: 'IMU-01',
          label: 'Boat Motion',
          value: Number(baseMotion.toFixed(1)),
          unit: 'index',
          timestamp: nowIso,
          status: 'OK',
          valid: true,
          note: 'Simulated calm boat movement',
          is_simulated: true,
        },
      }
  }
}
