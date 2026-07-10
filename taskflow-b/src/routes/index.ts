import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
} from '../controllers/index.js';

const router = Router();

// 작업 목록 조회 및 생성
router.get('/tasks', getTasks);
router.post('/tasks', createTask);

// 특정 작업 조회, 수정, 삭제
router.get('/tasks/:id', getTask);
router.patch('/tasks/:id', updateTask);
router.delete('/tasks/:id', deleteTask);

export default router;
