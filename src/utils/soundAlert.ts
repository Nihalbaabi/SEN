let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) audioCtx = new Ctx()
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playTone(freq: number, startOffsetSec: number, durationSec: number, gainPeak = 0.08) {
  const ctx = getCtx()
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffsetSec)
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffsetSec)
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffsetSec + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffsetSec + durationSec)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(ctx.currentTime + startOffsetSec)
  osc.stop(ctx.currentTime + startOffsetSec + durationSec + 0.02)
}

/** Plays a clear marine warning chime using Web Audio API (zero external audio files). */
export function playSafetyChime(level: 'DANGER' | 'CAUTION' | 'INFO') {
  try {
    if (level === 'DANGER') {
      playTone(880, 0, 0.16, 0.09)
      playTone(660, 0.2, 0.2, 0.09)
      playTone(880, 0.44, 0.22, 0.09)
    } else if (level === 'CAUTION') {
      playTone(587, 0, 0.2, 0.06)
      playTone(523, 0.24, 0.2, 0.05)
    } else {
      playTone(523, 0, 0.15, 0.04)
    }
  } catch {
    // Ignore autoplay restrictions
  }
}
