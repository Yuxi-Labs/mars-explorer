use crate::api::{TelemetryData, TelemetryMessage};
use crate::commands::{Command, CommandQueue, CommandStatus};
use crate::database::{AiRecommendation, Database, LearningSample};
use crate::knowledge_link::KnowledgeRecommendation;
use crate::rover::{RoverMode, SharedRoverState};
use chrono::Utc;
use serde_json::json;
use std::time::Duration;
use tokio::sync::broadcast;
use tokio::time::{sleep, timeout};
use tracing::{info, warn};
use uuid::Uuid;

/// Simulation engine that updates rover state and processes commands
///
/// Lumen MX-1 operates in a hybrid autonomous/commanded mode:
/// - Autonomously handles: Safety, hazards, power management, obstacle avoidance
/// - Accepts commands for: Mission objectives, science operations, navigation waypoints
/// - Reports all autonomous decisions and command execution status
pub struct SimulationEngine {
    rover_state: SharedRoverState,
    command_queue: CommandQueue,
    telemetry_tx: broadcast::Sender<TelemetryMessage>,
    last_autonomous_check: std::time::Instant,
    database: Option<std::sync::Arc<Database>>,
}

impl SimulationEngine {
    pub fn new(
        rover_state: SharedRoverState,
        command_queue: CommandQueue,
        telemetry_tx: broadcast::Sender<TelemetryMessage>,
        database: Option<std::sync::Arc<Database>>,
    ) -> Self {
        Self {
            rover_state,
            command_queue,
            telemetry_tx,
            last_autonomous_check: std::time::Instant::now(),
            database,
        }
    }

    /// Start the simulation loop
    ///
    /// Runs multiple concurrent tasks:
    /// - Autonomous systems (safety, hazards, power)
    /// - Command processing (human instructions)
    /// - Telemetry broadcasting
    /// - Environmental monitoring
    pub async fn run(mut self) {
        info!("Starting simulation engine - Lumen MX-1 autonomous systems online");

        let mut telemetry_interval = tokio::time::interval(Duration::from_secs(5));
        let mut command_check_interval = tokio::time::interval(Duration::from_secs(1));
        let mut power_update_interval = tokio::time::interval(Duration::from_secs(10));
        let mut autonomous_check_interval = tokio::time::interval(Duration::from_secs(3));
        let mut learning_interval = tokio::time::interval(Duration::from_secs(45));

        loop {
            tokio::select! {
                _ = telemetry_interval.tick() => {
                    self.broadcast_telemetry().await;
                }
                _ = command_check_interval.tick() => {
                    self.process_commands().await;
                }
                _ = power_update_interval.tick() => {
                    self.update_power_system().await;
                }
                _ = autonomous_check_interval.tick() => {
                    self.autonomous_decision_cycle().await;
                }
                _ = learning_interval.tick() => {
                    self.learning_cycle().await;
                }
            }
        }
    }

    /// Broadcast current telemetry to all connected clients
    async fn broadcast_telemetry(&self) {
        let rover = self.rover_state.read().await;

        let telemetry = TelemetryMessage::Telemetry {
            timestamp: Utc::now(),
            data: TelemetryData {
                battery: rover.power.battery_percent,
                temperature: rover.thermal.external_temp,
                position: [rover.position.latitude, rover.position.longitude],
                heading: rover.position.heading,
            },
        };

        let _ = self.telemetry_tx.send(telemetry);

        // Persist telemetry and mission state if DB available
        if let Some(db) = &self.database {
            // Best-effort, ignore errors in simulation loop
            let state_clone = rover.clone();
            let db = db.clone();
            tokio::spawn(async move {
                let _ = db.record_telemetry(&state_clone).await;
                let _ = db.update_mission_state(&state_clone).await;
            });
        }
    }

