import axios from 'axios';

const API_URL = 'http://localhost:5161/api';
const API_KEY = 'nxpai-secret-key-test';

const client = axios.create({
  baseURL: API_URL,
  headers: {
    'Authorization': `Bearer ${API_KEY}`,
    'Content-Type': 'application/json'
  }
});

export interface Topic {
  id: string;
  title: string;
  description: string;
  source_id: string;
  source_url: string;
  category: string;
  engagement_score: number;
  status: 'queued' | 'scored' | 'generated' | 'published';
  collected_at: number;
  processed_at: number;
}

export interface TopicScore {
  id: string;
  topic_id: string;
  relevance_score: number;
  novelty_score: number;
  trend_score: number;
  final_score: number;
  reasoning: string;
  scored_at: string;
}

export interface Draft {
  id: string;
  topic_id: string;
  title: string;
  slug: string;
  content: any;
  excerpt: string;
  status: 'draft' | 'reviewed' | 'approved';
  review_score: number;
  review_feedback: string;
  created_at: string;
  reviewed_at?: string;
}

export interface AgentStatus {
  agentName: string;
  status: string;
  lastExecuted?: string;
}

export interface AgentExecution {
  id: string;
  agent_name: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  started_at: string;
  completed_at: string;
  duration_ms: number;
  error_message?: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string; // JSON string
  excerpt: string;
  status: string;
  published_at: string;
  author_id: string;
  view_count: number;
  created_at: string;
}

export interface GenerateResult {
  draftId: string;
  title: string;
  excerpt: string;
  slug: string;
  tags: string[];
  content: string;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
}

export interface CostSummary {
  period: string;
  startDate: string;
  endDate: string;
  totalCost: number;
  byProvider: Array<{
    llm_provider: string;
    totalCost: number;
  }>;
}

// Topics API
export const topicsAPI = {
  getTopics: (status?: string, limit = 20, offset = 0) =>
    client.get<{ count: number; topics: Topic[] }>('/topics', {
      params: { status, limit, offset }
    }),

  getTopic: (id: string) =>
    client.get<Topic>(`/topics/${id}`),

  createTopic: (data: { title: string; description: string; sourceUrl: string; category?: string }) =>
    client.post('/topics', data),

  deleteTopic: (id: string) =>
    client.delete(`/topics/${id}`)
};

// Drafts API
export const draftsAPI = {
  getDrafts: (status = 'draft', limit = 20) =>
    client.get<{ count: number; drafts: Draft[] }>('/drafts', {
      params: { status, limit }
    }),

  getDraft: (id: string) =>
    client.get<Draft>(`/drafts/${id}`),

  reviewDraft: (id: string, action: 'approve' | 'revise' | 'reject', feedback?: string) =>
    client.patch(`/drafts/${id}/review`, { action, feedback })
};

// Agents API
export const agentsAPI = {
  getStatus: () =>
    client.get<AgentStatus[]>('/agents/status'),

  getAgentStatus: (agentId: string) =>
    client.get<AgentStatus>(`/agents/${agentId}/status`),

  getExecutions: (limit = 50, offset = 0) =>
    client.get<{ count: number; executions: AgentExecution[] }>('/agents/executions', {
      params: { limit, offset }
    }),

  executeAgent: (agentId: string, priority = 'normal') =>
    client.post(`/agents/${agentId}/execute`, { priority })
};

// Posts API
export const postsAPI = {
  getPosts: (limit = 20, offset = 0) =>
    client.get<{ count: number; posts: Post[] }>('/posts', { params: { limit, offset } }),

  getAllDrafts: (limit = 50) =>
    client.get<{ count: number; drafts: Draft[] }>('/posts/drafts/all', { params: { limit } }),

  generatePost: (data: { title: string; description?: string; category?: string }) =>
    client.post<GenerateResult>('/posts/generate', data),

  publishDraft: (draftId: string) =>
    client.post(`/posts/${draftId}/publish`, {})
};

// Costs API
export const costsAPI = {
  getSummary: (period: 'day' | 'week' | 'month' = 'month') =>
    client.get<CostSummary>('/costs/summary', {
      params: { period }
    })
};

export default client;
