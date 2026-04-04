/**
 * TopicScoringAgent
 *
 * Purpose: 수집된 토픽을 평가하고, 관련성/신규성/트렌드 점수를 부여합니다.
 * Trigger: 토픽이 queued 상태일 때
 * Output: topic_scores 테이블에 점수 저장
 */

import { nanoid } from 'nanoid';
import { Anthropic } from '@anthropic-ai/sdk';
import { db } from '../db/client.ts';
import { logger } from '../lib/logger.ts';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function executeTopicScorer() {
  const executionId = nanoid();
  const startTime = Date.now();

  try {
    logger.info('TopicScoringAgent started', { executionId });

    // 1. Fetch unscored topics from DB
    const topics = await db
      .selectFrom('topics')
      .where('status', '=', 'queued')
      .limit(10)
      .execute();

    if (topics.length === 0) {
      logger.info('No topics to score', { executionId });
      return {
        executionId,
        status: 'success',
        topicsScored: 0,
        avgScore: 0,
        duration_ms: Date.now() - startTime
      };
    }

    logger.info(`Found ${topics.length} topics to score`, { executionId });

    const scores = [];

    // 2. Score each topic
    for (const topic of topics) {
      try {
        const score = await scoreTopic(topic);
        scores.push(score);

        // Insert score into database
        await db
          .insertInto('topic_scores')
          .values({
            id: nanoid(),
            topic_id: topic.id,
            relevance_score: score.relevance,
            novelty_score: score.novelty,
            trend_score: score.trend,
            final_score: score.final,
            reasoning: score.reasoning
          })
          .execute();

        // Update topic status
        await db
          .updateTable('topics')
          .set({ status: 'scored' })
          .where('id', '=', topic.id)
          .execute();

        logger.info(`Scored topic: ${topic.title}`, {
          topicId: topic.id,
          finalScore: score.final
        });

      } catch (error) {
        logger.error(`Failed to score topic ${topic.id}`, error);
      }
    }

    const avgScore = scores.length > 0
      ? scores.reduce((sum, s) => sum + s.final, 0) / scores.length
      : 0;

    logger.info('TopicScoringAgent completed', {
      executionId,
      topicsScored: scores.length,
      avgScore: avgScore.toFixed(2)
    });

    return {
      executionId,
      status: 'success',
      topicsScored: scores.length,
      avgScore,
      duration_ms: Date.now() - startTime
    };

  } catch (error) {
    logger.error('TopicScoringAgent failed', error);
    return {
      executionId,
      status: 'error',
      error: error.message,
      duration_ms: Date.now() - startTime
    };
  }
}

async function scoreTopic(topic: any) {
  const prompt = `
You are an AI content curator for a tech blog. Evaluate this topic for blog post potential.

Topic: ${topic.title}
Description: ${topic.description || 'No description available'}
Source: ${topic.source_id}
Engagement Score: ${topic.engagement_score}

Rate this topic on a scale of 0-100 for each criterion:

1. RELEVANCE (50% weight): How relevant is this to AI/tech audience? Consider:
   - Technical depth and innovation
   - Industry impact
   - Educational value
   - Current trends

2. NOVELTY (30% weight): How new/unique is this information? Consider:
   - Freshness of the topic
   - Uniqueness compared to existing content
   - Emerging trends vs established knowledge

3. TREND (20% weight): How trending is this topic? Consider:
   - Current buzz and discussion
   - Social media engagement
   - Industry attention

Also classify the category: AI/ML, Web Development, DevOps, Data Science, Hardware, Business, or Other.

Provide your response in this exact JSON format:
{
  "category": "AI/ML",
  "relevance": 85,
  "novelty": 70,
  "trend": 60,
  "reasoning": "Brief explanation of your scoring"
}
`;

  const response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 500,
    temperature: 0.3,
    messages: [{ role: 'user', content: prompt }]
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type');
  }

  const result = JSON.parse(content.text);
  const finalScore = (result.relevance * 0.5) + (result.novelty * 0.3) + (result.trend * 0.2);

  return {
    category: result.category,
    relevance: result.relevance,
    novelty: result.novelty,
    trend: result.trend,
    final: Math.round(finalScore),
    reasoning: result.reasoning
  };
}

// ============================================================================
// ContentWriterAgent
// ============================================================================

/**
 * ContentWriterAgent
 * 
 * Purpose: Claude를 사용해 블로그 포스트 작성
 * Trigger: 평가된 토픽이 있을 때
 * Output: posts_draft 테이블에 초안 저장
 */

export async function executeContentWriter() {
  const executionId = nanoid();
  const startTime = Date.now();

  try {
    logger.info('ContentWriterAgent started', { executionId });

    // TODO: 1. Fetch top-scored topics (not yet generated)
    // const topics = await db
    //   .selectFrom('topic_scores')
    //   .innerJoin('topics', 'topics.id', 'topic_scores.topic_id')
    //   .where('topics.status', '=', 'scored')
    //   .orderBy('topic_scores.final_score', 'desc')
    //   .limit(1)
    //   .execute();

    // TODO: 2. For each topic:
    //   - Gather research context (web search via Perplexity or Claude tools)
    //   - Generate outline using Claude
    //   - Write full post content (Portable Text format)
    //   - Generate metadata (title, slug, excerpt, tags, SEO keywords)
    //   - Create thumbnail variants

    // TODO: 3. Build Claude prompt from TECHSPEC section 3.2.2

    // TODO: 4. Insert draft into posts_draft table

    // TODO: 5. Update topic.status = 'generated'

    // TODO: 6. Track cost (input_tokens + output_tokens)

    logger.info('ContentWriterAgent completed', { executionId });

    return {
      executionId,
      status: 'success',
      postsGenerated: 0,
      avgTokens: 0,
      costUSD: 0,
      duration_ms: Date.now() - startTime
    };
  } catch (error) {
    logger.error('ContentWriterAgent failed', { error });
    throw error;
  }
}

