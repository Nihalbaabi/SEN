# NaviQ — HydroTwin Fisherman Navigation Dashboard

A responsive, mobile-first web application built for fishermen operating near **Muthalappozhi Harbour, Kerala, India**.
Designed with simple English, large readable text, touch-friendly buttons, outdoor sunlight contrast mode, and clear safety states (`Safe` / `Caution` / `Danger` / `Data unavailable`).

> **Important Safety Notice:** The boat hardware (ESP32) and validated hydrographic charts are still under development. All default boat positions, depths, danger zones, and routes are **simulated DEMO DATA** and must **never** be used for real marine navigation.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, shadcn/ui-style components, Lucide React, Recharts
- **Mapping:** MapLibre GL JS + OpenStreetMap-compatible vector tiles (OpenFreeMap, keyless by default) + GeoJSON overlays + automatic offline fallback coastline
- **Backend:** Python FastAPI, Pydantic v2, Uvicorn, WebSockets
- **Database / Auth (Ready to connect):** Firebase Realtime Database, Cloud Firestore, Firebase Authentication

---

## Folder Structure

```text
SEN/
├── public/map-data/             # Standalone GeoJSON demo overlays
│   ├── harbour-features.geojson
│   ├── boat-position.geojson
│   ├── routes.geojson
│   ├── caution-zones.geojson
│   ├── danger-zones.geojson
│   ├── restricted-zones.geojson
│   └── unknown-zones.geojson
├── src/
│   ├── components/
│   │   ├── alerts/              # AlertCard
│   │   ├── boat/                # SensorStatusCard, LiveMiniChart
│   │   ├── common/              # SafetyBadge, DemoScenarioPicker, DataStatePanel
│   │   ├── dashboard/           # SafetyStatusCard, MetricTile
│   │   ├── layout/              # AppShell (mobile bottom bar + desktop sidebar), DemoModeBanner, NaviQLogo
│   │   ├── map/                 # NavigationMap, BoatMarker, RouteLayer, DangerZoneLayer,
│   │   │                        # CautionZoneLayer, MapLegend, MapControls, RouteInformationPanel
│   │   └── ui/                  # Button, Card, Badge
│   ├── config/                  # appConfig.ts, thresholds.ts
│   ├── hooks/                   # useNavigationData.tsx, useCurrentTime.ts
│   ├── pages/                   # HomePage, NavigationPage, RoutesPage, AlertsPage, MyBoatPage, LoginPage
│   ├── services/
│   │   ├── api/                 # FastAPI REST & WebSocket client
│   │   ├── auth/                # AuthContext (Demo login + Firebase Auth bridge)
│   │   ├── firebase/            # RTDB + Firestore + Auth modules
│   │   ├── mock/                # mockBoat, mockSensors, mockAlerts, mockRoutes, mockMapZones, mockProvider
│   │   ├── safety/              # Pure non-averaging safety status engine
│   │   └── dataProvider.ts      # Switches cleanly between MOCK / API / FIREBASE
│   ├── types/navigation.ts      # Shared data models
│   └── utils/                   # formatters, geo helpers, cn
├── backend/
│   ├── app/
│   │   ├── api/routes.py        # REST endpoints
│   │   ├── config/settings.py   # Environment settings & demo thresholds
│   │   ├── schemas/navigation.py# Pydantic schemas
│   │   ├── services/            # safety_engine.py, firebase_admin_service.py
│   │   ├── simulation/          # simulator.py (mirrors 7 demo scenarios)
│   │   └── main.py              # FastAPI app, CORS & WebSocket /ws/live/SEN-07
│   ├── .env.example
│   └── requirements.txt
├── .env.example
└── README.md
```

---

## Installation & Running Locally

### 1. Frontend Setup

```bash
npm install
cp .env.example .env.local   # Optional — MOCK mode works with zero setup
npm run dev
```

Open `http://localhost:5173`.

Build check:
```bash
npm run typecheck
npm run build
```

### 2. Backend Setup (Optional — FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Interactive API docs: `http://127.0.0.1:8000/docs`

### Available REST & WebSocket Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check & active scenario |
| GET | `/api/boat/SEN-07` | Latest boat position, speed, heading, mode, anchor, lights, SOS, connection status |
| GET | `/api/boat/SEN-07/controls` | Current SEN-07 simulated control state |
| POST | `/api/boat/SEN-07/control` | Update SEN-07 simulated control state (demo only) |
| GET | `/api/sensors/SEN-07` | Readings for `GPS-01`, `DEP-01`, `IMU-01` |
| GET | `/api/risk/SEN-07` | Calculated safety assessment |
| GET | `/api/routes/SEN-07` | Current demo GeoJSON routes |
| POST | `/api/routes/calculate` | Calculate demo routes (placeholder for future A* graph) |
| GET | `/api/alerts/SEN-07` | Safety alerts list |
| POST | `/api/alerts/SEN-07/{alert_id}/read` | Mark an alert as read |
| POST | `/api/scenario` | Switch simulated backend scenario |
| WS | `/ws/live/SEN-07` | Live telemetry updates every 3 seconds |

