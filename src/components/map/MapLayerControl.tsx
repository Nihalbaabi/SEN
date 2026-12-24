import { Globe, Layers, X } from 'lucide-react'
import type { BaseMapMode, MapLayerVisibility } from '@/types/map'
import { resolveSatelliteProvider } from '@/services/map/mapProvider'
import { cn } from '@/utils/cn'

interface MapLayerControlProps {
  baseMode: BaseMapMode
  onChangeBaseMode: (mode: BaseMapMode) => void
  layers: MapLayerVisibility
  onToggleLayer: (key: keyof MapLayerVisibility) => void
  onClose: () => void
}

const LAYER_ITEMS: Array<{
  key: keyof MapLayerVisibility
  label: string
  swatchClass: string
}> = [
  { key: 'satelliteImagery', label: 'Satellite imagery', swatchClass: 'bg-sky-700' },
  { key: 'navigationOverlays', label: 'Navigation overlays', swatchClass: 'bg-navy-900' },
  { key: 'boatLocation', label: 'Boat location (SEN-07)', swatchClass: 'bg-ocean-500' },
  { key: 'recommendedRoute', label: 'Recommended route', swatchClass: 'bg-green-600' },
  { key: 'alternativeRoute', label: 'Alternative route', swatchClass: 'bg-sky-500' },
  { key: 'cautionZones', label: 'Caution zones', swatchClass: 'bg-amber-500' },
  { key: 'dangerZones', label: 'Danger zones', swatchClass: 'bg-red-600' },
  { key: 'restrictedZones', label: 'Restricted zones', swatchClass: 'bg-orange-800' },
  { key: 'unknownZones', label: 'Unknown data zones', swatchClass: 'bg-slate-500' },
  { key: 'harbourMarkers', label: 'Harbour markers', swatchClass: 'bg-indigo-600' },
]

export function MapLayerControl({
  baseMode,
  onChangeBaseMode,
  layers,
  onToggleLayer,
  onClose,
}: MapLayerControlProps) {
  const provider = resolveSatelliteProvider()

  return (
    <div className="w-68 max-w-[82vw] rounded-2xl border border-slate-300 bg-white/97 p-3.5 text-slate-900 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-900">
          <Layers className="h-4 w-4 text-ocean-700" />
          Map Layers
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close layer controls"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Base Map Style Selector */}
      <div className="mt-2.5">
        <p className="mb-1.5 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
          <Globe className="h-3.5 w-3.5" />
          Base Map ({provider.label})
        </p>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'satellite', label: 'Satellite' },
              { id: 'satellite_labels', label: 'Hybrid' },
              { id: 'vector', label: 'Map' },
            ] as Array<{ id: BaseMapMode; label: string }>
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChangeBaseMode(mode.id)}
              className={cn(
                'min-h-8 rounded-lg border text-[11px] font-extrabold cursor-pointer',
                baseMode === mode.id
                  ? 'border-ocean-600 bg-ocean-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overlay toggles */}
      <div className="mt-3 max-h-60 space-y-1 overflow-y-auto pr-0.5">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
          Visibility
        </p>
        {LAYER_ITEMS.map((item) => {
          const disabled =
            !layers.navigationOverlays &&
            item.key !== 'satelliteImagery' &&
            item.key !== 'navigationOverlays' &&
            item.key !== 'boatLocation'
          return (
            <label
              key={item.key}
              className={cn(
                'flex min-h-8 cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-slate-100',
                disabled && 'opacity-50'
              )}
            >
              <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <span className={cn('h-2.5 w-2.5 rounded-full', item.swatchClass)} />
                {item.label}
              </span>
              <input
                type="checkbox"
                checked={layers[item.key]}
                disabled={disabled}
                onChange={() => onToggleLayer(item.key)}
                className="h-4 w-4 accent-ocean-600"
              />
            </label>
          )
        })}
      </div>
    </div>
  )
}
