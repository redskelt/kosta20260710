import { z } from 'zod';

export const taskCreateSchema = z.object({
  title: z.string().min(1, '제목은 필수입니다').max(255),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
});

export const taskUpdateSchema = taskCreateSchema.partial();

export type TaskCreate = z.infer<typeof taskCreateSchema>;
export type TaskUpdate = z.infer<typeof taskUpdateSchema>;
