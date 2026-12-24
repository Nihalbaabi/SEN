import { useState } from 'react'
import {
  Crosshair,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react'
import type { BaseMapMode, MapLayerVisibility } from '@/types/map'
import { MapLayerControl } from './MapLayerControl'
import { cn } from '@/utils/cn'

interface MapControlsProps {
  baseMode: BaseMapMode
  onChangeBaseMode: (mode: BaseMapMode) => void
  layers: MapLayerVisibility
  onToggleLayer: (key: keyof MapLayerVisibility) => void
  onZoomIn: () => void
  onZoomOut: () => void
  onCenterBoat: () => void
  onResetView: () => void
  isFullscreen: boolean
  onToggleFullscreen: () => void
}

export function MapControls({
  baseMode,
  onChangeBaseMode,
  layers,
  onToggleLayer,
  onZoomIn,
  onZoomOut,
  onCenterBoat,
  onResetView,
  isFullscreen,
  onToggleFullscreen,
}: MapControlsProps) {
  const [layersOpen, setLayersOpen] = useState(false)

  const btnBase =
    'flex h-10 w-10 items-center justify-center text-white transition-colors hover:bg-ocean-600/80 cursor-pointer'

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-col overflow-hidden rounded-2xl border border-white/25 bg-[#0A192F]/90 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
          className={cn(btnBase, 'border-b border-white/15')}
        >
          <Plus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
          className={btnBase}
        >
          <Minus className="h-5 w-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={onCenterBoat}
        aria-label="Center on my boat"
        title="My Boat"
        className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-400/50 bg-[#0A192F]/90 text-sky-300 shadow-xl backdrop-blur-md hover:bg-ocean-600 hover:text-white cursor-pointer"
      >
        <Crosshair className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onResetView}
        aria-label="Reset map view"
        title="Reset view"
        className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/25 bg-[#0A192F]/90 text-white shadow-xl backdrop-blur-md hover:bg-ocean-600 cursor-pointer"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onToggleFullscreen}
        aria-label={isFullscreen ? 'Exit full screen map' : 'Full screen map'}
        title={isFullscreen ? 'Exit full screen' : 'Full screen'}
        className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/25 bg-[#0A192F]/90 text-white shadow-xl backdrop-blur-md hover:bg-ocean-600 cursor-pointer"
      >
        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setLayersOpen((v) => !v)}
          aria-label="Toggle map layers"
          title="Layers"
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-2xl border shadow-xl backdrop-blur-md cursor-pointer',
            layersOpen
              ? 'border-sky-300 bg-ocean-600 text-white'
              : 'border-white/25 bg-[#0A192F]/90 text-white hover:bg-ocean-600'
          )}
        >
          <Layers className="h-5 w-5" />
        </button>

        {layersOpen && (
          <div className="absolute bottom-0 right-12 z-40">
            <MapLayerControl
              baseMode={baseMode}
              onChangeBaseMode={onChangeBaseMode}
              layers={layers}
              onToggleLayer={onToggleLayer}
              onClose={() => setLayersOpen(false)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
