import request from 'supertest';
import app from '../../app.js';
import { prisma } from '../../db.js';

// 여러 엔드포인트를 이어붙인 실제 사용 시나리오(생성→시작→완료)를 하나의 흐름으로 검증

describe('종단 간 테스트: 작업 생명주기', () => {
  beforeEach(async () => {
    // 각 테스트 시작 전 데이터 초기화
    await prisma.task.deleteMany({});
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('정상 생명주기: 생성 → 시작 → 완료', () => {
    test('작업을 생성하고 TODO→IN_PROGRESS→DONE 순서로 진행해서 완료한다', async () => {
      // 1단계: 작업 생성 (기본값 TODO)
      const createRes = await request(app).post('/tasks').send({
        title: '완료할 작업',
        priority: 'HIGH',
      });

      expect(createRes.status).toBe(201);
      const taskId = createRes.body.id;
      expect(createRes.body.status).toBe('TODO');

      // 2단계: TODO → IN_PROGRESS 전이
      const toProgressRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'IN_PROGRESS',
      });

      expect(toProgressRes.status).toBe(200);
      expect(toProgressRes.body.status).toBe('IN_PROGRESS');

      // 3단계: IN_PROGRESS → DONE 전이
      const toDoneRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'DONE',
      });

      expect(toDoneRes.status).toBe(200);
      expect(toDoneRes.body.status).toBe('DONE');

      // 4단계: 최종 상태 확인
      const finalRes = await request(app).get(`/tasks/${taskId}`);
      expect(finalRes.status).toBe(200);
      expect(finalRes.body.status).toBe('DONE');
    });
  });

  describe('불법 전이 시도: 거부 후 상태 유지 검증', () => {
    test('진행중(IN_PROGRESS) 상태에서 진행 전(TODO)으로 역행 시도 → 거부 후 상태 유지', async () => {
      // 작업 생성 및 IN_PROGRESS로 전이
      const createRes = await request(app).post('/tasks').send({
        title: '역행 테스트',
      });
      const taskId = createRes.body.id;

      await request(app).put(`/tasks/${taskId}`).send({
        status: 'IN_PROGRESS',
      });

      // IN_PROGRESS → TODO 역행 시도
      const invalidRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'TODO',
      });

      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.message).toContain('유효하지 않은 상태 전이');

      // 상태가 여전히 IN_PROGRESS로 남아있는지 확인
      const checkRes = await request(app).get(`/tasks/${taskId}`);
      expect(checkRes.status).toBe(200);
      expect(checkRes.body.status).toBe('IN_PROGRESS');
    });

    test('완료(DONE) 상태에서 어떤 전이 시도 → 거부 후 상태 유지', async () => {
      // 작업을 DONE까지 진행
      const createRes = await request(app).post('/tasks').send({
        title: '완료 상태 테스트',
      });
      const taskId = createRes.body.id;

      await request(app).put(`/tasks/${taskId}`).send({
        status: 'IN_PROGRESS',
      });

      await request(app).put(`/tasks/${taskId}`).send({
        status: 'DONE',
      });

      // DONE → TODO 역행 시도
      const invalidRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'TODO',
      });

      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.message).toContain('유효하지 않은 상태 전이');

      // 상태가 여전히 DONE으로 남아있는지 확인
      const checkRes = await request(app).get(`/tasks/${taskId}`);
      expect(checkRes.status).toBe(200);
      expect(checkRes.body.status).toBe('DONE');
    });
  });

  describe('사용자 할당 E2E: 사용자 생성 → 작업과 연결', () => {
    test('사용자를 생성하고 작업에 할당한 뒤 생명주기를 진행한다', async () => {
      // 1단계: 사용자 생성
      const userRes = await request(app).post('/users').send({
        email: 'worker@example.com',
        name: '담당자',
      });

      expect(userRes.status).toBe(201);
      const userId = userRes.body.id;

      // 2단계: 사용자에게 할당할 작업 생성
      const taskRes = await request(app).post('/tasks').send({
        title: '사용자 할당 작업',
        userId,
      });

      expect(taskRes.status).toBe(201);
      expect(taskRes.body.userId).toBe(userId);
      expect(taskRes.body.user).toMatchObject({
        id: userId,
        email: 'worker@example.com',
      });
      const taskId = taskRes.body.id;

      // 3단계: 작업 진행
      await request(app).put(`/tasks/${taskId}`).send({
        status: 'IN_PROGRESS',
      });

      // 4단계: 작업 완료
      const completeRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'DONE',
      });

      expect(completeRes.status).toBe(200);
      expect(completeRes.body.status).toBe('DONE');
      expect(completeRes.body.userId).toBe(userId); // 사용자 할당 유지
    });
  });
});
