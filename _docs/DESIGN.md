# Mars Explorer — Final Design Document

**Version:** 1.0  
**Date:** November 7, 2025  
**Status:** Design Complete - Ready for Implementation

---

## Executive Summary

**Mars Explorer** is a web-based mission control simulation that enables users to command and monitor **Lumen MX-1**, a robotic rover operating on the Martian surface. The system replicates authentic NASA-style mission control operations, allowing users to plan command sequences, monitor real-time telemetry, analyze scientific data, and manage rover health—all grounded in real Mars mission data and operational procedures.

---

## 1. System Overview

### 1.1 Mission Statement

To provide an authentic, data-driven simulation of Mars rover mission control operations that:
- Enables realistic command and control of a robotic surface explorer
- Integrates genuine Mars environmental and terrain data
- Demonstrates real-world planetary mission operations and challenges
- Serves educational, research, and demonstration purposes

### 1.2 Core Principles

- **Scientific Authenticity**: Grounded in real Mars data (NASA/ESA sources)
- **Operational Realism**: Based on actual rover mission control procedures
- **Persistent Simulation**: Mission state continues between sessions
- **Two-Way Communication**: System and rover provide continuous status feedback
- **Accessibility**: Browser-based, containerized deployment

---

## 2. The Rover: Lumen MX-1

### 2.1 Technical Designation

**Full Name:** Lumen MX-1 Rover Unit  
**Call Name:** Lumen  
**Class:** Autonomous Surface Exploration Vehicle (ASEV) – Mars Class  
**Mission Role:** Primary planetary surface exploration and data acquisition

### 2.2 Key Specifications

| Parameter | Specification |
|-----------|--------------|
| **Dimensions** | 3.0 m (L) × 2.7 m (W) × 2.2 m (H) |
| **Mass** | ≈ 1,000 kg (Earth weight) |
| **Mobility** | Six-wheel rocker-bogie, slopes ≤ 30° |
| **Power** | MMRTG-class RTG, ~110 W(e) continuous |
| **Speed** | 3-5 cm/s average traverse |
| **Communications** | UHF relay + X-band direct-to-Earth |
| **Storage** | 8 GB non-volatile memory |
| **Sensors** | MastCam, spectrometer, environmental array, subsurface radar |

### 2.3 Autonomous Capabilities

**IMPLEMENTED** - Based on real Mars rover operations (Curiosity/Perseverance):

**Hybrid Autonomous/Commanded Operation:**
- ✅ **Autonomous exploration** - Rover actively explores Mars without human commands
- ✅ **Self-directed science** - Decides when to photograph, analyze samples, scan subsurface
- ✅ **Human command acceptance** - Can receive and execute human commands via REST API
- ✅ **Dual operation modes** - Tagged messages show `[AUTONOMOUS MISSION]` vs `[COMMANDED]`

**Command Queue System:**
- ✅ Receives command sequences and activity plans
- ✅ Executes commands sequentially with dependency checking
- ✅ Estimates duration and resource requirements for each command
- ✅ Processes commands every 1 second, autonomous decisions every 3 seconds

**Autonomous Safety Features:**
- ✅ **Hazard detection** - 5% random hazard detection during movement triggers safe mode
- ✅ **Low battery protection** - Automatic sleep mode at 15% battery
- ✅ **Autonomous wake** - Auto-wake when battery > 40%
- ✅ **Safe mode recovery** - Automatic recovery when battery > 30%
- ✅ **Thermal management** - Activates survival heaters when internal temp < 0°C
- ✅ **Fault protection** - Safe mode activation on critical anomalies

**Autonomous Exploration (Every 3 seconds when idle & battery > 25%):**
- ✅ **Terrain exploration** - 15% probability - Moves 5-15m in random direction
- ✅ **Panoramic imaging** - 10% probability - Captures 360° panorama
- ✅ **Photo documentation** - 10% probability - Captures single photo
- ✅ **Sample analysis** - 7% probability - Deploys APXS spectrometer
- ✅ **Subsurface scanning** - 5% probability - Ground-penetrating radar
- ✅ **Environmental monitoring** - 5% probability - Weather and atmospheric data
- ✅ **Status reporting** - 2% probability - Periodic status check-in

**Movement Physics:**
- ✅ **Realistic navigation** - Haversine formula for Mars surface calculations
- ✅ **Position updates** - Actual latitude/longitude changes during movement
- ✅ **Speed simulation** - 0.05 m/s average (matches Perseverance on rough terrain)
- ✅ **Heading calculations** - Proper bearing computation
- ✅ **Turn mechanics** - ~1 degree per second rotation speed

### 2.4 Operational Modes

- **Traverse**: Active movement and navigation
- **Stationary Science**: Sample analysis, imaging, environmental monitoring
- **Low-Power Sleep**: Minimal systems, awaiting commands or energy restoration
- **Safe Mode**: Fault-protection state, awaiting recovery commands

### 2.5 AI & Internet Connectivity (NEW - Phase 2)

**✅ IMPLEMENTED** - Next-generation rover intelligence capabilities:

#### Firmware Management System
- ✅ **Version Tracking** - 6 subsystem versions (core, boot, navigation, science, communication, ai_agent)
- ✅ **Integrity Verification** - SHA-256 checksums for all firmware components
- ✅ **OTA Updates** - Over-the-air firmware updates from Earth
- ✅ **Software Manifest** - Tracks installed packages, Python libraries, Ollama models
- ✅ **Update Server Integration** - Checks for available updates from mission control
- ✅ Commands: `CHECK_FIRMWARE`, `UPDATE_FIRMWARE <component>`

