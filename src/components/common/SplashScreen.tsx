import { useEffect, useState } from 'react'

interface SplashScreenProps {
  onComplete: () => void
  durationMs?: number
}

export function SplashScreen({ onComplete, durationMs = 2200 }: SplashScreenProps) {
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), Math.max(400, durationMs - 420))
    const doneTimer = window.setTimeout(() => onComplete(), durationMs)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [durationMs, onComplete])

  const skip = () => {
    setFading(true)
    window.setTimeout(onComplete, 220)
  }

  return (
    <div
      role="status"
      aria-label="Loading NaviQ marine navigation"
      onClick={skip}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#040D1B] via-[#0A2540] to-[#0369A1] text-white transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle Skip hint */}
      <div className="flex w-full justify-end p-5">
        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wide text-sky-100 backdrop-blur-sm">
          Tap to skip
        </span>
      </div>

      {/* Center Brand & Sonar */}
      <div className="relative z-10 -mt-10 flex flex-col items-center px-6 text-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <span className="animate-sonar absolute inset-0 rounded-full border-2 border-sky-400/60" />
          <span
            className="animate-sonar absolute inset-0 rounded-full border-2 border-cyan-300/40"
            style={{ animationDelay: '0.7s' }}
          />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-ocean-700 shadow-2xl ring-2 ring-white/30">
            <svg viewBox="0 0 36 36" className="h-12 w-12 text-white" fill="none" aria-hidden="true">
              <circle cx="18" cy="16" r="10.5" stroke="currentColor" strokeWidth="2.4" />
              <path d="M18 8.5L21 17H15L18 8.5Z" fill="#BAE6FD" />
              <path d="M18 23.5L15 17H21L18 23.5Z" fill="white" />
              <path
                d="M5 29C8.2 26.8 11.4 26.8 14.6 29C17.8 31.2 21 31.2 24.2 29C26.7 27.3 28.8 27.1 31 28.5"
                stroke="#7DD3FC"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <h1 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl">NaviQ</h1>
        <p className="mt-1 text-sm font-semibold uppercase tracking-[0.22em] text-sky-200">
          HydroTwin · Marine Safety
        </p>

        {/* Progress Bar */}
        <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-white/15">
          <div className="animate-naviq-progress h-full rounded-full bg-gradient-to-r from-sky-300 via-cyan-300 to-emerald-300" />
        </div>
        <p className="mt-2.5 text-xs font-medium text-sky-100/80">
          Preparing harbour map &amp; boat SEN-07...
        </p>
      </div>

      {/* Animated Sea & Fishing Boat Scene */}
      <div className="relative h-48 w-full overflow-hidden sm:h-56">
        {/* Soft horizon moon/beacon glow */}
        <div className="pointer-events-none absolute bottom-24 left-1/2 h-36 w-80 -translate-x-1/2 rounded-full bg-sky-300/20 blur-3xl" />

        {/* Back Wave */}
        <div className="animate-wave-slow absolute bottom-10 left-0 flex w-[200%] opacity-45">
          <WaveStrip fill="#0284C7" />
          <WaveStrip fill="#0284C7" />
        </div>

        {/* Mid Wave */}
        <div className="animate-wave-mid absolute bottom-5 left-0 flex w-[200%] opacity-70">
          <WaveStrip fill="#0369A1" />
          <WaveStrip fill="#0369A1" />
        </div>

        {/* Gently Rocking Fishing Boat */}
        <div className="animate-boat-bob absolute bottom-12 left-1/2 z-10 -translate-x-1/2">
          <svg
            width="136"
            height="84"
            viewBox="0 0 136 84"
            fill="none"
            aria-hidden="true"
            className="drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)]"
          >
            {/* Mast & Light */}
            <rect x="64" y="14" width="4" height="32" rx="2" fill="#E2E8F0" />
            <circle cx="66" cy="12" r="4.5" fill="#FDE047" />
            <circle cx="66" cy="12" r="9" fill="#FDE047" opacity="0.25" />
            {/* Cabin */}
            <path d="M46 46V30C46 27.8 47.8 26 50 26H78L86 46H46Z" fill="#F8FAFC" />
            <rect x="52" y="31" width="11" height="8" rx="1.5" fill="#0369A1" />
            <rect x="66" y="31" width="11" height="8" rx="1.5" fill="#0369A1" />
            {/* Hull */}
            <path
              d="M12 46H124L112 68C110 71.5 106.5 73.5 102.5 73.5H31C26.5 73.5 22.5 71 20.5 67L12 46Z"
              fill="#0A192F"
              stroke="#E0F2FE"
              strokeWidth="2"
            />
            {/* Stripe */}
            <path d="M18 56H118" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
            {/* Label */}
            <text
              x="68"
              y="68"
              textAnchor="middle"
              fill="#E0F2FE"
              fontSize="8.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              SEN-07
            </text>
          </svg>
        </div>

        {/* Front Wave */}
        <div className="animate-wave-front absolute bottom-0 left-0 z-20 flex w-[200%]">
          <WaveStrip fill="#0A192F" />
          <WaveStrip fill="#0A192F" />
        </div>
      </div>
    </div>
  )
}

function WaveStrip({ fill }: { fill: string }) {
  return (
    <svg
      viewBox="0 0 1200 100"
      preserveAspectRatio="none"
      className="h-24 w-1/2 shrink-0"
      aria-hidden="true"
    >
      <path
        d="M0 45 C150 10, 300 80, 450 45 C600 10, 750 80, 900 45 C1050 10, 1150 70, 1200 45 L1200 100 L0 100 Z"
        fill={fill}
      />
    </svg>
  )
}
