import { DocumentBuilder } from '@nestjs/swagger';

export const openApiConfig = new DocumentBuilder()
  .setTitle('Deraigo API')
  .setDescription(
    'Centralized backend API serving the Ecommerce Website, Admin Panel, and Insider Portal',
  )
  .setVersion('1.0')
  .addBearerAuth(
    { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    'access-token',
  )
  .addCookieAuth('access_token')
  .build();
