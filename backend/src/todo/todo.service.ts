import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTodoInput } from './dto/create-todo.input';
import { UpdateTodoInput } from './dto/update-todo.input';

@Injectable()
export class TodoService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateTodoInput, userId: string) {
    await this.prisma.ensureSchema();
    return this.prisma.todo.create({
      data: {
        title: input.title.trim(),
        userId,
      },
    });
  }

  async findAll(userId: string) {
    await this.prisma.ensureSchema();
    return this.prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    await this.prisma.ensureSchema();
    const todo = await this.prisma.todo.findFirst({ where: { id, userId } });

    if (!todo) {
      throw new NotFoundException(`Todo ${id} was not found`);
    }

    return todo;
  }

  async update(input: UpdateTodoInput, userId: string) {
    await this.prisma.ensureSchema();
    await this.findOne(input.id, userId);

    const data: Prisma.TodoUpdateInput = {};

    if (typeof input.title === 'string') {
      data.title = input.title.trim();
    }
    if (typeof input.completed === 'boolean') {
      data.completed = input.completed;
    }

    if (Object.keys(data).length === 0) {
      return this.findOne(input.id, userId);
    }

    return this.prisma.todo.update({
      where: { id: input.id },
      data,
    });
  }

  async toggle(id: string, userId: string) {
    await this.prisma.ensureSchema();
    const todo = await this.findOne(id, userId);

    return this.prisma.todo.update({
      where: { id },
      data: { completed: !todo.completed },
    });
  }

  async remove(id: string, userId: string) {
    await this.prisma.ensureSchema();
    await this.findOne(id, userId);
    return this.prisma.todo.delete({ where: { id } });
  }

  async stats(userId: string) {
    await this.prisma.ensureSchema();
    const [total, completed] = await Promise.all([
      this.prisma.todo.count({ where: { userId } }),
      this.prisma.todo.count({ where: { userId, completed: true } }),
    ]);

    return {
      total,
      completed,
      active: total - completed,
    };
  }
}

