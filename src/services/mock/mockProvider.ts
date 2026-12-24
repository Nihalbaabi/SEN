import { DEFAULT_DEMO_THRESHOLDS, type SafetyThresholds } from '@/config/thresholds'
import { APP_CONFIG } from '@/config/appConfig'
import { DEFAULT_TEST_LOCATION } from '@/services/map/locationService'
import {
  generateDemoOverlaysForLocation,
  type GeneratedDemoOverlaySet,
} from '@/services/map/demoLocationService'
import type { TestLocation } from '@/types/map'
import { generateMockAlerts } from './mockAlerts'
import { DEFAULT_BOAT_CONTROLS, generateMockBoat } from './mockBoat'
import { generateMockSensors } from './mockSensors'
import { evaluateSafetyStatus } from '@/services/safety/safetyEngine'
import type {
  AlertSeverity,
  BoatCommandPacket,
  BoatControlState,
  DemoScenarioId,
  HistorySample,
  NavigationRoute,
  NavigationSnapshot,
  SafetyAlert,
} from '@/types/navigation'

export class MockNavigationProvider {
  private scenario: DemoScenarioId = 'normal'
  private destinationId = 'dest-west-fishing'
  private tick = 0
  private readAlertIds = new Set<string>()
  private customAlerts: SafetyAlert[] = []
  private commandLog: BoatCommandPacket[] = []
  private history: HistorySample[] = []
  private controls: BoatControlState = { ...DEFAULT_BOAT_CONTROLS }
  private thresholds: SafetyThresholds = DEFAULT_DEMO_THRESHOLDS
  private testLocation: TestLocation = DEFAULT_TEST_LOCATION
  private overlaySet: GeneratedDemoOverlaySet = generateDemoOverlaysForLocation(
    DEFAULT_TEST_LOCATION
  )

  constructor() {
    const now = Date.now()
    for (let i = 7; i >= 0; i--) {
      const sampleTime = now - i * 15_000
      const boat = generateMockBoat('normal', i, sampleTime, this.controls)
      const sensors = generateMockSensors('normal', i, sampleTime)
      this.history.push({
        time: new Date(sampleTime).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
        depth_m: sensors['DEP-01'].valid ? sensors['DEP-01'].value : null,
        motion_index: sensors['IMU-01'].valid ? sensors['IMU-01'].value : null,
        speed_kt: boat.speed_mps !== null ? Number((boat.speed_mps * 1.94384).toFixed(1)) : null,
      })
    }
  }

  getScenario(): DemoScenarioId {
    return this.scenario
  }

  setScenario(scenario: DemoScenarioId): NavigationSnapshot {
    this.scenario = scenario
    return this.nextSnapshot()
  }

  getThresholds(): SafetyThresholds {
    return this.thresholds
  }

  setThresholds(next: SafetyThresholds): NavigationSnapshot {
    this.thresholds = next
    return this.nextSnapshot()
  }

  getControls(): BoatControlState {
    return { ...this.controls }
  }

  getCommandLog(): BoatCommandPacket[] {
    return [...this.commandLog]
  }

  recordCommandPacket(packet: BoatCommandPacket): void {
    this.commandLog = [packet, ...this.commandLog].slice(0, 20)
  }

