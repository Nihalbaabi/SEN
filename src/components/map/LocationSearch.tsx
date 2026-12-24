import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  X,
} from 'lucide-react'
import {
  requestBrowserLocation,
  searchLocations,
} from '@/services/map/geocodingService'
import { buildTestLocationFromCoords } from '@/services/map/locationService'
import type { GeocodingResult, TestLocation } from '@/types/map'
import { cn } from '@/utils/cn'

interface LocationSearchProps {
  currentLocation: TestLocation
  onPreviewLocation: (loc: TestLocation) => void
  onSetTestLocation: (loc: TestLocation) => void
  className?: string
}

export function LocationSearch({
  currentLocation,
  onPreviewLocation,
  onSetTestLocation,
  className,
}: LocationSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GeocodingResult[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [geoLoading, setGeoLoading] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [pendingLoc, setPendingLoc] = useState<TestLocation | null>(null)
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Close dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  // Debounced geocoding search
  useEffect(() => {
    if (!open) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const hits = await searchLocations(
          query,
          { lat: currentLocation.latitude, lng: currentLocation.longitude },
          controller.signal
        )
        setResults(hits)
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setResults([])
        }
      } finally {
        setLoading(false)
      }
    }, query.trim() ? 300 : 0)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, open, currentLocation.latitude, currentLocation.longitude])

  const handleSelectResult = (item: GeocodingResult) => {
    const loc = buildTestLocationFromCoords({
      id: item.id,
      name: item.name,
      region: item.subtitle,
      latitude: item.latitude,
      longitude: item.longitude,
      location_type: item.locationType,
    })
    setQuery(item.name)
    setOpen(false)
    setGeoError(null)
    setPendingLoc(loc)
    onPreviewLocation(loc)
  }

  const handleConfirmTestLocation = () => {
    if (!pendingLoc) return
    onSetTestLocation(pendingLoc)
    setPendingLoc(null)
  }

  const handleUseMyLocation = async () => {
    setGeoError(null)
    setGeoLoading(true)
    try {
      const coords = await requestBrowserLocation()
      const loc = buildTestLocationFromCoords({
        id: `device_${coords.latitude.toFixed(4)}_${coords.longitude.toFixed(4)}`,
        name: 'My Device Location',
        region: `${coords.latitude.toFixed(4)}°, ${coords.longitude.toFixed(4)}° (Not boat GPS)`,
        latitude: coords.latitude,
        longitude: coords.longitude,
        location_type: 'coastal',
        zoom: 14.5,
      })
      setPendingLoc(loc)
      setOpen(false)
      onPreviewLocation(loc)
    } catch (err) {
      setGeoError((err as Error).message)
    } finally {
      setGeoLoading(false)
    }
  }

  const locDiffers =
    pendingLoc &&
    (Math.abs(pendingLoc.latitude - currentLocation.latitude) > 0.0005 ||
      Math.abs(pendingLoc.longitude - currentLocation.longitude) > 0.0005)

  return (
    <div ref={wrapperRef} className={cn('relative w-full max-w-md', className)}>
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-200"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            placeholder="Search harbour, river, lake, or lat,lng..."
            aria-label="Search location"
            className="h-10 w-full rounded-xl border border-white/25 bg-[#0A192F]/90 pl-9 pr-8 text-sm font-semibold text-white placeholder:text-slate-300 shadow-lg backdrop-blur-md focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setPendingLoc(null)
                setOpen(true)
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={geoLoading}
          title="Use my current location (browser GPS)"
          aria-label="Use my current location"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-[#0A192F]/90 px-2.5 text-xs font-bold text-sky-200 shadow-lg backdrop-blur-md hover:bg-ocean-700 hover:text-white cursor-pointer disabled:opacity-60"
        >
          {geoLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
          <span className="hidden xl:inline">Use My Location</span>
        </button>
      </div>

      {/* Confirmation bar when previewing a searched location */}
      {locDiffers && pendingLoc && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/60 bg-[#0A192F]/95 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-md">
          <div className="min-w-0">
            <p className="truncate font-extrabold text-emerald-300">{pendingLoc.name}</p>
            <p className="truncate text-[11px] text-slate-300">
              {pendingLoc.latitude.toFixed(4)}°, {pendingLoc.longitude.toFixed(4)}° · Previewing
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleConfirmTestLocation}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-extrabold uppercase text-white hover:bg-emerald-500 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Set as Test Location
            </button>
            <button
              type="button"
              onClick={() => setPendingLoc(null)}
              aria-label="Dismiss preview"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {geoError && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-red-400 bg-red-950/90 px-3 py-2 text-xs font-semibold text-red-100 shadow-lg">
          <span>{geoError}</span>
          <button
            type="button"
            onClick={() => setGeoError(null)}
            aria-label="Close error"
            className="text-red-200 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search results dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-12 z-50 max-h-72 overflow-y-auto rounded-2xl border border-slate-300/90 bg-white/98 p-1.5 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            <span>{query.trim() ? 'Search Results' : 'Quick Test Locations'}</span>
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-ocean-600" />}
          </div>
          {results.length === 0 && !loading ? (
            <p className="px-3 py-3 text-xs font-semibold text-slate-600">
              No matching locations found. Try a harbour name, river, lake, or coordinates like{' '}
              <code>8.6345, 76.7825</code>.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectResult(item)}
                    className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-ocean-50 cursor-pointer"
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ocean-700" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">{item.name}</p>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                          {item.locationType}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-600">{item.subtitle}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
