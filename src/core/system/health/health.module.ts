import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';

import { PrismaModule } from '../../../database/prisma/prisma.module';
import { NotificationsModule } from '../../notifications/notifications.module';
import { FilesModule } from '../../files/files.module';

import { HealthController } from './health.controller';
import { PrismaHealthIndicator } from './indicators/prisma.health';
import { RedisHealthIndicator } from './indicators/redis.health';
import { MailHealthIndicator } from './indicators/mail.health';
import { CloudinaryHealthIndicator } from './indicators/cloudinary.health';

@Module({
  imports: [
    TerminusModule,
    PrismaModule,
    NotificationsModule,
    FilesModule,
    // RedisModule import zaroori nahi — @Global() hai, RedisService
    // app-wide already available hai.
  ],
  controllers: [HealthController],
  providers: [
    PrismaHealthIndicator,
    RedisHealthIndicator,
    MailHealthIndicator,
    CloudinaryHealthIndicator,
  ],
})
export class HealthModule {}
