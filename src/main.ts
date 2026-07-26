import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, LoggerErrorInterceptor } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';

import {
  ValidationPipe,
  VersioningType,
  ClassSerializerInterceptor,
} from '@nestjs/common';

import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module';
import { setupSwagger } from './docs/swagger.setup';

import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(Logger));

  const configService = app.get(ConfigService);
  const apiPrefix = configService.get<string>('app.apiPrefix') as string;
  const corsOrigins = configService.get<string[]>('cors.origins') ?? [];
  const cookieSecret = configService.get<string>('cookie.secret');

  app.use(helmet());
  app.use(compression());
  app.use(cookieParser(cookieSecret));

  app.enableCors({
    origin: corsOrigins.length > 0 ? corsOrigins : true,
    credentials: true, // required so the browser sends/accepts cookies
  });

  app.set('trust proxy', 1);

  // ---------- Versioning ----------

  app.setGlobalPrefix(apiPrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get<string>('app.apiDefaultVersion'),
  });

  // ---------- Global pipes / filters / interceptors ----------

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(
    new LoggerErrorInterceptor(),
    new ResponseInterceptor(),
    new ClassSerializerInterceptor(app.get(Reflector)),
  );

  setupSwagger(app);

  // ---------- Graceful shutdown ----------

  app.enableShutdownHooks();

  const port = configService.get<number>('app.port') as number;
  await app.listen(port);

  app
    .get(Logger)
    .log(`Application running on: http://localhost:${port}/${apiPrefix}`);
}

bootstrap().catch((error) => {
  console.error('Fatal error during bootstrap', error);
  process.exit(1);
});
