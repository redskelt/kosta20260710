# TaskFlow

사용자와 작업을 관리하는 REST API(Representational State Transfer Application Programming Interface)입니다.

## 필요 조건

- Node.js 20 이상
- npm 또는 yarn

## 설치

```bash
npm install
```

## 환경 설정

```bash
# SQLite 데이터베이스 생성 및 스키마 적용
npm run prisma:migrate
```

## 실행

```bash
# 개발 서버 (핫 리로드)
npm run dev

# 테스트 실행
npm test
```

## 주요 엔드포인트

| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/users` | 사용자 생성 |
| GET | `/users/:id` | 사용자 조회 |
| POST | `/users/:userId/tasks` | 작업 생성 |
| GET | `/users/:userId/tasks` | 사용자의 모든 작업 조회 |
| GET | `/users/:userId/tasks/:taskId` | 특정 작업 조회 |
| PATCH | `/users/:userId/tasks/:taskId` | 작업 수정 (상태, 우선순위) |
| DELETE | `/users/:userId/tasks/:taskId` | 작업 삭제 |

## 에러 상태 코드

| 상태 코드 | 상황 |
|----------|------|
| **201 Created** | 사용자 또는 작업 생성 성공 |
| **400 Bad Request** | Zod 검증 실패, 상태 전이 규칙 위반, 필수 필드 누락 |
| **404 Not Found** | 요청한 사용자 또는 작업이 존재하지 않음 |
| **409 Conflict** | 고유 제약 조건 위반 (중복된 이메일 등) |
| **500 Internal Server Error** | 예상치 못한 서버 오류 |
