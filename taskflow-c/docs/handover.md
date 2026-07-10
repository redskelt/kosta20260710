# TaskFlow 프로젝트 인수인계 문서

## 1. 프로젝트 개요

TaskFlow는 사용자와 작업을 관리하는 REST API 프로젝트입니다. Express + Prisma + SQLite를 기반으로 하며, 작업의 상태 전이 규칙(TODO → IN_PROGRESS → DONE)을 강제합니다.

---

## 2. 산출물 위치 (폴더 구조)

```
taskflow-c/
├── src/
│   ├── index.ts                      # 서버 시작점
│   ├── app.ts                        # Express 앱 정의 및 중앙 에러 핸들러
│   ├── db.ts                         # Prisma 클라이언트 싱글톤
│   ├── routes/
│   │   ├── user.routes.ts            # 사용자 라우터
│   │   └── task.routes.ts            # 작업 라우터
│   ├── controllers/
│   │   ├── user.controller.ts        # 사용자 비즈니스 로직
│   │   └── task.controller.ts        # 작업 비즈니스 로직
│   ├── schemas/
│   │   └── validation.ts             # Zod 검증 스키마
│   ├── domain/
│   │   └── state-machine.ts          # 상태 전이 규칙
│   └── __tests__/                    # 테스트 파일
│       ├── e2e/                      # E2E 테스트
│       ├── integration/              # 통합 테스트
│       └── regression/               # 회귀 테스트
├── dist/                             # 컴파일된 JavaScript (빌드 후 생성)
├── prisma/
│   ├── schema.prisma                 # Prisma 데이터 모델
│   ├── dev.db                        # 개발용 SQLite 데이터베이스
│   ├── migrations/                   # Prisma 마이그레이션 히스토리
│   └── seed.ts                       # (선택사항) 초기 데이터 시딩
├── docs/
│   ├── openapi.yaml                  # OpenAPI 3.1.0 명세
│   ├── handover.md                   # 이 문서
│   └── adr/                          # Architecture Decision Records
│       ├── adr-001.md                # 에러 매핑 결정
│       └── adr-002.md                # 상태 전이 규칙 결정
├── package.json                      # npm 의존성
├── tsconfig.json                     # TypeScript 설정
├── .env                              # 환경 변수 (개발용)
├── .env.example                      # 환경 변수 템플릿
└── README.md                         # 프로젝트 개요
```

---

## 3. 로컬에서 실행하는 법

### 3.1 사전 준비
```bash
# Node.js 20 이상, npm 설치 확인
node --version   # v20.x 이상
npm --version
```

### 3.2 환경 설정
```bash
# 저장소 클론
git clone <repository-url>
cd taskflow-c

# 의존성 설치
npm install

# Prisma 클라이언트 생성 (필수)
npm run prisma:generate

# 데이터베이스 생성 및 마이그레이션 적용
npm run prisma:migrate
```

### 3.3 개발 서버 실행
```bash
# 핫 리로드 모드로 실행 (권장)
npm run dev

# 또는 프로덕션 빌드 후 실행
npm run build
npm start
```

서버는 `http://localhost:3000`에서 실행됩니다.

### 3.4 Prisma Studio로 데이터 탐색 (선택사항)
```bash
npm run prisma:studio
```
브라우저에서 `http://localhost:5555`로 데이터를 시각적으로 관리할 수 있습니다.

---

## 4. 테스트 실행 방법

### 4.1 전체 테스트 실행
```bash
npm test
```

### 4.2 감시 모드 (변경 시 자동 재실행)
```bash
npm test:watch
```

### 4.3 특정 테스트 파일만 실행
```bash
npm test -- src/__tests__/e2e/task-lifecycle.test.ts
```

### 4.4 테스트 구성
- **E2E 테스트** (`src/__tests__/e2e/`) — 작업 생명주기 전체 흐름
- **통합 테스트** (`src/__tests__/integration/`) — API 응답 및 상태 코드
- **회귀 테스트** (`src/__tests__/regression/`) — 상태 전이 규칙 위반 감지
- **단위 테스트** (`src/domain/__tests__/`) — 상태 머신 로직

