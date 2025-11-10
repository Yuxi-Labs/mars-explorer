use crate::database::{Database, KnowledgeEntry};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fmt;
use std::sync::Arc;
use tracing::{info, warn};
use uuid::Uuid;

/// Lumen MX-1 remote knowledge link.
///
/// The rover is the autonomous agent. This module simply defines the
/// lightweight networking bridge Lumen uses when it needs to consult a managed
/// Ollama-compatible large language model hosted off-board (mission control or
/// cloud).
///
/// NOT a chat interface – Lumen calls this internally to look up information,
/// identify unknown objects, or get guidance on unexpected situations.
///
/// Example usage:
/// - Detects unknown spectral signature → `query("What mineral shows peaks at 850nm and 1050nm?")`
/// - Faces low battery in rough terrain → `query("Best strategy for power conservation on slopes?")`
/// - Encounters system error → `query("What causes error code 0x4A2F in spectrometer?")`
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeLink {
    pub enabled: bool,
    pub service_url: String,
    pub model_override: Option<String>,
    pub temperature: f64,
    pub max_tokens: u32,
    pub last_query: Option<DateTime<Utc>>,
    pub query_count: u32,
    #[serde(skip)]
    #[serde(default)]
    memory: Option<KnowledgeMemory>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QueryResult {
    pub answer: String,
    pub confidence: f64,
    pub sources: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    #[serde(default)]
    pub metadata: Option<Value>,
}

#[derive(Debug, Clone)]
pub struct KnowledgeRecommendation {
    pub action: String,
    pub parameters: Value,
    pub rationale: String,
    pub confidence: Option<f64>,
    pub raw: String,
}

impl Default for KnowledgeLink {
    fn default() -> Self {
        Self {
            enabled: true,
            service_url: "https://ollama.your-cloud-endpoint.example.com".to_string(),
            model_override: None,
            temperature: 0.3, // Factual bias
            max_tokens: 512,  // Short responses
            last_query: None,
            query_count: 0,
            memory: None,
        }
    }
}

impl KnowledgeLink {
    /// Build a link that talks to the given remote service.
    pub fn with_service(service_url: String, model_override: Option<String>) -> Self {
        let mut link = Self::default();
        link.service_url = service_url;
        link.model_override = model_override;
        link
    }

    /// Attach persistent memory support.
    pub fn enable_memory(&mut self, database: Arc<Database>) {
        self.memory = Some(KnowledgeMemory { database });
    }

    pub fn memory_enabled(&self) -> bool {
        self.memory.is_some()
    }

    /// Query the remote LLM for information (internal use only).
    pub async fn query(&mut self, question: &str) -> Result<QueryResult, String> {
        if !self.enabled {
            return Err("Knowledge link is disabled".to_string());
        }

        info!("Lumen [KNOWLEDGE]: Querying: {}", question);
        let answer = self.invoke_remote_llm(question).await?;

        self.last_query = Some(Utc::now());
        self.query_count += 1;

        let result = QueryResult {
            answer,
            confidence: 0.8, // TODO: Extract from Ollama response
            sources: vec![self.service_url.clone()],
            metadata: None,
        };

        if let Some(memory) = self.memory.clone() {
            let entry = KnowledgeEntry {
                id: Uuid::new_v4(),
                created_at: Utc::now(),
                query: question.to_string(),
                answer: result.answer.clone(),
                confidence: Some(result.confidence),
                sources: result.sources.clone(),
                tags: vec![],
                context: Value::Null,
                origin: "knowledge_link".to_string(),
            };

            // Persist best-effort; log warnings but don't block on errors.
            if let Err(err) = memory.record_entry(entry).await {
                warn!("Failed to persist knowledge entry: {}", err);
            }
        }

        Ok(result)
    }

    /// Make a call to the remote Ollama-compatible API.
    async fn invoke_remote_llm(&self, question: &str) -> Result<String, String> {
        info!(
            "Lumen [KNOWLEDGE]: Consulting remote AI endpoint {}",
            self.service_url
        );

        let url = format!("{}/api/generate", self.service_url.trim_end_matches('/'));

        let mut body = serde_json::Map::new();
        if let Some(model) = &self.model_override {
            body.insert(
                "model".to_string(),
                serde_json::Value::String(model.clone()),
            );
        }
        body.insert(
            "prompt".to_string(),
            serde_json::Value::String(question.to_string()),
        );
        body.insert("stream".to_string(), serde_json::Value::Bool(false));

        let mut options = serde_json::Map::new();
        options.insert(
            "temperature".to_string(),
            serde_json::Value::Number(
                serde_json::Number::from_f64(self.temperature)
                    .ok_or_else(|| "Failed to serialize temperature option".to_string())?,
            ),
        );
        options.insert(
            "num_predict".to_string(),
            serde_json::Value::Number(serde_json::Number::from(self.max_tokens)),
        );
        body.insert("options".to_string(), serde_json::Value::Object(options));

        let body = serde_json::Value::Object(body);

        let client = reqwest::Client::new();
        let resp = client
            .post(&url)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Failed to reach Ollama: {}", e))?;

        if !resp.status().is_success() {
            return Err(format!("Ollama error: HTTP {}", resp.status()));
        }

        let json: serde_json::Value = resp
            .json()
            .await
            .map_err(|e| format!("Invalid Ollama response: {}", e))?;

        if let Some(ans) = json.get("response").and_then(|v| v.as_str()) {
            return Ok(ans.to_string());
        }
        if let Some(ans) = json.get("text").and_then(|v| v.as_str()) {
            return Ok(ans.to_string());
        }

        Ok(json.to_string())
    }

    /// Get diagnostics for mission control.
    pub fn status(&self) -> String {
        let model_text = self
            .model_override
            .as_ref()
            .map(|m| m.as_str())
            .unwrap_or("remote default");

        format!(
            "Knowledge Link:\n\
             Enabled: {}\n\
             Model Override: {}\n\
             Endpoint: {}\n\
             Queries Made: {}\n\
             Last Query: {}",
            self.enabled,
            model_text,
            self.service_url,
            self.query_count,
            self.last_query
                .map(|t| t.format("%Y-%m-%d %H:%M UTC").to_string())
                .unwrap_or_else(|| "Never".to_string())
        )
    }

    /// Autonomous decision support helper.
    pub async fn suggest_action(&mut self, context: &str) -> Result<String, String> {
        let memory = self.memory.clone();

        let memory_snippets = if let Some(memory) = memory {
            match memory.recall(context, 3).await {
                Ok(entries) => entries,
                Err(err) => {
                    warn!("Knowledge recall failed: {}", err);
                    Vec::new()
                }
            }
        } else {
            Vec::new()
        };

        let mut question = format!(
            "Given this situation: {}\n\n\
             Suggest the scientifically optimal next action for a Mars rover. \
             Respond in two concise sentences.",
            context
        );

        if !memory_snippets.is_empty() {
            question.push_str("\n\nRelevant mission memory:\n");
            for entry in &memory_snippets {
                question.push_str(&format!("- {} (answer: {})\n", entry.query, entry.answer));
            }
        }

        let result = self.query(&question).await?;
        Ok(result.answer)
    }

    /// Request a structured rover command recommendation informed by mission memory.
    pub async fn recommend_command(
        &mut self,
        mission_snapshot: &str,
    ) -> Result<KnowledgeRecommendation, String> {
        let memory = self.memory.clone();

        let memory_snippets = if let Some(memory) = memory {
            match memory.recall(mission_snapshot, 5).await {
                Ok(entries) => entries,
                Err(err) => {
                    warn!("Knowledge recall failed: {}", err);
                    Vec::new()
                }
            }
        } else {
            Vec::new()
        };

        let mut prompt = format!(
            "Mission snapshot:\n{}\n\n\
             Using the snapshot and any relevant knowledge memory, propose ONE actionable rover command \
             that advances science objectives while maintaining safety.\n\n\
             Respond strictly as condensed JSON with the shape:\n\
             {{\"action\": <STRING>, \"parameters\": <OBJECT>, \"rationale\": <STRING>, \"confidence\": <0-1 NUMBER>}}\n\
             Allowed action values: MOVE_RELATIVE, CAPTURE_PHOTO, PANORAMA, ANALYZE_SAMPLE, SCAN_SUBSURFACE, STATUS, REST.\n\
             Requirements:\n\
             - For MOVE_RELATIVE include parameters.distance (meters) and parameters.heading (degrees).\n\
             - For CAPTURE_PHOTO include optional parameters.direction (N, NE, E, SE, S, SW, W, NW).\n\
             - For PANORAMA, ANALYZE_SAMPLE, SCAN_SUBSURFACE, STATUS, REST you may return an empty object.\n\
             - Keep rationale under 40 words.\n",
            mission_snapshot
        );

        if !memory_snippets.is_empty() {
            prompt.push_str("\nRelevant knowledge memory entries:\n");
            for entry in &memory_snippets {
                prompt.push_str(&format!("- {} => {}\n", entry.query, entry.answer));
            }
        }

        let result = self.query(&prompt).await?;
        let raw = result.answer.clone();

        let cleaned = extract_json_block(&raw);
        let payload: Value = serde_json::from_str(&cleaned)
            .map_err(|e| format!("Failed to parse recommendation JSON: {}", e))?;

        let action = payload
            .get("action")
            .and_then(|v| v.as_str())
            .unwrap_or("unknown")
            .to_string();

        let parameters = payload
            .get("parameters")
            .cloned()
            .unwrap_or_else(|| Value::Object(serde_json::Map::new()));

        let rationale = payload
            .get("rationale")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string();

        let confidence = payload.get("confidence").and_then(|v| v.as_f64());

        Ok(KnowledgeRecommendation {
            action,
            parameters,
            rationale,
            confidence,
            raw,
        })
    }
}

#[derive(Clone)]
struct KnowledgeMemory {
    database: Arc<Database>,
}

impl KnowledgeMemory {
    async fn record_entry(&self, entry: KnowledgeEntry) -> Result<(), String> {
        self.database
            .record_knowledge_entry(&entry)
            .await
            .map_err(|e| e.to_string())
    }

    async fn recall(&self, keywords: &str, limit: usize) -> Result<Vec<KnowledgeEntry>, String> {
        self.database
            .search_knowledge_entries(keywords, limit as i64)
            .await
            .map_err(|e| e.to_string())
    }
}

impl fmt::Debug for KnowledgeMemory {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("KnowledgeMemory")
            .field("database", &"Arc<Database>")
            .finish()
    }
}

