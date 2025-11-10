/// API handlers module - Thin layer over services
///
/// This module contains HTTP request handlers that:
/// 1. Parse and validate requests
/// 2. Call service layer methods
/// 3. Format responses
///
/// Business logic should be in the services module, not here.
use crate::error::AppResult;
use crate::services::{CommandService, KnowledgeService, RoverService};
use axum::{
    extract::{Query, State},
    http::StatusCode,
    response::Json,
    routing::{get, post},
    Router,
};
use serde::{Deserialize, Serialize};
use tracing::info;

/// API handler state (contains services)
#[derive(Clone)]
pub struct ApiState {
    pub rover_service: RoverService,
    pub command_service: CommandService,
    pub knowledge_service: KnowledgeService,
}

/// Create the API router with all endpoints
pub fn create_api_router(state: ApiState) -> Router {
    Router::new()
        // Rover status and telemetry
        .route("/api/status", get(get_status))
        .route("/api/telemetry", get(get_telemetry))
        // Knowledge link, Network, Firmware status
        .route("/api/ai/status", get(get_ai_status))
        .route("/api/ai/query", post(post_ai_query))
        .route("/api/ai/suggest", post(post_ai_suggest))
        .route("/api/knowledge/recent", get(get_knowledge_recent))
        .route("/api/knowledge/search", get(get_knowledge_search))
        .route("/api/learning/samples", get(get_learning_samples))
        .route("/api/ai/recommendations", get(get_ai_recommendations))
        .route("/api/network/status", get(get_network_status))
        .route("/api/firmware/status", get(get_firmware_status))
        // Command operations
        .route("/api/command", post(submit_command))
        .route("/api/queue", get(get_queue))
        .route("/api/queue/size", get(get_queue_size))
        // Health check
        .route("/health", get(health_check))
        .with_state(state)
}

/// GET /api/status - Get current rover status
async fn get_status(State(state): State<ApiState>) -> AppResult<Json<serde_json::Value>> {
    let status = state.rover_service.get_status().await?;
    Ok(Json(serde_json::to_value(status).unwrap()))
}

/// GET /api/telemetry - Get current telemetry
async fn get_telemetry(State(state): State<ApiState>) -> AppResult<Json<serde_json::Value>> {
    let telemetry = state.rover_service.get_telemetry().await?;
    Ok(Json(serde_json::to_value(telemetry).unwrap()))
}

/// GET /api/ai/status - Get knowledge link status
async fn get_ai_status(State(state): State<ApiState>) -> AppResult<Json<StatusResponse>> {
    let status = state.rover_service.get_ai_status().await?;
    Ok(Json(StatusResponse {
        status,
        timestamp: chrono::Utc::now(),
    }))
}

/// POST /api/ai/query - Ask AI knowledge system a question
async fn post_ai_query(
    State(state): State<ApiState>,
    Json(req): Json<AIQueryRequest>,
) -> AppResult<Json<AIQueryResponse>> {
    let result = state.rover_service.ai_query(req.question).await?;
    Ok(Json(AIQueryResponse {
        answer: result.answer,
        confidence: result.confidence,
        sources: result.sources,
        timestamp: chrono::Utc::now(),
    }))
}

/// POST /api/ai/suggest - Get an action suggestion for a context
async fn post_ai_suggest(
    State(state): State<ApiState>,
    Json(req): Json<AISuggestRequest>,
) -> AppResult<Json<AISuggestResponse>> {
    let suggestion = state.rover_service.ai_suggest_action(req.context).await?;
    Ok(Json(AISuggestResponse {
        suggestion,
        timestamp: chrono::Utc::now(),
    }))
}

/// GET /api/network/status - Get network status
async fn get_network_status(State(state): State<ApiState>) -> AppResult<Json<StatusResponse>> {
    let status = state.rover_service.get_network_status().await?;
    Ok(Json(StatusResponse {
        status,
        timestamp: chrono::Utc::now(),
    }))
}

/// GET /api/firmware/status - Get firmware status
async fn get_firmware_status(State(state): State<ApiState>) -> AppResult<Json<StatusResponse>> {
    let status = state.rover_service.get_firmware_status().await?;
    Ok(Json(StatusResponse {
        status,
        timestamp: chrono::Utc::now(),
    }))
}

/// GET /api/knowledge/recent - List recent knowledge entries
async fn get_knowledge_recent(
    State(state): State<ApiState>,
    Query(params): Query<ListParams>,
) -> AppResult<Json<Vec<crate::database::KnowledgeEntry>>> {
    let limit = params.limit.unwrap_or(20).clamp(1, 100);
    let entries = state
        .knowledge_service
        .recent_entries(limit as usize)
        .await?;
    Ok(Json(entries))
}

