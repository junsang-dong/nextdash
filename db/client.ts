/**
 * db/client.ts - SQLite 데이터베이스 클라이언트
 * 
 * Kysely를 사용한 타입-안전 데이터베이스 쿼리
 */

import sqlite3 from 'sqlite3';
import { Kysely, SqliteDialect } from 'kysely';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '..', 'data', 'nxpai.db');

// Database schema types
interface Database_Schema {
  topics: {
    id: string;
    title: string;
    description: string;
    source_id: string;
    source_url: string;
    category: string;
    engagement_score: number;
    status: 'queued' | 'scored' | 'generated' | 'published';
    collected_at: string;
    processed_at: string;
  };
  
  topic_scores: {
    id: string;
    topic_id: string;
    relevance_score: number;
    novelty_score: number;
    trend_score: number;
    final_score: number;
    reasoning: string;
    scored_at: string;
  };
  
  posts_draft: {
    id: string;
    topic_id: string;
    title: string;
    slug: string;
    content: string; // JSON
    excerpt: string;
    metadata: string; // JSON
    thumbnails: string; // JSON
    ai_generated_by: string;
    status: 'draft' | 'reviewed' | 'approved' | 'published';
    review_score: number | null;
    review_feedback: string | null;
    created_at: string;
    reviewed_at: string | null;
  };
  
  posts: {
    id: string;
    title: string;
    slug: string;
    content: string; // JSON
    excerpt: string;
    status: string;
    published_at: string;
    author_id: string;
    view_count: number;
    created_at: string;
    updated_at: string;
  };
  
  post_metadata: {
    id: string;
    post_id: string;
    seo_keywords: string; // JSON array as string
    category: string;
    tags: string; // JSON array as string
    reading_time_minutes: number;
    content_type: 'Comparison' | 'HandsOn' | 'Trend' | 'Review';
  };
  
  agent_executions: {
    id: string;
    agent_name: string;
    triggered_by: 'schedule' | 'manual' | 'webhook' | 'queue';
    input_data: string | null; // JSON
    output_data: string | null; // JSON
    status: 'pending' | 'running' | 'success' | 'failed';
    error_message: string | null;
    started_at: string;
    completed_at: string;
    duration_ms: number;
    created_at: string;
  };
  
  cost_log: {
    id: string;
    agent_name: string;
    task: string;
    llm_provider: 'claude' | 'gpt' | 'gemini' | 'perplexity';
    input_tokens: number;
    output_tokens: number;
    cost_usd: number;
    created_at: string;
  };
  
  distributions: {
    id: string;
    post_id: string;
    channel: 'twitter' | 'linkedin' | 'slack' | 'email';
    content: string;
    posted_at: string;
    external_id: string | null;
    status: 'scheduled' | 'sent' | 'failed';
    engagement_count: number;
    click_count: number;
    error_message: string | null;
    created_at: string;
  };
}

// Initialize database connection
const sqliteDb = new sqlite3.Database(dbPath);
sqliteDb.run('PRAGMA journal_mode = WAL');

export const db = new Kysely<Database_Schema>({
  dialect: new SqliteDialect({
    database: sqliteDb,
  }),
});

// ============================================================================
// Database Initialization
// ============================================================================

export async function initializeDatabase() {
  console.log(`📦 Initializing database at ${dbPath}...`);

  // Ensure data directory exists
  const dataDir = path.dirname(dbPath);
  try {
    await fs.mkdir(dataDir, { recursive: true });
  } catch (error) {
    // Directory already exists
  }

  // Create tables
  const schema = `
    -- Topics
    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      source_id TEXT NOT NULL,
      source_url TEXT UNIQUE NOT NULL,
      category TEXT,
      engagement_score REAL DEFAULT 0,
      status TEXT DEFAULT 'queued',
      collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      processed_at TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_topics_status ON topics(status);
    CREATE INDEX IF NOT EXISTS idx_topics_collected_at ON topics(collected_at DESC);
    CREATE INDEX IF NOT EXISTS idx_topics_category ON topics(category);

    -- Topic Scores
    CREATE TABLE IF NOT EXISTS topic_scores (
      id TEXT PRIMARY KEY,
      topic_id TEXT UNIQUE NOT NULL,
      relevance_score REAL,
      novelty_score REAL,
      trend_score REAL,
      final_score REAL,
      reasoning TEXT,
      scored_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );

    CREATE INDEX IF NOT EXISTS idx_topic_scores_final_score ON topic_scores(final_score DESC);

    -- Posts Draft
    CREATE TABLE IF NOT EXISTS posts_draft (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL,
      title TEXT NOT NULL,
      slug TEXT,
      content JSON NOT NULL,
      excerpt TEXT,
      metadata JSON,
      thumbnails JSON,
      ai_generated_by TEXT DEFAULT 'claude',
      status TEXT DEFAULT 'draft',
      review_score REAL,
      review_feedback TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      reviewed_at TIMESTAMP,
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );

    CREATE INDEX IF NOT EXISTS idx_posts_draft_status ON posts_draft(status);
    CREATE INDEX IF NOT EXISTS idx_posts_draft_created_at ON posts_draft(created_at DESC);

    -- Posts (Published)
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      content JSON NOT NULL,
      excerpt TEXT,
      status TEXT DEFAULT 'published',
      published_at TIMESTAMP,
      author_id TEXT DEFAULT 'system-agent',
      view_count INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);

    -- Post Metadata
    CREATE TABLE IF NOT EXISTS post_metadata (
      id TEXT PRIMARY KEY,
      post_id TEXT UNIQUE NOT NULL,
      seo_keywords JSON,
      category TEXT,
      tags JSON,
      reading_time_minutes INTEGER,
      content_type TEXT,
      FOREIGN KEY (post_id) REFERENCES posts(id)
    );

    -- Agent Executions
    CREATE TABLE IF NOT EXISTS agent_executions (
      id TEXT PRIMARY KEY,
      agent_name TEXT NOT NULL,
      triggered_by TEXT,
      input_data JSON,
      output_data JSON,
      status TEXT,
      error_message TEXT,
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      duration_ms INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_agent_executions_agent_name ON agent_executions(agent_name);
    CREATE INDEX IF NOT EXISTS idx_agent_executions_status ON agent_executions(status);

    -- Cost Log
    CREATE TABLE IF NOT EXISTS cost_log (
      id TEXT PRIMARY KEY,
      agent_name TEXT,
      task TEXT,
      llm_provider TEXT,
      input_tokens INTEGER,
      output_tokens INTEGER,
      cost_usd REAL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_cost_log_created_at ON cost_log(created_at DESC);

    -- Distributions
    CREATE TABLE IF NOT EXISTS distributions (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      channel TEXT,
      content TEXT,
      posted_at TIMESTAMP,
      external_id TEXT,
      status TEXT,
      engagement_count INTEGER DEFAULT 0,
      click_count INTEGER DEFAULT 0,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id)
    );

    CREATE INDEX IF NOT EXISTS idx_distributions_post_id ON distributions(post_id);
    CREATE INDEX IF NOT EXISTS idx_distributions_channel ON distributions(channel);
  `;

  // Execute SQL statements
  const statements = schema
    .split(';')
    .filter(stmt => stmt.trim().length > 0);

  for (const stmt of statements) {
    try {
      sqliteDb.exec(stmt);
    } catch (error) {
      console.error(`Failed to execute: ${stmt}`);
      console.error(error);
    }
  }

  console.log('✅ Database initialized successfully');
}

export default db;
