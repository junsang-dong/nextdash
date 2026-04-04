/**
 * TopicCollectorAgent
 * 
 * Purpose: 외부 소스(ProductHunt, HackerNews, GitHub Trending 등)에서
 * 최신 토픽을 수집하고, 정규화하여 topics 테이블에 저장합니다.
 * 
 * Trigger: 매시간 (cron: "0 * * * *")
 * Output: topics 테이블에 새로운 토픽 저장
 */

import { nanoid } from 'nanoid';
import { db } from '../db/client.ts';
import { logger } from '../lib/logger.ts';
import { 
  fetchProductHunt,
  fetchHackerNews,
  fetchGitHubTrending,
  fetchRedditML,
  fetchKoreanIT
} from '../lib/sources/index.ts';

interface RawTopic {
  title: string;
  description?: string;
  url: string;
  sourceId: 'producthunt' | 'hackernews' | 'github' | 'reddit' | 'korean-it';
  publishedAt: Date;
  engagement?: {
    score: number;
    votes?: number;
    comments?: number;
  };
}

interface ProcessedTopic {
  id: string;
  title: string;
  description: string;
  source_id: string;
  source_url: string;
  category: string; // Will be classified later
  engagement_score: number; // 0-100
  collected_at: Date;
  processed_at: Date;
  status: 'queued' | 'scored' | 'generated' | 'published';
}

export async function executeTopicCollector() {
  const executionId = nanoid();
  const startTime = Date.now();

  try {
    logger.info('TopicCollectorAgent started', { executionId });

    // Step 1: Fetch from all sources in parallel
    logger.debug('Fetching from all sources...');
    const [
      producthuntTopics,
      hackernewsTopics,
      githubTopics,
      redditTopics,
      koreanitTopics
    ] = await Promise.allSettled([
      fetchProductHunt(),
      fetchHackerNews(),
      fetchGitHubTrending(),
      fetchRedditML(),
      fetchKoreanIT()
    ]);

    // Handle partial failures
    const topics: RawTopic[] = [];
    const errors: Array<{ source: string; error: string }> = [];

    const results = [
      { source: 'producthunt', result: producthuntTopics },
      { source: 'hackernews', result: hackernewsTopics },
      { source: 'github', result: githubTopics },
      { source: 'reddit', result: redditTopics },
      { source: 'korean-it', result: koreanitTopics }
    ];

    for (const { source, result } of results) {
      if (result.status === 'fulfilled') {
        topics.push(...result.value);
        logger.debug(`Fetched ${result.value.length} topics from ${source}`);
      } else {
        const errorMsg = result.reason?.message || 'Unknown error';
        errors.push({ source, error: errorMsg });
        logger.warn(`Failed to fetch from ${source}: ${errorMsg}`);
      }
    }

    // Step 2: Deduplicate by URL
    logger.debug(`Deduplicating ${topics.length} topics...`);
    const uniqueTopics = new Map<string, RawTopic>();
    for (const topic of topics) {
      if (!uniqueTopics.has(topic.url)) {
        uniqueTopics.set(topic.url, topic);
      }
    }
    const dedupedTopics = Array.from(uniqueTopics.values());
    logger.info(`Deduplication: ${topics.length} → ${dedupedTopics.length} topics`);

    // Step 3: Check for existing topics (avoid duplicates in DB)
    logger.debug('Checking for existing topics in database...');
    const existingUrls = await db
      .selectFrom('topics')
      .select('source_url')
      .where('source_url', 'in', dedupedTopics.map(t => t.url))
      .execute()
      .then(rows => new Set(rows.map(r => r.source_url)));

    const newTopics = dedupedTopics.filter(t => !existingUrls.has(t.url));
    logger.info(`New topics: ${newTopics.length} (${existingUrls.size} already in DB)`);

    // Step 4: Process and normalize
    logger.debug('Normalizing topics...');
    const processedTopics: ProcessedTopic[] = newTopics.map(topic => ({
      id: nanoid(),
      title: topic.title.substring(0, 200), // Limit length
      description: (topic.description || '').substring(0, 1000),
      source_id: topic.sourceId,
      source_url: topic.url,
      category: '', // Will be classified by TopicScorerAgent
      engagement_score: normalizeEngagementScore(topic.engagement?.score || 0),
      collected_at: new Date(),
      processed_at: new Date(),
      status: 'queued'
    }));

    // Step 5: Batch insert into database
    if (processedTopics.length > 0) {
      logger.debug(`Inserting ${processedTopics.length} topics into database...`);
      
      // Insert topics one by one (Kysely doesn't have batch insert)
      for (const topic of processedTopics) {
        await db
          .insertInto('topics')
          .values({
            id: topic.id,
            title: topic.title,
            description: topic.description,
            source_id: topic.source_id,
            source_url: topic.source_url,
            category: topic.category,
            engagement_score: topic.engagement_score,
            collected_at: topic.collected_at.toISOString(),
            processed_at: topic.processed_at.toISOString(),
            status: topic.status
          })
          .execute();
      }

      logger.info(`Inserted ${processedTopics.length} topics successfully`);
    } else {
      logger.info('No new topics to insert');
    }

    // Step 6: Log execution
    const duration = Date.now() - startTime;
    const result = {
      executionId,
      status: 'success',
      itemsCollected: topics.length,
      itemsDeduplicated: dedupedTopics.length,
      itemsNewToDb: newTopics.length,
      itemsInserted: processedTopics.length,
      sourceErrors: errors.length,
      errors: errors.length > 0 ? errors : null,
      duration_ms: duration,
      timestamp: new Date().toISOString()
    };

    await logExecution('topic-collector', result);
    logger.info('TopicCollectorAgent completed successfully', result);

    return result;

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMsg = error instanceof Error ? error.message : String(error);
    
    logger.error('TopicCollectorAgent failed', {
      executionId,
      error: errorMsg,
      stack: error instanceof Error ? error.stack : undefined,
      duration_ms: duration
    });

    const result = {
      executionId,
      status: 'failed',
      error: errorMsg,
      duration_ms: duration,
      timestamp: new Date().toISOString()
    };

    await logExecution('topic-collector', result);
    throw error;
  }
}

/**
 * Normalize engagement score to 0-100 range
 */
function normalizeEngagementScore(score: number): number {
  if (score === 0) return 0;
  // Log scale to avoid huge scores from dominating
  const logScore = Math.log10(score + 1);
  const normalized = Math.min(100, logScore * 20);
  return Math.round(normalized);
}

/**
 * Log execution to agent_executions table
 */
async function logExecution(agentName: string, result: any) {
  try {
    await db
      .insertInto('agent_executions')
      .values({
        id: nanoid(),
        agent_name: agentName,
        triggered_by: 'schedule',
        input_data: null,
        output_data: JSON.stringify(result),
        status: result.status,
        error_message: result.error || null,
        started_at: new Date(new Date().getTime() - result.duration_ms),
        completed_at: new Date(),
        duration_ms: result.duration_ms,
        created_at: new Date()
      })
      .execute();
  } catch (error) {
    logger.error('Failed to log execution', { error, agentName });
  }
}

// Entry point for testing
if (import.meta.main) {
  executeTopicCollector()
    .then(result => {
      console.log('✅ TopicCollectorAgent completed');
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ TopicCollectorAgent failed');
      console.error(error);
      process.exit(1);
    });
}
