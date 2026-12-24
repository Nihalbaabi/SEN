"""
Firebase Admin SDK integration scaffold for live ESP32 / Firebase telemetry.

NOTE:
- FastAPI does NOT automatically receive Firebase updates.
- When switching DATA_MODE=FIREBASE, install `firebase-admin`, configure
  FIREBASE_SERVICE_ACCOUNT_PATH and FIREBASE_DATABASE_URL in backend/.env,
  and call `start_rtdb_listener(...)` explicitly on startup.
- Never place service-account JSON inside frontend folders.
"""
from typing import Callable, Optional
from app.config.settings import settings


class FirebaseAdminService:
    def __init__(self) -> None:
        self._initialized = False

    @property
    def is_ready(self) -> bool:
        return self._initialized

    def initialize(self) -> bool:
        if settings.data_mode != "FIREBASE":
            return False
        if not settings.firebase_service_account_path or not settings.firebase_database_url:
            return False
        # Lazy import so MOCK mode runs without firebase-admin installed
        import firebase_admin  # type: ignore
        from firebase_admin import credentials  # type: ignore

        if not firebase_admin._apps:
            cred = credentials.Certificate(settings.firebase_service_account_path)
            firebase_admin.initialize_app(cred, {"databaseURL": settings.firebase_database_url})
        self._initialized = True
        return True

    def start_rtdb_listener(
        self,
        boat_id: str,
        on_update: Callable[[dict], None],
    ) -> Optional[object]:
        if not self._initialized:
            return None
        from firebase_admin import db  # type: ignore

        ref = db.reference(f"boat/{boat_id}/latest")
        return ref.listen(lambda event: on_update(event.data or {}))


firebase_admin_service = FirebaseAdminService()
