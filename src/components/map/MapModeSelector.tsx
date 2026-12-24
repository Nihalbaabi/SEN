import { Box, Globe, Satellite } from 'lucide-react'
import type { MapEngine, UnifiedMapMode } from '@/types/map'
import { cn } from '@/utils/cn'

interface MapModeSelectorProps {
  mode: UnifiedMapMode
  onChangeMode: (mode: UnifiedMapMode) => void
  engine: MapEngine
  googleAvailable: boolean
  onChangeEngine: (engine: MapEngine) => void
  className?: string
}

export function MapModeSelector({
  mode,
  onChangeMode,
  engine,
  googleAvailable,
  onChangeEngine,
  className,
}: MapModeSelectorProps) {
  const modes: Array<{ id: UnifiedMapMode; label: string; icon: typeof Satellite }> = [
    { id: 'satellite', label: 'Satellite', icon: Satellite },
    { id: 'hybrid', label: 'Hybrid', icon: Globe },
    { id: '3d', label: '3D View', icon: Box },
  ]

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-2xl border border-white/25 bg-[#0A192F]/92 p-1 text-white shadow-xl backdrop-blur-md',
        className
      )}
      role="group"
      aria-label="Map view mode"
    >
      {modes.map(({ id, label, icon: Icon }) => {
        const active = mode === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChangeMode(id)}
            className={cn(
              'inline-flex min-h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-extrabold uppercase tracking-wide transition-colors cursor-pointer',
              active
                ? 'bg-ocean-600 text-white shadow-xs'
                : 'text-slate-200 hover:bg-white/15'
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        )
      })}

      <span className="mx-0.5 hidden h-5 w-px bg-white/20 sm:inline-block" />

      <button
        type="button"
        onClick={() =>
          onChangeEngine(engine === 'google' ? 'maplibre' : 'google')
        }
        title={
          googleAvailable
            ? 'Compare Google Satellite and Esri Satellite at identical coordinates & zoom'
            : 'Set VITE_GOOGLE_MAPS_API_KEY in .env.local to compare Google Satellite with Esri Satellite'
        }
        className={cn(
          'inline-flex min-h-8 items-center gap-1 rounded-xl border px-2 text-[10px] font-extrabold uppercase tracking-wider cursor-pointer',
          engine === 'google'
            ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
            : 'border-white/20 bg-white/10 text-sky-200 hover:bg-white/20'
        )}
      >
        {engine === 'google' ? 'Google Sat' : 'Esri Sat'}
      </button>
    </div>
  )
}
