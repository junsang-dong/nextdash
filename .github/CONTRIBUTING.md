# 🤝 NextDash에 기여하기

NextDash는 **NextPlatform이 운영하는 완전 오픈소스 프로젝트**입니다.  
모든 기여자를 환영합니다! 🎉

---

## 📋 목차

1. [기여 방법](#기여-방법)
2. [개발 환경 설정](#개발-환경-설정)
3. [코드 스타일](#코드-스타일)
4. [테스트](#테스트)
5. [커밋 메시지](#커밋-메시지)
6. [Pull Request](#pull-request)
7. [행동 강령](#행동-강령)

---

## 기여 방법

### 🐛 버그 리포트

버그를 발견했나요? **Issue를 열어주세요!**

```markdown
# 제목
[BUG] TopicCollectorAgent가 ProductHunt에서 데이터를 못 가져옴

## 설명
자세히 설명해주세요

## 재현 방법
1. npm run setup
2. npm run agent:topic-collector
3. ...

## 예상 동작
50+ 토픽이 수집되어야 함

## 실제 동작
데이터가 없음

## 환경
- OS: macOS 14
- Node: 18.0.0
- npm: 9.0.0
```

### ✨ 기능 요청

새로운 기능 아이디어가 있나요? **Discussion을 시작하세요!**

```markdown
# 제목
[FEATURE] SlackBot 에이전트 추가

## 설명
...

## 참고
...
```

### 💻 코드 기여

#### 1단계: Fork & Clone

```bash
# 1. GitHub에서 저장소를 Fork
# (우측 상단 "Fork" 버튼 클릭)

# 2. 로컬에 클론
git clone https://github.com/YOUR_USERNAME/nextdash.git
cd nextdash

# 3. upstream 원격 저장소 추가
git remote add upstream https://github.com/junsang-dong/nextdash.git
```

#### 2단계: 브랜치 생성

```bash
# 최신 코드로 동기화
git fetch upstream
git checkout upstream/main

# 기능 브랜치 생성
git checkout -b feature/amazing-feature

# 또는 버그 수정 브랜치
git checkout -b fix/bug-name
```

#### 3단계: 코드 작성

**기여 대상 (우선순위)**

- ⭐⭐⭐ **필수:** 에이전트 구현
  - [ ] TopicScoringAgent
  - [ ] ContentWriterAgent
  - [ ] ReviewAgent
  - [ ] PublishAgent
  - [ ] DistributionAgent

- ⭐⭐ **중요:** 테스트 작성
  - [ ] Unit tests
  - [ ] Integration tests
  - [ ] E2E tests

- ⭐ **좋음:** 문서화
  - [ ] 한국어 문서
  - [ ] 영어 문서
  - [ ] API 문서

- 🐛 버그 수정
- ⚡ 성능 최적화
- 🎨 UI/UX 개선

#### 4단계: 테스트

```bash
# 타입 검사
npm run type-check

# 린트
npm run lint

# 테스트
npm run test

# 특정 에이전트만 테스트
npm run test:agents
```

#### 5단계: 커밋 & Push

```bash
# 변경사항 스테이징
git add .

# 커밋 (자세한 내용은 아래 참고)
git commit -m "feat: add TopicScoringAgent"

# fork된 저장소에 push
git push origin feature/amazing-feature
```

#### 6단계: Pull Request

1. GitHub에서 **New Pull Request** 클릭
2. `upstream/main` ← `your-fork/feature/amazing-feature`
3. 설명 작성 (템플릿 참고)
4. 제출!

---

## 개발 환경 설정

### 필수 조건

```bash
# Node.js 18.0.0 이상 확인
node --version  # v18.0.0 이상

# npm 9.0.0 이상 확인
npm --version   # v9.0.0 이상
```

### 설정

```bash
# 1. 의존성 설치
npm install

# 2. 데이터베이스 초기화
npm run db:init

# 3. 환경 변수 설정
cp .env.example .env.local
# .env.local에 API 키 입력

# 4. 개발 서버 시작
npm run dev:api
```

### 개발 중 자주 사용하는 명령어

```bash
# 실시간 타입 검사
npm run type-check

# 코드 포맷팅
npm run format

# 린트 자동 수정
npm run lint:fix

# 테스트 watch 모드
npm run test:watch

# 로그 확인
npm run logs
```

---

## 코드 스타일

### TypeScript

```typescript
// ✅ Good
interface Topic {
  id: string;
  title: string;
  description?: string;
}

async function fetchTopics(): Promise<Topic[]> {
  const topics = await db.selectFrom('topics').execute();
  return topics;
}

// ❌ Bad
async function fetchTopics() {
  let topics = db.selectFrom('topics').execute();
  return topics;
}
```

### 파일 구조

```
agents/
├── topic-collector.ts      # 한 에이전트 = 한 파일
├── agents.ts               # 또는 여러 에이전트 = 한 파일
└── __tests__/              # 테스트는 __tests__ 폴더
    └── agents.test.ts

api/
├── index.ts                # Express 앱
├── routes/                 # 라우트 그룹
│  ├── topics.ts
│  └── agents.ts
└── middleware/             # 미들웨어
   ├── auth.ts
   └── error.ts
```

### 명명 규칙

```typescript
// Files
topic-collector.ts          // kebab-case

// Classes & Interfaces
class TopicCollector {}     // PascalCase
interface Topic {}

// Variables & Functions
const topicQueue = [];      // camelCase
function collectTopics() {} // camelCase

// Constants
const MAX_TOPICS = 100;     // UPPER_SNAKE_CASE

// Private
private _internalId: string; // underscore prefix
```

### 주석

```typescript
/**
 * TopicCollectorAgent
 * 
 * 외부 소스에서 토픽을 수집하고 정규화합니다.
 * 
 * @example
 * const topics = await executeTopicCollector();
 * console.log(topics.length); // 50+
 * 
 * @throws {Error} API 호출 실패 시
 */
export async function executeTopicCollector(): Promise<CollectionResult> {
  // 구현
}
```

### 에러 처리

```typescript
// ✅ Good
try {
  const topics = await fetchTopics();
  return topics;
} catch (error) {
  logger.error('Failed to fetch topics', {
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined
  });
  throw error;
}

// ❌ Bad
try {
  const topics = await fetchTopics();
} catch (e) {
  console.log('Error:', e);
}
```

---

## 테스트

### Unit Tests

```typescript
// agents/topic-collector.test.ts
import { describe, it, expect } from 'vitest';
import { executeTopicCollector } from './topic-collector.ts';

describe('TopicCollectorAgent', () => {
  it('should collect topics from sources', async () => {
    const result = await executeTopicCollector();
    expect(result.itemsCollected).toBeGreaterThan(0);
  });

  it('should deduplicate topics', async () => {
    const result = await executeTopicCollector();
    expect(result.itemsDeduplicated).toBeGreaterThan(0);
  });
});
```

### Integration Tests

```typescript
// Test database integration
it('should save topics to database', async () => {
  await executeTopicCollector();
  const count = await db.selectFrom('topics').execute();
  expect(count.length).toBeGreaterThan(0);
});
```

### E2E Tests

```typescript
// Test full pipeline
it('should complete topic → draft pipeline', async () => {
  // 1. Collect
  await executeTopicCollector();
  
  // 2. Score
  await executeTopicScorer();
  
  // 3. Generate
  await executeContentWriter();
  
  // Verify
  const drafts = await db.selectFrom('posts_draft').execute();
  expect(drafts.length).toBeGreaterThan(0);
});
```

### 테스트 실행

```bash
npm run test                      # 모든 테스트
npm run test:watch               # Watch 모드
npm run test:coverage            # 커버리지 리포트
npm run test:agents              # agents/ 디렉토리만
```

---

## 커밋 메시지

[Conventional Commits](https://www.conventionalcommits.org/) 따릅니다.

### 포맷

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type

- `feat`: 새로운 기능
- `fix`: 버그 수정
- `docs`: 문서 변경
- `style`: 코드 스타일 (포맷팅, 세미콜론 등)
- `refactor`: 코드 리팩토링
- `perf`: 성능 개선
- `test`: 테스트 추가/수정
- `chore`: 빌드, 의존성 등

### Scope

- `topic-collector`
- `topic-scorer`
- `content-writer`
- `reviewer`
- `publisher`
- `distributor`
- `api`
- `db`
- `dashboard`

### 예제

```bash
git commit -m "feat(topic-collector): add ProductHunt source integration"
git commit -m "fix(content-writer): fix token counting issue with Claude API"
git commit -m "docs: update installation guide"
git commit -m "test(topic-scorer): add unit tests for scoring algorithm"
```

---

## Pull Request

### PR 제목 형식

```
[TYPE] 한 줄 설명 (영문)
```

예:
```
[FEAT] Add TopicScoringAgent implementation
[FIX] Fix ProductHunt API rate limit error
[DOCS] Update contribution guide for Korean developers
```

### PR 설명 템플릿

```markdown
## 설명
이 PR이 무엇을 하는지 설명해주세요.

## 관련 Issue
Closes #123

## 변경 내용
- [ ] 기능 추가
- [ ] 버그 수정
- [ ] 문서 업데이트
- [ ] 테스트 추가

## 테스트 방법
1. npm run setup
2. npm run agent:topic-scorer
3. 결과 확인

## 스크린샷 (해당시)
![image](...)

## 체크리스트
- [x] 코드 포맷팅 완료 (npm run format)
- [x] 테스트 작성/통과 (npm run test)
- [x] 타입 검사 통과 (npm run type-check)
- [x] 문서 업데이트 (필요시)
```

### PR 리뷰 프로세스

1. **자동 검사**
   - TypeScript 검사
   - 린트
   - 테스트

2. **수동 리뷰**
   - 코드 품질
   - 성능
   - 문서

3. **승인 & 병합**
   - 최소 1명의 승인 필요
   - CI/CD 통과 필요

---

## 행동 강령

[CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)를 참고하세요.

---

## 🎓 학습 자료

### NextDash 이해하기

1. **[TECHSPEC.md](../TECHSPEC.md)** - 전체 아키텍처
2. **[nxpai.yaml](../nxpai.yaml)** - 설정 파일
3. **[README.md](../README.md)** - 빠른 시작

### 기술 스택

- **TypeScript:** https://www.typescriptlang.org
- **Express.js:** https://expressjs.com
- **Kysely ORM:** https://www.kyse.ly
- **EmDash:** https://emdash.com
- **Claude API:** https://anthropic.com/api

---

## 💬 질문?

- **Issues:** 버그 리포트
- **Discussions:** 질문 & 아이디어
- **Email:** contact@nextplatform.net

---

## 🙏 감사합니다!

NextDash를 더 좋게 만드는 데 도움을 주셔서 감사합니다! 🚀

---

**Happy coding! 💻**
