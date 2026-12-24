import math
from datetime import datetime, timedelta, timezone
from app.config.settings import settings
from app.schemas.navigation import (
    BoatStatus,
    DemoScenarioId,
    GeoJsonLineString,
    NavigationRoute,
    SafetyAlert,
    SensorReading,
)

DEMO_TRACK: list[tuple[float, float]] = [
    (76.7832, 8.6336),
    (76.7819, 8.6339),
    (76.7805, 8.6344),
    (76.7791, 8.6350),
    (76.7778, 8.6355),
    (76.7767, 8.6361),
]

DEMO_ROUTE_DISCLAIMER = (
    "DEMO DATA — Simulated route from FastAPI placeholder. "
    "Replace with navigable-water A* graph before real marine use."
)


def _haversine_km(p1: list[float], p2: list[float]) -> float:
    r = 6371.0
    lat1, lon1 = math.radians(p1[1]), math.radians(p1[0])
    lat2, lon2 = math.radians(p2[1]), math.radians(p2[0])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def _line_length_km(coords: list[list[float]]) -> float:
    total = sum(_haversine_km(coords[i - 1], coords[i]) for i in range(1, len(coords)))
    return round(total, 2)


class MarineSimulator:
    def __init__(self) -> None:
        self.scenario: DemoScenarioId = "normal"
        self.tick: int = 0
        self.read_alert_ids: set[str] = set()
        self.controls: dict = {
            "mode": "MANUAL",
            "throttle_mode": "NORMAL",
            "throttle_pct": 45,
            "steering_deg": 0,
            "direction": "FORWARD",
            "estop": False,
            "anchor_dropped": False,
            "nav_lights_on": True,
            "sos_active": False,
            "last_command_at": None,
            "last_command_by": None,
        }

    def update_controls(self, patch: dict, actor: str = "admin") -> dict:
        for key in (
            "mode",
            "throttle_mode",
            "throttle_pct",
            "steering_deg",
            "direction",
            "estop",
            "anchor_dropped",
            "nav_lights_on",
            "sos_active",
        ):
            if patch.get(key) is not None:
                self.controls[key] = patch[key]
        if self.controls["estop"]:
            self.controls["throttle_pct"] = 0
            self.controls["direction"] = "STOP"
            self.controls["mode"] = "STANDBY"
        if self.controls["anchor_dropped"]:
            self.controls["mode"] = "ANCHORED"
        self.controls["last_command_at"] = datetime.now(timezone.utc).isoformat()
        self.controls["last_command_by"] = actor
        return dict(self.controls)

    def set_scenario(self, scenario: DemoScenarioId) -> None:
        self.scenario = scenario

    def get_boat(self, boat_id: str = settings.boat_id) -> BoatStatus:
        self.tick += 1
        now = datetime.now(timezone.utc)
        idx = self.tick % len(DEMO_TRACK)
        nxt = (idx + 1) % len(DEMO_TRACK)
        lng, lat = DEMO_TRACK[idx]
        nlng, nlat = DEMO_TRACK[nxt]
        heading = round((math.degrees(math.atan2(nlng - lng, nlat - lat)) + 360) % 360)

        if self.scenario == "connection_lost":
            return BoatStatus(
                boat_id=boat_id,
                name=boat_id,
                harbour=settings.harbour_name,
                latitude=DEMO_TRACK[1][1],
                longitude=DEMO_TRACK[1][0],
                speed_mps=None,
                heading_deg=None,
                mode="STANDBY",
                connection_status="OFFLINE",
                last_update=(now - timedelta(minutes=4)).isoformat(),
                movement_label="Connection lost",
            )
        if self.scenario == "gps_loss":
            return BoatStatus(
                boat_id=boat_id,
                name=boat_id,
                harbour=settings.harbour_name,
                latitude=None,
                longitude=None,
                speed_mps=None,
                heading_deg=None,
                mode="MANUAL",
                connection_status="ONLINE",
                last_update=now.isoformat(),
                movement_label="No GPS signal",
            )
        if self.scenario == "stale_data":
            return BoatStatus(
                boat_id=boat_id,
                name=boat_id,
                harbour=settings.harbour_name,
                latitude=DEMO_TRACK[2][1],
                longitude=DEMO_TRACK[2][0],
                speed_mps=2.1,
                heading_deg=290,
                mode="MANUAL",
                connection_status="ONLINE",
                last_update=(now - timedelta(seconds=95)).isoformat(),
                movement_label="Outdated reading",
            )

        speed = (
            1.2 if self.scenario == "shallow_water" else 1.7 if self.scenario == "high_motion" else 2.8
        )
        if self.controls["anchor_dropped"] or self.controls["mode"] == "ANCHORED":
            speed = 0.08
        elif self.controls["mode"] == "STANDBY" or self.controls["throttle_mode"] == "STOP":
            speed = 0.2
        elif self.controls["throttle_mode"] == "SLOW":
            speed = min(speed, 1.35)
        return BoatStatus(
            boat_id=boat_id,
            name=boat_id,
            harbour=settings.harbour_name,
            latitude=round(lat + math.cos(self.tick * 0.5) * 0.0002, 5),
            longitude=round(lng + math.sin(self.tick * 0.7) * 0.00025, 5),
            speed_mps=round(speed + math.sin(self.tick * 0.6) * 0.1, 2),
            heading_deg=heading,
            mode=self.controls["mode"],
            throttle_mode=self.controls["throttle_mode"],
            anchor_dropped=self.controls["anchor_dropped"],
            nav_lights_on=self.controls["nav_lights_on"],
            sos_active=self.controls["sos_active"],
            connection_status="ONLINE",
            last_update=now.isoformat(),
            movement_label=(
                "SOS beacon active"
                if self.controls["sos_active"]
                else "Anchored (holding position)"
                if self.controls["anchor_dropped"]
                else "Strong wave movement"
                if self.scenario == "high_motion"
                else "Moving steadily"
            ),
        )

    def get_sensors(self) -> list[SensorReading]:
        now = datetime.now(timezone.utc)
        now_iso = now.isoformat()
        stale_iso = (now - timedelta(seconds=95)).isoformat()
        offline_iso = (now - timedelta(minutes=4)).isoformat()

        if self.scenario == "connection_lost":
            return [
                SensorReading(sensor_id="GPS-01", label="GPS Location", value=None, unit="satellites", timestamp=offline_iso, status="OFFLINE", valid=False, note="Boat offline (simulated)"),
                SensorReading(sensor_id="DEP-01", label="Water Depth", value=None, unit="m", timestamp=offline_iso, status="OFFLINE", valid=False, note="Boat offline (simulated)"),
                SensorReading(sensor_id="IMU-01", label="Boat Motion", value=None, unit="index", timestamp=offline_iso, status="OFFLINE", valid=False, note="Boat offline (simulated)"),
            ]
        if self.scenario == "stale_data":
            return [
                SensorReading(sensor_id="GPS-01", label="GPS Location", value=7, unit="satellites", timestamp=stale_iso, status="STALE", valid=True, note="Outdated GPS reading"),
                SensorReading(sensor_id="DEP-01", label="Water Depth", value=5.8, unit="m", timestamp=stale_iso, status="STALE", valid=True, note="Outdated depth reading"),
                SensorReading(sensor_id="IMU-01", label="Boat Motion", value=2.3, unit="index", timestamp=stale_iso, status="STALE", valid=True, note="Outdated motion reading"),
            ]

        depth = round(1.5 + abs(math.sin(self.tick * 0.7)) * 0.3, 1) if self.scenario == "shallow_water" else round(6.1 + math.sin(self.tick * 0.5) * 0.5, 1)
        motion = round(5.8 + abs(math.sin(self.tick * 0.6)) * 0.8, 1) if self.scenario == "high_motion" else round(2.2 + abs(math.sin(self.tick * 0.7)) * 0.8, 1)

        return [
            SensorReading(
                sensor_id="GPS-01",
                label="GPS Location",
                value=None if self.scenario == "gps_loss" else 9,
                unit="satellites",
                timestamp=now_iso,
                status="ERROR" if self.scenario == "gps_loss" else "OK",
                valid=self.scenario != "gps_loss",
                note="No satellite fix (simulated)" if self.scenario == "gps_loss" else "Simulated strong GPS lock",
            ),
            SensorReading(
                sensor_id="DEP-01",
                label="Water Depth",
                value=None if self.scenario == "depth_failure" else depth,
                unit="m",
                timestamp=now_iso,
                status="ERROR" if self.scenario == "depth_failure" else ("WARNING" if self.scenario == "shallow_water" else "OK"),
                valid=self.scenario != "depth_failure",
                note="Depth sensor not responding" if self.scenario == "depth_failure" else "Simulated reading",
            ),
            SensorReading(
                sensor_id="IMU-01",
                label="Boat Motion",
                value=motion,
                unit="index",
                timestamp=now_iso,
                status="WARNING" if self.scenario == "high_motion" else "OK",
                valid=True,
                note="Strong rolling simulated" if self.scenario == "high_motion" else "Simulated calm motion",
            ),
        ]

    def get_alerts(self, boat_id: str = settings.boat_id) -> list[SafetyAlert]:
        now = datetime.now(timezone.utc)
        alerts = [
            SafetyAlert(
                id="alert-demo-zone",
                boat_id=boat_id,
                title="Navigation area marked as dangerous (DEMO)",
                explanation="Simulated north shoal hazard active for dashboard testing.",
                severity="DANGER",
                timestamp=(now - timedelta(minutes=28)).isoformat(),
                location_label="North Breakwater Approach (Demo Zone)",
                latitude=8.6368,
                longitude=76.7848,
                precaution="Keep away from marked danger zones and follow local harbour notices.",
                read="alert-demo-zone" in self.read_alert_ids,
            ),
            SafetyAlert(
                id="alert-route-info",
                boat_id=boat_id,
                title="Demo route information active",
                explanation="Routes from FastAPI are simulated placeholders until a navigable-water graph is connected.",
                severity="INFO",
                timestamp=(now - timedelta(minutes=55)).isoformat(),
                location_label=settings.harbour_name,
                precaution="Always verify conditions directly at sea.",
                read="alert-route-info" in self.read_alert_ids,
            ),
        ]
        if self.scenario == "shallow_water":
            alerts.insert(
                0,
                SafetyAlert(
                    id="alert-shallow-water",
                    boat_id=boat_id,
                    title="Shallow water detected",
                    explanation="Simulated depth dropped below the 2.0 m demo danger limit.",
                    severity="DANGER",
                    timestamp=now.isoformat(),
                    location_label="Harbour Approach West (Demo)",
                    precaution="Slow down immediately and move toward deeper water.",
                    read="alert-shallow-water" in self.read_alert_ids,
                ),
            )
        return alerts

    def calculate_routes(self, boat_id: str, destination_id: str) -> list[NavigationRoute]:
        routes_by_dest: dict[str, tuple[str, list[list[float]], list[list[float]]]] = {
            "dest-harbour-gate": (
                "Muthalappozhi Harbour Gate (Demo)",
                [[76.7767, 8.6361], [76.7785, 8.6349], [76.7808, 8.6337], [76.7834, 8.6334], [76.7852, 8.6333]],
                [[76.7767, 8.6361], [76.7775, 8.6321], [76.7815, 8.6308], [76.7845, 8.6322], [76.7852, 8.6333]],
            ),
            "dest-south-channel": (
                "South Offshore Point (Demo)",
                [[76.7805, 8.6344], [76.7768, 8.6335], [76.7734, 8.6302], [76.7712, 8.6264], [76.7695, 8.6228]],
                [[76.7805, 8.6344], [76.7802, 8.6295], [76.7771, 8.6254], [76.7732, 8.6234], [76.7695, 8.6228]],
            ),
            "dest-north-buoy": (
                "North Reference Buoy (Demo)",
                [[76.7805, 8.6344], [76.7765, 8.6352], [76.7724, 8.6382], [76.7694, 8.6421], [76.7662, 8.6458]],
                [[76.7805, 8.6344], [76.7791, 8.6392], [76.7751, 8.6435], [76.7704, 8.6452], [76.7662, 8.6458]],
            ),
            "dest-west-fishing": (
                "West Fishing Ground (Demo)",
                [[76.7832, 8.6336], [76.7804, 8.6343], [76.7768, 8.6351], [76.7722, 8.6359], [76.7674, 8.6363], [76.7625, 8.6365]],
                [[76.7832, 8.6336], [76.7801, 8.6311], [76.7745, 8.6308], [76.7689, 8.6327], [76.7648, 8.6348], [76.7625, 8.6365]],
            ),
        }
        name, rec_coords, alt_coords = routes_by_dest.get(
            destination_id, routes_by_dest["dest-west-fishing"]
        )
        rec_dist = _line_length_km(rec_coords)
        alt_dist = _line_length_km(alt_coords)

        return [
            NavigationRoute(
                id=f"api-rec-{destination_id}",
                boat_id=boat_id,
                name=f"Recommended Demo Path → {name}",
                destination_id=destination_id,
                destination_name=name,
                is_recommended=True,
                distance_km=rec_dist,
                estimated_time_min=max(4, round((rec_dist / 10.0) * 60)),
                risk_level="SAFE",
                warnings=["Simulated path avoids marked demo danger zones. Verify sea conditions directly."],
                geometry=GeoJsonLineString(coordinates=rec_coords),
                source="FASTAPI_DEMO_GRAPH",
                is_simulated=True,
                disclaimer=DEMO_ROUTE_DISCLAIMER,
            ),
            NavigationRoute(
                id=f"api-alt-{destination_id}",
                boat_id=boat_id,
                name=f"Alternative Demo Path → {name}",
                destination_id=destination_id,
                destination_name=name,
                is_recommended=False,
                distance_km=alt_dist,
                estimated_time_min=max(6, round((alt_dist / 9.0) * 60)),
                risk_level="CAUTION",
                warnings=["Alternative demo track passes closer to a simulated caution area."],
                geometry=GeoJsonLineString(coordinates=alt_coords),
                source="FASTAPI_DEMO_GRAPH",
                is_simulated=True,
                disclaimer=DEMO_ROUTE_DISCLAIMER,
            ),
        ]


simulator = MarineSimulator()
