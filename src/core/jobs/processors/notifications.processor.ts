import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../../database/prisma/prisma.service';
import {
  QUEUE_NAMES,
  BulkPushJobData,
  BulkEmailJobData,
} from '../jobs.constants';
import { NotificationsService } from '../../notifications/notifications.service';
import { MailService } from '../../notifications/mail.service';

/**
 * Runs OUTSIDE the request/response cycle — NotificationsService.sendBulk /
 * sendBulkEmail just enqueue a job and return immediately. This worker does
 * the actual per-user fan-out, so a large broadcast never blocks an admin's
 * HTTP request. Lives in core/jobs alongside every other processor, same
 * pattern as AbandonedCartProcessor and WebhookDeliveryProcessor.
 */
@Processor(QUEUE_NAMES.NOTIFICATIONS)
@Injectable()
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    // createAndPush() already writes the Notification row AND pushes it
    // live over WebSocket in one call — reuse it here instead of touching
    // the repository/gateway directly, so a bulk push behaves identically
    // to any other in-app notification.
    private readonly notifications: NotificationsService,
    private readonly mailService: MailService, // MailModule is @Global(), no import needed
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case 'bulk-push':
        return this.handleBulkPush(job.data as BulkPushJobData);
      case 'bulk-email':
        return this.handleBulkEmail(job.data as BulkEmailJobData);
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }

  private targetWhere(targetRole?: string) {
    return !targetRole || targetRole === 'ALL'
      ? { deletedAt: null, status: 'ACTIVE' as const }
      : {
          deletedAt: null,
          status: 'ACTIVE' as const,
          userRoles: { some: { role: { name: targetRole } } },
        };
  }

  private async handleBulkPush(data: BulkPushJobData): Promise<void> {
    const users = await this.prisma.user.findMany({
      where: this.targetWhere(data.targetRole),
      select: { id: true },
    });

    this.logger.log(`Bulk push -> ${users.length} user(s): "${data.title}"`);

    for (const user of users) {
      await this.notifications.createAndPush({
        receiverId: user.id,
        title: data.title,
        message: data.message,
        type: data.type,
        redirectUrl: data.redirectUrl,
      });
    }
  }

  private async handleBulkEmail(data: BulkEmailJobData): Promise<void> {
    const users = await this.prisma.user.findMany({
      where: this.targetWhere(data.targetRole),
      select: { email: true },
    });

    this.logger.log(`Bulk email -> ${users.length} user(s): "${data.subject}"`);

    for (const user of users) {
      try {
        await this.mailService.send({
          to: user.email,
          subject: data.subject,
          html: data.html,
        });
      } catch {
        // Per-recipient failure already logged inside MailService — one bad
        // address must never stop the rest of the batch.
      }
    }
  }
}
