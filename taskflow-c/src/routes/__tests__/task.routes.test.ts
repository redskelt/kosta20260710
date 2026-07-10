import request from 'supertest';
import app from '../../app.js';
import { prisma } from '../../db.js';

// 모든 테스트에서 생성한 task id를 추적해 마지막에 정리
const createdTaskIds: number[] = [];
const createdUserIds: number[] = [];

// 테스트 헬퍼: task 생성 및 id 기록
async function createTestTask(overrides: Partial<{ title: string; description: string; priority: string; userId: number }> = {}) {
  const response = await request(app).post('/tasks').send({
    title: '테스트 작업',
    ...overrides,
  });

  if (response.status === 201) {
    createdTaskIds.push(response.body.id);
  }

  return response;
}

// 테스트 헬퍼: user 생성 및 id 기록
async function createTestUser(overrides: Partial<{ email: string; name: string }> = {}) {
  const response = await request(app).post('/users').send({
    email: `test-${Date.now()}-${Math.random()}@example.com`,
    name: '테스트 사용자',
    ...overrides,
  });

  if (response.status === 201) {
    createdUserIds.push(response.body.id);
  }

  return response;
}

describe('Task API', () => {
  // 모든 테스트 완료 후 생성한 데이터 정리
  afterAll(async () => {
    await prisma.task.deleteMany({
      where: { id: { in: createdTaskIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
    await prisma.$disconnect();
  });

  describe('POST /tasks', () => {
    describe('성공 케이스', () => {
      test('제목만 보내면 201로 응답하고 기본값 설정', async () => {
        const response = await createTestTask({ title: '기본 작업' });

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
          id: expect.any(Number),
          title: '기본 작업',
          status: 'TODO',
          priority: 'MEDIUM',
          userId: null,
          description: null,
        });
        expect(response.body.createdAt).toBeDefined();
        expect(response.body.updatedAt).toBeDefined();
      });

      test('title, description, priority를 보내면 모두 저장', async () => {
        const response = await createTestTask({
          title: '우선순위 높은 작업',
          description: '상세 설명',
          priority: 'HIGH',
        });

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
          title: '우선순위 높은 작업',
          description: '상세 설명',
          priority: 'HIGH',
          status: 'TODO',
          userId: null,
        });
      });

      test('body에 status를 보내도 무시하고 항상 TODO로 생성', async () => {
        const response = await createTestTask({ title: 'status 무시 테스트' });

        // body에 status를 직접 포함해서 POST 보내기 (createTestTask는 override만 사용)
        const directResponse = await request(app).post('/tasks').send({
          title: 'status 무시 테스트 2',
          status: 'DONE',
        });

        expect(response.status).toBe(201);
        expect(response.body.status).toBe('TODO');
        expect(directResponse.status).toBe(201);
        expect(directResponse.body.status).toBe('TODO');
        createdTaskIds.push(directResponse.body.id);
      });

      test('userId를 보내면 사용자에 연결', async () => {
        const userRes = await createTestUser();
        const userId = userRes.body.id;

        const response = await createTestTask({ title: '사용자 연결 작업', userId });

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
          title: '사용자 연결 작업',
          userId,
        });
        expect(response.body.user).toMatchObject({
          id: userId,
          email: expect.any(String),
        });
      });
    });

    describe('검증 실패 케이스', () => {
      test('title 없으면 400으로 응답', async () => {
        const response = await request(app).post('/tasks').send({
          description: '제목 없는 작업',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
        expect(response.body.errors).toBeDefined();
        expect(Array.isArray(response.body.errors)).toBe(true);
      });

      test('title이 빈 문자열이면 400으로 응답', async () => {
        const response = await request(app).post('/tasks').send({
          title: '',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });

      test('priority가 유효하지 않은 값이면 400으로 응답', async () => {
        const response = await request(app).post('/tasks').send({
          title: '작업',
          priority: 'URGENT',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });

      test('userId가 양수가 아니면 400으로 응답', async () => {
        const response = await request(app).post('/tasks').send({
          title: '작업',
          userId: -1,
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });
    });

    describe('데이터베이스 제약 사항', () => {
      test('존재하지 않는 userId로 작업을 생성하면 404 응답', async () => {
        const response = await request(app).post('/tasks').send({
          title: '작업',
          userId: 999999,
        });

        expect(response.status).toBe(404);
        expect(response.body.message).toBe('참조된 레코드가 없습니다');
      });
    });
  });

  describe('GET /tasks', () => {
    describe('응답 구조 & 기본값', () => {
      test('쿼리 파라미터 없이 호출하면 기본값(skip=0, take=20) 적용', async () => {
        const response = await request(app).get('/tasks');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('page');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.page).toMatchObject({
          skip: 0,
          take: 20,
          total: expect.any(Number),
        });
      });
    });

    describe('status 필터', () => {
      test('status=IN_PROGRESS로 필터하면 해당 상태의 작업만 반환', async () => {
        const tag = `status-filter-${Date.now()}`;

        // TODO 작업 생성
        const todoTask = await createTestTask({ title: `${tag} TODO` });
        // IN_PROGRESS 작업 생성
        const inProgressTask = await createTestTask({ title: `${tag} IN_PROGRESS` });
        await request(app).put(`/tasks/${inProgressTask.body.id}`).send({ status: 'IN_PROGRESS' });

        // search로 좁혀서 조회
        const response = await request(app).get(`/tasks?search=${tag}&status=IN_PROGRESS&take=100`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBe(1);
        expect(response.body.data[0].status).toBe('IN_PROGRESS');
        expect(response.body.page.total).toBe(1);
      });
    });

    describe('priority 필터', () => {
      test('priority=HIGH로 필터하면 높은 우선순위 작업만 반환', async () => {
        const tag = `priority-filter-${Date.now()}`;

        await createTestTask({ title: `${tag} LOW`, priority: 'LOW' });
        await createTestTask({ title: `${tag} HIGH`, priority: 'HIGH' });

        const response = await request(app).get(`/tasks?search=${tag}&priority=HIGH&take=100`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBe(1);
        expect(response.body.data[0].priority).toBe('HIGH');
      });
    });

    describe('search 필터 (title OR description)', () => {
      test('title에만 검색어가 있는 작업 찾기', async () => {
        const tag = `search-title-${Date.now()}`;
        await createTestTask({ title: `${tag} 제목` });

        const response = await request(app).get(`/tasks?search=${tag}&take=100`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBeGreaterThanOrEqual(1);
        expect(response.body.data.some((t: any) => t.title.includes(tag))).toBe(true);
      });

      test('description에만 검색어가 있는 작업 찾기', async () => {
        const tag = `search-desc-${Date.now()}`;
        await createTestTask({ title: '제목', description: `${tag} 설명` });

        const response = await request(app).get(`/tasks?search=${tag}&take=100`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBeGreaterThanOrEqual(1);
        expect(response.body.data.some((t: any) => t.description && t.description.includes(tag))).toBe(true);
      });

      test('title과 description 모두에 검색어가 있으면 OR로 동작', async () => {
        const tag = `search-both-${Date.now()}`;
        const task1 = await createTestTask({ title: `${tag} 제목1` });
        const task2 = await createTestTask({ title: '제목2', description: `${tag} 설명` });

        const response = await request(app).get(`/tasks?search=${tag}&take=100`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBeGreaterThanOrEqual(2);
        const ids = response.body.data.map((t: any) => t.id);
        expect(ids).toContain(task1.body.id);
        expect(ids).toContain(task2.body.id);
      });

      test('검색어가 없는 경우 빈 배열 반환', async () => {
        const response = await request(app).get(`/tasks?search=NONEXISTENT_TAG_XXXXXX&take=100`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBe(0);
        expect(response.body.page.total).toBe(0);
      });
    });

    describe('pagination (skip/take)', () => {
      test('take으로 개수 제한', async () => {
        const tag = `pagination-limit-${Date.now()}`;
        await createTestTask({ title: `${tag} 1` });
        await createTestTask({ title: `${tag} 2` });
        await createTestTask({ title: `${tag} 3` });

        const response = await request(app).get(`/tasks?search=${tag}&take=2`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBe(2);
        expect(response.body.page.total).toBe(3);
      });

      test('skip으로 건너뛰기', async () => {
        const tag = `pagination-skip-${Date.now()}`;
        const task1 = await createTestTask({ title: `${tag} 1` });
        const task2 = await createTestTask({ title: `${tag} 2` });
        const task3 = await createTestTask({ title: `${tag} 3` });

        const response = await request(app).get(`/tasks?search=${tag}&skip=2&take=2`);

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBe(1);
        expect(response.body.page.skip).toBe(2);
        expect(response.body.page.total).toBe(3);
      });
    });

    describe('범위 초과/검증 실패', () => {
      test('take=0이면 400 반환', async () => {
        const response = await request(app).get('/tasks?take=0');

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });

      test('take=101이면 100으로 자동 조정해서 200 반환', async () => {
        const response = await request(app).get('/tasks?take=101');

        expect(response.status).toBe(200);
        expect(response.body.page.take).toBe(100);
      });

      test('skip=-1이면 400 반환', async () => {
        const response = await request(app).get('/tasks?skip=-1');

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });

      test('status가 유효하지 않으면 400 반환', async () => {
        const response = await request(app).get('/tasks?status=INVALID');

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });

      test('priority가 유효하지 않으면 400 반환', async () => {
        const response = await request(app).get('/tasks?priority=INVALID');

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });

      test('search가 빈 문자열이면 검색 조건 무시하고 200 반환', async () => {
        const response = await request(app).get('/tasks?search=');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('page');
      });
    });
  });

  describe('GET /tasks/:id', () => {
    test('생성한 task를 단건 조회하면 200 반환', async () => {
      const createRes = await createTestTask({ title: '단건 조회 테스트' });
      const taskId = createRes.body.id;

      const response = await request(app).get(`/tasks/${taskId}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: taskId,
        title: '단건 조회 테스트',
        status: 'TODO',
      });
    });

    test('존재하지 않는 id로 조회하면 404 반환', async () => {
      const response = await request(app).get('/tasks/999999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('레코드를 찾을 수 없습니다');
    });
  });

  describe('PUT /tasks/:id', () => {
    describe('필드 수정 (상태 무관)', () => {
      test('title만 수정하면 200 반환', async () => {
        const createRes = await createTestTask({ title: '수정 전' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          title: '수정 후',
        });

        expect(response.status).toBe(200);
        expect(response.body.title).toBe('수정 후');
        expect(response.body.status).toBe('TODO');
      });

      test('priority를 변경하면 200 반환', async () => {
        const createRes = await createTestTask({ priority: 'LOW' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          priority: 'HIGH',
        });

        expect(response.status).toBe(200);
        expect(response.body.priority).toBe('HIGH');
      });

      test('description을 추가하면 200 반환', async () => {
        const createRes = await createTestTask({ title: '설명 없음' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          description: '새로운 설명',
        });

        expect(response.status).toBe(200);
        expect(response.body.description).toBe('새로운 설명');
      });
    });

    describe('상태 전이 (직선 파이프라인만 허용)', () => {
      test('TODO → IN_PROGRESS 전이 허용', async () => {
        const createRes = await createTestTask({ title: 'TODO->IN_PROGRESS' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'IN_PROGRESS',
        });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('IN_PROGRESS');
      });

      test('IN_PROGRESS → DONE 전이 허용', async () => {
        const createRes = await createTestTask({ title: 'IN_PROGRESS->DONE' });
        const taskId = createRes.body.id;

        // 먼저 TODO → IN_PROGRESS
        await request(app).put(`/tasks/${taskId}`).send({ status: 'IN_PROGRESS' });

        // 그 다음 IN_PROGRESS → DONE
        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'DONE',
        });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('DONE');
      });

      test('TODO → DONE 직행은 400으로 거부', async () => {
        const createRes = await createTestTask({ title: 'TODO->DONE 직행' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'DONE',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toContain('유효하지 않은 상태 전이');
      });

      test('IN_PROGRESS → TODO 되돌리기는 400으로 거부', async () => {
        const createRes = await createTestTask({ title: 'IN_PROGRESS->TODO' });
        const taskId = createRes.body.id;

        // 먼저 TODO → IN_PROGRESS
        await request(app).put(`/tasks/${taskId}`).send({ status: 'IN_PROGRESS' });

        // IN_PROGRESS → TODO 시도
        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'TODO',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toContain('유효하지 않은 상태 전이');
      });

      test('DONE → TODO 되돌리기는 400으로 거부', async () => {
        const createRes = await createTestTask({ title: 'DONE->TODO' });
        const taskId = createRes.body.id;

        // TODO → IN_PROGRESS → DONE
        await request(app).put(`/tasks/${taskId}`).send({ status: 'IN_PROGRESS' });
        await request(app).put(`/tasks/${taskId}`).send({ status: 'DONE' });

        // DONE → TODO 시도
        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'TODO',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toContain('유효하지 않은 상태 전이');
      });

      test('동일 상태 유지(TODO → TODO)는 400으로 거부', async () => {
        const createRes = await createTestTask({ title: 'TODO->TODO' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'TODO',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toContain('유효하지 않은 상태 전이');
      });

      test('[회귀테스트] 완료(DONE) 상태의 작업을 진행 전(TODO)으로 변경하면 400 거부', async () => {
        const createRes = await createTestTask({ title: '회귀테스트 DONE->TODO' });
        const taskId = createRes.body.id;

        // 상태를 TODO → IN_PROGRESS → DONE으로 진행
        await request(app).put(`/tasks/${taskId}`).send({ status: 'IN_PROGRESS' });
        await request(app).put(`/tasks/${taskId}`).send({ status: 'DONE' });

        // DONE 상태에서 TODO로 변경 시도 (규칙 위반)
        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'TODO',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toContain('유효하지 않은 상태 전이');
      });
    });

    describe('에러 케이스', () => {
      test('존재하지 않는 id로 수정하면 404 반환', async () => {
        const response = await request(app).put('/tasks/999999').send({
          title: '수정',
        });

        expect(response.status).toBe(404);
        expect(response.body.message).toBe('레코드를 찾을 수 없습니다');
      });

      test('유효하지 않은 priority 값이면 400 반환', async () => {
        const createRes = await createTestTask({ title: '우선순위 에러' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          priority: 'INVALID',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });

      test('유효하지 않은 상태 값이면 400 반환', async () => {
        const createRes = await createTestTask({ title: '상태 에러' });
        const taskId = createRes.body.id;

        const response = await request(app).put(`/tasks/${taskId}`).send({
          status: 'INVALID_STATUS',
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('검증 실패');
      });
    });
  });

  describe('DELETE /tasks/:id', () => {
    test('task 삭제하면 204 반환', async () => {
      const createRes = await createTestTask({ title: '삭제 테스트' });
      const taskId = createRes.body.id;

      const response = await request(app).delete(`/tasks/${taskId}`);

      expect(response.status).toBe(204);
      expect(response.body).toEqual({});
    });

    test('삭제된 task를 다시 조회하면 404 반환', async () => {
      const createRes = await createTestTask({ title: '삭제 후 조회' });
      const taskId = createRes.body.id;

      // 삭제
      await request(app).delete(`/tasks/${taskId}`);

      // 조회 시도
      const getResponse = await request(app).get(`/tasks/${taskId}`);

      expect(getResponse.status).toBe(404);
      expect(getResponse.body.message).toBe('레코드를 찾을 수 없습니다');
    });

    test('존재하지 않는 id로 삭제하면 404 반환', async () => {
      const response = await request(app).delete('/tasks/999999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('레코드를 찾을 수 없습니다');
    });

    test('같은 task를 두 번 삭제하면 두 번째는 404 반환', async () => {
      const createRes = await createTestTask({ title: '중복 삭제' });
      const taskId = createRes.body.id;

      // 첫 번째 삭제
      const firstDelete = await request(app).delete(`/tasks/${taskId}`);
      expect(firstDelete.status).toBe(204);

      // 두 번째 삭제
      const secondDelete = await request(app).delete(`/tasks/${taskId}`);
      expect(secondDelete.status).toBe(404);
    });
  });
});
