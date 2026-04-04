import React, { useEffect, useState } from 'react';
import { topicsAPI, Topic } from '../lib/api';
import { ExternalLink, Trash2, Layers } from 'lucide-react';

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  queued:    { bg: '#FBF5EC', color: '#B07030', label: '대기' },
  scored:    { bg: '#EFF4FB', color: '#2A5FAC', label: '점수됨' },
  generated: { bg: '#F5F0FB', color: '#6A3FAC', label: '생성됨' },
  published: { bg: '#EFF7F2', color: '#3B7A57', label: '발행됨' },
};

const SOURCE_ICONS: Record<string, string> = {
  producthunt: '🚀', hackernews: '📰', github: '🐙',
  reddit: '🔴', 'korean-it': '🇰🇷', manual: '✏️',
};

const FILTERS = ['', 'queued', 'scored', 'generated', 'published'] as const;
const FILTER_LABELS = { '': '전체', queued: '대기', scored: '점수됨', generated: '생성됨', published: '발행됨' };

export function TopicMonitor() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('');

  useEffect(() => { fetchTopics(); }, [filter]);

  const fetchTopics = async () => {
    try {
      setLoading(true);
      const res = await topicsAPI.getTopics(filter || undefined, 50);
      setTopics(res.data.topics);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const deleteTopic = async (id: string) => {
    if (!confirm('이 토픽을 삭제할까요?')) return;
    try { await topicsAPI.deleteTopic(id); fetchTopics(); }
    catch (e) { console.error(e); }
  };

  if (loading) return (
    <div className="py-16 text-center text-sm" style={{ color: '#B0A89E' }}>토픽 로딩 중...</div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: '#1A1816' }}>토픽 모니터</h2>
          <p className="text-sm mt-0.5" style={{ color: '#8E8882' }}>수집된 토픽 {topics.length}개</p>
        </div>

        <div
          className="flex rounded-xl p-1 gap-1"
          style={{ background: '#F0EDE8', border: '1px solid #E8E4DE' }}
        >
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
              style={filter === f
                ? { background: '#FFFFFF', color: '#1A1816', boxShadow: '0 1px 3px rgba(26,24,22,0.1)' }
                : { color: '#8E8882' }
              }
            >
              {FILTER_LABELS[f as keyof typeof FILTER_LABELS]}
            </button>
          ))}
        </div>
      </div>

      {topics.length === 0 ? (
        <div
          className="py-16 text-center rounded-2xl border-2 border-dashed"
          style={{ borderColor: '#E8E4DE' }}
        >
          <Layers className="w-8 h-8 mx-auto mb-2 opacity-30" style={{ color: '#8E8882' }} />
          <p className="text-sm" style={{ color: '#B0A89E' }}>수집된 토픽이 없습니다</p>
        </div>
      ) : (
        <div className="space-y-2">
          {topics.map(topic => {
            const st = STATUS_STYLES[topic.status] || { bg: '#F5F2EE', color: '#8E8882', label: topic.status };
            return (
              <div key={topic.id} className="card card-hover flex items-start gap-4 p-4 rounded-xl">
                <span className="text-xl leading-none flex-shrink-0 mt-0.5">
                  {SOURCE_ICONS[topic.source_id] || '📌'}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                      style={{ background: st.bg, color: st.color }}
                    >
                      {st.label}
                    </span>
                    <h3 className="text-sm font-semibold" style={{ color: '#1A1816' }}>{topic.title}</h3>
                  </div>

                  {topic.description && (
                    <p className="text-xs mb-2 line-clamp-2" style={{ color: '#8E8882' }}>
                      {topic.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-[10px]" style={{ color: '#B0A89E' }}>
                    <span>출처: {topic.source_id}</span>
                    <span>참여도: {topic.engagement_score}</span>
                    {topic.category && <span>{topic.category}</span>}
                    <span>{new Date(topic.collected_at).toLocaleDateString('ko-KR')}</span>
                  </div>
                </div>

                <div className="flex gap-1 flex-shrink-0">
                  {!topic.source_url.startsWith('manual:') && (
                    <a
                      href={topic.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                      style={{ color: '#8E8882' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = '#F0EDE8'; (e.currentTarget as HTMLAnchorElement).style.color = '#C96442'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'transparent'; (e.currentTarget as HTMLAnchorElement).style.color = '#8E8882'; }}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    onClick={() => deleteTopic(topic.id)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                    style={{ color: '#8E8882' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#FBF0F0'; (e.currentTarget as HTMLButtonElement).style.color = '#A03838'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#8E8882'; }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
