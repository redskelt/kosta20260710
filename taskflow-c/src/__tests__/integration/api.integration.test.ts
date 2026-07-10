import request from 'supertest';
import app from '../../app.js';
import { prisma } from '../../db.js';

// 라우트↔컨트롤러↔Prisma↔에러매핑이 올바르게 연결되는지 엔드포인트 단위로 검증

describe('통합 테스트: API 엔드포인트 검증', () => {
  beforeEach(async () => {
    // 각 테스트 시작 전 데이터 초기화
    await prisma.task.deleteMany({});
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /tasks — 작업 생성', () => {
    test('제목을 포함한 요청은 201로 응답하고 작업 생성', async () => {
      const response = await request(app).post('/tasks').send({
        title: '새로운 작업',
        description: '작업 설명',
        priority: 'HIGH',
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        id: expect.any(Number),
        title: '새로운 작업',
        description: '작업 설명',
        priority: 'HIGH',
        status: 'TODO',
      });
    });

    test('빈 제목으로 작업 등록 시도하면 400으로 검증 실패', async () => {
      const response = await request(app).post('/tasks').send({
        title: '',
      });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('검증 실패');
    });

    test('존재하지 않는 사용자 ID로 작업 생성 시도하면 404(참조 레코드 없음)', async () => {
      const response = await request(app).post('/tasks').send({
        title: '작업',
        userId: 999999,
      });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('참조된 레코드가 없습니다');
    });
  });

  describe('GET /tasks/:id — 작업 조회', () => {
    test('생성한 작업을 조회하면 200으로 응답', async () => {
      const createRes = await request(app).post('/tasks').send({
        title: '조회할 작업',
      });
      const taskId = createRes.body.id;

      const getRes = await request(app).get(`/tasks/${taskId}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body).toMatchObject({
        id: taskId,
        title: '조회할 작업',
        status: 'TODO',
      });
    });

    test('존재하지 않는 작업 조회 시도하면 404', async () => {
      const response = await request(app).get('/tasks/999999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('레코드를 찾을 수 없습니다');
    });
  });

  describe('PUT /tasks/:id — 작업 상태 전이', () => {
    test('TODO에서 IN_PROGRESS로 전이 가능하면 200으로 응답', async () => {
      const createRes = await request(app).post('/tasks').send({
        title: '상태 전이 테스트',
      });
      const taskId = createRes.body.id;

      const updateRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'IN_PROGRESS',
      });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.status).toBe('IN_PROGRESS');
    });

    test('상태 전이 규칙 위반(TODO→DONE 직행) 시도하면 400', async () => {
      const createRes = await request(app).post('/tasks').send({
        title: '직행 불가 테스트',
      });
      const taskId = createRes.body.id;

      const updateRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'DONE',
      });

      expect(updateRes.status).toBe(400);
      expect(updateRes.body.message).toContain('유효하지 않은 상태 전이');
    });
  });

  describe('POST /users — 사용자 생성', () => {
    test('이메일과 이름을 포함한 요청은 201로 응답하고 사용자 생성', async () => {
      const response = await request(app).post('/users').send({
        email: 'user1@example.com',
        name: '사용자 1',
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        id: expect.any(Number),
        email: 'user1@example.com',
        name: '사용자 1',
      });
    });

    test('중복 이메일로 사용자 등록 시도하면 409(중복 데이터)', async () => {
      // 첫 번째 사용자 생성
      await request(app).post('/users').send({
        email: 'duplicate@example.com',
        name: '사용자 1',
      });

      // 동일 이메일로 두 번째 사용자 생성 시도
      const response = await request(app).post('/users').send({
        email: 'duplicate@example.com',
        name: '사용자 2',
      });

      expect(response.status).toBe(409);
      expect(response.body.message).toBe('중복된 데이터');
    });
  });

  describe('GET /users/:id — 사용자 조회', () => {
    test('존재하지 않는 사용자 조회 시도하면 404', async () => {
      const response = await request(app).get('/users/999999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('레코드를 찾을 수 없습니다');
    });
  });
});