// ============================================================================
// ReviewAgent
// ============================================================================

/**
 * ReviewAgent
 * 
 * Purpose: AI 검토 (자동 리뷰) - 가독성, 톤, SEO, 팩트
 * Trigger: 초안이 생성되었을 때
 * Output: review_score 및 feedback 저장
 */

export async function executeReviewer() {
  const executionId = nanoid();
  const startTime = Date.now();

  try {
    logger.info('ReviewAgent started', { executionId });

    // TODO: 1. Fetch draft posts that haven't been reviewed
    // const drafts = await db
    //   .selectFrom('posts_draft')
    //   .where('status', '=', 'draft')
    //   .limit(5)
    //   .execute();

    // TODO: 2. For each draft:
    //   - Check readability (sentence length, complexity)
    //   - Align with tone (target audience: 40-60 IT professionals)
    //   - SEO optimization (keywords, meta description)
    //   - Optional: Fact checking via external API

    // TODO: 3. Use Claude for quality assessment

    // TODO: 4. Calculate final review_score (0-100)
    //   - If score >= 80: auto_approve = true, status = 'approved'
    //   - If score < 80: status = 'reviewed', flag for manual review

    // TODO: 5. Update posts_draft with review results

    logger.info('ReviewAgent completed', { executionId });

    return {
      executionId,
      status: 'success',
      postsReviewed: 0,
      approvalRate: 0,
      duration_ms: Date.now() - startTime
    };
  } catch (error) {
    logger.error('ReviewAgent failed', { error });
    throw error;
  }
}

// ============================================================================
// PublishAgent
// ============================================================================

/**
 * PublishAgent
 * 
 * Purpose: EmDash CMS에 포스트 발행
 * Trigger: 포스트가 'approved' 상태일 때
 * Output: posts 테이블에 발행된 포스트 저장
 */

export async function executePublisher() {
  const executionId = nanoid();
  const startTime = Date.now();

  try {
    logger.info('PublishAgent started', { executionId });

    // TODO: 1. Fetch approved posts from posts_draft
    // const approvedPosts = await db
    //   .selectFrom('posts_draft')
    //   .where('status', '=', 'approved')
    //   .limit(1)
    //   .execute();

    // TODO: 2. For each post:
    //   - Validate content structure
    //   - Generate slug (URL-friendly)
    //   - Call EmDash CMS API to insert post
    //   - Insert into posts table
    //   - Update post_metadata table

    // TODO: 3. Update posts_draft.status = 'published'

    // TODO: 4. Trigger 'post_published' webhook
    //   - This triggers DistributionAgent

    // TODO: 5. Update sitemap & RSS feed

    logger.info('PublishAgent completed', { executionId });

    return {
      executionId,
      status: 'success',
      postsPublished: 0,
      duration_ms: Date.now() - startTime
    };
  } catch (error) {
    logger.error('PublishAgent failed', { error });
    throw error;
  }
}

// ============================================================================
// DistributionAgent
// ============================================================================

/**
 * DistributionAgent
 * 
 * Purpose: 발행된 포스트를 소셜 채널로 배포 (Twitter, LinkedIn, Slack, Email)
 * Trigger: 'post_published' webhook
 * Output: distributions 테이블에 배포 기록 저장
 */

export async function executeDistributor() {
  const executionId = nanoid();
  const startTime = Date.now();

  try {
    logger.info('DistributionAgent started', { executionId });

    // TODO: 1. Fetch recently published posts
    // const posts = await db
    //   .selectFrom('posts')
    //   .where('published_at', '>', new Date(Date.now() - 60000)) // Last 1 minute
    //   .execute();

    // TODO: 2. For each post:

    //   --- Twitter ---
    //   - Extract key insight from content
    //   - Format as tweet (<280 chars)
    //   - Call Twitter API v2
    //   - Store distribution record

    //   --- LinkedIn ---
    //   - Format as rich article preview
    //   - Include thumbnail image
    //   - Call LinkedIn API
    //   - Store distribution record

    //   --- Slack ---
    //   - Format as message with image
    //   - Post to #blog-new-posts channel
    //   - Store distribution record

    //   --- Email (optional for MVP) ---
    //   - Send to newsletter subscribers
    //   - Use SendGrid API
    //   - Store distribution record

    // TODO: 3. Handle channel scheduling (stagger sends)

    // TODO: 4. Track metrics (sent count, errors)

    logger.info('DistributionAgent completed', { executionId });

    return {
      executionId,
      status: 'success',
      distributionsSent: 0,
      channelsSuccessful: 0,
      channelsFailed: 0,
      duration_ms: Date.now() - startTime
    };
  } catch (error) {
    logger.error('DistributionAgent failed', { error });
    throw error;
  }
}

// ============================================================================
// Entry point for manual execution
// ============================================================================

if (import.meta.main) {
  const agentName = process.argv[2] || 'content-writer';
  
  const agents: Record<string, () => Promise<any>> = {
    'topic-scorer': executeTopicScorer,
    'content-writer': executeContentWriter,
    'reviewer': executeReviewer,
    'publisher': executePublisher,
    'distributor': executeDistributor
  };

  const agent = agents[agentName];
  if (!agent) {
    console.error(`Unknown agent: ${agentName}`);
    process.exit(1);
  }

  agent()
    .then(result => {
      console.log(`✅ ${agentName} completed`);
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch(error => {
      console.error(`❌ ${agentName} failed`);
      console.error(error);
      process.exit(1);
    });
}
