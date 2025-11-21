import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTodoInput } from './dto/create-todo.input';
import { UpdateTodoInput } from './dto/update-todo.input';

@Injectable()
export class TodoService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateTodoInput, userId: string) {
    await this.ensureSchema();
    return this.prisma.todo.create({
      data: {
        title: input.title.trim(),
        userId,
      },
    });
  }

  async findAll(userId: string) {
    await this.ensureSchema();
    return this.prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    await this.ensureSchema();
    const todo = await this.prisma.todo.findFirst({ where: { id, userId } });

    if (!todo) {
      throw new NotFoundException(`Todo ${id} was not found`);
    }

    return todo;
  }

  async update(input: UpdateTodoInput, userId: string) {
    await this.ensureSchema();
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
    await this.ensureSchema();
    const todo = await this.findOne(id, userId);

    return this.prisma.todo.update({
      where: { id },
      data: { completed: !todo.completed },
    });
  }

  async remove(id: string, userId: string) {
    await this.ensureSchema();
    await this.findOne(id, userId);
    return this.prisma.todo.delete({ where: { id } });
  }

  async stats(userId: string) {
    await this.ensureSchema();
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

  private schemaReady = false;
  private schemaInitPromise?: Promise<void>;

  private async ensureSchema() {
    if (this.schemaReady) {
      return;
    }

    if (!this.schemaInitPromise) {
      this.schemaInitPromise = (async () => {
        await this.prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "User" (
            "id" TEXT PRIMARY KEY,
            "email" TEXT NOT NULL UNIQUE,
            "password" TEXT NOT NULL,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);

        await this.prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "Todo" (
            "id" TEXT PRIMARY KEY,
            "title" TEXT NOT NULL,
            "completed" BOOLEAN NOT NULL DEFAULT FALSE,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "userId" TEXT
          );
        `);

        await this.prisma.$executeRawUnsafe(`
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conname = 'Todo_userId_fkey'
            ) THEN
              ALTER TABLE "Todo"
                ADD CONSTRAINT "Todo_userId_fkey"
                FOREIGN KEY ("userId")
                REFERENCES "User"("id")
                ON DELETE CASCADE ON UPDATE CASCADE;
            END IF;
          END;
          $$;
        `);

        this.schemaReady = true;
      })().finally(() => {
        this.schemaInitPromise = undefined;
      });
    }

    await this.schemaInitPromise;
  }
}

