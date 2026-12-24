/**
 * UNVALIDATED DEMO THRESHOLDS
 * -------------------------------------------------------------------------
 * These numbers are strictly for demonstrating the NaviQ safety logic with
 * simulated data. They MUST be replaced with validated hydrographic, vessel
 * draft, and harbour-authority limits before any real-world marine use.
 */
export interface SafetyThresholds {
  isValidatedForRealUse: false
  description: string
  depthMeters: {
    dangerBelow: number
    cautionBelow: number
  }
  motionIndex: {
    // Simplified simulated boat movement index (0–10 scale derived from IMU roll/pitch/accel)
    cautionAbove: number
    dangerAbove: number
  }
  dataFreshnessSec: {
    staleAfterSec: number
    gpsStaleAfterSec: number
  }
}

export const DEFAULT_DEMO_THRESHOLDS: SafetyThresholds = {
  isValidatedForRealUse: false,
  description: 'Unvalidated demo thresholds for simulated testing only',
  depthMeters: {
    dangerBelow: 2.0,
    cautionBelow: 3.5,
  },
  motionIndex: {
    cautionAbove: 4.5,
    dangerAbove: 7.0,
  },
  dataFreshnessSec: {
    staleAfterSec: 20,
    gpsStaleAfterSec: 20,
  },
}