#### Network & Internet Access
- ✅ **Real HTTP Client** - Uses `reqwest` library for actual network requests
- ✅ **Connection Types** - DirectToEarth (X-band), OrbiterRelay (UHF), LocalWiFi, Offline
- ✅ **Web Search** - Can search the internet for scientific information
- ✅ **API Integration** - Can call external APIs (NASA, weather, databases)
- ✅ **File Downloads** - Can download data, updates, models from internet
- ✅ **Bandwidth Tracking** - Monitors data transmitted/received
- ✅ **Latency Monitoring** - Measures connection quality
- ✅ Commands: `CHECK_NETWORK`, `WEB_SEARCH <query>`

#### AI Knowledge System (Ollama Integration)
- ✅ **Internal Knowledge Tool** - Lumen's "reference library" for autonomous queries
- ✅ **Remote LLM** - Integrates with Ollama-compatible endpoint (AI_SERVICE_URL)
- ✅ **Model Override** - optionally pin a specific Ollama model via `AI_MODEL`
- ✅ **Query Method** - `query(question: &str) -> Result<QueryResult>` for internal use
- ✅ **Autonomous Integration** - Queries triggered during sample analysis (20% of samples)
- ✅ **Use Cases**:
  - Mineral identification from spectral signatures
  - Error code interpretation
  - Power management strategies
  - Scientific protocol guidance
- ✅ **Configuration** - Temperature (0.3 for factual), max tokens (512 for quick lookup)
- ✅ **NOT a chatbot** - Internal tool only, no user-facing chat commands

#### How It Works
**Autonomous Knowledge Queries:**
```
Lumen detects unknown spectral signature (850nm and 1050nm)
  ↓
Lumen queries knowledge base internally:
  ai_agent.query("What mineral shows absorption bands at 850nm and 1050nm?")
  ↓
Ollama responds: "Hematite (Fe2O3), iron oxide, indicates past water presence"
  ↓
Lumen uses answer to classify finding and assess significance
  ↓
Lumen reports to mission control:
  "Lumen [KNOWLEDGE]: Spectral signature detected. Identified as hematite 
   (confidence: 80%). Scientific significance: Mars water history."
```

**Example Output:**
```
Lumen [AUTONOMOUS MISSION]: Mineralogical analysis initiated.
Lumen [KNOWLEDGE]: Spectral signature at 850nm and 1050nm detected.
                    Consulting knowledge base...
                    Identified as hematite (confidence: 80%).
                    Scientific significance: Mars water history.
```

**System Architecture:**
```
┌─────────────────────────────────┐
│       Lumen MX-1 Rover          │
│                                 │
│  Autonomous Decision Loop       │
│  ┌──────────────────────────┐   │
│  │ Detect Unknown Situation │   │
│  │   (mineral, error, etc.) │   │
│  └──────────┬───────────────┘   │
│             │                   │
│  ┌──────────▼───────────────┐   │
│  │  AI Knowledge System     │   │
│  │  - Query LLM internally  │   │
│  │  - Get factual answer    │   │
│  │  - No conversation       │   │
│  └──────────┬───────────────┘   │
│             │                   │
│  ┌──────────▼───────────────┐   │
│  │  Use Answer to Decide    │   │
│  │  - Classify finding      │   │
│  │  - Take appropriate action│  │
│  │  - Report to mission ctrl│   │
│  └──────────────────────────┘   │
│                                 │
│  Network System (HTTP, Search)  │
│  Firmware System (Updates)      │
│  Traditional Rover Systems      │
└─────────────────────────────────┘
         │
         ▼
  Ollama LLM
  (Lumen's reference library)
```

---

## 3. Communication Architecture

### 3.1 Operational Modes

**Normal Mode (Default):**
- Immediate command execution with visual feedback
- Real-time telemetry streaming
- Optimized for usability and learning
- Command queue visible in UI

**Realistic Mode (Optional):**
- 4-22 minute one-way signal delay simulation
- Limited communication windows via orbital relays
- Commands queued and executed during Martian sol
- Mimics actual Earth-Mars mission control operations

### 3.2 Message Flow

**Mission Control System → User:**
```
"Sending command to Lumen..."
"Waiting for response from MX-1..."
"Establishing connection via relay orbiter..."
"Telemetry received from Lumen"
"Communication window opening in 2 minutes..."
"Processing data stream..."
```

**Lumen → User:**
```
"Lumen: Command acknowledged. Beginning movement sequence."
"Lumen: Battery at 67%. MMRTG operating nominally."
"Lumen: Photo captured. Transmitting via relay orbiter..."
"Lumen: Arrived at destination coordinates."
"Lumen: Warning - dust accumulation detected on solar array."
"Lumen: Entering safe mode due to tilt alert."
```

### 3.3 Communication Protocols

**REST API:**
- GET `/api/status` - Lumen health and position
- POST `/api/command` - Submit command to queue
- GET `/api/telemetry` - Historical telemetry data
- GET `/api/media` - Retrieved photos and science data
- GET `/api/queue` - Current command queue status

**WebSocket Channels:**
- `/ws/telemetry` - Real-time telemetry stream
- `/ws/events` - System and rover events
- `/ws/status` - Live status updates

---

## 4. Technical Architecture

### 4.1 Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 15 / React 19 / TypeScript / Tailwind CSS | Mission control dashboard |
| **Backend** | Rust 1.82 + Axum / Tokio / SQLx | Simulation engine, telemetry, commands |
| **Database** | PostgreSQL 16 (+ TimescaleDB extension) | Persistent mission data, telemetry |
| **Real-time** | WebSocket (JSON messages) | Live telemetry and event streaming |
| **Containerization** | Docker + Docker Compose | Unified deployment |
| **Data Sources** | NASA APIs (Mars Weather, Rover Photos, MOLA) | Authentic Mars context |

