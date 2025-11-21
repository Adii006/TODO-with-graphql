import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function listenWithFallback(
  app: INestApplication,
  candidatePorts: number[],
): Promise<number> {
  let lastError: NodeJS.ErrnoException | undefined;

  for (const port of candidatePorts) {
    try {
      await app.listen(port);
      return port;
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      lastError = err;

      if (err.code === 'EADDRINUSE' && candidatePorts.length > 1) {
        Logger.warn(
          `Port ${port} is already in use. Attempting next available port...`,
        );
        continue;
      }

      throw err;
    }
  }

  throw lastError ?? new Error('Unable to bind to any provided port.');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const origins =
    process.env.FRONTEND_URL?.split(',').map((origin) => origin.trim()) ?? '*';

  app.enableCors({
    origin: origins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const preferredPort = Number(process.env.PORT) || 3000;
  const candidatePorts = process.env.PORT
    ? [preferredPort]
    : [preferredPort, preferredPort + 1, preferredPort + 2];

  const port = await listenWithFallback(app, candidatePorts);
  Logger.log(`🚀 GraphQL server ready at http://localhost:${port}/graphql`);
}
bootstrap();
