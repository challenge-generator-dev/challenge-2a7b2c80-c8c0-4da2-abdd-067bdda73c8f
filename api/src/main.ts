import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './interfaces/http/http-exception.filter';

const DEFAULT_PORT = 3000;
const DEFAULT_CORS_ORIGINS = ['http://localhost:4200', 'http://127.0.0.1:4200'];

function readPort(rawValue: string | undefined): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return DEFAULT_PORT;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : DEFAULT_PORT;
}

function readCorsOrigins(rawValue: string | undefined): string[] {
  if (rawValue === undefined || rawValue.trim() === '') {
    return DEFAULT_CORS_ORIGINS;
  }

  const origins = rawValue
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins.length > 0 ? origins : DEFAULT_CORS_ORIGINS;
}

/**
 * Punto de entrada HTTP del monitor de ordenes. Solo configura el servidor:
 * las rutas quedan en la raiz para coincidir con el contrato compartido con el
 * cliente (/orders, /orders/{orderId}/status, /orders/stream). Las conexiones a
 * Kafka se inician en segundo plano dentro de sus adaptadores para que la API
 * quede escuchando aunque el broker no este disponible.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: false });

  const port = readPort(process.env.PORT);
  const corsOrigins = readCorsOrigins(process.env.CORS_ORIGINS);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Cache-Control',
      'Last-Event-ID',
    ],
    exposedHeaders: ['Content-Type', 'Cache-Control'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  await app.listen(port);
}

void bootstrap().catch((error: unknown) => {
  const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
  // eslint-disable-next-line no-console
  console.error(`No fue posible iniciar el servidor HTTP: ${detail}`);
  process.exitCode = 1;
});