### 4.2 System Components

#### 4.2.1 Frontend — Mission Control Dashboard

**Framework:** Next.js (React + TypeScript + Tailwind CSS)

**Responsibilities:**
- Display rover telemetry, system health, location, environmental data
- Provide command terminal with autocomplete and history
- Render images and scientific data from Lumen
- Manage WebSocket connections for live updates
- Show command queue and execution status
- Display system and rover status messages

**UI Layout:**

```
┌─────────────────────────────────────────────────────────┐
│  MARS EXPLORER — Mission Control                        │
├───────────────┬─────────────────────┬───────────────────┤
│               │  STATUS DASHBOARD   │                   │
│   TERRAIN     │  ┌───────────────┐  │   TELEMETRY       │
│     MAP       │  │ Power: 67%    │  │    STREAM         │
│               │  │ Temp: -45°C   │  │                   │
│   (Lumen      │  │ Loc: 18.4°N   │  │  [Live feed of    │
│   position    │  │ Status: IDLE  │  │   telemetry and   │
│   & terrain)  │  └───────────────┘  │   messages]       │
│               │                     │                   │
├───────────────┴─────────────────────┴───────────────────┤
│  COMMAND TERMINAL                                       │
│  > _                                                    │
│  [Command input with autocomplete]                     │
└─────────────────────────────────────────────────────────┘
```

**Visual Design:**
- Dark, minimal "control-room" aesthetic
- High-contrast panels for readability
- Responsive layout (desktop + mobile support)
- Real-time status indicators and alerts

#### 4.2.2 Backend — Simulation Engine

**Language:** Rust  
**Frameworks:** Axum (HTTP/WebSocket), Tokio (async runtime), SQLx (database)

**Responsibilities:**
- Maintain Lumen state (position, energy, sensors, time, mode)
- Process commands and generate execution results
- Simulate rover autonomy (obstacle avoidance, safety checks)
- Integrate real Mars data (NASA APIs, cached datasets)
- Generate and broadcast telemetry messages
- Persist mission data to database
- Emit structured events for frontend

**State Machine:**
```
IDLE ──┬──> MOVING ──> IDLE
       ├──> CAPTURING ──> IDLE
       ├──> ANALYZING ──> IDLE
       ├──> SLEEPING ──> IDLE (on wake command)
       └──> SAFE_MODE ──> IDLE (on recovery)
```

**Event Types:**
- `battery_low`, `battery_critical`
- `photo_captured`, `sample_collected`
- `relay_window_open`, `relay_window_close`
- `tilt_alert`, `wheel_slip`, `obstacle_detected`
- `safe_mode_entered`, `safe_mode_exit`
- `wakeup`, `sleep`, `command_complete`

#### 4.2.3 Database

**Engine:** PostgreSQL 16 + TimescaleDB extension

**Schema Overview:**

**telemetry** (hypertable - time-series optimized)
- timestamp, battery_level, temperature, pressure, wind_speed, dust_opacity
- latitude, longitude, elevation
- wheel_currents, tilt_x, tilt_y, heading

**commands**
- id, timestamp, command_type, parameters, status, result, execution_time

**media**
- id, timestamp, type (photo/spectrograph/radar), location, metadata, file_path

**events**
- id, timestamp, event_type, severity, message, related_data

**mission_state**
- current_sol, mission_time, rover_mode, current_location, battery_state

---

## 5. Command System

### 5.1 Command Categories

**ALL COMMANDS FULLY IMPLEMENTED** ✅

**Movement Commands:**
- ✅ `MOVE <latitude> <longitude>` - Navigate to absolute coordinates with distance calculation
- ✅ `MOVE_RELATIVE <distance> <heading>` - Move relative to current position (meters, degrees)
- ✅ `TURN <degrees>` - Rotate in place (~1°/second)
- ✅ `STOP` - Emergency stop, immediate halt

**Data Acquisition:**
- ✅ `CAPTURE_PHOTO [direction]` - Take image with MastCam (1s simulation)
- ✅ `PANORAMA` - 360° panoramic image sequence (30s simulation)
- ✅ `ANALYZE_SAMPLE` - Run APXS spectrometer analysis (20s) - Returns mineralogy data
- ✅ `SCAN_SUBSURFACE` - Ground-penetrating radar scan (15s) - Returns penetration depth
- ✅ `READ_ENVIRONMENT` - Atmospheric and environmental data - Returns temp, battery, MMRTG status

**Power Management:**
- ✅ `SLEEP` - Enter low-power mode (reduces consumption to idle levels)
- ✅ `WAKE` - Exit sleep mode (requires battery > 20%)
- ✅ `STATUS` - Request full status report (mode, battery, position)

**System Operations:**
- ✅ `REBOOT` - Restart primary computer (30s simulation)
- ✅ `SAFE_MODE` - Enter safe mode manually
- ✅ `RECOVER` - Exit safe mode (only works from safe mode state)
- ✅ `SHUTDOWN` - Power down to safe mode baseline

**Data Retrieval:**
- ⏳ `LIST_PHOTOS [count]` - List recent photos (Phase 2)
- ⏳ `VIEW_PHOTO <id>` - Display specific photo (Phase 2)
- ⏳ `DOWNLOAD_TELEMETRY <start> <end>` - Export telemetry range (Phase 2)
- ✅ `QUEUE_STATUS` - Show pending commands (via GET /api/queue)

### 5.2 Command Processing Flow

