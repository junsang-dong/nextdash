import React, { useEffect, useState } from 'react';
import { agentsAPI, AgentStatus } from '../lib/api';
import { Play, CheckCircle2, AlertCircle, Clock, Pause } from 'lucide-react';

const AGENT_META: Record<string, { label: string; desc: string; icon: string }> = {
  'topic-collector': { label: 'Topic Collector', desc: '외부 소스에서 토픽 수집', icon: '🔍' },
  'topic-scorer':    { label: 'Topic Scorer',    desc: '토픽 평가 및 점수 부여',  icon: '⭐' },
  'content-writer':  { label: 'Content Writer',  desc: 'AI 콘텐츠 자동 생성',    icon: '✍️' },
  'reviewer':        { label: 'Reviewer',         desc: '콘텐츠 품질 검토',        icon: '👁️' },
  'publisher':       { label: 'Publisher',        desc: 'EmDash CMS에 발행',      icon: '📢' },
  'distributor':     { label: 'Distributor',      desc: '소셜 채널 배포',          icon: '📱' },
};

const STATUS_STYLE: Record<string, { bg: string; border: string; dot: string; label: string }> = {
  success: { bg: '#EFF7F2', border: '#C0DDD0', dot: '#3B7A57', label: '완료' },
  failed:  { bg: '#FBF0F0', border: '#E8C8C8', dot: '#A03838', label: '실패' },
  running: { bg: '#EFF4FB', border: '#BCCFE8', dot: '#2A5FAC', label: '실행 중' },
  unknown: { bg: '#F5F2EE', border: '#E8E4DE', dot: '#B0A89E', label: '대기' },
};

export function PipelineStatus() {
  const [agents, setAgents]       = useState<AgentStatus[]>([]);
  const [loading, setLoading]     = useState(true);
  const [executing, setExecuting] = useState<string | null>(null);

  useEffect(() => { fetchStatus(); }, []);

  const fetchStatus = async () => {
    try {
      const res = await agentsAPI.getStatus();
      setAgents(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const executeAgent = async (agentName: string) => {
    setExecuting(agentName);
    try {
      await agentsAPI.executeAgent(agentName);
      setTimeout(fetchStatus, 1200);
    } catch (e) { console.error(e); }
    finally { setExecuting(null); }
  };

  const StatusIcon = ({ status }: { status: string }) => {
    if (status === 'success') return <CheckCircle2 className="w-4 h-4" style={{ color: '#3B7A57' }} />;
    if (status === 'failed')  return <AlertCircle  className="w-4 h-4" style={{ color: '#A03838' }} />;
    if (status === 'running') return <Clock         className="w-4 h-4 animate-spin" style={{ color: '#2A5FAC' }} />;
    return <Pause className="w-4 h-4" style={{ color: '#B0A89E' }} />;
  };

  if (loading) return (
    <div className="py-16 text-center text-sm" style={{ color: '#B0A89E' }}>에이전트 상태 로딩 중...</div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold" style={{ color: '#1A1816' }}>파이프라인 상태</h2>
        <p className="text-sm mt-0.5" style={{ color: '#8E8882' }}>에이전트를 수동으로 실행하거나 상태를 확인합니다.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {agents.map(agent => {
          const meta = AGENT_META[agent.agentName] || { label: agent.agentName, desc: '', icon: '🤖' };
          const st   = STATUS_STYLE[agent.status] || STATUS_STYLE.unknown;
          const isRunning = executing === agent.agentName;

          return (
            <div
              key={agent.agentName}
              className="card flex flex-col gap-3 p-4 rounded-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg leading-none">{meta.icon}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: '#1A1816' }}>{meta.label}</p>
                    <p className="text-xs truncate mt-0.5" style={{ color: '#8E8882' }}>{meta.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span
                    className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                    style={{ background: st.bg, color: st.dot, border: `1px solid ${st.border}` }}
                  >
                    {st.label}
                  </span>
                  <StatusIcon status={agent.status} />
                </div>
              </div>

              {agent.lastExecuted && (
                <p className="text-[10px]" style={{ color: '#B0A89E' }}>
                  마지막 실행: {new Date(agent.lastExecuted).toLocaleString('ko-KR')}
                </p>
              )}

              <button
                onClick={() => executeAgent(agent.agentName)}
                disabled={isRunning}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors duration-150"
                style={isRunning
                  ? { background: '#E8A088', color: '#fff', cursor: 'not-allowed' }
                  : { background: '#C96442', color: '#fff' }
                }
                onMouseEnter={e => { if (!isRunning) (e.currentTarget as HTMLButtonElement).style.background = '#B55A39'; }}
                onMouseLeave={e => { if (!isRunning) (e.currentTarget as HTMLButtonElement).style.background = '#C96442'; }}
              >
                <Play className="w-3 h-3" />
                {isRunning ? '실행 중...' : '실행'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
