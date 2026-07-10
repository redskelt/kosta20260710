import { Request, Response, NextFunction } from 'express';
import { getDB } from '../db.js';
import { taskCreateSchema, taskUpdateSchema } from '../schemas/index.js';

export async function createTask(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const body = taskCreateSchema.parse(req.body);
    const db = getDB();

    const task = await db.task.create({
      data: body,
    });

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
}

export async function getTasks(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const db = getDB();
    const tasks = await db.task.findMany();
    res.json(tasks);
  } catch (error) {
    next(error);
  }
}

export async function getTask(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    const db = getDB();

    const task = await db.task.findUniqueOrThrow({
      where: { id },
    });

    res.json(task);
  } catch (error) {
    next(error);
  }
}

export async function updateTask(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    const body = taskUpdateSchema.parse(req.body);
    const db = getDB();

    const task = await db.task.update({
      where: { id },
      data: body,
    });

    res.json(task);
  } catch (error) {
    next(error);
  }
}

export async function deleteTask(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    const db = getDB();

    await db.task.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
