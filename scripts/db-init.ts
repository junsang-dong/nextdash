/**
 * scripts/db-init.ts - Database initialization script
 *
 * Creates SQLite database and tables based on nxpai.yaml schema
 */

import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '..', 'data', 'nxpai.db');

async function initializeDatabase() {
  console.log('🚀 Initializing NXPAI database...');

  // Ensure data directory exists
  const dataDir = path.dirname(dbPath);
  await fs.mkdir(dataDir, { recursive: true });

  // Create database connection
  const db = new sqlite3.Database(dbPath);

  return new Promise<void>((resolve, reject) => {
    db.serialize(() => {
      try {
        // Enable foreign keys
        db.run('PRAGMA foreign_keys = ON');

        // Create tables based on nxpai.yaml schema

        // topics table
        db.run(`
          CREATE TABLE IF NOT EXISTS topics (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT,
            source_id TEXT NOT NULL,
            source_url TEXT UNIQUE,
            category TEXT,
            engagement_score REAL DEFAULT 0,
            status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'scored', 'generated', 'published')),
            collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            processed_at TIMESTAMP
          )
        `);

        // topic_scores table
        db.run(`
          CREATE TABLE IF NOT EXISTS topic_scores (
            id TEXT PRIMARY KEY,
            topic_id TEXT NOT NULL UNIQUE,
            relevance_score REAL,
            novelty_score REAL,
            trend_score REAL,
            final_score REAL,
            reasoning TEXT,
            scored_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (topic_id) REFERENCES topics(id)
          )
        `);

        // posts_draft table
        db.run(`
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
            status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'reviewed', 'approved')),
            review_score REAL,
            review_feedback TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            reviewed_at TIMESTAMP,
            FOREIGN KEY (topic_id) REFERENCES topics(id)
          )
        `);

        // posts table
        db.run(`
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
          )
        `);

        // post_metadata table
        db.run(`
          CREATE TABLE IF NOT EXISTS post_metadata (
            id TEXT PRIMARY KEY,
            post_id TEXT UNIQUE NOT NULL,
            seo_keywords JSON,
            category TEXT,
            tags JSON,
            reading_time_minutes INTEGER,
            content_type TEXT CHECK (content_type IN ('Comparison', 'HandsOn', 'Trend', 'Review')),
            FOREIGN KEY (post_id) REFERENCES posts(id)
          )
        `);

        // agent_executions table
        db.run(`
          CREATE TABLE IF NOT EXISTS agent_executions (
            id TEXT PRIMARY KEY,
            agent_name TEXT NOT NULL,
            triggered_by TEXT CHECK (triggered_by IN ('schedule', 'manual', 'webhook', 'queue')),
            input_data JSON,
            output_data JSON,
            status TEXT CHECK (status IN ('pending', 'running', 'success', 'failed')),
            error_message TEXT,
            started_at TIMESTAMP,
            completed_at TIMESTAMP,
            duration_ms INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);

        // cost_log table
        db.run(`
          CREATE TABLE IF NOT EXISTS cost_log (
            id TEXT PRIMARY KEY,
            agent_name TEXT,
            task TEXT,
            llm_provider TEXT CHECK (llm_provider IN ('claude', 'gpt', 'gemini', 'perplexity')),
            input_tokens INTEGER,
            output_tokens INTEGER,
            cost_usd REAL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);

        // distributions table
        db.run(`
          CREATE TABLE IF NOT EXISTS distributions (
            id TEXT PRIMARY KEY,
            post_id TEXT NOT NULL,
            channel TEXT CHECK (channel IN ('twitter', 'linkedin', 'slack', 'email')),
            content TEXT,
            posted_at TIMESTAMP,
            external_id TEXT,
            status TEXT CHECK (status IN ('scheduled', 'sent', 'failed')),
            engagement_count INTEGER DEFAULT 0,
            click_count INTEGER DEFAULT 0,
            error_message TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (post_id) REFERENCES posts(id)
          )
        `);

        // Create indexes
        db.run(`CREATE INDEX IF NOT EXISTS idx_topics_status ON topics(status)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_topics_collected_at ON topics(collected_at)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_topics_category ON topics(category)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_topic_scores_final_score ON topic_scores(final_score DESC)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_posts_draft_status ON posts_draft(status)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_posts_draft_created_at ON posts_draft(created_at)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts(published_at DESC)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_agent_executions_agent_name ON agent_executions(agent_name)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_agent_executions_status ON agent_executions(status)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_cost_log_created_at ON cost_log(created_at)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_distributions_post_id ON distributions(post_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_distributions_channel ON distributions(channel)`);

        console.log('✅ Database initialized successfully!');
        console.log(`📍 Database location: ${dbPath}`);

        db.close();
        resolve();

      } catch (error) {
        console.error('❌ Database initialization failed:', error);
        db.close();
        reject(error);
      }
    });
  });
}

// Run initialization
initializeDatabase().catch(console.error);