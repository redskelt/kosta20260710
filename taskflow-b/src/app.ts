import express, { Express, Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import routes from './routes/index.js';

const app: Express = express();

// 미들웨어
app.use(express.json());
app.use(routes);

// 에러 처리 미들웨어
app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.errors,
    });
  }

  if (error instanceof Error) {
    // Prisma 고유 위반 (P2002)
    if ('code' in error && error.code === 'P2002') {
      return res.status(409).json({
        error: 'Unique constraint violation',
        message: error.message,
      });
    }

    // Prisma 레코드 없음 (P2025)
    if ('code' in error && error.code === 'P2025') {
      return res.status(404).json({
        error: 'Record not found',
        message: error.message,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }

  res.status(500).json({
    error: 'Internal server error',
  });
});

export default app;
