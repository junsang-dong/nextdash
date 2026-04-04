/**
 * api/index.ts - Express server with REST API endpoints
 */

import express, { Express, Request, Response } from 'express';
import { config } from 'dotenv';
import { db, initializeDatabase } from '../db/client.ts';
import { logger } from '../lib/logger.ts';
import { executeTopicCollector } from '../agents/topic-collector.ts';
import {
  executeTopicScorer,
  executeContentWriter,
  executeReviewer,
  executePublisher,
  executeDistributor
} from '../agents/agents.ts';

// Load environment variables
config({ path: '.env.local' });

const app: Express = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// CORS middleware for development
app.use((req: Request, res: Response, next: Function) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Middleware for API authentication
const authMiddleware = (req: Request, res: Response, next: Function) => {
  const apiKey = req.headers.authorization?.split('Bearer ')[1];
  const expectedKey = process.env.API_SECRET_KEY;

  if (!apiKey || apiKey !== expectedKey) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  next();
};

// ============================================================================
// Root & Health Check
// ============================================================================

app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'NXPAI API',
    version: '1.0-MVP',
    description: 'AI-powered automated blog platform on EmDash CMS',
    status: 'ok',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: [
        'GET /health',
        'GET /'
      ],
      authenticated: [
        'GET /api/topics',
        'POST /api/topics',
        'GET /api/topics/{id}',
        'DELETE /api/topics/{id}',
        'GET /api/drafts',
        'GET /api/drafts/{id}',
        'PATCH /api/drafts/{id}/review',
        'GET /api/posts',
        'POST /api/posts/{id}/publish',
        'GET /api/agents/status',
        'GET /api/agents/{agentId}/status',
        'GET /api/agents/executions',
        'POST /api/agents/{agentId}/execute',
        'GET /api/costs/summary'
      ]
    },
    authentication: 'Bearer token required (NXPAI API key)',
    documentation: 'See README.md for detailed API documentation'
  });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============================================================================
// Topics API
// ============================================================================

