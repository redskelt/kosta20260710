# TaskFlow

작업 관리 REST API. 다음 규칙을 따른다.

## 기술 스택
- Node 20 이상, TypeScript, Express
- Prisma ORM v7 (드라이버 어댑터 필수, better-sqlite3)
- SQLite, Jest ESM

## 에러 매핑 (고정)
- Prisma 고유 위반: 409
- 레코드 없음: 404
- zod 검증 실패: 400
- 상태 전이 규칙 위반: 400
- 미처리 예외: 500

## 구조 규약
- app.ts와 index.ts를 분리한다
- routes, controllers, schemas, domain 디렉터리를 둔다
- db.ts 는 PrismaClient 싱글턴이다 (src/db.ts)
