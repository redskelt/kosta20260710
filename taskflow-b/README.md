# TaskFlow-B

작업 관리 REST API

## 기술 스택

- Node 20 이상
- TypeScript
- Express
- Prisma ORM v7 (better-sqlite3 어댑터)
- SQLite
- Jest (ESM)

## 설치

```bash
npm install
```

## 환경 설정

1. `.env.example`을 `.env`로 복사합니다:

```bash
cp .env.example .env
```

2. `.env` 파일에서 필요한 값들을 설정합니다.

## Prisma 초기 설정

```bash
npm run prisma:generate
npm run prisma:migrate
```

## 개발 서버 실행

```bash
npm run dev
```

서버는 `http://localhost:3000`에서 실행됩니다.

## 프로젝트 구조

```
src/
├── index.ts          # 진입점
├── app.ts            # Express 애플리케이션 설정
├── db.ts             # PrismaClient 싱글톤
├── routes/           # API 라우팅
├── controllers/      # 요청 처리 로직
├── schemas/          # Zod 스키마 (검증)
└── domain/           # 비즈니스 로직
```

## API 엔드포인트

### 작업 조회

- `GET /tasks` - 모든 작업 조회
- `GET /tasks/:id` - 특정 작업 조회

### 작업 생성

- `POST /tasks` - 새 작업 생성

### 작업 수정

- `PATCH /tasks/:id` - 작업 수정

### 작업 삭제

- `DELETE /tasks/:id` - 작업 삭제

## 에러 매핑

| 상황 | 상태 코드 |
|------|-----------|
| Prisma 고유 위반 | 409 |
| 레코드 없음 | 404 |
| Zod 검증 실패 | 400 |
| 상태 전이 규칙 위반 | 400 |
| 미처리 예외 | 500 |

## 빌드

```bash
npm run build
```

`dist/` 디렉토리에 JavaScript로 빌드됩니다.

## 프로덕션 실행

```bash
npm start
```

## 테스트

```bash
npm test
npm run test:watch
```

## Prisma Studio

데이터베이스 관리 UI:

```bash
npm run prisma:studio
```

`http://localhost:5555`에서 접속할 수 있습니다.