app.get('/api/topics', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { status, limit = 20, offset = 0 } = req.query;

    logger.info('GET /api/topics called', { status, limit, offset });

    // Direct SQL query for now
    const sqlite3 = (await import('sqlite3')).default;
    const db_conn = new sqlite3.Database('./data/nxpai.db');

    let sql = 'SELECT * FROM topics';
    const params: any[] = [];

    if (status && status !== '') {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    sql += ' ORDER BY collected_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    db_conn.all(sql, params, (err, rows) => {
      db_conn.close();
      if (err) {
        logger.error('SQL query failed', err);
        res.status(500).json({ error: 'Database query failed' });
      } else {
        logger.info(`Found ${rows.length} topics`);
        res.json({ count: rows.length, topics: rows });
      }
    });
  } catch (error) {
    logger.error('GET /api/topics failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/topics/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const topic = await db
      .selectFrom('topics')
      .where('id', '=', req.params.id)
      .selectAll()
      .executeTakeFirst();

    if (!topic) {
      return res.status(404).json({ error: 'Topic not found' });
    }

    res.json(topic);
  } catch (error) {
    logger.error(`GET /api/topics/${req.params.id} failed`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/topics', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { title, description, sourceUrl, category } = req.body;
    
    if (!title || !sourceUrl) {
      return res.status(400).json({ error: 'Missing required fields: title, sourceUrl' });
    }

    const { nanoid } = await import('nanoid');
    const id = nanoid();

    await db
      .insertInto('topics')
      .values({
        id,
        title,
        description: description || '',
        source_id: 'manual',
        source_url: sourceUrl,
        category: category || '',
        engagement_score: 0,
        status: 'queued',
        collected_at: new Date(),
        processed_at: new Date()
      })
      .execute();

    res.status(201).json({ id, message: 'Topic created' });
  } catch (error) {
    logger.error('POST /api/topics failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================================
// Drafts API
// ============================================================================

app.get('/api/drafts', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { status = 'draft', limit = 20 } = req.query;

    const drafts = await db
      .selectFrom('posts_draft')
      .where('status', '=', status as string)
      .orderBy('created_at', 'desc')
      .limit(Number(limit))
      .execute();

    res.json({ count: drafts.length, drafts });
  } catch (error) {
    logger.error('GET /api/drafts failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/drafts/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const draft = await db
      .selectFrom('posts_draft')
      .where('id', '=', req.params.id)
      .selectAll()
      .executeTakeFirst();

    if (!draft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    res.json(draft);
  } catch (error) {
    logger.error(`GET /api/drafts/${req.params.id} failed`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.patch('/api/drafts/:id/review', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { action, feedback } = req.body;

    if (!['approve', 'revise', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action' });
    }

    const newStatus = action === 'approve' ? 'approved' : 'reviewed';

    await db
      .updateTable('posts_draft')
      .set({
        status: newStatus,
        review_feedback: feedback || null,
        reviewed_at: new Date()
      })
      .where('id', '=', req.params.id)
      .execute();

    if (action === 'approve') {
      // Trigger publisher
      logger.info(`Draft ${req.params.id} approved, queueing publisher...`);
      // In production: queue publish job
    }

    res.json({ message: `Draft ${action}ed` });
  } catch (error) {
    logger.error(`PATCH /api/drafts/${req.params.id}/review failed`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================================
// Agents API
// ============================================================================

app.get('/api/agents/status', authMiddleware, async (req: Request, res: Response) => {
  try {
    const executions = await db
      .selectFrom('agent_executions')
      .select(['agent_name', 'status', 'completed_at'])
      .orderBy('completed_at', 'desc')
      .limit(1)
      .execute();

    const agentStatus = [
      'topic-collector',
      'topic-scorer',
      'content-writer',
      'reviewer',
      'publisher',
      'distributor'
    ].map(agentName => {
      const lastExecution = executions.find(e => e.agent_name === agentName);
      return {
        agentName,
        status: lastExecution?.status || 'unknown',
        lastExecuted: lastExecution?.completed_at || null
      };
    });

    res.json(agentStatus);
  } catch (error) {
    logger.error('GET /api/agents/status failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/agents/:agentId/execute', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { agentId } = req.params;

    logger.info(`Manual execution triggered for agent: ${agentId}`);

    // Map agent ID to function
    const agents: Record<string, () => Promise<any>> = {
      'topic-collector': executeTopicCollector,
      'topic-scorer': executeTopicScorer,
      'content-writer': executeContentWriter,
      'reviewer': executeReviewer,
      'publisher': executePublisher,
      'distributor': executeDistributor
    };

    const agentFn = agents[agentId];
    if (!agentFn) {
      return res.status(404).json({ error: 'Unknown agent' });
    }

    // Execute async (don't wait for completion)
    agentFn().catch(error => {
      logger.error(`Agent execution failed: ${agentId}`, error);
    });

    res.json({ message: `Agent ${agentId} execution started`, agentId });
  } catch (error) {
    logger.error(`POST /api/agents/${req.params.agentId}/execute failed`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/agents/executions', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const executions = await db
      .selectFrom('agent_executions')
      .orderBy('created_at', 'desc')
      .limit(Number(limit))
      .offset(Number(offset))
      .execute();

    res.json({ count: executions.length, executions });
  } catch (error) {
    logger.error('GET /api/agents/executions failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================================
// Cost Tracking
// ============================================================================

app.get('/api/costs/summary', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { period = 'month' } = req.query;

    // Calculate date range
    const now = new Date();
    let startDate = new Date();

    if (period === 'day') {
      startDate.setDate(startDate.getDate() - 1);
    } else if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else {
      startDate.setMonth(startDate.getMonth() - 1);
    }

    const costData = await db
      .selectFrom('cost_log')
      .select(['llm_provider', db.fn.sum('cost_usd').as('totalCost')])
      .where('created_at', '>=', startDate)
      .groupBy('llm_provider')
      .execute();

    const totalCost = costData.reduce((sum, row) => sum + (Number(row.totalCost) || 0), 0);

    res.json({
      period,
      startDate,
      endDate: now,
      totalCost: parseFloat(totalCost.toFixed(2)),
      byProvider: costData
    });
  } catch (error) {
    logger.error('GET /api/costs/summary failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================================
// Posts API
// ============================================================================

app.get('/api/posts', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { limit = 20, offset = 0 } = req.query;

    const sqlite3 = (await import('sqlite3')).default;
    const db_conn = new sqlite3.Database('./data/nxpai.db');

    db_conn.all(
      'SELECT * FROM posts ORDER BY published_at DESC LIMIT ? OFFSET ?',
      [Number(limit), Number(offset)],
      (err, rows) => {
        db_conn.close();
        if (err) {
          res.status(500).json({ error: 'Database query failed' });
        } else {
          res.json({ count: rows.length, posts: rows });
        }
      }
    );
  } catch (error) {
    logger.error('GET /api/posts failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/posts/drafts/all - 모든 상태의 초안 목록 (발행 전)
app.get('/api/posts/drafts/all', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query;

    const sqlite3 = (await import('sqlite3')).default;
    const db_conn = new sqlite3.Database('./data/nxpai.db');

    db_conn.all(
      `SELECT * FROM posts_draft ORDER BY created_at DESC LIMIT ?`,
      [Number(limit)],
      (err, rows) => {
        db_conn.close();
        if (err) {
          res.status(500).json({ error: 'Database query failed' });
        } else {
          res.json({ count: rows.length, drafts: rows });
        }
      }
    );
  } catch (error) {
    logger.error('GET /api/posts/drafts/all failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/posts/generate - Claude로 블로그 포스트 AI 생성
app.post('/api/posts/generate', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { title, description, category = 'AI' } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }

    logger.info('POST /api/posts/generate called', { title, category });

    const { nanoid } = await import('nanoid');
    const { Anthropic } = await import('@anthropic-ai/sdk');

    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    // 1. 임시 토픽 생성
    const topicId = nanoid();
    const sqlite3 = (await import('sqlite3')).default;
    const db_conn = new sqlite3.Database('./data/nxpai.db');

    await new Promise<void>((resolve, reject) => {
      db_conn.run(
        `INSERT INTO topics (id, title, description, source_id, source_url, category, engagement_score, status, collected_at, processed_at)
         VALUES (?, ?, ?, 'manual', ?, ?, 0, 'generated', datetime('now'), datetime('now'))`,
        [topicId, title, description || '', `manual:${topicId}`, category],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });

    // 2. Claude로 콘텐츠 생성
    const prompt = `당신은 IT 전문가들을 위한 한국어 테크 블로그 작가입니다.
다음 주제로 블로그 포스트를 작성해주세요.

제목: ${title}
카테고리: ${category}
${description ? `배경 설명: ${description}` : ''}

다음 형식으로 JSON을 반환해주세요 (다른 텍스트 없이 순수 JSON만):
{
  "title": "최적화된 블로그 제목",
  "excerpt": "2-3문장 요약 (SEO용)",
  "content": "# 제목\\n\\n본문 마크다운 (800-1200단어, 한국어)",
  "tags": ["태그1", "태그2", "태그3"],
  "reading_time_minutes": 4
}

작성 가이드:
- 대상 독자: 40-60대 IT 전문가
- 톤: 전문적이지만 접근하기 쉬운
- 구조: 훅(50단어) + 본문 3섹션 + CTA(50단어)
- 섹션당 소제목 포함
- 실제 사례나 데이터 포함`;

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 3000,
      temperature: 0.7,
      messages: [{ role: 'user', content: prompt }]
    });

    const rawText = response.content[0].type === 'text' ? response.content[0].text : '';

    // JSON 파싱
    let parsed: any;
    try {
      // JSON 블록이 있으면 추출
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch {
      parsed = {
        title,
        excerpt: description || title,
        content: rawText,
        tags: [category],
        reading_time_minutes: 4
      };
    }

    // 3. slug 생성
    const slug = `post-${topicId.slice(0, 8)}`;

    // 4. posts_draft에 저장
    const draftId = nanoid();
    const contentJson = JSON.stringify({ type: 'markdown', body: parsed.content });
    const metadataJson = JSON.stringify({ tags: parsed.tags || [], category, reading_time_minutes: parsed.reading_time_minutes || 4 });

    await new Promise<void>((resolve, reject) => {
      db_conn.run(
        `INSERT INTO posts_draft (id, topic_id, title, slug, content, excerpt, metadata, ai_generated_by, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'claude', 'draft', datetime('now'))`,
        [draftId, topicId, parsed.title || title, slug, contentJson, parsed.excerpt || '', metadataJson],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });

    // 5. 비용 기록
    const inputTokens = response.usage?.input_tokens || 0;
    const outputTokens = response.usage?.output_tokens || 0;
    const costUsd = (inputTokens * 0.000003) + (outputTokens * 0.000015);

    await new Promise<void>((resolve) => {
      db_conn.run(
        `INSERT INTO cost_log (id, agent_name, task, llm_provider, input_tokens, output_tokens, cost_usd, created_at)
         VALUES (?, 'content-writer', 'generate-post', 'claude', ?, ?, ?, datetime('now'))`,
        [nanoid(), inputTokens, outputTokens, costUsd],
        () => resolve()
      );
    });

    db_conn.close();

    logger.info(`Post draft generated: ${draftId}`, { title: parsed.title, costUsd });

    res.status(201).json({
      draftId,
      title: parsed.title || title,
      excerpt: parsed.excerpt || '',
      slug,
      tags: parsed.tags || [],
      content: parsed.content,
      costUsd: parseFloat(costUsd.toFixed(4)),
      inputTokens,
      outputTokens
    });

  } catch (error) {
    logger.error('POST /api/posts/generate failed', error);
    res.status(500).json({ error: 'Internal server error', detail: String(error) });
  }
});

// POST /api/posts/:id/publish - 승인된 초안을 발행
app.post('/api/posts/:id/publish', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nanoid } = await import('nanoid');

    const sqlite3 = (await import('sqlite3')).default;
    const db_conn = new sqlite3.Database('./data/nxpai.db');

    // 초안 조회
    const draft = await new Promise<any>((resolve, reject) => {
      db_conn.get('SELECT * FROM posts_draft WHERE id = ?', [id], (err, row) => {
        if (err) reject(err); else resolve(row);
      });
    });

    if (!draft) {
      db_conn.close();
      return res.status(404).json({ error: 'Draft not found' });
    }

    if (!['approved', 'draft', 'reviewed'].includes(draft.status)) {
      db_conn.close();
      return res.status(400).json({ error: `Cannot publish draft with status: ${draft.status}` });
    }

    // posts 테이블에 삽입
    const postId = nanoid();
    const now = new Date().toISOString();

    await new Promise<void>((resolve, reject) => {
      db_conn.run(
        `INSERT INTO posts (id, title, slug, content, excerpt, status, published_at, author_id, view_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'published', ?, 'system-agent', 0, ?, ?)`,
        [postId, draft.title, draft.slug || `post-${postId.slice(0, 8)}`, draft.content, draft.excerpt || '', now, now, now],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });

    // posts_draft 상태 업데이트
    await new Promise<void>((resolve, reject) => {
      db_conn.run(
        `UPDATE posts_draft SET status = 'published' WHERE id = ?`,
        [id],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });

    db_conn.close();

    logger.info(`Post published: ${postId}`, { draftId: id, title: draft.title });
    res.json({ postId, message: 'Post published successfully' });

  } catch (error) {
    logger.error(`POST /api/posts/${req.params.id}/publish failed`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/topics/:id
app.delete('/api/topics/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const sqlite3 = (await import('sqlite3')).default;
    const db_conn = new sqlite3.Database('./data/nxpai.db');

    await new Promise<void>((resolve, reject) => {
      db_conn.run('DELETE FROM topics WHERE id = ?', [req.params.id], (err) => {
        if (err) reject(err); else resolve();
      });
    });

    db_conn.close();
    res.json({ message: 'Topic deleted' });
  } catch (error) {
    logger.error(`DELETE /api/topics/${req.params.id} failed`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================================
// Debug endpoint
// ============================================================================

app.get('/debug/topics', authMiddleware, async (req: Request, res: Response) => {
  try {
    // Direct SQL query for debugging
    const sqlite3 = (await import('sqlite3')).default;
    const db_debug = new sqlite3.Database('./data/nxpai.db');
    
    db_debug.all('SELECT * FROM topics ORDER BY collected_at DESC LIMIT 10', (err, rows) => {
      db_debug.close();
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ count: rows.length, topics: rows });
      }
    });
  } catch (error) {
    logger.error('GET /debug/topics failed', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// ============================================================================
// Server startup
// ============================================================================

export async function startServer() {
  try {
    // Initialize database
    await initializeDatabase();

    // Start listening
    app.listen(PORT, () => {
      logger.info(`NXPAI API server running on http://localhost:${PORT}`);
      logger.info('Available endpoints:');
      logger.info('  GET /health');
      logger.info('  GET /api/topics');
      logger.info('  POST /api/topics');
      logger.info('  GET /api/drafts');
      logger.info('  PATCH /api/drafts/:id/review');
      logger.info('  GET /api/agents/status');
      logger.info('  POST /api/agents/:agentId/execute');
      logger.info('  GET /api/agents/executions');
      logger.info('  GET /api/costs/summary');
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}

// 404 handler - must be last
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not found',
    message: `Endpoint ${req.method} ${req.path} does not exist`,
    hint: 'Visit GET / for available endpoints'
  });
});

// Start server if this is the main module
if (import.meta.main) {
  startServer();
}
