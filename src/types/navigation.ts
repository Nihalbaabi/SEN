export type ConnectionStatus = 'ONLINE' | 'OFFLINE' | 'CONNECTING'
export type BoatMode = 'MANUAL' | 'ANCHORED' | 'STANDBY' | 'AUTO_ROUTE'
export type ThrottleMode = 'NORMAL' | 'SLOW' | 'STOP'
export type DriveDirection = 'STOP' | 'FORWARD' | 'REVERSE' | 'LEFT' | 'RIGHT'
export type UserRole = 'FISHERMAN' | 'ADMIN'
export type SensorId = 'GPS-01' | 'DEP-01' | 'IMU-01'
export type SensorHealthStatus = 'OK' | 'WARNING' | 'ERROR' | 'STALE' | 'OFFLINE'

export type SafetyLevel = 'SAFE' | 'CAUTION' | 'DANGER' | 'UNKNOWN'

export type DemoScenarioId =
  | 'normal'
  | 'shallow_water'
  | 'high_motion'
  | 'gps_loss'
  | 'depth_failure'
  | 'connection_lost'
  | 'stale_data'

export interface DemoScenarioMeta {
  id: DemoScenarioId
  label: string
  shortLabel: string
  description: string
  expectedLevel: SafetyLevel
}

export interface BoatControlState {
  mode: BoatMode
  throttle_mode: ThrottleMode
  throttle_pct: number // 0 to 100
  steering_deg: number // -45 (port/left) to +45 (starboard/right)
  direction: DriveDirection
  estop: boolean
  anchor_dropped: boolean
  nav_lights_on: boolean
  sos_active: boolean
  last_command_id: string | null
  last_command_at: string | null
  last_command_by: string | null
  last_command_label: string | null
}

export interface BoatCommandPacket {
  command_id: string
  boat_id: string
  direction: DriveDirection
  throttle_pct: number
  steering_deg: number
  mode: BoatMode
  estop: boolean
  anchor_dropped: boolean
  nav_lights_on: boolean
  sos_active: boolean
  issued_by: string
  issued_at: string
  label: string
  delivery_status: 'SENT_DEMO' | 'SENT_API' | 'SENT_FIREBASE' | 'ERROR'
}

export interface BoatStatus {
  boat_id: string
  name: string
  harbour: string
  latitude: number | null
  longitude: number | null
  speed_mps: number | null
  heading_deg: number | null
  mode: BoatMode
  throttle_mode: ThrottleMode
  anchor_dropped: boolean
  nav_lights_on: boolean
  sos_active: boolean
  connection_status: ConnectionStatus
  last_update: string // ISO string
  is_simulated: boolean
  movement_label: string
}

export interface SensorReading {
  sensor_id: SensorId
  label: string
  value: number | null
  unit: string
  timestamp: string // ISO string
  status: SensorHealthStatus
  valid: boolean
  note?: string
  is_simulated: boolean
}

export interface SensorMap {
  'GPS-01': SensorReading
  'DEP-01': SensorReading
  'IMU-01': SensorReading
}

export interface RiskComponent {
  level: SafetyLevel
  label: string
  reason: string
  valueLabel: string
  isStaleOrInvalid: boolean
}

export interface RiskAssessment {
  boat_id: string
  overall_status: SafetyLevel
  headline: string
  summary: string
  depth_risk: RiskComponent
  motion_risk: RiskComponent
  data_quality: RiskComponent
  active_warnings: string[]
  evaluated_at: string
  using_unvalidated_demo_thresholds: boolean
}

export type AlertSeverity = 'DANGER' | 'CAUTION' | 'INFO'

export interface SafetyAlert {
  id: string
  boat_id: string
  title: string
  explanation: string
  severity: AlertSeverity
  timestamp: string
  location_label?: string
  latitude?: number
  longitude?: number
  precaution: string
  read: boolean
  is_simulated: boolean
}

export interface RoutePoint {
  lng: number
  lat: number
}

export interface DestinationOption {
  id: string
  name: string
  description: string
  coordinates: RoutePoint
  distanceHintKm: number
}

export interface NavigationRoute {
  id: string
  boat_id: string
  name: string
  destination_id: string
  destination_name: string
  is_recommended: boolean
  distance_km: number
  estimated_time_min: number
  risk_level: SafetyLevel
  warnings: string[]
  geometry: {
    type: 'LineString'
    coordinates: [number, number][]
  }
  source: 'MOCK_SIMULATION' | 'FASTAPI_DEMO_GRAPH'
  is_simulated: boolean
  disclaimer: string
}

export type ZoneCategory = 'DANGER' | 'CAUTION' | 'RESTRICTED' | 'UNKNOWN' | 'HARBOUR'

export interface MapZoneProperties {
  id: string
  name: string
  category: ZoneCategory
  short_label: string
  description: string
  is_simulated: boolean
  disclaimer: string
}

export interface HistorySample {
  time: string
  depth_m: number | null
  motion_index: number | null
  speed_kt: number | null
}

export interface NavigationSnapshot {
  boat: BoatStatus
  controls: BoatControlState
  sensors: SensorMap
  risk: RiskAssessment
  alerts: SafetyAlert[]
  routes: NavigationRoute[]
  history: HistorySample[]
  scenario: DemoScenarioId
  isSimulated: boolean
  dataSource: 'MOCK' | 'API' | 'FIREBASE'
  lastSyncedAt: string
}

export interface UserProfile {
  uid: string
  displayName: string
  email: string
  boatId: string
  role: UserRole
  isDemo: boolean
  signedInAt: string
}

export const DEMO_SCENARIOS: DemoScenarioMeta[] = [
  {
    id: 'normal',
    label: 'Normal Conditions',
    shortLabel: 'Normal',
    description: 'Clear simulated readings, steady boat, good GPS signal.',
    expectedLevel: 'SAFE',
  },
  {
    id: 'shallow_water',
    label: 'Shallow Water Warning',
    shortLabel: 'Shallow',
    description: 'Simulated depth drops below the critical demo limit.',
    expectedLevel: 'DANGER',
  },
  {
    id: 'high_motion',
    label: 'Strong Boat Movement',
    shortLabel: 'Rough Sea',
    description: 'Simulated wave motion and boat rolling increase sharply.',
    expectedLevel: 'CAUTION',
  },
  {
    id: 'gps_loss',
    label: 'GPS Signal Unavailable',
    shortLabel: 'No GPS',
    description: 'Location sensor stops reporting valid coordinates.',
    expectedLevel: 'UNKNOWN',
  },
  {
    id: 'depth_failure',
    label: 'Depth Sensor Failure',
    shortLabel: 'No Depth',
    description: 'Water-depth sensor stops responding or returns invalid data.',
    expectedLevel: 'UNKNOWN',
  },
  {
    id: 'connection_lost',
    label: 'Boat Connection Lost',
    shortLabel: 'Offline',
    description: 'Boat telemetry link drops offline. Cannot confirm safety.',
    expectedLevel: 'UNKNOWN',
  },
  {
    id: 'stale_data',
    label: 'Outdated Sensor Data',
    shortLabel: 'Stale Data',
    description: 'Sensor timestamps are too old to trust for safe navigation.',
    expectedLevel: 'UNKNOWN',
  },
]
