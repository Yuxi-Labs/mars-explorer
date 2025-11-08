# Mars Explorer - Quick Start Guide

##  Getting Started with Docker

### Prerequisites
- Docker Desktop installed and running
- PowerShell or terminal access

### Launch Mars Explorer

1. **Start all services:**
   ```powershell
   docker compose up --build
   ```

2. **Access Mission Control:**
   Open your browser to: **http://localhost:3000**

3. **API available at:**
   http://localhost:8080

### Commands

**Start services in background:**
```powershell
docker compose up -d --build
```

**View logs:**
```powershell
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f db
```

**Stop services:**
```powershell
docker compose down
```

**Stop and remove volumes (fresh start):**
```powershell
docker compose down -v
```

**Restart a specific service:**
```powershell
docker compose restart backend
```

### Development Mode (without Docker)

**Frontend:**
```powershell
cd frontend
npm install
npm run dev
# Open http://localhost:3000
```

**Backend:**
```powershell
cd backend
cargo run
# Listening on http://localhost:8080
```

**Database:**
```powershell
# Start PostgreSQL via Docker only
docker run --name mars-db -p 5432:5432 -e POSTGRES_USER=mars -e POSTGRES_PASSWORD=explorer -e POSTGRES_DB=mars_explorer -d timescale/timescaledb:latest-pg16
```

##  Service Ports

| Service | Port | URL |
|---------|------|-----|
| Frontend (Mission Control) | 3000 | http://localhost:3000 |
| Backend (Lumen Engine) | 8080 | http://localhost:8080 |
| Database (PostgreSQL) | 5432 | localhost:5432 |

##  Troubleshooting

**Port conflicts:**
If ports are already in use, edit `docker-compose.yml` to change the port mappings.

**Database connection issues:**
Wait for the database health check to pass before backend starts. Check logs:
```powershell
docker compose logs db
```

**Frontend can't connect to backend:**
Ensure `NEXT_PUBLIC_API_URL` in docker-compose.yml matches your backend URL.

**Build failures:**
```powershell
# Clean Docker cache
docker compose down
docker system prune -a
docker compose up --build
```

##  Environment Variables

Create `.env.local` in frontend or backend directories if needed:

**Frontend `.env.local`:**
```
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_WS_URL=ws://localhost:8080
```

**Backend `.env`:**
```
DATABASE_URL=postgresql://mars:explorer@localhost:5432/mars_explorer
RUST_LOG=debug
HOST=0.0.0.0
PORT=8080
```

##  Next Steps

1. Complete backend implementation (see `_docs/DESIGN.md` Phase 1)
2. Implement command processing and state machine
3. Set up WebSocket telemetry streaming
4. Build frontend dashboard components
5. Integrate NASA data APIs

---

**Ready to command Lumen!** 
