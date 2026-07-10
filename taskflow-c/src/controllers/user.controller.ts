import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db.js';
import { createUserSchema, updateUserSchema, CreateUserInput, UpdateUserInput } from '../schemas/validation.js';

export async function createUser(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createUserSchema.parse(req.body);
    const user = await prisma.user.create({
      data,
    });
    return res.status(201).json(user);
  } catch (error) {
    next(error);
  }
}

export async function listUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const users = await prisma.user.findMany({
      include: {
        tasks: true,
      },
    });
    return res.json(users);
  } catch (error) {
    next(error);
  }
}

export async function getUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: parseInt(id) },
      include: {
        tasks: true,
      },
    });
    return res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const data = updateUserSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: parseInt(id) },
      data,
      include: {
        tasks: true,
      },
    });
    return res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function deleteUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    await prisma.user.delete({
      where: { id: parseInt(id) },
    });
    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}
