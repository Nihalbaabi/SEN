import { Bug, X } from 'lucide-react'
import type { ImageryDiagnostics } from '@/types/map'

interface ImageryDiagnosticsPanelProps {
  diagnostics: ImageryDiagnostics
  onClose: () => void
}

export function ImageryDiagnosticsPanel({
  diagnostics,
  onClose,
}: ImageryDiagnosticsPanelProps) {
  return (
    <div className="w-72 rounded-2xl border border-indigo-400/60 bg-[#0B1220]/96 p-3.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-white/15 pb-2">
        <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-indigo-300">
          <Bug className="h-4 w-4" aria-hidden="true" />
          Developer Imagery Diagnostics
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close imagery diagnostics"
          className="flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <dl className="mt-2.5 space-y-1.5 font-medium">
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Provider</dt>
          <dd className="text-right font-bold text-white">{diagnostics.providerLabel}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Engine / Mode</dt>
          <dd className="text-right font-bold uppercase text-sky-300">
            {diagnostics.engine} · {diagnostics.mapMode}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Orientation</dt>
          <dd className="text-right font-bold uppercase text-white">
            {diagnostics.orientation.replace('_', ' ')}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Current Zoom</dt>
          <dd className="text-right font-mono font-bold text-emerald-300">
            z{diagnostics.zoom.toFixed(2)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Max Imagery Zoom</dt>
          <dd className="text-right font-mono font-bold text-white">
            {diagnostics.maxZoom !== null ? `z${diagnostics.maxZoom}` : 'Not reported'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Map Centre</dt>
          <dd className="text-right font-mono text-[11px] text-white">
            {diagnostics.centerLat.toFixed(5)}, {diagnostics.centerLng.toFixed(5)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Imagery Date</dt>
          <dd className="text-right text-amber-200">
            {diagnostics.imageryDate ?? 'Not provided by server'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Resolution Meta</dt>
          <dd className="text-right text-amber-200">
            {diagnostics.resolutionMeta ?? 'Not provided by server'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Tile Errors</dt>
          <dd
            className={`text-right font-bold ${
              diagnostics.tileErrors > 0 ? 'text-red-300' : 'text-emerald-300'
            }`}
          >
            {diagnostics.tileErrors}
          </dd>
        </div>
        {diagnostics.lastError && (
          <p className="mt-1 rounded-lg bg-red-950/90 p-2 text-[11px] text-red-200">
            {diagnostics.lastError}
          </p>
        )}
      </dl>

      <p className="mt-2.5 border-t border-white/10 pt-2 text-[10px] text-slate-400">
        Hidden from Fisherman mode. Satellite imagery does <strong>not</strong> show underwater
        depth.
      </p>
    </div>
  )
}

