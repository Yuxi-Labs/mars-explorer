use crate::commands::{Command, CommandEntry, CommandQueue};
use crate::rover::{RoverState, SharedRoverState};
use axum::{
    extract::{
        ws::{Message, WebSocket},
        State, WebSocketUpgrade,
    },
    http::StatusCode,
    response::{IntoResponse, Json, Response},
    routing::{get, post},
    Router,
};
use chrono::{DateTime, Utc};
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use tokio::sync::broadcast;
use tracing::{error, info};

/// Application state shared across all handlers
#[derive(Clone)]
pub struct AppState {
    pub rover_state: SharedRoverState,
    pub command_queue: CommandQueue,
    pub telemetry_tx: broadcast::Sender<TelemetryMessage>,
}

/// Telemetry message broadcast to all WebSocket clients
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum TelemetryMessage {
    Telemetry {
        timestamp: DateTime<Utc>,
        data: TelemetryData,
    },
    Event {
        timestamp: DateTime<Utc>,
        event_type: String,
        severity: String,
        message: String,
    },
    Status {
        timestamp: DateTime<Utc>,
        message: String,
        category: String,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TelemetryData {
    pub battery: f64,
    pub temperature: f64,
    pub position: [f64; 2],
    pub heading: f64,
}

/// Command submission request
#[derive(Debug, Deserialize)]
pub struct CommandRequest {
    #[serde(flatten)]
    pub command: Command,
}

/// Command submission response
#[derive(Debug, Serialize)]
pub struct CommandResponse {
    pub status: String,
    pub queue_position: usize,
    pub estimated_start: DateTime<Utc>,
    pub estimated_duration: String,
    pub command_id: String,
}

/// Create the API router (legacy - WebSocket only)
pub fn create_router(state: AppState) -> Router {
    Router::new()
        .route("/ws/telemetry", get(telemetry_websocket))
        .with_state(state)
}

/// GET /api/status - Get current rover status
async fn get_status(State(state): State<AppState>) -> Json<RoverState> {
    let rover = state.rover_state.read().await;
    Json(rover.clone())
}

/// POST /api/command - Submit a command to the queue
async fn submit_command(
    State(state): State<AppState>,
    Json(req): Json<CommandRequest>,
) -> Result<Json<CommandResponse>, AppError> {
    info!("Received command: {:?}", req.command);

    // Enqueue the command
    let entry = state.command_queue.enqueue(req.command).await;
    let queue_size = state.command_queue.size().await;

    // Broadcast status message
    let _ = state.telemetry_tx.send(TelemetryMessage::Status {
        timestamp: Utc::now(),
        message: "Sending command to Lumen...".to_string(),
        category: "system".to_string(),
    });

    Ok(Json(CommandResponse {
        status: "queued".to_string(),
        queue_position: queue_size,
        estimated_start: Utc::now(),
        estimated_duration: format!("{}s", entry.estimated_duration()),
        command_id: entry.id.to_string(),
    }))
}

/// GET /api/queue - Get current command queue
async fn get_queue(State(state): State<AppState>) -> Json<Vec<CommandEntry>> {
    let queue = state.command_queue.peek_queue().await;
    Json(queue)
}

/// WebSocket handler for telemetry streaming
async fn telemetry_websocket(ws: WebSocketUpgrade, State(state): State<AppState>) -> Response {
    ws.on_upgrade(|socket| handle_socket(socket, state))
}

/// Handle individual WebSocket connection
async fn handle_socket(socket: WebSocket, state: AppState) {
    let (mut sender, mut receiver) = socket.split();
    let mut telemetry_rx = state.telemetry_tx.subscribe();

    info!("WebSocket client connected");

    // Send initial rover status
    let rover = state.rover_state.read().await;
    let initial_telemetry = TelemetryMessage::Telemetry {
        timestamp: Utc::now(),
        data: TelemetryData {
            battery: rover.power.battery_percent,
            temperature: rover.thermal.external_temp,
            position: [rover.position.latitude, rover.position.longitude],
            heading: rover.position.heading,
        },
    };

    if let Ok(msg) = serde_json::to_string(&initial_telemetry) {
        let _ = sender.send(Message::Text(msg)).await;
    }

    // Spawn task to broadcast telemetry to this client
    let mut send_task = tokio::spawn(async move {
        while let Ok(msg) = telemetry_rx.recv().await {
            if let Ok(json) = serde_json::to_string(&msg) {
                if sender.send(Message::Text(json)).await.is_err() {
                    break;
                }
            }
        }
    });

    // Spawn task to receive messages from client (mostly pings)
    let mut recv_task = tokio::spawn(async move {
        while let Some(Ok(msg)) = receiver.next().await {
            if matches!(msg, Message::Close(_)) {
                break;
            }
        }
    });

    // Wait for either task to complete
    tokio::select! {
        _ = (&mut send_task) => recv_task.abort(),
        _ = (&mut recv_task) => send_task.abort(),
    };

    info!("WebSocket client disconnected");
}

/// Error type for API handlers
#[derive(Debug)]
pub struct AppError(anyhow::Error);

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        error!("API error: {:?}", self.0);
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({
                "error": self.0.to_string()
            })),
        )
            .into_response()
    }
}

impl<E> From<E> for AppError
where
    E: Into<anyhow::Error>,
{
    fn from(err: E) -> Self {
        Self(err.into())
    }
}
