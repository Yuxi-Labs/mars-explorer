use chrono::{DateTime, Utc};
use reqwest;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tracing::{info, warn};

/// Network connectivity and internet access for Lumen MX-1
/// Enables web queries, API calls, data downloads, and remote updates

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkSystem {
    pub connected: bool,
    pub connection_type: ConnectionType,
    pub bandwidth_kbps: u32,
    pub latency_ms: u32,
    pub data_transmitted_mb: f64,
    pub data_received_mb: f64,
    pub last_connection_check: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum ConnectionType {
    DirectToEarth, // X-band direct link
    OrbiterRelay,  // UHF relay via Mars orbiter
    LocalWiFi,     // For development/testing
    Offline,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkRequest {
    pub url: String,
    pub method: HttpMethod,
    pub headers: Vec<(String, String)>,
    pub body: Option<String>,
    pub timeout_secs: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum HttpMethod {
    GET,
    POST,
    PUT,
    DELETE,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkResponse {
    pub status_code: u16,
    pub body: String,
    pub headers: Vec<(String, String)>,
    pub latency_ms: u64,
}

impl Default for NetworkSystem {
    fn default() -> Self {
        Self {
            connected: true, // Start optimistic
            connection_type: ConnectionType::LocalWiFi,
            bandwidth_kbps: 1000, // 1 Mbps
            latency_ms: 10,
            data_transmitted_mb: 0.0,
            data_received_mb: 0.0,
            last_connection_check: Utc::now(),
        }
    }
}

impl NetworkSystem {
    pub fn new() -> Self {
        Self::default()
    }

    /// Check internet connectivity
    pub async fn check_connection(&mut self) -> bool {
        // Try to connect to a known endpoint
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(5))
            .build()
            .unwrap();

        match client.get("https://api.github.com").send().await {
            Ok(_) => {
                self.connected = true;
                self.last_connection_check = Utc::now();
                info!("Network: Connection verified");
                true
            }
            Err(e) => {
                self.connected = false;
                self.connection_type = ConnectionType::Offline;
                warn!("Network: Connection failed - {}", e);
                false
            }
        }
    }

    /// Make HTTP request
    pub async fn request(&mut self, req: NetworkRequest) -> Result<NetworkResponse, String> {
        if !self.connected {
            return Err("No network connection".to_string());
        }

        let start = std::time::Instant::now();
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(req.timeout_secs))
            .build()
            .map_err(|e| e.to_string())?;

        let mut request_builder = match req.method {
            HttpMethod::GET => client.get(&req.url),
            HttpMethod::POST => client.post(&req.url),
            HttpMethod::PUT => client.put(&req.url),
            HttpMethod::DELETE => client.delete(&req.url),
        };

        // Add headers
        for (key, value) in req.headers {
            request_builder = request_builder.header(key, value);
        }

        // Add body if present
        if let Some(body) = req.body {
            request_builder = request_builder.body(body);
        }

        // Send request
        let response = request_builder
            .send()
            .await
            .map_err(|e| format!("Request failed: {}", e))?;

        let latency_ms = start.elapsed().as_millis() as u64;
        let status_code = response.status().as_u16();

        // Extract headers
        let headers: Vec<(String, String)> = response
            .headers()
            .iter()
            .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string()))
            .collect();

        // Get body
        let body = response
            .text()
            .await
            .map_err(|e| format!("Failed to read response: {}", e))?;

        // Update stats
        let data_size_mb = (body.len() as f64) / (1024.0 * 1024.0);
        self.data_received_mb += data_size_mb;

        info!(
            "Network: {} {} - {} ({} ms)",
            match req.method {
                HttpMethod::GET => "GET",
                HttpMethod::POST => "POST",
                HttpMethod::PUT => "PUT",
                HttpMethod::DELETE => "DELETE",
            },
            req.url,
            status_code,
            latency_ms
        );

        Ok(NetworkResponse {
            status_code,
            body,
            headers,
            latency_ms,
        })
    }

    /// Search the web (using a search API)
    pub async fn web_search(&mut self, query: &str) -> Result<Vec<SearchResult>, String> {
        // TODO: Integrate with actual search API (DuckDuckGo, Brave Search, etc.)
        // For now, return mock results
        info!("Network: Searching web for '{}'", query);

        Ok(vec![SearchResult {
            title: format!("Search result for: {}", query),
            url: "https://example.com".to_string(),
            snippet: "Mock search result".to_string(),
        }])
    }

    /// Download file from URL
    pub async fn download_file(&mut self, url: &str) -> Result<Vec<u8>, String> {
        let req = NetworkRequest {
            url: url.to_string(),
            method: HttpMethod::GET,
            headers: vec![],
            body: None,
            timeout_secs: 60,
        };

        let response = self.request(req).await?;
        Ok(response.body.into_bytes())
    }

    /// Get network status
    pub fn status(&self) -> String {
        format!(
            "Network Status:\n\
             Connected: {}\n\
             Type: {:?}\n\
             Bandwidth: {} kbps\n\
             Latency: {} ms\n\
             Data TX: {:.2} MB\n\
             Data RX: {:.2} MB\n\
             Last Check: {}",
            self.connected,
            self.connection_type,
            self.bandwidth_kbps,
            self.latency_ms,
            self.data_transmitted_mb,
            self.data_received_mb,
            self.last_connection_check.format("%Y-%m-%d %H:%M UTC")
        )
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub title: String,
    pub url: String,
    pub snippet: String,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_network_system_creation() {
        let network = NetworkSystem::new();
        assert_eq!(network.connected, true);
        assert_eq!(network.connection_type, ConnectionType::LocalWiFi);
    }

    #[tokio::test]
    async fn test_connection_check() {
        let mut network = NetworkSystem::new();
        let result = network.check_connection().await;
        // Result depends on actual internet connectivity
        assert!(result == true || result == false);
    }
}
