/// Centralized error handling for the Mars Explorer backend
///
/// This module provides a unified error type that can be converted
/// from various error sources and provides consistent HTTP responses.
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;
use std::fmt;

/// Application-wide error type
#[derive(Debug)]
pub enum AppError {
    /// Rover operation errors
    RoverError(String),

    /// Command queue errors
    CommandError(String),

    /// Database errors
    DatabaseError(String),

    /// Network/HTTP errors
    NetworkError(String),

    /// AI/Ollama errors
    AIError(String),

    /// Firmware errors
    FirmwareError(String),

    /// Configuration errors
    ConfigError(String),

    /// Generic internal errors
    InternalError(String),

    /// Not found errors
    NotFound(String),

    /// Bad request errors
    BadRequest(String),
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AppError::RoverError(msg) => write!(f, "Rover error: {}", msg),
            AppError::CommandError(msg) => write!(f, "Command error: {}", msg),
            AppError::DatabaseError(msg) => write!(f, "Database error: {}", msg),
            AppError::NetworkError(msg) => write!(f, "Network error: {}", msg),
            AppError::AIError(msg) => write!(f, "AI error: {}", msg),
            AppError::FirmwareError(msg) => write!(f, "Firmware error: {}", msg),
            AppError::ConfigError(msg) => write!(f, "Configuration error: {}", msg),
            AppError::InternalError(msg) => write!(f, "Internal error: {}", msg),
            AppError::NotFound(msg) => write!(f, "Not found: {}", msg),
            AppError::BadRequest(msg) => write!(f, "Bad request: {}", msg),
        }
    }
}

impl std::error::Error for AppError {}

/// Error response sent to clients
#[derive(Serialize)]
struct ErrorResponse {
    error: String,
    message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    details: Option<String>,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, error_type) = match &self {
            AppError::RoverError(_) => (StatusCode::INTERNAL_SERVER_ERROR, "RoverError"),
            AppError::CommandError(_) => (StatusCode::BAD_REQUEST, "CommandError"),
            AppError::DatabaseError(_) => (StatusCode::INTERNAL_SERVER_ERROR, "DatabaseError"),
            AppError::NetworkError(_) => (StatusCode::SERVICE_UNAVAILABLE, "NetworkError"),
            AppError::AIError(_) => (StatusCode::SERVICE_UNAVAILABLE, "AIError"),
            AppError::FirmwareError(_) => (StatusCode::INTERNAL_SERVER_ERROR, "FirmwareError"),
            AppError::ConfigError(_) => (StatusCode::INTERNAL_SERVER_ERROR, "ConfigError"),
            AppError::InternalError(_) => (StatusCode::INTERNAL_SERVER_ERROR, "InternalError"),
            AppError::NotFound(_) => (StatusCode::NOT_FOUND, "NotFound"),
            AppError::BadRequest(_) => (StatusCode::BAD_REQUEST, "BadRequest"),
        };

        let body = Json(ErrorResponse {
            error: error_type.to_string(),
            message: self.to_string(),
            details: None,
        });

        (status, body).into_response()
    }
}

/// Conversion from sqlx errors
impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        AppError::DatabaseError(err.to_string())
    }
}

/// Conversion from string errors
impl From<String> for AppError {
    fn from(err: String) -> Self {
        AppError::InternalError(err)
    }
}

/// Conversion from &str errors
impl From<&str> for AppError {
    fn from(err: &str) -> Self {
        AppError::InternalError(err.to_string())
    }
}

/// Result type alias for application operations
pub type AppResult<T> = Result<T, AppError>;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_error_display() {
        let err = AppError::RoverError("Battery low".to_string());
        assert_eq!(err.to_string(), "Rover error: Battery low");
    }

    #[test]
    fn test_error_conversion() {
        let err: AppError = "Something went wrong".into();
        assert!(matches!(err, AppError::InternalError(_)));
    }
}
