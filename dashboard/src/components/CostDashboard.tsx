import React, { useEffect, useState } from 'react';
import { costsAPI, CostSummary } from '../lib/api';
import { TrendingUp, DollarSign } from 'lucide-react';

const PROVIDER_ICONS: Record<string, string> = {
  claude: '🤖', gpt: '🔶', gemini: '✨', perplexity: '🔍'
};

const PERIOD_LABELS: Record<string, string> = { day: '일간', week: '주간', month: '월간' };
const BUDGET = 200;

export function CostDashboard() {
  const [costs, setCosts]   = useState<CostSummary | null>(null);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchCosts(); }, [period]);

  const fetchCosts = async () => {
    try {
      setLoading(true);
      const res = await costsAPI.getSummary(period);
      setCosts(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const usagePct = costs ? Math.min((costs.totalCost / BUDGET) * 100, 100) : 0;
  const isWarning = usagePct > 80;

  if (loading) return (
    <div className="py-16 text-center text-sm" style={{ color: '#B0A89E' }}>비용 데이터 로딩 중...</div>
  );

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: '#1A1816' }}>비용 대시보드</h2>
          <p className="text-sm mt-0.5" style={{ color: '#8E8882' }}>LLM API 사용 비용을 추적합니다.</p>
        </div>

        <div
          className="flex rounded-xl p-1 gap-1"
          style={{ background: '#F0EDE8', border: '1px solid #E8E4DE' }}
        >
          {(['day', 'week', 'month'] as const).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
              style={period === p
                ? { background: '#FFFFFF', color: '#1A1816', boxShadow: '0 1px 3px rgba(26,24,22,0.1)' }
                : { color: '#8E8882' }
              }
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {costs && (
        <div className="space-y-3">
          {/* Budget overview */}
          <div
            className="card rounded-xl p-5"
            style={isWarning
              ? { background: '#FBF0F0', borderColor: '#E8C8C8' }
              : { background: '#FDFCFB' }
            }
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: '#8E8882' }}>
                  {PERIOD_LABELS[period]} 총 비용
                </p>
                <p className="text-3xl font-bold" style={{ color: '#1A1816' }}>
                  ${costs.totalCost.toFixed(2)}
                </p>
                <p className="text-xs mt-1" style={{ color: '#B0A89E' }}>
                  월간 예산 ${BUDGET.toFixed(2)} 기준
                </p>
                {isWarning && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <TrendingUp className="w-3.5 h-3.5" style={{ color: '#A03838' }} />
                    <p className="text-xs font-medium" style={{ color: '#A03838' }}>
                      예산의 80%를 초과했습니다
                    </p>
                  </div>
                )}
              </div>
              <div
                className="flex flex-col items-center justify-center w-16 h-16 rounded-full"
                style={{
                  background: isWarning ? '#FBF0F0' : '#EFF7F2',
                  border: `2px solid ${isWarning ? '#E8C8C8' : '#C0DDD0'}`
                }}
              >
                <p className="text-lg font-bold leading-none" style={{ color: isWarning ? '#A03838' : '#3B7A57' }}>
                  {usagePct.toFixed(0)}
                </p>
                <p className="text-[9px] font-medium" style={{ color: isWarning ? '#A03838' : '#3B7A57' }}>%</p>
              </div>
            </div>

            {/* Bar */}
            <div className="h-2 rounded-full overflow-hidden" style={{ background: '#E8E4DE' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${usagePct}%`,
                  background: isWarning ? '#A03838' : '#3B7A57'
                }}
              />
            </div>
          </div>

          {/* By Provider */}
          <div className="card rounded-xl p-5">
            <p className="text-sm font-semibold mb-4" style={{ color: '#1A1816' }}>LLM 제공자별 비용</p>
            {costs.byProvider?.length > 0 ? (
              <div className="space-y-3">
                {costs.byProvider.map(p => {
                  const pct = costs.totalCost > 0
                    ? (Number(p.totalCost) / costs.totalCost) * 100
                    : 0;
                  return (
                    <div key={p.llm_provider}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-base leading-none">{PROVIDER_ICONS[p.llm_provider] || '💰'}</span>
                          <span className="text-sm font-medium capitalize" style={{ color: '#1A1816' }}>
                            {p.llm_provider}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold" style={{ color: '#1A1816' }}>
                            ${Number(p.totalCost).toFixed(4)}
                          </span>
                          <span className="text-xs ml-1.5" style={{ color: '#B0A89E' }}>
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#F0EDE8' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: '#C96442' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center">
                <DollarSign className="w-8 h-8 mx-auto mb-2 opacity-30" style={{ color: '#8E8882' }} />
                <p className="text-sm" style={{ color: '#B0A89E' }}>비용 데이터가 없습니다</p>
              </div>
            )}
          </div>

          {/* Period */}
          <p className="text-xs text-center" style={{ color: '#B0A89E' }}>
            {new Date(costs.startDate).toLocaleDateString('ko-KR')} –{' '}
            {new Date(costs.endDate).toLocaleDateString('ko-KR')}
          </p>
        </div>
      )}
    </div>
  );
}
