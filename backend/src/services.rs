/// Service layer for rover operations
///
/// This module provides high-level business logic for rover operations,
/// decoupled from HTTP/API concerns. This allows the same logic to be
/// used from different interfaces (REST, WebSocket, CLI, etc.)
use crate::commands::{Command, CommandQueue};
use crate::database::{AiRecommendation, Database, KnowledgeEntry, LearningSample};
use crate::error::{AppError, AppResult};
use crate::rover::SharedRoverState;
use chrono::{DateTime, Utc};
use std::sync::Arc;
use tracing::info;

/// Service for rover state management and queries
#[derive(Clone)]
pub struct RoverService {
    rover_state: SharedRoverState,
}

impl RoverService {
    pub fn new(rover_state: SharedRoverState) -> Self {
        Self { rover_state }
    }

    /// Get current rover status
    pub async fn get_status(&self) -> AppResult<RoverStatusResponse> {
        let state = self.rover_state.read().await;

        Ok(RoverStatusResponse {
            rover: state.rover.clone(),
            sol: state.sol,
            mission_time: state.mission_time,
            timestamp: Utc::now(),
            uptime: state.uptime,
            mode: format!("{:?}", state.mode),
            position: Position {
                latitude: state.position.latitude,
                longitude: state.position.longitude,
                elevation: state.position.elevation,
                heading: state.position.heading,
            },
            power: PowerStatus {
                battery_percent: state.power.battery_percent,
                mmrtg_output: state.power.mmrtg_output,
                consumption: state.power.consumption,
                battery_temp: state.power.battery_temp,
                charging: state.power.charging,
            },
            thermal: ThermalStatus {
                internal_temp: state.thermal.internal_temp,
                external_temp: state.thermal.external_temp,
                radiator_temp: state.thermal.radiator_temp,
                heating_active: state.thermal.heating_active,
            },
            communications: CommunicationsStatus {
                signal_strength: state.communications.signal_strength.clone(),
                next_relay_window: state.communications.next_relay_window,
            },
            last_command: state.last_command.clone(),
        })
    }

    /// Get detailed telemetry data
    pub async fn get_telemetry(&self) -> AppResult<TelemetryResponse> {
        let state = self.rover_state.read().await;

        Ok(TelemetryResponse {
            timestamp: Utc::now(),
            battery: state.power.battery_percent,
            temperature: state.thermal.external_temp,
            position: [state.position.latitude, state.position.longitude],
            heading: state.position.heading,
            mode: format!("{:?}", state.mode),
            mmrtg_output: state.power.mmrtg_output,
            power_consumption: state.power.consumption,
        })
    }

    /// Check if rover can execute a command
    pub async fn can_execute_command(&self) -> AppResult<bool> {
        let state = self.rover_state.read().await;
        Ok(state.can_execute_command())
    }

    /// Get knowledge link status
    pub async fn get_ai_status(&self) -> AppResult<String> {
        let state = self.rover_state.read().await;
        Ok(state.knowledge_link.status())
    }

    /// Query the knowledge system (internal tool exposed via API)
    pub async fn ai_query(
        &self,
        question: String,
    ) -> AppResult<crate::knowledge_link::QueryResult> {
        let mut state = self.rover_state.write().await;
        let result = state
            .knowledge_link
            .query(&question)
            .await
            .map_err(|e| AppError::AIError(e))?;
        Ok(result)
    }

    /// Get a suggested action from the knowledge system given a context
    pub async fn ai_suggest_action(&self, context: String) -> AppResult<String> {
        let mut state = self.rover_state.write().await;
        let suggestion = state
            .knowledge_link
            .suggest_action(&context)
            .await
            .map_err(|e| AppError::AIError(e))?;
        Ok(suggestion)
    }

    /// Get firmware status
    pub async fn get_firmware_status(&self) -> AppResult<String> {
        let state = self.rover_state.read().await;
        Ok(state.firmware.status_report())
    }

    /// Get network status
    pub async fn get_network_status(&self) -> AppResult<String> {
        let state = self.rover_state.read().await;
        Ok(state.network.status())
    }
}

/// Service for command queue management
#[derive(Clone)]
pub struct CommandService {
    command_queue: CommandQueue,
    rover_state: SharedRoverState,
}

impl CommandService {
    pub fn new(command_queue: CommandQueue, rover_state: SharedRoverState) -> Self {
        Self {
            command_queue,
            rover_state,
        }
    }

    /// Submit a new command to the queue
    pub async fn submit_command(&self, command: Command) -> AppResult<CommandSubmissionResponse> {
        // Validate command can be executed
        let state = self.rover_state.read().await;
        if !state.can_execute_command() {
            return Err(AppError::CommandError(
                "Rover cannot execute commands in current state".to_string(),
            ));
        }
        drop(state);

        // Get estimated duration
        let estimated_duration = match command {
            Command::Move { .. } => 180,
            Command::Turn { .. } => 30,
            Command::CapturePhoto { .. } => 5,
            Command::ReadEnvironment => 3,
            Command::Status => 1,
            Command::Sleep => 1,
            Command::Wake => 5,
            Command::Stop => 1,
            Command::MoveRelative { .. } => 180,
            Command::Panorama => 60,
            Command::AnalyzeSample => 300,
            Command::ScanSubsurface => 180,
            Command::Reboot => 30,
            Command::Recover => 5,
            Command::SafeMode => 1,
            Command::Shutdown => 10,
            Command::CheckFirmware => 5,
            Command::UpdateFirmware { .. } => 300,
            Command::CheckNetwork => 3,
        };

        // Enqueue command
        let entry = self.command_queue.enqueue(command.clone()).await;
        let command_id = entry.id.to_string();
        let position = self.command_queue.size().await;

        info!("Command submitted: {:?} (ID: {})", command, command_id);

        Ok(CommandSubmissionResponse {
            status: "queued".to_string(),
            command_id,
            queue_position: position,
            estimated_start: Utc::now(),
            estimated_duration_seconds: estimated_duration,
        })
    }

