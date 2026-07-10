# CLAUDE.md

이 파일은 이 저장소의 코드를 다룰 때 Claude Code(claude.ai/code)에 지침을 제공합니다.

## 개요

TaskFlow는 Express, Prisma ORM, SQLite로 구축된 작업 및 사용자 관리용 REST API입니다. 엄격한 작업 상태 전이 규칙(TODO → IN_PROGRESS → DONE)을 강제하며 중앙 집중식 에러 핸들링을 구현합니다.

## 개발 환경 설정

### 환경 변수

프로젝트 루트에 `.env` 파일을 생성합니다(또는 `.env.example`을 템플릿으로 사용):

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=file:./prisma/dev.db
```

`DATABASE_URL`은 설정하지 않으면 `file:./prisma/dev.db`로 기본값이 지정되지만, 명시적으로 설정할 것을 권장합니다. 테스트의 경우 `jest.global-setup.cjs`가 자동으로 `DATABASE_URL=file:../test.db?connection_limit=1`을 설정하고, 각 테스트 실행 전에 이전 테스트 데이터베이스 파일을 정리합니다.

### 주요 명령어

```bash
# 개발 서버 시작 (핫 리로드, tsx 사용)
npm run dev

# TypeScript를 JavaScript로 빌드 (dist/ 폴더에 저장)
npm run build

# 프로덕션 서버 실행 (npm run build 후)
npm start

# 모든 테스트 실행 (jest.global-setup.cjs를 통해 새로운 test.db 생성)
npm test

# 테스트 감시 모드
npm test:watch

# 단일 테스트 파일 실행
npm test -- src/__tests__/e2e/task-lifecycle.test.ts

# Prisma 클라이언트 재생성 (스키마 변경 후)
npm run prisma:generate

# 데이터베이스 마이그레이션 생성 및 적용
npm run prisma:migrate

# Prisma Studio 시각화 도구 열기 (http://localhost:5555)
npm run prisma:studio

# 대기 중인 마이그레이션 확인
npx prisma migrate status
```

## API 엔드포인트

### 사용자

- `POST /users` — 사용자 생성. 본문: `{ email: string, name?: string }` (201 Created 반환, 이메일 존재 시 409)
- `GET /users` — 모든 사용자 목록 조회 (작업 포함)
- `GET /users/:id` — ID로 사용자 조회 (작업 포함, 없으면 404)
- `PATCH /users/:id` — 사용자 업데이트. 본문: `{ email?: string, name?: string }` (모든 필드 선택사항; 없으면 404, 이메일 존재 시 409)
- `DELETE /users/:id` — 사용자 삭제 (작업은 유지되지만 userId는 null로; 204 No Content 반환, 없으면 404)

### 작업

- `POST /tasks` — 작업 생성. 본문: `{ title: string, description?: string, priority?: "LOW"|"MEDIUM"|"HIGH", userId?: number }`
- `GET /tasks?status=TODO&priority=HIGH&search=keyword&skip=0&take=20` — 선택적 필터링을 사용한 작업 목록 조회
  - `status` — TaskStatus로 필터링 (TODO, IN_PROGRESS, DONE)
  - `priority` — TaskPriority로 필터링 (LOW, MEDIUM, HIGH)
  - `search` — 제목 및 설명에서 전체 텍스트 검색
  - `skip` — 페이지네이션 오프셋 (기본값 0)
  - `take` — 결과 제한 (기본값 20, 최대 100)
- `GET /tasks/:id` — ID로 작업 조회
- `PUT /tasks/:id` — 작업 업데이트. 본문: `{ title?: string, description?: string, status?: TaskStatus, priority?: TaskPriority, userId?: number }`
  - 모든 필드는 선택사항이며, 제공된 필드만 업데이트됨
  - 상태 변경은 검증됨: TODO → IN_PROGRESS → DONE 전이만 허용
  - 전이가 유효하지 않으면 400 반환, 작업이 없으면 404 반환
- `DELETE /tasks/:id` — 작업 삭제 (204 No Content 반환)

## 아키텍처 및 코드 구조

### 요청 흐름

```
클라이언트 요청
    ↓
