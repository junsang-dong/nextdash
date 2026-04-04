# NXPAI MVP — NextPlatform AI Agent Edition

**AI 기반 자동화 블로그 플랫폼 (EmDash CMS)**

토픽 수집 → 콘텐츠 생성 → 리뷰 → 발행 → 소셜 배포까지 완전 자동화

---

## 주요 기능

| 기능 | 상태 | 설명 |
|------|------|------|
| TopicCollectorAgent | ✅ 구현 완료 | ProductHunt, HackerNews, GitHub, Reddit, 한국 IT 뉴스 수집 |
| TopicScoringAgent | ✅ 구현 완료 | Claude Haiku로 관련성/신규성/트렌드 점수 산출 |
| ContentWriterAgent | ✅ API 연동 완료 | Claude Sonnet 3.5로 한국어 블로그 포스트 자동 생성 |
| ReviewAgent | 🔲 스켈레톤 | AI 품질 검토 (자동 승인/수정 요청) |
| PublishAgent | 🔲 스켈레톤 | EmDash CMS 발행 연동 |
| DistributionAgent | 🔲 스켈레톤 | Twitter, LinkedIn, Slack, Email 배포 |
| 관리 대시보드 | ✅ 구현 완료 | React-Vite 기반 모니터링 UI (Claude Chat Mode 테마) |

---

## 프로젝트 구조

```
nxpai/
├── agents/
│   ├── topic-collector.ts     # ✅ TopicCollectorAgent 완전 구현
│   └── agents.ts              # TopicScorer, ContentWriter, Reviewer, Publisher, Distributor
│
├── api/
│   └── index.ts               # Express REST API 서버 (포트 5161)
│
├── db/
│   └── client.ts              # Kysely + SQLite 클라이언트 & 스키마 정의
│
├── lib/
│   ├── logger.ts              # Pino 로거
│   └── sources/               # 데이터 소스 클라이언트
│
├── dashboard/                 # React-Vite 관리 대시보드 (포트 5173)
│   └── src/
│       ├── App.tsx
│       ├── components/
│       │   ├── PostWriter.tsx     # AI 포스트 작성 화면
│       │   ├── PostList.tsx       # 포스트 목록 화면
│       │   ├── ContentReview.tsx  # 콘텐츠 검수
│       │   ├── PipelineStatus.tsx # 파이프라인 모니터링
│       │   ├── TopicMonitor.tsx   # 토픽 현황
│       │   └── CostDashboard.tsx  # LLM 비용 추적
│       └── lib/
│           └── api.ts             # API 클라이언트 (axios)
│
├── scripts/
│   ├── db-init.ts             # 데이터베이스 초기화
│   └── agent-execute.ts       # 에이전트 수동 실행
│
├── data/
│   └── nxpai.db               # SQLite 데이터베이스 (자동 생성)
│
├── nxpai.yaml                 # 프로젝트 매니페스트
└── .env.local                 # 환경변수 (git 제외)
```

---

## 빠른 시작

### 1. 설치

```bash
git clone https://github.com/junsang-dong/nextemdash-mvp.git
cd nextemdash-mvp

# 루트 의존성 설치 + DB 초기화
npm install
node scripts/db-init.ts

# 대시보드 의존성 설치
cd dashboard && npm install && cd ..
```

### 2. 환경변수 설정

```bash
cp .env.example .env.local
```

`.env.local`에서 다음 키를 설정합니다:

```env
ANTHROPIC_API_KEY=sk-ant-...   # 필수 (콘텐츠 생성)
API_SECRET_KEY=nxpai-secret-key-test   # API 인증 키
PORT=5161                              # API 서버 포트
```

### 3. 서버 실행

```bash
# 터미널 1: API 서버
npm run dev:api
# → http://localhost:5161

# 터미널 2: 대시보드
npm run dev:dashboard
# → http://localhost:5173
```

---

## 대시보드 사용법

브라우저에서 `http://localhost:5173`을 열면 관리 대시보드가 실행됩니다.

### AI 포스트 작성 (✍️)

1. 블로그 제목 입력 (예: "Claude 3.5 vs GPT-4o 성능 비교")
2. 카테고리 선택 (AI / Cloud / DevTools / Frontend / Backend 등)
3. 배경 설명 입력 (선택사항)
4. **"AI 포스트 생성"** 클릭
5. Claude 3.5 Sonnet이 한국어 블로그 포스트 자동 작성 (800–1200 단어)
6. 생성된 포스트는 "초안" 상태로 자동 저장

### 포스트 목록 (📄)

- **초안 탭**: 생성된 초안 목록 (상태별 필터: 초안/검토됨/승인됨/발행됨)
- **발행됨 탭**: 발행 완료된 포스트 목록
- 포스트 카드 클릭 → 상세 슬라이드 패널
- **"발행하기"** 버튼으로 즉시 발행 가능

### 콘텐츠 검수 (👁️)

- AI 생성 초안 목록에서 선택
- 검수 점수 확인 및 승인/수정 요청/거절

### 파이프라인 상태 (⚙️)