    /// Get current command queue
    pub async fn get_queue(&self) -> AppResult<Vec<CommandQueueEntry>> {
        // For now, return empty as peek_all doesn't exist
        // TODO: Implement peek_all in CommandQueue
        Ok(Vec::new())
    }

    /// Get queue size
    pub async fn get_queue_size(&self) -> AppResult<usize> {
        Ok(self.command_queue.size().await)
    }
}

/// Knowledge persistence and learning insights API
#[derive(Clone)]
pub struct KnowledgeService {
    database: Option<Arc<Database>>,
}

impl KnowledgeService {
    pub fn new(database: Option<Arc<Database>>) -> Self {
        Self { database }
    }

    fn database(&self) -> AppResult<Arc<Database>> {
        self.database.as_ref().cloned().ok_or_else(|| {
            AppError::DatabaseError(
                "Knowledge memory is not configured for this deployment".to_string(),
            )
        })
    }

    pub async fn recent_entries(&self, limit: usize) -> AppResult<Vec<KnowledgeEntry>> {
        let db = self.database()?;
        let entries = db
            .recent_knowledge_entries(limit as i64)
            .await
            .map_err(AppError::from)?;
        Ok(entries)
    }

    pub async fn search_entries(
        &self,
        query: &str,
        limit: usize,
    ) -> AppResult<Vec<KnowledgeEntry>> {
        let db = self.database()?;
        let trimmed = query.trim();
        if trimmed.is_empty() {
            return self.recent_entries(limit).await;
        }

        let entries = db
            .search_knowledge_entries(trimmed, limit as i64)
            .await
            .map_err(AppError::from)?;
        Ok(entries)
    }

    pub async fn recent_learning_samples(&self, limit: usize) -> AppResult<Vec<LearningSample>> {
        let db = self.database()?;
        let samples = db
            .recent_learning_samples(limit as i64)
            .await
            .map_err(AppError::from)?;
        Ok(samples)
    }

    pub async fn recent_recommendations(
        &self,
        status: Option<String>,
        limit: usize,
    ) -> AppResult<Vec<AiRecommendation>> {
        let db = self.database()?;
        let recommendations = db
            .list_ai_recommendations(status.as_deref(), limit as i64)
            .await
            .map_err(AppError::from)?;
        Ok(recommendations)
    }
}

// Response types
use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct RoverStatusResponse {
    pub rover: String,
    pub sol: u32,
    pub mission_time: DateTime<Utc>,
    pub timestamp: DateTime<Utc>,
    pub uptime: f64,
    pub mode: String,
    pub position: Position,
    pub power: PowerStatus,
    pub thermal: ThermalStatus,
    pub communications: CommunicationsStatus,
    pub last_command: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct Position {
    pub latitude: f64,
    pub longitude: f64,
    pub elevation: f64,
    pub heading: f64,
}

#[derive(Debug, Serialize)]
pub struct PowerStatus {
    pub battery_percent: f64,
    pub mmrtg_output: f64,
    pub consumption: f64,
    pub battery_temp: f64,
    pub charging: bool,
}

#[derive(Debug, Serialize)]
pub struct ThermalStatus {
    pub internal_temp: f64,
    pub external_temp: f64,
    pub radiator_temp: f64,
    pub heating_active: bool,
}

#[derive(Debug, Serialize)]
pub struct CommunicationsStatus {
    pub signal_strength: String,
    pub next_relay_window: Option<DateTime<Utc>>,
}

#[derive(Debug, Serialize)]
pub struct TelemetryResponse {
    pub timestamp: DateTime<Utc>,
    pub battery: f64,
    pub temperature: f64,
    pub position: [f64; 2],
    pub heading: f64,
    pub mode: String,
    pub mmrtg_output: f64,
    pub power_consumption: f64,
}

#[derive(Debug, Serialize)]
pub struct CommandSubmissionResponse {
    pub status: String,
    pub command_id: String,
    pub queue_position: usize,
    pub estimated_start: DateTime<Utc>,
    pub estimated_duration_seconds: u64,
}

#[derive(Debug, Serialize)]
pub struct CommandQueueEntry {
    pub id: String,
    pub command: String,
    pub status: String,
    pub submitted_at: DateTime<Utc>,
    pub estimated_duration: u64,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rover::RoverState;
    use std::sync::Arc;
    use tokio::sync::RwLock;

    #[tokio::test]
    async fn test_rover_service_get_status() {
        let rover_state = Arc::new(RwLock::new(RoverState::default()));
        let service = RoverService::new(rover_state);

        let status = service.get_status().await;
        assert!(status.is_ok());
    }

    #[tokio::test]
    async fn test_command_service_submit() {
        let rover_state = Arc::new(RwLock::new(RoverState::default()));
        let command_queue = CommandQueue::new();
        let service = CommandService::new(command_queue, rover_state);

        let command = Command::Status;
        let result = service.submit_command(command).await;
        assert!(result.is_ok());
    }
}
