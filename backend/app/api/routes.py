from fastapi import APIRouter
from app.config.settings import settings
from app.schemas.navigation import (
    BoatControlRequest,
    BoatStatus,
    NavigationRoute,
    RiskAssessment,
    RouteCalculateRequest,
    SafetyAlert,
    ScenarioRequest,
    SensorReading,
)
from app.services.safety_engine import evaluate_safety_status
from app.simulation.simulator import simulator

router = APIRouter(prefix="/api")


@router.get("/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.version,
        "mode": settings.data_mode,
        "boat_id": settings.boat_id,
        "scenario": simulator.scenario,
    }


@router.get("/boat/{boat_id}", response_model=BoatStatus)
def get_boat(boat_id: str) -> BoatStatus:
    return simulator.get_boat(boat_id)


@router.get("/boat/{boat_id}/controls")
@router.get("/boat/{boat_id}/commands")
def get_boat_controls(boat_id: str) -> dict:
    """Latest command state that ESP32 / SEN-07 reads continuously."""
    return {"boat_id": boat_id, "commands": simulator.controls, "controls": simulator.controls, "is_simulated": True}


@router.post("/boat/{boat_id}/control")
def update_boat_controls(boat_id: str, payload: BoatControlRequest) -> dict:
    """
    Demo control state endpoint for SEN-07.
    Real ESP32 actuation requires authenticated command signing & server-side
    authorization (never unauthenticated writes from browsers).
    """
    updated = simulator.update_controls(payload.model_dump(exclude_none=True), actor=payload.actor)
    return {"status": "ok", "boat_id": boat_id, "controls": updated, "is_simulated": True}


@router.get("/sensors/{boat_id}", response_model=list[SensorReading])
def get_sensors(boat_id: str) -> list[SensorReading]:  # noqa: ARG001
    return simulator.get_sensors()


@router.get("/risk/{boat_id}", response_model=RiskAssessment)
def get_risk(boat_id: str) -> RiskAssessment:
    boat = simulator.get_boat(boat_id)
    sensors = simulator.get_sensors()
    return evaluate_safety_status(boat, sensors)


@router.get("/routes/{boat_id}", response_model=list[NavigationRoute])
def get_routes(boat_id: str) -> list[NavigationRoute]:
    return simulator.calculate_routes(boat_id, "dest-west-fishing")


@router.post("/routes/calculate", response_model=list[NavigationRoute])
def calculate_routes(payload: RouteCalculateRequest) -> list[NavigationRoute]:
    """
    Placeholder route endpoint returning simulated GeoJSON paths.
    Future version: replace simulator.calculate_routes() with an A* search over
    a validated navigable-water graph incorporating hazards and vessel draft.
    """
    return simulator.calculate_routes(payload.boat_id, payload.destination_id)


@router.get("/alerts/{boat_id}", response_model=list[SafetyAlert])
def get_alerts(boat_id: str) -> list[SafetyAlert]:
    return simulator.get_alerts(boat_id)


@router.post("/alerts/{boat_id}/{alert_id}/read")
def mark_alert_read(boat_id: str, alert_id: str) -> dict:  # noqa: ARG001
    simulator.read_alert_ids.add(alert_id)
    return {"status": "ok", "alert_id": alert_id, "read": True}


@router.post("/scenario")
def set_scenario(payload: ScenarioRequest) -> dict:
    simulator.set_scenario(payload.scenario)
    return {"status": "ok", "scenario": simulator.scenario}
