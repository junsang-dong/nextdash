# NextDash

> **AI-powered automated blogging system on EmDash CMS**  
> An open-source project by [NextPlatform](https://nextplatform.net)

[![GitHub release](https://img.shields.io/github/v/release/junsang-dong/nextdash?include_prereleases)](https://github.com/junsang-dong/nextdash/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org)
[![Status](https://img.shields.io/badge/Status-Alpha-orange)](./ROADMAP.md)

---

## NextDash란?

**NextDash**는 EmDash CMS 위에서 동작하는 **완전 자동화 블로그 포스팅 시스템**입니다.

**토픽 수집 → 콘텐츠 생성 → 리뷰 → 발행 → SNS 배포**까지 AI 에이전트가 자동으로 처리합니다.

```
┌─────────────────────────────────────────────┐
│  AUTOMATED CONTENT PIPELINE                 │
├─────────────────────────────────────────────┤
│                                             │
│  1️⃣  Topic Collection (매시간)              │
│      → ProductHunt, HackerNews, GitHub      │
│                                             │
│  2️⃣  Topic Scoring (자동)                   │
│      → Claude API로 관련성 평가              │
│                                             │
│  3️⃣  Content Generation (Claude 3.5)        │
│      → 800-1200 단어 한국어 블로그 포스트   │
│                                             │
│  4️⃣  Quality Review (자동)                  │
│      → 가독성, 톤, SEO 검사                 │
│                                             │
│  5️⃣  Publishing (EmDash CMS)               │
│      → 자동 발행 및 인덱싱                  │
│                                             │
│  6️⃣  Distribution (자동)                    │
│      → Twitter, LinkedIn, Slack, Email      │
│                                             │
└─────────────────────────────────────────────┘
```

### 핵심 가치

| 기존 방식 | NextDash |
|---------|----------|
| 매주 **140분** 소요 | **7분** 소요 (20배 빠름) |
| 수동 토픽 조사 | 자동 수집 |
| 직접 글 작성 | Claude AI가 생성 |
| 수동 SEO 최적화 | 자동 검사 |
| 수동 SNS 공유 | 자동 배포 |

---

## 빠른 시작

### 요구 사항

- Node.js >= 18.0.0
- npm >= 9.0.0
- ANTHROPIC_API_KEY (Claude API)

### 5분 안에 시작하기

```bash
# 1. 저장소 클론
git clone https://github.com/junsang-dong/nextdash.git
cd nextdash

# 2. 전체 설정 (의존성 설치 + DB 초기화)
npm run setup

# 3. API 키 설정
cp .env.example .env.local
nano .env.local
# ANTHROPIC_API_KEY=sk-ant-... 입력

# 4. API 서버 시작
npm run dev:api        # → http://localhost:5161

# 5. 다른 터미널에서 대시보드 실행
npm run dev:dashboard  # → http://localhost:5173
```

---

## 대시보드 사용법

브라우저에서 `http://localhost:5173`을 열면 관리 대시보드가 실행됩니다.

### ✍️ AI 포스트 작성

1. 블로그 제목 입력 (예: "Claude 3.5 vs GPT-4o 성능 비교")
2. 카테고리 선택 (AI / Cloud / DevTools / Frontend / Backend 등)
3. 배경 설명 입력 (선택사항)
4. **"AI 포스트 생성"** 클릭 → Claude 3.5 Sonnet이 자동 작성 (15–30초)
5. 생성된 포스트는 "초안" 상태로 자동 저장

### 📄 포스트 목록

- **초안 탭** — 생성된 초안 목록 (상태별 필터)
- **발행됨 탭** — 발행 완료된 포스트 목록
- 카드 클릭 → 슬라이드인 상세 패널
- **"발행하기"** 버튼으로 즉시 발행

### 👁️ 콘텐츠 검수

- 초안 선택 → 검수 점수 확인
- 승인 / 수정 요청 / 거절

### ⚙️ 파이프라인 상태

- 6개 에이전트 상태 실시간 모니터링
- 에이전트 수동 실행 버튼

### 💰 비용 대시보드

- 일간/주간/월간 LLM API 비용 추적
- 제공자별 비용 내역
- 월간 예산 $200 대비 사용률

---

## 프로젝트 구조

```
nextdash/
├── agents/                          # AI 에이전트 (6개)
│   ├── topic-collector.ts           # ✅ 토픽 수집 (완전 구현)
│   └── agents.ts                    # TopicScorer, ContentWriter 등
│
├── api/
│   └── index.ts                     # Express REST API (포트 5161)
│
├── db/
│   └── client.ts                    # Kysely ORM + SQLite 스키마
│
├── lib/
│   ├── logger.ts                    # 구조화된 로깅 (Pino)
│   └── sources/                     # 5개 데이터 소스 클라이언트
│
├── dashboard/                       # React-Vite 관리 UI (포트 5173)
│   └── src/
│       ├── App.tsx
│       └── components/
│           ├── PostWriter.tsx       # AI 포스트 작성 화면
│           ├── PostList.tsx         # 포스트 목록 화면
│           ├── ContentReview.tsx    # 콘텐츠 검수
│           ├── PipelineStatus.tsx   # 파이프라인 모니터링
│           ├── TopicMonitor.tsx     # 토픽 현황
│           └── CostDashboard.tsx    # LLM 비용 추적
│
├── .github/
│   ├── CONTRIBUTING.md              # 기여 가이드
│   ├── CODE_OF_CONDUCT.md           # 행동 강령
│   ├── PULL_REQUEST_TEMPLATE.md     # PR 템플릿
│   ├── ISSUE_TEMPLATE/              # 이슈 템플릿
│   └── workflows/                   # CI/CD (GitHub Actions)
│
├── scripts/
│   ├── db-init.ts                   # 데이터베이스 초기화
│   └── agent-execute.ts             # 에이전트 수동 실행
│
├── nxpai.yaml                       # 프로젝트 매니페스트
├── ROADMAP.md                       # 개발 로드맵
├── LICENSE                          # MIT License
└── .env.example                     # 환경변수 템플릿
```

---

## 핵심 문서

| 문서 | 설명 |
|------|------|
| **[ROADMAP.md](./ROADMAP.md)** | 개발 로드맵 및 진행 상황 |
| **[CONTRIBUTING.md](./.github/CONTRIBUTING.md)** | 기여 가이드 |
| **[CODE_OF_CONDUCT.md](./.github/CODE_OF_CONDUCT.md)** | 커뮤니티 행동 강령 |
| **[nxpai.yaml](./nxpai.yaml)** | 전체 시스템 매니페스트 |

---

## 6개 AI 에이전트

| 에이전트 | 상태 | 역할 |
|---------|------|------|
| TopicCollectorAgent | ✅ 구현 완료 | ProductHunt, HackerNews, GitHub, Reddit, 한국 IT 수집 |
| TopicScoringAgent | ✅ 구현 완료 | Claude Haiku로 관련성/신규성/트렌드 점수 산출 |
| ContentWriterAgent | ✅ API 구현 | Claude Sonnet 3.5로 한국어 포스트 생성 (대시보드 연동) |
| ReviewAgent | 🔲 스켈레톤 | 자동 품질 검사 (가독성, 톤, SEO) |
| PublishAgent | 🔲 스켈레톤 | EmDash CMS 자동 발행 |
| DistributionAgent | 🔲 스켈레톤 | Twitter, LinkedIn, Slack, Email 배포 |

---

## REST API

모든 엔드포인트는 `Authorization: Bearer <API_SECRET_KEY>` 헤더 필수

```bash
# 포스트 생성 (Claude AI)
POST /api/posts/generate
{ "title": "...", "description": "...", "category": "AI" }

# 발행된 포스트 목록
GET /api/posts

# 모든 초안 목록
GET /api/posts/drafts/all

# 초안 발행
POST /api/posts/:id/publish

# 토픽 관련
GET    /api/topics
POST   /api/topics
DELETE /api/topics/:id

# 초안 관련
GET   /api/drafts
PATCH /api/drafts/:id/review  # approve | revise | reject

# 에이전트
GET  /api/agents/status
POST /api/agents/:agentId/execute
GET  /api/agents/executions

# 비용 추적
GET /api/costs/summary?period=month
```

---

## npm Scripts

```bash
# 설정
npm run setup              # 전체 초기화 (install + db:init)
npm run db:init            # DB 초기화
npm run db:reset           # DB 삭제 후 재생성

# 개발
npm run dev:api            # API 서버 (tsx watch, localhost:5161)
npm run dev:dashboard      # 대시보드 (Vite, localhost:5173)

# 에이전트 수동 실행
npm run agent:topic-collector
npm run agent:topic-scorer
npm run agent:content-writer
npm run agent:reviewer
npm run agent:publisher
npm run agent:distributor

# 모니터링
npm run logs     # 실시간 로그
npm run status   # 파이프라인 상태
npm run costs    # 비용 요약

# 테스트 & 품질
npm run test
npm run type-check
npm run lint
```

---

## 데이터베이스

8개 테이블이 자동으로 생성됩니다:

| 테이블 | 설명 |
|--------|------|
| `topics` | 수집된 외부 토픽 |
| `topic_scores` | 토픽 평가 점수 (관련성/신규성/트렌드) |
| `posts_draft` | 작성 중인 초안 |
| `posts` | 발행된 포스트 |
| `post_metadata` | SEO, 태그, 카테고리 |
| `agent_executions` | 에이전트 실행 이력 |
| `cost_log` | LLM API 비용 추적 |
| `distributions` | SNS 배포 기록 |

```bash
# SQLite CLI 접근
npm run db:cli
# sqlite> SELECT count(*) FROM topics WHERE status='queued';
```

---

## 기술 스택

| 계층 | 기술 |
|------|------|
| **LLM** | Claude 3.5 Sonnet / Haiku, GPT-4, Gemini, Perplexity |
| **Backend** | Node.js 18+, Express, TypeScript |
| **Database** | SQLite (dev), Postgres (prod) |
| **ORM** | Kysely |
| **Frontend** | React 18, Vite, Tailwind CSS |
| **Font** | Pretendard Variable (한국어 최적화) |
| **CMS** | EmDash (Astro-based) |
| **Deployment** | Vercel (예정) |

---

## 성능 목표 (MVP)

| 지표 | 목표 |
|------|------|
| 포스트당 생성 시간 | < 15분 |
| 자동화 성공률 | 95%+ |
| LLM 비용 | < $0.50/post |
| 주간 생산량 | 5-10 posts |

---

## 기여하기

NextDash는 **완전 오픈소스 프로젝트**입니다. 모든 기여를 환영합니다!

### 기여 방법

1. 이 저장소를 **Fork** 합니다
2. 기능 브랜치 생성 (`git checkout -b feature/amazing-feature`)
3. 변경 사항 커밋 (`git commit -m 'feat: add amazing feature'`)
4. 브랜치 Push (`git push origin feature/amazing-feature`)
5. **Pull Request** 오픈

자세한 가이드는 [CONTRIBUTING.md](./.github/CONTRIBUTING.md) 참고

### 기여 우선순위

- ⭐⭐⭐ 에이전트 구현 (ReviewAgent, PublishAgent, DistributionAgent)
- ⭐⭐ 테스트 작성 (unit, integration, E2E)
- ⭐ 문서화 (한국어, 영어)
- 버그 수정 & 성능 최적화

---

## 환경변수

| 변수 | 필수 | 설명 |
|------|------|------|
| `ANTHROPIC_API_KEY` | ✅ | Claude API 키 |
| `API_SECRET_KEY` | ✅ | API 인증 키 |
| `PORT` | — | API 서버 포트 (기본: 3000) |
| `GITHUB_TOKEN` | — | GitHub Trending 수집 |
| `PRODUCTHUNT_API_KEY` | — | ProductHunt 수집 |
| `TWITTER_BEARER_TOKEN` | — | Twitter 배포 |
| `LINKEDIN_ACCESS_TOKEN` | — | LinkedIn 배포 |
| `SLACK_BOT_TOKEN` | — | Slack 배포 |
| `SENDGRID_API_KEY` | — | 이메일 뉴스레터 |

---

## 문제 해결

### "Database locked" 에러
```bash
rm data/nxpai.db-wal data/nxpai.db-shm
npm run db:reset
```

### API 인증 실패
```bash
# .env.local 확인
cat .env.local | grep API_SECRET_KEY
```

### 에이전트 실행 실패
```bash
npm run logs   # 실시간 로그 확인
```

---

## 라이센스

NextDash는 **MIT License** 하에 배포됩니다. 자세한 내용은 [LICENSE](./LICENSE) 참고.

---

## 연락처 & 커뮤니티

- **GitHub Issues** — [버그 리포트 & 기능 요청](https://github.com/junsang-dong/nextdash/issues)
- **Discussions** — [질문 & 아이디어](https://github.com/junsang-dong/nextdash/discussions)
- **NextPlatform** — [nextplatform.net](https://nextplatform.net)
- **Author** — [Junsang Dong](https://github.com/junsang-dong)

---

## 감사의 말

NextDash는 다음 오픈소스 프로젝트의 영감을 받았습니다:

- [EmDash CMS](https://github.com/emdash-cms/emdash)
- [Astro](https://github.com/withastro/astro)
- [Claude API](https://anthropic.com/api)

---

![GitHub stars](https://img.shields.io/github/stars/junsang-dong/nextdash?style=social)
![GitHub forks](https://img.shields.io/github/forks/junsang-dong/nextdash?style=social)

**Made with ❤️ by [NextPlatform](https://nextplatform.net)**  
**Status:** Alpha (v1.0.0-alpha.1)
