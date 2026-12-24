import { computeScaleBar } from '@/utils/camera'

export function MetricScaleBar({
  lat,
  zoom,
}: {
  lat: number
  zoom: number
}) {
  const { label, widthPx } = computeScaleBar(lat, zoom, 128)

  return (
    <div
      className="pointer-events-none select-none rounded-lg border border-white/25 bg-[#0A192F]/85 px-2 py-1 text-[10px] font-extrabold text-white shadow-lg backdrop-blur-md"
      aria-label={`Map scale ${label}`}
    >
      <div className="mb-0.5 flex items-center justify-between gap-2 text-sky-100">
        <span>0</span>
        <span>{label}</span>
      </div>
      <div
        className="h-1.5 border-b-2 border-l-2 border-r-2 border-white"
        style={{ width: `${widthPx}px` }}
      />
    </div>
  )
}

