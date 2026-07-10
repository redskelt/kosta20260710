import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db.js';
import { createTaskSchema, updateTaskSchema, listTasksQuerySchema, CreateTaskInput, UpdateTaskInput, TaskStatus } from '../schemas/validation.js';
import { isValidTransition } from '../domain/state-machine.js';

export async function createTask(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createTaskSchema.parse(req.body);
    const data: any = {
      title: validated.title,
      description: validated.description,
      priority: validated.priority,
    };
    if (validated.userId !== undefined) {
      data.userId = validated.userId;
    }
    const task = await prisma.task.create({
      data,
      include: {
        user: true,
      },
    });
    return res.status(201).json(task);
  } catch (error) {
    next(error);
  }
}

export async function listTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listTasksQuerySchema.parse(req.query);

    const where: any = {};
    if (validated.status) where.status = validated.status;
    if (validated.priority) where.priority = validated.priority;
    if (validated.search && validated.search.trim()) {
      where.OR = [
        { title: { contains: validated.search } },
        { description: { contains: validated.search } },
      ];
    }

    // take가 100을 초과하면 100으로 맞추기
    const take = Math.min(validated.take, 100);

    const [data, total] = await prisma.$transaction([
      prisma.task.findMany({
        where,
        skip: validated.skip,
        take,
        orderBy: { id: 'asc' },
        include: { user: true },
      }),
      prisma.task.count({ where }),
    ]);

    return res.json({
      data,
      page: { skip: validated.skip, take, total },
    });
  } catch (error) {
    next(error);
  }
}

export async function getTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const task = await prisma.task.findUniqueOrThrow({
      where: { id: parseInt(id) },
      include: {
        user: true,
      },
    });
    return res.json(task);
  } catch (error) {
    next(error);
  }
}

export async function updateTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const validated = updateTaskSchema.parse(req.body);

    // 상태 전이 검증
    if (validated.status) {
      const currentTask = await prisma.task.findUniqueOrThrow({
        where: { id: parseInt(id) },
      });

      if (!isValidTransition(currentTask.status as TaskStatus, validated.status)) {
        return res.status(400).json({
          message: `유효하지 않은 상태 전이: ${currentTask.status} → ${validated.status}`,
        });
      }
    }

    const data: any = {};
    if (validated.title !== undefined) data.title = validated.title;
    if (validated.description !== undefined) data.description = validated.description;
    if (validated.status !== undefined) data.status = validated.status;
    if (validated.priority !== undefined) data.priority = validated.priority;
    if (validated.userId !== undefined) data.userId = validated.userId;

    const task = await prisma.task.update({
      where: { id: parseInt(id) },
      data,
      include: {
        user: true,
      },
    });
    return res.json(task);
  } catch (error) {
    next(error);
  }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    await prisma.task.delete({
      where: { id: parseInt(id) },
    });
    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}
