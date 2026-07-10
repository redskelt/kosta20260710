import request from 'supertest';
import app from '../../app.js';
import { prisma } from '../../db.js';

// 실습 5-4에서 발견된 버그 — TODO 상태의 작업이 IN_PROGRESS를 거치지 않고 곧바로 DONE으로
// 전이되던 문제. 이 테스트는 해당 버그의 재발을 막기 위한 회귀 테스트다.

describe('회귀 테스트: 상태 스킵 버그 방지', () => {
  beforeEach(async () => {
    await prisma.task.deleteMany({});
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('TODO에서 DONE으로의 직행은 항상 거부되어야 한다', () => {
    test('진행 전(TODO) 상태의 작업을 완료(DONE)로 직행 변경 시도하면 400 거부', async () => {
      // 작업 생성
      const createRes = await request(app).post('/tasks').send({
        title: '직행 방지 테스트',
        priority: 'MEDIUM',
      });

      expect(createRes.status).toBe(201);
      const taskId = createRes.body.id;
      expect(createRes.body.status).toBe('TODO');

      // TODO → DONE 직행 시도
      const updateRes = await request(app).put(`/tasks/${taskId}`).send({
        status: 'DONE',
      });

      // 반드시 400으로 거부되어야 함
      expect(updateRes.status).toBe(400);
      expect(updateRes.body.message).toContain('유효하지 않은 상태 전이');
    });

    test('거부된 뒤에도 작업 상태가 TODO로 유지된다', async () => {
      // 작업 생성
      const createRes = await request(app).post('/tasks').send({
        title: '상태 유지 검증',
      });

      const taskId = createRes.body.id;

      // TODO → DONE 직행 시도 (실패)
      await request(app).put(`/tasks/${taskId}`).send({
        status: 'DONE',
      });

      // 상태 재확인
      const getRes = await request(app).get(`/tasks/${taskId}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.status).toBe('TODO'); // 여전히 TODO여야 함
    });

    test('올바른 경로(TODO→IN_PROGRESS→DONE)로만 DONE에 도달 가능', async () => {
      const createRes = await request(app).post('/tasks').send({
        title: '올바른 경로 테스트',
      });

      const taskId = createRes.body.id;

      // TODO → IN_PROGRESS (성공)
      const step1 = await request(app).put(`/tasks/${taskId}`).send({
        status: 'IN_PROGRESS',
      });
      expect(step1.status).toBe(200);
      expect(step1.body.status).toBe('IN_PROGRESS');

      // IN_PROGRESS → DONE (성공)
      const step2 = await request(app).put(`/tasks/${taskId}`).send({
        status: 'DONE',
      });
      expect(step2.status).toBe(200);
      expect(step2.body.status).toBe('DONE');

      // 최종 상태 확인
      const finalRes = await request(app).get(`/tasks/${taskId}`);
      expect(finalRes.body.status).toBe('DONE');
    });
  });
});