## Separate Fisherman & Admin Sessions

NaviQ maintains **independent persistent sessions** for Fisherman and Admin roles (`naviq_session_fisherman` and `naviq_session_admin` in Demo Mode):

- **Fisherman Session (`/`, `/map`, `/routes`, `/alerts`)**
  - Clean, read-only marine safety & navigation experience (Home, Satellite Map, Safe Routes, Safety Alerts). Vessel motor controls and the separate Boat tab are removed from the Fisherman session.
- **Admin Session (`/admin`)**
  - Completely separate workspace (`AdminShell` + `AdminPage` + `AdminBoatController`) where the Admin controls **SEN-07** navigation (directional thrusters, throttle %, steering angle, operating mode `MANUAL`/`AUTO_ROUTE`/`ANCHORED`/`STANDBY`, anchor, nav lights, SOS, and Emergency Stop).
  - Commands are written to Firebase Realtime Database at `commands/SEN-07/latest` (and logged under `commands/SEN-07/history`), which the **ESP32 onboard SEN-07** reads continuously to take action.
  - Also lets Admin tune unvalidated demo safety thresholds in real time and broadcast custom safety alerts.
- **Production Security Note:** Client-side role switching is for **Demo Mode only**. When connecting live Firebase (`VITE_DATA_MODE=FIREBASE`), assign `admin: true` via Firebase Auth custom claims and enforce control/write permissions in Security Rules and authenticated backend endpoints.

---

## Mock Data System & Demo Scenarios

Use the **Demo Scenario Tester** in the top banner or on the Home, Alerts, and My Boat pages to test all 7 required states:

1. **Normal Conditions** → `Conditions appear safe`
2. **Shallow Water Warning** → `Dangerous conditions` (depth < 2.0 m demo limit)
3. **Strong Boat Movement** → `Caution` (motion > 4.5/10 demo limit)
4. **GPS Signal Unavailable** → `Data unavailable`
5. **Depth Sensor Failure** → `Data unavailable`
6. **Boat Connection Lost** → `Data unavailable` (offline boat is never marked safe)
7. **Outdated Sensor Data** → `Data unavailable` (stale readings > 20s rejected)

All thresholds live in `src/config/thresholds.ts` and `backend/app/config/settings.py` and are clearly marked as **unvalidated demo thresholds**.

---

## Connecting Live Firebase Data

### Realtime Database Paths (read-only for fisherman client)
- `boat/SEN-07/latest`
- `sensors/SEN-07/GPS-01/latest`
- `sensors/SEN-07/DEP-01/latest`
- `sensors/SEN-07/IMU-01/latest`
- `risk/SEN-07/latest`

### Cloud Firestore Collections
- `users`
- `alerts`
- `routes`
- `sensor_history`
- `configurations`

### Steps to Switch from `MOCK` to `FIREBASE`
1. Create a Firebase project and enable **Authentication (Email/Password)**, **Realtime Database**, and **Cloud Firestore**.
2. Copy `.env.example` to `.env.local` and fill in your public web app config (`VITE_FIREBASE_*`).
3. Set `VITE_DATA_MODE=FIREBASE` in `.env.local`.
4. Ensure Firestore/RTDB security rules **deny** unauthorized clients from writing boat-control commands or sensor readings.
5. On the backend, uncomment `firebase-admin` in `backend/requirements.txt`, set `DATA_MODE=FIREBASE`, `FIREBASE_DATABASE_URL`, and `FIREBASE_SERVICE_ACCOUNT_PATH` in `backend/.env`. **Never place service-account JSON inside frontend files.**
6. Restart the frontend (`npm run dev`). The DEMO MODE banner disappears automatically when live Firebase data is active.

To connect the FastAPI backend instead of the browser mock simulator, set `VITE_DATA_MODE=API` in `.env.local`.

---

## Google Maps Platform (2D Satellite & 3D Maps) + MapLibre Fallback

NaviQ uses a **common map-provider interface** (`MapEngineHandle` in `src/types/map.ts`) so boat tracking, GeoJSON hazard zones, routes, and safety logic stay completely independent of the map renderer.

