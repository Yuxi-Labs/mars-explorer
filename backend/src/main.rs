mod api;
mod commands;
mod config;
mod database;
mod error;
mod firmware;
mod handlers;
mod knowledge_link;
mod network;
mod rover;
mod services;
mod simulation;

use crate::api::{AppState, TelemetryMessage};
use crate::commands::CommandQueue;
use crate::config::Config;
use crate::database::Database;
use crate::handlers::ApiState;
use crate::knowledge_link::KnowledgeLink;
use crate::rover::RoverState;
use crate::services::{CommandService, KnowledgeService, RoverService};
use crate::simulation::SimulationEngine;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};
use tower_http::cors::{Any, CorsLayer};
use tracing::info;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize tracing
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "backend=debug,tower_http=debug,axum=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    info!("🚀 Lumen MX-1 Mars Explorer - Starting...");

    // Load configuration
    let config = Config::from_env()?;
    info!("✅ Configuration loaded");
    fn redact_db_url(url: &str) -> String {
        if let Some(scheme_pos) = url.find("://") {
            let userinfo_start = scheme_pos + 3;
            if let Some(at_rel) = url[userinfo_start..].find('@') {
                let at = userinfo_start + at_rel;
                let mut s = url.to_string();
                s.replace_range(userinfo_start..at, "***:***");
                return s;
            }
        }
        url.to_string()
    }
    info!("   Database: {}", redact_db_url(&config.database_url));
    info!("   Server: {}:{}", config.host, config.port);

    // Initialize rover state with remote AI configuration
    let mut initial_state = RoverState::default();
    initial_state.knowledge_link =
        KnowledgeLink::with_service(config.ai_service_url.clone(), config.ai_model.clone());

    let rover_state = Arc::new(RwLock::new(initial_state));
    info!("✅ Lumen MX-1 initialized");

    // Initialize command queue
    let command_queue = CommandQueue::new();
    info!("✅ Command queue initialized");

    // Create broadcast channel for telemetry
    let (telemetry_tx, _) = broadcast::channel::<TelemetryMessage>(100);
    info!("✅ Telemetry broadcast channel created");

    // Initialize services (business logic layer)
    let rover_service = RoverService::new(rover_state.clone());
    let command_service = CommandService::new(command_queue.clone(), rover_state.clone());
    info!("✅ Services initialized");

    // Optional database initialization
    let db = match Database::new(&config.database_url).await {
        Ok(db) => {
            info!("✅ Database connected");
            if let Err(e) = db.migrate().await {
                info!("⚠️ Database migration failed: {}", e);
            } else {
                info!("✅ Migrations applied");
            }
            Some(std::sync::Arc::new(db))
        }
        Err(e) => {
            info!(
                "⚠️ Database unavailable - continuing without persistence: {}",
                e
            );
            None
        }
    };

    if let Some(db_handle) = &db {
        let mut state = rover_state.write().await;
        state.knowledge_link.enable_memory(db_handle.clone());
        info!("🧠 Knowledge memory enabled");
    }

    let knowledge_service = KnowledgeService::new(db.clone());

    // Create application states
    // Legacy API state for WebSocket (to be refactored)
    let legacy_app_state = AppState {
        rover_state: rover_state.clone(),
        command_queue: command_queue.clone(),
        telemetry_tx: telemetry_tx.clone(),
    };

    // New modular API state
    let api_state = ApiState {
        rover_service,
        command_service,
        knowledge_service,
    };

    // Start simulation engine in background
    let simulation_engine = SimulationEngine::new(rover_state, command_queue, telemetry_tx, db);
    tokio::spawn(async move {
        simulation_engine.run().await;
    });
    info!("✅ Simulation engine started");

    // Create API router with CORS
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // Combine routers: new modular API + legacy WebSocket
    let app = handlers::create_api_router(api_state)
        .merge(api::create_router(legacy_app_state))
        .layer(cors);

    // Start server
    let addr = format!("{}:{}", config.host, config.port);
    let listener = tokio::net::TcpListener::bind(&addr).await?;

    info!("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    info!("🚀 Mars Explorer Backend ONLINE");
    info!("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    info!("📡 Server listening: {}", addr);
    info!("🔧 REST API: http://{}/api/*", addr);
    info!("📡 WebSocket: ws://{}/ws/telemetry", addr);
    info!("💚 Health: http://{}/health", addr);
    info!("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    info!("🤖 Lumen MX-1 Status: READY");
    info!(
        "🧠 Knowledge Link: Remote endpoint {}",
        config.ai_service_url
    );
    info!("🌐 Network: HTTP Client Active");
    info!("🔧 Firmware: v1.0.0");
    info!("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    axum::serve(listener, app).await?;

    Ok(())
}
