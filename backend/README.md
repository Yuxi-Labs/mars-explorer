# Mars Explorer Backend

**Rust-based simulation engine for Lumen MX-1 rover**

## Overview

The backend is the core simulation engine that:
- Maintains Lumen MX-1 rover state (position, power, sensors, operational mode)
- Processes commands from mission control
- Broadcasts real-time telemetry via WebSocket
- Simulates authentic Mars rover operations
- Persists mission data to PostgreSQL

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  main.rs                        │
│  (Server initialization & orchestration)        │
└────────────┬────────────────────────────────────┘
             │
    ┌────────┴────────┬─────────────┬──────────┐
    │                 │             │          │
┌───▼───┐      ┌──────▼─────┐  ┌───▼────┐  ┌─▼──────┐
│ API   │      │ Simulation │  │ Rover  │  │Commands│
│       │◄─────┤   Engine   │◄─┤ State  │  │ Queue  │
└───────┘      └────────────┘  └────────┘  └────────┘
   │
   │ WebSocket
   ▼
Clients
```

## Modules

### `main.rs`
- Application entry point
- Server initialization
- Module orchestration

### `api.rs`
- REST API endpoints (`/api/status`, `/api/command`, `/api/queue`)
- WebSocket handler for telemetry streaming
- Request/response types

### `rover.rs`
- `RoverState` struct with position, power, thermal systems
- `RoverMode` enum (Idle, Moving, Capturing, etc.)
- Power management and state transitions

### `commands.rs`
- `Command` enum for all rover operations
- `CommandQueue` for queuing and history
- Command execution tracking

### `simulation.rs`
- Main simulation loop
- Command processing
- Power system updates
- Telemetry broadcasting
 - Autonomous decision-making (safety, hazards, exploration)
 - AI knowledge lookups during science operations

### `config.rs`
- Environment configuration
- Database URL, host, port settings

## API Endpoints

### REST API

**GET `/api/status`**
```json
{
  "rover": "Lumen MX-1",
  "sol": 1,
  "mode": "IDLE",
  "position": { "latitude": 18.4451, "longitude": 77.4509 },
  "power": { "battery_percent": 67.0, "mmrtg_output": 110.0 }
}
```

**POST `/api/command`**
```json
{
  "command": "MOVE",
  "latitude": 18.4500,
  "longitude": 77.4600
}
```

Response:
```json
{
  "status": "queued",
  "queue_position": 1,
  "command_id": "..."
}
```

**GET `/api/queue`**
```json
[
  {
    "id": "...",
    "command": { "command": "MOVE", ... },
    "status": "queued",
    "queued_at": "2025-11-09T..."
  }
]
```

### AI endpoints

Lumen’s AI agent is an internal knowledge tool used during autonomous operations, but you can access it for diagnostics/testing:

- `GET /api/ai/status` – Current AI agent configuration and usage stats
- `POST /api/ai/query` – Ask a factual question (JSON: `{ "question": "..." }`)
- `POST /api/ai/suggest` – Get an action recommendation for a situation (JSON: `{ "context": "..." }`)

Responses include concise guidance intended for mission operations. The agent connects to a remote Ollama-compatible endpoint that you configure via environment variables. By default it targets `https://ollama.your-cloud-endpoint.example.com` and lets that service choose the active model. Set `AI_SERVICE_URL` to your managed cloud endpoint, and only provide `AI_MODEL` if you need to force a specific model override.

### WebSocket

**`ws://localhost:8080/ws/telemetry`**

Streams real-time messages:

```json
{
  "type": "telemetry",
  "timestamp": "2025-11-09T...",
  "data": {
    "battery": 67.0,
    "temperature": -45.0,
    "position": [18.4451, 77.4509],
    "heading": 135.0
  }
}
```

```json
{
  "type": "event",
  "timestamp": "2025-11-09T...",
  "event_type": "command_completed",
  "severity": "info",
  "message": "Lumen: Arrived at destination coordinates"
}
```

## Commands

Available commands:
- `MOVE { latitude, longitude }` - Navigate to coordinates
- `TURN { degrees }` - Rotate in place
- `STOP` - Emergency stop
- `CAPTURE_PHOTO { direction? }` - Take photo
- `READ_ENVIRONMENT` - Get sensor readings
- `STATUS` - Full status report
- `SLEEP` - Low-power mode
- `WAKE` - Exit sleep mode
- More commands in `commands.rs`

## Database Schema

See `migrations/001_initial_schema.sql`

Tables:
- `telemetry` - Time-series rover data
- `commands` - Command history and status
- `events` - System events and alerts
- `media` - Photos and scientific data
- `mission_state` - Current rover state

## Development

### Prerequisites
- Rust 1.82+
- PostgreSQL 16

### Setup

1. **Install dependencies:**
```bash
cargo build
```

2. **Set environment variables:**
```bash
# Create .env file with your database credentials
DATABASE_URL=postgresql://YOUR_DB_USER:YOUR_DB_PASSWORD@localhost:5432/mars_explorer
HOST=0.0.0.0
PORT=8080
AI_SERVICE_URL=https://your-managed-ollama-endpoint.example.com
# AI_MODEL=llama3.2:3b           # Optional override; use remote default when unset
RUST_LOG=debug
```

3. **Run database migrations:**
```bash
# Using psql with your PostgreSQL user
psql -U YOUR_DB_USER -d mars_explorer -f migrations/001_initial_schema.sql
```

4. **Run the server:**
```bash
cargo run
```

Server will start on `http://0.0.0.0:8080`

### Docker Build

```bash
docker build -t mars-explorer-backend .
docker run -p 8080:8080 --env-file .env mars-explorer-backend
```

### Testing

```bash
# Run tests
cargo test

# Check code
cargo clippy

# Format code
cargo fmt
```

## Simulation Features

### Power Management
- MMRTG provides constant 110W
- Battery charges/discharges based on consumption
- Auto-sleep at 15% battery
- Mode-dependent power consumption

### Autonomous Behavior
- Command queue processing (human instructions)
- Autonomous mission actions (exploration, science, monitoring)
- AI-assisted decision support during unknown conditions
- Status feedback via WebSocket events
- Error handling and safe-mode behavior

### Real-time Updates
- Telemetry broadcast every 5 seconds
- Command processing every 1 second
- Power updates every 10 seconds

## Next Steps

Phase 1 Complete ✅
- [x] Core state machine
- [x] Command processing
- [x] WebSocket telemetry
- [x] REST API

Phase 2 (Next):
- [ ] Movement physics and pathfinding
- [ ] NASA API integration
- [ ] Photo simulation with real Mars images
- [ ] Expand AI memory/learning persistence (experience store)
- [ ] Database persistence wiring for more subsystems
- [ ] Enhanced event system

## License

[Add license]

---

**Backend Status:** ✅ Phase 1 MVP Complete

Command Lumen. Explore Mars. 🔴
