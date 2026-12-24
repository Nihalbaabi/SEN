import os
from dataclasses import dataclass, field


@dataclass
class Settings:
    app_name: str = "NaviQ HydroTwin API"
    version: str = "1.0.0"
    data_mode: str = os.getenv("DATA_MODE", "MOCK").upper()
    boat_id: str = os.getenv("BOAT_ID", "SEN-07")
    harbour_name: str = os.getenv("HARBOUR_NAME", "Muthalappozhi Harbour")
    frontend_origins: list[str] = field(
        default_factory=lambda: [
            o.strip()
            for o in os.getenv(
                "FRONTEND_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
            ).split(",")
            if o.strip()
        ]
    )
    firebase_database_url: str = os.getenv("FIREBASE_DATABASE_URL", "")
    firebase_service_account_path: str = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "")

    # Unvalidated demo thresholds (must match frontend src/config/thresholds.ts)
    depth_danger_below_m: float = 2.0
    depth_caution_below_m: float = 3.5
    motion_caution_above: float = 4.5
    motion_danger_above: float = 7.0
    stale_after_sec: float = 20.0


settings = Settings()
