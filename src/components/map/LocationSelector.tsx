import { Compass } from 'lucide-react'
import { PRESET_TEST_LOCATIONS } from '@/services/map/locationService'
import type { TestLocation } from '@/types/map'
import { cn } from '@/utils/cn'

interface LocationSelectorProps {
  currentLocation: TestLocation
  onSelectLocation: (loc: TestLocation) => void
  className?: string
}

export function LocationSelector({
  currentLocation,
  onSelectLocation,
  className,
}: LocationSelectorProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]',
        className
      )}
      role="group"
      aria-label="Preset test locations"
    >
      <span className="hidden shrink-0 items-center gap-1 rounded-lg bg-[#0A192F]/80 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-200 backdrop-blur-md md:inline-flex">
        <Compass className="h-3.5 w-3.5" />
        Test Area:
      </span>
      {PRESET_TEST_LOCATIONS.map((loc) => {
        const active = loc.location_id === currentLocation.location_id
        return (
          <button
            key={loc.location_id}
            type="button"
            onClick={() => onSelectLocation(loc)}
            className={cn(
              'shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold shadow-md backdrop-blur-md transition-colors cursor-pointer',
              active
                ? 'border-sky-300 bg-ocean-600 text-white'
                : 'border-white/25 bg-[#0A192F]/85 text-slate-100 hover:bg-[#142D4C]'
            )}
          >
            {loc.name}
          </button>
        )
      })}
    </div>
  )
}
