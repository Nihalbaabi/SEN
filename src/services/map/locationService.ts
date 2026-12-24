import type { LocationType, TestLocation } from '@/types/map'

/**
 * Built-in test locations demonstrating universal support across harbours,
 * coastal zones, rivers, estuaries, and inland lakes.
 * Coordinates are approximate reference centres for demo testing ONLY.
 */
export const PRESET_TEST_LOCATIONS: TestLocation[] = [
  {
    location_id: 'muthalappozhi_harbour',
    name: 'Muthalappozhi Harbour',
    region: 'Perumathura, Kerala, India',
    latitude: 8.6345,
    longitude: 76.7825,
    zoom: 18,
    location_type: 'harbour',
    simulation_enabled: true,
    is_default: true,
    water_bearing_deg: 270, // West toward Arabian Sea
  },
  {
    location_id: 'anchuthengu_coast',
    name: 'Anchuthengu',
    region: 'Thiruvananthapuram Coast, Kerala',
    latitude: 8.6685,
    longitude: 76.7595,
    zoom: 18,
    location_type: 'coastal',
    simulation_enabled: true,
    water_bearing_deg: 255,
  },
  {
    location_id: 'varkala_coast',
    name: 'Varkala Coast',
    region: 'Varkala, Kerala, India',
    latitude: 8.7375,
    longitude: 76.6955,
    zoom: 18,
    location_type: 'coastal',
    simulation_enabled: true,
    water_bearing_deg: 250,
  },
  {
    location_id: 'periyar_river',
    name: 'Periyar River',
    region: 'Aluva / Kochi Basin, Kerala',
    latitude: 10.1145,
    longitude: 76.3495,
    zoom: 18,
    location_type: 'river',
    simulation_enabled: true,
    water_bearing_deg: 235,
  },
  {
    location_id: 'kochi_harbour',
    name: 'Kochi Harbour Mouth',
    region: 'Fort Kochi, Kerala, India',
    latitude: 9.9675,
    longitude: 76.2285,
    zoom: 18,
    location_type: 'harbour',
    simulation_enabled: true,
    water_bearing_deg: 270,
  },
  {
    location_id: 'ashtamudi_estuary',
    name: 'Ashtamudi Estuary (Neendakara)',
    region: 'Kollam, Kerala, India',
    latitude: 8.9385,
    longitude: 76.5335,
    zoom: 18,
    location_type: 'estuary',
    simulation_enabled: true,
    water_bearing_deg: 255,
  },
  {
    location_id: 'vembanad_lake',
    name: 'Vembanad Lake',
    region: 'Alappuzha / Kottayam, Kerala',
    latitude: 9.5915,
    longitude: 76.3975,
    zoom: 18,
    location_type: 'lake',
    simulation_enabled: true,
    water_bearing_deg: 180,
  },
]

export const DEFAULT_TEST_LOCATION = PRESET_TEST_LOCATIONS[0]

export function defaultZoomForType(_type: LocationType): number {
  return 18
}

export function inferLocationType(text: string): LocationType {
  const q = text.toLowerCase()
  if (q.includes('harbour') || q.includes('harbor') || q.includes('port') || q.includes('jetty') || q.includes('marina')) {
    return 'harbour'
  }
  if (q.includes('river') || q.includes('canal') || q.includes('stream') || q.includes('puzha')) {
    return 'river'
  }
  if (q.includes('estuary') || q.includes('mouth') || q.includes('lagoon') || q.includes('backwater') || q.includes('kayal') || q.includes('pozh')) {
    return 'estuary'
  }
  if (q.includes('lake') || q.includes('reservoir') || q.includes('dam') || q.includes('pond')) {
    return 'lake'
  }
  return 'coastal'
}

export function buildTestLocationFromCoords(params: {
  id?: string
  name: string
  region?: string
  latitude: number
  longitude: number
  location_type?: LocationType
  zoom?: number
}): TestLocation {
  const locType = params.location_type ?? inferLocationType(params.name)
  return {
    location_id:
      params.id ?? `demo_${params.latitude.toFixed(3)}_${params.longitude.toFixed(3)}`,
    name: params.name,
    region: params.region,
    latitude: Number(params.latitude.toFixed(5)),
    longitude: Number(params.longitude.toFixed(5)),
    zoom: params.zoom ?? defaultZoomForType(locType),
    location_type: locType,
    simulation_enabled: true,
    water_bearing_deg: 260,
  }
}
