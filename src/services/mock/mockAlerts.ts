import { APP_CONFIG } from '@/config/appConfig'
import type { DemoScenarioId, SafetyAlert } from '@/types/navigation'

export function generateMockAlerts(
  scenario: DemoScenarioId,
  nowMs: number = Date.now(),
  readIds: Set<string> = new Set()
): SafetyAlert[] {
  const mkTime = (minsAgo: number) => new Date(nowMs - minsAgo * 60_000).toISOString()

  const baseAlerts: SafetyAlert[] = [
    {
      id: 'alert-demo-zone',
      boat_id: APP_CONFIG.boatId,
      title: 'Navigation area marked as dangerous (DEMO)',
      explanation:
        'A demonstration danger area is marked near the simulated north breakwater shoal. Real harbour depth can change rapidly.',
      severity: 'DANGER',
      timestamp: mkTime(28),
      location_label: 'North Breakwater Approach (Demo Zone)',
      latitude: 8.6368,
      longitude: 76.7848,
      precaution: 'Keep away from marked danger zones and follow local harbour authority guidance.',
      read: readIds.has('alert-demo-zone'),
      is_simulated: true,
    },
    {
      id: 'alert-route-info',
      boat_id: APP_CONFIG.boatId,
      title: 'Demo route information active',
      explanation:
        'Routes shown in NaviQ are simulated examples for testing. Official hydrographic charts are not connected yet.',
      severity: 'INFO',
      timestamp: mkTime(65),
      location_label: 'Muthalappozhi Harbour',
      precaution: 'Always rely on your own eyes, local knowledge, and official notices at sea.',
      read: readIds.has('alert-route-info'),
      is_simulated: true,
    },
  ]

  const scenarioSpecific: Record<DemoScenarioId, SafetyAlert[]> = {
    normal: [
      {
        id: 'alert-normal-check',
        boat_id: APP_CONFIG.boatId,
        title: 'All demo sensors reporting normally',
        explanation:
          'Simulated GPS, water-depth, and motion sensors on SEN-07 are sending fresh values.',
        severity: 'INFO',
        timestamp: mkTime(2),
        location_label: 'Offshore Demo Track',
        latitude: 8.6345,
        longitude: 76.7805,
        precaution: 'Keep monitoring alerts and watch water conditions directly.',
        read: readIds.has('alert-normal-check'),
        is_simulated: true,
      },
    ],
    shallow_water: [
      {
        id: 'alert-shallow-water',
        boat_id: APP_CONFIG.boatId,
        title: 'Shallow water detected',
        explanation:
          'Simulated water depth dropped below the 2.0 m unvalidated demo limit. Boat may risk grounding if real.',
        severity: 'DANGER',
        timestamp: mkTime(1),
        location_label: 'Harbour Approach West (Demo)',
        latitude: 8.6344,
        longitude: 76.7832,
        precaution: 'Slow down immediately, check around the boat, and move toward deeper water.',
        read: readIds.has('alert-shallow-water'),
        is_simulated: true,
      },
    ],
    high_motion: [
      {
        id: 'alert-strong-motion',
        boat_id: APP_CONFIG.boatId,
        title: 'Strong boat movement detected',
        explanation:
          'Simulated wave rolling is higher than normal. Moving around on deck may be unsafe.',
        severity: 'CAUTION',
        timestamp: mkTime(1),
        location_label: 'Outer Channel (Demo)',
        latitude: 8.6352,
        longitude: 76.7785,
        precaution: 'Reduce speed, hold firmly, secure loose items, and avoid sharp turns.',
        read: readIds.has('alert-strong-motion'),
        is_simulated: true,
      },
    ],
    gps_loss: [
      {
        id: 'alert-gps-loss',
        boat_id: APP_CONFIG.boatId,
        title: 'GPS signal unavailable',
        explanation:
          'Boat SEN-07 cannot confirm its current location. The marker on the map cannot be trusted.',
        severity: 'CAUTION',
        timestamp: mkTime(1),
        location_label: 'Last known location unavailable',
        precaution: 'Use visual landmarks, stay clear of the breakwater, and check the GPS antenna.',
        read: readIds.has('alert-gps-loss'),
        is_simulated: true,
      },
    ],
    depth_failure: [
      {
        id: 'alert-depth-fail',
        boat_id: APP_CONFIG.boatId,
        title: 'Depth sensor not responding',
        explanation:
          'Water-depth sensor DEP-01 stopped sending valid readings. Water depth underneath is unknown.',
        severity: 'CAUTION',
        timestamp: mkTime(1),
        location_label: 'Offshore Demo Track',
        latitude: 8.635,
        longitude: 76.7795,
        precaution: 'Do not assume water is deep enough. Move slowly and stay in familiar areas.',
        read: readIds.has('alert-depth-fail'),
        is_simulated: true,
      },
    ],
    connection_lost: [
      {
        id: 'alert-conn-lost',
        boat_id: APP_CONFIG.boatId,
        title: 'Boat connection lost',
        explanation:
          'NaviQ has lost live contact with SEN-07. Displayed readings are old and cannot confirm safety.',
        severity: 'DANGER',
        timestamp: mkTime(4),
        location_label: 'Last known demo point',
        latitude: 8.6339,
        longitude: 76.7819,
        precaution: 'Check boat power and radio/mobile signal. Do not rely on outdated screen info.',
        read: readIds.has('alert-conn-lost'),
        is_simulated: true,
      },
    ],
    stale_data: [
      {
        id: 'alert-stale-data',
        boat_id: APP_CONFIG.boatId,
        title: 'Route information unavailable — outdated data',
        explanation:
          'Latest sensor values are more than 90 seconds old. NaviQ cannot mark conditions as safe.',
        severity: 'CAUTION',
        timestamp: mkTime(2),
        location_label: 'Muthalappozhi Demo Area',
        precaution: 'Wait for fresh live readings before relying on automated warnings or routes.',
        read: readIds.has('alert-stale-data'),
        is_simulated: true,
      },
    ],
  }

  return [...scenarioSpecific[scenario], ...baseAlerts]
}
