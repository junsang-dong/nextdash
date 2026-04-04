import React, { useState } from 'react';
import { PipelineStatus } from './components/PipelineStatus';
import { TopicMonitor } from './components/TopicMonitor';
import { ContentReview } from './components/ContentReview';
import { CostDashboard } from './components/CostDashboard';
import { PostWriter } from './components/PostWriter';
import { PostList } from './components/PostList';
import { Menu, X } from 'lucide-react';

type Tab = 'pipeline' | 'topics' | 'review' | 'costs' | 'writer' | 'posts';

const tabs: Array<{ id: Tab; label: string; icon: string; group: string }> = [
  { id: 'writer', label: 'AI 포스트 작성', icon: '✍️', group: '콘텐츠' },
  { id: 'posts',  label: '포스트 목록',    icon: '📄', group: '콘텐츠' },
  { id: 'review', label: '콘텐츠 검수',   icon: '👁️', group: '콘텐츠' },
  { id: 'topics', label: '토픽 모니터',   icon: '📋', group: '자동화' },
  { id: 'pipeline', label: '파이프라인',  icon: '⚙️', group: '자동화' },
  { id: 'costs',  label: '비용 대시보드', icon: '💰', group: '모니터링' },
];

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('writer');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const renderContent = () => {
    switch (activeTab) {
      case 'writer':   return <PostWriter />;
      case 'posts':    return <PostList />;
      case 'pipeline': return <PipelineStatus />;
      case 'topics':   return <TopicMonitor />;
      case 'review':   return <ContentReview />;
      case 'costs':    return <CostDashboard />;
      default:         return null;
    }
  };

  const currentTab = tabs.find(t => t.id === activeTab);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#F5F2EE' }}>

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside
        className={`${sidebarOpen ? 'w-56' : 'w-0'} flex-shrink-0 flex flex-col overflow-hidden transition-[width] duration-300 ease-in-out`}
        style={{ background: '#252220' }}
      >
        {/* Logo */}
        <div className="px-5 pt-6 pb-4 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
              style={{ background: '#C96442', color: '#fff' }}
            >
              N
            </div>
            <div>
              <p className="text-white text-sm font-semibold leading-none tracking-tight">NXPAI</p>
              <p className="text-xs mt-0.5" style={{ color: '#8E8882' }}>AI 자동화 블로그</p>
            </div>
          </div>
        </div>

        <div className="flex-shrink-0 mx-4 mb-3" style={{ height: '1px', background: '#352F2C' }} />

        {/* Nav */}
        <nav className="flex-1 px-3 pb-4 overflow-y-auto sidebar-scroll">
          {tabs.map((tab, idx) => {
            const showGroup = idx === 0 || tabs[idx - 1].group !== tab.group;
            const isActive = activeTab === tab.id;
            return (
              <React.Fragment key={tab.id}>
                {showGroup && (
                  <p
                    className="text-[10px] font-semibold uppercase tracking-widest px-2 pt-4 pb-1.5"
                    style={{ color: '#5C5650' }}
                  >
                    {tab.group}
                  </p>
                )}
                <button
                  onClick={() => setActiveTab(tab.id)}
                  className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-lg mb-0.5 transition-colors duration-150"
                  style={
                    isActive
                      ? { background: '#3A3633', color: '#FFFFFF' }
                      : { color: '#A09890' }
                  }
                  onMouseEnter={e => {
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = '#302D2B';
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = '#E8E4DE';
                  }}
                  onMouseLeave={e => {
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = '#A09890';
                  }}
                >
                  <span className="text-sm leading-none">{tab.icon}</span>
                  <span className="text-sm font-medium leading-none">{tab.label}</span>
                  {isActive && (
                    <span
                      className="ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: '#C96442' }}
                    />
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="flex-shrink-0 mx-3 mb-4 p-3 rounded-lg" style={{ background: '#302D2B' }}>
          <p className="text-[10px] font-medium mb-1" style={{ color: '#5C5650' }}>API 서버</p>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" />
            <p className="text-xs font-mono" style={{ color: '#8E8882' }}>localhost:5161</p>
          </div>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header */}
        <header
          className="flex-shrink-0 flex items-center justify-between px-5 py-3 border-b"
          style={{ background: '#FDFCFB', borderColor: '#E8E4DE' }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
              style={{ color: '#8E8882' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#F0EDE8')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              {sidebarOpen
                ? <X className="w-4 h-4" />
                : <Menu className="w-4 h-4" />
              }
            </button>
            <div className="flex items-center gap-2">
              {currentTab && (
                <span className="text-base leading-none">{currentTab.icon}</span>
              )}
              <h1 className="text-sm font-semibold" style={{ color: '#1A1816' }}>
                {currentTab?.label}
              </h1>
            </div>
          </div>

          <time className="text-xs" style={{ color: '#B0A89E' }}>
            {new Date().toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric',
              weekday: 'short', hour: '2-digit', minute: '2-digit'
            })}
          </time>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto">
          <div className="max-w-5xl mx-auto px-6 py-6">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
