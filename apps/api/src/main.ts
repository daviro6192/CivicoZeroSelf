import 'reflect-metadata';
import * as Sentry from '@sentry/node';
import { NestFactory, HttpAdapterHost } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { apiReference } from '@scalar/nestjs-api-reference';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

const BODY_LIMIT = '10mb';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });
  app.useBodyParser('json', { limit: BODY_LIMIT });
  app.useBodyParser('urlencoded', { limit: BODY_LIMIT, extended: true });
  app.useLogger(app.get(Logger));
  const configService = app.get(ConfigService);

  const allowedOrigins = configService
    .getOrThrow<string>('ALLOWED_ORIGINS')
    .split(',')
    .map((o) => o.trim());

  app.use(helmet());
  app.use(cookieParser());
  app.set('trust proxy', 1);
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: allowedOrigins, credentials: true });

  const httpAdapterHost = app.get(HttpAdapterHost);
  app.useGlobalFilters(new AllExceptionsFilter(httpAdapterHost.httpAdapter));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('CivicoZero API')
      .setDescription('Property management platform API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup('api/docs/json', app, document, {
      jsonDocumentUrl: '/api/docs/json',
    });

    app.use(
      '/api/docs',
      apiReference({
        spec: { content: document },
        theme: 'kepler',
      }),
    );
  }

  const glitchtipDsn = configService.get<string>('GLITCHTIP_DSN');
  if (glitchtipDsn) {
    Sentry.init({ dsn: glitchtipDsn, environment: process.env.NODE_ENV ?? 'development' });
  }

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
}

void bootstrap();