1. User submits command via terminal
2. Frontend validates syntax and sends to backend
3. System displays: "Sending command to Lumen..."
4. Backend adds command to queue, checks constraints
5. Command executed when safe and resources available
6. Lumen responds: "Lumen: Command acknowledged..."
7. During execution: progress updates
8. On completion: "Lumen: [action] complete. [results]"
9. Telemetry and event stream updated
10. Command logged to database

---

## 6. Data Integration

### 6.1 NASA Data Sources

**Mars Weather Service API:**
- Daily temperature, pressure, wind conditions
- Dust storm alerts and forecasts
- UV radiation levels

**Mars Rover Photos API:**
- Real Curiosity/Perseverance imagery
- Used as basis for simulated photo captures
- Contextual background for terrain

**MOLA (Mars Orbiter Laser Altimeter):**
- Elevation and terrain data
- Slope calculations for navigation
- Landing site topography

**Mars Imagery (HiRISE/CTX):**
- High-resolution surface imagery
- Terrain textures and features
- Geological context

### 6.2 Data Caching Strategy

- Cache NASA API responses locally (24-hour refresh)
- Pre-load terrain data for known exploration regions
- Fallback to cached data if APIs unavailable
- Generate synthetic data when real data gaps exist

---

## 7. User Experience

### 7.1 Mission Flow

**Initial Session:**
1. User opens Mars Explorer dashboard
2. System establishes connection to Lumen
3. Current mission status displayed (Sol, location, health)
4. Recent telemetry stream shown
5. Command terminal ready for input

**Typical Command Sequence:**
1. User reviews current status and telemetry
2. User plans next activity (e.g., move to geological target)
3. User submits command: `MOVE 18.4451 77.4509`
4. System: "Sending command to Lumen..."
5. Lumen: "Command acknowledged. Calculating route..."
6. Lumen: "Beginning movement sequence. ETA: 15 minutes."
7. Live telemetry shows position updates
8. Lumen: "Arrived at destination coordinates."
9. User submits: `CAPTURE_PHOTO north`
10. Lumen: "Photo captured. Transmitting data..."
11. Image appears in media panel

**Persistent Mission:**
- User can close browser and return later
- Lumen continues in last commanded state
- All telemetry, photos, and logs preserved
- Mission continues sol by sol

### 7.2 Dashboard Features

**Status Cards:**
- Power (battery %, MMRTG output, consumption rate)
- Thermal (internal temp, external temp, heating status)
- Communications (signal strength, next relay window, data queue)
- Position (lat/lon, elevation, heading, distance traveled)
- Health (system diagnostics, fault status, uptime)

**Telemetry Stream:**
- Real-time scrolling message feed
- Color-coded by severity (info, warning, critical)
- Timestamps in both Earth time and Mars Sol time
- Filterable by category

**Terrain Map:**
- 2D/3D visualization of Lumen's location
- Mars surface elevation and features
- Planned route visualization
- Historical path tracking

**Media Gallery:**
- Grid view of captured photos
- Metadata display (timestamp, location, camera settings)
- Full-screen viewer
- Download capability

### 7.3 Audio Feedback

**System Sounds:**
- Command submission beep
- Data transmission static/pulse
- Alert tones (low/medium/high severity)
- Communication window opening/closing
- Ambient mission control room tone (optional)

**Event-Specific:**
- Battery low warning tone
- Photo capture shutter sound
- Movement motor hum
- Safe mode alarm
- Boot-up sequence

---

## 8. Simulation Mechanics

### 8.1 Time System

**Mars Sol:**
- 1 Sol = 24 hours, 39 minutes, 35 seconds
- Local Mean Solar Time (LMST) tracked
- Day/night cycle affects solar charging (if equipped)

**Mission Time:**
- Mission Sol counter (e.g., Sol 142)
- Earth-Mars time synchronization
- Communication delay calculation

### 8.2 Environmental Simulation

**Atmospheric Conditions:**
- Temperature: -60°C to 20°C (seasonal/diurnal variation)
- Pressure: ~600 Pa (0.6% Earth)
- Wind speed and direction
- Dust opacity (tau)

**Dust Storms:**
- Regional and global storm events
- Affects solar panel efficiency
- Reduces visibility and imaging quality
- May trigger safety protocols

**Seasonal Changes:**
- CO₂ ice cap expansion/recession
- Temperature variation
- Dust storm frequency

### 8.3 Energy System

**MMRTG (Radioisotope Thermoelectric Generator):**
- Constant ~110 W output
- Slow degradation over mission lifetime (~3% per year)
- Provides baseline power and heat

**Battery System:**
- Lithium-ion storage for peak operations
- Capacity for 2-3 hours of intensive activity
- Recharge from MMRTG during idle periods
- Temperature-dependent performance

**Power Budget:**
- Idle: ~75 W
- Movement: ~120-160 W
- Science operations: ~90-140 W
- Communication: ~20-50 W additional
- Sleep mode: ~10 W (survival heaters only)

### 8.4 Movement Physics

**FULLY IMPLEMENTED** ✅

**Realistic Mars Navigation:**
- ✅ **Haversine formula** - Accurate distance calculation on Mars sphere (radius: 3,389,500m)
- ✅ **Coordinate system** - Proper lat/lon to distance conversion
  - 1 degree latitude ≈ 111.32 km (constant on Mars)
  - 1 degree longitude varies by latitude: `111.32 km × cos(latitude)`
- ✅ **Heading calculations** - Bearing computation using arctangent of coordinate deltas
- ✅ **Position updates** - Real-time lat/lon/heading changes during movement

**Speed and Timing:**
- ✅ Average speed: **0.05 m/s** (3 cm/s) on rough terrain (matches Perseverance)
- ✅ Turn rate: **~1 degree per second** (conservative estimate)
- ✅ Movement duration: Calculated as `distance / 0.05` seconds
- ✅ Safety cap: Maximum 5 minutes per movement command (300 seconds)

