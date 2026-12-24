from datetime import datetime, timezone
from app.config.settings import settings
from app.schemas.navigation import BoatStatus, RiskAssessment, RiskComponent, SensorReading


def _age_seconds(iso_ts: str, now: datetime) -> float:
    try:
        parsed = datetime.fromisoformat(iso_ts.replace("Z", "+00:00"))
        return max(0.0, (now - parsed).total_seconds())
    except ValueError:
        return float("inf")


def _sensor_usable(sensor: SensorReading | None, stale_limit: float, now: datetime) -> tuple[bool, str]:
    if sensor is None:
        return False, "Sensor reading is missing."
    if sensor.status == "OFFLINE":
        return False, f"{sensor.label} is offline."
    if sensor.status == "ERROR":
        return False, f"{sensor.label} reported an error."
    if not sensor.valid or sensor.value is None:
        return False, f"{sensor.label} reading is invalid or missing."
    age = _age_seconds(sensor.timestamp, now)
    if sensor.status == "STALE" or age > stale_limit:
        return False, f"{sensor.label} data is outdated ({int(age)}s old)."
    return True, "Fresh valid reading."


def evaluate_safety_status(boat: BoatStatus, sensors: list[SensorReading]) -> RiskAssessment:
    """Non-averaging marine safety evaluator using unvalidated demo thresholds."""
    now = datetime.now(timezone.utc)
    sensor_map = {s.sensor_id: s for s in sensors}
    warnings: list[str] = []
    offline = boat.connection_status != "ONLINE"

    dep = sensor_map.get("DEP-01")
    dep_ok, dep_msg = _sensor_usable(dep, settings.stale_after_sec, now)
    if offline:
        depth_risk = RiskComponent(
            level="UNKNOWN",
            label="Depth unavailable",
            reason="Cannot read water depth while boat is offline.",
            valueLabel="No live reading",
            isStaleOrInvalid=True,
        )
    elif not dep_ok or dep is None or dep.value is None:
        depth_risk = RiskComponent(
            level="UNKNOWN",
            label="Depth data unavailable",
            reason=dep_msg,
            valueLabel="No valid reading",
            isStaleOrInvalid=True,
        )
        warnings.append(dep_msg)
    elif dep.value < settings.depth_danger_below_m:
        depth_risk = RiskComponent(
            level="DANGER",
            label="Shallow water danger",
            reason=f"Simulated depth ({dep.value:.1f} m) is below demo danger limit.",
            valueLabel=f"{dep.value:.1f} m",
            isStaleOrInvalid=False,
        )
        warnings.append("Very shallow water detected. Slow down and check surroundings.")
    elif dep.value < settings.depth_caution_below_m:
        depth_risk = RiskComponent(
            level="CAUTION",
            label="Getting shallow",
            reason=f"Simulated depth ({dep.value:.1f} m) is below demo caution limit.",
            valueLabel=f"{dep.value:.1f} m",
            isStaleOrInvalid=False,
        )
        warnings.append("Water depth is getting lower. Move carefully.")
    else:
        depth_risk = RiskComponent(
            level="SAFE",
            label="Depth within demo range",
            reason=f"Simulated depth ({dep.value:.1f} m) is above demo caution limit.",
            valueLabel=f"{dep.value:.1f} m",
            isStaleOrInvalid=False,
        )

    imu = sensor_map.get("IMU-01")
    imu_ok, imu_msg = _sensor_usable(imu, settings.stale_after_sec, now)
    if offline:
        motion_risk = RiskComponent(
            level="UNKNOWN",
            label="Motion unavailable",
            reason="Cannot check boat rolling while boat is offline.",
            valueLabel="No live reading",
            isStaleOrInvalid=True,
        )
    elif not imu_ok or imu is None or imu.value is None:
        motion_risk = RiskComponent(
            level="UNKNOWN",
            label="Motion data unavailable",
            reason=imu_msg,
            valueLabel="No valid reading",
            isStaleOrInvalid=True,
        )
        warnings.append(imu_msg)
    elif imu.value > settings.motion_danger_above:
        motion_risk = RiskComponent(
            level="DANGER",
            label="Severe boat movement",
            reason=f"Simulated motion ({imu.value:.1f}/10) exceeds demo danger limit.",
            valueLabel=f"{imu.value:.1f} / 10",
            isStaleOrInvalid=False,
        )
        warnings.append("Extreme boat movement detected. Secure gear immediately.")
    elif imu.value > settings.motion_caution_above:
        motion_risk = RiskComponent(
            level="CAUTION",
            label="Strong boat movement",
            reason=f"Simulated motion ({imu.value:.1f}/10) exceeds demo caution limit.",
            valueLabel=f"{imu.value:.1f} / 10",
            isStaleOrInvalid=False,
        )
        warnings.append("Strong boat movement detected. Reduce speed and keep balance.")
    else:
        motion_risk = RiskComponent(
            level="SAFE",
            label="Steady boat",
            reason=f"Simulated motion ({imu.value:.1f}/10) is steady in demo range.",
            valueLabel=f"{imu.value:.1f} / 10",
            isStaleOrInvalid=False,
        )

    gps = sensor_map.get("GPS-01")
    gps_ok, gps_msg = _sensor_usable(gps, settings.stale_after_sec, now)
    has_coords = boat.latitude is not None and boat.longitude is not None
    if offline:
        data_quality = RiskComponent(
            level="UNKNOWN",
            label="Boat offline",
            reason="Connection to SEN-07 is lost.",
            valueLabel="Offline",
            isStaleOrInvalid=True,
        )
        warnings.insert(0, "Boat connection lost. Do not treat old data as safe.")
    elif not gps_ok or not has_coords:
        data_quality = RiskComponent(
            level="UNKNOWN",
            label="GPS signal unavailable",
            reason="No valid boat GPS coordinates available." if not has_coords else gps_msg,
            valueLabel="No GPS fix",
            isStaleOrInvalid=True,
        )
        warnings.append("GPS signal unavailable. Map position cannot be trusted.")
    elif depth_risk.isStaleOrInvalid or motion_risk.isStaleOrInvalid:
        data_quality = RiskComponent(
            level="UNKNOWN",
            label="Incomplete sensor data",
            reason="One or more safety sensors are missing, invalid, or outdated.",
            valueLabel="Partial data",
            isStaleOrInvalid=True,
        )
    else:
        data_quality = RiskComponent(
            level="SAFE",
            label="All sensors reporting",
            reason="GPS, depth, and motion sensors are online and fresh.",
            valueLabel="Good",
            isStaleOrInvalid=False,
        )

    levels = [depth_risk.level, motion_risk.level, data_quality.level]
    if "DANGER" in levels:
        overall = "DANGER"
        headline = "Dangerous conditions"
        summary = warnings[0] if warnings else "A critical demo safety limit was crossed."
    elif offline or "UNKNOWN" in levels:
        overall = "UNKNOWN"
        headline = "Data unavailable"
        summary = "Important sensor data is missing, outdated, or boat is offline."
    elif "CAUTION" in levels:
        overall = "CAUTION"
        headline = "Caution"
        summary = warnings[0] if warnings else "One or more demo readings need extra care."
    else:
        overall = "SAFE"
        headline = "Conditions appear safe"
        summary = "All simulated sensors are reporting normal demo values."

    return RiskAssessment(
        boat_id=boat.boat_id,
        overall_status=overall,
        headline=headline,
        summary=summary,
        depth_risk=depth_risk,
        motion_risk=motion_risk,
        data_quality=data_quality,
        active_warnings=list(dict.fromkeys(warnings)),
        evaluated_at=now.isoformat(),
        using_unvalidated_demo_thresholds=True,
    )
