import { APP_CONFIG, isGoogleMapsConfigured } from '@/config/appConfig'
import type { GeocodingResult } from '@/types/map'
import { loadGoogleMapsApi } from './googleMapsLoader'
import { inferLocationType, PRESET_TEST_LOCATIONS } from './locationService'

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] }
  properties?: {
    osm_id?: number
    osm_type?: string
    name?: string
    city?: string
    county?: string
    state?: string
    country?: string
    osm_value?: string
    osm_key?: string
    extent?: [number, number, number, number]
  }
}

interface MapTilerFeature {
  id: string
  text: string
  place_name: string
  center: [number, number]
  bbox?: [number, number, number, number]
  place_type?: string[]
}

/** Parses direct coordinates like "8.6345, 76.7825" or "9.96 76.22" */
export function parseCoordinateQuery(query: string): GeocodingResult | null {
  const match = query
    .trim()
    .match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/)
  if (!match) return null
  const lat = Number(match[1])
  const lng = Number(match[2])
  if (Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null
  }
  return {
    id: `coord-${lat}-${lng}`,
    name: `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`,
    displayName: `Coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    subtitle: 'Direct latitude / longitude entry',
    latitude: lat,
    longitude: lng,
    locationType: 'coastal',
    source: 'coordinates',
  }
}

export async function searchLocations(
  query: string,
  bias?: { lat: number; lng: number },
  signal?: AbortSignal
): Promise<GeocodingResult[]> {
  const trimmed = query.trim()
  if (!trimmed) {
    return PRESET_TEST_LOCATIONS.map((loc) => ({
      id: loc.location_id,
      name: loc.name,
      displayName: loc.name,
      subtitle: loc.region || `${loc.location_type} test area`,
      latitude: loc.latitude,
      longitude: loc.longitude,
      locationType: loc.location_type,
      source: 'preset',
    }))
  }

  const coordHit = parseCoordinateQuery(trimmed)
  if (coordHit) return [coordHit]

  // Check matching local presets immediately so common Kerala harbours/rivers show instantaneously
  const lower = trimmed.toLowerCase()
  const presetHits: GeocodingResult[] = PRESET_TEST_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(lower) ||
      (loc.region || '').toLowerCase().includes(lower) ||
      loc.location_type.toLowerCase().includes(lower)
  ).map((loc) => ({
    id: loc.location_id,
    name: loc.name,
    displayName: loc.name,
    subtitle: `${loc.region || ''} · Preset ${loc.location_type}`,
    latitude: loc.latitude,
    longitude: loc.longitude,
    locationType: loc.location_type,
    source: 'preset',
  }))

  // 0. Prefer Google Places API (New) when VITE_GOOGLE_MAPS_API_KEY is configured
  if (isGoogleMapsConfigured()) {
    try {
      const gmaps = await loadGoogleMapsApi()
      const placesLib = (await gmaps.importLibrary('places')) as unknown as {
        Place?: {
          searchByText: (req: Record<string, unknown>) => Promise<{
            places?: Array<{
              id?: string
              displayName?: string
              formattedAddress?: string
              location?: { lat: () => number; lng: () => number }
            }>
          }>
        }
      }
      if (placesLib?.Place?.searchByText) {
        const res = await placesLib.Place.searchByText({
          textQuery: trimmed,
          fields: ['id', 'displayName', 'formattedAddress', 'location'],
          maxResultCount: 6,
          locationBias: bias ? { center: { lat: bias.lat, lng: bias.lng }, radius: 50000 } : undefined,
        })
        const gHits: GeocodingResult[] = (res.places || [])
          .filter((p) => p.location && p.displayName)
          .map((p) => ({
            id: `gp-${p.id || p.displayName}`,
            name: p.displayName!,
            displayName: p.formattedAddress || p.displayName!,
            subtitle: p.formattedAddress || 'Google Places result',
            latitude: p.location!.lat(),
            longitude: p.location!.lng(),
            locationType: inferLocationType(`${p.displayName} ${p.formattedAddress || ''}`),
            source: 'maptiler',
          }))
        if (gHits.length > 0) return mergeUnique(presetHits, gHits)
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err
      // fall through cleanly to MapTiler / Photon
    }
  }

  // 1. Prefer MapTiler Geocoding when VITE_MAPTILER_KEY is provided
  if (APP_CONFIG.mapTilerKey) {
    try {
      const proximity = bias ? `&proximity=${bias.lng},${bias.lat}` : ''
      const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(trimmed)}.json?key=${encodeURIComponent(APP_CONFIG.mapTilerKey)}&limit=6${proximity}`
      const res = await fetch(url, { signal })
      if (res.ok) {
        const data = (await res.json()) as { features?: MapTilerFeature[] }
        const remote = (data.features || []).map((f) => ({
          id: `mt-${f.id}`,
          name: f.text,
          displayName: f.place_name,
          subtitle: f.place_type?.[0] || 'location',
          longitude: f.center[0],
          latitude: f.center[1],
          bbox: f.bbox,
          locationType: inferLocationType(f.place_name),
          source: 'maptiler' as const,
        }))
        return mergeUnique(presetHits, remote)
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err
      // fall through to Photon
    }
  }

  // 2. Default keyless geocoding: Komoot Photon (OpenStreetMap-based)
  try {
    const biasParams = bias ? `&lat=${bias.lat.toFixed(4)}&lon=${bias.lng.toFixed(4)}` : ''
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=7&lang=en${biasParams}`
    const res = await fetch(url, { signal })
    if (res.ok) {
      const data = (await res.json()) as { features?: PhotonFeature[] }
      const remote: GeocodingResult[] = (data.features || [])
        .map((f): GeocodingResult | null => {
          const coords = f.geometry?.coordinates
          const p = f.properties
          if (!coords || !p?.name) return null
          const subtitleParts = [p.city || p.county, p.state, p.country].filter(Boolean)
          return {
            id: `ph-${p.osm_type || 'N'}-${p.osm_id || coords.join(',')}`,
            name: p.name,
            displayName: [p.name, ...subtitleParts].join(', '),
            subtitle:
              subtitleParts.join(', ') ||
              p.osm_value ||
              'Map location',
            longitude: coords[0],
            latitude: coords[1],
            bbox: p.extent,
            locationType: inferLocationType(`${p.name} ${p.osm_value || ''} ${p.osm_key || ''}`),
            source: 'photon',
          }
        })
        .filter((item): item is GeocodingResult => item !== null)
      return mergeUnique(presetHits, remote)
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
  }

  return presetHits
}

function mergeUnique(a: GeocodingResult[], b: GeocodingResult[]): GeocodingResult[] {
  const out = [...a]
  for (const item of b) {
    const duplicate = out.some(
      (existing) =>
        Math.abs(existing.latitude - item.latitude) < 0.008 &&
        Math.abs(existing.longitude - item.longitude) < 0.008
    )
    if (!duplicate) out.push(item)
  }
  return out.slice(0, 8)
}

export function requestBrowserLocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Location services are not available in this browser.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. Please allow access or use search.'))
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Timed out while finding your location. Try again outdoors.'))
        } else {
          reject(new Error('Unable to determine your current location right now.'))
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 }
    )
  })
}