**Command Implementations:**

**MOVE (Absolute Coordinates):**
```rust
// Calculate distance using Haversine
// Calculate bearing to target
// Update position to target coordinates
// Simulate travel time based on distance
// Duration: (distance / 0.05) seconds, max 300s
```

**MOVE_RELATIVE (Distance + Heading):**
```rust
// Convert heading (degrees) to radians
// Calculate lat/lon deltas based on heading and distance
// Apply deltas to current position
// Update position and heading
// Duration: (distance / 0.05) seconds, max 300s
```

**TURN (Rotation):**
```rust
// Add degrees to current heading
// Normalize to 0-360° range
// Duration: abs(degrees) seconds, max 60s
```

**Terrain Considerations (Future Phase 2):**
- ⏳ Slope limits (abort movement > 30°)
- ⏳ Wheel slip on sandy terrain
- ⏳ Obstacle detection and path adjustment
- ⏳ Path planning around hazards
- ⏳ Variable speed based on terrain type

**Current Range:**
- ✅ No artificial limits - rover can traverse any distance
- ✅ Limited only by battery (movement drains power)
- ✅ Autonomous exploration typically: 5-15 meters per movement
- ⏳ Phase 2 will add: Realistic daily range limits (~50-100m)

---

## 9. Failure States and Recovery

### 9.1 Recoverable Conditions

**Low Battery:**
- Auto-sleep triggered at 15%
- Critical sleep at 5%
- Recovery: Wait for MMRTG recharge or send WAKE when sufficient

**Communication Loss:**
- Temporary loss of relay window
- Lumen continues autonomous operations
- Recovery: Automatic on next window or REBOOT

**Wheel Slip / Stuck:**
- Detected by wheel current and encoder mismatch
- Auto-stop and safe mode
- Recovery: RECOVER command with different path

**Thermal Limits:**
- Too hot (> 50°C internal): Throttle operations
- Too cold (< -40°C): Increase heating
- Recovery: Automatic thermal management

**Dust Accumulation:**
- Reduces solar efficiency (if equipped)
- Degrades camera quality
- Recovery: Natural wind cleaning or accept degradation

### 9.2 Critical Failures

**Irreversible Hardware Damage:**
- Wheel motor failure (reduced mobility)
- Camera failure (no imaging)
- Antenna failure (limited comms)
- Note: Simulation may randomly introduce failures for realism

**Mission Termination Events:**
- Explicit SHUTDOWN command
- Catastrophic system failure
- Total power depletion (simulation ends, must restart mission)

**Safe Mode:**
- Triggered by: tilt alert, multiple faults, thermal extremes
- Limited functionality until RECOVER command
- Requires status review and explicit recovery approval

---

## 10. Implementation Phases

### Phase 1: Core MVP ✅ **COMPLETE**

**Backend:** ✅
- ✅ Lumen state machine and simulation engine (8 core modules)
- ✅ Command processing and queue system (16+ commands fully implemented)
- ✅ WebSocket telemetry streaming (5s interval + event-based)
- ✅ PostgreSQL schema and migrations (ready, not yet activated)
- ✅ REST API endpoints (/api/status, /api/command, /api/queue)
- ✅ Autonomous exploration system (3s decision cycle)
- ✅ Realistic movement physics (Haversine, Mars coordinate system)
- ✅ Science data output (mineralogy, subsurface, environment)
- ✅ Power and thermal simulation
- ✅ 32 passing tests (9 unit + 23 integration)

**Frontend:** ⏳ **IN PROGRESS**
- ⏳ Next.js project setup and basic layout
- ⏳ Command terminal with input and history
- ⏳ Status dashboard (power, temp, position, mode)
- ⏳ Telemetry stream display
- ⏳ WebSocket client integration

**Integration:**
- ✅ Docker Compose setup (backend, database)
- ⏳ Frontend container
- ⏳ End-to-end testing

### Phase 2: Movement and Data (Weeks 5-8)

**Backend:**
- [ ] Movement physics and pathfinding
- [ ] Terrain collision and slope detection
- [ ] Photo capture simulation
- [ ] Environmental sensor data generation
- [ ] Event system implementation

**Frontend:**
- [ ] 2D terrain map with Lumen position
- [ ] Media gallery for photos
- [ ] Enhanced status cards with detailed metrics
- [ ] Command autocomplete
- [ ] Error handling and validation

**Data:**
- [ ] NASA API integration (Mars Weather)
- [ ] Terrain data caching
- [ ] Photo synthesis from real Mars images

### Phase 3: Realism and Polish (Weeks 9-12)

**Backend:**
- [ ] Realistic mode with communication delay
- [ ] Energy system simulation (MMRTG + battery)
- [ ] Autonomous safety features
- [ ] Dust storm events
- [ ] Mission state persistence

**Frontend:**
- [ ] Audio system (event sounds, ambient)
- [ ] 3D terrain visualization
- [ ] Communication delay UI indicators
- [ ] Enhanced media viewer
- [ ] Mission timeline/history

**Documentation:**
- [ ] User manual
- [ ] API documentation
- [ ] Deployment guide

### Phase 4: Advanced Features (Future)

- [ ] Spectrometer and subsurface radar data
- [ ] Detailed fault simulation and recovery
- [ ] Mission planning interface (pre-plan sol sequences)
- [ ] Telemetry export and analysis tools
- [ ] Historical mission replay
- [ ] Educational mode with guided tutorials

---

## 11. Deployment

### 11.1 Docker Compose Structure

