import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { NotificationsRepository } from './repository/notifications.repository';
import { NotificationsGateway } from './notifications.gateway';
import { PrismaService } from '../../database/prisma/prisma.service';
import { MailService } from './mail.service';
import { PaginationParams } from '../../common/interfaces/pagination.interface';
import { Prisma } from '../../generated/prisma/client';
import { QUEUE_NAMES } from '../jobs/jobs.constants';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly notificationsGateway: NotificationsGateway,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    @InjectQueue(QUEUE_NAMES.NOTIFICATIONS)
    private readonly notificationsQueue: Queue, // ← changed
  ) {}

  async findForUser(userId: string, pagination: PaginationParams) {
    return this.notificationsRepository.findForUser(userId, pagination);
  }

  async countUnread(userId: string) {
    const count = await this.notificationsRepository.countUnread(userId);
    return { count };
  }

  async markRead(id: string) {
    const notification = await this.notificationsRepository.findById(id);
    if (!notification) throw new NotFoundException('Notification not found');
    return this.notificationsRepository.markRead(id);
  }

  async markAllRead(userId: string) {
    await this.notificationsRepository.markAllRead(userId);
    return { message: 'All notifications marked as read' };
  }

  async createAndPush(params: {
    receiverId: string;
    title: string;
    message: string;
    type: string;
    channel?: string;
    redirectUrl?: string;
    metadata?: Record<string, unknown>;
  }) {
    const notification = await this.notificationsRepository.create({
      receiverId: params.receiverId,
      title: params.title,
      message: params.message,
      type: params.type,
      channel: params.channel ?? 'IN_APP',
      redirectUrl: params.redirectUrl,
      metadata: params.metadata,
    });

    this.notificationsGateway.pushToUser(params.receiverId, notification);

    return notification;
  }

  async getPreferences(userId: string) {
    const existing = await this.notificationsRepository.getPreferences(userId);
    if (existing) return existing;
    return this.notificationsRepository.createPreferences(userId);
  }

  async updatePreferences(
    userId: string,
    dto: {
      emailEnabled?: boolean;
      smsEnabled?: boolean;
      pushEnabled?: boolean;
      inAppEnabled?: boolean;
    },
  ) {
    await this.getPreferences(userId);
    return this.notificationsRepository.updatePreferences(
      userId,
      dto as Prisma.NotificationPreferenceUpdateInput,
    );
  }

  async sendBulk(params: {
    title: string;
    message: string;
    type: string;
    targetRole?: string;
    redirectUrl?: string;
  }) {
    await this.notificationsQueue.add('bulk-push', params);
    return { message: 'Bulk notification queued for delivery' };
  }

  async sendBulkEmail(params: {
    subject: string;
    html: string;
    targetRole?: string;
  }) {
    await this.notificationsQueue.add('bulk-email', params);
    return { message: 'Bulk email queued for delivery' };
  }

  async findAllAdmin(search: string | undefined, pagination: PaginationParams) {
    return this.notificationsRepository.findAllAdmin(search, pagination);
  }

  async getDeliveryLogs(
    filters: { status?: string; channel?: string },
    pagination: PaginationParams,
  ) {
    return this.notificationsRepository.findDeliveryLogs(filters, pagination);
  }
}
