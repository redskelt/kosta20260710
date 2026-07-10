# 작업 관리 REST API

Node.js + Express + SQLite를 기반으로 한 작업 관리 REST API입니다.

## 설치

```bash
npm install
```

## 실행

```bash
# 개발 모드
npm run dev

# 프로덕션 모드
npm start
```

서버는 `http://localhost:3000` 에서 실행됩니다.

## API 엔드포인트

### 작업 (Tasks)

| 메서드 | 엔드포인트 | 설명 |
|--------|-----------|------|
| POST | `/api/tasks` | 작업 생성 |
| GET | `/api/tasks` | 모든 작업 조회 (필터 지원) |
| GET | `/api/tasks/:id` | 특정 작업 조회 |
| GET | `/api/tasks/search/:query` | 작업 검색 |
| PUT | `/api/tasks/:id` | 작업 수정 |
| DELETE | `/api/tasks/:id` | 작업 삭제 |
| POST | `/api/tasks/:id/tags/:tag_id` | 작업에 태그 추가 |
| DELETE | `/api/tasks/:id/tags/:tag_id` | 작업에서 태그 제거 |

### 사용자 (Users)

| 메서드 | 엔드포인트 | 설명 |
|--------|-----------|------|
| POST | `/api/users` | 사용자 생성 |
| GET | `/api/users` | 모든 사용자 조회 |
| GET | `/api/users/:id` | 특정 사용자 조회 |
| PUT | `/api/users/:id` | 사용자 수정 |
| DELETE | `/api/users/:id` | 사용자 삭제 |

### 카테고리 (Categories)

| 메서드 | 엔드포인트 | 설명 |
|--------|-----------|------|
| POST | `/api/categories` | 카테고리 생성 |
| GET | `/api/categories` | 모든 카테고리 조회 |
| GET | `/api/categories/:id` | 특정 카테고리 조회 |
| PUT | `/api/categories/:id` | 카테고리 수정 |
| DELETE | `/api/categories/:id` | 카테고리 삭제 |

### 태그 (Tags)

| 메서드 | 엔드포인트 | 설명 |
|--------|-----------|------|
| POST | `/api/tags` | 태그 생성 |
| GET | `/api/tags` | 모든 태그 조회 |
| GET | `/api/tags/:id` | 특정 태그 조회 |
| PUT | `/api/tags/:id` | 태그 수정 |
| DELETE | `/api/tags/:id` | 태그 삭제 |

## 요청/응답 예제

### 사용자 생성
```bash
POST /api/users
Content-Type: application/json

{
  "name": "김철수",
  "email": "kim@example.com"
}
```

### 카테고리 생성
```bash
POST /api/categories
Content-Type: application/json

{
  "name": "개발",
  "description": "개발 관련 작업"
}
```

### 태그 생성
```bash
POST /api/tags
Content-Type: application/json

{
  "name": "버그",
  "color": "#FF0000"
}
```

### 작업 생성
```bash
POST /api/tasks
Content-Type: application/json

{
  "title": "로그인 기능 개발",
  "description": "사용자 로그인 기능 구현",
  "priority": "high",
  "status": "pending",
  "category_id": 1,
  "assigned_to": 1,
  "created_by": 1,
  "due_date": "2026-07-31",
  "tags": [1, 2]
}
```

### 작업 조회 (필터)
```bash
GET /api/tasks?status=pending&priority=high&category_id=1&assigned_to=1
```

### 작업 검색
```bash
GET /api/tasks/search/로그인
```

### 작업 수정
```bash
PUT /api/tasks/1
Content-Type: application/json

{
  "title": "로그인 기능 개발",
  "description": "사용자 로그인 기능 구현 (OAuth 포함)",
  "status": "in_progress",
  "priority": "high",
  "category_id": 1,
  "assigned_to": 1,
  "due_date": "2026-07-31",
  "tags": [1, 2, 3]
}
```

## 데이터 구조

### Task (작업)
- `id`: 작업 ID (자동 증가)
- `title`: 작업 제목 (필수)
- `description`: 작업 설명
- `status`: 작업 상태 (pending, in_progress, completed)
- `priority`: 우선순위 (low, normal, high)
- `category_id`: 카테고리 ID (외래키)
- `assigned_to`: 담당자 ID (외래키)
- `created_by`: 작성자 ID (외래키)
- `due_date`: 마감일
- `tags`: 태그 배열
- `created_at`: 생성 시간
- `updated_at`: 수정 시간

### User (사용자)
- `id`: 사용자 ID (자동 증가)
- `name`: 사용자명 (필수, 고유)
- `email`: 이메일 (고유)
- `created_at`: 생성 시간

### Category (카테고리)
- `id`: 카테고리 ID (자동 증가)
- `name`: 카테고리명 (필수, 고유)
- `description`: 설명
- `created_at`: 생성 시간

### Tag (태그)
- `id`: 태그 ID (자동 증가)
- `name`: 태그명 (필수, 고유)
- `color`: 색상
- `created_at`: 생성 시간

## 라이센스

MIT
