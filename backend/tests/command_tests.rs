use backend::commands::{Command, CommandEntry, CommandQueue, CommandStatus};

#[tokio::test]
async fn test_command_queue_basic_operations() {
    let queue = CommandQueue::new();

    // Initially empty
    assert_eq!(queue.size().await, 0);

    // Enqueue a command
    let entry = queue.enqueue(Command::Status).await;
    assert_eq!(entry.status, CommandStatus::Queued);
    assert_eq!(queue.size().await, 1);

    // Dequeue the command
    let dequeued = queue.dequeue().await;
    assert!(dequeued.is_some());
    assert_eq!(queue.size().await, 0);
}

#[tokio::test]
async fn test_command_queue_fifo_order() {
    let queue = CommandQueue::new();

    // Enqueue multiple commands
    queue.enqueue(Command::Status).await;
    queue.enqueue(Command::Sleep).await;
    queue.enqueue(Command::Wake).await;

    assert_eq!(queue.size().await, 3);

    // Should dequeue in FIFO order
    let first = queue.dequeue().await.unwrap();
    assert!(matches!(first.command, Command::Status));

    let second = queue.dequeue().await.unwrap();
    assert!(matches!(second.command, Command::Sleep));

    let third = queue.dequeue().await.unwrap();
    assert!(matches!(third.command, Command::Wake));

    assert_eq!(queue.size().await, 0);
}

#[test]
fn test_command_estimated_durations() {
    // Movement commands
    let move_cmd = CommandEntry::new(Command::Move {
        latitude: 18.0,
        longitude: 77.0,
    });
    assert_eq!(move_cmd.estimated_duration(), 900); // 15 minutes

    let move_rel_cmd = CommandEntry::new(Command::MoveRelative {
        distance: 10.0,
        heading: 45.0,
    });
    assert_eq!(move_rel_cmd.estimated_duration(), 600); // 10 minutes

    let turn_cmd = CommandEntry::new(Command::Turn { degrees: 90.0 });
    assert_eq!(turn_cmd.estimated_duration(), 120); // 2 minutes

    // Science commands
    let photo_cmd = CommandEntry::new(Command::CapturePhoto { direction: None });
    assert_eq!(photo_cmd.estimated_duration(), 30); // 30 seconds

    let panorama_cmd = CommandEntry::new(Command::Panorama);
    assert_eq!(panorama_cmd.estimated_duration(), 300); // 5 minutes

    let analyze_cmd = CommandEntry::new(Command::AnalyzeSample);
    assert_eq!(analyze_cmd.estimated_duration(), 600); // 10 minutes

    let scan_cmd = CommandEntry::new(Command::ScanSubsurface);
    assert_eq!(scan_cmd.estimated_duration(), 180); // 3 minutes

    // Status commands
    let status_cmd = CommandEntry::new(Command::Status);
    assert_eq!(status_cmd.estimated_duration(), 1); // 1 second

    let env_cmd = CommandEntry::new(Command::ReadEnvironment);
    assert_eq!(env_cmd.estimated_duration(), 10); // 10 seconds

    // Power commands
    let sleep_cmd = CommandEntry::new(Command::Sleep);
    assert_eq!(sleep_cmd.estimated_duration(), 5);

    let wake_cmd = CommandEntry::new(Command::Wake);
    assert_eq!(wake_cmd.estimated_duration(), 30);
}

#[tokio::test]
async fn test_command_entry_metadata() {
    let cmd = Command::CapturePhoto {
        direction: Some("north".to_string()),
    };
    let entry = CommandEntry::new(cmd);

    // Check initial status
    assert_eq!(entry.status, CommandStatus::Queued);
    assert!(entry.started_at.is_none());
    assert!(entry.completed_at.is_none());
    assert!(entry.result.is_none());
    assert!(entry.error.is_none());

    // Check UUID is generated
    assert!(!entry.id.to_string().is_empty());
}

#[tokio::test]
async fn test_multiple_commands_different_types() {
    let queue = CommandQueue::new();

    // Enqueue various command types
    queue.enqueue(Command::Status).await;
    queue
        .enqueue(Command::Move {
            latitude: 18.5,
            longitude: 77.5,
        })
        .await;
    queue
        .enqueue(Command::CapturePhoto { direction: None })
        .await;
    queue.enqueue(Command::Sleep).await;

    assert_eq!(queue.size().await, 4);

    // Verify they can all be dequeued
    for _ in 0..4 {
        let cmd = queue.dequeue().await;
        assert!(cmd.is_some());
    }

    assert_eq!(queue.size().await, 0);
}
