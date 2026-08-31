import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NotificationsController } from './notifications.controller';
import { NotificationTemplateController } from './templates/notification-template.controller';
import { NotificationsService } from './notifications.service';
import { NotificationsRepository } from './repository/notifications.repository';
import { NotificationsGateway } from './notifications.gateway';
import { EMAIL_PROVIDER } from './providers/notification-provider.interface';
import { ResendEmailProvider } from './providers/email.provider';
import { MailService } from './mail.service';
import { QUEUE_NAMES } from '../jobs/jobs.constants';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.access.secret') ?? '',
      }),
    }),
    BullModule.registerQueue({ name: QUEUE_NAMES.NOTIFICATIONS }),
  ],
  controllers: [NotificationsController, NotificationTemplateController],
  providers: [
    NotificationsService,
    NotificationsRepository,
    NotificationsGateway,
    MailService,
    ResendEmailProvider,
    { provide: EMAIL_PROVIDER, useExisting: ResendEmailProvider },
  ],
  exports: [
    NotificationsService,
    NotificationsGateway,
    MailService,
    ResendEmailProvider,
    EMAIL_PROVIDER,
  ],
})
export class NotificationsModule {}
