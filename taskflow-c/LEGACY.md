# TaskFlow

작업을 관리하는 REST API(Representational State Transfer Application Programming Interface)입니다.
사용자와 작업을 CRUD(Create, Read, Update, Delete) 하고, 작업의 상태 전이 규칙을 강제합니다.

## 기술 스택

| 항목 | 버전 |
|------|------|
| Node.js | 20 이상 |
| TypeScript | 5.5 |
| Express | 5 |
| Prisma ORM | 7 |
| SQLite | better-sqlite3 driver adapter |
| Jest | ESM(ECMAScript Module) 모드 |

## 설치

### 1. 저장소 클론
```bash
git clone <repository-url>
cd taskflow-c
```

### 2. 의존성 설치
```bash
npm install
```

### 3. 데이터베이스 설정
```bash
# Prisma 스키마로 데이터베이스 생성
npm run prisma:migrate

# (선택사항) Prisma Studio 실행하여 데이터 확인
npm run prisma:studio
```

## 실행

### 개발 서버 실행
```bash
npm run dev
```

`src/index.ts`를 감시하며 변경 시 자동으로 재시작됩니다.

### 프로덕션 빌드 및 실행
```bash
npm run build
npm start
```

컴파일된 JavaScript가 `dist/` 디렉토리에 생성됩니다.

## 테스트

### 테스트 실행
```bash
npm test
```

### 감시 모드로 테스트 실행
```bash
npm test:watch
```

## API 엔드포인트

### 작업 관리
- `GET /users/:userId/tasks` — 사용자의 모든 작업 조회
- `POST /users/:userId/tasks` — 새 작업 생성
- `GET /users/:userId/tasks/:taskId` — 특정 작업 조회
- `PATCH /users/:userId/tasks/:taskId` — 작업 수정
- `DELETE /users/:userId/tasks/:taskId` — 작업 삭제

## Task 상태 및 우선순위

### 상태 (TaskStatus)
- **TODO** — 미작업 (기본값)
- **IN_PROGRESS** — 진행 중
- **DONE** — 완료

### 우선순위 (TaskPriority)
- **LOW** — 낮음
- **MEDIUM** — 중간 (기본값)
- **HIGH** — 높음

### 상태 전이 규칙

다음의 상태 전이만 허용됩니다:

| 현재 상태 | 다음 상태 | 허용 여부 |
|----------|----------|---------|
| TODO | IN_PROGRESS | ✅ 가능 |
| IN_PROGRESS | DONE | ✅ 가능 |
| TODO | DONE | ❌ 불가능 |
| IN_PROGRESS | TODO | ❌ 불가능 |
| DONE | TODO | ❌ 불가능 |
| DONE | IN_PROGRESS | ❌ 불가능 |
| 동일 상태 | 동일 상태 | ❌ 불가능 |

상태 전이 규칙 위반 시 HTTP 400(Bad Request) 응답을 반환합니다.

## 에러 매핑

API의 모든 에러는 중앙 에러 핸들러(`src/app.ts`)에서 처리됩니다.

### 에러 코드 및 응답

| 상황 | HTTP 상태 | 예시 |
|------|----------|------|
| Prisma 고유 제약 조건(Unique) 위반 | 409 Conflict | 같은 ID의 작업이 이미 존재 |
| Prisma 레코드 없음(P2025) | 404 Not Found | 존재하지 않는 작업 조회 |
| Zod 스키마 검증 실패 | 400 Bad Request | 잘못된 요청 본문 형식 |
| 상태 전이 규칙 위반 | 400 Bad Request | 불허용 상태 전이 시도 |
| 미처리 예외(Unhandled Exception) | 500 Internal Server Error | 예상치 못한 서버 오류 |

### 에러 응답 예시
```json
{
  "error": "Unable to transition from IN_PROGRESS to TODO",
  "status": 400
}
```

## 프로젝트 구조

```
src/
├── index.ts              # 서버 시작점
├── app.ts                # Express 앱 정의 및 중앙 에러 핸들러
├── db.ts                 # Prisma 클라이언트 싱글톤
├── routes/               # API 라우터
├── controllers/          # 비즈니스 로직
├── schemas/              # Zod 검증 스키마
├── domain/               # 도메인 로직
│   └── state-machine.ts  # 상태 전이 규칙
└── __tests__/            # 테스트 파일

dist/                    # 컴파일된 JavaScript (빌드 후 생성)
prisma/
└── schema.prisma        # Prisma 스키마 정의
```

## 코딩 규칙

### 모듈 시스템
- ES Module만 사용 (`import`/`export`)
- import 경로는 확장자까지 명시 (예: `./app.js`)

### 파일 조직
- Express 앱 정의: `src/app.ts` (listen 호출 금지)
- 서버 시작: `src/index.ts` (listen 호출 위치)
- 라우터: `src/routes/`
- 컨트롤러: `src/controllers/`
- Zod 스키마: `src/schemas/validation.ts`
- 상태 전이 규칙: `src/domain/state-machine.ts`
- Prisma 클라이언트: `src/db.ts` (싱글톤)

### 중요 제약사항
- 컴포넌트마다 새 Prisma 클라이언트 생성 금지 (반드시 `src/db.ts`의 싱글톤 사용)
- 라우터 파일에 비즈니스 로직 직접 작성 금지
- Task 상태는 `TODO`, `IN_PROGRESS`, `DONE` 세 가지만 사용
- Task 우선순위는 `LOW`, `MEDIUM`, `HIGH` 세 가지만 사용

## 개발 팁

### Prisma 마이그레이션
스키마 변경 후:
```bash
npm run prisma:migrate
```

### Prisma Studio로 데이터 확인
```bash
npm run prisma:studio
```
브라우저에서 데이터베이스를 시각적으로 탐색할 수 있습니다.

## 라이선스

ISC
