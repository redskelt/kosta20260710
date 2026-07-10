import express, { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import userRoutes from './routes/user.routes.js';
import taskRoutes from './routes/task.routes.js';

const app = express();

app.use(express.json());

app.use('/users', userRoutes);
app.use('/tasks', taskRoutes);

// 중앙 에러 핸들러
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: '검증 실패',
      errors: err.errors,
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        message: '중복된 데이터',
      });
    }

    if (err.code === 'P2025') {
      return res.status(404).json({
        message: '레코드를 찾을 수 없습니다',
      });
    }

    if (err.code === 'P2003') {
      return res.status(404).json({
        message: '참조된 레코드가 없습니다',
      });
    }
  }

  console.error(err);
  return res.status(500).json({
    message: '서버 오류 발생',
  });
});

export default app;