    /// Process commands from the queue
    async fn process_commands(&self) {
        // Check if rover can accept commands
        let rover = self.rover_state.read().await;
        if !rover.can_execute_command() {
            return;
        }
        drop(rover);

        // Get next command
        if let Some(mut entry) = self.command_queue.dequeue().await {
            info!("Executing command: {:?}", entry.command);

            // Add to history
            self.command_queue.add_to_history(entry.clone()).await;

            // Mark as executing
            entry.status = CommandStatus::Executing;
            entry.started_at = Some(Utc::now());
            self.command_queue.mark_executing(entry.id).await;

            // Persist command status if DB available
            if let Some(db) = &self.database {
                let db = db.clone();
                let entry_clone = entry.clone();
                tokio::spawn(async move {
                    let _ = db.save_command(&entry_clone).await;
                });
            }

            // Send acknowledgment event
            let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                timestamp: Utc::now(),
                event_type: "command_acknowledged".to_string(),
                severity: "info".to_string(),
                message: "Lumen [COMMANDED]: Received instruction. Beginning execution..."
                    .to_string(),
            });

            // Record event in DB if available
            if let Some(db) = &self.database {
                let db = db.clone();
                tokio::spawn(async move {
                    let _ = db
                        .record_event(
                            "command_acknowledged",
                            "info",
                            "Received instruction. Beginning execution...",
                        )
                        .await;
                });
            }

            // Execute command
            let result = self.execute_command(&entry.command).await;

            match result {
                Ok(message) => {
                    self.command_queue
                        .mark_completed(entry.id, message.clone())
                        .await;

                    let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                        timestamp: Utc::now(),
                        event_type: "command_completed".to_string(),
                        severity: "info".to_string(),
                        message: format!("Lumen [COMMANDED]: {}", message),
                    });

