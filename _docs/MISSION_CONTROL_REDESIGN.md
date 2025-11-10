# Mission Control UI - Professional Redesign

## Design Philosophy
Build a **real** mission control application based on NASA/JPL patterns, not a fake dashboard.

## Core Principles
1. **No Fake Data** - Every metric comes from backend or shows "No Data"
2. **Real-Time First** - Live updates, not static displays
3. **Operator Focused** - Quick access to critical functions
4. **Mission Context** - Every action shows impact (power, time, risk)
5. **Professional** - Looks and functions like actual mission control

## Layout Zones (3-Column)

### LEFT: Command & Control (30%)
**Top: Command Builder**
- Dropdown: Select command from 19 available
- Dynamic form: Show parameters based on command
- Validation: Real-time parameter checking
- Cost display: Power (W), Time (s), Risk level
- Confirmation: "Execute" button with dialog

**Middle: Active Queue**
- Current executing command with progress
- Pending commands (max 5 visible)
- Status: Pending → Executing → Completed/Failed
- Actions: Cancel, Reorder, Clear queue

**Bottom: Command History**
- Last 20 commands with timestamps
- Status indicators
- Filter: All/Success/Failed
- Export log button

### CENTER: Live Telemetry (40%)
**Top: Critical Metrics Bar**
- Battery: % + trend arrow + time remaining
- Position: Lat/Lon + distance from base
- Temperature: Internal/External + delta
- Mode: Idle/Moving/SafeMode with color
- Connection: Latency (ms) + packet loss %
- Sol: Mars day counter + Earth time

**Middle: Real-Time Charts**
- Battery % over last 100 data points
- Temperature trends (internal/external)
- Position plot (lat/lon scatter)
- Power consumption graph
- Auto-updating from WebSocket
- Zoomable, exportable

**Bottom: Telemetry Stream**
- Live messages from WebSocket
- Color coded: Info (blue), Warning (yellow), Error (red), Command (green)
- Auto-scroll to latest
- Search/filter capability
- Shows: [timestamp] [type] message

### RIGHT: Systems & Science (30%)
**Top: Mars Map**
- 2D overhead view
- Rover position marker with heading arrow
- Path history (last 50 positions)
- Grid overlay with coordinates
- Click to set waypoint
- Distance/heading calculator

**Middle: System Health**
- **Power System**
  - Battery: % + voltage + current
  - MMRTG: Output (W) + efficiency %
  - Consumption: Current draw + forecast
  - Net: +/- W with trend
- **Thermal System**
  - External: °C + sun exposure
  - Internal: °C + heater status
  - Radiator: °C + effectiveness
  - Battery temp: °C + safety margin
- **Navigation**
  - Position accuracy: GPS error (m)
  - Heading: Degrees + confidence
  - Slope: Current terrain angle
  - Wheel slip: % per wheel
- **Communications**
  - Signal strength: dBm
  - Data rate: kbps actual/max
  - Latency: Round-trip time (ms)
  - Error rate: Packet loss %

**Bottom: Science Data Panel**
- Latest sample analysis
- Spectroscopy results
- Recent photos (thumbnail gallery)
- Quick analysis summary

## Status Bar (Bottom)
- Backend connection: Green=Connected, Red=Disconnected, Yellow=Reconnecting
- Uptime: Hours:Minutes since connection
- Data received: Packets count
- Commands sent: Count/Success rate
- Alerts: Count of active warnings
- Quick actions: Emergency stop, Safe mode, Screenshot

## Alert System (Overlay)
- Toast notifications for warnings/errors
- Alert panel (minimizable)
- Priority levels: Info, Warning, Critical
- Audio alerts for critical issues
- Alert history with timestamps

## Key Features

### Command Execution Flow
1. User selects command from dropdown
2. Form shows required parameters
3. System calculates cost (power, time)
4. User confirms with "Execute" button
5. Confirmation dialog shows impact
6. Command queued to backend
7. Status updates in queue panel
8. Results shown in telemetry
9. Logged to history

### Real-Time Updates
- WebSocket: Telemetry messages every 5s
- REST Poll: Rover state every 5s  
- Chart updates: Live data append
- Position plot: Auto-update on map
- Health metrics: Recalculate on new data

### Data Integrity
- Show "No Data" if backend disconnected
- Gray out commands if connection lost
- Display last update timestamp
- Show reconnection attempts
- Preserve queue during reconnect

### Professional Polish
- Dark theme (low fatigue)
- Monospace fonts for data
- Color coding: Green=Good, Yellow=Warning, Red=Critical, Blue=Info
- Smooth animations (not distracting)
- Keyboard shortcuts
- Responsive (but desktop-first)

## Technology Stack
- **Charts**: Chart.js or Recharts for real-time graphs
- **Map**: Canvas-based custom renderer (simple 2D)
- **State**: React hooks (useState, useEffect, useContext)
- **Data**: WebSocket + REST polling
- **No fake data**: Remove all hardcoded placeholders

## Implementation Priority
1. ✅ Fix backend connection
2. 🔨 Command interface with real execution
3. 🔨 Live telemetry charts
4. 🔨 System health with real data
5. 🔨 Mars map with position tracking
6. ⏳ Science data panel
7. ⏳ Alert system
8. ⏳ Data export

---

**Goal**: Build a mission control UI that would be used in an actual Mars rover operation, not a demo with fake data.
