import React, { useState } from 'react';
import { postsAPI, GenerateResult } from '../lib/api';
import { Sparkles, BookOpen, Tag, CheckCircle, AlertCircle, Loader } from 'lucide-react';

const CATEGORIES = ['AI', 'Cloud', 'DevTools', 'Frontend', 'Backend', 'Infrastructure', 'Other'];

export function PostWriter() {
  const [title, setTitle]           = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory]     = useState('AI');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [result, setResult]         = useState<GenerateResult | null>(null);

  const handleGenerate = async () => {
    if (!title.trim()) { setError('제목을 입력해주세요.'); return; }
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await postsAPI.generatePost({ title, description, category });
      setResult(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.response?.data?.error || '생성에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null); setError(null); setTitle(''); setDescription(''); setCategory('AI');
  };

  /* ── Result view ────────────────────────────────────────────── */
  if (result) {
    return (
      <div className="space-y-5 max-w-3xl">

        {/* Success banner */}
        <div
          className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{ background: '#EFF7F2', border: '1px solid #C0DDD0' }}
        >
          <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#3B7A57' }} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold" style={{ color: '#2D5E42' }}>초안 저장 완료</p>
            <p className="text-xs mt-0.5" style={{ color: '#5C9E7A' }}>
              ID: <span className="font-mono">{result.draftId}</span>
              {' · '}비용: <span className="font-medium">${result.costUsd}</span>
              {' · '}토큰: <span className="font-medium">{(result.inputTokens + result.outputTokens).toLocaleString()}</span>
            </p>
          </div>
          <button onClick={handleReset} className="btn-secondary px-3 py-1.5 text-xs whitespace-nowrap">
            새 포스트 작성
          </button>
        </div>

        {/* Preview card */}
        <div className="card overflow-hidden">
          <div
            className="flex items-center gap-2 px-5 py-3 border-b"
            style={{ background: '#FDFCFB', borderColor: '#E8E4DE' }}
          >
            <BookOpen className="w-4 h-4" style={{ color: '#8E8882' }} />
            <span className="text-sm font-medium" style={{ color: '#5C5650' }}>생성된 포스트 미리보기</span>
          </div>

          <div className="px-6 py-5 space-y-4">
            <h1 className="text-xl font-bold leading-snug" style={{ color: '#1A1816' }}>
              {result.title}
            </h1>

            {result.excerpt && (
              <p
                className="text-sm leading-relaxed pl-4 italic"
                style={{ color: '#5C5650', borderLeft: '3px solid #E8CCBF' }}
              >
                {result.excerpt}
              </p>
            )}

            {result.tags?.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="w-3.5 h-3.5" style={{ color: '#B0A89E' }} />
                {result.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 text-xs font-medium rounded-full"
                    style={{ background: '#FBF3F0', color: '#C96442', border: '1px solid #E8CCBF' }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <hr style={{ borderColor: '#E8E4DE' }} />

            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed" style={{ color: '#2E2B28' }}>
              {result.content}
            </pre>
          </div>
        </div>

        <p className="text-xs text-center" style={{ color: '#B0A89E' }}>
          콘텐츠 검수 탭에서 초안을 검토하고 발행할 수 있습니다.
        </p>
      </div>
    );
  }

  /* ── Form view ──────────────────────────────────────────────── */
  return (
    <div className="space-y-5 max-w-2xl">

      {/* Page header */}
      <div>
        <h2 className="text-xl font-bold" style={{ color: '#1A1816' }}>AI 포스트 작성</h2>
        <p className="text-sm mt-1" style={{ color: '#8E8882' }}>
          주제와 카테고리를 입력하면 Claude가 한국어 블로그 포스트를 자동으로 작성합니다.
        </p>
      </div>

      {/* Form card */}
      <div className="card px-6 py-5 space-y-5">

        {/* Title */}
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: '#1A1816' }}>
            블로그 제목 <span style={{ color: '#C96442' }}>*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="예: Claude 3.5 Sonnet vs GPT-4o 성능 비교"
            className="input-field w-full px-3.5 py-2.5 text-sm"
            disabled={loading}
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: '#1A1816' }}>
            카테고리
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                disabled={loading}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors duration-150"
                style={
                  category === cat
                    ? { background: '#1A1816', borderColor: '#1A1816', color: '#FFFFFF' }
                    : { background: '#FDFCFB', borderColor: '#D8D3CC', color: '#5C5650' }
                }
                onMouseEnter={e => {
                  if (category !== cat) {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = '#C96442';
                    (e.currentTarget as HTMLButtonElement).style.color = '#C96442';
                  }
                }}
                onMouseLeave={e => {
                  if (category !== cat) {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = '#D8D3CC';
                    (e.currentTarget as HTMLButtonElement).style.color = '#5C5650';
                  }
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: '#1A1816' }}>
            배경 설명{' '}
            <span className="text-xs font-normal" style={{ color: '#B0A89E' }}>(선택사항)</span>
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="포스트에 포함할 핵심 내용이나 관점을 간략히 설명해주세요..."
            className="input-field w-full px-3.5 py-2.5 text-sm resize-none"
            rows={3}
            disabled={loading}
          />
        </div>

        {/* Error */}
        {error && (
          <div
            className="flex items-start gap-2.5 px-4 py-3 rounded-xl"
            style={{ background: '#FBF0F0', border: '1px solid #E8C8C8' }}
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#A03838' }} />
            <p className="text-sm" style={{ color: '#A03838' }}>{error}</p>
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleGenerate}
          disabled={loading || !title.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl transition-colors duration-150"
          style={
            loading || !title.trim()
              ? { background: '#E8A088', color: '#fff', cursor: 'not-allowed' }
              : { background: '#C96442', color: '#fff' }
          }
          onMouseEnter={e => {
            if (!loading && title.trim())
              (e.currentTarget as HTMLButtonElement).style.background = '#B55A39';
          }}
          onMouseLeave={e => {
            if (!loading && title.trim())
              (e.currentTarget as HTMLButtonElement).style.background = '#C96442';
          }}
        >
          {loading
            ? <><Loader className="w-4 h-4 animate-spin" /> Claude가 포스트를 작성 중입니다...</>
            : <><Sparkles className="w-4 h-4" /> AI 포스트 생성</>
          }
        </button>

        {loading && (
          <p className="text-center text-xs" style={{ color: '#B0A89E' }}>
            보통 15–30초 정도 소요됩니다.
          </p>
        )}
      </div>

      {/* Info card */}
      <div
        className="px-5 py-4 rounded-xl text-sm"
        style={{ background: '#FBF3F0', border: '1px solid #E8CCBF' }}
      >
        <p className="font-semibold mb-2" style={{ color: '#1A1816' }}>생성 프로세스</p>
        <ol className="space-y-1 list-decimal list-inside" style={{ color: '#8E6040' }}>
          <li>Claude 3.5 Sonnet으로 한국어 포스트 생성 (800–1200 단어)</li>
          <li>포스트는 자동으로 &ldquo;초안&rdquo; 상태로 저장</li>
          <li>콘텐츠 검수 탭에서 검토 후 승인하면 발행 가능</li>
        </ol>
      </div>
    </div>
  );
}
