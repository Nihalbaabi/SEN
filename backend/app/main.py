import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import router as api_router
from app.config.settings import settings
from app.services.safety_engine import evaluate_safety_status
from app.simulation.simulator import simulator

app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description=(
        "Backend API for NaviQ (HydroTwin – Fisherman Interface) "
        "serving simulated marine navigation telemetry and prepared for Firebase Admin SDK."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.websocket("/ws/live/{boat_id}")
async def live_telemetry_ws(websocket: WebSocket, boat_id: str) -> None:
    await websocket.accept()
    try:
        while True:
            boat = simulator.get_boat(boat_id)
            sensors = simulator.get_sensors()
            risk = evaluate_safety_status(boat, sensors)
            await websocket.send_json(
                {
                    "boat": boat.model_dump(),
                    "sensors": {s.sensor_id: s.model_dump() for s in sensors},
                    "risk": risk.model_dump(),
                    "scenario": simulator.scenario,
                    "is_simulated": True,
                }
            )
            await asyncio.sleep(3.0)
    except WebSocketDisconnect:
        return
