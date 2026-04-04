import React, { useEffect, useState } from 'react';
import { draftsAPI, Draft } from '../lib/api';
import { Check, X, MessageSquare, FileText } from 'lucide-react';

export function ContentReview() {
  const [drafts, setDrafts]               = useState<Draft[]>([]);
  const [loading, setLoading]             = useState(true);
  const [selected, setSelected]           = useState<Draft | null>(null);
  const [feedback, setFeedback]           = useState('');
  const [reviewingId, setReviewingId]     = useState<string | null>(null);

  useEffect(() => { fetchDrafts(); }, []);

  const fetchDrafts = async () => {
    try {
      setLoading(true);
      const res = await draftsAPI.getDrafts('draft', 50);
      setDrafts(res.data.drafts);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const reviewDraft = async (id: string, action: 'approve' | 'revise' | 'reject') => {
    setReviewingId(id);
    try {
      await draftsAPI.reviewDraft(id, action, feedback);
      setFeedback('');
      setSelected(null);
      fetchDrafts();
    } catch (e) { console.error(e); }
    finally { setReviewingId(null); }
  };

  const scoreColor = (score?: number) => {
    if (!score) return '#B0A89E';
    if (score >= 80) return '#3B7A57';
    if (score >= 60) return '#B07030';
    return '#A03838';
  };

  if (loading) return (
    <div className="py-16 text-center text-sm" style={{ color: '#B0A89E' }}>초안 로딩 중...</div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold" style={{ color: '#1A1816' }}>콘텐츠 검수</h2>
        <p className="text-sm mt-0.5" style={{ color: '#8E8882' }}>AI가 생성한 초안을 검토하고 승인 또는 수정 요청합니다.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* List */}
        <div className="card rounded-xl overflow-hidden">
          <div
            className="px-4 py-3 border-b"
            style={{ background: '#FDFCFB', borderColor: '#E8E4DE' }}
          >
            <p className="text-sm font-semibold" style={{ color: '#1A1816' }}>
              검수 대기 <span style={{ color: '#C96442' }}>{drafts.length}</span>
            </p>
          </div>
          <div className="divide-y max-h-[500px] overflow-y-auto" style={{ borderColor: '#F0EDE8' }}>
            {drafts.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" style={{ color: '#8E8882' }} />
                <p className="text-sm" style={{ color: '#B0A89E' }}>검수 대기 중인 초안이 없습니다</p>
              </div>
            ) : (
              drafts.map(draft => (
                <button
                  key={draft.id}
                  onClick={() => setSelected(draft)}
                  className="w-full text-left px-4 py-3 transition-colors duration-150"
                  style={
                    selected?.id === draft.id
                      ? { background: '#FBF3F0', borderLeft: '2px solid #C96442' }
                      : { borderLeft: '2px solid transparent' }
                  }
                  onMouseEnter={e => {
                    if (selected?.id !== draft.id) (e.currentTarget as HTMLButtonElement).style.background = '#FDFCFB';
                  }}
                  onMouseLeave={e => {
                    if (selected?.id !== draft.id) (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                  }}
                >
                  <p className="text-sm font-medium truncate" style={{ color: '#1A1816' }}>{draft.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#B0A89E' }}>
                    {new Date(draft.created_at).toLocaleDateString('ko-KR')}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="card rounded-xl p-5 space-y-4">
              <h3 className="text-lg font-bold leading-snug" style={{ color: '#1A1816' }}>{selected.title}</h3>

              {selected.excerpt && (
                <p className="text-sm" style={{ color: '#5C5650' }}>{selected.excerpt}</p>
              )}

              {/* Score */}
              {selected.review_score != null && (
                <div
                  className="flex items-center gap-4 p-3 rounded-xl"
                  style={{ background: '#F5F2EE', border: '1px solid #E8E4DE' }}
                >
                  <div>
                    <p className="text-xs font-medium" style={{ color: '#8E8882' }}>검수 점수</p>
                    <p className="text-2xl font-bold" style={{ color: scoreColor(selected.review_score) }}>
                      {selected.review_score.toFixed(1)}
                    </p>
                  </div>
                  <div className="flex-1">
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#E8E4DE' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(selected.review_score, 100)}%`,
                          background: scoreColor(selected.review_score)
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Feedback badge */}
              {selected.review_feedback && (
                <div
                  className="flex items-start gap-2.5 px-4 py-3 rounded-xl"
                  style={{ background: '#FBF5EC', border: '1px solid #E8D5B0' }}
                >
                  <MessageSquare className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#B07030' }} />
                  <div>
                    <p className="text-xs font-semibold mb-0.5" style={{ color: '#7A5020' }}>검수 피드백</p>
                    <p className="text-sm" style={{ color: '#8E6030' }}>{selected.review_feedback}</p>
                  </div>
                </div>
              )}

              {/* Feedback input */}
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: '#1A1816' }}>
                  추가 의견 <span className="text-xs font-normal" style={{ color: '#B0A89E' }}>(선택사항)</span>
                </label>
                <textarea
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  placeholder="수정 사항이나 의견을 입력하세요..."
                  className="input-field w-full px-3.5 py-2.5 text-sm resize-none"
                  rows={3}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => reviewDraft(selected.id, 'approve')}
                  disabled={reviewingId === selected.id}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors duration-150"
                  style={{ background: '#3B7A57', color: '#fff' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#2D5E42')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#3B7A57')}
                >
                  <Check className="w-4 h-4" />
                  {reviewingId === selected.id ? '처리 중...' : '승인'}
                </button>
                <button
                  onClick={() => reviewDraft(selected.id, 'revise')}
                  disabled={reviewingId === selected.id}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors duration-150"
                  style={{ background: '#B07030', color: '#fff' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#8A5520')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#B07030')}
                >
                  <MessageSquare className="w-4 h-4" />
                  수정 요청
                </button>
                <button
                  onClick={() => reviewDraft(selected.id, 'reject')}
                  disabled={reviewingId === selected.id}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors duration-150"
                  style={{ background: '#A03838', color: '#fff' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#782828')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#A03838')}
                >
                  <X className="w-4 h-4" />
                  거절
                </button>
              </div>
            </div>
          ) : (
            <div
              className="h-full min-h-[200px] flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed"
              style={{ borderColor: '#E8E4DE' }}
            >
              <FileText className="w-8 h-8 opacity-30" style={{ color: '#8E8882' }} />
              <p className="text-sm" style={{ color: '#B0A89E' }}>검수할 초안을 선택하세요</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
