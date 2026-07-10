# TaskFlow

## 목적
작업을 관리하는 REST API. 사용자와 작업을 CRUD 하고,
작업의 상태 전이 규칙을 강제한다. 관통 프로젝트이므로
모든 변경은 이후 단계의 실습과 일치해야 한다.

## 스택과 버전
- Node.js 20 이상, TypeScript 5.5
- Express 5 (v4 API와 다름, async 라우터 핸들링 주의)
- Prisma ORM v7 (driver adapter 필수, 구버전 금지)
- SQLite (better-sqlite3 driver adapter 경유)
- Jest ESM 모드, supertest

## 코딩 규칙
- "type": "module" — import/export만 사용, 구버전 가져오기 금지.
- import 경로는 확장자까지 명시 (./app.js).
- src/app.ts는 Express 앱 정의만, src/index.ts가 listen 호출.
- 라우터는 src/routes/, 컨트롤러는 src/controllers/,
  zod 스키마는 src/schemas/validation.ts,
  상태 전이 규칙은 src/domain/state-machine.ts,
  Prisma 클라이언트는 src/db.ts 싱글턴에서만 export.

## 에러 매핑
- Prisma P2002 (unique 위반) -> HTTP 409
- Prisma P2025 (레코드 없음) -> HTTP 404
- zod 검증 실패 -> HTTP 400
- 상태 전이 규칙 위반 -> HTTP 400
- 미처리 예외 -> HTTP 500
- 모든 에러는 src/app.ts의 중앙 에러 핸들러에서 처리.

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
- TODO → IN_PROGRESS 가능
- IN_PROGRESS → DONE 가능
- 그 외 모든 전이(TODO → DONE 직행, IN_PROGRESS → TODO, DONE → TODO 되돌리기,
  동일 상태 유지 포함)는 불가능

## 금지 사항
- 구버전 Prisma 클라이언트 패키지, 구버전 제너레이터 사용 금지.
- 컴포넌트마다 새 Prisma 클라이언트 생성 금지 (db.ts 싱글턴 사용).
- 라우터 파일에 비즈니스 로직 직접 작성 금지.
- app.ts에서 listen 호출 금지 (index.ts만 허용).
- Task 상태는 TODO, IN_PROGRESS, DONE 세 가지만 사용.
- Task 우선순위는 LOW, MEDIUM, HIGH 세 가지만 사용.


