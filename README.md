# Mars Explorer 🚀

**Command and monitor Lumen MX-1, a robotic rover exploring the Martian surface.**

Mars Explorer is a web-based mission control simulation that replicates authentic NASA-style rover operations. Plan command sequences, monitor real-time telemetry, analyze scientific data, and manage rover health—all grounded in real Mars mission data.

![Mars Explorer](https://img.shields.io/badge/Status-In%20Development-yellow)
![Next.js](https://img.shields.io/badge/Next.js-16.0-black)
![Rust](https://img.shields.io/badge/Rust-1.82-orange)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)

---

## 🌟 Features

- **Realistic Mission Control** - Command Lumen MX-1 rover with authentic Mars mission operations
- **Real Mars Data** - Integrated NASA/ESA weather, terrain, and imagery data
- **Live Telemetry** - Real-time status updates, sensor data, and event notifications
- **Scientific Instruments** - MastCam, spectrometer, environmental sensors, subsurface radar
- **Autonomous Systems** - Obstacle avoidance, power management, fault protection
- **Persistent Missions** - Continue your mission across sessions with saved state
- **Communication Modes** - Normal (instant) or Realistic (4-22 min delay simulation)

---

## 🏗️ Architecture

```
┌─────────────────┐     WebSocket/REST     ┌──────────────────┐
│   Next.js UI    │ ◄──────────────────► │  Rust Engine     │
│ Mission Control │                       │  (Lumen Sim)     │
└─────────────────┘                       └────────┬─────────┘
                                                   │
                                          ┌────────▼─────────┐
                                          │   PostgreSQL     │
                                          │  + TimescaleDB   │
                                          └──────────────────┘
```

**Frontend:** Next.js 16 + React 19 + TypeScript + Tailwind CSS  
**Backend:** Rust 1.82 + Axum + Tokio + SQLx  
**Database:** PostgreSQL 16 + TimescaleDB  
**Deployment:** Docker + Docker Compose

---

## 🚀 Quick Start

### Prerequisites
- Docker Desktop
- PowerShell or terminal

### Launch Mission Control

```powershell
# Clone the repository
git clone <repo-url>
cd mars-explorer

# Start all services
docker compose up --build

# Open browser to http://localhost:3000
```

**That's it!** See [QUICKSTART.md](QUICKSTART.md) for detailed commands.

---

## 📚 Documentation

- **[Design Document](_docs/DESIGN.md)** - Complete system architecture and specifications
- **[Lumen MX-1 Specs](_docs/rough-idea.txt)** - Technical rover specifications
- **[Quick Start Guide](QUICKSTART.md)** - Setup and development commands

---

## 🛠️ Development

### Structure
```
mars-explorer/
├── frontend/          # Next.js mission control dashboard
├── backend/           # Rust simulation engine
├── _docs/             # Design documentation
└── docker-compose.yml # Service orchestration
```

### Development Mode

**Frontend:**
```powershell
cd frontend
npm install
npm run dev
```

**Backend:**
```powershell
cd backend
cargo run
```

See [QUICKSTART.md](QUICKSTART.md) for detailed development setup.

---

## 🎯 Roadmap

### Phase 1: Core MVP ✅ (In Progress)
- [x] Project structure
- [x] Docker configuration
- [ ] Basic Lumen state machine
- [ ] Command processing
- [ ] WebSocket telemetry
- [ ] Mission control dashboard

### Phase 2: Movement & Data
- [ ] Movement physics
- [ ] Photo capture
- [ ] NASA API integration
- [ ] Terrain visualization
- [ ] Media gallery

### Phase 3: Realism & Polish
- [ ] Realistic communication delay
- [ ] Energy simulation
- [ ] Audio feedback
- [ ] Mission persistence
- [ ] Advanced UI

### Phase 4: Advanced Features
- [ ] Multi-rover support
- [ ] AI-assisted operations
- [ ] Educational mode
- [ ] Mission planning interface

See [DESIGN.md](_docs/DESIGN.md) for complete roadmap.

---

## 🧑‍🚀 About Lumen MX-1

**Lumen MX-1 Rover Unit** is an Autonomous Surface Exploration Vehicle (ASEV) – Mars Class, inspired by NASA's Curiosity and Perseverance rovers.

**Key Specs:**
- **Dimensions:** 3.0m × 2.7m × 2.2m
- **Power:** MMRTG-class RTG, ~110W continuous
- **Mobility:** Six-wheel rocker-bogie suspension
- **Speed:** 3-5 cm/s average
- **Instruments:** MastCam, spectrometer, environmental sensors, subsurface radar

---

## 🤝 Contributing

This project is in active development. Contributions welcome!

---

## 📄 License

[Add license here]

---

## 🙏 Acknowledgments

- NASA for Mars mission data and imagery
- JPL for rover technical documentation
- ESA for additional Mars datasets

---

**Command Lumen. Explore Mars. Discover the unknown.** 🔴