import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTodoInput } from './dto/create-todo.input';
import { UpdateTodoInput } from './dto/update-todo.input';

@Injectable()
export class TodoService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateTodoInput) {
    return this.prisma.todo.create({
      data: {
        title: input.title.trim(),
      },
    });
  }

  async findAll() {
    return this.prisma.todo.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const todo = await this.prisma.todo.findUnique({ where: { id } });

    if (!todo) {
      throw new NotFoundException(`Todo ${id} was not found`);
    }

    return todo;
  }

  async update(input: UpdateTodoInput) {
    await this.findOne(input.id);

    const data: Prisma.TodoUpdateInput = {};

    if (typeof input.title === 'string') {
      data.title = input.title.trim();
    }
    if (typeof input.completed === 'boolean') {
      data.completed = input.completed;
    }

    if (Object.keys(data).length === 0) {
      return this.findOne(input.id);
    }

    return this.prisma.todo.update({
      where: { id: input.id },
      data,
    });
  }

  async toggle(id: string) {
    const todo = await this.findOne(id);

    return this.prisma.todo.update({
      where: { id },
      data: { completed: !todo.completed },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.todo.delete({ where: { id } });
  }

  async stats() {
    const [total, completed] = await Promise.all([
      this.prisma.todo.count(),
      this.prisma.todo.count({ where: { completed: true } }),
    ]);

    return {
      total,
      completed,
      active: total - completed,
    };
  }
}

