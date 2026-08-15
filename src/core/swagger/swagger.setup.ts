import { INestApplication, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule } from '@nestjs/swagger';
import basicAuth from 'express-basic-auth';

import { openApiConfig } from './openapi';

const logger = new Logger('Swagger');

export function setupSwagger(app: INestApplication): void {
  const configService = app.get(ConfigService);

  const port = configService.get<number>('app.port') as number;

  const enabled = configService.get<boolean>('swagger.enabled');

  if (!enabled) {
    return;
  }

  const path = configService.get<string>('swagger.path') ?? 'docs';
  const user = configService.get<string>('swagger.username');
  const password = configService.get<string>('swagger.password');

  if (!user || !password) {
    throw new Error(
      'Swagger credentials are required when swagger is enabled.',
    );
  }

  app.use(
    `/${path}`,
    basicAuth({
      users: { [user]: password },
      challenge: true,
    }),
  );

  const document = SwaggerModule.createDocument(app, openApiConfig);

  SwaggerModule.setup(path, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  logger.log(`Swagger docs available at: http://localhost:${port}/docs`);
}