/// GET /api/knowledge/search?q=... - Search knowledge entries
async fn get_knowledge_search(
    State(state): State<ApiState>,
    Query(params): Query<SearchParams>,
) -> AppResult<Json<Vec<crate::database::KnowledgeEntry>>> {
    let limit = params.limit.unwrap_or(20).clamp(1, 100);
    let entries = state
        .knowledge_service
        .search_entries(params.q.as_deref().unwrap_or(""), limit as usize)
        .await?;
    Ok(Json(entries))
}

/// GET /api/learning/samples - Recent learning samples captured by the rover
async fn get_learning_samples(
    State(state): State<ApiState>,
    Query(params): Query<ListParams>,
) -> AppResult<Json<Vec<crate::database::LearningSample>>> {
    let limit = params.limit.unwrap_or(20).clamp(1, 100);
    let samples = state
        .knowledge_service
        .recent_learning_samples(limit as usize)
        .await?;
    Ok(Json(samples))
}

/// GET /api/ai/recommendations - Recent AI recommendations (optional status filter)
async fn get_ai_recommendations(
    State(state): State<ApiState>,
    Query(params): Query<RecommendationParams>,
) -> AppResult<Json<Vec<crate::database::AiRecommendation>>> {
    let limit = params.limit.unwrap_or(20).clamp(1, 100);
    let recommendations = state
        .knowledge_service
        .recent_recommendations(params.status.clone(), limit as usize)
        .await?;
    Ok(Json(recommendations))
}

/// POST /api/command - Submit a command
async fn submit_command(
    State(state): State<ApiState>,
    Json(request): Json<CommandRequest>,
) -> AppResult<Json<serde_json::Value>> {
    info!("Received command: {:?}", request.command);

    let response = state
        .command_service
        .submit_command(request.command)
        .await?;
    Ok(Json(serde_json::to_value(response).unwrap()))
}

/// GET /api/queue - Get command queue
async fn get_queue(State(state): State<ApiState>) -> AppResult<Json<QueueResponse>> {
    let entries = state.command_service.get_queue().await?;
    Ok(Json(QueueResponse { entries }))
}

/// GET /api/queue/size - Get queue size
async fn get_queue_size(State(state): State<ApiState>) -> AppResult<Json<QueueSizeResponse>> {
    let size = state.command_service.get_queue_size().await?;
    Ok(Json(QueueSizeResponse { size }))
}

/// GET /health - Health check endpoint
async fn health_check() -> (StatusCode, Json<HealthResponse>) {
    (
        StatusCode::OK,
        Json(HealthResponse {
            status: "healthy".to_string(),
            timestamp: chrono::Utc::now(),
            version: env!("CARGO_PKG_VERSION").to_string(),
        }),
    )
}

// Request/Response types
use crate::commands::Command;
use chrono::{DateTime, Utc};

#[derive(Debug, Deserialize)]
pub struct CommandRequest {
    #[serde(flatten)]
    pub command: Command,
}

#[derive(Debug, Serialize)]
pub struct StatusResponse {
    pub status: String,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct QueueResponse {
    pub entries: Vec<crate::services::CommandQueueEntry>,
}

#[derive(Debug, Serialize)]
pub struct QueueSizeResponse {
    pub size: usize,
}

#[derive(Debug, Deserialize)]
pub struct AIQueryRequest {
    pub question: String,
}

#[derive(Debug, Serialize)]
pub struct AIQueryResponse {
    pub answer: String,
    pub confidence: f64,
    pub sources: Vec<String>,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct AISuggestRequest {
    pub context: String,
}

#[derive(Debug, Serialize)]
pub struct AISuggestResponse {
    pub suggestion: String,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Deserialize, Default)]
struct ListParams {
    limit: Option<usize>,
}

#[derive(Debug, Deserialize, Default)]
struct SearchParams {
    q: Option<String>,
    limit: Option<usize>,
}

#[derive(Debug, Deserialize, Default)]
struct RecommendationParams {
    status: Option<String>,
    limit: Option<usize>,
}

#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: String,
    pub timestamp: DateTime<Utc>,
    pub version: String,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::CommandQueue;
    use crate::rover::RoverState;
    use crate::services::{CommandService, KnowledgeService, RoverService};
    use std::sync::Arc;
    use tokio::sync::RwLock;

    fn create_test_state() -> ApiState {
        let rover_state = Arc::new(RwLock::new(RoverState::default()));
        let command_queue = CommandQueue::new();

        ApiState {
            rover_service: RoverService::new(rover_state.clone()),
            command_service: CommandService::new(command_queue, rover_state.clone()),
            knowledge_service: KnowledgeService::new(None),
        }
    }

    #[tokio::test]
    async fn test_get_status() {
        let state = create_test_state();
        let result = get_status(State(state)).await;
        assert!(result.is_ok());
    }

    #[tokio::test]
    async fn test_health_check() {
        let (status, response) = health_check().await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(response.status, "healthy");
    }
}
