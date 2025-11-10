-- Mars Explorer Database Schema
-- Version: 1.0
-- Description: Initial schema for rover telemetry, commands, and mission data

-- Enable TimescaleDB extension (if available)
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Telemetry table (time-series data)
CREATE TABLE IF NOT EXISTS telemetry (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Power system
    battery_percent DOUBLE PRECISION NOT NULL,
    mmrtg_output DOUBLE PRECISION NOT NULL,
    power_consumption DOUBLE PRECISION NOT NULL,
    
    -- Position
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    elevation DOUBLE PRECISION NOT NULL,
    heading DOUBLE PRECISION NOT NULL,
    
    -- Thermal
    internal_temp DOUBLE PRECISION NOT NULL,
    external_temp DOUBLE PRECISION NOT NULL,
    
    -- Communications
    signal_strength VARCHAR(50),
    
    -- Rover state
    rover_mode VARCHAR(50) NOT NULL,
    sol INTEGER NOT NULL
);

-- Create hypertable for time-series optimization (if TimescaleDB is available)
-- SELECT create_hypertable('telemetry', 'timestamp', if_not_exists => TRUE);

-- Create index for time-based queries
CREATE INDEX IF NOT EXISTS idx_telemetry_timestamp ON telemetry(timestamp DESC);

-- Commands table
CREATE TABLE IF NOT EXISTS commands (
    id UUID PRIMARY KEY,
    command_type VARCHAR(100) NOT NULL,
    parameters JSONB,
    status VARCHAR(50) NOT NULL,
    
    queued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    result TEXT,
    error TEXT,
    
    estimated_duration INTEGER -- seconds
);

CREATE INDEX IF NOT EXISTS idx_commands_status ON commands(status);
CREATE INDEX IF NOT EXISTS idx_commands_queued_at ON commands(queued_at DESC);

-- Events table
CREATE TABLE IF NOT EXISTS events (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    event_type VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL, -- info, warning, error, critical
    message TEXT NOT NULL,
    related_data JSONB
);

CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_severity ON events(severity);

-- Media table (photos, scans, etc.)
CREATE TABLE IF NOT EXISTS media (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    media_type VARCHAR(50) NOT NULL, -- photo, spectrograph, radar, etc.
    
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    
    metadata JSONB,
    file_path TEXT,
    
    sol INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_media_timestamp ON media(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_media_type ON media(media_type);

-- Mission state table (single row, updated frequently)
CREATE TABLE IF NOT EXISTS mission_state (
    id INTEGER PRIMARY KEY DEFAULT 1,
    current_sol INTEGER NOT NULL,
    mission_time TIMESTAMPTZ NOT NULL,
    rover_mode VARCHAR(50) NOT NULL,
    
    -- Current position
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    elevation DOUBLE PRECISION NOT NULL,
    heading DOUBLE PRECISION NOT NULL,
    
    -- Current power
    battery_percent DOUBLE PRECISION NOT NULL,
    
    last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT single_row CHECK (id = 1)
);

-- Initialize mission state with default values
INSERT INTO mission_state (id, current_sol, mission_time, rover_mode, latitude, longitude, elevation, heading, battery_percent)
VALUES (1, 1, NOW(), 'IDLE', 18.4451, 77.4509, -2540.0, 135.0, 67.0)
ON CONFLICT (id) DO NOTHING;

-- Function to automatically record telemetry snapshots
CREATE OR REPLACE FUNCTION record_telemetry_snapshot()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO telemetry (
        battery_percent, mmrtg_output, power_consumption,
        latitude, longitude, elevation, heading,
        internal_temp, external_temp,
        rover_mode, sol
    )
    VALUES (
        NEW.battery_percent, 110.0, 75.0,
        NEW.latitude, NEW.longitude, NEW.elevation, NEW.heading,
        15.0, -45.0,
        NEW.rover_mode, NEW.current_sol
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-record telemetry when mission state changes
CREATE TRIGGER trigger_record_telemetry
AFTER UPDATE ON mission_state
FOR EACH ROW
EXECUTE FUNCTION record_telemetry_snapshot();

-- Create views for common queries

-- Latest telemetry (last 100 records)
CREATE OR REPLACE VIEW latest_telemetry AS
SELECT * FROM telemetry
ORDER BY timestamp DESC
LIMIT 100;

-- Active commands (queued or executing)
CREATE OR REPLACE VIEW active_commands AS
SELECT * FROM commands
WHERE status IN ('queued', 'executing')
ORDER BY queued_at ASC;

-- Recent events (last 24 hours)
CREATE OR REPLACE VIEW recent_events AS
SELECT * FROM events
WHERE timestamp > NOW() - INTERVAL '24 hours'
ORDER BY timestamp DESC;

-- Command statistics
CREATE OR REPLACE VIEW command_stats AS
SELECT 
    command_type,
    status,
    COUNT(*) as count,
    AVG(EXTRACT(EPOCH FROM (completed_at - started_at))) as avg_duration_seconds
FROM commands
WHERE completed_at IS NOT NULL
GROUP BY command_type, status;
