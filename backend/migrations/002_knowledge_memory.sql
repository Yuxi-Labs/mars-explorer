-- Knowledge memory and learning tables
-- Version: 1.1
-- Description: Persistent knowledge store, learning samples, and AI recommendations

CREATE TABLE IF NOT EXISTS knowledge_entries (
    id UUID PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    query TEXT NOT NULL,
    answer TEXT NOT NULL,
    confidence DOUBLE PRECISION,
    sources TEXT[] DEFAULT ARRAY[]::TEXT[],
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    context JSONB DEFAULT '{}'::JSONB,
    origin VARCHAR(50) NOT NULL DEFAULT 'knowledge_link'
);

CREATE INDEX IF NOT EXISTS idx_knowledge_entries_created_at
    ON knowledge_entries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_knowledge_entries_tsv
    ON knowledge_entries
    USING GIN (to_tsvector('english', coalesce(query, '') || ' ' || coalesce(answer, '')));

CREATE TABLE IF NOT EXISTS learning_samples (
    id UUID PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    summary TEXT NOT NULL,
    detail JSONB DEFAULT '{}'::JSONB,
    source VARCHAR(50) NOT NULL,
    processed BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_learning_samples_processed
    ON learning_samples (processed, created_at DESC);

CREATE TABLE IF NOT EXISTS ai_recommendations (
    id UUID PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    context TEXT NOT NULL,
    recommendation TEXT NOT NULL,
    action VARCHAR(50) DEFAULT 'unknown',
    confidence DOUBLE PRECISION,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    metadata JSONB DEFAULT '{}'::JSONB
);

CREATE INDEX IF NOT EXISTS idx_ai_recommendations_status
    ON ai_recommendations (status, created_at DESC);