```yaml
version: '3.8'

services:
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8080
      - NEXT_PUBLIC_WS_URL=ws://localhost:8080
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "8080:8080"
    environment:
      - DATABASE_URL=postgresql://mars:explorer@db:5432/mars_explorer
      - RUST_LOG=info
    depends_on:
      - db

  db:
    image: timescale/timescaledb:latest-pg16
    ports:
      - "5432:5432"
    environment:
      - POSTGRES_USER=mars
      - POSTGRES_PASSWORD=explorer
      - POSTGRES_DB=mars_explorer
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

### 11.2 Quick Start

```powershell
# Clone repository
git clone <repository-url>
cd mars-explorer

# Start all services
docker compose up --build -d

# Access mission control
# Open browser to http://localhost:3000

# View logs
docker compose logs -f backend

# Stop services
docker compose down
```

---

## 12. API Specification

### 12.1 REST Endpoints

**GET /api/status**
```json
{
  "rover": "Lumen MX-1",
  "sol": 142,
  "mission_time": "2025-11-07T14:32:15Z",
  "mode": "IDLE",
  "position": {
    "latitude": 18.4451,
    "longitude": 77.4509,
    "elevation": -2540,
    "heading": 135
  },
  "power": {
    "battery_percent": 67,
    "mmrtg_output": 110,
    "consumption": 75
  },
  "thermal": {
    "internal_temp": 15,
    "external_temp": -45
  },
  "communications": {
    "signal_strength": "strong",
    "next_relay_window": "2025-11-07T15:00:00Z"
  }
}
```

**POST /api/command**
```json
{
  "command": "MOVE",
  "parameters": {
    "latitude": 18.4500,
    "longitude": 77.4600
  }
}
```

Response:
```json
{
  "status": "queued",
  "queue_position": 1,
  "estimated_start": "2025-11-07T14:35:00Z",
  "estimated_duration": "15m"
}
```

**GET /api/telemetry?start=<timestamp>&end=<timestamp>**

Returns time-series telemetry data.

**GET /api/media?type=photo&limit=10**

Returns list of captured media with metadata.

### 12.2 WebSocket Messages

**Telemetry Stream:**
```json
{
  "type": "telemetry",
  "timestamp": "2025-11-07T14:32:15Z",
  "data": {
    "battery": 67,
    "temperature": -45,
    "position": [18.4451, 77.4509],
    "heading": 135
  }
}
```

**Event Stream:**
```json
{
  "type": "event",
  "timestamp": "2025-11-07T14:32:15Z",
  "event_type": "photo_captured",
  "severity": "info",
  "message": "Lumen: Photo captured. Transmitting data...",
  "data": {
    "photo_id": 1523,
    "location": [18.4451, 77.4509]
  }
}
```

**System Status:**
```json
{
  "type": "status",
  "timestamp": "2025-11-07T14:32:15Z",
  "message": "Sending command to Lumen...",
  "category": "system"
}
```

---

## 13. Security and Access

### 13.1 Initial Implementation

- Single-user system (no authentication required for MVP)
- Local deployment only
- No sensitive data handling

### 13.2 Future Considerations

- User authentication for multi-user deployments
- Role-based access (observer vs operator)
- Command approval workflows
- Audit logging of all commands
- Rate limiting on command submission

---

## 14. Testing Strategy

### 14.1 Backend Testing

- Unit tests for state machine transitions
- Command processing validation
- Event generation verification
- Database persistence tests
- WebSocket message delivery

### 14.2 Frontend Testing

- Component rendering tests
- WebSocket connection handling
- Command input validation
- UI state management
- Error handling scenarios

### 14.3 Integration Testing

- End-to-end command flow
- Telemetry streaming accuracy
- Data persistence verification
- API contract validation

### 14.4 Simulation Testing

- Movement physics validation
- Energy budget accuracy
- Autonomous behavior verification
- Failure state handling

---

## 15. TBD — To Be Determined / Future Enhancements

### 15.1 Advanced Scientific Instruments

- **Detailed Spectrometer Data**: Real mineral composition analysis output
- **Subsurface Radar Visualization**: Ground-penetrating radar image interpretation
- **Sample Collection and Storage**: Physical sample management and manifest
- **Drill System**: Core sample acquisition simulation

### 15.2 AI Integration

- **Autonomous Science Target Selection**: AI suggests geological features of interest
- **Image Analysis**: Automatic rock/feature classification
- **Anomaly Detection**: AI flags unusual readings or events
- **Natural Language Commands**: "Lumen, go to that interesting rock formation"
- **Predictive Maintenance**: AI predicts component failures based on telemetry

### 15.3 Mission Planning

- **Sol Planning Interface**: Visual drag-drop command sequencing
- **Resource Estimation**: Automatic power/time budget calculation
- **Multi-Sol Planning**: Plan activities days in advance
- **Constraint Checking**: Validate plans against rover capabilities

### 15.4 Visualization Enhancements

- **3D Terrain Rendering**: WebGL-based Mars surface with actual elevation data
- **First-Person View**: See from Lumen's camera perspective
- **Dust Storm Visualization**: Animated weather events
- **Orbital View**: Switch between surface and orbital perspectives
- **Historical Path Replay**: Animate Lumen's journey over time

### 15.5 Data Analysis Tools

- **Telemetry Graphing**: Plot any metric over time
- **Comparison Tools**: Compare sols or mission phases
- **Export Formats**: CSV, JSON, PDF reports
- **Science Data Pipeline**: Automated processing of sensor data
- **Mission Statistics Dashboard**: Aggregate metrics and achievements

### 15.6 Educational Features

- **Guided Tutorials**: Step-by-step first mission walkthrough
- **Learning Modules**: Embedded Mars science lessons
- **Challenge Missions**: Specific objectives to accomplish
- **Badges/Achievements**: Track mission milestones
- **Classroom Mode**: Teacher controls, student dashboards

### 15.7 Multi-Rover Operations

- **Fleet Management**: Command multiple Lumen units (MX-1, MX-2, etc.)
- **Collaborative Science**: Rovers work together on objectives
- **Resource Sharing**: Data relay between rovers
- **Comparative Telemetry**: Side-by-side rover status

### 15.8 Real-Time Integration

- **NASA Feed Integration**: Actual current Mars weather from InSight/Perseverance
- **Recent Mars Imagery**: Latest HiRISE/CTX images as backgrounds
- **Mission Clock Sync**: Align simulation with actual Mars time
- **Event Correlation**: Link simulation events to real Mars mission news

### 15.9 Advanced Communication

- **Orbital Relay Simulation**: Visual representation of Mars orbiters
- **Deep Space Network**: Simulate DSN antenna scheduling
- **Data Compression**: Realistic bandwidth limitations and prioritization
- **Packet Loss**: Simulate communication errors and retransmission

### 15.10 System Enhancements

- **Component Wear**: Gradual degradation of systems over mission time
- **Dust Devil Events**: Random wind events that clean panels or create hazards
- **Seismic Activity**: Mars quakes affecting operations
- **Seasonal Ice**: CO₂ frost effects on terrain and operations
- **Radiation Events**: Solar particle events affecting electronics

### 15.11 User Experience

- **Mobile App**: Native iOS/Android mission control
- **Voice Commands**: Speak to Lumen (beyond TTS)
- **VR/AR Mode**: Immersive control room experience
- **Customizable Dashboard**: User-configurable panel layouts
- **Dark/Light Themes**: Visual preference options
- **Accessibility**: Full screen reader and keyboard navigation support

### 15.12 Social and Sharing

- **Mission Sharing**: Share mission highlights with others
- **Photo Gallery Export**: Public gallery of captured images
- **Mission Logs**: Shareable mission timeline stories
- **Leaderboards**: Compare mission metrics (educational context)

### 15.13 Technical Infrastructure

- **Load Balancing**: Support for multiple simultaneous users
- **Cloud Deployment**: AWS/Azure deployment configurations
- **Monitoring**: Grafana/Prometheus integration for system health
- **CI/CD Pipeline**: Automated testing and deployment
- **Database Optimization**: Query performance tuning for large datasets

### 15.14 Open Questions

- **Lumen Variants**: Should there be different rover configurations (science-focused, mobility-focused)?
- **Mission Scenarios**: Pre-built missions (Olympus Mons ascent, Valles Marineris traverse)?
- **Failure Realism**: How often should random hardware failures occur?
- **Data Retention**: How long to keep historical telemetry (storage vs access tradeoff)?
- **Rover Personality**: Should Lumen have distinct communication style options?
- **Tutorial Depth**: How much Mars science education to embed?
- **Community Features**: Should users share discoveries or mission logs?

---

## 16. Success Metrics

### 16.1 Technical Metrics

- System uptime > 99%
- Command execution latency < 100ms (normal mode)
- WebSocket message delivery rate > 99.9%
- Database query response < 50ms for status queries
- Frontend load time < 2 seconds

### 16.2 User Experience Metrics

- Intuitive command submission (minimal user errors)
- Clear status visibility (users understand Lumen state)
- Engaging telemetry stream (users monitor actively)
- Satisfying feedback loop (commands feel responsive)

### 16.3 Educational Metrics

- Users learn actual Mars mission concepts
- Understanding of rover limitations and challenges
- Appreciation for planetary science complexity
- Ability to explain Mars exploration to others

---

## 17. References and Resources

### 17.1 NASA Data Sources

- **Mars Weather Service**: https://mars.nasa.gov/insight/weather/
- **Mars Rover Photos API**: https://api.nasa.gov/
- **MOLA Data**: https://pds-geosciences.wustl.edu/missions/mgs/mola.html
- **HiRISE**: https://www.uahirise.org/
- **Mars Exploration Program**: https://mars.nasa.gov/

### 17.2 Technical References

- **Curiosity Rover**: https://mars.nasa.gov/msl/
- **Perseverance Rover**: https://mars.nasa.gov/mars2020/
- **Mars Mission Documentation**: https://pds.nasa.gov/
- **Rover Navigation Papers**: JPL Technical Reports
- **MMRTG Specifications**: NASA Nuclear Power Systems

### 17.3 Similar Projects and Inspiration

- **NASA's Eyes on the Solar System**: https://eyes.nasa.gov/
- **Mars Trek**: https://trek.nasa.gov/mars/
- **KSP (Kerbal Space Program)**: Space mission simulation inspiration
- **Spacecraft Command Systems**: Real mission control interfaces

---

## Appendix A: Lumen MX-1 Full Technical Specification

*(See separate document: `Lumen-MX1-Technical-Specification.md`)*

---

## Appendix B: Command Reference

*(To be created: Complete list of all commands with syntax, parameters, and examples)*

---

## Appendix C: Event Dictionary

*(To be created: All possible events, their triggers, severity levels, and recommended responses)*

---

## Appendix D: UI/UX Design Specifications

### D.1 Design Philosophy

**Mobile-First, Responsive Design**
- Primary development approach: Mobile-first with progressive enhancement
- Fully responsive with media queries supporting large screens
- Desktop and mobile interactions will differ appropriately for each platform

### D.2 Styling Architecture

**Tailwind-First with SCSS Override System**

The application uses a **dual styling approach**:

1. **Tailwind CSS (Primary - ALWAYS)**
   - **We are ALWAYS writing Tailwind** - this is the default for everything
   - Tailwind v4 is the primary styling framework
   - Utility-first approach for rapid development
   - All base styles use Tailwind classes
   - Use Tailwind's arbitrary values when needed: `text-[#00ff88]`, `w-[250px]`, `bg-[#0a0a0a]`, etc.

2. **SCSS (For Overrides & Specificity ONLY)**
   - **Whenever we use CSS, it is for:**
     - Overriding Tailwind
     - Specificity requirements
     - Custom CSS that Tailwind cannot handle
   - **In which case, WE ALWAYS WRITE IN SCSS** (never raw CSS)
   - SCSS must be **compiled to CSS** before use
   - The app imports the **compiled CSS files**, not raw SCSS
   - Compilation workflow: SCSS → CSS → Import into app

**CRITICAL RULES:**
- ✅ **ALWAYS write Tailwind first** - default for all styling
- ✅ **Need custom CSS?** → Write it in SCSS files
- ✅ **SCSS compiles to CSS** - we import the compiled .css output
- ❌ **NEVER write raw CSS directly** - all custom styles MUST be written in SCSS
- 🚫 **Never edit .css files manually** - they are auto-generated and will be overwritten

**Styling Decision Tree:**
```
Need to style something?
├─ Can Tailwind handle it? → Use Tailwind ✅
├─ Need custom CSS?
│  ├─ Write it in .scss file ✅
│  ├─ Compile: scss → css
│  └─ Import the compiled .css ✅
└─ NEVER write raw .css ❌
```

**Build Process:**
```bash
# SCSS compilation must run alongside dev server
npm run scss:build  # One-time compilation
npm run scss:watch  # Watch mode for development
npm run dev         # Next.js dev server
```

### D.3 Visual Theme

**Dark Mode with High Contrast**

- **Background Colors:**
  - Primary: `#0a0a0a` (near-black)
  - Secondary: `#121212` (dark gray)
  - Tertiary: `#1a1a1a` (lighter gray)

- **Border Colors:**
  - Primary borders: `#2a2a2a` (subtle gray)

- **Status Colors:**
  - Nominal/Success: `#00ff88` (bright green)
  - Warning: `#ffaa00` (amber)
  - Critical/Error: `#ff0055` (bright red)
  - Info/Accent: `#00d4ff` (cyan)

- **Typography:**
  - Default: Monospace font family (ui-monospace, SF Mono, Menlo, Consolas)
  - High contrast white text on dark backgrounds
  - Clear hierarchy with font sizes and weights

### D.4 Iconography

**Heroicons Only - No Emojis**

- Icon library: `@heroicons/react` (Tailwind's official icon set)
- Sizes: 16px (w-4), 20px (w-5), 24px (w-6)
- Variants: Outline for UI elements, Solid for active states
- **No emoji characters** - professional icons only

### D.5 Terminal Component (Desktop Required)

**Desktop/Large Screen Terminal:**
- Full-featured command terminal using **xterm.js**
- Same terminal library as VS Code
- Supports:
  - Command input and history
  - Multi-line output
  - ANSI color codes
  - Command autocomplete
  - Scrollback buffer

**Mobile Considerations:**
- Terminal may be hidden or simplified on mobile
- Alternative command input method for touch devices
- Swipe/gesture-based navigation

### D.6 Responsive Breakpoints

**Media Query Strategy:**

```scss
// Mobile-first base styles (default)
// Tablet: min-width: 768px
// Desktop: min-width: 1024px
// Large Desktop: min-width: 1280px
// XL Desktop: min-width: 1536px
```

**Layout Adaptations:**
- **Mobile (< 768px):** Stacked panels, collapsible sections, bottom navigation
- **Tablet (768px - 1023px):** 2-column grid, persistent sidebars
- **Desktop (≥ 1024px):** 3-column mission control layout, terminal visible
- **Large (≥ 1280px):** Additional data panels, expanded telemetry views

### D.7 Design Critique Context

**Desktop Perspective Default:**
- Unless specified, all design feedback and critiques are from **desktop viewport**
- Mobile-specific issues will be explicitly noted as "mobile"
- Both viewports must work, but desktop is primary review context

### D.8 Asset Management

**Future Assets Folder:**
- Location: `/mars-explorer/assets/` (root level)
- Will contain:
  - Rover images (Lumen MX-1 photos)
  - Mission patches/logos
  - Terrain textures
  - Icon sets
  - Any custom graphics

**Current State:**
- Assets folder **not yet created**
- Rover images **not yet available**
- UI should show appropriate "no data" states until assets provided

### D.9 Animation & Interaction

**Subtle, Professional Animations:**
- Animated status indicators (pulsing dots for "nominal" status)
- Smooth transitions (0.2s - 0.3s ease-in-out)
- Loading states with spinners/progress bars
- Toast notifications (slide-in from right)
- No excessive motion - accessibility first

**Interactive Elements:**
- Hover states on all clickable elements
- Active/focus states with high-contrast outlines
- Tooltips on hover (desktop) / tap (mobile)
- Keyboard navigation support

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-11-07 | Design Team | Initial comprehensive design document |
| 1.1 | 2025-11-08 | Design Team | Added UI/UX design specifications (Appendix D) |
| 1.2 | 2025-11-09 | Engineering Team | **Updated with Phase 1 implementation status:**<br>- Documented hybrid autonomous/commanded operation<br>- Added all 16+ command implementations<br>- Documented realistic movement physics<br>- Updated Phase 1 status to COMPLETE<br>- Added autonomous exploration probabilities<br>- Documented science data output |

---

**End of Design Document**

*Mars Explorer — Bringing Mars Mission Control to Your Browser*