  updateControls(
    patch: Partial<
      Omit<BoatControlState, 'last_command_id' | 'last_command_at' | 'last_command_by' | 'last_command_label'>
    >,
    actor: string,
    commandLabel: string
  ): { snapshot: NavigationSnapshot; packet: Omit<BoatCommandPacket, 'delivery_status'> } {
    const nowIso = new Date().toISOString()
    const commandId = `cmd-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    const nextAnchor = patch.anchor_dropped ?? this.controls.anchor_dropped
    const nextEstop = patch.estop ?? (patch.direction === 'FORWARD' || patch.direction === 'REVERSE' ? false : this.controls.estop)
    const nextMode =
      patch.mode !== undefined
        ? patch.mode
        : patch.anchor_dropped === true
          ? 'ANCHORED'
          : patch.anchor_dropped === false && this.controls.mode === 'ANCHORED'
            ? 'MANUAL'
            : this.controls.mode

    const nextThrottlePct =
      nextEstop
        ? 0
        : patch.throttle_pct !== undefined
          ? Math.max(0, Math.min(100, Math.round(patch.throttle_pct)))
          : patch.direction === 'STOP'
            ? 0
            : this.controls.throttle_pct

    const nextSteeringDeg =
      patch.steering_deg !== undefined
        ? Math.max(-45, Math.min(45, Math.round(patch.steering_deg)))
        : patch.direction === 'LEFT'
          ? -30
          : patch.direction === 'RIGHT'
            ? 30
            : patch.direction === 'FORWARD' || patch.direction === 'STOP'
              ? 0
              : this.controls.steering_deg

    const nextDirection = nextEstop
      ? 'STOP'
      : patch.direction !== undefined
        ? patch.direction
        : nextThrottlePct === 0
          ? 'STOP'
          : this.controls.direction

    const nextThrottleMode =
      nextThrottlePct === 0 ? 'STOP' : nextThrottlePct <= 35 ? 'SLOW' : 'NORMAL'

    this.controls = {
      ...this.controls,
      ...patch,
      mode: nextMode,
      estop: nextEstop,
      anchor_dropped: nextMode === 'ANCHORED' ? true : nextAnchor,
      throttle_pct: nextThrottlePct,
      throttle_mode: nextThrottleMode,
      steering_deg: nextSteeringDeg,
      direction: nextDirection,
      last_command_id: commandId,
      last_command_at: nowIso,
      last_command_by: actor,
      last_command_label: commandLabel,
    }

    if (patch.estop === true) {
      this.addCustomAlert({
        title: `EMERGENCY STOP Triggered — ${APP_CONFIG.boatId}`,
        explanation: `Admin (${actor}) triggered an emergency motor stop command.`,
        severity: 'DANGER',
        precaution: 'Verify vessel safety before clearing Emergency Stop.',
        location_label: `${this.testLocation.name} (SEN-07)`,
      })
    } else if (patch.sos_active === true) {
      this.addCustomAlert({
        title: `SOS Beacon Activated — Boat ${APP_CONFIG.boatId}`,
        explanation: `Emergency SOS beacon activated by ${actor}. Immediate attention requested.`,
        severity: 'DANGER',
        precaution: 'Confirm crew safety, contact harbour control, and verify last known position.',
        location_label: `${this.testLocation.name} (SEN-07)`,
      })
    } else if (patch.sos_active === false) {
      this.addCustomAlert({
        title: `SOS Beacon Cancelled — Boat ${APP_CONFIG.boatId}`,
        explanation: `The SOS beacon was turned off by ${actor}.`,
        severity: 'INFO',
        precaution: 'Continue monitoring SEN-07 status normally.',
        location_label: `${this.testLocation.name} (SEN-07)`,
      })
    }

    const packet: Omit<BoatCommandPacket, 'delivery_status'> = {
      command_id: commandId,
      boat_id: APP_CONFIG.boatId,
      direction: this.controls.direction,
      throttle_pct: this.controls.throttle_pct,
      steering_deg: this.controls.steering_deg,
      mode: this.controls.mode,
      estop: this.controls.estop,
      anchor_dropped: this.controls.anchor_dropped,
      nav_lights_on: this.controls.nav_lights_on,
      sos_active: this.controls.sos_active,
      issued_by: actor,
      issued_at: nowIso,
      label: commandLabel,
    }

    return { snapshot: this.nextSnapshot(), packet }
  }

  addCustomAlert(input: {
    title: string
    explanation: string
    severity: AlertSeverity
    precaution: string
    location_label?: string
  }): SafetyAlert {
    const id = `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    const alert: SafetyAlert = {
      id,
      boat_id: APP_CONFIG.boatId,
      title: input.title,
      explanation: input.explanation,
      severity: input.severity,
      timestamp: new Date().toISOString(),
      location_label: input.location_label || APP_CONFIG.harbourName,
      precaution: input.precaution,
      read: false,
      is_simulated: true,
    }
    this.customAlerts = [alert, ...this.customAlerts].slice(0, 12)
    return alert
  }

  getTestLocation(): TestLocation {
    return this.testLocation
  }

  getOverlaySet(): GeneratedDemoOverlaySet {
    return this.overlaySet
  }

  setTestLocation(location: TestLocation): NavigationSnapshot {
    this.testLocation = location
    this.overlaySet = generateDemoOverlaysForLocation(location)
    this.destinationId = 'dest-west-fishing'
    this.tick = 0
    return this.nextSnapshot()
  }

  setDestination(destinationId: string): NavigationRoute[] {
    this.destinationId = destinationId
    return this.overlaySet.buildRoutes(destinationId)
  }

  markAlertRead(alertId: string): void {
    this.readAlertIds.add(alertId)
    this.customAlerts = this.customAlerts.map((a) =>
      a.id === alertId ? { ...a, read: true } : a
    )
  }

  markAllAlertsRead(currentIds: string[]): void {
    currentIds.forEach((id) => this.readAlertIds.add(id))
    this.customAlerts = this.customAlerts.map((a) => ({ ...a, read: true }))
  }

  nextSnapshot(): NavigationSnapshot {
    this.tick += 1
    const nowMs = Date.now()
    const boat = generateMockBoat(
      this.scenario,
      this.tick,
      nowMs,
      this.controls,
      this.overlaySet.trackPoints,
      this.testLocation.name
    )
    const sensors = generateMockSensors(this.scenario, this.tick, nowMs)
    const risk = evaluateSafetyStatus(boat, sensors, this.thresholds, nowMs)
    const alerts = [
      ...this.customAlerts,
      ...generateMockAlerts(this.scenario, nowMs, this.readAlertIds),
    ]
    const routes = this.overlaySet.buildRoutes(this.destinationId)

    const sample: HistorySample = {
      time: new Date(nowMs).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      depth_m:
        boat.connection_status === 'ONLINE' &&
        sensors['DEP-01'].valid &&
        sensors['DEP-01'].status !== 'STALE'
          ? sensors['DEP-01'].value
          : null,
      motion_index:
        boat.connection_status === 'ONLINE' &&
        sensors['IMU-01'].valid &&
        sensors['IMU-01'].status !== 'STALE'
          ? sensors['IMU-01'].value
          : null,
      speed_kt:
        boat.connection_status === 'ONLINE' && boat.speed_mps !== null
          ? Number((boat.speed_mps * 1.94384).toFixed(1))
          : null,
    }
    this.history = [...this.history.slice(-11), sample]

    return {
      boat,
      controls: { ...this.controls },
      sensors,
      risk,
      alerts,
      routes,
      history: this.history,
      scenario: this.scenario,
      isSimulated: true,
      dataSource: 'MOCK',
      lastSyncedAt: new Date(nowMs).toISOString(),
    }
  }
}

export const mockProvider = new MockNavigationProvider()
