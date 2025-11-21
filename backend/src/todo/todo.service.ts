import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTodoInput } from './dto/create-todo.input';
import { UpdateTodoInput } from './dto/update-todo.input';

@Injectable()
export class TodoService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateTodoInput) {
    await this.ensureSchema();
    return this.prisma.todo.create({
      data: {
        title: input.title.trim(),
      },
    });
  }

  async findAll() {
    await this.ensureSchema();
    return this.prisma.todo.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    await this.ensureSchema();
    const todo = await this.prisma.todo.findUnique({ where: { id } });

    if (!todo) {
      throw new NotFoundException(`Todo ${id} was not found`);
    }

    return todo;
  }

  async update(input: UpdateTodoInput) {
    await this.ensureSchema();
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
    await this.ensureSchema();
    const todo = await this.findOne(id);

    return this.prisma.todo.update({
      where: { id },
      data: { completed: !todo.completed },
    });
  }

  async remove(id: string) {
    await this.ensureSchema();
    await this.findOne(id);
    return this.prisma.todo.delete({ where: { id } });
  }

  async stats() {
    await this.ensureSchema();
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

  private schemaReady = false;
  private schemaInitPromise?: Promise<void>;

  private async ensureSchema() {
    if (this.schemaReady) {
      return;
    }

    if (!this.schemaInitPromise) {
      this.schemaInitPromise = this.prisma
        .$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "Todo" (
            "id" TEXT PRIMARY KEY,
            "title" TEXT NOT NULL,
            "completed" BOOLEAN NOT NULL DEFAULT FALSE,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `)
        .then(() => {
          this.schemaReady = true;
        })
        .finally(() => {
          this.schemaInitPromise = undefined;
        });
    }

    await this.schemaInitPromise;
  }
}

