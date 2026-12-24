from typing import Literal, Optional
from pydantic import BaseModel, Field

ConnectionStatus = Literal["ONLINE", "OFFLINE", "CONNECTING"]
BoatMode = Literal["MANUAL", "ANCHORED", "STANDBY", "AUTO_ROUTE"]
ThrottleMode = Literal["NORMAL", "SLOW", "STOP"]
DriveDirection = Literal["STOP", "FORWARD", "REVERSE", "LEFT", "RIGHT"]
SensorId = Literal["GPS-01", "DEP-01", "IMU-01"]
SensorHealthStatus = Literal["OK", "WARNING", "ERROR", "STALE", "OFFLINE"]
SafetyLevel = Literal["SAFE", "CAUTION", "DANGER", "UNKNOWN"]
AlertSeverity = Literal["DANGER", "CAUTION", "INFO"]
DemoScenarioId = Literal[
    "normal",
    "shallow_water",
    "high_motion",
    "gps_loss",
    "depth_failure",
    "connection_lost",
    "stale_data",
]


class BoatStatus(BaseModel):
    boat_id: str
    name: str
    harbour: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    speed_mps: Optional[float] = None
    heading_deg: Optional[float] = None
    mode: BoatMode = "MANUAL"
    throttle_mode: ThrottleMode = "NORMAL"
    anchor_dropped: bool = False
    nav_lights_on: bool = True
    sos_active: bool = False
    connection_status: ConnectionStatus = "ONLINE"
    last_update: str
    is_simulated: bool = True
    movement_label: str = "Moving steadily"


class BoatControlRequest(BaseModel):
    mode: Optional[BoatMode] = None
    throttle_mode: Optional[ThrottleMode] = None
    throttle_pct: Optional[int] = Field(default=None, ge=0, le=100)
    steering_deg: Optional[int] = Field(default=None, ge=-45, le=45)
    direction: Optional[DriveDirection] = None
    estop: Optional[bool] = None
    anchor_dropped: Optional[bool] = None
    nav_lights_on: Optional[bool] = None
    sos_active: Optional[bool] = None
    actor: str = "admin"


class SensorReading(BaseModel):
    sensor_id: SensorId
    label: str
    value: Optional[float] = None
    unit: str
    timestamp: str
    status: SensorHealthStatus
    valid: bool
    note: Optional[str] = None
    is_simulated: bool = True


class RiskComponent(BaseModel):
    level: SafetyLevel
    label: str
    reason: str
    valueLabel: str
    isStaleOrInvalid: bool


class RiskAssessment(BaseModel):
    boat_id: str
    overall_status: SafetyLevel
    headline: str
    summary: str
    depth_risk: RiskComponent
    motion_risk: RiskComponent
    data_quality: RiskComponent
    active_warnings: list[str] = Field(default_factory=list)
    evaluated_at: str
    using_unvalidated_demo_thresholds: bool = True


class GeoJsonLineString(BaseModel):
    type: Literal["LineString"] = "LineString"
    coordinates: list[list[float]]


class NavigationRoute(BaseModel):
    id: str
    boat_id: str
    name: str
    destination_id: str
    destination_name: str
    is_recommended: bool
    distance_km: float
    estimated_time_min: int
    risk_level: SafetyLevel
    warnings: list[str] = Field(default_factory=list)
    geometry: GeoJsonLineString
    source: Literal["MOCK_SIMULATION", "FASTAPI_DEMO_GRAPH"] = "FASTAPI_DEMO_GRAPH"
    is_simulated: bool = True
    disclaimer: str


class SafetyAlert(BaseModel):
    id: str
    boat_id: str
    title: str
    explanation: str
    severity: AlertSeverity
    timestamp: str
    location_label: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    precaution: str
    read: bool = False
    is_simulated: bool = True


class RouteCalculateRequest(BaseModel):
    boat_id: str = "SEN-07"
    destination_id: str = "dest-west-fishing"
    origin_lat: Optional[float] = None
    origin_lng: Optional[float] = None


class ScenarioRequest(BaseModel):
    scenario: DemoScenarioId
