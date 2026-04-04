# NextDash Roadmap

> 현재 진행 상황과 향후 계획을 정리합니다.  
> Last Updated: 2026-04-04

---

## 현재 버전: v1.0.0-alpha.1

---

## v1.0-MVP (진행 중)

### Phase 1: Foundation ✅ 완료
- [x] 프로젝트 구조 & TypeScript 설정
- [x] SQLite 데이터베이스 스키마 (8개 테이블)
- [x] Express REST API 서버
- [x] Kysely ORM 연동
- [x] 구조화된 로깅 (Pino / Winston)
- [x] `nxpai.yaml` 프로젝트 매니페스트

### Phase 2: Topic Collection ✅ 완료
- [x] TopicCollectorAgent 완전 구현
- [x] ProductHunt API 연동
- [x] HackerNews API 연동
- [x] GitHub Trending 연동
- [x] Reddit ML 연동
- [x] 한국 IT 뉴스 수집 (ZDNet, ETNews)
- [x] 중복 제거 & 정규화 로직

### Phase 3: Content Generation ✅ 부분 완료
- [x] ContentWriter API 엔드포인트 (`POST /api/posts/generate`)
- [x] Claude Sonnet 3.5 연동 (한국어 포스트 800–1200 단어)
- [x] LLM 비용 자동 기록 (`cost_log`)
- [x] TopicScoringAgent 구현 (Claude Haiku)
- [ ] ContentWriterAgent 자동 파이프라인 연동 (topic → draft 자동화)
- [ ] 웹 검색 컨텍스트 (Perplexity 연동)
- [ ] Portable Text 포맷 완전 지원

### Phase 4: Review & Publishing 🔲 예정
- [ ] ReviewAgent 구현 (가독성, 톤, SEO 자동 검사)
- [ ] 자동 승인 임계값 (80점 이상)
- [ ] PublishAgent 구현 (EmDash CMS API 연동)
- [ ] 웹훅 트리거 (`post_published`, `post_failed`)
- [ ] Slug 자동 생성 & 중복 방지
- [ ] 사이트맵 & RSS 피드 업데이트

### Phase 5: Distribution 🔲 예정
- [ ] DistributionAgent 구현
- [ ] Twitter API v2 연동 (트윗 자동 포스팅)
- [ ] LinkedIn API 연동 (아티클 공유)
- [ ] Slack 연동 (`#blog-new-posts` 알림)
- [ ] SendGrid 이메일 뉴스레터
- [ ] 발행 스케줄링 (KST 기준)

### Phase 6: Dashboard ✅ 완료
- [x] React 18 + Vite + TypeScript 대시보드
- [x] Claude Chat Mode 디자인 테마
- [x] Pretendard Variable 폰트 (한국어 최적화)
- [x] AI 포스트 작성 화면 (PostWriter)
- [x] 포스트 목록 화면 (PostList)
- [x] 콘텐츠 검수 화면 (ContentReview)
- [x] 파이프라인 상태 모니터 (PipelineStatus)
- [x] 토픽 모니터 (TopicMonitor)
- [x] LLM 비용 대시보드 (CostDashboard)
- [ ] 실시간 업데이트 (SSE / WebSocket)

### Phase 7: Testing & Launch 🔲 예정
- [ ] Unit 테스트 작성 (Vitest)
- [ ] Integration 테스트
- [ ] E2E 테스트 (전체 파이프라인)
- [ ] 성능 최적화
- [ ] Vercel 배포 설정
- [ ] GitHub Actions CI/CD 완성
- [ ] 문서화 완성 (한국어 + 영어)

---

## v1.1 (계획)

- [ ] 멀티 블로그 지원 (여러 EmDash 인스턴스)
- [ ] 플러그인 시스템 (커스텀 에이전트 추가)
- [ ] 고급 Analytics 대시보드
- [ ] 다국어 포스트 생성 (한국어, 영어 동시)
- [ ] AI 이미지 생성 (썸네일 자동화)
- [ ] Vercel AI SDK 연동

## v2.0 (장기 계획)

- [ ] 완전 자율 파이프라인 (무인 운영)
- [ ] 사용자 관리 & 멀티 테넌시
- [ ] 웹 UI 기반 에이전트 설정
- [ ] 오픈 API (서드파티 통합)

---

## 성공 지표 (MVP 기준)

| 지표 | 목표 | 현황 |
|------|------|------|
| 토픽 수집 | 하루 50+ | ✅ 구현됨 |
| 포스트 생성 시간 | < 30초 (API) | ✅ ~15–20초 |
| 자동화 성공률 | 95%+ | 🔲 측정 예정 |
| LLM 비용 | < $0.50/post | ✅ ~$0.05/post |
| 주간 생산량 | 5–10 posts | 🔲 자동화 예정 |

---

**기여를 원하시나요?** → [CONTRIBUTING.md](./.github/CONTRIBUTING.md) 확인
