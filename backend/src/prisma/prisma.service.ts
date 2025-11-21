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

}