- 6개 에이전트 상태 카드 (완료/실패/실행 중/대기)
- **"실행"** 버튼으로 에이전트 수동 트리거

### 비용 대시보드 (💰)

- 일간/주간/월간 LLM API 비용 추적
- 제공자별 비용 내역 (Claude, GPT, Gemini, Perplexity)
- 월간 예산 $200 대비 사용률 시각화

---

## API 엔드포인트

모든 요청에 `Authorization: Bearer <API_SECRET_KEY>` 헤더 필요

### 포스트 관련

```bash
# AI로 포스트 자동 생성
POST /api/posts/generate
{ "title": "...", "description": "...", "category": "AI" }

# 발행된 포스트 목록
GET /api/posts

# 모든 상태의 초안 목록
GET /api/posts/drafts/all

# 초안 발행
POST /api/posts/:id/publish
```

### 토픽 관련

```bash
GET  /api/topics             # 목록 조회 (?status=queued)
POST /api/topics             # 수동 추가
GET  /api/topics/:id         # 상세 조회
DELETE /api/topics/:id       # 삭제
```

### 초안 관련

```bash
GET   /api/drafts            # 초안 목록 (?status=draft)
GET   /api/drafts/:id        # 상세 조회
PATCH /api/drafts/:id/review # 승인/수정 요청/거절
```

### 에이전트 & 모니터링

```bash
GET  /api/agents/status             # 전체 에이전트 상태
POST /api/agents/:agentId/execute   # 에이전트 수동 실행
GET  /api/agents/executions         # 실행 로그
GET  /api/costs/summary?period=month # 비용 요약
```

---

## 데이터베이스 스키마

```
topics          — 수집된 외부 토픽
topic_scores    — 토픽 평가 점수 (관련성/신규성/트렌드)
posts_draft     — 작성 중인 초안 포스트
posts           — 발행된 포스트
post_metadata   — SEO 메타데이터 (키워드, 태그, 읽기 시간)
agent_executions — 에이전트 실행 이력
cost_log        — LLM API 비용 기록
distributions   — 소셜 채널 배포 이력
```

---

## npm Scripts

```bash
# 개발
npm run dev:api         # API 서버 (tsx watch)
npm run dev:dashboard   # 대시보드 (Vite dev server)

# DB
npm run db:init         # 데이터베이스 초기화
npm run db:reset        # DB 초기화 (데이터 삭제 후 재생성)
npm run db:cli          # SQLite CLI 접속

# 에이전트 수동 실행
npm run agent:topic-collector   # 토픽 수집
npm run agent:topic-scorer      # 토픽 평가
npm run agent:content-writer    # 콘텐츠 생성
npm run agent:reviewer          # 리뷰
npm run agent:publisher         # 발행
npm run agent:distributor       # 소셜 배포

# 모니터링
npm run logs     # 실시간 로그 (tail -f)
npm run status   # 파이프라인 상태 요약
npm run costs    # 비용 조회
```

---

## 기술 스택

| 영역 | 기술 |
|------|------|
| 런타임 | Node.js 18+ / TypeScript |
| API 서버 | Express.js |
| 데이터베이스 | SQLite + Kysely ORM |
| AI | Anthropic Claude API (Haiku, Sonnet 3.5) |
| 대시보드 | React 18 + Vite + Tailwind CSS (CDN) |
| 폰트 | Pretendard Variable |
| 로깅 | Pino / Winston |
| 배포 | Vercel (예정) |

---

## 구현 로드맵

- [x] Phase 1 — Foundation: 프로젝트 구조, DB 스키마, Express API
- [x] Phase 2 — Topic Collection: TopicCollectorAgent (ProductHunt, HackerNews, GitHub)
- [x] Phase 3 — Content Generation: ContentWriterAgent API (Claude Sonnet 3.5)
- [x] Phase 6 — Dashboard: React-Vite 관리 UI (Claude Chat Mode 디자인 테마)
- [ ] Phase 3 — TopicScoringAgent 파이프라인 연동
- [ ] Phase 4 — ReviewAgent, PublishAgent (EmDash CMS)
- [ ] Phase 5 — DistributionAgent (Twitter, LinkedIn, Slack)
- [ ] Phase 7 — E2E 테스트 & Vercel 배포

---

## 환경변수 목록

| 변수 | 필수 | 설명 |
|------|------|------|
| `ANTHROPIC_API_KEY` | ✅ | Claude API 키 |
| `API_SECRET_KEY` | ✅ | API 인증 키 |
| `PORT` | — | API 서버 포트 (기본: 3000) |
| `GITHUB_TOKEN` | — | GitHub Trending 수집용 |
| `PRODUCTHUNT_API_KEY` | — | ProductHunt 수집용 |
| `TWITTER_BEARER_TOKEN` | — | Twitter 배포용 |
| `LINKEDIN_ACCESS_TOKEN` | — | LinkedIn 배포용 |
| `SLACK_BOT_TOKEN` | — | Slack 배포용 |
| `SENDGRID_API_KEY` | — | 이메일 뉴스레터용 |

---

**Made by Junsang Dong (NextPlatform)**  
**Last Updated: 2026-04-04**
