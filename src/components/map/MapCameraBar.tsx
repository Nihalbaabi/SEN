import {
  Compass,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  ScanSearch,
  ZoomOut,
} from 'lucide-react'
import type { OrientationMode } from '@/types/map'
import { cn } from '@/utils/cn'

interface MapCameraBarProps {
  followBoat: boolean
  onToggleFollow: () => void
  orientation: OrientationMode
  canHeadingUp: boolean
  onChangeOrientation: (orientation: OrientationMode) => void
  onHarbourOverview: () => void
  onCloseInspection: () => void
  onResetView: () => void
  className?: string
}

export function MapCameraBar({
  followBoat,
  onToggleFollow,
  orientation,
  canHeadingUp,
  onChangeOrientation,
  onHarbourOverview,
  onCloseInspection,
  onResetView,
  className,
}: MapCameraBarProps) {
  const pill =
    'inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border px-2 text-[10px] font-extrabold uppercase tracking-wide transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45'

  return (
    <div
      className={cn(
        'flex items-center gap-1 overflow-x-auto rounded-xl border border-white/25 bg-[#0A192F]/90 p-1 text-white shadow-xl backdrop-blur-md [scrollbar-width:none]',
        className
      )}
      role="group"
      aria-label="Boat camera controls"
    >
      <button
        type="button"
        onClick={onToggleFollow}
        className={cn(
          pill,
          followBoat
            ? 'border-emerald-400 bg-emerald-600 text-white'
            : 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20'
        )}
      >
        {followBoat ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {followBoat ? 'Pause Follow' : 'Follow Boat'}
      </button>

      <button
        type="button"
        onClick={() => onChangeOrientation('north_up')}
        className={cn(
          pill,
          orientation === 'north_up'
            ? 'border-sky-300 bg-ocean-600 text-white'
            : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
        )}
      >
        <Compass className="h-3.5 w-3.5" />
        North Up
      </button>

      <button
        type="button"
        disabled={!canHeadingUp}
        title={
          canHeadingUp
            ? 'Rotate map to match boat heading'
            : 'Valid boat heading unavailable'
        }
        onClick={() => onChangeOrientation('heading_up')}
        className={cn(
          pill,
          orientation === 'heading_up'
            ? 'border-sky-300 bg-ocean-600 text-white'
            : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
        )}
      >
        <Navigation className="h-3.5 w-3.5" />
        Heading Up
      </button>

      <button
        type="button"
        onClick={onHarbourOverview}
        title="Zoom 16 harbour overview"
        className={cn(pill, 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20')}
      >
        <ZoomOut className="h-3.5 w-3.5" />
        Overview
      </button>

      <button
        type="button"
        onClick={onCloseInspection}
        title="Zoom 19 close satellite inspection"
        className={cn(pill, 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20')}
      >
        <ScanSearch className="h-3.5 w-3.5" />
        Close
      </button>

      <button
        type="button"
        onClick={onResetView}
        title="Reset camera view"
        className={cn(pill, 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20')}
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset
      </button>
    </div>
  )
}