### 4.5 테스트 데이터베이스
테스트 실행 시 별도의 `../test.db` 파일이 생성되어 격리된 환경에서 실행됩니다.

---

## 5. 데이터베이스 파일 위치

| 용도 | 파일 경로 | 설명 |
|------|---------|------|
| **개발** | `prisma/dev.db` | 로컬 개발용 SQLite 데이터베이스 |
| **테스트** | `../test.db` | 테스트 실행 시 자동 생성 (격리된 환경) |
| **마이그레이션** | `prisma/migrations/` | Prisma 스키마 변경 이력 |

### 5.1 환경 변수 설정 (.env)
```env
NODE_ENV=development
PORT=3000
DATABASE_URL="file:./prisma/dev.db"
```

- `NODE_ENV` — 실행 환경 (development, production)
- `PORT` — 서버 포트 (기본값: 3000)
- `DATABASE_URL` — 데이터베이스 연결 문자열

---

## 6. 알려진 이슈 및 임시 대응법

### 현황: **알려진 이슈 없음**

현재까지 파악된 알려진 버그나 제한사항이 없습니다.

#### 혹시 문제 발생 시 체크리스트:
- **npm install 오류**: `node_modules/` 삭제 후 `npm install` 재시도
- **Prisma 오류**: `npm run prisma:generate` 실행
- **데이터베이스 오류**: `prisma/dev.db` 삭제 후 `npm run prisma:migrate` 재실행
- **포트 점유**: `PORT=3001 npm run dev`로 다른 포트 사용

---

## 7. 롤백 절차

### 7.1 코드 롤백 (Git)

#### 마지막 커밋으로 되돌리기
```bash
git reset --hard HEAD~1
```

#### 특정 커밋으로 되돌리기
```bash
git log --oneline          # 커밋 히스토리 확인
git reset --hard <commit-hash>
```

#### 브랜치에서 파일 되돌리기
```bash
git checkout -- <파일경로>
```

### 7.2 데이터베이스 롤백

#### 최근 마이그레이션 취소
```bash
npm run prisma:migrate resolve --rolled-back <migration-name>
```

#### 모든 데이터 초기화
```bash
rm prisma/dev.db
npm run prisma:migrate
```

### 7.3 패키지 버전 롤백

#### package.json에서 특정 버전으로 되돌리기
```bash
git checkout -- package.json package-lock.json
npm install
```

---

## 8. 주의사항

### 8.1 Prisma 클라이언트
- **Prisma 클라이언트는 싱글톤**으로 운영됩니다 (`src/db.ts`)
- 컨트롤러에서는 반드시 이 싱글톤을 사용하세요
- 컴포넌트마다 새로 생성하면 안 됩니다

### 8.2 상태 전이 규칙
- **허용된 전이**: TODO → IN_PROGRESS → DONE
- **금지된 전이**: 동일 상태 유지, 되돌리기, 직행 등
- 규칙 위반 시 HTTP 400 응답

### 8.3 에러 매핑
| HTTP 상태 | 의미 |
|----------|------|
| 201 | 리소스 생성 성공 |
| 400 | 검증 실패 / 상태 전이 위반 |
| 404 | 리소스 없음 |
| 409 | 중복 (예: 이메일 중복) |
| 500 | 서버 오류 |

---

## 9. 문서 참고

- **README.md** — 프로젝트 개요 및 설치 가이드
- **docs/openapi.yaml** — 전체 API 명세 (OpenAPI 3.1.0)
- **docs/adr/** — 아키텍처 결정 기록
  - `adr-001.md` — 중앙 에러 핸들러 도입
  - `adr-002.md` — 단선형 상태 전이 규칙

---

## 10. 연락처 및 추가 지원

프로젝트 관리자: [담당자 정보]
최종 수정일: 2026-07-10
