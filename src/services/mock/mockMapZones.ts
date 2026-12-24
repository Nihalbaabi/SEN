import type { FeatureCollection, Point, Polygon } from 'geojson'
import type { MapZoneProperties } from '@/types/navigation'

const DISCLAIMER =
  'DEMO DATA — Simulated overlay for demonstration only. Not an official marine chart.'

export const DEMO_DANGER_ZONES: FeatureCollection<Polygon, MapZoneProperties> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'danger-north-shoal',
        name: 'Simulated North Shoal Hazard',
        category: 'DANGER',
        short_label: 'DEMO DANGER',
        description:
          'Simulated high-risk shallow/breaking area for UI testing. Not real bathymetry.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [76.7812, 8.6368],
            [76.7852, 8.6366],
            [76.7858, 8.6398],
            [76.7819, 8.6401],
            [76.7812, 8.6368],
          ],
        ],
      },
    },
  ],
}

export const DEMO_CAUTION_ZONES: FeatureCollection<Polygon, MapZoneProperties> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'caution-south-swell',
        name: 'Simulated South Swell Caution',
        category: 'CAUTION',
        short_label: 'BE CAREFUL',
        description: 'Simulated area with possible choppy waves and changing depth.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [76.7740, 8.6288],
            [76.7812, 8.6284],
            [76.7824, 8.6316],
            [76.7752, 8.6318],
            [76.7740, 8.6288],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'caution-north-outer',
        name: 'Simulated Outer Approach Caution',
        category: 'CAUTION',
        short_label: 'BE CAREFUL',
        description: 'Simulated caution zone west of the north hazard polygon.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [76.7748, 8.6384],
            [76.7805, 8.6382],
            [76.7809, 8.6421],
            [76.7754, 8.6423],
            [76.7748, 8.6384],
          ],
        ],
      },
    },
  ],
}

export const DEMO_RESTRICTED_ZONES: FeatureCollection<Polygon, MapZoneProperties> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'restricted-work-zone',
        name: 'Simulated Restricted Zone',
        category: 'RESTRICTED',
        short_label: 'RESTRICTED (DEMO)',
        description: 'Placeholder restricted boundary showing hatched pattern styling.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [76.7640, 8.6400],
            [76.7686, 8.6402],
            [76.7688, 8.6433],
            [76.7641, 8.6432],
            [76.7640, 8.6400],
          ],
        ],
      },
    },
  ],
}

export const DEMO_UNKNOWN_ZONES: FeatureCollection<Polygon, MapZoneProperties> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'unknown-south-data',
        name: 'Unverified Area (No Data)',
        category: 'UNKNOWN',
        short_label: 'NO DATA',
        description: 'No depth or safety measurements are available for this area.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [76.7765, 8.6222],
            [76.7834, 8.6224],
            [76.7839, 8.6266],
            [76.7768, 8.6264],
            [76.7765, 8.6222],
          ],
        ],
      },
    },
  ],
}

export const DEMO_HARBOUR_POINTS: FeatureCollection<Point, MapZoneProperties> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'pt-harbour-entrance',
        name: 'Muthalappozhi Harbour Entrance',
        category: 'HARBOUR',
        short_label: 'Harbour Gate',
        description: 'Approximate reference location of Muthalappozhi Harbour mouth.',
        is_simulated: false,
        disclaimer: 'Reference marker only — not a surveyed channel centreline.',
      },
      geometry: {
        type: 'Point',
        coordinates: [76.7876, 8.6335],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'pt-west-fishing',
        name: 'West Fishing Ground (Demo)',
        category: 'HARBOUR',
        short_label: 'Fishing Zone (Demo)',
        description: 'Simulated destination point for route planning tests.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Point',
        coordinates: [76.7625, 8.6365],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'pt-north-buoy',
        name: 'North Reference Buoy (Demo)',
        category: 'HARBOUR',
        short_label: 'North Buoy (Demo)',
        description: 'Simulated marker point for testing alternative routes.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Point',
        coordinates: [76.7662, 8.6458],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'pt-south-point',
        name: 'South Offshore Point (Demo)',
        category: 'HARBOUR',
        short_label: 'South Point (Demo)',
        description: 'Simulated offshore destination point.',
        is_simulated: true,
        disclaimer: DISCLAIMER,
      },
      geometry: {
        type: 'Point',
        coordinates: [76.7695, 8.6228],
      },
    },
  ],
}
