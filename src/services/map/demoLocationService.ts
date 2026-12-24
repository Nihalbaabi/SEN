import type { FeatureCollection, Point, Polygon } from 'geojson'
import type { MapZoneProperties, NavigationRoute, DestinationOption } from '@/types/navigation'
import type { TestLocation } from '@/types/map'
import { polylineLengthKm } from '@/utils/geo'

const DISCLAIMER =
  'DEMO DATA — Simulated overlay for testing only. Not validated bathymetry or official boundaries.'

/** Offsets a TestLocation by east/north km deltas cleanly for any location worldwide */
function pt(loc: TestLocation, eastKm: number, northKm: number): [number, number] {
  const lat = loc.latitude + northKm / 110.574
  const lng =
    loc.longitude + eastKm / (111.32 * Math.max(0.15, Math.cos((loc.latitude * Math.PI) / 180)))
  return [Number(lng.toFixed(5)), Number(lat.toFixed(5))]
}

// Rotate local (along, across) km vector by water bearing (0=N, 90=E, 180=S, 270=W)
function orientedPt(
  loc: TestLocation,
  alongKm: number,
  acrossKm: number
): [number, number] {
  const rad = ((loc.water_bearing_deg ?? 265) * Math.PI) / 180
  const eastKm = Math.sin(rad) * alongKm + Math.cos(rad) * acrossKm
  const northKm = Math.cos(rad) * alongKm - Math.sin(rad) * acrossKm
  return pt(loc, eastKm, northKm)
}

function makeBox(
  loc: TestLocation,
  alongMin: number,
  alongMax: number,
  acrossMin: number,
  acrossMax: number
): [number, number][][] {
  return [
    [
      orientedPt(loc, alongMin, acrossMin),
      orientedPt(loc, alongMax, acrossMin),
      orientedPt(loc, alongMax, acrossMax),
      orientedPt(loc, alongMin, acrossMax),
      orientedPt(loc, alongMin, acrossMin),
    ],
  ]
}

export interface GeneratedDemoOverlaySet {
  trackPoints: [number, number][]
  dangerZones: FeatureCollection<Polygon, MapZoneProperties>
  cautionZones: FeatureCollection<Polygon, MapZoneProperties>
  restrictedZones: FeatureCollection<Polygon, MapZoneProperties>
  unknownZones: FeatureCollection<Polygon, MapZoneProperties>
  harbourPoints: FeatureCollection<Point, MapZoneProperties>
  destinations: DestinationOption[]
  buildRoutes: (destinationId?: string) => NavigationRoute[]
}

/**
 * Generates clearly labelled DEMO overlays anchored around ANY selected TestLocation.
 * IMPORTANT: Never assumes real water navigability or official bathymetry.
 */
