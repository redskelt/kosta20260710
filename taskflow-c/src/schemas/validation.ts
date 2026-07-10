import { z } from 'zod';

// Task 상태 및 우선순위 enum
export const taskStatusSchema = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);
export const taskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

// User 스키마
export const createUserSchema = z.object({
  email: z.string().email('유효한 이메일을 입력하세요'),
  name: z.string().min(1, '이름은 최소 1글자 이상이어야 합니다').optional(),
});

export const updateUserSchema = z.object({
  email: z.string().email('유효한 이메일을 입력하세요').optional(),
  name: z.string().min(1, '이름은 최소 1글자 이상이어야 합니다').optional(),
}).strict();

// Task 스키마
export const createTaskSchema = z.object({
  title: z.string().min(1, '제목은 필수입니다').max(255, '제목은 255자 이하여야 합니다'),
  description: z.string().optional(),
  priority: taskPrioritySchema.optional(),
  userId: z.number().int('사용자 ID는 정수여야 합니다').positive('사용자 ID는 양수여야 합니다').optional().or(z.null()),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1, '제목은 최소 1글자 이상이어야 합니다').max(255, '제목은 255자 이하여야 합니다').optional(),
  description: z.string().optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  userId: z.number().int('사용자 ID는 정수여야 합니다').positive('사용자 ID는 양수여야 합니다').optional(),
}).strict();

// GET /tasks 쿼리 파라미터 스키마
export const listTasksQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  search: z.string().optional(),
  skip: z.coerce.number().int('skip은 정수여야 합니다')
    .min(0, 'skip은 0 이상이어야 합니다').optional().default(0),
  take: z.coerce.number().int('take는 정수여야 합니다')
    .min(1, 'take는 1 이상이어야 합니다').optional().default(20),
});

// 타입 정의
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