fn extract_json_block(input: &str) -> String {
    let trimmed = input.trim();

    if let Some(start) = trimmed.find('{') {
        if let Some(end) = trimmed.rfind('}') {
            return trimmed[start..=end].to_string();
        }
    }

    // Remove possible ```json fences and retry
    let mut cleaned = trimmed
        .trim_start_matches("```json")
        .trim_start_matches("```")
        .trim_end_matches("```")
        .trim()
        .to_string();

    if let Some(start) = cleaned.find('{') {
        if let Some(end) = cleaned.rfind('}') {
            cleaned = cleaned[start..=end].to_string();
        }
    }

    cleaned
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_link() {
        let link = KnowledgeLink::default();
        assert!(link.enabled);
        assert!(link.model_override.is_none());
        assert_eq!(link.query_count, 0);
        assert_eq!(link.temperature, 0.3);
    }

    #[test]
    fn test_status_text() {
        let link = KnowledgeLink::default();
        let status = link.status();
        assert!(status.contains("Enabled: true"));
        assert!(status.contains("Queries Made: 0"));
        assert!(status.contains("remote default"));
    }

    #[tokio::test]
    async fn test_query_path() {
        let mut link = KnowledgeLink::default();
        let result = link.query("Test connectivity prompt").await;
        if let Ok(payload) = result {
            assert!(!payload.answer.is_empty());
            assert_eq!(link.query_count, 1);
            assert!(link.last_query.is_some());
        } else {
            println!(
                "Remote model not reachable, skipping assertions: {:?}",
                result.err()
            );
        }
    }

    #[tokio::test]
    async fn test_suggest_action_path() {
        let mut link = KnowledgeLink::default();
        let result = link.suggest_action("Battery at 15%, on a slope").await;
        if let Ok(suggestion) = result {
            assert!(!suggestion.is_empty());
        } else {
            println!(
                "Remote model not reachable for suggest_action, skipping: {:?}",
                result.err()
            );
        }
    }
}
