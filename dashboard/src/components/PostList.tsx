import React, { useEffect, useState } from 'react';
import { postsAPI, Post, Draft } from '../lib/api';
import { Eye, Globe, FileText, Clock, ChevronRight, X, Send, AlertCircle } from 'lucide-react';

type ViewMode = 'drafts' | 'published';

const STATUS_STYLES: Record<string, { bg: string; color: string; border: string; label: string }> = {
  draft:     { bg: '#F5F2EE', color: '#5C5650', border: '#D8D3CC', label: '초안' },
  reviewed:  { bg: '#FBF5EC', color: '#B07030', border: '#E8D5B0', label: '검토됨' },
  approved:  { bg: '#EFF7F2', color: '#3B7A57', border: '#C0DDD0', label: '승인됨' },
  published: { bg: '#EFF4FB', color: '#2A5FAC', border: '#BCCFE8', label: '발행됨' },
};

function parseContent(raw: string): string {
  try { const p = JSON.parse(raw); return p.body || p.content || raw; }
  catch { return raw; }
}

/* ── Detail Slide Panel ─────────────────────────────────────── */
function DetailPanel({
  item, type, onClose, onPublish,
}: {
  item: Post | Draft; type: 'post' | 'draft';
  onClose: () => void;
  onPublish?: (id: string) => Promise<void>;
}) {
  const [publishing, setPublishing] = useState(false);
  const draft = type === 'draft' ? (item as Draft) : null;
  const canPublish = draft && ['approved', 'reviewed', 'draft'].includes(draft.status);

  const handlePublish = async () => {
    if (!onPublish) return;
    setPublishing(true);
    try { await onPublish(item.id); }
    finally { setPublishing(false); }
  };

  const st = draft ? STATUS_STYLES[draft.status] ?? STATUS_STYLES.draft : STATUS_STYLES.published;
  const dateStr = (item as Post).published_at || (item as Draft).created_at || '';

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" onClick={onClose} />

      <div
        className="relative flex flex-col w-full max-w-xl shadow-2xl overflow-hidden"
        style={{ background: '#FDFCFB', borderLeft: '1px solid #E8E4DE' }}
      >
        {/* Header */}
        <div
          className="flex-shrink-0 flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: '#E8E4DE' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0"
              style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}
            >
              {st.label}
            </span>
            <h3 className="text-sm font-semibold truncate" style={{ color: '#1A1816' }}>
              {item.title}
            </h3>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 ml-3">
            {canPublish && (
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-150"
                style={publishing
                  ? { background: '#E8A088', color: '#fff' }
                  : { background: '#C96442', color: '#fff' }
                }
                onMouseEnter={e => { if (!publishing) (e.currentTarget as HTMLButtonElement).style.background = '#B55A39'; }}
                onMouseLeave={e => { if (!publishing) (e.currentTarget as HTMLButtonElement).style.background = '#C96442'; }}
              >
                <Send className="w-3 h-3" />
                {publishing ? '발행 중...' : '발행하기'}
              </button>
            )}
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
              style={{ color: '#8E8882' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#F0EDE8')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Meta */}
        <div
          className="flex-shrink-0 flex items-center gap-3 px-5 py-2.5 border-b text-xs"
          style={{ borderColor: '#E8E4DE', color: '#B0A89E' }}
        >
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {dateStr ? new Date(dateStr).toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric'
            }) : '-'}
          </span>
          {(item as Post).view_count !== undefined && (
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" /> {(item as Post).view_count} 조회
            </span>
          )}
          {draft?.review_score != null && (
            <span>검수 {draft.review_score}점</span>
          )}
        </div>

        {/* Excerpt */}
        {item.excerpt && (
          <div
            className="flex-shrink-0 px-5 py-3 border-b text-sm italic"
            style={{ borderColor: '#E8E4DE', background: '#FDFCFB', color: '#5C5650' }}
          >
            {item.excerpt}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed" style={{ color: '#2E2B28' }}>
            {parseContent(item.content as string)}
          </pre>
        </div>

        {/* Review Feedback */}
        {draft?.review_feedback && (
          <div
            className="flex-shrink-0 flex items-start gap-2.5 px-5 py-3 border-t"
            style={{ background: '#FBF5EC', borderColor: '#E8D5B0' }}
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#B07030' }} />
            <div>
              <p className="text-xs font-semibold mb-0.5" style={{ color: '#7A5020' }}>검수 피드백</p>
              <p className="text-sm" style={{ color: '#8E6030' }}>{draft.review_feedback}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── PostList ────────────────────────────────────────────────── */
export function PostList() {
  const [viewMode, setViewMode]     = useState<ViewMode>('drafts');
  const [drafts, setDrafts]         = useState<Draft[]>([]);
  const [posts, setPosts]           = useState<Post[]>([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState<{ item: Post | Draft; type: 'post' | 'draft' } | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => { fetchData(); }, [viewMode]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (viewMode === 'drafts') {
        const res = await postsAPI.getAllDrafts();
        setDrafts(res.data.drafts);
      } else {
        const res = await postsAPI.getPosts();
        setPosts(res.data.posts);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handlePublish = async (id: string) => {
    setPublishingId(id);
    try {
      await postsAPI.publishDraft(id);
      setSuccessMsg('포스트가 발행되었습니다.');
      setSelected(null);
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (e) { console.error(e); }
    finally { setPublishingId(null); }
  };

  const items = viewMode === 'drafts' ? drafts : posts;

  /* Status summary pills */
  const statusCounts = drafts.reduce<Record<string, number>>((acc, d) => {
    acc[d.status] = (acc[d.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: '#1A1816' }}>포스트 목록</h2>
          <p className="text-sm mt-0.5" style={{ color: '#8E8882' }}>
            {viewMode === 'drafts' ? `초안 ${drafts.length}개` : `발행된 포스트 ${posts.length}개`}
          </p>
        </div>

        {/* Toggle */}
        <div
          className="flex rounded-xl p-1"
          style={{ background: '#F0EDE8', border: '1px solid #E8E4DE' }}
        >
          {(['drafts', 'published'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
              style={viewMode === mode
                ? { background: '#FFFFFF', color: '#1A1816', boxShadow: '0 1px 3px rgba(26,24,22,0.1)' }
                : { color: '#8E8882' }
              }
            >
              {mode === 'drafts' ? <FileText className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
              {mode === 'drafts' ? '초안' : '발행됨'}
            </button>
          ))}
        </div>
      </div>

      {/* Success */}
      {successMsg && (
        <div
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium"
          style={{ background: '#EFF7F2', border: '1px solid #C0DDD0', color: '#3B7A57' }}
        >
          <Globe className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {/* Status pills (drafts only) */}
      {viewMode === 'drafts' && !loading && Object.keys(statusCounts).length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {Object.entries(statusCounts).map(([status, count]) => {
            const s = STATUS_STYLES[status] ?? STATUS_STYLES.draft;
            return (
              <span
                key={status}
                className="px-2.5 py-1 text-xs font-medium rounded-full"
                style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}
              >
                {s.label} {count}개
              </span>
            );
          })}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="py-16 text-center text-sm" style={{ color: '#B0A89E' }}>
          불러오는 중...
        </div>
      ) : items.length === 0 ? (
        <div
          className="py-16 text-center rounded-2xl border-2 border-dashed"
          style={{ borderColor: '#E8E4DE' }}
        >
          <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" style={{ color: '#8E8882' }} />
          <p className="text-sm" style={{ color: '#B0A89E' }}>
            {viewMode === 'drafts'
              ? 'AI 포스트 작성 탭에서 첫 포스트를 생성해보세요.'
              : '아직 발행된 포스트가 없습니다.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => {
            const isDraft = viewMode === 'drafts';
            const draft = isDraft ? (item as Draft) : null;
            const post  = !isDraft ? (item as Post) : null;
            const date  = post?.published_at || draft?.created_at || '';
            const st    = draft ? STATUS_STYLES[draft.status] ?? STATUS_STYLES.draft : STATUS_STYLES.published;
            const canPub = draft && ['approved', 'reviewed', 'draft'].includes(draft.status);

            return (
              <button
                key={item.id}
                onClick={() => setSelected({ item, type: isDraft ? 'draft' : 'post' })}
                className="w-full text-left card card-hover flex items-start gap-4 px-5 py-4 rounded-xl group"
              >
                {/* Status dot */}
                <span
                  className="mt-1 w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: st.color }}
                />

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md flex-shrink-0"
                      style={{ background: st.bg, color: st.color }}
                    >
                      {st.label}
                    </span>
                    <h3 className="text-sm font-semibold truncate" style={{ color: '#1A1816' }}>
                      {item.title}
                    </h3>
                  </div>
                  {item.excerpt && (
                    <p className="text-xs truncate mt-0.5" style={{ color: '#8E8882' }}>
                      {item.excerpt}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1.5 text-[10px]" style={{ color: '#B0A89E' }}>
                    {date && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(date).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </span>
                    )}
                    {post && (
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" /> {post.view_count}
                      </span>
                    )}
                    {draft?.review_score != null && (
                      <span>검수 {draft.review_score}점</span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  {canPub && (
                    <span
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg"
                      style={{ background: '#C96442', color: '#fff' }}
                      onClick={e => {
                        e.stopPropagation();
                        handlePublish(item.id);
                      }}
                    >
                      <Send className="w-3 h-3" />
                      {publishingId === item.id ? '발행 중' : '발행'}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4" style={{ color: '#D8D3CC' }} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail Panel */}
      {selected && (
        <DetailPanel
          item={selected.item}
          type={selected.type}
          onClose={() => setSelected(null)}
          onPublish={selected.type === 'draft' ? handlePublish : undefined}
        />
      )}
    </div>
  );
}