Express 라우터 (src/routes/*.ts)
    ↓
Zod 검증 (src/schemas/validation.ts) — 실패 시 400 Bad Request
    ↓
컨트롤러 (src/controllers/*.ts)
    ↓
도메인 로직 (예: state-machine.ts의 isValidTransition) — 실패 시 400 Bad Request
    ↓
Prisma 쿼리 (src/db.ts 싱글톤)
    ↓
에러 핸들러 (src/app.ts) — 에러를 HTTP 상태 코드로 매핑
    ↓
JSON 응답
```

### 핵심 설계 결정

1. **ES Modules만 사용** — package.json의 `"type": "module"`. 항상 `.js` 확장자를 포함하여 `import`/`export` 사용.
2. **Prisma 싱글톤** (`src/db.ts`) — 모든 컨트롤러가 동일한 `prisma` 인스턴스를 가져와 사용. 절대 새로운 Prisma 클라이언트를 생성하지 않음.
3. **중앙 집중식 에러 핸들링** — `src/app.ts`의 Express 미들웨어가 모든 에러를 캐치하고 HTTP 상태 코드로 매핑:
   - **409** — 고유 제약 조건 위반 (P2002)
   - **404** — 레코드 없음 (P2025) 또는 외래 키 위반 (P2003)
   - **400** — Zod 검증 실패 또는 상태 전이 위반
   - **500** — 처리되지 않은 예외
4. **상태 머신 격리** — 상태 전이 규칙은 `src/domain/state-machine.ts`에 위치. 모든 상태 변경은 데이터베이스에 도달하기 전에 `isValidTransition()`을 거침.
5. **라우터 ≠ 로직** — 라우트 핸들러는 컨트롤러에 위임; 라우트 파일에 비즈니스 로직 없음.

### 라우팅 구조

**라우트는 평면 구조, 중첩 구조 아님:**
- 작업: `/tasks` 및 `/tasks/:id` (`/users/:userId/tasks` 아님)
- 사용자: `/users` 및 `/users/:id` (`/users/:id/tasks` 아님)

작업은 작업 본문의 `userId` 필드를 통해 사용자와 연결될 수 있지만, 라우트는 독립적으로 유지됩니다. 이는 라우팅 로직과 API 클라이언트를 모두 단순화합니다.

## 폴더 구조 설명

- **src/routes/** — HTTP 메서드 매핑만 담당. 로직은 컨트롤러에서 처리.
- **src/controllers/** — 비즈니스 로직 및 Prisma 쿼리. 검증 또는 제약 조건 실패 시 에러 발생; 에러 핸들러가 캐치하고 매핑.
- **src/schemas/** — 모든 입력(요청 본문, 쿼리 파라미터)의 Zod 스키마. 컨트롤러 전에 여기서 검증.
- **src/domain/** — 도메인 규칙의 순수 함수 (예: `isValidTransition()`, `getValidTransitions()`). I/O 없음.
- **src/__tests__/** — 테스트 타입별로 구성:
  - **e2e/** — 전체 워크플로우 테스트 (작업 생명주기).
  - **integration/** — API + 데이터베이스 상호작용 테스트.
  - **regression/** — 특정 버그 수정 또는 규칙 강제 테스트 (예: 상태 전이 규칙).
  - **unit/** (domain/\_\_tests\_\_) — 순수 함수 테스트.

## 작업 상태 전이

다음 전이만 허용됩니다:
- **TODO** → **IN_PROGRESS** (작업 시작)
- **IN_PROGRESS** → **DONE** (작업 완료)

다른 모든 상태 변경(TODO → DONE 직접 전이, 되돌리기, 동일 상태 유지)은 **HTTP 400**을 "유효하지 않은 상태 전이" 메시지와 함께 반환합니다.

작업 상태를 수정할 때:
1. 현재 작업을 가져옵니다.
2. `isValidTransition(currentStatus, newStatus)`를 호출합니다.
3. false인 경우 400을 반환합니다.
4. true인 경우 Prisma 업데이트를 진행합니다.

## 데이터베이스 및 Prisma

- **데이터베이스** — SQLite (`prisma/dev.db` - 개발용, `../test.db` - 테스트용).
- **스키마** — `prisma/schema.prisma`는 상태 및 우선순위의 열거형을 포함한 User 및 Task 모델을 정의.
- **마이그레이션** — 스키마 변경 후 `npm run prisma:migrate`를 실행하여 마이그레이션 생성 및 적용.
- **클라이언트** — `src/db.ts`에서 가져옴. Prisma v6+ with SQLite (better-sqlite3 드라이버 어댑터).

## 테스트 전략

- **테스트 프레임워크** — ESM 모드의 Jest (`node --experimental-vm-modules`).
- **테스트 DB** — 테스트는 격리된 `../test.db` 파일을 사용; `jest.global-setup.cjs`가 각 테스트 실행 전에 자동으로 정리하고 마이그레이션.
- **격리** — 데이터베이스 모킹 없음; 테스트는 실제 SQLite 인스턴스를 사용.
- **Jest 설정** — `jest.config.js`는 ESM 지원과 `maxWorkers: 1`을 사용하여 SQLite 동시성 문제 방지.
- **회귀 테스트** — `task-status-skip.regression.test.ts`는 유효하지 않은 상태 전이가 HTTP 400으로 실패하는지 명시적으로 테스트.

예시: 새 엔드포인트가 성공 시 201을 반환하는지 확인하려면 `supertest`를 사용하여 실제 HTTP 요청을 만들고 응답을 확인합니다.

## 에러 매핑 참조

Prisma 또는 Zod 에러가 발생하면 중앙 에러 핸들러(`src/app.ts`)가 매핑합니다:

| 에러 | HTTP 코드 | 예시 |
|------|----------|------|
| Zod 검증 실패 | 400 | 필수 필드 누락, 유효하지 않은 이메일 형식, take > 100 |
| Prisma P2002 (고유 제약) | 409 | 사용자 생성 또는 업데이트 시 중복된 이메일 |
| Prisma P2025 (레코드 없음) | 404 | 작업 또는 사용자 ID가 존재하지 않음 |
| Prisma P2003 (외래 키) | 404 | 작업 생성/업데이트 시 유효하지 않은 userId |
| 상태 전이 위반 | 400 | 작업 상태 변경이 TODO → IN_PROGRESS → DONE 규칙 위반 |
| 삭제 성공 | 204 | 작업 또는 사용자가 성공적으로 삭제됨 |
| 처리되지 않은 에러 | 500 | 예상치 못한 서버 에러 (코드의 버그) |

컨트롤러는 Prisma 에러를 버블 업 시켜야 하며, 핸들러가 캐치합니다. 상태 전이 위반의 경우 컨트롤러는 설명적인 메시지와 함께 명시적으로 400을 반환합니다.

## 일반적인 작업

**새로운 User 필드 추가:**
1. `prisma/schema.prisma` (User 모델) 업데이트.
2. `npm run prisma:migrate` 실행.
3. `src/schemas/validation.ts`의 `createUserSchema` 및 `updateUserSchema` 업데이트.
4. 컨트롤러를 업데이트하여 Prisma 호출에 필드 포함 (`src/controllers/user.controller.ts` 참고).
5. 필드가 올바르게 저장되고 검색되는지 확인하는 통합 테스트 추가.

**새로운 Task 상태 추가:**
1. `prisma/schema.prisma`의 `TaskStatus` 열거형 업데이트.
2. `npm run prisma:migrate` 실행.
3. `src/schemas/validation.ts`의 `taskStatusSchema` 업데이트.
4. `src/domain/state-machine.ts`에서 상태 전이 추가 또는 업데이트.
5. 새로운 전이에 대한 회귀 테스트 추가.

**상태 전이 규칙 수정:**
1. `src/domain/state-machine.ts`의 `VALID_TRANSITIONS` 편집.
2. `src/domain/__tests__/state-machine.test.ts`의 테스트 업데이트.
3. API가 유효하지 않은 전이를 400으로 거부하는지 확인하는 통합 테스트 업데이트.

## 코드 규약

- **Import** — 항상 `.js` 확장자 포함: `import app from './app.js'`.
- **에러 핸들링** — 컨트롤러 및 서비스가 에러를 발생시키고, Express 에러 핸들러가 캐치합니다. 사용자 정의 상태 전이 확인을 제외하고는 에러 응답을 직접 반환하지 마세요 (예: `return res.status(400).json(...)`).
- **로깅** — 개발 시 `console.log()` 사용. 로깅 라이브러리 미설정.
- **타입 안정성** — 엄격한 TypeScript 모드 활성화. 경계에서 런타임 검증을 위해 `zod` 사용.

## 프로덕션 및 배포 참고사항

- **빌드** — `npm run build`는 `dist/`로 출력.
- **시작** — `npm start`는 컴파일된 `dist/index.js`를 실행.
- **환경** — `.env` 사용 (`.env.example` 참고). 프로덕션의 경우 `NODE_ENV=production`과 `PORT=<your-port>`를 설정.
- **데이터베이스** — SQLite는 소규모 용도에 적합. 높은 동시성을 위해서는 PostgreSQL로 마이그레이션 고려 (`prisma/schema.prisma` datasource 업데이트 및 어댑터 설치).
