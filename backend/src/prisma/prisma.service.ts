import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';

const LOCAL_DATABASE_URL =
  'postgresql://postgres:postgres@localhost:5432/todo?schema=public';

const resolveDatabaseUrl = (url?: string): string => {
  if (!url) {
    Logger.warn(
      `DATABASE_URL is missing. Falling back to local Postgres (${LOCAL_DATABASE_URL}).`,
    );
    return LOCAL_DATABASE_URL;
  }

  const placeholderRegex = /(johndoe|randompassword|mydb)/i;
  if (placeholderRegex.test(url)) {
    Logger.warn(
      'DATABASE_URL still contains Prisma placeholder credentials. Using local Postgres instead.',
    );
    return LOCAL_DATABASE_URL;
  }

  return url;
};

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private schemaReady = false;
  private schemaInitPromise?: Promise<void>;

  constructor(private readonly configService: ConfigService) {
    const configuredUrl = configService.get<string>('DATABASE_URL');
    const databaseUrl = resolveDatabaseUrl(configuredUrl);

    super({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  async ensureSchema(): Promise<void> {
    if (this.schemaReady) {
      return;
    }

    if (!this.schemaInitPromise) {
      this.schemaInitPromise = (async () => {
        await this.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "User" (
            "id" TEXT PRIMARY KEY,
            "email" TEXT NOT NULL UNIQUE,
            "password" TEXT NOT NULL,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);

        await this.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "Todo" (
            "id" TEXT PRIMARY KEY,
            "title" TEXT NOT NULL,
            "completed" BOOLEAN NOT NULL DEFAULT FALSE,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "userId" TEXT
          );
        `);

        await this.$executeRawUnsafe(`
          ALTER TABLE "Todo"
          ADD COLUMN IF NOT EXISTS "userId" TEXT;
        `);

        await this.$executeRawUnsafe(`
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM pg_constraint WHERE conname = 'Todo_userId_fkey'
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

