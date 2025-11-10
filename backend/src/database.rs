use crate::commands::CommandEntry;
use crate::rover::RoverState;
use chrono::{DateTime, Utc};
use serde::Serialize;
use serde_json::Value;
use sqlx::{postgres::PgRow, Pool, Postgres, Row};
use tracing::info;
use uuid::Uuid;

/// Database connection pool and operations
pub struct Database {
    pool: Pool<Postgres>,
}

#[derive(Debug, Clone, Serialize)]
pub struct KnowledgeEntry {
    pub id: Uuid,
    pub created_at: DateTime<Utc>,
    pub query: String,
    pub answer: String,
    pub confidence: Option<f64>,
    pub sources: Vec<String>,
    pub tags: Vec<String>,
    pub context: Value,
    pub origin: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct LearningSample {
    pub id: Uuid,
    pub created_at: DateTime<Utc>,
    pub summary: String,
    pub detail: Value,
    pub source: String,
    pub processed: bool,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AiRecommendation {
    pub id: Uuid,
    pub created_at: DateTime<Utc>,
    pub context: String,
    pub recommendation: String,
    pub action: String,
    pub confidence: Option<f64>,
    pub status: String,
    pub metadata: Value,
}

impl Database {
    /// Create a new database connection
    pub async fn new(database_url: &str) -> Result<Self, sqlx::Error> {
        info!("Connecting to database...");
        let pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(5)
            .connect(database_url)
            .await?;

        info!("Database connection established");
        Ok(Self { pool })
    }

    /// Run database migrations
    pub async fn migrate(&self) -> Result<(), sqlx::Error> {
        info!("Running database migrations...");
        sqlx::migrate!("./migrations").run(&self.pool).await?;
        info!("Migrations completed");
        Ok(())
    }

    /// Record telemetry snapshot
    pub async fn record_telemetry(&self, state: &RoverState) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            INSERT INTO telemetry (
                battery_percent, mmrtg_output, power_consumption,
                latitude, longitude, elevation, heading,
                internal_temp, external_temp, signal_strength,
                rover_mode, sol
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            "#,
        )
        .bind(state.power.battery_percent)
        .bind(state.power.mmrtg_output)
        .bind(state.power.consumption)
        .bind(state.position.latitude)
        .bind(state.position.longitude)
        .bind(state.position.elevation)
        .bind(state.position.heading)
        .bind(state.thermal.internal_temp)
        .bind(state.thermal.external_temp)
        .bind(&state.communications.signal_strength)
        .bind(format!("{:?}", state.mode))
        .bind(state.sol as i32)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Save command to database
    pub async fn save_command(&self, command: &CommandEntry) -> Result<(), sqlx::Error> {
        let command_json = serde_json::to_value(&command.command)
            .map_err(|e| sqlx::Error::Protocol(format!("Failed to serialize command: {}", e)))?;

        sqlx::query(
            r#"
            INSERT INTO commands (
                id, command_type, parameters, status,
                queued_at, started_at, completed_at,
                result, error, estimated_duration
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT (id) DO UPDATE SET
                status = EXCLUDED.status,
                started_at = EXCLUDED.started_at,
                completed_at = EXCLUDED.completed_at,
                result = EXCLUDED.result,
                error = EXCLUDED.error
            "#,
        )
        .bind(command.id)
        .bind(format!("{:?}", command.command))
        .bind(command_json)
        .bind(format!("{:?}", command.status))
        .bind(command.queued_at)
        .bind(command.started_at)
        .bind(command.completed_at)
        .bind(&command.result)
        .bind(&command.error)
        .bind(command.estimated_duration() as i32)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Record an event
    pub async fn record_event(
        &self,
        event_type: &str,
        severity: &str,
        message: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            INSERT INTO events (event_type, severity, message)
            VALUES ($1, $2, $3)
            "#,
        )
        .bind(event_type)
        .bind(severity)
        .bind(message)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Update mission state
    pub async fn update_mission_state(&self, state: &RoverState) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            UPDATE mission_state SET
                current_sol = $1,
                mission_time = $2,
                rover_mode = $3,
                latitude = $4,
                longitude = $5,
                elevation = $6,
                heading = $7,
                battery_percent = $8,
                last_updated = NOW()
            WHERE id = 1
            "#,
        )
        .bind(state.sol as i32)
        .bind(state.mission_time)
        .bind(format!("{:?}", state.mode))
        .bind(state.position.latitude)
        .bind(state.position.longitude)
        .bind(state.position.elevation)
        .bind(state.position.heading)
        .bind(state.power.battery_percent)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Persist a knowledge entry generated by the rover's knowledge link
    pub async fn record_knowledge_entry(&self, entry: &KnowledgeEntry) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            INSERT INTO knowledge_entries (
                id, created_at, query, answer, confidence,
                sources, tags, context, origin
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (id) DO NOTHING
            "#,
        )
        .bind(entry.id)
        .bind(entry.created_at)
        .bind(&entry.query)
        .bind(&entry.answer)
        .bind(entry.confidence)
        .bind(&entry.sources)
        .bind(&entry.tags)
        .bind(&entry.context)
        .bind(&entry.origin)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Search for knowledge entries using fuzzy text search
    pub async fn search_knowledge_entries(
        &self,
        keywords: &str,
        limit: i64,
    ) -> Result<Vec<KnowledgeEntry>, sqlx::Error> {
        let rows = sqlx::query(
            r#"
            SELECT id, created_at, query, answer, confidence,
                   sources, tags, context, origin
            FROM knowledge_entries
            WHERE to_tsvector('english', query || ' ' || answer) @@ plainto_tsquery('english', $1)
            ORDER BY created_at DESC
            LIMIT $2
            "#,
        )
        .bind(keywords)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(Self::map_knowledge_entry).collect())
    }

    /// Record a learning sample for later refinement of mission policies
    pub async fn add_learning_sample(&self, sample: &LearningSample) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            INSERT INTO learning_samples (
                id, created_at, summary, detail, source, processed, notes
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (id) DO NOTHING
            "#,
        )
        .bind(sample.id)
        .bind(sample.created_at)
        .bind(&sample.summary)
        .bind(&sample.detail)
        .bind(&sample.source)
        .bind(sample.processed)
        .bind(&sample.notes)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn mark_learning_sample_processed(
        &self,
        sample_id: Uuid,
        notes: Option<&str>,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            UPDATE learning_samples
            SET processed = TRUE,
                notes = COALESCE($2, notes)
            WHERE id = $1
            "#,
        )
        .bind(sample_id)
        .bind(notes)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn enqueue_recommendation(
        &self,
        recommendation: &AiRecommendation,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            INSERT INTO ai_recommendations (
                id, created_at, context, recommendation, action,
                confidence, status, metadata
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (id) DO NOTHING
            "#,
        )
        .bind(recommendation.id)
        .bind(recommendation.created_at)
        .bind(&recommendation.context)
        .bind(&recommendation.recommendation)
        .bind(&recommendation.action)
        .bind(recommendation.confidence)
        .bind(&recommendation.status)
        .bind(&recommendation.metadata)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn update_recommendation_status(
        &self,
        recommendation_id: Uuid,
        status: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            UPDATE ai_recommendations
            SET status = $2
            WHERE id = $1
            "#,
        )
        .bind(recommendation_id)
        .bind(status)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn recent_knowledge_entries(
        &self,
        limit: i64,
    ) -> Result<Vec<KnowledgeEntry>, sqlx::Error> {
        let rows = sqlx::query(
            r#"
            SELECT id, created_at, query, answer, confidence,
                   sources, tags, context, origin
            FROM knowledge_entries
            ORDER BY created_at DESC
            LIMIT $1
            "#,
        )
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(Self::map_knowledge_entry).collect())
    }

    pub async fn recent_learning_samples(
        &self,
        limit: i64,
    ) -> Result<Vec<LearningSample>, sqlx::Error> {
        let rows = sqlx::query(
            r#"
            SELECT id, created_at, summary, detail, source, processed, notes
            FROM learning_samples
            ORDER BY created_at DESC
            LIMIT $1
            "#,
        )
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(rows
            .into_iter()
            .map(|row| LearningSample {
                id: row.get("id"),
                created_at: row.get("created_at"),
                summary: row.get("summary"),
                detail: row.get("detail"),
                source: row.get("source"),
                processed: row.get("processed"),
                notes: row.try_get("notes").ok(),
            })
            .collect())
    }

    pub async fn list_ai_recommendations(
        &self,
        status: Option<&str>,
        limit: i64,
    ) -> Result<Vec<AiRecommendation>, sqlx::Error> {
        let rows = if let Some(status) = status {
            sqlx::query(
                r#"
                SELECT id, created_at, context, recommendation, action,
                       confidence, status, metadata
                FROM ai_recommendations
                WHERE status = $1
                ORDER BY created_at DESC
                LIMIT $2
                "#,
            )
            .bind(status)
            .bind(limit)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query(
                r#"
                SELECT id, created_at, context, recommendation, action,
                       confidence, status, metadata
                FROM ai_recommendations
                ORDER BY created_at DESC
                LIMIT $1
                "#,
            )
            .bind(limit)
            .fetch_all(&self.pool)
            .await?
        };

        Ok(rows
            .into_iter()
            .map(|row| AiRecommendation {
                id: row.get("id"),
                created_at: row.get("created_at"),
                context: row.get("context"),
                recommendation: row.get("recommendation"),
                action: row.get("action"),
                confidence: row.try_get("confidence").ok(),
                status: row.get("status"),
                metadata: row.get("metadata"),
            })
            .collect())
    }

    fn map_knowledge_entry(row: PgRow) -> KnowledgeEntry {
        KnowledgeEntry {
            id: row.get("id"),
            created_at: row.get("created_at"),
            query: row.get("query"),
            answer: row.get("answer"),
            confidence: row.try_get("confidence").ok(),
            sources: row.try_get::<Vec<String>, _>("sources").unwrap_or_default(),
            tags: row.try_get::<Vec<String>, _>("tags").unwrap_or_default(),
            context: row.try_get::<Value, _>("context").unwrap_or(Value::Null),
            origin: row.get("origin"),
        }
    }
}
