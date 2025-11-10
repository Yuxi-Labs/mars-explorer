use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
use std::sync::Arc;
use tokio::sync::RwLock;
use uuid::Uuid;

/// Command types that can be sent to the rover
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "command", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Command {
    Move { latitude: f64, longitude: f64 },
    MoveRelative { distance: f64, heading: f64 },
    Turn { degrees: f64 },
    Stop,
    CapturePhoto { direction: Option<String> },
    Panorama,
    AnalyzeSample,
    ScanSubsurface,
    ReadEnvironment,
    Sleep,
    Wake,
    Status,
    Reboot,
    SafeMode,
    Recover,
    Shutdown,
    // System management commands
    CheckFirmware,
    UpdateFirmware { component: String },
    CheckNetwork,
}

/// Command execution status
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum CommandStatus {
    Queued,
    Executing,
    Completed,
    Failed,
    Cancelled,
}

/// A command with metadata
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandEntry {
    pub id: Uuid,
    pub command: Command,
    pub status: CommandStatus,
    pub queued_at: DateTime<Utc>,
    pub started_at: Option<DateTime<Utc>>,
    pub completed_at: Option<DateTime<Utc>>,
    pub result: Option<String>,
    pub error: Option<String>,
}

impl CommandEntry {
    pub fn new(command: Command) -> Self {
        Self {
            id: Uuid::new_v4(),
            command,
            status: CommandStatus::Queued,
            queued_at: Utc::now(),
            started_at: None,
            completed_at: None,
            result: None,
            error: None,
        }
    }

    /// Get estimated duration in seconds for this command
    pub fn estimated_duration(&self) -> u64 {
        match &self.command {
            Command::Move { .. } => 900,         // 15 minutes
            Command::MoveRelative { .. } => 600, // 10 minutes
            Command::Turn { .. } => 120,         // 2 minutes
            Command::Stop => 1,
            Command::CapturePhoto { .. } => 30, // 30 seconds
            Command::Panorama => 300,           // 5 minutes
            Command::AnalyzeSample => 600,      // 10 minutes
            Command::ScanSubsurface => 180,     // 3 minutes
            Command::ReadEnvironment => 10,     // 10 seconds
            Command::Sleep => 5,
            Command::Wake => 30,
            Command::Status => 1,
            Command::Reboot => 60,
            Command::SafeMode => 5,
            Command::Recover => 30,
            Command::Shutdown => 10,
            Command::CheckFirmware => 5,
            Command::UpdateFirmware { .. } => 300, // 5 minutes for firmware update
            Command::CheckNetwork => 3,
        }
    }
}

/// Command queue manager
#[derive(Debug, Clone)]
pub struct CommandQueue {
    queue: Arc<RwLock<VecDeque<CommandEntry>>>,
    history: Arc<RwLock<Vec<CommandEntry>>>,
}

impl Default for CommandQueue {
    fn default() -> Self {
        Self::new()
    }
}

impl CommandQueue {
    pub fn new() -> Self {
        Self {
            queue: Arc::new(RwLock::new(VecDeque::new())),
            history: Arc::new(RwLock::new(Vec::new())),
        }
    }

    /// Add a command to the queue
    pub async fn enqueue(&self, command: Command) -> CommandEntry {
        let entry = CommandEntry::new(command);
        let mut queue = self.queue.write().await;
        queue.push_back(entry.clone());
        entry
    }

    /// Get the next command to execute
    pub async fn dequeue(&self) -> Option<CommandEntry> {
        let mut queue = self.queue.write().await;
        queue.pop_front()
    }

    /// Get the current queue without removing items
    pub async fn peek_queue(&self) -> Vec<CommandEntry> {
        let queue = self.queue.read().await;
        queue.iter().cloned().collect()
    }

    /// Get command history
    pub async fn get_history(&self, limit: usize) -> Vec<CommandEntry> {
        let history = self.history.read().await;
        history.iter().rev().take(limit).cloned().collect()
    }

    /// Mark a command as executing
    pub async fn mark_executing(&self, id: Uuid) {
        let mut history = self.history.write().await;
        if let Some(entry) = history.iter_mut().find(|e| e.id == id) {
            entry.status = CommandStatus::Executing;
            entry.started_at = Some(Utc::now());
        }
    }

    /// Mark a command as completed
    pub async fn mark_completed(&self, id: Uuid, result: String) {
        let mut history = self.history.write().await;
        if let Some(entry) = history.iter_mut().find(|e| e.id == id) {
            entry.status = CommandStatus::Completed;
            entry.completed_at = Some(Utc::now());
            entry.result = Some(result);
        }
    }

    /// Mark a command as failed
    pub async fn mark_failed(&self, id: Uuid, error: String) {
        let mut history = self.history.write().await;
        if let Some(entry) = history.iter_mut().find(|e| e.id == id) {
            entry.status = CommandStatus::Failed;
            entry.completed_at = Some(Utc::now());
            entry.error = Some(error);
        }
    }

    /// Add to history
    pub async fn add_to_history(&self, entry: CommandEntry) {
        let mut history = self.history.write().await;
        history.push(entry);
    }

    /// Get queue size
    pub async fn size(&self) -> usize {
        let queue = self.queue.read().await;
        queue.len()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_command_queue_enqueue() {
        let queue = CommandQueue::new();
        let cmd = Command::Status;

        let entry = queue.enqueue(cmd).await;

        assert_eq!(entry.status, CommandStatus::Queued);
        assert_eq!(queue.size().await, 1);
    }

    #[tokio::test]
    async fn test_command_queue_dequeue() {
        let queue = CommandQueue::new();
        queue.enqueue(Command::Status).await;

        let entry = queue.dequeue().await;

        assert!(entry.is_some());
        assert_eq!(queue.size().await, 0);
    }

    #[tokio::test]
    async fn test_command_estimated_duration() {
        let entry = CommandEntry::new(Command::Move {
            latitude: 18.0,
            longitude: 77.0,
        });
        assert_eq!(entry.estimated_duration(), 900); // 15 minutes

        let entry = CommandEntry::new(Command::Status);
        assert_eq!(entry.estimated_duration(), 1); // 1 second

        let entry = CommandEntry::new(Command::CapturePhoto { direction: None });
        assert_eq!(entry.estimated_duration(), 30); // 30 seconds
    }

    #[tokio::test]
    async fn test_command_queue_order() {
        let queue = CommandQueue::new();

        queue.enqueue(Command::Status).await;
        queue.enqueue(Command::Sleep).await;
        queue.enqueue(Command::Wake).await;

        assert_eq!(queue.size().await, 3);

        // Should dequeue in FIFO order
        let first = queue.dequeue().await.unwrap();
        assert!(matches!(first.command, Command::Status));

        let second = queue.dequeue().await.unwrap();
        assert!(matches!(second.command, Command::Sleep));
    }
}
