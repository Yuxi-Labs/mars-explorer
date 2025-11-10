use backend::api::{AppState, TelemetryMessage};
use backend::commands::CommandQueue;
use backend::rover::RoverState;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};

#[tokio::test]
async fn test_app_state_initialization() {
    let rover_state = Arc::new(RwLock::new(RoverState::default()));
    let command_queue = CommandQueue::new();
    let (telemetry_tx, _) = broadcast::channel::<TelemetryMessage>(100);

    let app_state = AppState {
        rover_state: rover_state.clone(),
        command_queue: command_queue.clone(),
        telemetry_tx: telemetry_tx.clone(),
    };

    // Verify rover state is accessible
    let rover = app_state.rover_state.read().await;
    assert_eq!(rover.rover, "Lumen MX-1");
    assert_eq!(rover.sol, 1);
}

#[tokio::test]
async fn test_command_submission_flow() {
    let rover_state = Arc::new(RwLock::new(RoverState::default()));
    let command_queue = CommandQueue::new();
    let (telemetry_tx, _) = broadcast::channel::<TelemetryMessage>(100);

    let _app_state = AppState {
        rover_state: rover_state.clone(),
        command_queue: command_queue.clone(),
        telemetry_tx: telemetry_tx.clone(),
    };

    // Submit a command
    let cmd = backend::commands::Command::Status;
    let entry = command_queue.enqueue(cmd).await;

    // Verify command is queued
    assert_eq!(command_queue.size().await, 1);
    assert_eq!(entry.status, backend::commands::CommandStatus::Queued);

    // Dequeue and verify
    let dequeued = command_queue.dequeue().await;
    assert!(dequeued.is_some());
    assert_eq!(command_queue.size().await, 0);
}

#[tokio::test]
async fn test_telemetry_broadcast() {
    let rover_state = Arc::new(RwLock::new(RoverState::default()));
    let command_queue = CommandQueue::new();
    let (telemetry_tx, mut telemetry_rx) = broadcast::channel::<TelemetryMessage>(100);

    let _app_state = AppState {
        rover_state,
        command_queue,
        telemetry_tx: telemetry_tx.clone(),
    };

    // Send a telemetry message
    let test_message = TelemetryMessage::Status {
        timestamp: chrono::Utc::now(),
        message: "Test message".to_string(),
        category: "test".to_string(),
    };

    telemetry_tx.send(test_message.clone()).unwrap();

    // Verify message is received
    let received = telemetry_rx.recv().await.unwrap();
    match received {
        TelemetryMessage::Status { message, .. } => {
            assert_eq!(message, "Test message");
        }
        _ => panic!("Wrong message type"),
    }
}