### 1. APIs Used
When `VITE_GOOGLE_MAPS_API_KEY` is configured in `.env.local`:
- **Maps JavaScript API** (`google.maps.importLibrary("maps")`) — 2D top-down **SATELLITE** (default) and **HYBRID** views ([GoogleMap2D.tsx](file:///c:/Users/ASUS/Desktop/SEN/src/components/map/GoogleMap2D.tsx)).
- **Google Maps 3D Maps API** (`google.maps.importLibrary("maps3d")`) — immersive **3D VIEW** using `Map3DElement`, `Polygon3DElement`, `Polyline3DElement`, and `Marker3DElement` ([GoogleMap3D.tsx](file:///c:/Users/ASUS/Desktop/SEN/src/components/map/GoogleMap3D.tsx)). Does **not** use deprecated 45° imagery features.
- **Places API (New)** (`google.maps.importLibrary("places")`) — location search via `Place.searchByText` ([geocodingService.ts](file:///c:/Users/ASUS/Desktop/SEN/src/services/map/geocodingService.ts)).

When `VITE_GOOGLE_MAPS_API_KEY` is blank (or if Google Maps auth fails), NaviQ automatically uses **MapLibre GL JS + Esri World Imagery** satellite tiles and **Komoot Photon** search as a keyless fallback.

### 2. Google Cloud Setup, Billing & Key Restrictions
1. Open [Google Cloud Console](https://console.cloud.google.com/) and create/select a project.
2. **Enable Billing** on the project (required by Google Maps Platform for Maps JS, 3D Maps, and Places API; includes monthly free-tier credit).
3. Enable these APIs under **APIs & Services → Library**:
   - **Maps JavaScript API**
   - **Places API (New)**
4. Create an API key under **APIs & Services → Credentials**.
5. **Restrict the API key** (critical for security):
   - *Application restrictions:* **Websites (HTTP referrers)** → add your permitted domains, e.g.:
     - `http://localhost:5173/*`
     - `http://127.0.0.1:5173/*`
     - `https://your-production-domain.com/*`
   - *API restrictions:* Restrict key to **Maps JavaScript API** and **Places API (New)** only.
6. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_GOOGLE_MAPS_API_KEY=your_restricted_api_key
   VITE_MAP_ENGINE=auto
   ```
7. Restart the dev server (`npm run dev`).

### 3. Regional 3D Coverage Limitations
- Photorealistic 3D **buildings** are only available in cities/areas covered by Google's 3D tiles catalog.
- Coastal, rural, river, and harbour locations without 3D building coverage (including parts of Kerala) will display **3D terrain/satellite imagery** or gracefully fall back to **2D Satellite** if `maps3d` is unavailable on the device/browser.

---

## Satellite Map Tiles, Search & Attribution (MapLibre Fallback)

The Navigation Map (`/map`) uses **MapLibre GL JS** with a configurable satellite imagery provider (`src/services/map/mapProvider.ts`):

- **Default (Keyless):** **Esri World Imagery** satellite tiles (`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`) with reference place labels overlay (`World_Boundaries_and_Places`).
  - Attribution: `Esri, Maxar, Earthstar Geographics, and the GIS User Community`
- **Optional MapTiler Satellite & Geocoding:** Set `VITE_MAPTILER_KEY` in `.env.local`.
- **Optional Mapbox Satellite:** Set `VITE_MAPBOX_TOKEN` in `.env.local`.
- **Optional Custom Tile URL:** Set `VITE_MAP_STYLE_URL` to any `{z}/{x}/{y}` raster template.
- **Simple Map View:** Switchable inside **Layers** (`Satellite` / `Hybrid` / `Map`) without reloading the map instance.

### Universal Location Search & Test Areas
- Search **any harbour, river, estuary, lake, coastal place, city, or direct `lat, lng` coordinates** via the floating search bar (powered by **Komoot Photon** OpenStreetMap geocoding by default, or **MapTiler Geocoding** when `VITE_MAPTILER_KEY` is configured).
- Click **Set as Test Location** to move the simulated `SEN-07` boat track and generate clearly labelled DEMO overlays around that water body.
- Click **Use My Location** to preview your device's browser geolocation (permission requested only on click; never assumed to be the boat's GPS).
- Built-in quick presets include **Muthalappozhi Harbour**, **Anchuthengu**, **Varkala Coast**, **Periyar River**, **Kochi Harbour Mouth**, **Ashtamudi Estuary**, and **Vembanad Lake**.

### Simulated vs. Real Data
- **Real:** Satellite imagery, place labels, coastlines/breakwaters visible in aerial tiles, geocoding search results, and browser geolocation (when permitted).
- **Simulated (DEMO DATA):** `SEN-07` GPS track, water depth (`DEP-01`), boat motion (`IMU-01`), recommended/alternative routes, danger/caution/restricted/unknown polygons, and safety thresholds. Never use demo overlays for real navigation.