                    // Persist completion and event
                    if let Some(db) = &self.database {
                        let db = db.clone();
                        let mut completed_entry = entry.clone();
                        completed_entry.status = CommandStatus::Completed;
                        completed_entry.completed_at = Some(Utc::now());
                        completed_entry.result = Some(message.clone());
                        tokio::spawn(async move {
                            let _ = db.save_command(&completed_entry).await;
                            let _ = db.record_event("command_completed", "info", &message).await;
                        });
                    }
                }
                Err(error) => {
                    self.command_queue
                        .mark_failed(entry.id, error.clone())
                        .await;

                    let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                        timestamp: Utc::now(),
                        event_type: "command_failed".to_string(),
                        severity: "error".to_string(),
                        message: format!("Lumen [COMMANDED]: Execution failed - {}", error),
                    });

                    if let Some(db) = &self.database {
                        let db = db.clone();
                        let mut failed_entry = entry.clone();
                        failed_entry.status = CommandStatus::Failed;
                        failed_entry.completed_at = Some(Utc::now());
                        failed_entry.error = Some(error.clone());
                        tokio::spawn(async move {
                            let _ = db.save_command(&failed_entry).await;
                            let _ = db.record_event("command_failed", "error", &error).await;
                        });
                    }
                }
            }

            // Return to idle
            let mut rover = self.rover_state.write().await;
            rover.set_mode(RoverMode::Idle);
        }
    }

    /// Execute a specific command
    async fn execute_command(&self, command: &Command) -> Result<String, String> {
        let command_label = Self::describe_command(command);

        let result = {
            let mut rover = self.rover_state.write().await;

            match command {
                Command::Move {
                    latitude,
                    longitude,
                } => {
                    let start_lat = rover.position.latitude;
                    let start_lon = rover.position.longitude;
                    rover.set_mode(RoverMode::Moving);
                    drop(rover);

                    // Calculate distance using Haversine formula (meters)
                    let lat_diff = (latitude - start_lat).to_radians();
                    let lon_diff = (longitude - start_lon).to_radians();
                    let a = (lat_diff / 2.0).sin().powi(2)
                        + start_lat.to_radians().cos()
                            * latitude.to_radians().cos()
                            * (lon_diff / 2.0).sin().powi(2);
                    let c = 2.0 * a.sqrt().atan2((1.0 - a).sqrt());
                    let distance = 3389500.0 * c; // Mars radius in meters

                    // Calculate heading to target
                    let y = lon_diff.sin() * latitude.to_radians().cos();
                    let x = start_lat.to_radians().cos() * latitude.to_radians().sin()
                        - start_lat.to_radians().sin()
                            * latitude.to_radians().cos()
                            * lon_diff.cos();
                    let heading = y.atan2(x).to_degrees();
                    let heading_normalized = (heading + 360.0) % 360.0;

                    // Simulate movement time (Perseverance avg: ~0.05 m/s on rough terrain)
                    let duration = (distance / 0.05).ceil() as u64;
                    sleep(Duration::from_secs(duration.min(300))).await; // Cap at 5 minutes

                    let mut rover = self.rover_state.write().await;
                    rover.position.latitude = *latitude;
                    rover.position.longitude = *longitude;
                    rover.position.heading = heading_normalized;

                    Ok(format!(
                        "Arrived at destination: {:.6}°, {:.6}° (traversed {:.1}m)",
                        latitude, longitude, distance
                    ))
                }
                Command::Turn { degrees } => {
                    let old_heading = rover.position.heading;
                    rover.set_mode(RoverMode::Moving);
                    drop(rover);

                    // Turning time: ~1 degree per second (conservative)
                    let duration = (degrees.abs()).ceil() as u64;
                    sleep(Duration::from_secs(duration.min(60))).await; // Cap at 1 minute

                    let mut rover = self.rover_state.write().await;
                    let new_heading = (old_heading + *degrees + 360.0) % 360.0;
                    rover.position.heading = new_heading;

                    Ok(format!(
                        "Turned {:.1}°. New heading: {:.1}°",
                        degrees, new_heading
                    ))
                }
                Command::CapturePhoto { direction } => {
                    rover.set_mode(RoverMode::Capturing);
                    drop(rover);

                    sleep(Duration::from_secs(1)).await;

                    let dir = direction.as_deref().unwrap_or("forward");
                    Ok(format!(
                        "Photo captured ({} view). Transmitting data...",
                        dir
                    ))
                }
                Command::ReadEnvironment => {
                    let temp = rover.thermal.external_temp;
                    let battery = rover.power.battery_percent;

                    Ok(format!(
                        "Environment data: Temperature {:.1}°C, Battery {:.1}%, MMRTG nominal",
                        temp, battery
                    ))
                }
                Command::Status => Ok(format!(
                    "Status: {:?}, Battery: {:.1}%, Position: {:.4}°N, {:.4}°E",
                    rover.mode,
                    rover.power.battery_percent,
                    rover.position.latitude,
                    rover.position.longitude
                )),
                Command::Sleep => {
                    rover.set_mode(RoverMode::Sleeping);
                    Ok(
                        "Entering low-power sleep mode. MMRTG maintaining thermal control."
                            .to_string(),
                    )
                }
                Command::Wake => {
                    if rover.power.battery_percent < 20.0 {
                        return Err("Insufficient battery for wake operation.".to_string());
                    }
                    rover.set_mode(RoverMode::Idle);
                    Ok("Systems online. All subsystems nominal.".to_string())
                }
                Command::Stop => {
                    rover.set_mode(RoverMode::Idle);
                    Ok("Emergency stop executed. All movement halted.".to_string())
                }
                Command::MoveRelative { distance, heading } => {
                    let start_lat = rover.position.latitude;
                    let start_lon = rover.position.longitude;
                    rover.set_mode(RoverMode::Moving);
                    drop(rover);

                    // Convert distance and heading to lat/lon delta
                    // Mars: 1 degree latitude ≈ 111.32 km
                    let heading_rad = heading.to_radians();
                    let mars_meters_per_degree_lat = 111_320.0;
                    let mars_meters_per_degree_lon =
                        mars_meters_per_degree_lat * start_lat.to_radians().cos();

                    let delta_lat = (distance * heading_rad.cos()) / mars_meters_per_degree_lat;
                    let delta_lon = (distance * heading_rad.sin()) / mars_meters_per_degree_lon;

                    let new_lat = start_lat + delta_lat;
                    let new_lon = start_lon + delta_lon;

                    // Simulate movement time (Perseverance: ~0.05 m/s average)
                    let duration = (distance / 0.05).ceil() as u64;
                    sleep(Duration::from_secs(duration.min(300))).await; // Cap at 5 min

                    let mut rover = self.rover_state.write().await;
                    rover.position.latitude = new_lat;
                    rover.position.longitude = new_lon;
                    rover.position.heading = *heading;

                    Ok(format!(
                        "Traversed {:.1}m to {:.6}°, {:.6}°",
                        distance, new_lat, new_lon
                    ))
                }
                Command::Panorama => {
                    rover.set_mode(RoverMode::Capturing);
                    drop(rover);

                    // 360° panorama takes ~10-15 minutes for full resolution
                    sleep(Duration::from_secs(30)).await; // Simplified simulation

                    Ok("360° panorama captured. Generating composite image...".to_string())
                }
                Command::AnalyzeSample => {
                    rover.set_mode(RoverMode::Analyzing);
                    drop(rover);

                    // APXS spectrometer analysis takes 10-15 minutes
                    sleep(Duration::from_secs(20)).await; // Simplified simulation

                    // Simulate mineralogical data
                    Ok(format!(
                    "Sample analysis complete. Composition: SiO2 {:.1}%, Fe2O3 {:.1}%, Al2O3 {:.1}%, MgO {:.1}%",
                    rand::random::<f64>() * 20.0 + 40.0, // 40-60%
                    rand::random::<f64>() * 10.0 + 10.0, // 10-20%
                    rand::random::<f64>() * 5.0 + 5.0,    // 5-10%
                    rand::random::<f64>() * 5.0 + 5.0     // 5-10%
                ))
                }
                Command::ScanSubsurface => {
                    rover.set_mode(RoverMode::Analyzing);
                    drop(rover);

                    // Ground-penetrating radar scan
                    sleep(Duration::from_secs(15)).await;

                    let depth = rand::random::<f64>() * 5.0 + 5.0; // 5-10 meters
                    Ok(format!("Subsurface scan complete. Penetration depth: {:.1}m. Layered structure detected.", depth))
                }
                Command::Reboot => {
                    rover.set_mode(RoverMode::SafeMode);
                    drop(rover);

                    sleep(Duration::from_secs(30)).await; // System reboot

                    let mut rover = self.rover_state.write().await;
                    rover.set_mode(RoverMode::Idle);

                    Ok("System reboot complete. All subsystems nominal.".to_string())
                }
                Command::Recover => {
                    if rover.mode == RoverMode::SafeMode {
                        rover.set_mode(RoverMode::Idle);
                        Ok("Exited safe mode. Nominal operations resumed.".to_string())
                    } else {
                        Ok("Rover not in safe mode. No recovery needed.".to_string())
                    }
                }
                Command::SafeMode => {
                    rover.set_mode(RoverMode::SafeMode);
                    Ok("Entered safe mode. Minimal systems active.".to_string())
                }
                Command::Shutdown => {
                    rover.set_mode(RoverMode::SafeMode);
                    Ok(
                        "Initiated controlled shutdown. MMRTG maintaining thermal baseline."
                            .to_string(),
                    )
                }
                Command::CheckFirmware => {
                    let firmware_status = rover.firmware.status_report();
                    Ok(firmware_status)
                }
                Command::UpdateFirmware { component } => {
                    rover.set_mode(RoverMode::Analyzing);
                    let component_name = component.clone();
                    drop(rover);

                    // Simulate update check and download
                    sleep(Duration::from_secs(5)).await;

                    // For simplicity, just simulate an update without checking
                    // In production, you'd parse component string and match to FirmwareComponent enum
                    let result = format!("Simulated firmware update for {}: Check complete. Component at latest version.", component_name);
                    Ok(result)
                }
                Command::CheckNetwork => {
                    rover.set_mode(RoverMode::Analyzing);
                    drop(rover);

                    // Test connectivity
                    sleep(Duration::from_secs(2)).await;

                    let mut rover = self.rover_state.write().await;
                    let connected = rover.network.check_connection().await;
                    if connected {
                        let status = rover.network.status();
                        Ok(status)
                    } else {
                        Err("Network connectivity check failed".to_string())
                    }
                }
            }
        };

        if result.is_ok() {
            let mut rover = self.rover_state.write().await;
            rover.last_command = Some(command_label);
        }

        result
    }

    /// Update power system (battery charge/discharge)
    async fn update_power_system(&self) {
        let mut rover = self.rover_state.write().await;
        rover.advance_time(10.0);
        rover.update_power(10.0); // 10 seconds since last update

        // Check for low battery events
        if rover.power.battery_percent < 15.0 && rover.power.battery_percent > 14.0 {
            let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                timestamp: Utc::now(),
                event_type: "battery_low".to_string(),
                severity: "warning".to_string(),
                message: format!(
                    "Lumen [AUTONOMOUS]: Battery at {:.1}%. Entering sleep mode for conservation.",
                    rover.power.battery_percent
                ),
            });
        }
    }

    /// Autonomous decision-making cycle
    ///
    /// Lumen independently monitors and responds to:
    /// - Battery levels and power constraints
    /// - Thermal conditions
    /// - Hazards and obstacles (simulated)
    /// - Communication windows
    /// - System health
    async fn autonomous_decision_cycle(&mut self) {
        let mut rover = self.rover_state.write().await;

        // Check if in safe mode - autonomous recovery attempt
        if rover.mode == RoverMode::SafeMode {
            if rover.power.battery_percent > 30.0 {
                let battery = rover.power.battery_percent;
                rover.set_mode(RoverMode::Idle);
                drop(rover);
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "autonomous_recovery".to_string(),
                    severity: "info".to_string(),
                    message: format!("Lumen [AUTONOMOUS]: Battery at {:.1}%. Systems nominal. Exiting safe mode.", battery),
                });
                return;
            }
        }

        // Autonomous wake from sleep if battery charged
        if rover.mode == RoverMode::Sleeping && rover.power.battery_percent > 40.0 {
            let battery = rover.power.battery_percent;
            rover.set_mode(RoverMode::Idle);
            drop(rover);
            let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                timestamp: Utc::now(),
                event_type: "autonomous_wake".to_string(),
                severity: "info".to_string(),
                message: format!(
                    "Lumen [AUTONOMOUS]: Battery recharged to {:.1}%. Resuming operations.",
                    battery
                ),
            });
            return;
        }

        // Simulate hazard detection (random events for realism)
        if rover.mode == RoverMode::Moving {
            let now = std::time::Instant::now();
            if now.duration_since(self.last_autonomous_check).as_secs() > 10 {
                self.last_autonomous_check = now;

                // Simulate obstacle detection (5% chance during movement)
                if rand::random::<f64>() < 0.05 {
                    rover.set_mode(RoverMode::Idle);
                    drop(rover);
                    let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                        timestamp: Utc::now(),
                        event_type: "hazard_detected".to_string(),
                        severity: "warning".to_string(),
                        message: "Lumen [AUTONOMOUS]: Obstacle detected 2.5m ahead. Halting movement. Awaiting instructions.".to_string(),
                    });
                    return;
                }
            }
        }

        // Thermal management (autonomous heating/cooling)
        let thermal_temp = rover.thermal.internal_temp;
        let current_mode = rover.mode;
        let battery_percent = rover.power.battery_percent;

        if thermal_temp < 0.0 {
            drop(rover);
            let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                timestamp: Utc::now(),
                event_type: "thermal_control".to_string(),
                severity: "info".to_string(),
                message:
                    "Lumen [AUTONOMOUS]: Internal temperature low. Activating survival heaters."
                        .to_string(),
            });
            return;
        }

        // ACTIVE EXPLORATION - Rover pursues its mission autonomously
        drop(rover); // Release the lock for mission execution

        // If idle and battery is sufficient, initiate exploration activities
        if current_mode == RoverMode::Idle && battery_percent > 25.0 {
            let action_roll = rand::random::<f64>();

            if action_roll < 0.15 {
                // 15% chance - explore new terrain
                // Generate random nearby coordinates (relative movement)
                let distance = rand::random::<f64>() * 10.0 + 5.0; // 5-15 meters
                let heading = rand::random::<f64>() * 360.0; // Random direction
                let _ = self
                    .command_queue
                    .enqueue(Command::MoveRelative { distance, heading })
                    .await;
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "autonomous_exploration".to_string(),
                    severity: "info".to_string(),
                    message: format!("Lumen [AUTONOMOUS MISSION]: Initiating terrain exploration. Moving {:.1}m at heading {:.0}°.", distance, heading),
                });
            } else if action_roll < 0.25 {
                // 10% chance - capture panoramic imagery
                let _ = self.command_queue.enqueue(Command::Panorama).await;
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "autonomous_science".to_string(),
                    severity: "info".to_string(),
                    message: "Lumen [AUTONOMOUS MISSION]: Geological features detected. Capturing 360° panorama for analysis.".to_string(),
                });
            } else if action_roll < 0.35 {
                // 10% chance - capture single photo
                let _ = self
                    .command_queue
                    .enqueue(Command::CapturePhoto { direction: None })
                    .await;
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "autonomous_documentation".to_string(),
                    severity: "info".to_string(),
                    message: "Lumen [AUTONOMOUS MISSION]: Point of interest identified. Documenting terrain features.".to_string(),
                });
            } else if action_roll < 0.42 {
                // 7% chance - analyze sample
                let _ = self.command_queue.enqueue(Command::AnalyzeSample).await;
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "autonomous_science".to_string(),
                    severity: "info".to_string(),
                    message: "Lumen [AUTONOMOUS MISSION]: Mineralogical analysis initiated. Deploying APXS spectrometer.".to_string(),
                });

                // Simulate AI knowledge query when detecting unknown minerals (20% of samples)
                if rand::random::<f64>() < 0.20 {
                    self.query_ai_for_mineral_identification().await;
                }
            } else if action_roll < 0.47 {
                // 5% chance - subsurface scan
                let _ = self.command_queue.enqueue(Command::ScanSubsurface).await;
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "autonomous_science".to_string(),
                    severity: "info".to_string(),
                    message: "Lumen [AUTONOMOUS MISSION]: Investigating subsurface composition. Ground-penetrating radar active.".to_string(),
                });
            } else if action_roll < 0.52 {
                // 5% chance - environmental reading
                let _ = self.command_queue.enqueue(Command::ReadEnvironment).await;
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "autonomous_monitoring".to_string(),
                    severity: "info".to_string(),
                    message: "Lumen [AUTONOMOUS MISSION]: Atmospheric conditions survey. Recording weather patterns.".to_string(),
                });
            }
        }

        // Periodic status reporting
        if rand::random::<f64>() < 0.02 {
            // 2% chance per cycle
            let status_msg = match current_mode {
                RoverMode::Idle => format!("Lumen [STATUS]: Idle, seeking objectives. Battery: {:.1}%. All systems nominal.", battery_percent),
                RoverMode::Moving => format!("Lumen [STATUS]: In transit. Battery: {:.1}%. Navigation systems active.", battery_percent),
                RoverMode::Sleeping => format!("Lumen [STATUS]: Sleep mode. Battery: {:.1}%. MMRTG maintaining thermal control.", battery_percent),
                _ => format!("Lumen [STATUS]: Mode: {:?}. Battery: {:.1}%.", current_mode, battery_percent),
            };

            let _ = self.telemetry_tx.send(TelemetryMessage::Status {
                timestamp: Utc::now(),
                message: status_msg,
                category: "autonomous".to_string(),
            });
        }
    }

    /// Query the knowledge system when Lumen encounters something unknown
    /// This demonstrates autonomous use of the rover's knowledge link as an internal tool
    async fn query_ai_for_mineral_identification(&self) {
        let (signature, expected_mineral, mut knowledge_link) = {
            let mut rover = self.rover_state.write().await;

            // Simulate spectral signature detection
            let wavelengths = ["850nm and 1050nm", "530nm and 920nm", "680nm and 760nm"];
            let minerals = ["hematite", "olivine", "chlorophyll-like organics"];
            let idx = rand::random::<usize>() % wavelengths.len();
            let signature = wavelengths[idx].to_string();
            let expected_mineral = minerals[idx].to_string();

            // Temporarily take ownership of the knowledge link so we can query without
            // holding the rover write lock.
            let knowledge_link = std::mem::take(&mut rover.knowledge_link);

            (signature, expected_mineral, knowledge_link)
        };

        let prompt = format!(
            "What mineral or compound shows strong absorption bands at {}? Provide brief identification.",
            signature
        );

        // Bound the remote call so an unreachable AI service does not stall status reads.
        let query_result = timeout(Duration::from_secs(4), knowledge_link.query(&prompt)).await;

        let mut rover = self.rover_state.write().await;
        rover.knowledge_link = knowledge_link;
        drop(rover);

        match query_result {
            Ok(Ok(result)) => {
                let message = if result
                    .answer
                    .to_lowercase()
                    .contains(&expected_mineral.to_lowercase())
                {
                    format!(
                        "Lumen [KNOWLEDGE]: Spectral signature at {} detected. Consulting knowledge base... \
                        Identified as {} (confidence: {:.0}%). Scientific significance: Mars water history.",
                        signature, expected_mineral, result.confidence * 100.0
                    )
                } else {
                    format!(
                        "Lumen [KNOWLEDGE]: Analyzing spectral signature at {}. Assessment: {} \
                        (confidence: {:.0}%)",
                        signature,
                        result.answer,
                        result.confidence * 100.0
                    )
                };

                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "ai_knowledge_query".to_string(),
                    severity: "info".to_string(),
                    message,
                });
            }
            Ok(Err(error)) => {
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "ai_query_failed".to_string(),
                    severity: "warning".to_string(),
                    message: format!(
                        "Lumen [KNOWLEDGE]: Unable to consult knowledge base: {}",
                        error
                    ),
                });
            }
            Err(_) => {
                let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                    timestamp: Utc::now(),
                    event_type: "ai_query_failed".to_string(),
                    severity: "warning".to_string(),
                    message: "Lumen [KNOWLEDGE]: Knowledge link request timed out. Continuing without guidance.".to_string(),
                });
            }
        }
    }

    async fn learning_cycle(&self) {
        // Snapshot current rover state for learning prompt
        let (snapshot_text, detail_json) = {
            let rover = self.rover_state.read().await;
            let summary = format!(
                "Mode: {:?}, Battery: {:.1}%, Position: ({:.4}, {:.4}), Heading: {:.0}°, Thermal: {:.1}°C / {:.1}°C, Signal: {}",
                rover.mode,
                rover.power.battery_percent,
                rover.position.latitude,
                rover.position.longitude,
                rover.position.heading,
                rover.thermal.internal_temp,
                rover.thermal.external_temp,
                rover.communications.signal_strength
            );

            let detail = json!({
                "mode": format!("{:?}", rover.mode),
                "battery_percent": rover.power.battery_percent,
                "mmrtg_output": rover.power.mmrtg_output,
                "power_consumption": rover.power.consumption,
                "position": {
                    "latitude": rover.position.latitude,
                    "longitude": rover.position.longitude,
                    "elevation": rover.position.elevation,
                    "heading": rover.position.heading,
                },
                "thermal": {
                    "internal": rover.thermal.internal_temp,
                    "external": rover.thermal.external_temp,
                },
                "communications": {
                    "signal": rover.communications.signal_strength,
                    "next_window": rover.communications.next_relay_window,
                }
            });

            (summary, detail)
        };

        // Store learning sample if persistence is enabled
        if let Some(db) = &self.database {
            let db = db.clone();
            let summary = snapshot_text.clone();
            let detail = detail_json.clone();
            tokio::spawn(async move {
                let sample = LearningSample {
                    id: Uuid::new_v4(),
                    created_at: Utc::now(),
                    summary,
                    detail,
                    source: "telemetry".to_string(),
                    processed: false,
                    notes: None,
                };

                if let Err(e) = db.add_learning_sample(&sample).await {
                    warn!("Failed to persist learning sample: {}", e);
                }
            });
        }

        // Request a structured recommendation
        let recommendation = {
            let mut rover = self.rover_state.write().await;
            rover.knowledge_link.recommend_command(&snapshot_text).await
        };

        let recommendation = match recommendation {
            Ok(rec) => rec,
            Err(err) => {
                warn!("Learning loop failed to get recommendation: {}", err);
                return;
            }
        };

        // Persist recommendation for traceability
        let recommendation_id = Uuid::new_v4();

        if let Some(db) = &self.database {
            let db = db.clone();
            let record = AiRecommendation {
                id: recommendation_id,
                created_at: Utc::now(),
                context: snapshot_text.clone(),
                recommendation: recommendation.raw.clone(),
                action: recommendation.action.clone(),
                confidence: recommendation.confidence,
                status: "pending".to_string(),
                metadata: json!({
                    "parameters": recommendation.parameters.clone(),
                    "rationale": recommendation.rationale.clone(),
                }),
            };

            tokio::spawn(async move {
                if let Err(e) = db.enqueue_recommendation(&record).await {
                    warn!("Failed to persist AI recommendation: {}", e);
                }
            });
        }

        // Attempt to convert recommendation into a rover command
        if let Some(command) = Self::command_from_recommendation(&recommendation) {
            self.command_queue.enqueue(command.clone()).await;

            if let Some(db) = &self.database {
                let db = db.clone();
                tokio::spawn(async move {
                    if let Err(e) = db
                        .update_recommendation_status(recommendation_id, "queued")
                        .await
                    {
                        warn!("Failed to update recommendation status: {}", e);
                    }
                });
            }

            let _ = self.telemetry_tx.send(TelemetryMessage::Event {
                timestamp: Utc::now(),
                event_type: "ai_recommendation_enqueued".to_string(),
                severity: "info".to_string(),
                message: format!(
                    "Lumen [LEARNING]: Enqueued AI-derived command {:?} ({})",
                    command, recommendation.rationale
                ),
            });
        } else {
            warn!(
                "Learning loop produced unsupported action: {}",
                recommendation.action
            );
            if let Some(db) = &self.database {
                let db = db.clone();
                tokio::spawn(async move {
                    if let Err(e) = db
                        .update_recommendation_status(recommendation_id, "skipped")
                        .await
                    {
                        warn!("Failed to mark recommendation skipped: {}", e);
                    }
                });
            }
        }
    }

    fn command_from_recommendation(rec: &KnowledgeRecommendation) -> Option<Command> {
        match rec.action.as_str() {
            "MOVE_RELATIVE" => {
                let distance = rec
                    .parameters
                    .get("distance")
                    .and_then(|v| v.as_f64())
                    .unwrap_or(5.0);
                let heading = rec
                    .parameters
                    .get("heading")
                    .and_then(|v| v.as_f64())
                    .unwrap_or(0.0);
                Some(Command::MoveRelative { distance, heading })
            }
            "CAPTURE_PHOTO" => {
                let direction = rec
                    .parameters
                    .get("direction")
                    .and_then(|v| v.as_str())
                    .map(|s| s.to_string());
                Some(Command::CapturePhoto { direction })
            }
            "PANORAMA" => Some(Command::Panorama),
            "ANALYZE_SAMPLE" => Some(Command::AnalyzeSample),
            "SCAN_SUBSURFACE" => Some(Command::ScanSubsurface),
            "STATUS" => Some(Command::Status),
            "REST" => Some(Command::Sleep),
            _ => None,
        }
    }

    fn describe_command(command: &Command) -> String {
        match command {
            Command::Move {
                latitude,
                longitude,
            } => {
                format!("MOVE to {:.4}°, {:.4}°", latitude, longitude)
            }
            Command::MoveRelative { distance, heading } => {
                format!("MOVE_RELATIVE {:.1}m @ {:.0}°", distance, heading)
            }
            Command::Turn { degrees } => format!("TURN {:.0}°", degrees),
            Command::Stop => "STOP".to_string(),
            Command::CapturePhoto { direction } => format!(
                "CAPTURE_PHOTO {}",
                direction.as_deref().unwrap_or("forward")
            ),
            Command::Panorama => "PANORAMA".to_string(),
            Command::AnalyzeSample => "ANALYZE_SAMPLE".to_string(),
            Command::ScanSubsurface => "SCAN_SUBSURFACE".to_string(),
            Command::ReadEnvironment => "READ_ENVIRONMENT".to_string(),
            Command::Sleep => "SLEEP".to_string(),
            Command::Wake => "WAKE".to_string(),
            Command::Status => "STATUS".to_string(),
            Command::Reboot => "REBOOT".to_string(),
            Command::SafeMode => "SAFE_MODE".to_string(),
            Command::Recover => "RECOVER".to_string(),
            Command::Shutdown => "SHUTDOWN".to_string(),
            Command::CheckFirmware => "CHECK_FIRMWARE".to_string(),
            Command::UpdateFirmware { component } => {
                format!("UPDATE_FIRMWARE {}", component)
            }
            Command::CheckNetwork => "CHECK_NETWORK".to_string(),
        }
    }
}