export function generateDemoOverlaysForLocation(
  loc: TestLocation
): GeneratedDemoOverlaySet {
  const scale = loc.location_type === 'river' ? 0.55 : loc.location_type === 'lake' ? 1.15 : 1.0

  const trackPoints: [number, number][] = [
    orientedPt(loc, 0.08 * scale, 0.0),
    orientedPt(loc, 0.25 * scale, 0.04 * scale),
    orientedPt(loc, 0.42 * scale, 0.08 * scale),
    orientedPt(loc, 0.6 * scale, 0.1 * scale),
    orientedPt(loc, 0.78 * scale, 0.08 * scale),
    orientedPt(loc, 0.96 * scale, 0.04 * scale),
  ]

  const dangerZones: FeatureCollection<Polygon, MapZoneProperties> = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          id: `danger-${loc.location_id}`,
          name: `${loc.name} — Simulated Hazard`,
          category: 'DANGER',
          short_label: 'DEMO DANGER',
          description: `Simulated danger polygon near ${loc.name} (${loc.location_type}). Not real hydrographic data.`,
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: {
          type: 'Polygon',
          coordinates: makeBox(loc, -0.08 * scale, 0.36 * scale, 0.28 * scale, 0.62 * scale),
        },
      },
    ],
  }

  const cautionZones: FeatureCollection<Polygon, MapZoneProperties> = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          id: `caution-south-${loc.location_id}`,
          name: 'Simulated Caution Area A',
          category: 'CAUTION',
          short_label: 'BE CAREFUL',
          description: `Simulated swell/shallow caution area near ${loc.name}.`,
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: {
          type: 'Polygon',
          coordinates: makeBox(loc, 0.18 * scale, 0.92 * scale, -0.58 * scale, -0.26 * scale),
        },
      },
      {
        type: 'Feature',
        properties: {
          id: `caution-outer-${loc.location_id}`,
          name: 'Simulated Caution Area B',
          category: 'CAUTION',
          short_label: 'BE CAREFUL',
          description: 'Simulated approach caution area for testing.',
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: {
          type: 'Polygon',
          coordinates: makeBox(loc, 0.48 * scale, 1.02 * scale, 0.36 * scale, 0.72 * scale),
        },
      },
    ],
  }

  const restrictedZones: FeatureCollection<Polygon, MapZoneProperties> = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          id: `restricted-${loc.location_id}`,
          name: 'Simulated Restricted Zone',
          category: 'RESTRICTED',
          short_label: 'RESTRICTED',
          description: 'Placeholder restricted boundary showing patterned overlay styling.',
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: {
          type: 'Polygon',
          coordinates: makeBox(loc, 1.32 * scale, 1.78 * scale, 0.32 * scale, 0.68 * scale),
        },
      },
    ],
  }

  const unknownZones: FeatureCollection<Polygon, MapZoneProperties> = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          id: `unknown-${loc.location_id}`,
          name: 'Unverified Area (No Data)',
          category: 'UNKNOWN',
          short_label: 'DATA UNAVAILABLE',
          description: 'No depth or safety measurements are available for this area.',
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: {
          type: 'Polygon',
          coordinates: makeBox(loc, -0.02 * scale, 0.68 * scale, -1.08 * scale, -0.68 * scale),
        },
      },
    ],
  }

  const destOuter = orientedPt(loc, 1.9 * scale, 0.05 * scale)
  const destGate = orientedPt(loc, -0.18 * scale, -0.02 * scale)
  const destNorth = orientedPt(loc, 1.45 * scale, 1.02 * scale)
  const destSouth = orientedPt(loc, 1.15 * scale, -0.95 * scale)

  const harbourPoints: FeatureCollection<Point, MapZoneProperties> = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          id: `pt-entry-${loc.location_id}`,
          name: `${loc.name} (${loc.location_type})`,
          category: 'HARBOUR',
          short_label:
            loc.location_type === 'harbour'
              ? 'Harbour Entry'
              : loc.location_type === 'river'
                ? 'River Point'
                : loc.location_type === 'lake'
                  ? 'Lake Point'
                  : 'Test Entry',
          description: `Selected demo test area: ${loc.name}.`,
          is_simulated: false,
          disclaimer: 'Approximate reference centre only.',
        },
        geometry: { type: 'Point', coordinates: [loc.longitude, loc.latitude] },
      },
      {
        type: 'Feature',
        properties: {
          id: `pt-dest-main-${loc.location_id}`,
          name: loc.location_type === 'harbour' ? 'Fishing Zone (Demo)' : 'Waypoint A (Demo)',
          category: 'HARBOUR',
          short_label: loc.location_type === 'harbour' ? 'Fishing Zone' : 'Waypoint A',
          description: 'Simulated destination point for route display testing.',
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: { type: 'Point', coordinates: destOuter },
      },
      {
        type: 'Feature',
        properties: {
          id: `pt-dest-north-${loc.location_id}`,
          name: 'Reference Buoy (Demo)',
          category: 'HARBOUR',
          short_label: 'Demo Buoy',
          description: 'Simulated secondary marker for testing.',
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: { type: 'Point', coordinates: destNorth },
      },
      {
        type: 'Feature',
        properties: {
          id: `pt-dest-south-${loc.location_id}`,
          name: 'Demo Waypoint B',
          category: 'HARBOUR',
          short_label: 'Waypoint B',
          description: 'Simulated alternate destination.',
          is_simulated: true,
          disclaimer: DISCLAIMER,
        },
        geometry: { type: 'Point', coordinates: destSouth },
      },
    ],
  }

  const destinations: DestinationOption[] = [
    {
      id: 'dest-west-fishing',
      name:
        loc.location_type === 'harbour'
          ? `Outer Fishing Zone — ${loc.name} (Demo)`
          : `Demo Waypoint A — ${loc.name}`,
      description: 'Simulated outward route avoiding the marked demo danger zone.',
      coordinates: { lng: destOuter[0], lat: destOuter[1] },
      distanceHintKm: Number((1.9 * scale).toFixed(1)),
    },
    {
      id: 'dest-harbour-gate',
      name: `${loc.name} Entry (Demo)`,
      description: 'Simulated return path toward the selected entry reference.',
      coordinates: { lng: destGate[0], lat: destGate[1] },
      distanceHintKm: Number((0.9 * scale).toFixed(1)),
    },
    {
      id: 'dest-north-buoy',
      name: `Reference Buoy — ${loc.name} (Demo)`,
      description: 'Simulated waypoint beyond the caution area.',
      coordinates: { lng: destNorth[0], lat: destNorth[1] },
      distanceHintKm: Number((1.8 * scale).toFixed(1)),
    },
    {
      id: 'dest-south-channel',
      name: `Demo Waypoint B — ${loc.name}`,
      description: 'Simulated alternate point near unverified grey zone.',
      coordinates: { lng: destSouth[0], lat: destSouth[1] },
      distanceHintKm: Number((1.5 * scale).toFixed(1)),
    },
  ]

  const buildRoutes = (destinationId = 'dest-west-fishing'): NavigationRoute[] => {
    const pairMap: Record<
      string,
      { name: string; rec: [number, number][]; alt: [number, number][]; altRisk: 'CAUTION' | 'UNKNOWN' }
    > = {
      'dest-harbour-gate': {
        name: `${loc.name} Entry (Demo)`,
        rec: [
          trackPoints[5],
          orientedPt(loc, 0.65 * scale, 0.02 * scale),
          orientedPt(loc, 0.3 * scale, -0.05 * scale),
          destGate,
        ],
        alt: [
          trackPoints[5],
          orientedPt(loc, 0.72 * scale, -0.28 * scale),
          orientedPt(loc, 0.25 * scale, -0.35 * scale),
          destGate,
        ],
        altRisk: 'CAUTION',
      },
      'dest-north-buoy': {
        name: `Reference Buoy — ${loc.name} (Demo)`,
        rec: [
          trackPoints[1],
          orientedPt(loc, 0.68 * scale, 0.14 * scale),
          orientedPt(loc, 1.08 * scale, 0.52 * scale),
          destNorth,
        ],
        alt: [
          trackPoints[1],
          orientedPt(loc, 0.44 * scale, 0.5 * scale),
          orientedPt(loc, 0.9 * scale, 0.85 * scale),
          destNorth,
        ],
        altRisk: 'CAUTION',
      },
      'dest-south-channel': {
        name: `Demo Waypoint B — ${loc.name}`,
        rec: [
          trackPoints[1],
          orientedPt(loc, 0.62 * scale, -0.14 * scale),
          orientedPt(loc, 0.95 * scale, -0.45 * scale),
          destSouth,
        ],
        alt: [
          trackPoints[1],
          orientedPt(loc, 0.32 * scale, -0.48 * scale),
          orientedPt(loc, 0.7 * scale, -0.82 * scale),
          destSouth,
        ],
        altRisk: 'UNKNOWN',
      },
      'dest-west-fishing': {
        name: destinations[0].name,
        rec: [
          trackPoints[0],
          orientedPt(loc, 0.52 * scale, 0.06 * scale),
          orientedPt(loc, 1.05 * scale, 0.04 * scale),
          orientedPt(loc, 1.48 * scale, 0.02 * scale),
          destOuter,
        ],
        alt: [
          trackPoints[0],
          orientedPt(loc, 0.48 * scale, -0.26 * scale),
          orientedPt(loc, 1.02 * scale, -0.34 * scale),
          orientedPt(loc, 1.52 * scale, -0.18 * scale),
          destOuter,
        ],
        altRisk: 'CAUTION',
      },
    }

    const picked = pairMap[destinationId] ?? pairMap['dest-west-fishing']
    const recDist = polylineLengthKm(picked.rec)
    const altDist = polylineLengthKm(picked.alt)

    return [
      {
        id: `route-rec-${loc.location_id}-${destinationId}`,
        boat_id: 'SEN-07',
        name: `Recommended Demo Path → ${picked.name}`,
        destination_id: destinationId,
        destination_name: picked.name,
        is_recommended: true,
        distance_km: recDist,
        estimated_time_min: Math.max(3, Math.round((recDist / 10) * 60)),
        risk_level: 'SAFE',
        warnings: [
          'Simulated demo route only — does not verify real channel depth or obstructions.',
        ],
        geometry: { type: 'LineString', coordinates: picked.rec },
        source: 'MOCK_SIMULATION',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      {
        id: `route-alt-${loc.location_id}-${destinationId}`,
        boat_id: 'SEN-07',
        name: `Alternative Demo Path → ${picked.name}`,
        destination_id: destinationId,
        destination_name: picked.name,
        is_recommended: false,
        distance_km: altDist,
        estimated_time_min: Math.max(4, Math.round((altDist / 9) * 60)),
        risk_level: picked.altRisk,
        warnings: [
          picked.altRisk === 'UNKNOWN'
            ? 'Passes near an unverified grey area where no data is available.'
            : 'Passes closer to a simulated caution zone.',
        ],
        geometry: { type: 'LineString', coordinates: picked.alt },
        source: 'MOCK_SIMULATION',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
    ]
  }

  return {
    trackPoints,
    dangerZones,
    cautionZones,
    restrictedZones,
    unknownZones,
    harbourPoints,
    destinations,
    buildRoutes,
  }
}
